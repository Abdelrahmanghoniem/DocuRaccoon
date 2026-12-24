import { DEMO_CASE } from "./case";

/** The contradiction shown on the home page. It is taken from the demo case, never written by hand. */
export const HOME_EXAMPLE = DEMO_CASE.claims.find(({ kind, text, outcome }) => kind === "VERSION" && text.startsWith("Node") && outcome === "CONTRADICTED")!;
