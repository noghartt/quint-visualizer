// KV storage helpers for short URL management

import { compress } from "./lz-string";
import { detectFormat, getPageForFormat, type DataFormat, type PageType } from "./format-detector";

const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const MACRO_PREFIX = "m_";

// Macro entry types
export interface MacroItem {
  id: string;        // Individual KV ID (16-char hash)
  name: string;      // Display name (filename)
  format: DataFormat; // itf, parse, compile, etc.
  page: PageType;    // Target visualization page
}

export interface MacroEntry {
  type: "macro";
  version: 1;
  items: MacroItem[];
  createdAt: number;
}

// Type guards
export function isMacroId(id: string): boolean {
  return id.startsWith(MACRO_PREFIX);
}

// Generate content-based hash ID (idempotent - same data = same ID)
async function generateContentHash(data: unknown): Promise<string> {
  const json = JSON.stringify(data);
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(json);

  const hashBuffer = await crypto.subtle.digest("SHA-256", dataBuffer);
  const hashArray = new Uint8Array(hashBuffer);

  // Convert to base64url (URL-safe)
  const base64 = btoa(String.fromCharCode(...hashArray))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  // Use first 16 characters (96 bits of entropy)
  return base64.slice(0, 16);
}

export async function storeData(
  kv: KVNamespace,
  data: unknown
): Promise<string> {
  const id = await generateContentHash(data);

  // Check if already exists (idempotent)
  const existing = await kv.get(id);
  if (existing) {
    return id;
  }

  const compressed = compress(data);

  // Store compressed string directly (no JSON wrapper)
  await kv.put(id, compressed, {
    expirationTtl: TTL_SECONDS,
  });

  return id;
}

export async function getData(
  kv: KVNamespace,
  id: string
): Promise<string | null> {
  // Use arrayBuffer to avoid wrangler's text truncation bug
  const buffer = await kv.get(id, "arrayBuffer");
  if (!buffer) return null;

  const compressed = new TextDecoder().decode(buffer);

  // Note: TTL refresh disabled due to wrangler kv.put() truncation bug
  // Data expires 7 days from first write

  return compressed;
}

// Store multiple items and create macro entry
export async function storeMacroData(
  kv: KVNamespace,
  items: Array<{ data: unknown; name: string }>
): Promise<{ macroId: string; itemIds: string[] }> {
  // Store each item individually
  const itemIds = await Promise.all(
    items.map(item => storeData(kv, item.data))
  );

  // Build macro entry
  const macroItems: MacroItem[] = items.map((item, i) => {
    const format = detectFormat(item.data);
    return {
      id: itemIds[i],
      name: item.name,
      format,
      page: getPageForFormat(format)
    };
  });

  const macroEntry: MacroEntry = {
    type: "macro",
    version: 1,
    items: macroItems,
    createdAt: Date.now()
  };

  // Generate macro ID with prefix
  const hash = await generateContentHash(macroItems);
  const macroId = MACRO_PREFIX + hash;

  // Check if already exists (idempotent)
  const existing = await kv.get(macroId);
  if (!existing) {
    const compressed = compress(macroEntry);
    await kv.put(macroId, compressed, { expirationTtl: TTL_SECONDS });
  }

  return { macroId, itemIds };
}

// Retrieve macro entry
export async function getMacroData(
  kv: KVNamespace,
  macroId: string
): Promise<MacroEntry | null> {
  const compressed = await getData(kv, macroId);
  if (!compressed) return null;

  try {
    const { decompress } = await import("./lz-string");
    const data = decompress(compressed);
    if (!data || typeof data !== "object") return null;

    const entry = data as MacroEntry;
    if (entry.type !== "macro") return null;

    return entry;
  } catch {
    return null;
  }
}
