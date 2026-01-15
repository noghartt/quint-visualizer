// Template registry and utilities

import { generateSimulatePage } from "./simulate";
import { generateParsePage } from "./parse";
import { generateCompilePage } from "./compile";
import { generateTestPage } from "./test";
import { generateVerifyPage } from "./verify";
import { generateMacroSelectPage, type MacroSelectOptions } from "./macro-select";
import type { PageType } from "../lib/format-detector";
import type { MacroItem } from "../lib/kv";

export interface MacroContext {
  macroId: string;
  items: MacroItem[];
  currentIndex: number;
}

export interface TemplateOptions {
  inlineAssets: boolean;
  preloadedData?: string;
  baseUrl?: string;
  macroContext?: MacroContext;
}

export const TEMPLATES: Record<PageType, (options: TemplateOptions) => string> = {
  simulate: generateSimulatePage,
  parse: generateParsePage,
  compile: generateCompilePage,
  test: generateTestPage,
  verify: generateVerifyPage,
};

export function generatePage(page: PageType, options: TemplateOptions): string {
  const templateFn = TEMPLATES[page];
  return templateFn(options);
}

export { generateMacroSelectPage, type MacroSelectOptions };
