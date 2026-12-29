import PlanView from "../../../../components/PlanView";

export const metadata = { title: "Plan" };

export default async function PlanPage({ params }) {
  const { id } = await params;
  return <PlanView key={id} id={id} />; // the key gives every plan a fresh screen
}
