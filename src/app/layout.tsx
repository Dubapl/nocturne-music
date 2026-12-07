import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { PlayerProvider } from "@/components/player/player-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Nocturne — Midnight Calm streaming",
    template: "%s · Nocturne",
  },
  description:
    "Nocturne is a low-strain night-mode music player: ambient rooms, late-night soul, and interrupted-free playback across every page.",
  applicationName: "Nocturne",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0E14" },
    { media: "(prefers-color-scheme: light)", color: "#F2EFE8" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `
(function(){
  try {
    var stored = localStorage.getItem('nocturne.theme');
    var allowed = ['midnight','dusk','daylight'];
    var theme = allowed.indexOf(stored) >= 0 ? stored : 'midnight';
    document.documentElement.dataset.theme = theme;
  } catch (error) {
    document.documentElement.dataset.theme = 'midnight';
  }
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="midnight" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <PlayerProvider>
          <AppShell>{children}</AppShell>
        </PlayerProvider>
      </body>
    </html>
  );
}
