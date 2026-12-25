import { ViewTransition } from "react";

/** Fades a page in when it is opened and out when it is left. A refresh of the same page moves nothing. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
