import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import AppShell from "@/components/AppShell";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
const heading = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-heading",
});
const body = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "JobMatch",
  description: "Recruitment platform with AI matching",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <head>
  <script dangerouslySetInnerHTML={{ __html: `
    (function(){try{var t=localStorage.getItem('theme')||'system';
    var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
    document.documentElement.classList.toggle('dark',d);
    document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();
  `}} />
</head>

      <body>
        <AppShell>  <ThemeProvider>{children}</ThemeProvider>
</AppShell>
      </body>
    </html>
  );
}
