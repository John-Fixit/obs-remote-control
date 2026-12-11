import { useSyncExternalStore } from 'react'
import { connect, disconnect, getConnectionState, retryNow, subscribeToConnection } from '../lib/connection'

export function useObsConnection() {
  const state = useSyncExternalStore(subscribeToConnection, getConnectionState)
  return { state, connect, disconnect, retryNow }
}
