"use client";
import { useRef, useState } from "react";
import ActionButton from "./ActionButton";
import AssetPreview from "./AssetPreview";
import BudgetBar from "./BudgetBar";
import Confetti from "./Confetti";
import Icon from "./Icon";
import { dollars } from "../lib/money.js";
import StatusTag, { assetStatus } from "./StatusTag";

export default function LaunchStep(props) {
  return props.plan.status === "launched" ? <Live {...props} /> : <ReadyToLaunch {...props} />;
}

function Live({ plan, change, justLaunched, endCelebration }) {
  const dialog = useRef(null);
  const [visited, setVisited] = useState(null);

  function visit(item) {
    setVisited(plan.assets.find((asset) => asset.id === item.assetId));
    dialog.current.showModal();
  }

  return (
    <section className={justLaunched ? "panel going-live" : "panel"}>
      {justLaunched && <Confetti onDone={endCelebration} />}
      <div className="section-head">
        <h2>These campaigns are live</h2>
        <ActionButton onClick={() => change("/pause")}><Icon name="pause" />Pause and correct</ActionButton>
      </div>
      <p className="muted">This is a simulation. Nothing was sent to a real ad platform. Found a mistake? Pause, fix it, and launch again.</p>
      <BudgetBar options={plan.options} budget={plan.totals.budget} />
      <ul className="rows">
        {plan.live.map((item, index) => (
          <li key={item.reference} style={{ animationDelay: `${index * 90}ms` }}>
            <i className="live-dot" aria-hidden="true" />
            <strong>{item.name}</strong>
            <span>{item.budget === null ? "No budget" : dollars(item.budget)}</span>
            <code>{item.reference}</code>
            <button aria-label={`Visit ${item.name}`} onClick={() => visit(item)}><Icon name="eye" />Visit</button>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} aria-labelledby="visit-title">
        <h2 id="visit-title">{visited?.name}</h2>
        <p className="demo-note">This is a demo, so there is no real ad to visit. This is what would be live.</p>
        {visited && <AssetPreview asset={visited} brief={plan.brief} />}
        <footer className="actions"><button className="primary" onClick={() => dialog.current.close()}>Close</button></footer>
      </dialog>
    </section>
  );
}

function ReadyToLaunch({ plan, change, edits, review }) {
  const dialog = useRef(null);
  const word = plan.status === "paused" ? "Relaunch" : "Launch";
  const unsaved = plan.assets.filter((asset) => edits[asset.id]).map((asset) => `${asset.name} has unsaved edits. Save or discard them.`);
  const waiting = [...unsaved, ...plan.launchBlockers];

  async function confirm() {
    dialog.current.close();
    await change("/launch", { body: { confirm: true } });
  }

  return (
    <section className="panel">
      <div className="section-head">
        <h2>{waiting.length ? `Not ready to ${word.toLowerCase()} yet` : `Ready to ${word.toLowerCase()}`}</h2>
        <button className="primary" disabled={waiting.length > 0} onClick={() => dialog.current.showModal()}>{word} campaigns</button>
      </div>
      {waiting.length ? <ul className="muted todo">{waiting.map((text) => <li key={text}>{text}</li>)}</ul> : <p className="muted">Every asset is approved. Launching is simulated.</p>}
      <BudgetBar options={plan.options} budget={plan.totals.budget} />
      <ul className="rows">
        {plan.assets.map((asset) => (
          <li key={asset.id}>
            <strong>{asset.name}</strong>
            <StatusTag status={assetStatus(asset, edits[asset.id])} />
            <button aria-label={`Review ${asset.name}`} onClick={() => review(asset.id)}>Review</button>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} aria-labelledby="launch-title">
        <h2 id="launch-title">{word} these campaigns?</h2>
        <p>{plan.assets.length} assets go live with a total budget of {dollars(plan.totals.budget)}. To change them later, you have to pause them.</p>
        <ul>{plan.assets.map((asset) => <li key={asset.id}>{asset.name}</li>)}</ul>
        <footer className="actions">
          <button className="primary" onClick={confirm}>Yes, {word.toLowerCase()}</button>
          <button onClick={() => dialog.current.close()}>Not yet</button>
        </footer>
      </dialog>
    </section>
  );
}
