import Icon from "./Icon";

export default function ErrorBox({ error, children }) {
  if (!error) return null;
  return (
    <div className="error" role="alert">
      <Icon name="alert" />
      <div>
        <strong>{error.message}</strong>
        {error.issues?.length > 0 && <ul>{error.issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>}
      </div>
      {children}
    </div>
  );
}
