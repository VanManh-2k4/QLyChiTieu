import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MOTION_EASE } from './Motion.jsx';

const IGNORED_TAGS = new Set([
  'HTML',
  'BODY',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'SVG',
  'PATH',
  'CIRCLE',
  'RECT',
  'LINE',
  'POLYGON',
  'POLYLINE',
  'G',
  'CANVAS',
  'IMG',
  'VIDEO',
  'AUDIO',
  'IFRAME',
]);

const HOVER_DELAY_MS = 120;
const VIEWPORT_PADDING = 12;
const TOOLTIP_OFFSET = 10;

function isSimpleInlineTextContainer(el) {
  if (el.childElementCount === 0) return true;
  if (el.childElementCount > 8) return false;
  for (let i = 0; i < el.children.length; i += 1) {
    const child = el.children[i];
    const cStyle = window.getComputedStyle(child);
    if (cStyle.position === 'absolute' || cStyle.position === 'fixed') {
      return false;
    }
    const display = cStyle.display || '';
    if (
      !display.startsWith('inline') &&
      display !== 'contents' &&
      child.tagName !== 'SVG'
    ) {
      return false;
    }
  }
  return true;
}

function getElementFullText(el) {
  const explicit = el.getAttribute('data-full-text');
  if (explicit && explicit.trim()) return explicit.trim();

  const raw = (el.innerText || el.textContent || '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return raw;
}

function isElementTruncated(el) {
  if (!el || el.nodeType !== 1) return false;
  if (IGNORED_TAGS.has(el.tagName)) return false;
  if (el.hasAttribute('data-overflow-tooltip-ignore')) return false;

  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;

  const overflowXClipped =
    style.overflowX === 'hidden' || style.overflowX === 'clip';
  const overflowYClipped =
    style.overflowY === 'hidden' || style.overflowY === 'clip';

  if (!overflowXClipped && !overflowYClipped) return false;

  const borderX =
    parseFloat(style.borderLeftWidth || '0') +
    parseFloat(style.borderRightWidth || '0');
  const borderY =
    parseFloat(style.borderTopWidth || '0') +
    parseFloat(style.borderBottomWidth || '0');

  const innerWidth = Math.max(0, rect.width - borderX);
  const innerHeight = Math.max(0, rect.height - borderY);

  const hasEllipsis = style.textOverflow === 'ellipsis';
  const isNowrap = style.whiteSpace === 'nowrap';
  const webkitLineClamp =
    style.webkitLineClamp || style.getPropertyValue('-webkit-line-clamp');
  const hasLineClamp =
    Boolean(webkitLineClamp) &&
    webkitLineClamp !== 'none' &&
    webkitLineClamp !== '0';

  const simpleText = isSimpleInlineTextContainer(el);

  const horizontallyTruncated =
    overflowXClipped &&
    (hasEllipsis || (isNowrap && simpleText) || simpleText) &&
    el.scrollWidth > Math.ceil(innerWidth) + 0.5;

  const verticallyTruncated =
    overflowYClipped &&
    (hasLineClamp || simpleText) &&
    el.scrollHeight > Math.ceil(innerHeight) + 1;

  if (!horizontallyTruncated && !verticallyTruncated) return false;

  return Boolean(getElementFullText(el));
}

function findTruncatedTarget(startNode) {
  let node = startNode;
  if (node && node.nodeType === 3) {
    node = node.parentElement;
  }
  if (!node || node.nodeType !== 1) return null;
  if (
    node.closest?.(
      '[data-overflow-tooltip-portal], [data-overflow-tooltip-ignore]'
    )
  ) {
    return null;
  }

  let current = node;
  let depth = 0;
  while (
    current &&
    current !== document.body &&
    current !== document.documentElement &&
    depth < 6
  ) {
    if (isElementTruncated(current)) {
      return current;
    }
    current = current.parentElement;
    depth += 1;
  }
  return null;
}

export function GlobalOverflowTooltip() {
  const [tooltip, setTooltip] = useState(null);
  const [coords, setCoords] = useState(null);

  const activeTargetRef = useRef(null);
  const hoverTimerRef = useRef(null);
  const tooltipRef = useRef(null);
  const stashedTitlesRef = useRef([]);
  const seqRef = useRef(0);

  const restoreStashedTitles = useCallback(() => {
    if (stashedTitlesRef.current.length === 0) return;
    stashedTitlesRef.current.forEach(({ el, title }) => {
      if (el && el.isConnected && !el.hasAttribute('title')) {
        el.setAttribute('title', title);
      }
    });
    stashedTitlesRef.current = [];
  }, []);

  const stashAncestorTitles = useCallback(
    (target) => {
      restoreStashedTitles();
      let cur = target;
      let depth = 0;
      while (cur && cur !== document.body && depth < 4) {
        if (cur.hasAttribute?.('title')) {
          const titleVal = cur.getAttribute('title');
          if (titleVal) {
            stashedTitlesRef.current.push({ el: cur, title: titleVal });
            cur.removeAttribute('title');
          }
        }
        cur = cur.parentElement;
        depth += 1;
      }
    },
    [restoreStashedTitles]
  );

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const hideTooltip = useCallback(() => {
    clearHoverTimer();
    restoreStashedTitles();
    activeTargetRef.current = null;
    setTooltip(null);
    setCoords(null);
  }, [clearHoverTimer, restoreStashedTitles]);

  const showForTarget = useCallback(
    (target, immediate = false) => {
      const text = getElementFullText(target);
      if (!text) {
        hideTooltip();
        return;
      }

      clearHoverTimer();
      activeTargetRef.current = target;
      stashAncestorTitles(target);

      const trigger = () => {
        if (activeTargetRef.current !== target || !target.isConnected) return;
        const freshText = getElementFullText(target);
        if (!freshText) {
          hideTooltip();
          return;
        }
        seqRef.current += 1;
        setTooltip({ id: seqRef.current, target, text: freshText });
      };

      if (immediate) {
        trigger();
      } else {
        hoverTimerRef.current = window.setTimeout(trigger, HOVER_DELAY_MS);
      }
    },
    [clearHoverTimer, hideTooltip, stashAncestorTitles]
  );

  useEffect(() => {
    const handleMouseOver = (e) => {
      const matched = findTruncatedTarget(e.target);
      if (!matched) {
        if (activeTargetRef.current) {
          hideTooltip();
        }
        return;
      }
      if (matched === activeTargetRef.current) return;
      const alreadyVisible = Boolean(tooltipRef.current);
      showForTarget(matched, alreadyVisible);
    };

    const handleMouseOut = (e) => {
      if (!activeTargetRef.current) return;
      const next = e.relatedTarget;
      if (!next) {
        hideTooltip();
        return;
      }
      if (
        activeTargetRef.current.contains(next) ||
        next === activeTargetRef.current
      ) {
        return;
      }
      const nextMatched = findTruncatedTarget(next);
      if (nextMatched === activeTargetRef.current) return;
      if (!nextMatched) {
        hideTooltip();
      }
    };

    const handleFocusIn = (e) => {
      const matched = findTruncatedTarget(e.target);
      if (matched) {
        showForTarget(matched, false);
      }
    };

    const handleFocusOut = () => {
      hideTooltip();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        hideTooltip();
      }
    };

    document.addEventListener('mouseover', handleMouseOver, true);
    document.addEventListener('mouseout', handleMouseOut, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);
    document.addEventListener('mousedown', hideTooltip, true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('mouseleave', hideTooltip);
    window.addEventListener('scroll', hideTooltip, true);
    window.addEventListener('resize', hideTooltip);
    window.addEventListener('blur', hideTooltip);

    return () => {
      clearHoverTimer();
      restoreStashedTitles();
      document.removeEventListener('mouseover', handleMouseOver, true);
      document.removeEventListener('mouseout', handleMouseOut, true);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      document.removeEventListener('mousedown', hideTooltip, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('mouseleave', hideTooltip);
      window.removeEventListener('scroll', hideTooltip, true);
      window.removeEventListener('resize', hideTooltip);
      window.removeEventListener('blur', hideTooltip);
    };
  }, [clearHoverTimer, hideTooltip, restoreStashedTitles, showForTarget]);

  useLayoutEffect(() => {
    if (!tooltip?.target || !tooltipRef.current) return;
    if (!tooltip.target.isConnected) {
      hideTooltip();
      return;
    }

    const targetRect = tooltip.target.getBoundingClientRect();
    const tipRect = tooltipRef.current.getBoundingClientRect();

    const targetCenterX = targetRect.left + targetRect.width / 2;
    const rawLeft = targetCenterX - tipRect.width / 2;
    const maxLeft = Math.max(
      VIEWPORT_PADDING,
      window.innerWidth - tipRect.width - VIEWPORT_PADDING
    );
    const left = Math.min(Math.max(VIEWPORT_PADDING, rawLeft), maxLeft);

    let placement = 'top';
    let top = targetRect.top - tipRect.height - TOOLTIP_OFFSET;
    if (top < VIEWPORT_PADDING) {
      const bottomCandidate = targetRect.bottom + TOOLTIP_OFFSET;
      if (bottomCandidate + tipRect.height <= window.innerHeight - VIEWPORT_PADDING) {
        placement = 'bottom';
        top = bottomCandidate;
      } else {
        top = Math.max(VIEWPORT_PADDING, top);
      }
    }

    const arrowLeft = Math.min(
      Math.max(14, targetCenterX - left),
      Math.max(14, tipRect.width - 14)
    );

    setCoords({ top, left, placement, arrowLeft });
  }, [tooltip, hideTooltip]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {tooltip && (
        <motion.div
          ref={tooltipRef}
          key="global-overflow-tooltip"
          role="tooltip"
          data-ds=""
          data-overflow-tooltip-portal=""
          initial={{
            opacity: 0,
            scale: 0.96,
            y: coords?.placement === 'bottom' ? -4 : 4,
          }}
          animate={{
            opacity: coords ? 1 : 0,
            scale: 1,
            y: 0,
          }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.14, ease: MOTION_EASE }}
          style={{
            position: 'fixed',
            top: coords ? `${coords.top}px` : '-9999px',
            left: coords ? `${coords.left}px` : '-9999px',
            zIndex: 9999,
            borderColor: 'var(--app-border-strong)',
          }}
          className="pointer-events-none max-w-[min(360px,calc(100vw-24px))] rounded-xl border ds-glass-strong px-3 py-2 text-xs font-medium leading-relaxed text-app-text shadow-ds-lg whitespace-pre-wrap break-words"
        >
          {tooltip.text}
          {coords && (
            <span
              aria-hidden="true"
              style={{
                left: `${coords.arrowLeft}px`,
                backgroundColor: 'var(--app-surface-elevated)',
                borderColor: 'var(--app-border-strong)',
              }}
              className={
                coords.placement === 'bottom'
                  ? 'absolute -top-[5px] h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-l border-t'
                  : 'absolute -bottom-[5px] h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b border-r'
              }
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
