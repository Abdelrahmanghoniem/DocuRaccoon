"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="panel" role="alert">
      <h2>We could not load this page</h2>
      <p className="muted">Nothing was changed. Try again in a moment.</p>
      <button type="button" className="button" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
