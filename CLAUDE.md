# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands

```bash
bun install              # Install dependencies
bun run build            # Bundle CSS/JS assets (required before dev/deploy)
bun run dev              # Run locally with wrangler dev
bun run deploy           # Build and deploy to CloudFlare Workers
bunx tsc --noEmit        # Type check (excludes scripts/ directory)
```

## Architecture

This is a CloudFlare Workers application that provides SSR visualization for Quint formal specification outputs. It serves 5 page types: simulate, parse, compile, test, verify.

### Request Flow

```
Request → src/index.ts → src/router.ts → handlers/{get,post,shorten,static}.ts
                                              ↓
                                    src/templates/{page}.ts
                                              ↓
                                    src/assets/bundled.ts (CSS/JS strings)
```

### Key Concepts

1. **Templates as Functions**: Each HTML page (`simulate.html`, etc.) is converted to a TypeScript function in `src/templates/` that returns HTML strings. Templates accept `inlineAssets` (for standalone HTML) and `preloadedData` (compressed data to embed).

2. **Asset Bundling**: The build script (`scripts/bundle-assets.ts`) reads `shared/{styles.css,utils.js,nav.js}` and generates `src/assets/bundled.ts` with the content as string constants. This is required because CloudFlare Workers have no filesystem access.

3. **Data Format Detection**: `src/lib/format-detector.ts` auto-detects Quint output format (ITF, parse, compile, test, verify) and routes to the appropriate template.

4. **URL Shortening**: Uses `?s=` query param with two modes:
   - `?s=<hash>`: KV lookup using content-addressable SHA-256 hash (16 chars), 7-day TTL
   - `?s=local:<compressed>`: Local LZ-compressed data embedded in URL (for standalone HTML only)
   - `?s=m_<hash>`: Macro storage for multiple files (see Multi-File Upload below)

   Note: Uses `arrayBuffer` for request/KV reads to work around wrangler's text truncation bug (~12KB limit).

5. **Standalone HTML**: POST with `Accept: text/html` returns a self-contained HTML file with all CSS/JS inlined and data embedded as `window.__PRELOADED_DATA__`.

6. **Multi-File Upload**: Supports uploading multiple JSON files at once:
   - Individual files stored in KV with standard hash IDs
   - Macro entry stored with `m_` prefix containing references to all files
   - File selector UI allows navigation between files
   - Each file can be a different format (redirects to appropriate page)

7. **Auto-Redirect**: When uploading a JSON file that doesn't match the current page format, automatically redirects to the correct page via the `/shorten` API.

### Data Flow for Visualization

```
Input JSON → format-detector.ts → getPageForFormat() → template function
                                                            ↓
                                              lz-string.ts compress()
                                                            ↓
                                              Embed as preloadedData or store in KV
```

### Important Files

- `src/lib/lz-string.ts`: Wrapper around `lz-string` npm package (must stay compatible with client-side `shared/utils.js`)
- `src/lib/kv.ts`: KV storage utilities including macro storage functions
- `src/templates/simulate.ts`: Most complex template with D3.js visualization logic
- `shared/styles.css`: Global styles with CSS custom properties (design tokens)
- `shared/utils.js`: Client-side utilities for file handling, format detection, URL creation
- `wrangler.toml`: KV namespace binding for `URLS` must be configured before deployment

### UI Components

1. **Collapsible Sidebar**: All pages have a toggle button to collapse/expand the sidebar
   - State persisted in localStorage (`quint-sidebar-collapsed`)
   - Button positioned outside sidebar to remain accessible when collapsed
   - Shows collapse icon (←) when expanded, expand icon (→) when collapsed

2. **File Selector**: When multiple files are loaded via macro URL
   - Dropdown showing current file and all available files
   - Prev/Next navigation buttons
   - Each file shows format badge and links to appropriate page

### CSS Architecture

The stylesheet (`shared/styles.css`) uses CSS custom properties for consistent theming:

```css
/* Spacing Scale (4px base) */
--space-1 through --space-10

/* Font Size Scale */
--text-xs through --text-xl

/* Border Radius Scale */
--radius-sm, --radius-md, --radius-lg, --radius-xl, --radius-full

/* Transitions */
--transition-fast, --transition-base, --transition-slow

/* Z-index Scale */
--z-base, --z-dropdown, --z-sticky, --z-modal, --z-tooltip

/* Layout Dimensions */
--nav-height: 49px
--sidebar-width: 340px
```

Responsive breakpoints: 1024px, 768px, 480px
