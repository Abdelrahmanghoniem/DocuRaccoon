import { STEP_LABEL, stepsOf, type Run } from "@/case/progress";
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
      <ol className="steps">
        {steps.map((step) => (
          <li key={step.title} className="step" data-state={step.state}>
            <span className="step-mark" aria-hidden="true" />
            <strong>{step.title}</strong>
            <span className="visually-hidden">: {STEP_LABEL[step.state]}</span>
          </li>
        ))}
      </ol>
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
