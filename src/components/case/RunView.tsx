import { ThinkingOrb } from "@/vendor/libraries-dev/thinking-orb";
import { STEP_LABEL, stepsOf, type Run } from "@/case/progress";
import { ProgressTracker } from "@/vendor/affectui/progress-tracker";
import { Elapsed, Follow } from "./Follow";

interface Props {
  id: string;
  run: Run;
  openedAt: string;
}

/** A case without results yet, or one that failed: where it stands, in three steps. */
export function RunView({ id, run, openedAt }: Props) {
  const steps = stepsOf(run);
  const now = steps[1]!;
  return (
    <section className="run panel" aria-label="Progress">
      {now.state === "investigating" && <ThinkingOrb state="searching" size={64} theme="light" aria-hidden="true" />}
      <ProgressTracker
        title={run.status === "FAILED" ? "This check stopped" : "Checking your project"}
        steps={steps.map(({ title, state }) => ({
          id: title,
          label: title,
          done: state === "completed",
          icon: <span className={state === "failed" ? "problem" : state === "investigating" ? undefined : "visually-hidden"}>{STEP_LABEL[state]}</span>,
        }))}
      />
      <p role="status">{now.detail}</p>
      {run.status !== "FAILED" && (
        <>
          <p className="muted">
            Usually a few seconds. You can leave and come back. <Elapsed since={openedAt} />
          </p>
          <Follow id={id} />
        </>
      )}
    </section>
  );
}
