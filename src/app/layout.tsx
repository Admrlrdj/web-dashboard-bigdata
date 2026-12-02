import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { GlobalFilterProvider } from "@/components/layout/filter-context";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Command Center · Reddit AI Telemetry K6",
    template: "%s · Reddit AI Telemetry K6",
  },
  description:
    "High-density analytics dan telemetry command center hasil batch Apache Spark 4.0.1, VADER 3.3.2, TF-IDF + LinearSVC, serta validasi manual 300 komentar (Kelompok 6 IPB).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = window.localStorage.getItem('k6-theme-v2');
    if (saved === 'light') {
      document.documentElement.classList.add('light');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <GlobalFilterProvider>
          <DashboardShell>{children}</DashboardShell>
        </GlobalFilterProvider>
      </body>
    </html>
  );
}
