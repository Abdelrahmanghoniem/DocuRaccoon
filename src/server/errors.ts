const STATUS = {
  INVALID_REQUEST: 400,
  UNAUTHENTICATED: 401,
  NOT_FOUND: 404,
  GITHUB_NOT_CONNECTED: 409,
  CASE_NOT_FINISHED: 409,
  REPOSITORY_EMPTY: 422,
  REPOSITORY_TOO_LARGE: 422,
  DAILY_LIMIT: 429,
  GITHUB_RATE_LIMITED: 503,
  GITHUB_UNAVAILABLE: 503,
} as const;

export type ErrorCode = keyof typeof STATUS;

/** An expected error whose message is safe to show to the user. */
export class AppError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
    this.status = STATUS[code];
  }
}

export const errors = {
  unauthenticated: () => new AppError("UNAUTHENTICATED", "Sign in to continue."),
  invalidRequest: (message: string) => new AppError("INVALID_REQUEST", message),
  githubNotConnected: () => new AppError("GITHUB_NOT_CONNECTED", "Connect GitHub again to continue."),
  githubUnavailable: () => new AppError("GITHUB_UNAVAILABLE", "GitHub did not answer. Try again in a moment."),
  githubRateLimited: () => new AppError("GITHUB_RATE_LIMITED", "GitHub's request limit is used up. Try again later."),
  caseNotFinished: () => new AppError("CASE_NOT_FINISHED", "This check has no results, so there is no report."),
  repositoryEmpty: () => new AppError("REPOSITORY_EMPTY", "This project is still empty."),
  repositoryTooLarge: () => new AppError("REPOSITORY_TOO_LARGE", "This project is too large to check."),
  dailyLimit: (limit: number) => new AppError("DAILY_LIMIT", `You can start ${limit} checks a day. Try again tomorrow.`),
  /** Also used for resources owned by someone else, so their existence is not revealed. */
  notFound: (what: string) => new AppError("NOT_FOUND", `${what} not found.`),
};
