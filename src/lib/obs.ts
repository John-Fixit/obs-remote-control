import OBSWebSocket, { type OBSRequestTypes, type OBSResponseTypes } from 'obs-websocket-js'
import { withTimeout } from './timeout'

class ObsClient extends OBSWebSocket {
  /**
   * Drops the connection immediately. obs.disconnect() waits for the close handshake, and
   * obs.connect() waits for that first; on a dead Wi-Fi link the handshake may never finish.
   */
  closeNow(): void {
    const socket = this.socket
    if (!socket) return
    // Run the library's own close handling so its state is reset and ConnectionClosed is emitted.
    socket.onclose?.call(socket, new CloseEvent('close', { code: 1006, reason: 'Closed by OBS Remote' }))
    // The library has detached its handlers by now, so this only tells the browser to let go.
    socket.close()
  }
}

/** The single OBS WebSocket client for the whole app. Only hooks and lib/ use it. */
export const obs = new ObsClient()

const REQUEST_TIMEOUT_MS = 5_000

/**
 * obs.call with a timeout. obs-websocket-js never settles a pending request if the
 * connection dies, which would leave a button waiting forever.
 */
export function callObs<Type extends keyof OBSRequestTypes>(
  requestType: Type,
  requestData?: OBSRequestTypes[Type],
): Promise<OBSResponseTypes[Type]> {
  return withTimeout(obs.call(requestType, requestData), REQUEST_TIMEOUT_MS)
}
