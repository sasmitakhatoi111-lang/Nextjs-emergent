import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { RealtimeProvider } from "@/components/providers/RealtimeProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    default: "WeboAsk - Q&A Platform for Knowledge Sharing",
    template: "%s | WeboAsk"
  },
  description: "WeboAsk is a community-driven Q&A platform where knowledge grows through collaboration. Ask questions, share answers, and learn together.",
  keywords: ["Q&A", "questions", "answers", "knowledge sharing", "community", "help", "discussion"],
  authors: [{ name: "WeboAsk Team" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "WeboAsk",
    title: "WeboAsk - Q&A Platform for Knowledge Sharing",
    description: "A community-driven Q&A platform where knowledge grows through collaboration.",
  },
  twitter: {
    card: "summary_large_image",
    title: "WeboAsk - Q&A Platform",
    description: "A community-driven Q&A platform where knowledge grows through collaboration.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#ffffff" />
        {/* Prevent flash of wrong theme */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var isDark = theme === 'dark' || (theme === 'system' && systemDark) || (!theme && systemDark);
                  document.documentElement.classList.add(isDark ? 'dark' : 'light');
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0f172a' : '#ffffff');
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider>
          <AuthProvider>
            <RealtimeProvider>
              <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950 transition-colors">
                <Header />
                <main className="flex-1">
                  {children}
                </main>
                <Footer />
              </div>
              <Toaster 
                position="top-right" 
                toastOptions={{
                  className: 'dark:bg-gray-800 dark:text-white',
                }}
              />
            </RealtimeProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
