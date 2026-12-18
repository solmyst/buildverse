import type { Metadata } from "next";
import localFont from "next/font/local";

import "./globals.css";

import { ThemeProvider } from "@/components/theme-provider";

const inter = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-inter",
  display: "swap"
});

const jetbrainsMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-jetbrains-mono",
  display: "swap"
});

// Assuming we don't have Fragment Mono locally yet, we'll use a fallback monospace for display
// You can replace this later by adding next/font/google config for Fragment Mono 
// when it's available or by adding the local font file.
// For now, mapping it to JetBrains Mono to prevent errors, but you can adjust.
const fragmentMono = {
  className: jetbrainsMono.className,
  style: { fontFamily: 'var(--font-jetbrains-mono)' },
  variable: '--font-fragment-mono'
};

export const metadata: Metadata = {
  metadataBase: new URL('https://buildverse.anush.tech'),
  title: "Anush Gupta — Buildverse City",
  description: "Explore Anush Gupta’s 3D portfolio city: project buildings, engineering floors, product decisions, and experience at Park+.",
  alternates: {
    canonical: 'https://buildverse.anush.tech',
  },
  openGraph: {
    title: "Anush Gupta — Buildverse City",
    description: "Explore Anush Gupta’s 3D portfolio city: project buildings, engineering floors, product decisions, and experience at Park+.",
    url: "https://buildverse.anush.tech",
    siteName: "Anush Gupta Portfolio",
    locale: "en_US",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Anush Gupta — Buildverse City: a 3D portfolio city rendered in Three.js" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og.png"],
    title: "Anush Gupta — Buildverse City",
    description: "Explore Anush Gupta’s 3D portfolio city: project buildings, engineering floors, product decisions, and experience at Park+.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        {/* Deep links to the city must not flash the lobby first. */}
        <script dangerouslySetInnerHTML={{ __html: "if(/^#city(\\/|$)/.test(location.hash))document.documentElement.dataset.city=1" }} />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} ${fragmentMono.variable} antialiased text-text-primary bg-bg-base overflow-x-hidden transition-colors duration-300`}
      >
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <a href="#main-content" className="skip-link">Skip to content</a>

          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
