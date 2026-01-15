// GET request handler

import { generatePage, generateMacroSelectPage } from "../templates";
import { getPageFromPath, detectFormat, getPageForFormat, type PageType } from "../lib/format-detector";
import { compress, decompress } from "../lib/lz-string";
import { storeData, getData, getMacroData, isMacroId, type MacroEntry } from "../lib/kv";

export async function handlePageRequest(url: URL): Promise<Response> {
  const pathname = url.pathname;
  const page = getPageFromPath(pathname);

  // Generate HTML (without inlining for normal requests)
  const html = generatePage(page, {
    inlineAssets: false,
    baseUrl: "",
  });

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}

const LOCAL_PREFIX = "local:";

export async function handleRedirect(
  request: Request,
  url: URL,
  kv: KVNamespace
): Promise<Response> {
  // Get data from query param
  const s = url.searchParams.get("s");
  if (!s || !s.startsWith(LOCAL_PREFIX)) {
    return new Response("No local data parameter found", { status: 400 });
  }

  // Extract compressed data after prefix
  const compressed = s.slice(LOCAL_PREFIX.length);

  // Decompress to get the raw data
  const data = decompress(compressed);
  if (!data) {
    return new Response("Invalid data parameter", { status: 400 });
  }

  // Store in KV and get short ID
  const id = await storeData(kv, data);

  // Determine page from data format
  const format = detectFormat(data);
  const page = getPageForFormat(format);

  // Build redirect URL with short ID
  const redirectUrl = new URL(`/${page}`, url.origin);
  redirectUrl.searchParams.set("s", id);

  return Response.redirect(redirectUrl.toString(), 302);
}

const LOCAL_MACRO_PREFIX = "local:m:";

export async function handlePageWithState(
  url: URL,
  kv: KVNamespace
): Promise<Response> {
  const s = url.searchParams.get("s");
  if (!s) {
    return handlePageRequest(url);
  }

  const itemIndex = url.searchParams.get("i");

  // Handle macro IDs
  if (isMacroId(s)) {
    const macroEntry = await getMacroData(kv, s);
    if (!macroEntry) {
      return new Response("Macro not found", { status: 404 });
    }

    // If item index specified, load that specific item
    if (itemIndex !== null) {
      const idx = parseInt(itemIndex, 10);
      if (isNaN(idx) || idx < 0 || idx >= macroEntry.items.length) {
        return new Response("Invalid item index", { status: 400 });
      }

      const item = macroEntry.items[idx];
      const compressed = await getData(kv, item.id);
      if (!compressed) {
        return new Response("Item not found", { status: 404 });
      }

      // Generate page with macro context for file selector
      const html = generatePage(item.page, {
        inlineAssets: false,
        preloadedData: compressed,
        baseUrl: "",
        macroContext: {
          macroId: s,
          items: macroEntry.items,
          currentIndex: idx,
        },
      });

      return new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    // No item index - show selection page
    const html = generateMacroSelectPage({
      inlineAssets: false,
      macroEntry,
      macroId: s,
      baseUrl: "",
    });

    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  // Handle local macro data
  if (s.startsWith(LOCAL_MACRO_PREFIX)) {
    const compressed = s.slice(LOCAL_MACRO_PREFIX.length);
    const macroEntry = decompress(compressed) as MacroEntry | null;

    if (!macroEntry || macroEntry.type !== "macro") {
      return new Response("Invalid local macro data", { status: 400 });
    }

    // For local macro, we can't load individual items (no IDs)
    // Show selection page - items will need embedded data
    const html = generateMacroSelectPage({
      inlineAssets: false,
      macroEntry,
      macroId: s, // Pass full local: URL for navigation
      baseUrl: "",
    });

    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  // Check if it's local data (has prefix) or KV ID
  let compressed: string | null;
  if (s.startsWith(LOCAL_PREFIX)) {
    // Local data embedded in URL
    compressed = s.slice(LOCAL_PREFIX.length);
  } else {
    // KV lookup
    compressed = await getData(kv, s);
    if (!compressed) {
      return new Response("State not found", { status: 404 });
    }
  }

  // Decompress to determine page type
  const data = decompress(compressed);
  if (!data) {
    return new Response("Invalid state data", { status: 500 });
  }

  const format = detectFormat(data);
  const page = getPageForFormat(format);

  // Generate HTML with preloaded data
  const html = generatePage(page, {
    inlineAssets: false,
    preloadedData: compressed,
    baseUrl: "",
  });

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
