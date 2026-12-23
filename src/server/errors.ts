const STATUS = { UNAUTHENTICATED: 401, NOT_FOUND: 404 } as const;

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
  /** Also used for resources owned by someone else, so their existence is not revealed. */
  notFound: (what: string) => new AppError("NOT_FOUND", `${what} not found.`),
};
