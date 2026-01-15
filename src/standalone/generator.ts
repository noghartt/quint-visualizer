// Standalone HTML generator - creates self-contained HTML files

import { compress } from "../lib/lz-string";
import { detectFormat, getPageForFormat, type PageType } from "../lib/format-detector";
import { generatePage, generateMacroSelectPage } from "../templates";
import type { MacroItem } from "../lib/kv";

export interface StandaloneOptions {
  data: unknown;
  page?: PageType;
}

export interface StandaloneMultiItem {
  data: unknown;
  name: string;
}

export interface StandaloneMultiOptions {
  items: StandaloneMultiItem[];
}

export function generateStandaloneHTML(options: StandaloneOptions): string {
  const { data, page } = options;

  // Detect format if page not specified
  const format = detectFormat(data);
  const targetPage = page || getPageForFormat(format);

  // Compress data for embedding
  const compressedData = compress(data);

  // Generate standalone HTML with inlined assets
  return generatePage(targetPage, {
    inlineAssets: true,
    preloadedData: compressedData,
    baseUrl: "",
  });
}

export function generateStandaloneMultiHTML(options: StandaloneMultiOptions): string {
  const { items } = options;

  if (items.length === 0) {
    throw new Error("At least one item is required");
  }

  // Single item - use regular standalone generation
  if (items.length === 1) {
    return generateStandaloneHTML({ data: items[0].data });
  }

  // Multiple items - create embedded macro structure
  const macroItems: MacroItem[] = [];
  const compressedItems: string[] = [];

  for (const item of items) {
    const format = detectFormat(item.data);
    const page = getPageForFormat(format);
    const compressed = compress(item.data);

    // Use index as ID for local embedded items
    macroItems.push({
      id: `local_${macroItems.length}`,
      name: item.name,
      format,
      page,
    });
    compressedItems.push(compressed);
  }

  // Create a local macro ID - embed all compressed data
  const macroData = {
    items: macroItems,
    data: compressedItems,
  };
  const localMacroId = `local:m:${compress(macroData)}`;

  // Generate selection page with embedded data
  return generateMacroSelectPage({
    inlineAssets: true,
    baseUrl: "",
    macroContext: {
      macroId: localMacroId,
      items: macroItems,
      currentIndex: -1, // Selection page, no current item
    },
    embeddedMacroData: macroData,
  });
}
