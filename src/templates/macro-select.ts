// Macro selection page template

import { STYLES_CSS, UTILS_JS, NAV_JS } from "../assets/bundled";
import type { MacroEntry, MacroItem } from "../lib/kv";

const PAGE_STYLES = `
.selection-container {
  max-width: 700px;
  margin: 60px auto;
  padding: 24px;
}
.selection-title {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 8px;
  color: var(--text-primary);
}
.selection-subtitle {
  color: var(--text-secondary);
  margin-bottom: 24px;
}
.file-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.file-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}
.file-card:hover {
  border-color: var(--accent-blue);
  background: rgba(56, 139, 253, 0.05);
}
.file-icon {
  width: 44px;
  height: 44px;
  background: var(--bg-primary);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  flex-shrink: 0;
}
.file-info {
  flex: 1;
  min-width: 0;
}
.file-name {
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 4px;
  word-break: break-word;
}
.file-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-secondary);
}
.file-badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
}
.file-badge.simulate { background: rgba(56, 139, 253, 0.2); color: var(--accent-blue); }
.file-badge.parse { background: rgba(63, 185, 80, 0.2); color: var(--accent-green); }
.file-badge.compile { background: rgba(163, 113, 247, 0.2); color: var(--accent-purple); }
.file-badge.test { background: rgba(240, 136, 62, 0.2); color: var(--accent-orange); }
.file-badge.verify { background: rgba(219, 97, 162, 0.2); color: #db61a2; }
.file-arrow {
  color: var(--text-secondary);
  font-size: 18px;
}
.group-header {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-top: 24px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--border-color);
}
.group-header:first-child {
  margin-top: 0;
}
`;

const PAGE_SCRIPT = `
QuintNav.init('select');

const FORMAT_ICONS = {
  simulate: '📊',
  parse: '📄',
  compile: '📦',
  test: '🧪',
  verify: '🔍'
};

const PAGE_LABELS = {
  simulate: 'Simulate',
  parse: 'Parse',
  compile: 'Compile',
  test: 'Test',
  verify: 'Verify'
};

function renderFileList(items, macroId) {
  var list = document.getElementById('file-list');
  list.innerHTML = '';

  // Group items by page type
  var groups = {};
  items.forEach(function(item, index) {
    item._index = index;
    if (!groups[item.page]) groups[item.page] = [];
    groups[item.page].push(item);
  });

  // Render groups
  Object.keys(groups).forEach(function(page) {
    var groupItems = groups[page];

    // Add group header if multiple groups
    if (Object.keys(groups).length > 1) {
      var header = document.createElement('div');
      header.className = 'group-header';
      header.textContent = PAGE_LABELS[page] + ' (' + groupItems.length + ')';
      list.appendChild(header);
    }

    groupItems.forEach(function(item) {
      var card = document.createElement('div');
      card.className = 'file-card';
      card.innerHTML = '<div class="file-icon">' + (FORMAT_ICONS[item.page] || '📄') + '</div>' +
        '<div class="file-info">' +
          '<div class="file-name">' + item.name + '</div>' +
          '<div class="file-meta">' +
            '<span class="file-badge ' + item.page + '">' + item.page + '</span>' +
            '<span>Format: ' + item.format + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="file-arrow">→</div>';

      card.onclick = function() {
        // Check if we have embedded data (standalone mode)
        if (window.__EMBEDDED_DATA__ && window.__EMBEDDED_DATA__[item._index]) {
          // Use local: prefix with pre-compressed data
          var compressed = window.__EMBEDDED_DATA__[item._index];
          var url = '/' + item.page + '.html?s=local:' + compressed;
          window.location.href = url;
        } else {
          // Server mode - use macro ID
          var url = '/' + item.page + '?s=' + macroId + '&i=' + item._index;
          window.location.href = url;
        }
      };

      list.appendChild(card);
    });
  });
}

// Initialize from preloaded data
if (window.__MACRO_DATA__) {
  var macroData = window.__MACRO_DATA__;
  document.getElementById('file-count').textContent = macroData.items.length + ' file' + (macroData.items.length !== 1 ? 's' : '');
  renderFileList(macroData.items, macroData.macroId);
}
`;

export interface MacroSelectOptions {
  inlineAssets: boolean;
  macroEntry?: MacroEntry;
  macroId?: string;
  baseUrl?: string;
  // For standalone mode with embedded data
  macroContext?: {
    macroId: string;
    items: MacroItem[];
    currentIndex: number;
  };
  embeddedMacroData?: {
    items: MacroItem[];
    data: string[];
  };
}

export function generateMacroSelectPage(options: MacroSelectOptions): string {
  const { inlineAssets, macroEntry, macroId, baseUrl = "", macroContext, embeddedMacroData } = options;

  // Use either macroEntry (server mode) or macroContext (standalone mode)
  const items = macroEntry?.items || macroContext?.items || [];
  const id = macroId || macroContext?.macroId || "";

  const styleTag = inlineAssets
    ? `<style>${STYLES_CSS}</style>`
    : `<link rel="stylesheet" href="${baseUrl}/shared/styles.css">`;

  const utilsScript = inlineAssets
    ? `<script>${UTILS_JS}</script>`
    : `<script src="${baseUrl}/shared/utils.js"></script>`;

  const navScript = inlineAssets
    ? `<script>${NAV_JS}</script>`
    : `<script src="${baseUrl}/shared/nav.js"></script>`;

  const macroDataScript = `<script>window.__MACRO_DATA__ = ${JSON.stringify({ items, macroId: id })};</script>`;

  const embeddedDataScript = embeddedMacroData
    ? `<script>window.__EMBEDDED_DATA__ = ${JSON.stringify(embeddedMacroData.data)};</script>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Select File - Quint Visualizer</title>
  ${styleTag}
  ${utilsScript}
  ${navScript}
  <style>${PAGE_STYLES}</style>
</head>
<body>
  <div class="page-container" style="display: block;">
    <div class="selection-container">
      <h1 class="selection-title">Multiple Files Uploaded</h1>
      <p class="selection-subtitle"><span id="file-count">-</span> available. Select one to visualize:</p>
      <div class="file-list" id="file-list"></div>
    </div>
  </div>
  ${macroDataScript}
  ${embeddedDataScript}
  <script>${PAGE_SCRIPT}</script>
</body>
</html>`;
}
