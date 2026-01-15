# Quint Visualizer

A visualization tool for [Quint](https://github.com/informalsystems/quint) formal specification language outputs. View state transitions, parse trees, compilation results, test outcomes, and verification traces in an interactive web interface.

## Features

- **State Transition Visualization** - Interactive D3.js graph showing state transitions from `quint run` or `quint verify` traces
- **Parse Output Viewer** - Browse module declarations and AST from `quint parse`
- **Compile Output Viewer** - Inspect inferred types and effects from `quint compile`
- **Test Results Dashboard** - View test pass/fail status from `quint test`
- **Verification Results** - Check invariant verification status from `quint verify`
- **Multi-File Upload** - Upload multiple JSON files at once and navigate between them
- **Auto-Format Detection** - Automatically redirects to the correct page based on JSON format
- **Collapsible Sidebar** - Toggle sidebar visibility with persistent state
- **Shareable URLs** - Share visualizations via short URLs or compressed data parameters
- **Standalone HTML Export** - Generate self-contained HTML files for offline viewing
- **API Access** - Programmatic access via REST API
- **Responsive Design** - Works on desktop and mobile devices

## Quick Start

### Browser Usage

Visit the deployed instance and either:
- Upload one or more JSON files from Quint output
- Use the `?s=` query parameter with a KV storage ID
- Use the `?s=local:` prefix with LZ-compressed JSON for offline sharing

### Multi-File Upload

You can upload multiple JSON files at once:
1. Click "Load JSON file(s)" and select multiple files
2. A file selector appears in the sidebar with prev/next navigation
3. Files can be different formats - clicking switches to the appropriate page
4. Share the URL to let others browse all uploaded files

### API Usage

```bash
# Create a short URL for your data
curl -X POST https://your-instance.workers.dev/shorten \
  -H "Content-Type: application/json" \
  -d @your-quint-output.json

# Get URL as plain text
curl -X POST https://your-instance.workers.dev \
  -H "Content-Type: application/json" \
  -d @your-quint-output.json

# Get URL as JSON
curl -X POST https://your-instance.workers.dev \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d @your-quint-output.json

# Get standalone HTML (offline-capable)
curl -X POST https://your-instance.workers.dev \
  -H "Content-Type: application/json" \
  -H "Accept: text/html" \
  -d @your-quint-output.json -o visualization.html
```

## API Reference

### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/{page}` | Serve HTML page (simulate, parse, compile, test, verify) |
| `GET` | `/{page}?s={id}` | Serve page with data from KV storage |
| `GET` | `/{page}?s=local:{compressed}` | Serve page with local LZ-compressed data |
| `GET` | `/{page}?s=m_{id}` | Serve page with multi-file macro data |
| `GET` | `/{page}?s=m_{id}&i={index}` | Serve specific file from macro |
| `POST` | `/` | Create visualization URL from JSON body |
| `POST` | `/shorten` | Create short URL, returns `{s, url}` |

### POST Request Headers

| Header | Value | Response |
|--------|-------|----------|
| `Accept: text/plain` | (default) | URL string |
| `Accept: application/json` | | `{"url": "...", "s": "..."}` |
| `Accept: text/html` | | Standalone HTML file |

### GET Request Headers

| Header | Description |
|--------|-------------|
| `X-Redirect` | When present with `?s=local:...`, creates short URL and returns 302 redirect |

## Supported Quint Output Formats

### ITF Format (Apalache traces)
```bash
quint run --out-itf=trace.json spec.qnt
quint verify --out-itf=trace.json spec.qnt
```

### JSON Format
```bash
quint parse --out=parse.json spec.qnt
quint compile --out=compile.json spec.qnt
quint test --out=test.json spec.qnt
quint verify --out=verify.json spec.qnt
```

## Development

### Prerequisites

- [Bun](https://bun.sh/) runtime
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/) CLI (installed via npm)

### Setup

```bash
# Install dependencies
bun install

# Bundle assets (required before running)
bun run build

# Run locally
bun run dev

# Type check
bunx tsc --noEmit
```

### Project Structure

```
src/
├── index.ts              # Worker entry point
├── router.ts             # Request routing
├── handlers/
│   ├── get.ts            # GET request handler
│   ├── post.ts           # POST request handler
│   ├── shorten.ts        # URL shortening handler
│   └── static.ts         # Static asset handler
├── templates/
│   ├── index.ts          # Template registry
│   ├── simulate.ts       # State visualization template
│   ├── parse.ts          # Parse output template
│   ├── compile.ts        # Compile output template
│   ├── test.ts           # Test results template
│   └── verify.ts         # Verification results template
├── standalone/
│   └── generator.ts      # Standalone HTML generator
├── lib/
│   ├── lz-string.ts      # LZ compression
│   ├── format-detector.ts # Data format detection
│   └── kv.ts             # KV storage (content-hash IDs, macro storage)
└── assets/
    └── bundled.ts        # Generated: bundled CSS/JS

shared/
├── styles.css            # Global styles with CSS custom properties
├── utils.js              # Client-side utilities
└── nav.js                # Navigation component
```

## Deployment

### CloudFlare Workers

1. Create a KV namespace:
```bash
wrangler kv:namespace create URLS
wrangler kv:namespace create URLS --preview
```

2. Update `wrangler.toml` with the namespace IDs:
```toml
[[kv_namespaces]]
binding = "URLS"
id = "your-kv-id"
preview_id = "your-preview-kv-id"
```

3. Deploy:
```bash
bun run build
wrangler deploy
```

## Integration Examples

### Quint CLI Pipe

```bash
# Visualize run trace directly
quint run --out-itf=/dev/stdout spec.qnt | \
  curl -X POST https://your-instance.workers.dev \
    -H "Content-Type: application/json" \
    -H "Accept: application/json" \
    -d @-

# Generate standalone HTML from test results
quint test --out=/dev/stdout spec.qnt | \
  curl -X POST https://your-instance.workers.dev \
    -H "Content-Type: application/json" \
    -H "Accept: text/html" \
    -d @- -o test-results.html
```

### Shell Function

```bash
# Add to your .bashrc or .zshrc
qviz() {
  local file="$1"
  local response=$(curl -s -X POST https://your-instance.workers.dev/shorten \
    -H "Content-Type: application/json" \
    -d @"$file")
  echo "$response" | jq -r '.url'
}

# Usage
qviz trace.json
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `←` / `→` | Navigate between files (when multiple loaded) |

## License

MIT
