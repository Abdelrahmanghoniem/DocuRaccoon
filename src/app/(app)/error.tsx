"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="sheet empty" role="alert">
      <h2>We could not load this page</h2>
      <p>Nothing was changed. Try again in a moment.</p>
      <button type="button" className="button button-primary" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
