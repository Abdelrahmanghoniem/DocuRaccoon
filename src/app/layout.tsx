import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: { default: "DocuRaccoon: your docs are acting suspicious", template: "%s · DocuRaccoon" },
  description: "Finds contradictions between a repository's documentation and its code, and shows the evidence.",
};

const clerkAppearance = {
  variables: {
    colorPrimary: "#f2b33d",
    colorPrimaryForeground: "#1d1402",
    colorBackground: "#161d29",
    colorForeground: "#e8ecf3",
    colorMutedForeground: "#a3aec0",
    colorInput: "#0e131c",
    colorInputForeground: "#e8ecf3",
    colorNeutral: "#e8ecf3",
    borderRadius: "6px",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en" className={`${sans.variable} ${mono.variable}`}>
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
