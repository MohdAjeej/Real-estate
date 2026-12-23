export default function Loading() {
  return (
    <section className="route-loading wrap" role="status" aria-label="Loading page">
      <span className="route-loading-label">Preparing your page…</span>
      <div className="route-loading-heading" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="route-loading-grid" aria-hidden="true">
        <span className="route-loading-feature" />
        <span className="route-loading-card" />
        <span className="route-loading-card" />
      </div>
    </section>
  );
}
