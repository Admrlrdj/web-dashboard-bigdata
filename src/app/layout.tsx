import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { GlobalFilterProvider } from "@/components/layout/filter-context";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-newsreader",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Sentimen & Tren Diskusi Reddit AI · Kelompok 6 IPB",
    template: "%s · Reddit AI Analytics K6",
  },
  description:
    "Dashboard analitik interaktif hasil pipeline Apache Spark, VADER, TF-IDF + LinearSVC, dan validasi manual 300 komentar pada r/artificial, r/MachineLearning, dan r/datascience (2013-2023).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var saved = window.localStorage.getItem('k6-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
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
      className={`${newsreader.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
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
