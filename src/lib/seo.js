import { siteConfig, siteRoutes } from "@/config/site";
import { absoluteUrl, normalizePath } from "@/utils/url";

/** A page's entry in siteRoutes — or a fallback built from the brand defaults */
export function getRoute(path = "/") {
  const normalizedPath = normalizePath(path);
  return (
    siteRoutes.find((route) => route.path === normalizedPath) || {
      path: normalizedPath,
      title: siteRoutes[0].title,
      description: siteConfig.description,
    }
  );
}

/**
 * A page's address as its canonical link, og:url, sitemap entry and JSON-LD state it: the home
 * page keeps its "/" (https://www.brand.com/), the others end without one (https://www.brand.com/work).
 */
export function pageUrl(path = "/") {
  const url = absoluteUrl(path);
  return normalizePath(path) === "/" ? `${url}/` : url;
}

/** A project page's title and description: its own (projects.js `seo`), or made from its name and line */
export function projectMeta(project) {
  return {
    title: project.seo?.title || `${project.title} Case Study | ${siteConfig.name}`,
    description: project.seo?.description || project.tagline,
  };
}

/** The share cards ("/og/<name>" drawn, "/og/<name>.jpg" designed) are 1200×630; other pictures go without sizes */
const isShareCard = (image) => /^\/og(\/|$)/.test(image);

/** Indexed, and Google (and its AI Overviews) may show the share card and pictures large */
const ROBOTS = { index: true, follow: true, "max-image-preview": "large" };
const NO_INDEX = { index: false, follow: false };

/**
 * Metadata for any page, in the SEO plan's shape (03-SEO-files/meta-tags.html): the title as it is
 * (no template adds the brand), description, canonical, robots, Open Graph and the Twitter card.
 * Static pages use createPageMetadata(path); dynamic ones (/work/[slug]) call this from
 * generateMetadata with their own values.
 */
export function createMetadata({
  /** the whole <title>, brand included */
  title,
  description = siteConfig.description,
  /** the page's path; null for a page without an address of its own (the 404): no canonical, no og:url */
  path = "/",
  image = siteConfig.ogImage,
  imageAlt,
  noIndex = false,
} = {}) {
  const url = path === null ? null : pageUrl(path);
  const imageUrl = absoluteUrl(image);

  return {
    title: { absolute: title },
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    robots: noIndex ? NO_INDEX : ROBOTS,
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: siteConfig.name,
      title,
      description,
      ...(url ? { url } : {}),
      images: [
        {
          url: imageUrl,
          ...(isShareCard(image) ? { width: 1200, height: 630 } : {}),
          alt: imageAlt || title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
      ...(siteConfig.twitterHandle ? { site: siteConfig.twitterHandle, creator: siteConfig.twitterHandle } : {}),
    },
  };
}

/** Metadata for a page listed in siteRoutes */
export function createPageMetadata(path) {
  const route = getRoute(path);
  return createMetadata({
    title: route.title,
    description: route.description,
    path: route.path,
    image: route.image,
    noIndex: route.noIndex,
  });
}

/** Root layout: site-wide defaults (the home page's words and card) and verification tags */
export function createRootMetadata() {
  const home = getRoute("/");
  const defaults = createMetadata({ title: home.title, description: home.description, path: null, image: home.image });
  const google = process.env.GOOGLE_SITE_VERIFICATION;
  const bing = process.env.BING_SITE_VERIFICATION;

  return {
    ...defaults,
    metadataBase: new URL(siteConfig.url),
    applicationName: siteConfig.name,
    authors: [{ name: siteConfig.name, url: pageUrl("/") }],
    creator: siteConfig.name,
    publisher: siteConfig.name,
    formatDetection: { telephone: false, address: false, email: false },
    appleWebApp: { title: siteConfig.name },
    // Search Console / Bing Webmaster Tools ownership (set in .env.local or on the host)
    verification: {
      ...(google ? { google } : {}),
      ...(bing ? { other: { "msvalidate.01": bing } } : {}),
    },
  };
}

export function createViewport() {
  return {
    // The black of the intro screen
    themeColor: siteConfig.colors.void,
    colorScheme: "light",
    width: "device-width",
    initialScale: 1,
  };
}
