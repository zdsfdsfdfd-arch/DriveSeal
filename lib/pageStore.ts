import "server-only";
import { z } from "zod";
import { db, Problem } from "./server";
import { pagePaths, type PageCopy, type PagePath, type PageState } from "./content";

const defaults: Record<PagePath, PageCopy> = {
  services: {
    headline: "Which surface do you have?",
    intro:
      "Look at the edge where your driveway meets the street. Small stones in a dark surface usually mean asphalt. Pale slabs with straight joints usually mean concrete.",
    noteTitle: "Hard to tell from the curb?",
    note: "Send a wide photo and a close-up of the surface. We’ll help identify it before we talk about a finish.",
  },
  "services/asphalt": {
    headline: "Asphalt sealcoating",
    intro:
      "Sun and traffic can fade the dark finish on an asphalt driveway. Sealcoating gives the surface a fresh black finish and helps keep water out.",
    noteTitle: "Take a look along the edges",
    note: "A worn surface and a broken edge need different attention. If you see loose pieces, deep cracks or a low spot where water collects, send a close-up along with the full driveway. We’ll check what needs repair before sealing.",
  },
  "services/concrete": {
    headline: "Concrete sealing",
    intro:
      "Concrete often has a fine broom texture and straight joints between slabs. A clear sealer helps limit moisture absorption while keeping the natural gray finish.",
    noteTitle: "Show us the joints and corners",
    note: "A photo taken from the side helps us see chipped corners, flaking patches or a step between slabs. Tell us if the concrete has been sealed before. We’ll review its condition before recommending a finish.",
  },
  "how-it-works": {
    headline: "From your driveway to a quote",
    intro:
      "Start with a photo, a few measurements or just a request for a call. We’ll review your driveway before you choose a date.",
    noteTitle: "How the price range works",
    note: "We use the square footage of your driveway, the rate for its surface and the minimum visit charge in your area. If the size or service area needs checking, the team will review it with you.",
  },
  "photo-guide": {
    headline: "What should I photograph?",
    intro:
      "Start with the full driveway in daylight. Then tap a number to see which details to capture up close.",
    noteTitle: "Before you upload",
    note: "Choose up to five photos, each 10 MB or smaller. JPEG, PNG, WebP and HEIC are supported. Keep faces, license plates and house numbers out of the frame. After uploading, you can mark a spot and add a short note.",
  },
  "service-area": {
    headline: "Driveway sealing in the Tri-Cities",
    intro: "Enter your ZIP code to check coverage around Pasco, Kennewick and Richland, Washington.",
    noteTitle: "Just outside the area?",
    note: "You can still send a request. We’ll check the location with you before confirming a price or scheduling a visit.",
  },
  faq: {
    headline: "Frequently asked questions",
    intro: "Search for a word like “photos,” “price” or “ZIP” to find an answer.",
    noteTitle: "Have another question?",
    note: "Send a message to the owner. If you already have an estimate, include the request number so we can find it.",
  },
  work: {
    headline: "Our work",
    intro: "Drag the handle across each driveway to compare the surface before and after sealing.",
    noteTitle: "Want a similar finish?",
    note: "Choose a project to carry its surface type into your estimate. We’ll use your own measurements or photos to review your driveway.",
  },
};
type RecordRow = {
  path: PagePath;
  live: PageCopy | null;
  draft: PageCopy | null;
  revision: number;
  published_at: Date | null;
};
export async function livePage(path: PagePath): Promise<PageCopy> {
  const [row] = await db()<Pick<RecordRow, "live">[]>`select live from ds.site_pages where path=${path}`;
  return row?.live ?? defaults[path];
}
export async function livePages(withWork: boolean) {
  const rows = await db()<
    Pick<RecordRow, "path" | "live">[]
  >`select path, live from ds.site_pages where live is not null`;
  return pagePaths
    .filter((p) => p !== "work" || withWork)
    .map((path) => ({
      path: "/" + path,
      ...(rows.find((row) => row.path === path)?.live ?? defaults[path]),
    }));
}
export async function ownerPages(): Promise<PageState[]> {
  const rows = await db()<RecordRow[]>`select path,live,draft,revision,published_at from ds.site_pages`;
  return pagePaths.map((path) => {
    const row = rows.find((r) => r.path === path);
    return {
      path,
      live: row?.live ?? defaults[path],
      draft: row?.draft ?? null,
      revision: row?.revision ?? 0,
      publishedAt: row?.published_at?.toISOString() ?? null,
    };
  });
}
const field = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !value.includes("\0"));
export const pageAction = z.object({
  op: z.literal("editPage"),
  path: z.enum(pagePaths),
  revision: z.number().int().nonnegative(),
  mode: z.enum(["draft", "publish", "discard"]),
  copy: z.object({ headline: field(80), intro: field(360), noteTitle: field(95), note: field(900) }).strict(),
});
export async function editPage(input: z.infer<typeof pageAction>) {
  const sql = db();
  await sql.begin(async (tx) => {
    await tx`insert into ds.site_pages(path) values(${input.path}) on conflict (path) do nothing`;
    const [row] = await tx`select revision from ds.site_pages where path=${input.path} for update`;
    if (row.revision !== input.revision)
      throw new Problem("This page has changed in another tab. Reload the editor before saving.", 409);
    if (input.mode === "publish") {
      await tx`update ds.site_pages set live=${tx.json(input.copy)},draft=null,revision=revision+1,published_at=now() where path=${input.path}`;
    } else {
      const draft = input.mode === "draft" ? tx.json(input.copy) : null;
      await tx`update ds.site_pages set draft=${draft},revision=revision+1 where path=${input.path}`;
    }
  });
  return ownerPages();
}
export function fallbackPage(path: PagePath) {
  return defaults[path];
}
