"use client";

import { PageHead } from "@/components/site/PageHead";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <PageHead>
      <h1>We could not load this page</h1>
      <p>Nothing was changed. Try again in a moment.</p>
      <div className="actions">
        <button type="button" className="button button-primary" onClick={reset}>
          Try again
        </button>
      </div>
    </PageHead>
  );
}
