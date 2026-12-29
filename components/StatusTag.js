import Icon from "./Icon";

// Every status in the app, with its words, colour and icon, so none of them relies on colour alone.
const STATUSES = {
  planning: { label: "Choosing channels", tone: "wait", icon: "dot" },
  drafting: { label: "Reviewing drafts", tone: "wait", icon: "dot" },
  launched: { label: "Live", tone: "good", icon: "check" },
  paused: { label: "Paused", tone: "wait", icon: "pause" },
  approved: { label: "Approved", tone: "good", icon: "check" },
  ready: { label: "To review", tone: "plain", icon: "dot" },
  blocked: { label: "Needs fixes", tone: "bad", icon: "alert" },
  unsaved: { label: "Unsaved edits", tone: "wait", icon: "edit" },
};

export default function StatusTag({ status }) {
  const { label, tone, icon } = STATUSES[status];
  return <span className={`tag ${tone}`}><Icon name={icon} />{label}</span>;
}

export function assetStatus(asset, edit) {
  if (edit) return "unsaved";
  if (asset.issues.length) return "blocked";
  return asset.status === "approved" ? "approved" : "ready";
}
