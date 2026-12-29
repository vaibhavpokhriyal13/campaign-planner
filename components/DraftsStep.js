"use client";
import { CHANNELS } from "../lib/catalog.js";
import AssetReview from "./AssetReview";
import StatusTag, { assetStatus } from "./StatusTag";

// A list of drafts on the left, the chosen one on the right. Unsaved edits are kept in
// PlanView (`edits`, by asset id), so moving to another draft does not lose them.
export default function DraftsStep({ plan, change, edits, setEdit, chosen, choose, goToLaunch }) {
  const waiting = plan.assets.filter((asset) => asset.status !== "approved");
  const asset = plan.assets.find((item) => item.id === chosen) ?? waiting[0] ?? plan.assets[0];
  const locked = plan.status === "launched";

  async function approve() {
    if (await change(`/assets/${asset.id}/approve`)) choose(waiting.find((item) => item.id !== asset.id)?.id ?? asset.id);
  }

  return (
    <div className="drafts">
      <div className="draft-list">
        <p className="muted" role="status">{plan.assets.length - waiting.length} of {plan.assets.length} approved</p>
        <div className="progress" aria-hidden="true">
          {plan.assets.map((item) => <i key={item.id} className={item.status} style={{ "--color": CHANNELS[item.channel]?.color }} />)}
        </div>
        <ul>
          {plan.assets.map((item) => (
            <li key={item.id}>
              <button aria-current={item.id === asset.id ? "true" : undefined} onClick={() => choose(item.id)}>
                <strong>{item.name}</strong>
                <StatusTag status={assetStatus(item, edits[item.id])} />
              </button>
            </li>
          ))}
        </ul>
        {!waiting.length && !locked && <button className="primary" onClick={goToLaunch}>Go to launch</button>}
      </div>
      <AssetReview key={asset.id} asset={asset} brief={plan.brief} locked={locked} change={change} approve={approve} edit={edits[asset.id]} setEdit={(content) => setEdit(asset.id, content)} />
    </div>
  );
}
