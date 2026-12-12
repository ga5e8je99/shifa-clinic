import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { dirFor, isLocale } from "@/lib/locale";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: { default: "شفاء | نظام إدارة العيادات", template: "%s · شفاء" },
  description: "نظام إدارة عيادات متكامل: مرضى، مواعيد، سجلات طبية، روشتات، تحاليل، فواتير وصيدلية.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // Opt into dynamic rendering so Next.js applies the per-request CSP nonce to its scripts.
  await headers();

  return (
    <html lang={locale} dir={dirFor(locale)} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        className="min-h-screen bg-background text-foreground antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
