/** @typedef {{ ws: import('ws').WebSocket, activeSenderId: string | null, userName: string }} WsState */

/** @type {Map<string, import('ws').WebSocket>} */
export const senderToSocket = new Map();

/** @type {WeakMap<import('ws').WebSocket, WsState>} */
export const socketState = new WeakMap();

/**
 * @param {import('ws').WebSocket} ws
 * @param {string} userName
 */
export function attachSocket(ws, userName) {
  socketState.set(ws, { ws, activeSenderId: null, userName });
}

/**
 * @param {import('ws').WebSocket} ws
 * @returns {WsState | undefined}
 */
export function getState(ws) {
  return socketState.get(ws);
}

/**
 * @param {import('ws').WebSocket} ws
 * @param {string} senderId
 */
export function registerSender(ws, senderId) {
  const state = socketState.get(ws);
  if (!state) return;

  if (state.activeSenderId && state.activeSenderId !== senderId) {
    senderToSocket.delete(state.activeSenderId);
  }

  state.activeSenderId = senderId;
  senderToSocket.set(senderId, ws);
}

/**
 * @param {string} senderId
 * @returns {import('ws').WebSocket | undefined}
 */
export function findSocket(senderId) {
  return senderToSocket.get(senderId);
}

/**
 * @param {import('ws').WebSocket} ws
 */
export function cleanupSocket(ws) {
  const state = socketState.get(ws);
  if (state?.activeSenderId) {
    senderToSocket.delete(state.activeSenderId);
  }
  socketState.delete(ws);
}
