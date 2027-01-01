import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@xyflow/react/dist/style.css";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Agent Failure Lab — AI Agent Reliability & Failure Simulation",
  description:
    "An interactive environment for simulating agent failures, examining execution behaviour, and understanding the reliability of AI systems.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="font-sans">
        <div className="ambient-grid" aria-hidden />
        <div className="ambient-glow" aria-hidden />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
