"use client";

import { useEffect, useRef, useState } from "react";

/** A number whose digits land one after another when it scrolls into view. Before that, and without JavaScript, it is simply there. */
export function PopNumber({ children }: { children: string }) {
  const group = useRef<HTMLSpanElement>(null);
  const [isSeen, setIsSeen] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setIsSeen(true);
      observer.disconnect();
    });
    if (group.current) observer.observe(group.current);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <span className="visually-hidden">{children}</span>
      <span ref={group} className={`t-digit-group${isSeen ? " is-animating" : ""}`} aria-hidden="true">
        {[...children].map((character, i) => (
          <span key={i} className="t-digit" data-same={/\d/.test(character) ? undefined : ""} data-stagger={Math.min(2, i % 3) || undefined}>
            {character}
          </span>
        ))}
      </span>
    </>
  );
}
