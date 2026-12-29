"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { shortDate } from "../lib/dates.js";
import { count, dollars } from "../lib/money.js";
import ActionButton from "./ActionButton";
import BudgetBar from "./BudgetBar";
import ErrorBox from "./ErrorBox";
import Icon from "./Icon";
import { request } from "./request";
import StatusTag from "./StatusTag";

export default function PlanList() {
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState(null);

  const load = () => request("/api/plans").then((list) => { setPlans(list); setError(null); }, setError);
  useEffect(() => void load(), []);

  return (
    <>
      <header className="page-head">
        <h1>Plans</h1>
        {plans?.length > 0 && <Link className="button primary" href="/new"><Icon name="plus" />New plan</Link>}
      </header>
      <ErrorBox error={error}><ActionButton onClick={load}>Try again</ActionButton></ErrorBox>
      {!plans && !error && <div className="skeleton" role="status" aria-label="Loading plans" />}
      {plans?.length === 0 && (
        <div className="empty">
          <h2>Plan your first event</h2>
          <p>Write a short brief. You get 4 to 6 channels with budgets, then drafts for every ad, a landing page and a registration form.</p>
          <Link className="button primary" href="/new"><Icon name="plus" />Write a brief</Link>
        </div>
      )}
      {plans?.length > 0 && (
        <ul className="plans">
          {plans.map(({ id, brief, status, options, totals }) => (
            <li key={id}>
              <Link href={`/plans/${id}`}>
                <span className="plan-name"><strong>{brief.title}</strong><small>{brief.eventType} for {brief.program}</small></span>
                <span><small>Date</small>{shortDate(brief.date)}</span>
                <span><small>Budget</small>{dollars(brief.budget)}</span>
                <span><small>Sign-ups</small>{count(totals.registrations)} of {count(brief.goal)}</span>
                <BudgetBar compact options={options} budget={brief.budget} />
                <StatusTag status={status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
