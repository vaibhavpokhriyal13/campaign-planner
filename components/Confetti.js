"use client";
import { useEffect } from "react";
import { CHANNELS } from "../lib/catalog.js";

const COLORS = Object.values(CHANNELS).map((channel) => channel.color);
const PIECES = Array.from({ length: 48 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  background: COLORS[i % COLORS.length],
  animationDelay: `${(i * 53) % 500}ms`,
  "--drift": `${((i * 29) % 160) - 80}px`,
}));

// One short burst in the channel colours, right after a launch.
export default function Confetti({ onDone }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 3200);
    return () => clearTimeout(timer);
  }, [onDone]);
  return <div className="confetti" aria-hidden="true">{PIECES.map((style, i) => <i key={i} style={style} />)}</div>;
}
