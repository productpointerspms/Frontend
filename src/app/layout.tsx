import type { Metadata } from "next";
import { geistSans, geistMono, montserrat, bricolage } from "@/lib/fonts";
import "./globals.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import OrganizationJsonLd from "@/components/seo/OrganizationJsonLd";
import SiteChrome from "@/components/SiteChrome";
import { SITE_NAME, SITE_URL, SITE_DESCRIPTION, SOCIAL_LINKS } from "@/lib/seo";

const Arial = {
  variable: "--font-arial",
};

const DEFAULT_TITLE =
  "ProductPointers — Product Management Courses, Mentorship & Community";

// e.g. "https://x.com/ProductPointers" -> "@ProductPointers"
const X_HANDLE = `@${SOCIAL_LINKS.x.split("/").filter(Boolean).pop()}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Product Management course",
    "Product Manager training",
    "Product Management mentorship",
    "Product Management internship",
    "how to become a Product Manager",
    "Product Management community Africa",
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/logo.png" }],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    site: X_HANDLE,
    creator: X_HANDLE,
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/logo.png"],
  },
  icons: {
    icon: "/images/favicon.png",
  },
  // Light-only design: stops browser auto-dark / force-dark from recolouring the pages.
  other: { "color-scheme": "light only" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${montserrat.variable} ${bricolage.variable} ${Arial.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased font-montserrat" suppressHydrationWarning>
        <SiteChrome
          header={<Header />}
          footer={<Footer />}
          structuredData={<OrganizationJsonLd />}
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
