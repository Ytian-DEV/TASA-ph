import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Tasa — Board Exam Simulator",
    template: "%s | Tasa",
  },
  description:
    "Independent, distraction-free Philippine PRC licensure examination simulator built for realistic stamina, timing, and GWA grading accuracy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#0B0D12] font-sans text-[#F3F5F8] antialiased selection:bg-[#3B6EA5]/30 selection:text-[#F3F5F8]">
        {children}
      </body>
    </html>
  );
}
