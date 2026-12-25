import Link from "next/link";
import { VERIFICATION } from "@/case/classification";
import type { Score } from "@/case/score";
import { Meter } from "@/vendor/boardui/meter";

/** Below this, one more answer moves the picture too much to call it a rate. */
const ENOUGH = 20;

/** How often the user agreed with the results. Their own answers and nothing else. */
export function ScorePanel({ score }: { score: Record<"rule" | "ai", Score> }) {
  const total = score.rule.total + score.ai.total;
  if (total === 0) return null;
  return (
    <section className="panel score" aria-labelledby="score">
      <div>
        <h2 id="score">How often do you agree?</h2>
        <p className="muted">
          Counted from your own answers.{total < ENOUGH && " There are only a few so far, so do not read much into it yet."}{" "}
          <Link href="/accuracy">See our own tests</Link>
        </p>
      </div>
      <div className="score-meters">
        {(["rule", "ai"] as const).map(
          (by) =>
            score[by].total > 0 && (
              <Meter
                key={by}
                label={VERIFICATION[by].label}
                value={score[by].right}
                maxValue={score[by].total}
                valueLabel={`${score[by].right} of ${score[by].total}`}
                variant="dashes"
              />
            ),
        )}
      </div>
    </section>
  );
}
