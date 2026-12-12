import type { Metadata } from "next";
import {
  Inter,
  JetBrains_Mono,
  Manrope,
  Newsreader,
} from "next/font/google";
import { GlobalBackground } from "@/components/backgrounds/GlobalBackground";
import { MotionProvider } from "@/components/providers/MotionProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  applicationName: "CAPABL",
  title: {
    default: "CAPABL — Turn Potential Into Proof.",
    template: "%s — CAPABL",
  },
  description:
    "AI-powered Professional Digital Twin platform transforming resumes, GitHub repositories, practical coding assessments, and technical interviews into verifiable proof of capability.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    shortcut: ["/icon.svg"],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "CAPABL",
    title: "CAPABL — Turn Potential Into Proof.",
    description:
      "AI-powered Professional Digital Twin platform transforming resumes, GitHub repositories, practical coding assessments, and technical interviews into verifiable proof of capability.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CAPABL — Turn Potential Into Proof.",
    description:
      "Turn Potential Into Proof. Evidence-backed Professional Digital Twin platform.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${manrope.variable} ${jetbrainsMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#0B0B0B] text-[#F5F3EE] font-sans selection:bg-[#C6B99F] selection:text-[#0B0B0B]">
        <GlobalBackground />
        <div className="relative z-10 min-h-screen">
          <MotionProvider>{children}</MotionProvider>
        </div>
      </body>
    </html>
  );
}
