"use client";

import { useClerk, useReverification, useSession, useUser } from "@clerk/nextjs";
import { useState } from "react";
import { CodeInput } from "./CodeInput";
import { messageOf } from "./messages";

const CONFIRMATION = "delete";

/** A deletion is on hold until the user proves once more who they are. */
interface Pending {
  complete: () => void;
  cancel: () => void;
}

/** Who is logged in, and the way out: log out, or delete everything. */
export function AccountSettings() {
  const { user } = useUser();
  const { session } = useSession();
  const { signOut } = useClerk();
  const [typed, setTyped] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<Pending>();
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const remove = useReverification(() => user!.delete(), {
    onNeedsReverification: ({ complete, cancel }) => {
      void (async () => {
        try {
          const verification = await session!.startVerification({ level: "first_factor" });
          const factor = verification.supportedFirstFactors?.find((item) => item.strategy === "email_code");
          if (!factor) throw new Error("Log out, log in again, and then delete the account.");
          await session!.prepareFirstFactorVerification({ strategy: "email_code", emailAddressId: factor.emailAddressId });
          setPending({ complete: () => complete(), cancel });
        } catch (error) {
          setProblem(messageOf(error));
          cancel();
        }
        setIsBusy(false);
      })();
    },
  });

  async function start() {
    setIsBusy(true);
    setProblem(undefined);
    try {
      await remove();
      // A full load, so that nothing of the deleted account stays in the page.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch (error) {
      // Cancelling is a choice, not a problem, and the reason for one that we cancelled is on the screen already.
      if ((error as { code?: string }).code !== "reverification_cancelled") setProblem(messageOf(error));
      setIsBusy(false);
    }
  }

  async function confirm(digits: string) {
    if (!pending) return;
    setIsBusy(true);
    setProblem(undefined);
    try {
      const { status } = await session!.attemptFirstFactorVerification({ strategy: "email_code", code: digits });
      if (status !== "complete") throw new Error("That was not enough to confirm it is you.");
      setPending(undefined);
      pending.complete();
    } catch (error) {
      setCode("");
      setProblem(messageOf(error));
      setIsBusy(false);
    }
  }

  if (!user) return <div className="placeholder" role="status" aria-label="Loading your account" />;
  const alert = problem && (
    <p id="account-problem" className="problem" role="alert">
      {problem}
    </p>
  );
  return (
    <>
      <section className="panel account">
        <h2>You</h2>
        <dl className="facts">
          <div>
            <dt>Email</dt>
            <dd>{user.primaryEmailAddress?.emailAddress}</dd>
          </div>
          <div>
            <dt>Ways to log in</dt>
            <dd>{["Code by email", ...user.verifiedExternalAccounts.map((account) => account.providerTitle())].join(", ")}</dd>
          </div>
        </dl>
        <button type="button" className="button" onClick={() => signOut({ redirectUrl: "/" })}>
          Log out
        </button>
      </section>
      <section className="panel account">
        <h2>Delete account</h2>
        <p>This deletes your account and every saved result. It cannot be undone. Your projects on GitHub stay as they are.</p>
        {pending ? (
          <form
            className="auth-fields"
            onSubmit={(event) => {
              event.preventDefault();
              void confirm(code);
            }}
          >
            <label htmlFor="code">To be sure it is you, enter the code we just emailed you</label>
            <CodeInput value={code} onChange={setCode} onComplete={() => {}} isDisabled={isBusy} problemId={problem ? "account-problem" : undefined} />
            {alert}
            <div className="actions">
              <button type="submit" className="button button-danger" disabled={isBusy || code.length < 6}>
                {isBusy ? "Deleting" : "Delete my account"}
              </button>
              <button
                type="button"
                className="button"
                disabled={isBusy}
                onClick={() => {
                  pending.cancel();
                  setPending(undefined);
                  setCode("");
                  setProblem(undefined);
                }}
              >
                Keep my account
              </button>
            </div>
          </form>
        ) : (
          <form
            className="auth-fields"
            onSubmit={(event) => {
              event.preventDefault();
              void start();
            }}
          >
            <label htmlFor="confirm">
              Type <strong>{CONFIRMATION}</strong> to go on
            </label>
            <input id="confirm" className="input" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
            {alert}
            <button type="submit" className="button button-danger" disabled={isBusy || typed.trim().toLowerCase() !== CONFIRMATION}>
              {isBusy ? "One moment" : "Delete my account"}
            </button>
          </form>
        )}
      </section>
    </>
  );
}
