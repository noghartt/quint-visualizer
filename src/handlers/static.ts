// Static asset handler

import { STYLES_CSS, UTILS_JS, NAV_JS, EXAMPLE_JSON } from "../assets/bundled";

const STATIC_ASSETS: Record<string, { content: string; contentType: string }> = {
  "/shared/styles.css": { content: STYLES_CSS, contentType: "text/css" },
  "/shared/utils.js": { content: UTILS_JS, contentType: "application/javascript" },
  "/shared/nav.js": { content: NAV_JS, contentType: "application/javascript" },
  "/example.json": { content: EXAMPLE_JSON, contentType: "application/json" },
};

export function handleStaticAsset(pathname: string): Response | null {
  const asset = STATIC_ASSETS[pathname];
  if (!asset) return null;

  return new Response(asset.content, {
    headers: {
      "Content-Type": asset.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export function isStaticAsset(pathname: string): boolean {
  return pathname in STATIC_ASSETS;
}
