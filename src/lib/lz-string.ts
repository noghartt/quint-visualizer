// LZ-String compression - wrapper around npm package

import LZString from "lz-string";

export { LZString };

// Helper functions for JSON compression
export function compress(data: unknown): string {
  const json = typeof data === "string" ? data : JSON.stringify(data);
  return LZString.compressToEncodedURIComponent(json);
}

export function decompress(compressed: string): unknown | null {
  const json = LZString.decompressFromEncodedURIComponent(compressed);
  return json ? JSON.parse(json) : null;
}
