# Zerror 2027

Website for Zerror 2027, built on Next.js (App Router), JavaScript, Tailwind CSS v4, Lenis and GSAP.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build — run it before every deploy
npm run check    # lint + formatting
```

## Change the brand in one place

`src/config/site.js` is the single source of truth: name, tagline, description, summary, contact details, address, socials, colours, the brand facts under `entity`, and the list of pages (`siteRoutes`). It feeds:

- every page's `<title>`, meta description, canonical URL and social cards (`src/lib/seo.js`)
- the JSON-LD structured data Google and AI assistants read (`src/lib/schema.js`)
- `sitemap.xml`, `robots.txt`, `llms.txt`, the web manifest, favicon, apple icon and social card
- the header menu (links, and the Pitch deck / Schedule a call buttons under `menuActions`) and footer links, and the contact details on the pages

Empty values are hidden on the live site and show as dashed hints in development.

## Folder structure

```
public/
  fonts/<family>/          brand fonts (.woff2), declared in src/styles/fonts.css
  icons/                   SVG icons that aren't in Remix Icon
  images/<page>/           images per page (home/, about/, contact/); common/ for shared ones
  videos/<page>/           background films (.mp4, H.264, muted)
  models/<page>/           3D data the WebGL draws: land/ (the planet's land, baked from planet/terrain.js), what-we-do/…
  audio/site/              the site's own sound (music, wind, hum, cues) — src/lib/audio/site-sound.js
  pdf/                     downloads, e.g. the pitch deck the header menu links to
  logo.svg                 the brand logo (white): header, footer and Google's knowledge panel
src/
  app/                     routes — each page.js sets its metadata and lists its sections
    layout.js              <html>, global CSS, SiteLayout (each page renders its own JSON-LD)
    page.js                home
    about/, contact/       pages
    api/contact/           contact form → email
    icon.js, apple-icon.js generated favicon and home-screen icon (swap for the real files)
    og/, og/[card]/        generated 1200×630 social cards — the default and one per page (until the designed /og/*.jpg files)
    robots.js, sitemap.js, manifest.js, llms.txt/   generated from site.js
    not-found.js, error.js
  components/
    layout/                SiteLayout, Header (the floating menu), Footer, Loader (the name's definition while the site loads)
    sections/<page>/       one folder per page, one file per section (HomeHero, HomeServices…)
    ui/                    Button, NavLink, ParticleStage, ParticleVolume, NightWorld, SoundToggle, Testimonials, ClientMarquee, Eyebrow, DevHint…
    animation/             GlobalAnimations: scroll animations switched on by data attributes
    providers/             Providers, LenisScroll, MenuProvider (useMenu() opens the header menu from anywhere)
    seo/                   JsonLd
  config/site.js           ← the brand
  data/                    content lists: projects.js, team.js, clients.js, testimonials.js, heroStory.js, aboutWalk.js…
  hooks/                   custom hooks
  lib/                     seo.js, schema.js, gsap.js, mail.js (form emails), audio/, webgl/ (the 3D worlds: brick-world, about-world, night-world, particle-volume, planet/…)
  styles/                  globals.css (tokens, layout classes) and fonts.css (typography)
  utils/                   url.js, format.js, cn.js, motion.js, validate.js
```

## Add a page

1. Add it to `siteRoutes` in `src/config/site.js` — `nav: true` puts it in the menus; `nav: "What we do"` lists it under that group, which folds open in the header menu.
2. Create `src/components/sections/<page>/` with one file per section and an `index.js`.
3. Create `src/app/<page>/page.js`:

```jsx
import { ServicesHero, ServicesList } from "@/components/sections/services";
import JsonLd from "@/components/seo/JsonLd";
import { pageSchema } from "@/lib/schema";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/services");

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={pageSchema("/services")} />
      <ServicesHero />
      <ServicesList />
    </>
  );
}
```

Its title, description, canonical URL, breadcrumbs, sitemap entry and llms.txt line follow from `siteRoutes`.

## Design system

`src/styles/fonts.css` holds the `@font-face` rules, font families, the root size every `rem` scales from, the h1–h6 sizes (mobile and desktop) and the text styles. `src/styles/globals.css` holds the colours, spacing rhythm, container width, page defaults and layout classes.

- **Headings:** `h1`–`h6` (one `h1` per page). Borrow a size with `.h1`–`.h6` or `text-h1`…`text-h6`.
- **Text:** `text-body-lg`, `text-body`, `text-caption`, `text-eyebrow`, `text-cta`; families `primary-font` / `secondary-font`.
- **Layout:** `container` (centred, max width, side gutters), `section` (vertical rhythm), `padding` (side gutters only), `center`, `cover`, `no-scrollbar`.
- **Spacing tokens:** `px-gutter`, `py-section`, `mt-stack`, `gap-grid`, `h-header`, and `pt-page` for a page's first section under the fixed header.
- **Colours:** `ink`, `paper`, `muted`, `line`, `surface`, `accent`, `error` — as `text-*`, `bg-*`, `border-*`.
- **Breakpoint:** custom CSS switches at 48rem (768px), Tailwind's `md`.

### Brand fonts

1. Put the `.woff2` files in `public/fonts/<family>/`.
2. Uncomment and fill the `@font-face` blocks at the top of `src/styles/fonts.css`.
3. Name the families first in `--font-primary` (headings) and `--font-secondary` (body).

## Animations

Add a data attribute; no animation code needed in the section (`src/components/animation/GlobalAnimations.jsx`):

- `data-heading-effect` — the heading's lines rise out of a mask
- `data-para-effect` — the same for paragraphs, quicker
- `data-img-effect` — on an image's frame: it opens upward while the image settles from a zoom
- `data-reveal` — fades up; `data-reveal="stagger"` does its children one by one; `data-reveal="fade"` is opacity only
- `data-parallax="0.15"` — an image drifts with the scroll inside an overflow-hidden frame
- `data-hide-header` — on a section (full-bleed media, say): the header tucks away while it passes under it

For custom timelines, import from `@/lib/gsap` (never from `gsap` directly) and use `useGSAP` with a scope. Smooth scrolling is Lenis (`window.lenis`); panels that scroll on their own need `data-lenis-prevent`.

## SEO and AI search

The words are the SEO plan's (`feedback/Zerror-website-handover/03-SEO-files`, 18 December 2026); every tag, file and graph is built from `src/config/site.js` and `src/data/projects.js`.

- **One address.** `siteConfig.url` is `https://www.zerrorstudios.com`, or `NEXT_PUBLIC_SITE_URL` when it's set (`.env.local` sets localhost for development; leave it unset on Vercel). Every canonical, `og:url`, sitemap and robots URL, llms.txt link and JSON-LD `@id` comes from it.
- **Previews stay out of Google.** `next.config.mjs` sends `X-Robots-Tag: noindex, nofollow` on any `*.vercel.app` host (previews and the production alias). The live domain isn't touched, so the rule can stay after launch. It also redirects `zerrorstudios.com` to `https://www.zerrorstudios.com` (308) and `/work/point-of` to `/work` (301).
- **Metadata** (`src/lib/seo.js`): a route's `title` in `siteRoutes` is its whole `<title>` (no template adds the brand), with its description, a self-referencing canonical, `robots: index, follow, max-image-preview:large` (`noIndex: true` gives `noindex, nofollow` and keeps it out of the sitemap and llms.txt), Open Graph (`og:type` website) and a `summary_large_image` card; `<html lang="en-IN">`, theme colour `#000000`. Case studies take theirs from `seo` in `projects.js` and share their `cover.webp`.
- **JSON-LD** (`src/lib/schema.js`): one `@graph` per page, which the page renders with `pageSchema(path)`. Home: Organization (founder, `knowsAbout`, slogan, the four services as an offer catalogue), WebSite and WebPage. Every other page: its WebPage (AboutPage or ContactPage from `schemaType`) and BreadcrumbList, plus the Service of a page with a `serviceType`, Zcom on eCommerce (`entity.products`) and a CreativeWork on each case study (`projectSchema`). The pitch deck has none.
- **`sitemap.xml`, `robots.txt`, `llms.txt`**: the pages in `siteRoutes` that aren't `noIndex`, then the case studies in `projectsForSearch` order with their `seo.priority`; `contentUpdated` is every URL's lastmod (move it when the content changes). robots.txt welcomes the AI crawlers by name and keeps `/api/` out. llms.txt is `summary`, `overview`, each page's `llms` line, `entity.knownFor` and `entity.facts`.

### Share cards and favicon

Until the designer's files arrive they are drawn at build time (`src/app/og/card.js`): `/og/<name>` is a 1200×630 card (black, the logo small at the top left, the page's headline from `shareCards` in `site.js` inside the middle 630×630), and `icon.js` and `apple-icon.js` draw the wordmark's "z", white on black.

When the files arrive:

1. **Share images**: put `default.jpg`, `home.jpg`, `websites.jpg`, `ecommerce.jpg`, `software.jpg`, `branding.jpg`, `work.jpg`, `about.jpg` and `contact.jpg` (1200×630, under 300 KB) in `public/og/`. Then change one line per page in `src/config/site.js`: the route's `image: "/og/home"` becomes `image: "/og/home.jpg"`, and so on; `ogImage: "/og/default"` becomes `"/og/default.jpg"` (privacy and the pitch deck). The home card is the Organization's `image` in the JSON-LD too. Once all nine are in, `src/app/og/` and `shareCards` can go.
2. **Favicon set**: delete `src/app/icon.js` and `apple-icon.js`, put `icon.svg`, `favicon.ico` and `apple-icon.png` in `src/app/`, and `icon-192.png`, `icon-512.png` and `icon-maskable-512.png` in `public/icons/`, listed in `src/app/manifest.js`.
3. Paste a link into WhatsApp and https://www.linkedin.com/post-inspector/ to check.

### Launch checklist

- [ ] On Vercel: `www.zerrorstudios.com` as the production domain with `zerrorstudios.com` added (the redirect does the rest); `NEXT_PUBLIC_SITE_URL` unset or `https://www.zerrorstudios.com`; the SMTP settings (the contact and join forms share them) and verification codes
- [ ] Google Search Console: add `https://www.zerrorstudios.com`, submit `/sitemap.xml`, request indexing of Home, Websites, eCommerce and Software
- [ ] Bing Webmaster Tools: import from Search Console and submit the sitemap (Bing's index also feeds ChatGPT and Copilot)
- [ ] Check pages at https://search.google.com/test/rich-results and https://validator.schema.org
- [ ] A Google Business Profile with the same name, address and phone, linked in `entity.sameAs`
