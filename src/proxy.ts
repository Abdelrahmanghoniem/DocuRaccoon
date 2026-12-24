import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Attaches the session and the Content Security Policy. Access is decided next to the data, by requireUser() and
 * withOwner(), so a missed path pattern here can never expose anything.
 */
export default clerkMiddleware({
  contentSecurityPolicy: {
    // Only scripts that carry this response's nonce run, and what those load themselves.
    strict: true,
    directives: {
      // The 3D model's textures are unpacked in the browser and read back through blob: addresses.
      "connect-src": ["blob:"],
      "img-src": ["blob:", "data:"],
      "object-src": ["none"],
      "base-uri": ["self"],
      "frame-ancestors": ["none"],
    },
  },
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|glb|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/api/(.*)",
  ],
};
