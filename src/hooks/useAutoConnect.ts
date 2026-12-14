import { useEffect } from 'react'
import { validateHost, validatePort } from '../lib/address'
import { connect, getConnectionState, isFatalFailure, subscribeToConnection } from '../lib/connection'
import { loadSavedConnection, setAutoConnect } from '../lib/storage'

/**
 * Connects when the page opens if the last connection succeeded with details saved on this phone
 * (Chrome may reload a background tab). Turns that off when the user disconnects, stops or
 * cancels, when the saved details stop working, or when the laptop kicks this phone.
 */
export function useAutoConnect(): void {
  useEffect(() => {
    const saved = loadSavedConnection()
    const host = validateHost(saved.host)
    const port = validatePort(saved.port)
    // Same rule as the connect screen: all three details, including the password, must be saved.
    if (saved.autoConnect && host.ok && port.ok && saved.password !== '') {
      void connect({ host: host.value, port: port.value, password: saved.password })
    }

    let previousStatus = getConnectionState().status
    return subscribeToConnection(() => {
      const current = getConnectionState()
      const justDisconnected = current.status === 'disconnected' && previousStatus !== 'disconnected'
      // No failure means the user chose to disconnect; a fatal one means the saved details are wrong or the laptop kicked this phone.
      if (justDisconnected && (current.failure === null || isFatalFailure(current.failure))) {
        setAutoConnect(false)
      }
      previousStatus = current.status
    })
  }, [])
}
