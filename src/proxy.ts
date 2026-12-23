import { clerkMiddleware } from "@clerk/nextjs/server";

// Attaches the session only. Access is decided next to the data, by requireUser() and withOwner(), so a missed path
// pattern here can never expose anything.
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/api/(.*)",
  ],
};
