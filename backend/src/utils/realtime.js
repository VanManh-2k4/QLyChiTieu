// In-memory SSE client registry keyed by userId
const clientsByUser = new Map();

export function addRealtimeClient(userId, res) {
  const key = Number(userId);
  if (!clientsByUser.has(key)) {
    clientsByUser.set(key, new Set());
  }
  clientsByUser.get(key).add(res);
}

export function removeRealtimeClient(userId, res) {
  const key = Number(userId);
  const set = clientsByUser.get(key);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    clientsByUser.delete(key);
  }
}

export function emitToUser(userId, payload) {
  const key = Number(userId);
  const set = clientsByUser.get(key);
  if (!set || set.size === 0) return;

  const data = JSON.stringify({
    ...payload,
    timestamp: payload?.timestamp || new Date().toISOString(),
  });
  const frame = `event: update\ndata: ${data}\n\n`;

  for (const res of set) {
    try {
      res.write(frame);
    } catch {
      removeRealtimeClient(key, res);
    }
  }
}

export function getRealtimeStats() {
  let connections = 0;
  for (const set of clientsByUser.values()) {
    connections += set.size;
  }
  return { users: clientsByUser.size, connections };
}
