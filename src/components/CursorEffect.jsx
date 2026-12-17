import React, { useEffect, useRef, useState } from 'react';

/**
 * CursorEffect — Smooth Dolphin-style interactive cursor follower
 * - Active only on desktop fine-pointer devices (disabled on touch & reduced-motion)
 * - Three synced GPU-accelerated layers: ambient aura spotlight, magnetic outer ring, and crisp core dot
 * - Expands smoothly on interactive elements (buttons, links, cards) and compresses on click
 */
export default function CursorEffect() {
  const [enabled, setEnabled] = useState(false);
  const auraRef = useRef(null);
  const ringRef = useRef(null);
  const dotRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateEnabled = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };

    updateEnabled();
    finePointer.addEventListener?.('change', updateEnabled);
    reducedMotion.addEventListener?.('change', updateEnabled);

    return () => {
      finePointer.removeEventListener?.('change', updateEnabled);
      reducedMotion.removeEventListener?.('change', updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let rafId = null;
    let visible = false;
    let isHovering = false;
    let isPressed = false;

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const aura = { x: target.x, y: target.y };
    const ring = { x: target.x, y: target.y };
    const dot = { x: target.x, y: target.y };

    const interactiveSelector =
      'a, button, [role="button"], input[type="submit"], input[type="button"], select, label[for], .pv-reveal-card, .pv-nav-pill-btn, .pv-nav-action-btn';

    const setVisibility = (show) => {
      visible = show;
      const opacity = show ? '1' : '0';
      if (auraRef.current) auraRef.current.style.opacity = show ? '0.85' : '0';
      if (ringRef.current) ringRef.current.style.opacity = opacity;
      if (dotRef.current) dotRef.current.style.opacity = opacity;
    };

    const handleMouseMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!visible) setVisibility(true);

      const el = e.target;
      const hoveringInteractive = Boolean(el && el.closest && el.closest(interactiveSelector));
      if (hoveringInteractive !== isHovering) {
        isHovering = hoveringInteractive;
      }
    };

    const handleMouseDown = () => {
      isPressed = true;
    };

    const handleMouseUp = () => {
      isPressed = false;
    };

    const handleMouseLeave = () => {
      setVisibility(false);
    };

    const animate = () => {
      aura.x += (target.x - aura.x) * 0.09;
      aura.y += (target.y - aura.y) * 0.09;

      ring.x += (target.x - ring.x) * 0.18;
      ring.y += (target.y - ring.y) * 0.18;

      dot.x += (target.x - dot.x) * 0.45;
      dot.y += (target.y - dot.y) * 0.45;

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${aura.x - 150}px, ${aura.y - 150}px, 0)`;
      }

      if (ringRef.current) {
        const ringScale = isPressed ? 0.78 : isHovering ? 1.45 : 1;
        ringRef.current.style.transform = `translate3d(${ring.x - 18}px, ${ring.y - 18}px, 0) scale(${ringScale})`;
        ringRef.current.style.borderColor = isHovering
          ? 'rgba(37, 99, 235, 0.85)'
          : 'rgba(17, 17, 17, 0.42)';
        ringRef.current.style.backgroundColor = isHovering
          ? 'rgba(37, 99, 235, 0.08)'
          : 'transparent';
      }

      if (dotRef.current) {
        const dotScale = isPressed ? 1.5 : isHovering ? 0.65 : 1;
        dotRef.current.style.transform = `translate3d(${dot.x - 3.5}px, ${dot.y - 3.5}px, 0) scale(${dotScale})`;
        dotRef.current.style.backgroundColor = isHovering ? '#2563EB' : '#111111';
      }

      rafId = window.requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" style={{ pointerEvents: 'none' }}>
      {/* 1. Soft Ambient Cursor Aura */}
      <div
        ref={auraRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '300px',
          height: '300px',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.11) 0%, rgba(124, 58, 237, 0.05) 45%, transparent 72%)',
          pointerEvents: 'none',
          zIndex: 99990,
          opacity: 0,
          transition: 'opacity 0.25s ease',
          willChange: 'transform'
        }}
      />

      {/* 2. Trailing Magnetic Ring */}
      <div
        ref={ringRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          border: '1.5px solid rgba(17, 17, 17, 0.42)',
          backgroundColor: 'transparent',
          pointerEvents: 'none',
          zIndex: 99998,
          opacity: 0,
          transition: 'opacity 0.2s ease, border-color 0.2s ease, background-color 0.2s ease',
          willChange: 'transform'
        }}
      />

      {/* 3. Crisp Core Dot */}
      <div
        ref={dotRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '7px',
          height: '7px',
          borderRadius: '50%',
          backgroundColor: '#111111',
          pointerEvents: 'none',
          zIndex: 99999,
          opacity: 0,
          transition: 'opacity 0.2s ease, background-color 0.2s ease',
          willChange: 'transform'
        }}
      />
    </div>
  );
}
