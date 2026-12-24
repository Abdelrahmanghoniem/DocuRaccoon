import { KIND_LABEL } from "@/case/classification";
import type { CaseClaim } from "@/case/claim";
import { STEP_LABEL, stepsOf, type Run, type StepState } from "@/case/progress";
import { Follow } from "./Follow";

const CHECKS: Record<CaseClaim["kind"], string> = {
  SCRIPT: "Commands in the docs, against package.json",
  ENV_VAR: "Variable names, against what the code reads",
  API_ROUTE: "Methods and paths, against the route handlers",
  VERSION: "Runtime and package versions, against package.json",
  FILE_PATH: "Links and paths, against the files in the commit",
  BEHAVIOR: "Sentences about what the code does, read by an AI",
};

interface Props {
  id: string;
  run: Run;
  openedAt: string;
  /** Why the AI will not read prose in this case, if it will not. */
  proseSkipped?: string;
}

/** A case without results yet, or one that failed: where it stands and what it covers. */
export function RunView({ id, run, openedAt, proseSkipped }: Props) {
  const steps = stepsOf(run);
  // The checks run together and the server reports on the run, so they can only share its state.
  const state = steps[1]!.state;
  return (
    <div className="run">
      <section className="panel">
        <h2>Progress</h2>
        <ol className="steps">
          {steps.map((step) => (
            <li key={step.title} className="step" data-state={step.state}>
              <span className="step-mark" aria-hidden="true" />
              <div>
                <h3>{step.title}</h3>
                <p className="muted">{step.detail}</p>
              </div>
              <State state={step.state} />
            </li>
          ))}
        </ol>
        <p className="visually-hidden" role="status">
          Investigation: {STEP_LABEL[state]}. {steps[1]!.detail}
        </p>
        {run.status !== "FAILED" && <Follow id={id} openedAt={openedAt} />}
      </section>
      <section className="panel">
        <h2>Claims under investigation</h2>
        <p className="muted">
          {run.status === "FAILED"
            ? "None of these checks produced a result."
            : "All checks run together on the same commit, and their results arrive together."}
        </p>
        <ul className="checks">
          {Object.entries(CHECKS).map(([kind, what]) => {
            const isSkipped = kind === "BEHAVIOR" && proseSkipped !== undefined;
            return (
              <li key={kind}>
                <div>
                  <h3>{KIND_LABEL[kind as CaseClaim["kind"]]}</h3>
                  <p className="muted">{isSkipped ? proseSkipped : what}</p>
                </div>
                {isSkipped ? <span className="state">Skipped</span> : <State state={state} />}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

const State = ({ state }: { state: StepState }) => (
  <span className="state" data-state={state}>
    {STEP_LABEL[state]}
  </span>
);
