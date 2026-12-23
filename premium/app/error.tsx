"use client";
import Link from "next/link";
import { AlertCircle, ArrowLeft, RotateCw } from "lucide-react";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="route-state-wrap" role="alert">
      <div className="route-state">
        <span className="route-state-icon" aria-hidden="true"><AlertCircle size={23} /></span>
        <span className="eyebrow">A temporary issue</span>
        <h1>We couldn't load this page.</h1>
        <p>Please try again. If the problem continues, return to the homepage and come back later.</p>
        <div className="tools route-state-actions">
          <button className="btn" onClick={reset}><RotateCw size={16} /> Try again</button>
          <Link className="outline-btn" href="/"><ArrowLeft size={16} /> Back to home</Link>
        </div>
      </div>
    </section>
  );
}
