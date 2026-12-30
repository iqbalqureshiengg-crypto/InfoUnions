import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";
import { googleSiteVerification, siteUrl } from "@/lib/env";
import { BRAND, SHARE_IMAGE } from "@/lib/brand";
import { getSiteSettings } from "@/lib/data/settings";
import { OrganizationJsonLd } from "@/components/seo/OrganizationJsonLd";

const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getSiteSettings();
  return {
    metadataBase: new URL(siteUrl),
    ...(googleSiteVerification ? { verification: { google: googleSiteVerification } } : {}),
    title: { default: seo.site_title, template: `%s | ${BRAND.name}` },
    description: seo.site_description,
    keywords: seo.keywords.split(",").map((k) => k.trim()).filter(Boolean),
    applicationName: BRAND.name,
    openGraph: {
      type: "website",
      siteName: BRAND.name,
      locale: "en_IN",
      images: [seo.og_image_url || SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#111111" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings();
  return (
    <html lang="en" className={`${montserrat.variable} ${inter.variable}`}>
      <head>
        <OrganizationJsonLd settings={settings} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
