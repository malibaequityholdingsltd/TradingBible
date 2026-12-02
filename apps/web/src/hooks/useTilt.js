import { useEffect, useRef } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Lightweight pointer tilt for premium surfaces.
 *
 * The element stays flat for touch, reduced-motion and keyboard users. Values
 * are written to CSS custom properties so the visual treatment stays in CSS
 * and the hook never triggers a React render on pointer movement.
 */
export default function useTilt({ max = 7, scale = 1.012 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return undefined;
    if (window.matchMedia?.(REDUCED_MOTION).matches) return undefined;

    let frame = 0;
    let active = false;

    const reset = () => {
      active = false;
      cancelAnimationFrame(frame);
      el.classList.remove('is-tilting');
      el.style.removeProperty('--tb-tilt-x');
      el.style.removeProperty('--tb-tilt-y');
      el.style.removeProperty('--tb-tilt-scale');
      el.style.removeProperty('--tb-glow-x');
      el.style.removeProperty('--tb-glow-y');
    };

    const move = (event) => {
      if (event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      active = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--tb-tilt-x', `${((0.5 - y) * max).toFixed(2)}deg`);
        el.style.setProperty('--tb-tilt-y', `${((x - 0.5) * max).toFixed(2)}deg`);
        el.style.setProperty('--tb-tilt-scale', String(scale));
        el.style.setProperty('--tb-glow-x', `${(x * 100).toFixed(1)}%`);
        el.style.setProperty('--tb-glow-y', `${(y * 100).toFixed(1)}%`);
        if (!el.classList.contains('is-tilting')) el.classList.add('is-tilting');
      });
    };

    const leave = () => {
      if (active) reset();
    };

    el.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointercancel', reset);
    el.addEventListener('blur', reset);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointercancel', reset);
      el.removeEventListener('blur', reset);
    };
  }, [max, scale]);

  return ref;
}
