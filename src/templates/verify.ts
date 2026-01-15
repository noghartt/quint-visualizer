// Verify page template

import { STYLES_CSS, UTILS_JS, NAV_JS } from "../assets/bundled";
import type { TemplateOptions } from "./index";

const PAGE_STYLES = `
.main-content { display: flex; flex-direction: column; padding: 20px; overflow-y: auto; }
.verify-dashboard { max-width: 900px; margin: 0 auto; width: 100%; }
.status-banner { padding: 40px; border-radius: 16px; text-align: center; margin-bottom: 24px; }
.status-banner.ok { background: linear-gradient(135deg, rgba(63, 185, 80, 0.15), rgba(63, 185, 80, 0.05)); border: 2px solid var(--accent-green); }
.status-banner.violation { background: linear-gradient(135deg, rgba(248, 81, 73, 0.15), rgba(248, 81, 73, 0.05)); border: 2px solid var(--accent-red); }
.status-icon { font-size: 64px; margin-bottom: 16px; }
.status-title { font-size: 28px; font-weight: 700; margin-bottom: 8px; }
.status-banner.ok .status-title { color: var(--accent-green); }
.status-banner.violation .status-title { color: var(--accent-red); }
.status-subtitle { font-size: 14px; color: var(--text-secondary); }
.info-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
.info-card { background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; text-align: center; }
.info-card-value { font-size: 24px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
.info-card-label { font-size: 12px; color: var(--text-secondary); text-transform: uppercase; }
.invariants-section { background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; margin-bottom: 24px; }
.invariants-section h3 { margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
.invariant-item { display: flex; align-items: flex-start; gap: 12px; padding: 12px; background: var(--bg-primary); border-radius: 8px; margin-bottom: 8px; }
.invariant-item:last-child { margin-bottom: 0; }
.invariant-icon { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 12px; }
.invariant-icon.verified { background: rgba(63, 185, 80, 0.2); color: var(--accent-green); }
.invariant-icon.violated { background: rgba(248, 81, 73, 0.2); color: var(--accent-red); }
.invariant-name { font-family: var(--font-mono); font-weight: 600; color: var(--text-primary); }
.invariant-doc { font-size: 12px; color: var(--text-secondary); margin-top: 4px; }
.modules-section { background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; }
.modules-section h3 { margin-bottom: 16px; }
.module-chip { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; background: var(--bg-primary); border: 1px solid var(--border-color); border-radius: 20px; margin: 4px; font-family: var(--font-mono); font-size: 13px; }
.module-chip-count { background: var(--bg-tertiary); padding: 2px 8px; border-radius: 10px; font-size: 11px; color: var(--text-secondary); }
.counterexample-section { background: rgba(248, 81, 73, 0.1); border: 1px solid var(--accent-red); border-radius: 12px; padding: 20px; margin-bottom: 24px; }
.counterexample-section h3 { color: var(--accent-red); margin-bottom: 12px; }
.counterexample-info { font-size: 13px; color: var(--text-secondary); margin-bottom: 16px; }
.view-trace-btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; background: var(--accent-red); color: white; border: none; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer; transition: background 0.2s ease; }
.view-trace-btn:hover { background: #e04a42; }
`;

const PAGE_SCRIPT = `
QuintNav.init('verify');
let currentData = null;
QuintNav.addShareButton(() => currentData);

// Sidebar collapse functionality
const SIDEBAR_COLLAPSED_KEY = 'quint-sidebar-collapsed';
function initSidebarToggle() {
  const pageContainer = document.querySelector('.page-container');
  const sidebar = document.querySelector('.sidebar');
  const toggleBtn = document.getElementById('sidebar-toggle');
  if (!pageContainer || !sidebar || !toggleBtn) return;

  // Restore saved state
  try {
    const isCollapsed = localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    if (isCollapsed) {
      pageContainer.classList.add('sidebar-collapsed');
      sidebar.classList.add('collapsed');
    }
  } catch (e) { /* localStorage may be disabled */ }

  toggleBtn.onclick = () => {
    const collapsed = pageContainer.classList.toggle('sidebar-collapsed');
    sidebar.classList.toggle('collapsed', collapsed);
    try { localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed); } catch (e) {}
  };
}
initSidebarToggle();

function findInvariants(modules) {
  var invariants = [];
  modules.forEach(function(mod) {
    (mod.declarations || []).forEach(function(decl) {
      if (decl.kind === 'def' && decl.qualifier === 'val') {
        var name = decl.name.toLowerCase();
        if (name.includes('invariant') || name.includes('inv') || name.endsWith('inv') || name.startsWith('inv_') || (decl.doc && decl.doc.toLowerCase().includes('invariant'))) {
          invariants.push({ module: mod.name, name: decl.name, doc: decl.doc, id: decl.id });
        }
      }
      if (decl.qualifier === 'temporal') {
        invariants.push({ module: mod.name, name: decl.name, doc: decl.doc, id: decl.id });
      }
    });
  });
  return invariants;
}

function createVisualization(data) {
  currentData = data;
  QuintUtils.updateURL(data);
  var modules = data.modules || [];
  var status = data.status || 'ok';
  var errors = data.errors || [];
  var isViolation = status === 'violation' || errors.length > 0;
  var invariants = findInvariants(modules);
  document.getElementById('module-count').textContent = modules.length;
  document.getElementById('invariant-count').textContent = invariants.length;
  document.getElementById('verify-status').textContent = isViolation ? 'FAIL' : 'PASS';
  var statusEl = document.getElementById('status-indicator');
  if (isViolation) { statusEl.className = 'status-indicator violation'; statusEl.textContent = 'Verification Failed'; }
  else { statusEl.className = 'status-indicator ok'; statusEl.textContent = 'Verification Passed'; }
  var content = document.getElementById('content');
  var totalDecls = modules.reduce(function(sum, m) { return sum + (m.declarations?.length || 0); }, 0);
  content.innerHTML = '<div class="verify-dashboard"><div class="status-banner ' + (isViolation ? 'violation' : 'ok') + '"><div class="status-icon">' + (isViolation ? '✗' : '✓') + '</div><div class="status-title">' + (isViolation ? 'Verification Failed' : 'Verification Passed') + '</div><div class="status-subtitle">' + (isViolation ? 'An invariant violation was found during model checking' : 'All invariants hold for the explored state space') + '</div></div>' + (isViolation ? '<div class="counterexample-section"><h3>Counterexample Found</h3><div class="counterexample-info">A trace was found that violates one or more invariants. You can view the counterexample trace in the Simulate tab to understand the violation.</div><button class="view-trace-btn" onclick="viewCounterexample()">View Trace →</button></div>' : '') + '<div class="info-cards"><div class="info-card"><div class="info-card-value">' + modules.length + '</div><div class="info-card-label">Modules</div></div><div class="info-card"><div class="info-card-value">' + totalDecls + '</div><div class="info-card-label">Declarations</div></div><div class="info-card"><div class="info-card-value">' + invariants.length + '</div><div class="info-card-label">Invariants</div></div></div>' + (invariants.length > 0 ? '<div class="invariants-section"><h3>Invariants Checked</h3>' + invariants.map(function(inv) { return '<div class="invariant-item"><div class="invariant-icon ' + (isViolation ? 'violated' : 'verified') + '">' + (isViolation ? '?' : '✓') + '</div><div><div class="invariant-name">' + inv.name + '</div>' + (inv.doc ? '<div class="invariant-doc">' + inv.doc + '</div>' : '') + '<div class="invariant-doc">Module: ' + inv.module + '</div></div></div>'; }).join('') + '</div>' : '') + '<div class="modules-section"><h3>Verified Modules</h3><div>' + modules.map(function(mod) { return '<div class="module-chip">' + mod.name + '<span class="module-chip-count">' + (mod.declarations?.length || 0) + ' decls</span></div>'; }).join('') + '</div></div></div>';
}

window.viewCounterexample = function() {
  if (currentData && (currentData.trace || currentData.states)) {
    var compressed = QuintUtils.compress(currentData);
    window.location.href = 'simulate.html?s=' + QuintUtils.LOCAL_PREFIX + compressed;
  } else {
    alert('No counterexample trace available in this file');
  }
};

// Helper to read file as text using FileReader
function readFileAsText(file) {
  return new Promise(function(resolve, reject) {
    var reader = new FileReader();
    reader.onload = function(e) { resolve(e.target.result); };
    reader.onerror = function(e) { reject(e); };
    reader.readAsText(file);
  });
}

// Handle file upload - supports both single and multiple files
document.getElementById('json-file').addEventListener('change', async function(event) {
  var files = event.target.files;
  if (files.length === 0) return;

  if (files.length === 1) {
    var file = files[0];
    try {
      var text = await readFileAsText(file);
      var data = JSON.parse(text);
      var format = QuintUtils.detectFormat(data);
      var targetPage = QuintUtils.getPageForFormat(format);
      if (targetPage !== 'verify') {
        var result = await QuintUtils.createShortURL(data);
        if (result && result.url) { window.location.href = result.url; return; }
      }
      createVisualization(data);
    } catch (err) {
      console.error('Failed to parse JSON:', err);
      alert('Failed to parse JSON file: ' + (err.message || err));
    }
  } else {
    var items = [];
    var errors = [];
    for (var i = 0; i < files.length; i++) {
      try {
        var text = await readFileAsText(files[i]);
        var data = JSON.parse(text);
        items.push({ data: data, name: files[i].name });
      } catch (err) {
        console.error('Failed to parse ' + files[i].name + ':', err);
        errors.push(files[i].name);
      }
    }
    if (items.length > 0) {
      var result = await QuintUtils.createMultiShortURL(items);
      if (result && result.url) {
        window.location.href = result.url;
      } else {
        console.error('Failed to create short URL:', result);
        alert('Failed to upload files. Check console for details.');
      }
    } else if (errors.length > 0) {
      alert('Failed to parse JSON files: ' + errors.join(', '));
    }
  }
});

// Render file selector if macro context exists
(function() {
  if (!window.__MACRO_CONTEXT__) return;
  var ctx = window.__MACRO_CONTEXT__;
  var container = document.createElement('div');
  container.className = 'file-selector';
  container.innerHTML = '<div class="file-selector-nav"><button id="fs-prev">←</button></div>' +
    '<select class="file-selector-dropdown" id="fs-dropdown"></select>' +
    '<div class="file-selector-nav"><button id="fs-next">→</button></div>';
  var dropdown = container.querySelector('#fs-dropdown');
  ctx.items.forEach(function(item, i) {
    var opt = document.createElement('option');
    opt.value = i;
    opt.textContent = item.name + ' (' + item.page + ')';
    opt.selected = i === ctx.currentIndex;
    dropdown.appendChild(opt);
  });
  dropdown.onchange = function() {
    var item = ctx.items[dropdown.value];
    window.location.href = '/' + item.page + '?s=' + ctx.macroId + '&i=' + dropdown.value;
  };
  container.querySelector('#fs-prev').onclick = function() {
    if (ctx.currentIndex > 0) {
      var item = ctx.items[ctx.currentIndex - 1];
      window.location.href = '/' + item.page + '?s=' + ctx.macroId + '&i=' + (ctx.currentIndex - 1);
    }
  };
  container.querySelector('#fs-next').onclick = function() {
    if (ctx.currentIndex < ctx.items.length - 1) {
      var item = ctx.items[ctx.currentIndex + 1];
      window.location.href = '/' + item.page + '?s=' + ctx.macroId + '&i=' + (ctx.currentIndex + 1);
    }
  };
  container.querySelector('#fs-prev').disabled = ctx.currentIndex === 0;
  container.querySelector('#fs-next').disabled = ctx.currentIndex === ctx.items.length - 1;
  var sidebarContent = document.querySelector('.sidebar-content');
  if (sidebarContent) sidebarContent.insertBefore(container, sidebarContent.firstChild);
})();

if (window.__PRELOADED_DATA__) {
  try { var data = QuintUtils.decompress(window.__PRELOADED_DATA__); if (data) createVisualization(data); }
  catch (e) { console.error('Failed to load preloaded data:', e); }
} else {
  var urlData = QuintUtils.getDataFromURL();
  if (urlData) createVisualization(urlData);
  else fetch('verify.json').then(function(r) { if (!r.ok) throw new Error('Not found'); return r.json(); }).then(createVisualization).catch(function() { console.log('No default verify.json found'); });
}
`;

export function generateVerifyPage(options: TemplateOptions): string {
  const { inlineAssets, preloadedData, baseUrl = "", macroContext } = options;

  const styleTag = inlineAssets
    ? `<style>${STYLES_CSS}</style>`
    : `<link rel="stylesheet" href="${baseUrl}/shared/styles.css">`;

  const utilsScript = inlineAssets
    ? `<script>${UTILS_JS}</script>`
    : `<script src="${baseUrl}/shared/utils.js"></script>`;

  const navScript = inlineAssets
    ? `<script>${NAV_JS}</script>`
    : `<script src="${baseUrl}/shared/nav.js"></script>`;

  const preloadedDataScript = preloadedData
    ? `<script>window.__PRELOADED_DATA__ = ${JSON.stringify(preloadedData)};</script>`
    : "";

  const macroContextScript = macroContext
    ? `<script>window.__MACRO_CONTEXT__ = ${JSON.stringify(macroContext)};</script>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify - Quint Visualizer</title>
  ${styleTag}
  ${utilsScript}
  ${navScript}
  <style>${PAGE_STYLES}</style>
</head>
<body>
  <div class="page-container">
    <button class="sidebar-toggle" id="sidebar-toggle" title="Toggle sidebar">
      <svg class="icon-collapse" width="18" height="18" viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>
        <line x1="9" y1="3" x2="9" y2="21" stroke="currentColor" stroke-width="2"/>
        <polyline points="14 9 11 12 14 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <svg class="icon-expand" width="18" height="18" viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/>
        <line x1="9" y1="3" x2="9" y2="21" stroke="currentColor" stroke-width="2"/>
        <polyline points="14 9 17 12 14 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </button>
    <div class="sidebar">
      <div class="sidebar-content">
        <h1>Verification</h1>
        <div class="file-input">
          <label>
            <input type="file" accept=".json" id="json-file" multiple>
            Load JSON file(s)
          </label>
        </div>
        <div id="status-indicator"></div>
        <h2>Statistics</h2>
        <div id="stats">
          <div class="stat"><span class="stat-label">Modules</span><span class="stat-value" id="module-count">-</span></div>
          <div class="stat"><span class="stat-label">Invariants</span><span class="stat-value" id="invariant-count">-</span></div>
          <div class="stat"><span class="stat-label">Status</span><span class="stat-value" id="verify-status">-</span></div>
        </div>
        <div class="format-info"><strong>Expected format:</strong><br><code>quint verify --out=json</code></div>
      </div>
    </div>
    <div class="main-content" id="content">
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <div class="empty-state-title">No data loaded</div>
        <p>Load a verify output JSON file to view verification results</p>
      </div>
    </div>
  </div>
  ${preloadedDataScript}
  ${macroContextScript}
  <script>${PAGE_SCRIPT}</script>
</body>
</html>`;
}
