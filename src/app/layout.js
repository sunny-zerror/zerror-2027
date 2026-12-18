import "lenis/dist/lenis.css";
import "@/styles/globals.css"; // pulls in fonts.css
import SiteLayout from "@/components/layout/SiteLayout";
import { siteConfig } from "@/config/site";
import { createRootMetadata, createViewport } from "@/lib/seo";

export const metadata = createRootMetadata();
export const viewport = createViewport();

// Structured data is one graph per page (each page.js renders its pageSchema()): the brand and the
// website are in the home page's, the other pages point to them by @id
export default function RootLayout({ children }) {
  return (
    <html lang={siteConfig.language}>
      <body suppressHydrationWarning>
        <SiteLayout>{children}</SiteLayout>
      </body>
    </html>
  );
}
