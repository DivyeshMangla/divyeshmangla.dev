let stop = () => {};

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Scrolls to a section with a soft start and stop. Any scroll, touch or key press from the visitor takes over. */
export function glideTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  stop();

  const view = window.innerHeight;
  const box = el.getBoundingClientRect();
  // pinned sections hold the camera for a while, so stop in the middle of that hold
  const pinned = el.firstElementChild && getComputedStyle(el.firstElementChild).position === 'sticky';
  const inset = pinned ? Math.max(0, box.height - view) / 2 : 0;
  const from = window.scrollY;
  const to = Math.min(from + box.top + inset, document.documentElement.scrollHeight - view);
  const distance = to - from;

  history.pushState(null, '', `#${id}`);
  el.tabIndex = -1;
  el.focus({ preventScroll: true });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top: to, behavior: 'instant' });
    return;
  }

  const duration = Math.min(1600, 700 + (Math.abs(distance) / view) * 180);
  const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const began = performance.now();
  let frame = 0;
  stop = () => {
    cancelAnimationFrame(frame);
    events.forEach((name) => window.removeEventListener(name, stop));
  };
  events.forEach((name) => window.addEventListener(name, stop, { passive: true }));

  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - began) / duration));
    window.scrollTo({ top: from + distance * ease(t), behavior: 'instant' });
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  frame = requestAnimationFrame(step);
}
