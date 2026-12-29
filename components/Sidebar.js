"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Brand from "./Brand";
import Icon from "./Icon";
import SignOut from "./SignOut";
import { askBeforeLeaving } from "./unsaved";

export default function Sidebar({ name }) {
  const path = usePathname();
  const link = (href, icon, label, current) => (
    <Link href={href} onNavigate={askBeforeLeaving} aria-current={current ? "page" : undefined}><Icon name={icon} />{label}</Link>
  );
  return (
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Main">
        {link("/", "list", "Plans", path === "/" || path.startsWith("/plans"))}
        {link("/new", "plus", "New plan", path === "/new")}
      </nav>
      <div className="who">
        <span><strong>{name}</strong><small>Marketing</small></span>
        <SignOut className="quiet" />
      </div>
    </aside>
  );
}
