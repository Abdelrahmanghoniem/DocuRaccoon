"use client";

import { useSignIn, useSignUp } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CodeInput } from "./CodeInput";
import { codeOf, messageOf } from "./messages";
import { withReturn } from "./return-to";
import { GitHubMark, GoogleMark } from "./ProviderMarks";

type Mode = "in" | "up";
const RESEND_AFTER_S = 30;
const PROVIDERS = [
  { strategy: "oauth_github", label: "Continue with GitHub", Mark: GitHubMark },
  { strategy: "oauth_google", label: "Continue with Google", Mark: GoogleMark },
] as const;

const WORDS = {
  in: { title: "Welcome back", lead: "Log in to see your projects and their results.", other: "New here?", link: "Create an account", path: "/sign-up" },
  up: { title: "Create your account", lead: "Free, and there is no password to remember.", other: "Already have an account?", link: "Log in", path: "/sign-in" },
} as const;

/** Log in and sign up: a code by email, GitHub or Google. Clerk checks who it is; everything on the screen is ours. */
export function AuthForm({ mode, destination, notice }: { mode: Mode; destination: string; notice?: string }) {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  /** Which of the two the code belongs to. Someone who signs up with a known address is simply logged in. */
  const [sentFor, setSentFor] = useState<Mode>();
  const [busy, setBusy] = useState<string>();
  const [problem, setProblem] = useState(notice);
  const [isUnknown, setIsUnknown] = useState(false);
  const [wait, setWait] = useState(0);
  const words = WORDS[mode];

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  /** Runs one step at a time. A step gives its error, or nothing when it worked. */
  async function run(name: string, step: () => Promise<unknown>) {
    if (busy) return;
    setBusy(name);
    setProblem(undefined);
    setIsUnknown(false);
    try {
      const error = await step();
      if (error) setProblem(messageOf(error));
    } catch (error) {
      setProblem(messageOf(error));
    }
    setBusy(undefined);
  }

  async function sendTo(as: Mode): Promise<unknown> {
    if (as === "in") {
      const { error } = await signIn.emailCode.sendCode({ emailAddress: email });
      if (codeOf(error) === "form_identifier_not_found") setIsUnknown(true);
      if (error) return error;
    } else {
      const created = await signUp.create({ emailAddress: email });
      if (codeOf(created.error) === "form_identifier_exists") return sendTo("in");
      if (created.error) return created.error;
      const { error } = await signUp.verifications.sendEmailCode();
      if (error) return error;
    }
    setSentFor(as);
    setCode("");
    setWait(RESEND_AFTER_S);
    return undefined;
  }

  const enter = {
    navigate: ({ decorateUrl }: { decorateUrl: (url: string) => string }) => {
      const url = decorateUrl(destination);
      if (url.startsWith("http")) window.location.href = url;
      else router.push(url);
    },
  };

  async function verify(digits: string): Promise<unknown> {
    const attempt = sentFor === "in" ? await signIn.emailCode.verifyCode({ code: digits }) : await signUp.verifications.verifyEmailCode({ code: digits });
    if (attempt.error) {
      setCode("");
      return attempt.error;
    }
    const flow = sentFor === "in" ? signIn : signUp;
    if (flow.status !== "complete") return { message: "This account needs one more step that this page does not offer. Try GitHub or Google." };
    return (await flow.finalize(enter)).error;
  }

  async function continueWith(strategy: (typeof PROVIDERS)[number]["strategy"]): Promise<unknown> {
    const params = { strategy, redirectUrl: destination, redirectCallbackUrl: withReturn("/sso-callback", destination) };
    return (await (mode === "in" ? signIn : signUp).sso(params)).error;
  }

  async function startOver() {
    await Promise.all([signIn.reset(), signUp.reset()]);
    setSentFor(undefined);
    setProblem(undefined);
    setCode("");
  }

  const problemId = problem ? "auth-problem" : undefined;
  const alert = problem && (
    <p id={problemId} className="problem" role="alert">
      {problem}
    </p>
  );

  if (sentFor) {
    return (
      <div className="auth-card" key="code">
        <h1>Check your email</h1>
        <p className="muted">
          We sent a 6-digit code to <strong>{email}</strong>. It can take a minute, and it may be in your spam folder.
        </p>
        <form
          className="auth-fields"
          onSubmit={(event) => {
            event.preventDefault();
            void run("verify", () => verify(code));
          }}
        >
          <label htmlFor="code">Your code</label>
          <CodeInput value={code} onChange={setCode} onComplete={(digits) => run("verify", () => verify(digits))} isDisabled={busy !== undefined} problemId={problemId} />
          {alert}
          <button type="submit" className="button button-primary button-large" disabled={busy !== undefined}>
            {busy === "verify" ? "Checking the code" : "Continue"}
          </button>
        </form>
        <div className="auth-more">
          <button type="button" className="link-button" disabled={busy !== undefined || wait > 0} onClick={() => run("send", () => sendTo(sentFor))}>
            {wait > 0 ? `Send a new code in ${wait} s` : "Send a new code"}
          </button>
          <button type="button" className="link-button" disabled={busy !== undefined} onClick={() => run("back", startOver)}>
            Use another email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-card" key="email">
      <h1>{words.title}</h1>
      <p className="muted">{words.lead}</p>
      <form
        className="auth-fields"
        onSubmit={(event) => {
          event.preventDefault();
          void run("send", () => sendTo(mode));
        }}
      >
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          className={`input t-input${problem ? " is-shaking" : ""}`}
          autoComplete="email"
          placeholder="you@company.com"
          required
          value={email}
          aria-invalid={problemId ? true : undefined}
          aria-describedby={problemId}
          onChange={(event) => setEmail(event.target.value.trim())}
        />
        {alert}
        {isUnknown && (
          <button type="button" className="button" onClick={() => run("send", () => sendTo("up"))}>
            Create an account with this email
          </button>
        )}
        <button type="submit" className="button button-primary button-large" disabled={busy !== undefined}>
          {busy === "send" ? "Sending your code" : "Email me a code"}
        </button>
        {/* Clerk puts its check against bots here, when it wants one. */}
        <div id="clerk-captcha" />
      </form>
      <p className="auth-or">or</p>
      <div className="auth-providers">
        {PROVIDERS.map(({ strategy, label, Mark }) => (
          <button key={strategy} type="button" className="button button-large" disabled={busy !== undefined} onClick={() => run(strategy, () => continueWith(strategy))}>
            <Mark />
            {busy === strategy ? "One moment" : label}
          </button>
        ))}
      </div>
      <p className="auth-switch">
        {words.other} <Link href={withReturn(words.path, destination)}>{words.link}</Link>
      </p>
    </div>
  );
}
