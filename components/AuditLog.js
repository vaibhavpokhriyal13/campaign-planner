export default function AuditLog({ entries }) {
  return (
    <section className="panel audit">
      <h2>Activity</h2>
      <p className="muted">Every approval, edit and launch, newest first.</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="Activity table">
        <table>
          <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Detail</th></tr></thead>
          <tbody>
            {[...entries].reverse().map((entry, index) => (
              <tr key={entries.length - index}>
                <td><time dateTime={entry.at}>{new Date(entry.at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "medium" })}</time></td>
                <td>{entry.user}</td><td><strong>{entry.action}</strong></td><td>{entry.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
