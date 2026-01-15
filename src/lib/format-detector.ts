// Data format detection for Quint outputs

export type DataFormat =
  | "itf"
  | "trace"
  | "parse"
  | "compile"
  | "test"
  | "verify"
  | "quint-ast"
  | "unknown";

export type PageType = "simulate" | "parse" | "compile" | "test" | "verify";

export function detectFormat(data: unknown): DataFormat {
  if (!data || typeof data !== "object") return "unknown";

  const obj = data as Record<string, unknown>;

  // ITF format - has #meta with format
  const meta = obj["#meta"] as Record<string, unknown> | undefined;
  if (meta?.format === "ITF") return "itf";

  // Stage-based format detection
  if (obj.stage) {
    switch (obj.stage) {
      case "parsing":
        return "parse";
      case "compiling":
        return "compile";
      case "testing":
        return "test";
      case "verifying":
        return "verify";
    }
  }

  // Raw Quint AST (trace format)
  if (obj.trace && Array.isArray(obj.trace)) return "trace";

  // Has modules array (could be any stage)
  if (obj.modules && Array.isArray(obj.modules)) return "quint-ast";

  return "unknown";
}

export function getPageForFormat(format: DataFormat): PageType {
  const mapping: Record<DataFormat, PageType> = {
    itf: "simulate",
    trace: "simulate",
    parse: "parse",
    compile: "compile",
    test: "test",
    verify: "verify",
    "quint-ast": "parse",
    unknown: "simulate",
  };
  return mapping[format];
}

export function getPageFromPath(pathname: string): PageType {
  const path = pathname.replace(/\.html$/, "").replace(/^\//, "") || "simulate";
  const validPages: PageType[] = ["simulate", "parse", "compile", "test", "verify"];
  return validPages.includes(path as PageType) ? (path as PageType) : "simulate";
}
