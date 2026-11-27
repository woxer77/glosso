import type { Metadata } from "next";
import { Inter, Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GLOSSO — Language Learning via YouTube",
  description: "Interactive platform for mastering foreign languages through YouTube video lessons",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} dark`}
    >
      <body className="min-h-screen bg-bg text-text antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              classNames: {
                toast: "font-body border shadow-lg rounded-xl",
                success:
                  "border-status-strong/40 bg-surface text-text [&_[data-icon]]:text-status-strong",
                error:
                  "border-status-weak/40 bg-surface text-text [&_[data-icon]]:text-status-weak",
                info: "border-brand/40 bg-surface text-text [&_[data-icon]]:text-brand",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
