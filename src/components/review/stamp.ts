const STAMP_MS = 620;

/** Long enough to see the stamp land, short enough not to wait for it. */
export const showStamp = () => new Promise<void>((resolve) => setTimeout(resolve, STAMP_MS));
