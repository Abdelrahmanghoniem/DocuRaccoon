interface Problem {
  code?: string;
  message?: string;
  longMessage?: string;
}

const MESSAGES: Record<string, string> = {
  form_code_incorrect: "That code is not right. Check the newest email and try again.",
  verification_expired: "That code has expired. Ask for a new one.",
  verification_failed: "Too many wrong codes. Ask for a new one.",
  too_many_requests: "Too many tries. Wait a minute, then try again.",
  user_locked: "Too many tries. This account is locked for an hour to protect it.",
  form_identifier_not_found: "There is no account with this email yet.",
  form_param_format_invalid: "That does not look like an email address.",
};

/** What went wrong, in words that say what to do next. */
export function messageOf(error: unknown): string {
  const problem = (error ?? {}) as Problem & { errors?: Problem[] };
  const { code = "", message, longMessage } = problem.errors?.[0] ?? problem;
  return MESSAGES[code] ?? longMessage ?? message ?? "Something went wrong. Try again.";
}

export const codeOf = (error: unknown): string | undefined => {
  const problem = (error ?? {}) as Problem & { errors?: Problem[] };
  return problem.errors?.[0]?.code ?? problem.code;
};
