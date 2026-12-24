import { ViewTransition } from "react";
import { Companion } from "./raccoon/Companion";
import type { Reaction } from "./raccoon/mood";
import { Sky, type SceneName } from "./Sky";

interface Props {
  /** Dusk to arrive, night to investigate, dawn for results. It sets the colors of the whole page. */
  scene: SceneName;
  raccoon: Reaction;
  children: React.ReactNode;
}

/** The top of every app page: what it is about, and the raccoon on its ledge beside it. */
export function Masthead({ scene, raccoon, children }: Props) {
  return (
    // The sky stays in place from page to page, and only the hour and the words change.
    <ViewTransition name="masthead" share="masthead" enter="page" exit="page" default="none">
      <header className="masthead" data-scene={scene}>
        <Sky scene={scene} />
        <div className="masthead-inner">
          <div className="masthead-text">{children}</div>
          <Companion {...raccoon} />
        </div>
      </header>
    </ViewTransition>
  );
}
