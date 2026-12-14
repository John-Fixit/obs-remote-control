import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useObsConnection } from '../hooks/useObsConnection'
import { validateHost, validatePort } from '../lib/address'
import { forgetSavedPassword, loadSavedConnection, saveConnection, setAutoConnect } from '../lib/storage'
import { AppHeader } from './AppHeader'
import { ErrorMessage } from './ErrorMessage'
import { LocalNetworkNotice } from './LocalNetworkNotice'
import { SetupHelp } from './SetupHelp'
import { Spinner } from './Spinner'
import { TextField } from './TextField'

interface FieldErrors {
  host?: string
  port?: string
  password?: string
}

export function ConnectScreen() {
  const { state, connect, disconnect } = useObsConnection()
  const [saved] = useState(loadSavedConnection)
  const [host, setHost] = useState(saved.host)
  const [port, setPort] = useState(saved.port)
  const [password, setPassword] = useState(saved.password)
  const [rememberPassword, setRememberPassword] = useState(saved.rememberPassword)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const hostRef = useRef<HTMLInputElement>(null)
  const portRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  // The scenes page may have been scrolled down, which would leave the reason for the disconnect out of view.
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const isConnecting = state.status === 'connecting'
  const failure = state.status === 'disconnected' ? state.failure : null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const hostCheck = validateHost(host)
    const portCheck = validatePort(port)
    const passwordMissing = password === ''
    setErrors({
      host: hostCheck.ok ? undefined : hostCheck.message,
      port: portCheck.ok ? undefined : portCheck.message,
      password: passwordMissing ? 'Enter the OBS password. It is under Show Connect Info on the laptop.' : undefined,
    })
    // Nothing is sent to OBS until all three fields are filled in correctly.
    if (!hostCheck.ok) return hostRef.current?.focus()
    if (!portCheck.ok) return portRef.current?.focus()
    if (passwordMissing) return passwordRef.current?.focus()

    setHost(hostCheck.value)
    // Auto-connect stays off until these details have actually worked.
    saveConnection({ host: hostCheck.value, port: String(portCheck.value), password, rememberPassword, autoConnect: false })
    void connect({ host: hostCheck.value, port: portCheck.value, password }).then((connected) => {
      // Only possible when the phone holds everything needed, including the password.
      if (connected) setAutoConnect(rememberPassword)
    })
  }

  function handleRememberChange(checked: boolean) {
    setRememberPassword(checked)
    if (!checked) forgetSavedPassword()
  }

  return (
    <div className="mx-auto w-full max-w-5xl lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
      <section aria-labelledby="connect-title" className="motion-safe:animate-fade-in">
        <AppHeader state={state} />

        <h1 id="connect-title" className="mt-10 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Connect to the OBS laptop
        </h1>
        <p className="mt-3 text-lg text-ink-300">Your phone and the laptop must be on the same Wi-Fi.</p>

        {failure && (
          <div className="mt-8">
            <ErrorMessage notice={failure} />
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <fieldset disabled={isConnecting} className="space-y-6">
            <legend className="sr-only">OBS connection details</legend>
            <div className="flex gap-3">
              <TextField
                ref={hostRef}
                className="min-w-0 flex-1"
                label="Laptop IP address"
                placeholder="192.168.1.20"
                value={host}
                error={errors.host}
                onChange={(event) => {
                  setHost(event.target.value)
                  setErrors((prev) => ({ ...prev, host: undefined }))
                }}
                type="text"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="next"
              />
              <TextField
                ref={portRef}
                className="w-28 shrink-0"
                label="Port"
                value={port}
                error={errors.port}
                onChange={(event) => {
                  setPort(event.target.value)
                  setErrors((prev) => ({ ...prev, port: undefined }))
                }}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="next"
              />
            </div>

            <TextField
              ref={passwordRef}
              label="Password"
              value={password}
              error={errors.password}
              onChange={(event) => {
                setPassword(event.target.value)
                setErrors((prev) => ({ ...prev, password: undefined }))
              }}
              type={showPassword ? 'text' : 'password'}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="go"
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-pressed={showPassword}
                  className="h-14 min-w-16 rounded-xl px-3 text-sm font-medium text-signal-300 outline-none hover:bg-ink-800 focus-visible:ring-4 focus-visible:ring-signal-400/30"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              }
            />

            <label className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border border-ink-800 bg-ink-900/60 px-4 py-3 transition-colors hover:border-ink-700 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-signal-400/30">
              <input
                type="checkbox"
                checked={rememberPassword}
                onChange={(event) => handleRememberChange(event.target.checked)}
                className="size-6 shrink-0 accent-signal-400 outline-none"
              />
              <span>
                <span className="block font-medium">Remember password on this phone</span>
                <span className="block text-sm text-ink-500">
                  The app will reconnect by itself when you reopen it. Anyone using this phone could connect to OBS.
                </span>
              </span>
            </label>
          </fieldset>

          <div className="mt-8 space-y-3">
            <button
              type="submit"
              disabled={isConnecting}
              className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-signal-400 text-lg font-semibold text-ink-950 shadow-[0_10px_40px_-12px] shadow-signal-400/50 transition outline-none hover:bg-signal-300 focus-visible:ring-4 focus-visible:ring-signal-400/40 active:scale-[0.99] disabled:cursor-wait disabled:opacity-80 motion-reduce:transition-none"
            >
              {isConnecting ? (
                <>
                  <Spinner />
                  Connecting…
                </>
              ) : (
                'Connect'
              )}
            </button>

            {isConnecting && (
              <>
                <p aria-live="polite" className="text-center text-ink-300">
                  {state.waitingForPermission
                    ? 'If Chrome asks to access devices on your local network, tap Allow.'
                    : `Contacting OBS at ${state.address}…`}
                </p>
                <button
                  type="button"
                  onClick={disconnect}
                  className="h-16 w-full rounded-2xl border border-ink-700 text-lg font-medium text-ink-100 outline-none hover:bg-ink-900 focus-visible:ring-4 focus-visible:ring-signal-400/30"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </form>
      </section>

      <aside className="mt-12 space-y-4 lg:mt-[4.75rem]">
        <LocalNetworkNotice />
        <SetupHelp />
      </aside>
    </div>
  )
}
