import PlanView from "../../../../components/PlanView";

export default async function PlanPage({ params }) {
  return <PlanView id={(await params).id} />;
}
