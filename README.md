# @mlabshq/brand-schema

The shape of an MLabs product's brand data, shared by every MLabs site.

- Each product's website serves **`/brand.json`**: its name, copy, colours, voice, store links, logos (with holiday variants), feature graphic, screenshots and videos. Media URLs point at that site's own files.
- **mlabs.ng** collects every manifest, checks it, and serves them together at **`/api/catalog`**.
- **Studio, Games and Links** read the catalog.

Also here: the holiday list and `seasonOn(date)`, so every site shows the same holiday art on the same days.

## Serve a manifest (product site, Next.js)

```ts
// src/app/brand.json/route.ts
import { assetUrl, defineManifest } from "@mlabshq/brand-schema";

const asset = assetUrl("https://pocketa.mlabs.ng");

const manifest = defineManifest({
  id: "pocketa",
  name: "Pocketa",
  fullName: "Pocketa by MLabs",
  kind: "Money app",
  status: "live",
  tagline: "Know where your money goes.",
  hook: "Know where your money goes.",
  summary: "…",
  audience: "…",
  url: "https://pocketa.mlabs.ng",
  theme: { background: "#6C3BF5", foreground: "#FFFFFF", accent: "#FFC8B4" },
  voice: { tone: "…", pillars: ["…"] },
  stores: { android: { packageName: "ng.mlabs.pocketa", url: "https://play.google.com/store/apps/details?id=ng.mlabs.pocketa" } },
  art: {
    logo: { default: { svg: asset("/brand/logo.svg"), png512: asset("/brand/icon-512.png") } },
    feature: { default: { src: asset("/brand/feature.webp"), width: 1024, height: 500 } },
    screenshots: [{ src: asset("/brand/screens/1.webp"), width: 480, height: 1014, alt: "Home" }],
  },
});

export const GET = () => Response.json(manifest, { headers: { "Access-Control-Allow-Origin": "*" } });
```

`defineManifest` throws at build time if the data doesn't match, so a bad manifest never ships.

## Read the catalog

```ts
import { parseCatalog } from "@mlabshq/brand-schema";

const result = parseCatalog(await (await fetch("https://mlabs.ng/api/catalog")).json());
if (result.success) result.data.products; // CatalogEntry[]
```

## Holiday art

```ts
import { artFor, seasonOn } from "@mlabshq/brand-schema";
const logo = artFor(product.art.logo, seasonOn(new Date())); // the holiday logo, or the default
```

## Releasing

### First release (once)

1. Create the npm org `mlabshq` at npmjs.com → Add organization (free for public packages), signed in as the account that will own it.
2. Create the GitHub repo `MayR-Labs/brand-schema` and push `main`.
3. Publish 0.1.0 by hand, since trusted publishing can only be set up on a package that exists:

   ```bash
   npm login
   pnpm build
   npm publish --access public
   ```

4. On npmjs.com open the package → Settings → Trusted publishing → GitHub Actions: organization `MayR-Labs`, repository `brand-schema`, workflow `publish.yml`. Then, on the same page, set Publishing access to "Require two-factor authentication and disallow tokens".

### Every release after

Bump `version` in package.json, commit, then `git tag v0.1.1 && git push --tags`. The Publish workflow builds and publishes with provenance; no token is stored anywhere.

Change `SCHEMA_VERSION` only for a change that breaks existing readers. Adding an optional field is a minor version; removing or renaming one is a major version and a new `SCHEMA_VERSION`.
