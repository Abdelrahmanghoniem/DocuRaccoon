import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { headers } from "next/headers";
import { Caprasimo, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono" });
const display = Caprasimo({ subsets: ["latin"], weight: ["400"], variable: "--font-display" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "DocuRaccoon: your docs are acting suspicious", template: "%s · DocuRaccoon" },
  description: "Finds contradictions between a repository's documentation and its code, and shows the evidence.",
};

export const viewport: Viewport = { themeColor: "#17141d", colorScheme: "dark" };

/** Clerk's forms and menus in the colors of globals.css, which they cannot read. */
const clerkAppearance = {
  variables: {
    colorPrimary: "#e4b34a",
    colorPrimaryForeground: "#1c1405",
    colorBackground: "#231f2b",
    colorForeground: "#f1ecdf",
    colorMutedForeground: "#bdb6c4",
    colorInput: "#17141d",
    colorInputForeground: "#f1ecdf",
    colorNeutral: "#f1ecdf",
    colorDanger: "#ff8b78",
    borderRadius: "6px",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The nonce that src/proxy.ts put in this response's security policy. It is new every time, so no page is static.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <ClerkProvider appearance={clerkAppearance} nonce={nonce}>
      <html lang="en" className={`${sans.variable} ${mono.variable} ${display.variable}`}>
        <body>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
