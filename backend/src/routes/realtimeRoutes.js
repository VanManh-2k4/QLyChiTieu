import { Router } from 'express';
import { verifyToken } from '../utils/jwt.js';
import * as userRepository from '../repositories/userRepository.js';
import { addRealtimeClient, removeRealtimeClient } from '../utils/realtime.js';

const router = Router();

router.get('/', (req, res) => {
  const header = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  const token =
    header && header.startsWith('Bearer ') ? header.slice(7) : queryToken;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  let user;
  try {
    const decoded = verifyToken(token);
    if (decoded?.purpose === '2fa') {
      return res.status(401).json({ message: '2FA verification required' });
    }
    user = userRepository.findById(decoded.sub);
    if (!user || user.isDeleted) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  addRealtimeClient(user.id, res);

  // Send initial handshake event
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      ok: true,
      userId: user.id,
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  // Heartbeat keep-alive every 25s
  const heartbeat = setInterval(() => {
    try {
      res.write(`: ping ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      removeRealtimeClient(user.id, res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeRealtimeClient(user.id, res);
  });
});

export default router;
