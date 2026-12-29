"use client";
import { useEffect } from "react";
import Icon from "./Icon";

const SHOWN_FOR_MS = 7000;

// A message that slides in from the right and leaves by itself.
export default function Toast({ title, children, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, SHOWN_FOR_MS);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="toast" role="status">
      <Icon name="send" />
      <div><strong>{title}</strong><p>{children}</p></div>
      <button className="quiet" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
    </div>
  );
}
