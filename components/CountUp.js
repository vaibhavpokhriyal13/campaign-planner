"use client";
import { useEffect, useRef, useState } from "react";

const DURATION_MS = 350;

// Shows a number that runs to its new value instead of jumping.
export default function CountUp({ value, format = String }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    const from = current.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = calm ? 1 : Math.min(1, Math.max(0, now - start) / DURATION_MS);
      const eased = 1 - (1 - progress) ** 3; // fast first, then slows down
      current.current = Math.round(from + (value - from) * eased);
      setShown(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return format(shown);
}
