import { Manrope, Space_Grotesk } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"]
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["500", "600", "700"]
});

export const metadata = {
  title: "CPU Scheduling Simulator",
  description:
    "Interactive dashboard to simulate FCFS, SJF, SRTF, Priority (Non-preemptive), Priority (Preemptive), and Round Robin CPU scheduling algorithms.",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png" }],
    shortcut: ["/favicon.png"],
    apple: ["/favicon.png"]
  }
};

export const viewport = {
  themeColor: "#eef2f7"
};

const themeInitScript = `
(() => {
  try {
    const themeMap = {
      light: "#eef2f7",
      dark: "#101112"
    };
    const normalizeTheme = (value) => {
      if (value === "light") return "light";
      if (typeof value === "string" && value.startsWith("dark")) return "dark";
      return null;
    };
    const stored =
      window.localStorage.getItem("sim-theme") ||
      window.localStorage.getItem("sim-theme-v2");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = normalizeTheme(stored) || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);
    let themeMetaTag = document.querySelector('meta[name="theme-color"]');
    if (!themeMetaTag) {
      themeMetaTag = document.createElement("meta");
      themeMetaTag.setAttribute("name", "theme-color");
      document.head.appendChild(themeMetaTag);
    }
    themeMetaTag.setAttribute("content", themeMap[theme] || themeMap.light);
  } catch {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${manrope.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
