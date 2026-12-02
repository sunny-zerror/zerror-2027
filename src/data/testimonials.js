/**
 * What clients say on the expertise pages — the testimonials on zerrorstudios.com, the same on each.
 * `logo`: the client's white SVG from public/images/software-and-tools/clients/ (shown black
 * here), with where its mark sits across the logo's 288-unit square (`x`, `width`) so it lines up
 * on the left. Without a logo, the company's name stands in for it. `stat.value` counts up as a
 * testimonial opens: a sign, a number, a unit.
 */
export const testimonials = [
  {
    quote:
      "The strategic digital approach streamlined our diverse operations. We've seen remarkable improvement in inter-departmental synergy and resource management.",
    name: "Vikram Sharma",
    role: "Head of Digital",
    company: "RPSG Group",
    logo: { src: "/images/software-and-tools/clients/rpsg.svg", x: 44, width: 200 },
    stat: { value: "+45%", label: "Operational efficiency" },
  },
  {
    quote:
      "Our transition to a modern web platform completely redefined our audience engagement. The sleek design perfectly complements our premium editorial content.",
    name: "Arjun Mehta",
    role: "Digital Director",
    company: "Esquire India",
    logo: { src: "/images/software-and-tools/clients/esquire.svg", x: 17, width: 248 },
    stat: { value: "+120%", label: "Online readership" },
  },
  {
    quote:
      "Their strategic insight and creative execution helped us cut through the noise. We finally have a brand narrative that truly resonates with our target audience.",
    name: "Aisha Patel",
    role: "Marketing Director",
    company: "Disrptve",
    logo: { src: "/images/software-and-tools/clients/disrptve.svg", x: 35, width: 218 },
    stat: { value: "+85%", label: "Campaign reach" },
  },
  {
    quote:
      "The website perfectly captures our design philosophy. It's clean, functional, and has become our strongest asset for showcasing our portfolio to prospective clients.",
    name: "Rohan Desai",
    role: "Principal Architect",
    company: "Studio Akto",
    logo: { src: "/images/software-and-tools/clients/akto.svg", x: 98, width: 93 },
    stat: { value: "+60%", label: "Client inquiries" },
  },
  {
    quote:
      "Our online presence finally matches the quality of our magazine. The interactive features and visual storytelling have significantly boosted our reader retention.",
    name: "Priya Kapoor",
    role: "Creative Director",
    company: "Manifest India",
    logo: { src: "/images/software-and-tools/clients/manifest.svg", x: 56, width: 176 },
    stat: { value: "+300%", label: "Social engagement" },
  },
  {
    quote:
      "The new digital hub gives our fans unprecedented access to our projects. It's dynamic, engaging, and handles massive traffic spikes during our movie launches flawlessly.",
    name: "Sameer Singh",
    role: "Head of Production",
    company: "Salman Khan Films",
    logo: { src: "/images/software-and-tools/clients/skf.svg", x: 76, width: 137 },
    stat: { value: "+200%", label: "Fan interactions" },
  },
  {
    quote:
      "Working with them transformed our visual identity. Our portfolio now speaks for itself, and we've successfully positioned ourselves as a premium creative agency.",
    name: "Ramkrishna Tripathi",
    role: "Founder",
    company: "WineeMedia",
    stat: { value: "+3x", label: "Brand partnerships" },
  },
];
