/**
 * A person's two portraits (public/images/about/team/, the designer's set of 2026-12-18): at rest the
 * particle portrait, on hover the real photo — 720 × 900 (4:5, twice the cells), the same framing on
 * the same blue, so one crossfades into the other — and the rest one as a tiny picture to stand in
 * while it loads (`blur`)
 */
const portraits = (key, blur) => ({
  rest: `/images/about/team/${key}.webp`,
  photo: `/images/about/team/${key}-photo.webp`,
  blur,
});

/**
 * The team, in the About grid's order: four columns, gaps (null) where the grid shows a dark cell.
 */
export const teamGrid = [
  null,
  {
    name: "Rohit Tiwari",
    role: "Founder & CEO",
    ...portraits(
      "rohit",
      "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAADwAQCdASoIAAoAAoBCJbACdLoAAmj+zgAA/trHnKaGiG8lybgxAGLzdZKh6n3OE4Pp/jfvIC/TfiI7T/6GK1nV/+J5QZD+cvs0uTP8cTOeCtG0AAA=",
    ),
  },
  {
    name: "Shreevar Jhunjhunwala",
    role: "Head of Business Development",
    ...portraits(
      "shreevar",
      "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAwAgCdASoIAAoAAoBCJbACdLoAAnaSbVxAAAD+wbmndV2vqL2bYXw/jUKEtlrLGrCtTHoodr3aPfvAqDaP/PVH+p+tx/6hiN3+csb4dD/8XcG+Fj59wAAA",
    ),
  },
  null,

  {
    name: "Anand Vishwakarma",
    role: "CTO",
    ...portraits(
      "anand",
      "data:image/webp;base64,UklGRmIAAABXRUJQVlA4IFYAAACQAgCdASoIAAoAAoBCJbACdLoAEIaZafzuS5co8AD+0PpPFkZl3XFlqxMmVV2bFThPYytX6Ck1rbr1lK09Yd/5xeAfHhIP/VrC/cv1YP8XcG6cWyGAAA==",
    ),
  },
  null,
  {
    name: "Mehak Nayak",
    role: "Operations Manager",
    ...portraits(
      "mehak",
      "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAAAwAgCdASoIAAoAAoBCJbACdLoAAncVIydxAAD+0eHUiyVVcEOsUYDzvDGN+50vWwFi0Zrw997V2oQJAUNRQD/56pxyMm1f8tYX/Big3Z8Qv1r7di4WTwAA",
    ),
  },
  {
    name: "Sunny Kurmi",
    role: "Senior Frontend Developer",
    ...portraits(
      "sunny",
      "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAAAwAgCdASoIAAoAAoBCJbACdLoAAzkm6Y9sAAD+wbwaRpCOhkjz//VqyXNvvJr18IK27g3Y30UpLwM/9CVE+njIf9Wh/AdJ5cP4u4N0z7bvmAAA",
    ),
  },

  {
    name: "Ayush Kumar Ahirwar",
    role: "Junior Fullstack Developer",
    ...portraits(
      "ayush",
      "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAABQAgCdASoIAAoAAoBCJbACdLoAAzd0X3Z3HjAA/tDuCQqA68zrvCDQasgNcXMZHIh3zdgUQhvEq38opD/89Nk1Ftf8tD/Rta+B/9b0nN9JHx1wAAA=",
    ),
  },
  {
    name: "Inderjit Singh",
    role: "Three.js Developer",
    ...portraits(
      "inderjit",
      "data:image/webp;base64,UklGRmAAAABXRUJQVlA4IFQAAAAwAgCdASoIAAoAAoBCJbACdLoAAnSFfLhYAAD+rTMl9IOfff3oOeyMlqRdL7nKGpE5LWCdRrHDRwzCopF7z/z1TjkZNq/5CUP4LO1f/F3BumfOEAA=",
    ),
  },
  null,
  {
    name: "Dravya Bansal",
    role: "Shopify Developer",
    ...portraits(
      "dravya",
      "data:image/webp;base64,UklGRl4AAABXRUJQVlA4IFIAAAAwAgCdASoIAAoAAoBCJbACdLoAAx7jEVRgAAD+rT093b0HODRZQx0ZArVgfSjL93K/xcBL43y4hn1g/89UgPjxlln/LWF+5fQ//F3BunFq6AAA",
    ),
  },

  null,
  {
    name: "Sukhveer Kaur",
    role: "UI/UX Designer",
    ...portraits(
      "sukhveer",
      "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAABQAgCdASoIAAoAAoBCJbACdLoAAzfKHWN7OgAA/sG5qJfkMfbeNg6UDZd+2IzJ2ngwMHicLFCNOPMGJxBgyH1RL3/5yO986v+lj+mMN2def8x5maBWpJnAAAA=",
    ),
  },
  {
    name: "Lingkan Mondal",
    role: "UI/UX Designer",
    ...portraits(
      "lingkan",
      "data:image/webp;base64,UklGRmQAAABXRUJQVlA4IFgAAACQAgCdASoIAAoAAoBCJbACdLoAEIaZXQL+zrg0AAD+0O/y3bW8rrAdVCfmfBXIuJEhNUpPNt84WE5l1mdViM3/oSoffLLP+WsL+LMp6/f4u4N0z7b4UAAA",
    ),
  },
  null,
];
