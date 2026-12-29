import Icon from "./Icon";

const TYPES = { text: "Text", email: "Email", tel: "Phone", email_consent: "Email consent" };

export function FormFieldsPreview({ fields }) {
  return (
    <ul className="form-preview">
      {fields.map((field, index) => {
        const label = <span>{field.label}{field.required && " *"}</span>;
        return field.type === "email_consent"
          ? <li key={index} className="consent"><i aria-hidden="true" />{label}</li>
          : <li key={index}>{label}<i aria-hidden="true" /></li>;
      })}
    </ul>
  );
}

export function FormFieldsEditor({ fields, onChange }) {
  const update = (index, changes) => onChange(fields.map((field, i) => (i === index ? { ...field, ...changes } : field)));
  const add = () => onChange([...fields, { id: `new-${Date.now()}`, type: "text", label: "", required: false }]);

  return (
    <fieldset className="form-editor">
      <legend>Form fields</legend>
      {fields.map((field, index) => (
        <div key={field.id}>
          <input aria-label={`Field ${index + 1} label`} placeholder="Label" value={field.label} onChange={(event) => update(index, { label: event.target.value })} />
          <select aria-label={`Field ${index + 1} type`} value={field.type} onChange={(event) => update(index, { type: event.target.value })}>
            {Object.entries(TYPES).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
          </select>
          <label><input type="checkbox" checked={field.required} onChange={(event) => update(index, { required: event.target.checked })} />Required</label>
          <button type="button" className="quiet" aria-label={`Remove field ${index + 1}`} onClick={() => onChange(fields.filter((_, i) => i !== index))}><Icon name="close" /></button>
        </div>
      ))}
      <button type="button" onClick={add} disabled={fields.length >= 15}><Icon name="plus" />Add field</button>
    </fieldset>
  );
}
