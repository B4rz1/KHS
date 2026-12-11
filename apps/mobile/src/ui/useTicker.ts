import { useEffect, useState } from 'react';

/** Milliseconds since mount, updated about 30 times a second. Drives the drawn animations. */
export function useTicker(active = true, fps = 30): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = Date.now();
    let raf = 0;
    let last = 0;
    const step = () => {
      const now = Date.now() - start;
      if (now - last >= 1000 / fps) {
        last = now;
        setT(now);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, fps]);
  return t;
}
