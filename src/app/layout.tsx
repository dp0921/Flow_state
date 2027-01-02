import type { Metadata, Viewport } from "next";
import {
  Instrument_Serif,
  Noto_Sans_Devanagari,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { APP_NAME } from "@/config/app";
import { ActiveYearProvider } from "@/store/ActiveYearContext";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${APP_NAME} — Digital Life Planner`,
  description:
    "A calm, local-first digital life planner to plan your days, build consistent habits, and achieve your goals.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: APP_NAME,
  },
};

export const viewport: Viewport = {
  themeColor: "#F8FAFC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="paper"
      className={`${instrumentSerif.variable} ${plusJakartaSans.variable} ${notoSansDevanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col selection:bg-[var(--accent-primary)] selection:text-[var(--accent-on-primary)]">
        <PwaRegistrar />
        <ActiveYearProvider>{children}</ActiveYearProvider>
      </body>
    </html>
  );
}
