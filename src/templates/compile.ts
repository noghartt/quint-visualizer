// Compile page template

import { STYLES_CSS, UTILS_JS, NAV_JS } from "../assets/bundled";
import type { TemplateOptions } from "./index";

const PAGE_STYLES = `
.main-content { display: flex; flex-direction: column; padding: 20px; overflow-y: auto; }
.declaration-card { background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
.declaration-header { display: flex; align-items: center; gap: 12px; padding: 12px 16px; cursor: pointer; transition: background 0.2s ease; }
.declaration-header:hover { background: rgba(255, 255, 255, 0.03); }
.declaration-name { font-weight: 600; color: var(--text-primary); font-family: var(--font-mono); }
.declaration-type { color: var(--accent-purple); font-family: var(--font-mono); font-size: 12px; margin-left: auto; }
.declaration-doc { font-size: 12px; color: var(--text-secondary); padding: 0 16px 12px; font-style: italic; }
.declaration-body { display: none; padding: 12px 16px; border-top: 1px solid var(--border-color); background: var(--bg-primary); }
.declaration-card.expanded .declaration-body { display: block; }
.declaration-card.expanded .declaration-header { background: rgba(255, 255, 255, 0.03); }
.declaration-card.main-entry { border-color: var(--accent-blue); }
.declaration-card.main-entry .declaration-header { background: rgba(56, 139, 253, 0.1); }
.expr-tree { font-family: var(--font-mono); font-size: 12px; line-height: 1.6; }
.expr-keyword { color: var(--accent-purple); }
.expr-opcode { color: var(--accent-blue); }
.expr-name { color: var(--accent-orange); }
.expr-value { color: var(--accent-green); }
.expr-param { color: var(--accent-yellow); }
.toggle-icon { color: var(--text-secondary); transition: transform 0.2s ease; }
.declaration-card.expanded .toggle-icon { transform: rotate(90deg); }
.section-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border-color); }
.section-title { font-size: 16px; font-weight: 600; color: var(--text-primary); }
.section-count { background: var(--bg-tertiary); padding: 2px 8px; border-radius: 10px; font-size: 12px; color: var(--text-secondary); }
.qualifier-groups { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
.qualifier-filter { padding: 6px 12px; background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 16px; cursor: pointer; font-size: 12px; transition: all 0.2s ease; }
.qualifier-filter:hover { border-color: var(--accent-blue); }
.qualifier-filter.active { background: rgba(56, 139, 253, 0.2); border-color: var(--accent-blue); color: var(--accent-blue); }
.type-effect-panel { margin-top: 12px; padding: 12px; background: var(--bg-tertiary); border-radius: 6px; }
.type-effect-panel h4 { font-size: 11px; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 8px; }
.type-info { font-family: var(--font-mono); font-size: 12px; color: var(--accent-purple); }
.effect-info { font-family: var(--font-mono); font-size: 12px; color: var(--accent-orange); }
.main-badge { background: rgba(56, 139, 253, 0.2); color: var(--accent-blue); padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 600; text-transform: uppercase; }
`;

const PAGE_SCRIPT = `
QuintNav.init('compile');
let currentData = null;
let selectedModule = null;
let activeQualifiers = new Set();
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

function formatExpr(expr) {
  if (!expr || typeof expr !== 'object') return '<span class="expr-value">' + expr + '</span>';
  switch (expr.kind) {
    case 'int': return '<span class="expr-value">' + expr.value + '</span>';
    case 'str': return '<span class="expr-value">"' + expr.value + '"</span>';
    case 'bool': return '<span class="expr-value">' + expr.value + '</span>';
    case 'name': return '<span class="expr-name">' + expr.name + '</span>';
    case 'app': return '<span class="expr-opcode">' + expr.opcode + '</span>(' + (expr.args || []).map(formatExpr).join(', ') + ')';
    case 'lambda': return '(' + (expr.params || []).map(function(p) { return '<span class="expr-param">' + p.name + '</span>'; }).join(', ') + ') => ' + formatExpr(expr.expr);
    case 'let': return '<span class="expr-keyword">let</span> ' + (expr.opdef?.name || '?') + ' = ...';
    default: return '<span class="expr-keyword">' + expr.kind + '</span>';
  }
}

function getTypeForId(id, types) { return types && types[id] ? QuintUtils.formatType(types[id]) : null; }
function getEffectForId(id, effects) { return effects && effects[id] ? QuintUtils.formatEffect(effects[id].effect) : null; }

function createDeclarationCard(decl, types, effects, isMain) {
  var card = document.createElement('div');
  card.className = 'declaration-card' + (isMain ? ' main-entry' : '');
  var qualInfo = QuintUtils.getQualifierInfo(decl.qualifier);
  var typeStr = getTypeForId(decl.id, types) || (decl.typeAnnotation ? QuintUtils.formatType(decl.typeAnnotation) : '');
  var effectStr = getEffectForId(decl.id, effects);
  card.innerHTML = '<div class="declaration-header"><span class="toggle-icon">▶</span>' + (isMain ? '<span class="main-badge">main</span>' : '') + '<span class="badge ' + qualInfo.badge + '">' + qualInfo.label + '</span><span class="declaration-name">' + decl.name + '</span>' + (typeStr ? '<span class="declaration-type">: ' + typeStr + '</span>' : '') + '</div>' + (decl.doc ? '<div class="declaration-doc">' + decl.doc + '</div>' : '') + '<div class="declaration-body"><div class="expr-tree">' + (decl.expr ? formatExpr(decl.expr) : '<span class="expr-keyword">' + decl.kind + '</span>') + '</div>' + (typeStr || effectStr ? '<div class="type-effect-panel">' + (typeStr ? '<h4>Inferred Type</h4><div class="type-info">' + typeStr + '</div>' : '') + (effectStr ? '<h4 style="margin-top: 12px;">Effect</h4><div class="effect-info">' + effectStr + '</div>' : '') + '</div>' : '') + '</div>';
  card.querySelector('.declaration-header').onclick = function() { card.classList.toggle('expanded'); };
  return card;
}

function updateModuleList(modules, mainModule) {
  var list = document.getElementById('module-list');
  list.innerHTML = '';
  modules.forEach(function(mod, index) {
    var isMainMod = mod.name === mainModule;
    var item = document.createElement('div');
    item.className = 'module-item' + (index === 0 ? ' active' : '');
    if (isMainMod) item.style.borderColor = 'var(--accent-blue)';
    item.innerHTML = '<div class="module-name">' + mod.name + (isMainMod ? ' <span class="main-badge">main</span>' : '') + '</div><div class="module-meta">' + (mod.declarations?.length || 0) + ' declarations</div>';
    item.onclick = function() {
      document.querySelectorAll('.module-item').forEach(function(el) { el.classList.remove('active'); });
      item.classList.add('active');
      selectedModule = mod;
      renderDeclarations(mod);
    };
    list.appendChild(item);
  });
  if (modules.length > 0) { selectedModule = modules[0]; renderDeclarations(modules[0]); }
}

function renderDeclarations(mod) {
  var content = document.getElementById('content');
  var declarations = mod.declarations || [];
  var types = currentData.types || {};
  var effects = currentData.effects || {};
  var mainModule = currentData.main;
  var qualifiers = [...new Set(declarations.map(function(d) { return d.qualifier || 'def'; }).filter(Boolean))];
  var filteredDecls = activeQualifiers.size > 0 ? declarations.filter(function(d) { return activeQualifiers.has(d.qualifier || 'def'); }) : declarations;
  var vars = filteredDecls.filter(function(d) { return d.kind === 'var'; });
  var defs = filteredDecls.filter(function(d) { return d.kind === 'def'; });
  content.innerHTML = '<div class="section-header"><span class="section-title">Module: ' + mod.name + '</span>' + (mod.name === mainModule ? '<span class="main-badge">main</span>' : '') + '<span class="section-count">' + filteredDecls.length + ' declarations</span></div><div class="qualifier-groups" id="qualifier-filters"></div><div id="declarations-container"></div>';
  var filtersContainer = document.getElementById('qualifier-filters');
  var allFilter = document.createElement('div');
  allFilter.className = 'qualifier-filter' + (activeQualifiers.size === 0 ? ' active' : '');
  allFilter.textContent = 'All';
  allFilter.onclick = function() { activeQualifiers.clear(); renderDeclarations(mod); };
  filtersContainer.appendChild(allFilter);
  qualifiers.forEach(function(q) {
    var qualInfo = QuintUtils.getQualifierInfo(q);
    var filter = document.createElement('div');
    filter.className = 'qualifier-filter' + (activeQualifiers.has(q) ? ' active' : '');
    filter.textContent = qualInfo.label;
    filter.onclick = function() { if (activeQualifiers.has(q)) activeQualifiers.delete(q); else activeQualifiers.add(q); renderDeclarations(mod); };
    filtersContainer.appendChild(filter);
  });
  var container = document.getElementById('declarations-container');
  if (vars.length > 0) {
    var varsSection = document.createElement('div');
    varsSection.innerHTML = '<h3 style="margin: 16px 0 8px; color: var(--text-secondary);">State Variables</h3>';
    vars.forEach(function(v) { varsSection.appendChild(createDeclarationCard(v, types, effects, false)); });
    container.appendChild(varsSection);
  }
  if (defs.length > 0) {
    var defsSection = document.createElement('div');
    defsSection.innerHTML = '<h3 style="margin: 16px 0 8px; color: var(--text-secondary);">Definitions</h3>';
    defs.forEach(function(d) {
      var isMain = d.name === 'q::init' || d.name === 'q::step';
      defsSection.appendChild(createDeclarationCard(d, types, effects, isMain));
    });
    container.appendChild(defsSection);
  }
  if (filteredDecls.length === 0) container.innerHTML = '<div class="empty-state"><p>No declarations match the current filter</p></div>';
}

function createVisualization(data) {
  currentData = data;
  QuintUtils.updateURL(data);
  var modules = data.modules || [];
  var types = data.types || {};
  var mainModule = data.main || '';
  document.getElementById('module-count').textContent = modules.length;
  document.getElementById('decl-count').textContent = modules.reduce(function(sum, m) { return sum + (m.declarations?.length || 0); }, 0);
  document.getElementById('type-count').textContent = Object.keys(types).length;
  document.getElementById('main-module').textContent = mainModule || '-';
  var statusEl = document.getElementById('status-indicator');
  statusEl.className = 'status-indicator ok';
  statusEl.textContent = 'Compilation Successful';
  updateModuleList(modules, mainModule);
}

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
      if (targetPage !== 'compile') {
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
  else fetch('compile.json').then(function(r) { if (!r.ok) throw new Error('Not found'); return r.json(); }).then(createVisualization).catch(function() { console.log('No default compile.json found'); });
}
`;

export function generateCompilePage(options: TemplateOptions): string {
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
  <title>Compile - Quint Visualizer</title>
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
        <h1>Compile Output</h1>
        <div class="file-input">
          <label>
            <input type="file" accept=".json" id="json-file" multiple>
            Load JSON file(s)
          </label>
        </div>
        <div id="status-indicator"></div>
        <h2>Main Module</h2>
        <div id="main-module" style="padding: 8px 0; color: var(--accent-blue); font-family: var(--font-mono);">-</div>
        <h2>Modules</h2>
        <div id="module-list" class="module-list"></div>
        <h2>Statistics</h2>
        <div id="stats">
          <div class="stat"><span class="stat-label">Modules</span><span class="stat-value" id="module-count">-</span></div>
          <div class="stat"><span class="stat-label">Declarations</span><span class="stat-value" id="decl-count">-</span></div>
          <div class="stat"><span class="stat-label">Types Inferred</span><span class="stat-value" id="type-count">-</span></div>
        </div>
        <div class="format-info"><strong>Expected format:</strong><br><code>quint compile --out=json</code></div>
      </div>
    </div>
    <div class="main-content" id="content">
      <div class="empty-state">
        <div class="empty-state-icon">📦</div>
        <div class="empty-state-title">No data loaded</div>
        <p>Load a compile output JSON file to view compiled modules</p>
      </div>
    </div>
  </div>
  ${preloadedDataScript}
  ${macroContextScript}
  <script>${PAGE_SCRIPT}</script>
</body>
</html>`;
}
