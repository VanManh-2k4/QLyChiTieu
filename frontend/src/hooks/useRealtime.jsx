import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from './useAuth.jsx';

const RealtimeContext = createContext({
  connected: false,
  lastEvent: null,
  subscribe: () => () => {},
});

export function RealtimeProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const subscribersRef = useRef(new Set());
  const lastFocusSyncRef = useRef(0);

  const notifySubscribers = useCallback((eventPayload) => {
    const domains = Array.isArray(eventPayload?.domains) ? eventPayload.domains : ['*'];
    for (const sub of subscribersRef.current) {
      const matches =
        sub.domains.includes('*') ||
        domains.includes('*') ||
        sub.domains.some((d) => domains.includes(d));
      if (matches) {
        try {
          sub.callback(eventPayload);
        } catch {
          // Ignore subscriber errors
        }
      }
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setConnected(false);
      return undefined;
    }

    const url = `/api/events?token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);

    const handleConnected = () => {
      setConnected(true);
    };

    const handleUpdate = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        setLastEvent(parsed);
        notifySubscribers(parsed);
      } catch {
        // Ignore malformed SSE frame
      }
    };

    source.addEventListener('connected', handleConnected);
    source.addEventListener('update', handleUpdate);
    source.onopen = () => setConnected(true);
    source.onerror = () => {
      // EventSource automatically retries with backoff
      setConnected(false);
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 3000) return;
      lastFocusSyncRef.current = now;
      notifySubscribers({
        type: 'focus_sync',
        domains: ['*'],
        timestamp: new Date(now).toISOString(),
      });
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      source.removeEventListener('connected', handleConnected);
      source.removeEventListener('update', handleUpdate);
      source.close();
      setConnected(false);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [isAuthenticated, token, notifySubscribers]);

  const subscribe = useCallback((domains, callback) => {
    const entry = {
      domains: Array.isArray(domains) ? domains : [domains],
      callback,
    };
    subscribersRef.current.add(entry);
    return () => {
      subscribersRef.current.delete(entry);
    };
  }, []);

  const value = useMemo(
    () => ({ connected, lastEvent, subscribe }),
    [connected, lastEvent, subscribe]
  );

  return (
    <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
  );
}

export function useRealtimeStatus() {
  const { connected, lastEvent } = useContext(RealtimeContext);
  return { connected, lastEvent };
}

/**
 * Subscribe to real-time updates for one or more domains (e.g. ['dashboard', 'transactions']).
 * Automatically debounces rapid bursts and avoids stale closures.
 */
export function useRealtime(domains, onUpdate, { debounceMs = 120, enabled = true } = {}) {
  const { subscribe } = useContext(RealtimeContext);
  const callbackRef = useRef(onUpdate);
  callbackRef.current = onUpdate;

  const domainKey = Array.isArray(domains) ? domains.join('|') : String(domains || '*');

  useEffect(() => {
    if (!enabled) return undefined;
    let timer = null;
    const list = domainKey.split('|').filter(Boolean);

    const unsubscribe = subscribe(list.length > 0 ? list : ['*'], (payload) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        callbackRef.current?.(payload);
      }, debounceMs);
    });

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, [domainKey, debounceMs, enabled, subscribe]);
}
