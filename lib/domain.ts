import { z } from "zod";
export const materials = ["Asphalt", "Concrete", "I’m not sure"] as const;
export const stages = ["New", "Reviewing", "Quoted", "Scheduled", "Completed", "Lost"] as const;
export const kinds = ["Crack", "Stain", "Edge damage", "Other"] as const;
export type Material = (typeof materials)[number];
export type Section = { length: number; width: number };
export type Rate = {
  id: string;
  material: Material;
  low: number;
  high: number;
  minimum: number;
  active: boolean;
};
export type Zone = { zip: string; city: string };
export type Project = {
  id: string;
  material: Material;
  city: string;
  area: number | null;
  before_id: string;
  after_id: string;
  published: boolean;
  hero: boolean;
};
export type Settings = { phone: string; email: string; faq: { q: string; a: string }[] };
export type Price = {
  area: number | null;
  low: number | null;
  high: number | null;
  rateId: string | null;
  covered: boolean;
};
export const defaults: Settings = {
  phone: "",
  email: "",
  faq: [
    {
      q: "Can I get an estimate without measuring?",
      a: "Yes. Send a photo from the street so we can see the whole driveway. A close-up helps us check any trouble spots. You can also ask us to review your driveway without photos.",
    },
    {
      q: "How do we agree on a price?",
      a: "We review the size, surface and condition of your driveway. We’ll contact you to go over the work and confirm the price before we schedule a visit.",
    },
    {
      q: "Where do you work?",
      a: "We serve Pasco, Kennewick and Richland in the Tri-Cities area of Washington. If you live nearby, send your ZIP code and we’ll check availability.",
    },
  ],
};
const dim = z.number().positive().max(5000).multipleOf(0.01);
const section = z.object({ length: dim, width: dim });
export const measureSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("sections"), sections: z.array(section).min(1).max(2) }),
  z.object({ mode: z.literal("area"), area: z.number().min(1).max(25000000).multipleOf(0.01) }),
  z.object({ mode: z.literal("photo") }),
  z.object({ mode: z.literal("review") }),
]);
export type Measure = z.infer<typeof measureSchema>;
export const baseSchema = z.object({
  zip: z.string().regex(/^\d{5}$/),
  material: z.enum(materials),
  measure: measureSchema,
});
export const markSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  kind: z.enum(kinds),
  note: z.string().trim().max(240),
});
export type Mark = z.infer<typeof markSchema>;
export const photoSchema = z.object({ id: z.uuid(), marks: z.array(markSchema).max(20) });
export type Photo = z.infer<typeof photoSchema> & { url?: string };
export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  channel: z.enum(["Phone", "Text", "Email"]),
  contact: z.string().trim().min(3).max(180),
  time: z.string().trim().max(120),
});
export const submitSchema = baseSchema
  .extend({
    idempotency: z.uuid(),
    token: z.string().min(1).max(160),
    source: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{4,24}$/)
      .nullable(),
    photos: z.array(photoSchema).max(5),
    contact: contactSchema,
    website: z.literal(""),
  })
  .refine(
    ({ contact: c }) =>
      c.channel === "Email"
        ? z.email().safeParse(c.contact).success
        : /^\+?[\d ().-]+$/.test(c.contact) && /^1?\d{10}$/.test(c.contact.replace(/\D/g, "")),
    { message: "Check your phone number or email." },
  )
  .refine((d) =>
    d.measure.mode === "photo"
      ? d.photos.length > 0 && new Set(d.photos.map((p) => p.id)).size === d.photos.length
      : !d.photos.length,
  );
export type Entry = z.infer<typeof submitSchema>;
export type Job = {
  id: number;
  zip: string;
  city: string | null;
  material: Material;
  measure: Measure;
  price: Price;
  contact: Entry["contact"];
  source: string | null;
  created_at: string;
  status: (typeof stages)[number];
  notes: string;
  confirmed: number | null;
  scheduled: string | null;
  delivery: string;
  attempts: number;
};
export type Detail = { job: Job; photos: Photo[]; history: { status: string; created_at: string }[] };
export type Batch = { code: string; label: string; opens: number; leads: number; project_id: string | null };
export type Config = {
  settings: Settings;
  rates: Rate[];
  zones: Zone[];
  projects: Project[];
  batches: Batch[];
  printUrl: string | null;
  local: boolean;
};
export function areaOf(m: Measure) {
  if (m.mode === "area") return Math.round(m.area);
  if (m.mode !== "sections") return null;
  return Math.round(
    m.sections.reduce((s, p) => s + Math.round(p.length * 100) * Math.round(p.width * 100), 0) / 10000,
  );
}
export function calculate(measure: Measure, covered: boolean, rate?: Rate): Price {
  const area = areaOf(measure);
  if (!area || !covered || !rate?.active) return { area, covered, low: null, high: null, rateId: null };
  return {
    area,
    covered,
    low: Math.max(rate.minimum, area * rate.low),
    high: Math.max(rate.minimum, area * rate.high),
    rateId: rate.id,
  };
}
export const money = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
export const range = (p: Price) =>
  p.low === null || p.high === null
    ? "Have our team review it"
    : p.low === p.high
      ? money(p.low)
      : money(p.low) + " – " + money(p.high);
export const ref = (id: number) => "DS-" + String(id).padStart(5, "0");
export const media = (id: string) => "/api/media?id=" + id;
