import BriefForm from "../../../components/BriefForm";
import ChatPanel from "../../../components/ChatPanel";

export const metadata = { title: "New plan" };

export default function NewPlanPage() {
  return (
    <>
      <header className="page-head">
        <div>
          <h1>New plan</h1>
          <p className="muted">Describe the event. You review the suggested channels before anything is written.</p>
        </div>
        <ChatPanel />
      </header>
      <BriefForm />
    </>
  );
}
