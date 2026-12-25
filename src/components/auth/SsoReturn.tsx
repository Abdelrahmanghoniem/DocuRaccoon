"use client";

import { HandleSSOCallback } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { withReturn } from "./return-to";

const failed = (path: string, destination: string) => {
  const url = withReturn(path, destination);
  return `${url}${url.includes("?") ? "&" : "?"}problem=sso`;
};

/** GitHub and Google send people back here. Clerk finishes the log in, or turns it into a sign up for someone new. */
export function SsoReturn({ destination }: { destination: string }) {
  const router = useRouter();
  return (
    <HandleSSOCallback
      navigateToApp={({ decorateUrl }) => {
        const url = decorateUrl(destination);
        if (url.startsWith("http")) window.location.href = url;
        else router.push(url);
      }}
      navigateToSignIn={() => router.push(failed("/sign-in", destination))}
      navigateToSignUp={() => router.push(failed("/sign-up", destination))}
    />
  );
}
