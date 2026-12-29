import Image from "next/image";
import icon from "../app/icon.svg";

export default function Brand() {
  return (
    <span className="brand">
      <Image src={icon} alt="" width={28} height={28} unoptimized />
      <span><strong>Campaign Planner</strong><small>Connected University</small></span>
    </span>
  );
}
