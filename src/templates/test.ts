// Test page template

import { STYLES_CSS, UTILS_JS, NAV_JS } from "../assets/bundled";
import type { TemplateOptions } from "./index";

const PAGE_STYLES = `
.main-content { display: flex; flex-direction: column; padding: 20px; overflow-y: auto; }
.test-dashboard { max-width: 1000px; margin: 0 auto; width: 100%; }
.summary-section { margin-bottom: 24px; }
.summary-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.summary-card { background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 12px; padding: 20px; text-align: center; }
.summary-card-value { font-size: 36px; font-weight: 700; color: var(--text-primary); }
.summary-card-label { font-size: 12px; color: var(--text-secondary); margin-top: 4px; text-transform: uppercase; letter-spacing: 0.5px; }
.summary-card.passed .summary-card-value { color: var(--accent-green); }
.summary-card.failed .summary-card-value { color: var(--accent-red); }
.summary-card.ignored .summary-card-value { color: var(--accent-yellow); }
.progress-section { margin-bottom: 24px; }
.progress-bar-container { background: var(--bg-tertiary); border-radius: 8px; padding: 16px; }
.progress-bar { height: 12px; background: var(--bg-primary); border-radius: 6px; overflow: hidden; display: flex; }
.progress-segment { height: 100%; transition: width 0.3s ease; }
.progress-segment.passed { background: var(--accent-green); }
.progress-segment.failed { background: var(--accent-red); }
.progress-segment.ignored { background: var(--accent-yellow); }
.progress-legend { display: flex; justify-content: center; gap: 24px; margin-top: 12px; font-size: 12px; color: var(--text-secondary); }
.progress-legend-item { display: flex; align-items: center; gap: 6px; }
.progress-legend-dot { width: 10px; height: 10px; border-radius: 50%; }
.tests-section { margin-top: 24px; }
.tests-section h2 { margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
.test-group { margin-bottom: 24px; }
.test-group-header { display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: var(--bg-tertiary); border-radius: 8px 8px 0 0; border: 1px solid var(--border-color); border-bottom: none; cursor: pointer; }
.test-group-header:hover { background: var(--border-color); }
.test-group-icon { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; }
.test-group-icon.passed { background: rgba(63, 185, 80, 0.2); color: var(--accent-green); }
.test-group-icon.failed { background: rgba(248, 81, 73, 0.2); color: var(--accent-red); }
.test-group-icon.ignored { background: rgba(210, 153, 34, 0.2); color: var(--accent-yellow); }
.test-group-title { font-weight: 600; flex: 1; }
.test-group-count { background: var(--bg-primary); padding: 4px 10px; border-radius: 12px; font-size: 12px; }
.test-group-items { border: 1px solid var(--border-color); border-radius: 0 0 8px 8px; overflow: hidden; }
.test-item { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--border-color); transition: background 0.2s ease; }
.test-item:last-child { border-bottom: none; }
.test-item:hover { background: rgba(255, 255, 255, 0.02); }
.test-item-status { width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
.test-item-status.passed { background: rgba(63, 185, 80, 0.2); color: var(--accent-green); }
.test-item-status.failed { background: rgba(248, 81, 73, 0.2); color: var(--accent-red); }
.test-item-status.ignored { background: rgba(210, 153, 34, 0.2); color: var(--accent-yellow); }
.test-item-name { font-family: var(--font-mono); font-size: 13px; color: var(--text-primary); }
.no-tests { text-align: center; padding: 40px; color: var(--text-secondary); background: var(--bg-tertiary); border: 1px solid var(--border-color); border-radius: 8px; }
.test-group.collapsed .test-group-items { display: none; }
.toggle-icon { color: var(--text-secondary); transition: transform 0.2s ease; }
.test-group.collapsed .toggle-icon { transform: rotate(-90deg); }
`;

const PAGE_SCRIPT = `
QuintNav.init('test');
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

function createTestItem(name, status) {
  var item = document.createElement('div');
  item.className = 'test-item';
  var icons = { passed: '✓', failed: '✗', ignored: '○' };
  item.innerHTML = '<span class="test-item-status ' + status + '">' + icons[status] + '</span><span class="test-item-name">' + name + '</span>';
  return item;
}

function createTestGroup(title, tests, status) {
  if (tests.length === 0) return null;
  var group = document.createElement('div');
  group.className = 'test-group';
  var icons = { passed: '✓', failed: '✗', ignored: '○' };
  group.innerHTML = '<div class="test-group-header"><span class="toggle-icon">▼</span><span class="test-group-icon ' + status + '">' + icons[status] + '</span><span class="test-group-title">' + title + '</span><span class="test-group-count">' + tests.length + '</span></div><div class="test-group-items"></div>';
  var itemsContainer = group.querySelector('.test-group-items');
  tests.forEach(function(test) {
    var testName = typeof test === 'string' ? test : (test.name || JSON.stringify(test));
    itemsContainer.appendChild(createTestItem(testName, status));
  });
  group.querySelector('.test-group-header').onclick = function() { group.classList.toggle('collapsed'); };
  return group;
}

function createVisualization(data) {
  currentData = data;
  QuintUtils.updateURL(data);
  var passed = data.passed || [];
  var failed = data.failed || [];
  var ignored = data.ignored || [];
  var modules = data.modules || [];
  var total = passed.length + failed.length + ignored.length;
  var passRate = total > 0 ? Math.round((passed.length / total) * 100) : 0;
  document.getElementById('total-count').textContent = total;
  document.getElementById('pass-rate').textContent = passRate + '%';
  document.getElementById('module-count-info').textContent = modules.length + ' module(s)';
  var statusEl = document.getElementById('status-indicator');
  if (failed.length > 0) { statusEl.className = 'status-indicator error'; statusEl.textContent = failed.length + ' Test' + (failed.length > 1 ? 's' : '') + ' Failed'; }
  else if (total === 0) { statusEl.className = 'status-indicator warning'; statusEl.textContent = 'No Tests Found'; }
  else { statusEl.className = 'status-indicator ok'; statusEl.textContent = 'All Tests Passed'; }
  var content = document.getElementById('content');
  if (total === 0) {
    content.innerHTML = '<div class="test-dashboard"><div class="no-tests"><div style="font-size: 48px; margin-bottom: 16px;">🔍</div><div style="font-size: 16px; font-weight: 500; color: var(--text-primary);">No Tests Found</div><p style="margin-top: 8px;">The loaded file doesn\\'t contain any test results.</p></div></div>';
    return;
  }
  content.innerHTML = '<div class="test-dashboard"><div class="summary-section"><div class="summary-cards"><div class="summary-card"><div class="summary-card-value">' + total + '</div><div class="summary-card-label">Total</div></div><div class="summary-card passed"><div class="summary-card-value">' + passed.length + '</div><div class="summary-card-label">Passed</div></div><div class="summary-card failed"><div class="summary-card-value">' + failed.length + '</div><div class="summary-card-label">Failed</div></div><div class="summary-card ignored"><div class="summary-card-value">' + ignored.length + '</div><div class="summary-card-label">Ignored</div></div></div></div><div class="progress-section"><div class="progress-bar-container"><div class="progress-bar"><div class="progress-segment passed" style="width: ' + (passed.length / total) * 100 + '%"></div><div class="progress-segment failed" style="width: ' + (failed.length / total) * 100 + '%"></div><div class="progress-segment ignored" style="width: ' + (ignored.length / total) * 100 + '%"></div></div><div class="progress-legend"><div class="progress-legend-item"><div class="progress-legend-dot" style="background: var(--accent-green)"></div><span>Passed (' + passed.length + ')</span></div><div class="progress-legend-item"><div class="progress-legend-dot" style="background: var(--accent-red)"></div><span>Failed (' + failed.length + ')</span></div><div class="progress-legend-item"><div class="progress-legend-dot" style="background: var(--accent-yellow)"></div><span>Ignored (' + ignored.length + ')</span></div></div></div></div><div class="tests-section" id="tests-container"><h2>Test Results</h2></div></div>';
  var testsContainer = document.getElementById('tests-container');
  var failedGroup = createTestGroup('Failed Tests', failed, 'failed');
  if (failedGroup) testsContainer.appendChild(failedGroup);
  var passedGroup = createTestGroup('Passed Tests', passed, 'passed');
  if (passedGroup) testsContainer.appendChild(passedGroup);
  var ignoredGroup = createTestGroup('Ignored Tests', ignored, 'ignored');
  if (ignoredGroup) testsContainer.appendChild(ignoredGroup);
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
      if (targetPage !== 'test') {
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
  else fetch('test.json').then(function(r) { if (!r.ok) throw new Error('Not found'); return r.json(); }).then(createVisualization).catch(function() { console.log('No default test.json found'); });
}
`;

export function generateTestPage(options: TemplateOptions): string {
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
  <title>Test - Quint Visualizer</title>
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
        <h1>Test Results</h1>
        <div class="file-input">
          <label>
            <input type="file" accept=".json" id="json-file" multiple>
            Load JSON file(s)
          </label>
        </div>
        <div id="status-indicator"></div>
        <h2>Summary</h2>
        <div id="stats">
          <div class="stat"><span class="stat-label">Total Tests</span><span class="stat-value" id="total-count">-</span></div>
          <div class="stat"><span class="stat-label">Pass Rate</span><span class="stat-value" id="pass-rate">-</span></div>
        </div>
        <h2>Modules</h2>
        <div id="module-count-info" style="color: var(--text-secondary); font-size: 12px;">-</div>
        <div class="format-info"><strong>Expected format:</strong><br><code>quint test --out=json</code></div>
      </div>
    </div>
    <div class="main-content" id="content">
      <div class="empty-state">
        <div class="empty-state-icon">🧪</div>
        <div class="empty-state-title">No test data loaded</div>
        <p>Load a test output JSON file to view results</p>
      </div>
    </div>
  </div>
  ${preloadedDataScript}
  ${macroContextScript}
  <script>${PAGE_SCRIPT}</script>
</body>
</html>`;
}
