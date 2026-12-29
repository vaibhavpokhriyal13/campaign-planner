"use client";
import { useState } from "react";
import { textFieldsFor } from "../lib/catalog.js";
import { checkAsset, countCharacters } from "../lib/rules/checks.js";
import ActionButton from "./ActionButton";
import AssetPreview from "./AssetPreview";
import { FormFieldsEditor } from "./FormFields";
import Icon from "./Icon";
import StatusTag, { assetStatus } from "./StatusTag";

const SOURCES = { template: "Written from a template", llm: "Written by AI", edited: "Edited by hand" };

// `edit` is the unsaved text while editing, or undefined.
export default function AssetReview({ ref, asset, brief, locked, change, approve, edit, setEdit }) {
  const [asking, setAsking] = useState(false); // "replace your edits?" before regenerating
  const path = `/assets/${asset.id}`;
  const content = edit ?? asset.content;
  // While typing, the same rules run in the browser for quick feedback. The server decides.
  const issues = edit ? checkAsset({ ...asset, content: edit }) : asset.issues;

  async function save() {
    if (JSON.stringify(edit) === JSON.stringify(asset.content)) return setEdit(null); // nothing changed, so keep any approval
    if (await change(path, { method: "PATCH", body: { content: edit } })) setEdit(null);
  }
  async function regenerate() {
    await change(`${path}/regenerate`);
    setAsking(false);
  }

  return (
    <article ref={ref} tabIndex={-1} className="panel review" aria-label={asset.name}>
      <header>
        <div><h2>{asset.name}</h2><p className="muted">{SOURCES[asset.source]}</p></div>
        <StatusTag status={assetStatus(asset, edit)} />
      </header>

      <div className="review-body">
        <div>
          {edit && <EditFields asset={asset} content={edit} setContent={setEdit} />}
          <Checks asset={asset} content={content} issues={issues} />
        </div>
        <div>
          <h3>Preview</h3>
          <AssetPreview asset={asset} brief={brief} content={content} />
          {["meta", "linkedin", "landing"].includes(asset.id) && <p className="muted">The picture is a sample made from the brief.</p>}
        </div>
      </div>

      {!locked && (
        <footer className="actions">
          {edit ? (
            <>
              <ActionButton className="primary" onClick={save}>Save</ActionButton>
              <button onClick={() => setEdit(null)}>Discard edits</button>
            </>
          ) : asking ? (
            <>
              <strong>Replace the text you edited by hand?</strong>
              <ActionButton onClick={regenerate}>Yes, replace it</ActionButton>
              <button onClick={() => setAsking(false)}>Keep my text</button>
            </>
          ) : (
            <>
              {asset.status !== "approved" && <ActionButton className="primary" disabled={issues.length > 0} onClick={approve}><Icon name="check" />Approve</ActionButton>}
              <button onClick={() => setEdit(asset.content)}><Icon name="edit" />Edit</button>
              <ActionButton onClick={() => (asset.source === "edited" ? setAsking(true) : regenerate())}><Icon name="refresh" />{asset.kind === "form" ? "Reset form" : "Regenerate"}</ActionButton>
              {asset.status === "approved" && <span className="muted">Any change removes the approval.</span>}
            </>
          )}
        </footer>
      )}
    </article>
  );
}

function EditFields({ asset, content, setContent }) {
  return (
    <div className="edit-fields">
      {Object.entries(textFieldsFor(asset)).map(([key, field]) => {
        const rows = field.multiline ? 9 : field.max > 60 ? 3 : null; // long text gets a taller box
        const Input = rows ? "textarea" : "input";
        return (
          <label key={key}>{field.label}
            <Input rows={rows ?? undefined} value={content[key]} onChange={(event) => setContent({ ...content, [key]: event.target.value })} />
          </label>
        );
      })}
      {asset.kind === "form" && <FormFieldsEditor fields={content.fields} onChange={(fields) => setContent({ ...content, fields })} />}
    </div>
  );
}

// Every rule this asset must pass, with the ones it fails explained.
function Checks({ asset, content, issues }) {
  const failed = (key) => issues.some((issue) => issue.field === key);
  return (
    <div className="checks">
      <h3>Checks</h3>
      <ul>
        {Object.entries(textFieldsFor(asset)).map(([key, field]) => (
          <Check key={key} label={field.label} failed={failed(key)}>{countCharacters(content[key].trim())} / {field.max}</Check>
        ))}
        {asset.kind === "form" && <Check label="Email and email consent fields" failed={failed("fields")} />}
      </ul>
      {issues.length > 0
        ? <ul className="issues">{issues.map((issue, index) => <li key={index}>{issue.message}</li>)}</ul>
        : <p className="muted">Lengths fit, and no text promises admission or results.</p>}
    </div>
  );
}

function Check({ label, failed, children }) {
  return (
    <li className={failed ? "problem" : ""}>
      <Icon name={failed ? "alert" : "check"} /><span>{label}<span className="hidden">{failed ? ": needs a fix" : ": fine"}</span></span><span>{children}</span>
    </li>
  );
}
