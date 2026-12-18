/*
 * schema.org structured data (JSON-LD) — how Google, Bing and AI assistants learn who the brand
 * is, what it does and how the pages fit together. One graph per page, in the SEO plan's shape
 * (feedback/Zerror-website-handover/03-SEO-files/schema/<page>.json), built from site.js and the
 * data files and linked by @id. Only what's filled in is stated.
 *
 *   Every page:   pageSchema(path, { faqs, title, description, crumbs, nodes })
 *                   home         the brand (Organization/Person…) + WebSite + WebPage
 *                   other pages  WebPage (AboutPage, ContactPage… from siteRoutes' schemaType)
 *                                + Service (a page with a serviceType) + SoftwareApplication (a
 *                                product shown there) + `nodes` + BreadcrumbList
 *   Case studies: projectSchema(project), passed to pageSchema as a node
 *
 * Render with <JsonLd data={…} />. Check with https://search.google.com/test/rich-results
 */
import { siteConfig, siteRoutes } from "@/config/site";
import { getRoute, pageUrl, projectMeta } from "@/lib/seo";
import { absoluteUrl, normalizePath } from "@/utils/url";

const { entity, contact } = siteConfig;
const isPerson = entity.type === "Person";

const ENTITY_ID = `${pageUrl("/")}#${isPerson ? "person" : "organization"}`;
const WEBSITE_ID = `${pageUrl("/")}#website`;

/** Drops empty values, so the markup only claims what's known */
function clean(node) {
  return Object.fromEntries(
    Object.entries(node).filter(
      ([, value]) => value !== undefined && value !== null && value !== "" && !(Array.isArray(value) && !value.length),
    ),
  );
}

/** A list of one is stated as that one value ("Worldwide", a single founder) */
const one = (list) => (list.length === 1 ? list[0] : list);

/** Every profile of the brand — Google uses these to connect its knowledge panel */
export function sameAs() {
  return [...Object.values(siteConfig.socials), ...entity.sameAs].filter(Boolean);
}

function postalAddress() {
  const { street, city, state, postalCode, country } = siteConfig.address;
  if (!street && !city) return undefined;
  return clean({
    "@type": "PostalAddress",
    streetAddress: street,
    addressLocality: city,
    addressRegion: state,
    postalCode,
    addressCountry: country,
  });
}

const person = ({ name, jobTitle, url, sameAs: profiles = [] }) =>
  clean({ "@type": "Person", name, jobTitle, url, sameAs: profiles });

/** The service pages (siteRoutes with a serviceType), offered by the brand: the Organization's catalogue */
function offerCatalog() {
  const services = siteRoutes.filter((route) => route.serviceType);
  if (!services.length) return undefined;
  return {
    "@type": "OfferCatalog",
    name: `${siteConfig.name} services`,
    itemListElement: services.map((route) => ({
      "@type": "Offer",
      itemOffered: { "@id": `${pageUrl(route.path)}#service` },
    })),
  };
}

/** The brand itself: Organization (or a LocalBusiness subtype) — or Person for a personal portfolio */
export function entitySchema() {
  const common = {
    "@id": ENTITY_ID,
    name: siteConfig.name,
    alternateName: siteConfig.alternateNames,
    url: pageUrl("/"),
    description: siteConfig.summary,
    email: contact.email,
    telephone: contact.phone,
    address: postalAddress(),
    sameAs: sameAs(),
    knowsAbout: entity.knowsAbout,
  };

  if (isPerson) {
    const { worksFor } = entity;
    return clean({
      "@type": "Person",
      ...common,
      jobTitle: entity.jobTitle,
      worksFor: worksFor.name ? clean({ "@type": "Organization", name: worksFor.name, url: worksFor.url }) : undefined,
      image: entity.image ? absoluteUrl(entity.image) : undefined,
    });
  }

  const hasGeo = entity.geo.latitude && entity.geo.longitude;

  return clean({
    "@type": entity.type,
    ...common,
    // Only when the registered name differs from the brand's
    legalName: siteConfig.legalName !== siteConfig.name ? siteConfig.legalName : undefined,
    logo: { "@type": "ImageObject", url: absoluteUrl(siteConfig.logo) },
    image: absoluteUrl(entity.image || getRoute("/").image || siteConfig.ogImage),
    foundingDate: entity.foundingDate,
    founder: entity.founders.length ? one(entity.founders.map(person)) : undefined,
    areaServed: entity.areaServed.length ? one(entity.areaServed) : undefined,
    slogan: siteConfig.slogan,
    hasOfferCatalog: offerCatalog(),
    // LocalBusiness details — left empty for other types
    priceRange: entity.priceRange,
    openingHours: entity.openingHours,
    geo: hasGeo
      ? { "@type": "GeoCoordinates", latitude: entity.geo.latitude, longitude: entity.geo.longitude }
      : undefined,
    hasMap: siteConfig.mapUrl,
  });
}

/** The site — its name is what Google shows as the site name in results */
export function websiteSchema() {
  return clean({
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: pageUrl("/"),
    name: siteConfig.name,
    inLanguage: siteConfig.language,
    publisher: { "@id": ENTITY_ID },
  });
}

/** A service page's service (siteRoutes' serviceType): provided by the brand, described as the page is */
function serviceSchema(route) {
  const url = pageUrl(route.path);
  return clean({
    "@type": "Service",
    "@id": `${url}#service`,
    name: route.label,
    serviceType: route.serviceType,
    description: route.description,
    provider: { "@id": ENTITY_ID },
    areaServed: entity.areaServed.length ? one(entity.areaServed) : undefined,
    url,
  });
}

/** One of the brand's own products (entity.products), on the page that shows it */
function productSchema(product) {
  const url = pageUrl(product.page);
  return clean({
    "@type": "SoftwareApplication",
    "@id": `${url}#${product.name.toLowerCase().replace(/[^a-z\d]+/g, "-")}`,
    name: product.name,
    applicationCategory: product.applicationCategory,
    operatingSystem: product.operatingSystem,
    description: product.description,
    creator: { "@id": ENTITY_ID },
    url,
  });
}

/** "/expertise/websites" → Websites: the path's pages that exist (siteRoutes), not folders like /expertise */
function crumbsFor(path) {
  const segments = normalizePath(path).split("/").filter(Boolean);
  return segments
    .map((_, i) => `/${segments.slice(0, i + 1).join("/")}`)
    .filter((crumbPath, i, all) => i === all.length - 1 || siteRoutes.some((route) => route.path === crumbPath))
    .map((crumbPath) => ({
      name:
        getRoute(crumbPath).label ||
        crumbPath
          .split("/")
          .pop()
          .replace(/-/g, " ")
          .replace(/^\w/, (c) => c.toUpperCase()),
      path: crumbPath,
    }));
}

export function breadcrumbSchema(path, crumbs = crumbsFor(path)) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...crumbs].map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: pageUrl(crumb.path),
    })),
  };
}

/**
 * A page's graph: on the home page the brand and the website too; then the WebPage (AboutPage,
 * ContactPage… from siteRoutes' schemaType) tied to the site and the brand, a service page's
 * Service, the products it shows, any `nodes` (a case study's CreativeWork) and the breadcrumbs.
 * Pass `faqs` when the page shows them (it becomes an FAQPage too), and `title` / `description` /
 * `crumbs` for dynamic pages that aren't in siteRoutes.
 */
export function pageSchema(path, { faqs = [], title, description, crumbs, type, nodes = [] } = {}) {
  const route = getRoute(path);
  const url = pageUrl(route.path);
  const isHome = route.path === "/";
  const types = ["WebPage", type || route.schemaType, faqs.length && "FAQPage"].filter(
    (value, i, all) => value && all.indexOf(value) === i,
  );

  const page = clean({
    "@type": one(types),
    "@id": `${url}#webpage`,
    url,
    name: title || route.title,
    description: description || route.description,
    inLanguage: siteConfig.language,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ENTITY_ID },
    mainEntity: faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      ...(isHome ? [entitySchema(), websiteSchema()] : []),
      page,
      ...(route.serviceType ? [serviceSchema(route)] : []),
      ...entity.products.filter((product) => product.page === route.path).map(productSchema),
      ...nodes,
      ...(isHome ? [] : [breadcrumbSchema(route.path, crumbs)]),
    ],
  };
}

/**
 * A project's page (/work/<slug>, src/data/projects.js): the work itself, made by the brand — its
 * name, and the page's headline (its title without the brand) and description. A node for its
 * pageSchema().
 */
export function projectSchema(project) {
  const url = pageUrl(`/work/${project.slug}`);
  const { title, description } = projectMeta(project);
  return clean({
    "@type": "CreativeWork",
    "@id": `${url}#work`,
    name: project.title,
    headline: title.replace(/\s*\|[^|]*$/, ""),
    description,
    creator: { "@id": ENTITY_ID },
    url,
  });
}
