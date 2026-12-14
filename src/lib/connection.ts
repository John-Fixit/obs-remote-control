import type { OBSWebSocketError } from 'obs-websocket-js'
import { buildObsUrl } from './address'
import { queryLocalNetworkPermission } from './localNetworkPermission'
import { callObs, obs } from './obs'
import { describeConnectFailure, describeConnectionLost, type ConnectionFailure, type FailureKind } from './obsErrors'
import { withTimeout } from './timeout'

const CONNECT_TIMEOUT_MS = 10_000
// Leave time to read and answer Chrome's permission prompt before giving up.
const PERMISSION_PROMPT_TIMEOUT_MS = 60_000
// A cut Wi-Fi link often closes nothing, so ask OBS regularly whether it is still there.
const HEARTBEAT_INTERVAL_MS = 5_000
// Wait before each reconnect attempt; the last value repeats.
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 10_000]
// Never retried: a person has to change something first, or removed this phone on purpose.
const FATAL_FAILURES: ReadonlySet<FailureKind> = new Set([
  'wrong-password',
  'password-required',
  'unsupported-version',
  'permission-blocked',
  'insecure-blocked',
  'kicked',
])

export type ConnectionState =
  | { status: 'disconnected'; failure: ConnectionFailure | null }
  | { status: 'connecting'; address: string; waitingForPermission: boolean }
  | { status: 'connected'; address: string; obsWebSocketVersion: string }
  | {
      status: 'reconnecting'
      address: string
      obsWebSocketVersion: string
      reason: ConnectionFailure
      /** Attempts made so far. */
      attempt: number
      /** When the next attempt starts, or null while one is running. */
      nextRetryAt: number | null
    }

export interface ConnectParams {
  host: string
  port: number
  password: string
}

let state: ConnectionState = { status: 'disconnected', failure: null }
const subscribers = new Set<() => void>()
// Bumped by every connect, reconnect attempt and disconnect, so late results from older ones are ignored.
let attemptId = 0
// Held in memory only, so a dropped connection can be reopened without asking again.
let session: ConnectParams | null = null
let retryTimer: ReturnType<typeof setTimeout> | undefined
let heartbeatTimer: ReturnType<typeof setInterval> | undefined
let checkInFlight = false
let watchingWake = false

function setState(next: ConnectionState): void {
  state = next
  subscribers.forEach((notify) => notify())
}

export function getConnectionState(): ConnectionState {
  return state
}

export function subscribeToConnection(notify: () => void): () => void {
  subscribers.add(notify)
  return () => {
    subscribers.delete(notify)
  }
}

function openSocket({ host, port, password }: ConnectParams, timeoutMs: number) {
  return withTimeout(obs.connect(buildObsUrl(host, port), password || undefined), timeoutMs)
}

function becomeConnected(address: string, obsWebSocketVersion: string): void {
  obs.on('ConnectionClosed', handleConnectionClosed)
  watchWake(true)
  setState({ status: 'connected', address, obsWebSocketVersion })
}

/** Ends everything: no socket, no retries, no listeners. */
function stop(failure: ConnectionFailure | null): void {
  attemptId++
  clearTimeout(retryTimer)
  obs.off('ConnectionClosed', handleConnectionClosed)
  watchWake(false)
  session = null
  obs.closeNow()
  setState({ status: 'disconnected', failure })
}

function handleConnectionClosed(error: OBSWebSocketError): void {
  obs.off('ConnectionClosed', handleConnectionClosed)
  const reason = describeConnectionLost(error.code)
  if (isFatalFailure(reason)) stop(reason)
  else beginReconnecting(reason)
}

function beginReconnecting(reason: ConnectionFailure): void {
  if (state.status !== 'connected' || !session) return
  setState({
    status: 'reconnecting',
    address: state.address,
    obsWebSocketVersion: state.obsWebSocketVersion,
    reason,
    attempt: 0,
    nextRetryAt: null,
  })
  scheduleRetry()
}

function scheduleRetry(): void {
  if (state.status !== 'reconnecting') return
  const delay = RETRY_DELAYS_MS[Math.min(state.attempt, RETRY_DELAYS_MS.length - 1)]
  clearTimeout(retryTimer)
  retryTimer = setTimeout(() => void attemptReconnect(), delay)
  setState({ ...state, nextRetryAt: Date.now() + delay })
}

async function attemptReconnect(): Promise<void> {
  // nextRetryAt is null while an attempt is already running.
  if (state.status !== 'reconnecting' || state.nextRetryAt === null || !session) return
  clearTimeout(retryTimer)
  const id = ++attemptId
  const params = session
  const { address } = state
  setState({ ...state, attempt: state.attempt + 1, nextRetryAt: null })

  try {
    const result = await openSocket(params, CONNECT_TIMEOUT_MS)
    if (id !== attemptId) return
    becomeConnected(address, result.obsWebSocketVersion)
  } catch (error) {
    if (id !== attemptId) return
    obs.closeNow()
    const permission = await queryLocalNetworkPermission()
    if (id !== attemptId || state.status !== 'reconnecting') return

    const failure = describeConnectFailure(error, { address, hadPassword: params.password.length > 0, permission })
    if (isFatalFailure(failure)) return stop(failure)
    setState({ ...state, reason: failure })
    scheduleRetry()
  }
}

/** A socket can look open after the phone sleeps while OBS is unreachable. Ask OBS to be sure. */
async function checkConnectionAlive(): Promise<void> {
  if (checkInFlight || state.status !== 'connected') return
  checkInFlight = true
  const id = attemptId
  try {
    await callObs('GetVersion')
  } catch {
    if (id !== attemptId || state.status !== 'connected') return
    obs.off('ConnectionClosed', handleConnectionClosed)
    obs.closeNow()
    beginReconnecting(describeConnectionLost())
  } finally {
    checkInFlight = false
  }
}

function handleHeartbeat(): void {
  if (document.visibilityState === 'visible') void checkConnectionAlive()
}

function handleWake(): void {
  if (document.visibilityState !== 'visible') return
  if (state.status === 'reconnecting') retryNow()
  else if (state.status === 'connected') void checkConnectionAlive()
}

function watchWake(on: boolean): void {
  if (on === watchingWake) return
  watchingWake = on
  if (on) {
    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('online', handleWake)
    heartbeatTimer = setInterval(handleHeartbeat, HEARTBEAT_INTERVAL_MS)
  } else {
    document.removeEventListener('visibilitychange', handleWake)
    window.removeEventListener('online', handleWake)
    clearInterval(heartbeatTimer)
  }
}

/** Failures that end the connection until a person taps Connect. */
export function isFatalFailure(failure: ConnectionFailure): boolean {
  return FATAL_FAILURES.has(failure.kind)
}

/** Resolves true once connected, false if it failed or was cancelled. */
export async function connect(params: ConnectParams): Promise<boolean> {
  if (state.status !== 'disconnected') return false

  const id = ++attemptId
  const address = `${params.host}:${params.port}`
  setState({ status: 'connecting', address, waitingForPermission: false })

  const permissionBefore = await queryLocalNetworkPermission()
  if (id !== attemptId) return false
  setState({ status: 'connecting', address, waitingForPermission: permissionBefore === 'prompt' })

  try {
    const timeoutMs = permissionBefore === 'prompt' ? PERMISSION_PROMPT_TIMEOUT_MS : CONNECT_TIMEOUT_MS
    const result = await openSocket(params, timeoutMs)
    if (id !== attemptId) return false
    session = params
    becomeConnected(address, result.obsWebSocketVersion)
    return true
  } catch (error) {
    if (id !== attemptId) return false
    obs.closeNow()

    // Re-check: the user may have just tapped "Block" on the prompt.
    const permission = await queryLocalNetworkPermission()
    if (id !== attemptId) return false
    setState({
      status: 'disconnected',
      failure: describeConnectFailure(error, { address, hadPassword: params.password.length > 0, permission }),
    })
    return false
  }
}

/** While reconnecting, skips the wait and tries straight away. */
export function retryNow(): void {
  if (state.status === 'reconnecting') void attemptReconnect()
}

/** Ends the connection, cancels an attempt in progress, or stops reconnecting. Never shows an error. */
export function disconnect(): void {
  stop(null)
}
