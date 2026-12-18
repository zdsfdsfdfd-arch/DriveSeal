export const pagePaths = [
  "services",
  "services/asphalt",
  "services/concrete",
  "how-it-works",
  "photo-guide",
  "service-area",
  "faq",
  "work",
] as const;
export type PagePath = (typeof pagePaths)[number];
export type PageCopy = { headline: string; intro: string; noteTitle: string; note: string };
export type PageState = {
  path: PagePath;
  live: PageCopy;
  draft: PageCopy | null;
  revision: number;
  publishedAt: string | null;
};
export const pageNames: Record<PagePath, string> = {
  services: "Services",
  "services/asphalt": "Asphalt sealcoating",
  "services/concrete": "Concrete sealing",
  "how-it-works": "How it works",
  "photo-guide": "Photo guide",
  "service-area": "Service area",
  faq: "FAQ",
  work: "Our Work",
};
export const navigation = [
  { path: "services", label: "Services" },
  { path: "how-it-works", label: "How it works" },
  { path: "photo-guide", label: "Photo guide" },
  { path: "work", label: "Our Work" },
  { path: "service-area", label: "Service area" },
  { path: "faq", label: "FAQ" },
  { path: "contact", label: "Contact" },
];
export const isPage = (path: string): path is PagePath => pagePaths.some((item) => item === path);
