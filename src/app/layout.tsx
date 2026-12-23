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

export const viewport: Viewport = { themeColor: "#0f211c" };

const clerkAppearance = {
  variables: {
    colorPrimary: "#1c4a3a",
    colorPrimaryForeground: "#f8f3e6",
    colorBackground: "#f8f3e6",
    colorForeground: "#1c2a25",
    colorMutedForeground: "#55625b",
    colorInput: "#fffdf6",
    colorInputForeground: "#1c2a25",
    colorNeutral: "#1c2a25",
    borderRadius: "5px",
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
