/**
 * The shape of an MLabs product's brand data.
 *
 * Each product's own website serves a manifest at `/brand.json` (built in TypeScript with
 * `defineManifest`). The group site (mlabs.ng) collects every manifest, checks it with
 * `parseManifest`, and serves the lot as one catalog at `/api/catalog`, which Studio, Games
 * and Links read with `parseCatalog`.
 */
import { z } from "zod";
import { HOLIDAYS } from "./seasons.js";

export * from "./seasons.js";

/** Bumped when a change would break existing readers. */
export const SCHEMA_VERSION = 1;

const url = z.url();
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "A #RRGGBB colour");

/** An image, with its size so a reader can lay it out before it loads. */
export const Image = z.object({
  src: url,
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  alt: z.string().optional(),
});
export type Image = z.infer<typeof Image>;

/** `default`, plus a variant for any holiday that has one. Leave a holiday out when it has none. */
const seasonal = <T extends z.ZodType>(item: T) =>
  z.object({
    default: item,
    ...Object.fromEntries(HOLIDAYS.map((h) => [h, item.optional()])),
  }) as z.ZodObject<
    { default: T } & { [K in (typeof HOLIDAYS)[number]]: z.ZodOptional<T> }
  >;

/** One logo in the formats readers need: SVG where it exists, and square PNGs. */
export const Logo = z.object({
  svg: url.optional(),
  png512: url.optional(),
  png1024: url.optional(),
});
export type Logo = z.infer<typeof Logo>;

export const Video = z.object({
  title: z.string(),
  src: url,
  poster: url.optional(),
  /** WebVTT captions. */
  captions: url.optional(),
  durationSeconds: z.number().positive().optional(),
  /** A YouTube or other page where it can also be watched. */
  page: url.optional(),
});
export type Video = z.infer<typeof Video>;

export const Theme = z.object({
  /** Card and hero background. */
  background: hex,
  /** Text on the background. */
  foreground: hex,
  /** The signal colour. */
  accent: hex,
});
export type Theme = z.infer<typeof Theme>;

export const Stores = z.object({
  android: z
    .object({
      packageName: z.string(),
      url,
      /** SHA-256 signing certificate fingerprints, for Android App Links. */
      certFingerprints: z.array(z.string()).optional(),
    })
    .optional(),
  ios: z
    .object({ bundleId: z.string(), appId: z.string().optional(), url })
    .optional(),
});
export type Stores = z.infer<typeof Stores>;

export const Social = z.object({
  /** "Instagram", "TikTok", "X", "YouTube"… */
  label: z.string(),
  handle: z.string().optional(),
  url,
});
export type Social = z.infer<typeof Social>;

export const Status = z.enum(["live", "launching", "paused"]);
export type Status = z.infer<typeof Status>;

const productShape = {
  /** Stable id, lower case: "pocketa", "birthdays". Never changes once published. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  /** With the parent endorsement: "Pocketa by MLabs". */
  fullName: z.string(),
  /** What it is, in two or three words: "Money app". */
  kind: z.string(),
  status: Status,
  tagline: z.string(),
  /** The problem it solves, in one line a stranger understands. */
  hook: z.string(),
  summary: z.string(),
  audience: z.string(),
  url,
  contactEmail: z.email().optional(),
  theme: Theme,
  /** How it speaks and what it talks about (Studio writes with these). */
  voice: z
    .object({ tone: z.string(), pillars: z.array(z.string()) })
    .optional(),
  stores: Stores.optional(),
  socials: z.array(Social).optional(),
  legal: z
    .object({ privacy: url, terms: url, deleteData: url.optional() })
    .partial()
    .optional(),
  art: z.object({
    logo: seasonal(Logo),
    /** The 1024×500 store feature graphic. */
    feature: seasonal(Image).optional(),
    screenshots: z.array(Image).optional(),
    /** The first is the main video. */
    videos: z.array(Video).optional(),
  }),
  /** How search engines should describe it (schema.org). */
  schema: z
    .object({
      type: z.enum(["MobileApplication", "WebApplication", "ProfessionalService"]),
      category: z.string().optional(),
      operatingSystem: z.string().optional(),
      free: z.boolean().optional(),
    })
    .optional(),
};

export const Product = z.object({
  ...productShape,
  /** For a studio (MLabs Games): the products it publishes, in the same shape. */
  products: z.array(z.object(productShape)).optional(),
});
export type Product = z.infer<typeof Product>;

/** What a product's site serves at `/brand.json`. */
export const Manifest = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  product: Product,
});
export type Manifest = z.infer<typeof Manifest>;

export const Group = z.enum(["apps", "games", "services"]);
export type Group = z.infer<typeof Group>;

/** A product as the group lists it: its manifest, plus what the group decides about it. */
export const CatalogEntry = Product.extend({
  group: Group,
  /** Shown on public listings. */
  listed: z.boolean(),
  source: z.object({
    manifest: url,
    /** `live`: fetched just now. `fallback`: the site's manifest was unreachable or invalid. */
    state: z.enum(["live", "fallback"]),
    checkedAt: z.iso.datetime(),
    error: z.string().optional(),
  }),
});
export type CatalogEntry = z.infer<typeof CatalogEntry>;

/** What mlabs.ng serves at `/api/catalog`. */
export const Catalog = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  generatedAt: z.iso.datetime(),
  products: z.array(CatalogEntry),
});
export type Catalog = z.infer<typeof Catalog>;

/** Typed identity for writing a manifest in TypeScript. */
export const defineManifest = (product: z.input<typeof Product>): Manifest => ({
  schemaVersion: SCHEMA_VERSION,
  product: Product.parse(product),
});

export const parseManifest = (data: unknown) => Manifest.safeParse(data);
export const parseCatalog = (data: unknown) => Catalog.safeParse(data);

/**
 * Absolute URLs from one base, so a site's manifest can say `asset("/brand/logo.svg")` and
 * moving the site changes one line.
 */
export const assetUrl =
  (base: string) =>
  (path: string): string =>
    new URL(path, base.endsWith("/") ? base : `${base}/`).toString();
