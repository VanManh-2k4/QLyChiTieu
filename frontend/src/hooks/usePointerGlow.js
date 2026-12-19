import { useCallback, useEffect, useRef } from 'react';

function canUsePointerGlow() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return finePointer && !reducedMotion;
}

/**
 * High-performance cursor tracking hook using requestAnimationFrame and CSS custom properties.
 * Updates --mx, --my, --glow-opacity (and optional --tilt-x / --tilt-y) directly on the DOM node
 * to achieve 60-120fps fluid light & depth effects with zero React re-renders.
 */
export function usePointerGlow({
  tilt = false,
  maxTilt = 2.6,
  disabled = false,
} = {}) {
  const nodeRef = useRef(null);
  const rafRef = useRef(null);
  const latestPosRef = useRef(null);
  const enabledRef = useRef(false);

  useEffect(() => {
    enabledRef.current = !disabled && canUsePointerGlow();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [disabled]);

  const flushFrame = useCallback(() => {
    rafRef.current = null;
    const el = nodeRef.current;
    const pos = latestPosRef.current;
    if (!el || !pos) return;

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = pos.clientX - rect.left;
    const y = pos.clientY - rect.top;

    el.style.setProperty('--mx', `${x.toFixed(1)}px`);
    el.style.setProperty('--my', `${y.toFixed(1)}px`);
    el.style.setProperty('--glow-opacity', '1');

    if (tilt) {
      const normX = (x / rect.width - 0.5) * 2; // -1 .. 1
      const normY = (y / rect.height - 0.5) * 2; // -1 .. 1
      const rotateY = (normX * maxTilt).toFixed(2);
      const rotateX = (-normY * maxTilt).toFixed(2);
      el.style.setProperty('--tilt-x', `${rotateX}deg`);
      el.style.setProperty('--tilt-y', `${rotateY}deg`);
    }
  }, [tilt, maxTilt]);

  const onPointerMove = useCallback(
    (e) => {
      if (!enabledRef.current || e.pointerType === 'touch') return;
      latestPosRef.current = { clientX: e.clientX, clientY: e.clientY };
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(flushFrame);
      }
    },
    [flushFrame]
  );

  const onPointerLeave = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = nodeRef.current;
    if (!el) return;
    el.style.setProperty('--glow-opacity', '0');
    if (tilt) {
      el.style.setProperty('--tilt-x', '0deg');
      el.style.setProperty('--tilt-y', '0deg');
    }
  }, [tilt]);

  const setRef = useCallback((el) => {
    nodeRef.current = el;
  }, []);

  return {
    ref: setRef,
    nodeRef,
    pointerProps: {
      onPointerMove,
      onPointerLeave,
    },
  };
}
