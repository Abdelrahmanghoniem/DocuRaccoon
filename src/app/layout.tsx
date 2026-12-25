import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { headers } from "next/headers";
import { IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";
import "@/vendor/vendor.css";
import "./globals.css";

const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "DocuRaccoon: do your instructions match your software?", template: "%s · DocuRaccoon" },
  description: "Compares the guides of a software project with what the software does, and shows every place where they disagree.",
};

export const viewport: Viewport = { themeColor: "#061a22", colorScheme: "light" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The nonce that src/proxy.ts put in this response's security policy. It is new every time, so no page is static.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <ClerkProvider nonce={nonce}>
      <html lang="en" className={`${sans.variable} ${mono.variable}`}>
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
