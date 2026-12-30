import type { Metadata } from "next";
import localFont from "next/font/local";

import SkipLink from "@/components/skip-link";
import "./globals.css";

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

const title = "Anush Gupta · Product portfolio you can walk through";
const description = "A 3D city where every building is a piece of my work. Four product internships at Park+, where our team took daily insurance sales from 5 to 60, and fifteen projects.";

export const metadata: Metadata = {
  metadataBase: new URL('https://buildverse.anush.tech'),
  title,
  description: description,
  alternates: {
    canonical: 'https://buildverse.anush.tech',
  },
  openGraph: {
    title,
    description: description,
    url: "https://buildverse.anush.tech",
    siteName: "Anush Gupta Portfolio",
    locale: "en_US",
    type: "website",
    images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "The Buildverse island city from above, beside the name Anush Gupta. A seaplane tows a banner: Open to PM roles" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/share.jpg"],
    title,
    description: description,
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
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased text-text-primary bg-bg-base overflow-x-hidden`}
      >
        <SkipLink />
        {children}
      </body>
    </html>
  );
}
