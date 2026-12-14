import { OBSWebSocketError } from 'obs-websocket-js'
import type { LocalNetworkPermission } from './localNetworkPermission'
import { TimeoutError } from './timeout'

// obs-websocket v5 WebSocketCloseCode values (not exported by obs-websocket-js).
const CLOSE_AUTHENTICATION_FAILED = 4009
const CLOSE_UNSUPPORTED_RPC_VERSION = 4010
// Sent only by the Kick button in OBS's WebSocket settings. Closing OBS or changing those settings sends 1001.
const CLOSE_SESSION_INVALIDATED = 4011

// obs-websocket v5 RequestStatus values (not exported by obs-websocket-js).
const STATUS_NOT_READY = 207
const STATUS_OUTPUT_RUNNING = 500
const STATUS_OUTPUT_NOT_RUNNING = 501
const STATUS_STUDIO_MODE_ACTIVE = 505
const STATUS_STUDIO_MODE_NOT_ACTIVE = 506
const STATUS_RESOURCE_NOT_FOUND = 600

/** Anything shown in an ErrorMessage. */
export interface Notice {
  title: string
  message: string
  tips: string[]
}

export type FailureKind =
  | 'wrong-password'
  | 'password-required'
  | 'unreachable'
  | 'permission-blocked'
  | 'insecure-blocked'
  | 'unsupported-version'
  | 'connection-lost'
  | 'kicked'

export interface ConnectionFailure extends Notice {
  kind: FailureKind
}

interface FailureContext {
  address: string
  hadPassword: boolean
  permission: LocalNetworkPermission
}

export const PERMISSION_FIX_TIP =
  "Tap the icon at the left of Chrome's address bar, open Permissions, set Local network access to Allow, then reload this page."

function permissionBlocked(): ConnectionFailure {
  return {
    kind: 'permission-blocked',
    title: 'Chrome is blocking access to the local network',
    message: 'This phone has been told not to let this page reach devices on the Wi-Fi, so it cannot talk to OBS.',
    tips: [PERMISSION_FIX_TIP],
  }
}

function unreachable(address: string): ConnectionFailure {
  return {
    kind: 'unreachable',
    title: "Can't reach the OBS laptop",
    message: `Nothing answered at ${address}.`,
    tips: [
      'Make sure this phone is on the same Wi-Fi as the laptop, not mobile data or a guest network.',
      'Check that OBS is open on the laptop.',
      'In OBS, open Tools → WebSocket Server Settings and make sure “Enable WebSocket server” is ticked.',
      'Compare the IP and port with “Show Connect Info” in that window. The laptop IP can change after a restart.',
      'OBS must be version 28 or newer.',
    ],
  }
}

function unsupportedVersion(): ConnectionFailure {
  return {
    kind: 'unsupported-version',
    title: 'This OBS version is not supported',
    message: 'OBS answered, but its WebSocket server speaks a different protocol version than this app.',
    tips: ['Update OBS to the latest version.'],
  }
}

/** Turns any connect() failure into a message a volunteer can act on. */
export function describeConnectFailure(error: unknown, context: FailureContext): ConnectionFailure {
  // Safari/iOS blocks ws:// from an HTTPS page before any network traffic happens.
  if (error instanceof DOMException && error.name === 'SecurityError') {
    return {
      kind: 'insecure-blocked',
      title: 'This browser blocked the connection',
      message: 'The page is secure (https) but OBS uses an insecure connection (ws://), and this browser does not allow mixing them.',
      tips: [
        'On Android, open this page in Chrome.',
        'On iPhone, open the app from the laptop instead of the internet address. This is not set up yet.',
      ],
    }
  }

  if (context.permission === 'denied') return permissionBlocked()

  if (error instanceof TimeoutError) return unreachable(context.address)

  if (error instanceof OBSWebSocketError) {
    if (error.code === CLOSE_AUTHENTICATION_FAILED) {
      return context.hadPassword
        ? {
            kind: 'wrong-password',
            title: 'Wrong password',
            message: 'OBS rejected the password.',
            tips: ['On the laptop, open Tools → WebSocket Server Settings → Show Connect Info and copy the password exactly. It is case-sensitive.'],
          }
        : {
            kind: 'password-required',
            title: 'OBS needs a password',
            message: 'Authentication is turned on in OBS, so a password is required.',
            tips: ['On the laptop, open Tools → WebSocket Server Settings → Show Connect Info to see the password.'],
          }
    }
    if (error.code === CLOSE_UNSUPPORTED_RPC_VERSION) {
      return unsupportedVersion()
    }
  }

  return unreachable(context.address)
}

/**
 * For a connection that was working and then closed without the user asking.
 * @param closeCode The WebSocket close code, if the socket reported one.
 */
export function describeConnectionLost(closeCode?: number): ConnectionFailure {
  if (closeCode === CLOSE_SESSION_INVALIDATED) {
    return {
      kind: 'kicked',
      title: 'This phone was disconnected from the laptop',
      message: 'Someone at the OBS laptop removed this phone, so it will not reconnect by itself.',
      tips: ['If that was a mistake, tap Connect to join again.'],
    }
  }
  return {
    kind: 'connection-lost',
    title: 'Lost connection to OBS',
    message: 'The laptop stopped answering. OBS may have closed, or the Wi-Fi dropped.',
    tips: ['Check the Wi-Fi on this phone and that OBS is still open on the laptop.'],
  }
}

/**
 * For a request that failed while connected.
 * @param action What the user tried, completing "Couldn't …", e.g. "switch to Worship".
 */
/** `missingItem` names what a "not found" error refers to, e.g. "scene" or "audio source". */
export function describeRequestFailure(error: unknown, action: string, missingItem = 'scene'): Notice {
  const title = `Couldn't ${action}`

  if (error instanceof TimeoutError) {
    return {
      title,
      message: 'OBS did not answer in time. The Wi-Fi may be weak, or the laptop may be busy.',
      tips: ['Try again. If this keeps happening, move closer to the Wi-Fi router.'],
    }
  }

  if (error instanceof OBSWebSocketError) {
    switch (error.code) {
      case STATUS_RESOURCE_NOT_FOUND:
        return { title, message: `That ${missingItem} no longer exists in OBS. The list has been refreshed.`, tips: [] }
      case STATUS_OUTPUT_RUNNING:
        return { title, message: 'It is already running. Someone may have started it on the laptop.', tips: [] }
      case STATUS_OUTPUT_NOT_RUNNING:
        return { title, message: 'It has already stopped. Someone may have stopped it on the laptop.', tips: [] }
      case STATUS_STUDIO_MODE_NOT_ACTIVE:
        return { title, message: 'Studio Mode was just turned off on the laptop.', tips: ['Tap the scene again.'] }
      case STATUS_STUDIO_MODE_ACTIVE:
        return { title, message: 'Studio Mode was just turned on on the laptop.', tips: ['Tap the scene again.'] }
      case STATUS_NOT_READY:
        return { title, message: 'OBS is busy loading. This usually takes a few seconds.', tips: ['Try again in a moment.'] }
    }
    return { title, message: error.message || 'OBS returned an error.', tips: [] }
  }

  return { title, message: 'The connection to OBS was interrupted.', tips: ['Check that you are still connected, then try again.'] }
}
