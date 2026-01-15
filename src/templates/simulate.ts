// Simulate page template

import { STYLES_CSS, UTILS_JS, NAV_JS } from "../assets/bundled";
import type { TemplateOptions } from "./index";

const PAGE_STYLES = `
.node { cursor: pointer; }
.node circle { stroke-width: 2px; transition: all 0.2s ease; }
.node:hover circle { stroke-width: 3px; filter: brightness(1.2); }
.node text { font-size: 11px; font-weight: 600; fill: #fff; text-anchor: middle; pointer-events: none; }
.link { fill: none; stroke-opacity: 0.6; }
.arrow { fill: #484f58; }
.node.violation circle { animation: pulse-error 1.5s ease-in-out infinite; }
.tooltip .action-badge.init { background: rgba(56, 139, 253, 0.2); color: #58a6ff; }
.tooltip .action-badge.deposit { background: rgba(35, 134, 54, 0.2); color: #3fb950; }
.tooltip .action-badge.withdraw { background: rgba(248, 81, 73, 0.2); color: #f85149; }
.tooltip .nondet-info { margin-top: 8px; padding: 8px; background: #161b22; border-radius: 4px; }
.tooltip .balance-item { display: flex; justify-content: space-between; padding: 2px 0; }
.tooltip .balance-key { color: #8b949e; }
.tooltip .balance-value { color: #c9d1d9; font-family: var(--font-mono); }
.tooltip .balance-value.negative { color: #f85149; }
.tooltip .violation-badge { background: rgba(248, 81, 73, 0.2); color: #f85149; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; margin-left: 8px; }
.link-label { font-size: 11px; fill: #c9d1d9; pointer-events: none; font-weight: 500; }
.node, .link, .link-label { transition: opacity 0.2s ease; }
`;

const PAGE_SCRIPT = `
QuintNav.init('simulate');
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
    // Trigger resize after animation
    setTimeout(() => window.dispatchEvent(new Event('resize')), 250);
  };
}
initSidebarToggle();

const ACTION_COLORS = { init: '#58a6ff', deposit: '#3fb950', withdraw: '#f85149' };
const DEFAULT_COLORS = ['#a371f7', '#f0883e', '#39d353', '#db61a2', '#768390'];
let colorIndex = 0;

let selectedActions = new Set();
let hoveredAction = null;
let hoverTimeout = null;
let currentNodeSelection = null;
let currentLinkSelection = null;
let currentLinkLabelSelection = null;

function getActionColor(action, isInitial = false, isViolation = false) {
  if (isViolation) return '#f85149';
  if (isInitial) return '#58a6ff';
  if (!action) return '#8b949e';
  if (ACTION_COLORS[action]) return ACTION_COLORS[action];
  if (!ACTION_COLORS[action]) {
    ACTION_COLORS[action] = DEFAULT_COLORS[colorIndex % DEFAULT_COLORS.length];
    colorIndex++;
  }
  return ACTION_COLORS[action];
}

function isITFFormat(data) { return data['#meta']?.format === 'ITF'; }

function parseITFValue(value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'object') return value;
  if (value['#bigint'] !== undefined) return parseInt(value['#bigint'], 10);
  if (value['#map'] !== undefined) {
    const result = {};
    for (const [k, v] of value['#map']) { result[parseITFValue(k)] = parseITFValue(v); }
    return result;
  }
  if (value['#set'] !== undefined) return value['#set'].map(parseITFValue);
  if (value['#tup'] !== undefined) return value['#tup'].map(parseITFValue);
  if (value.tag !== undefined) {
    if (value.tag === 'None') return null;
    if (value.tag === 'Some') return parseITFValue(value.value);
    return { tag: value.tag, value: parseITFValue(value.value) };
  }
  if (typeof value === 'object' && !Array.isArray(value)) {
    const result = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('#')) continue;
      result[k] = parseITFValue(v);
    }
    return result;
  }
  return value;
}

function parseITFState(state, index) {
  const action = state['mbt::actionTaken'] || null;
  const nondetPicks = parseITFValue(state['mbt::nondetPicks']) || {};
  const balances = parseITFValue(state.balances) || {};
  return { id: index, label: 'S' + index, action, balances, nondetPicks, isInitial: index === 0, isViolation: false };
}

function parseITFFormat(data) {
  const states = data.states || [];
  const status = data['#meta']?.status || 'ok';
  const isViolation = status === 'violation';
  const nodes = states.map((state, index) => {
    const node = parseITFState(state, index);
    if (isViolation && index === states.length - 1) node.isViolation = true;
    return node;
  });
  const links = [];
  for (let i = 1; i < nodes.length; i++) {
    links.push({ source: i - 1, target: i, action: nodes[i].action, label: formatLinkLabel(nodes[i].action, nodes[i].nondetPicks) });
  }
  const actions = [...new Set(nodes.map(n => n.action).filter(Boolean))];
  return { nodes, links, actions, isViolation };
}

function parseQuintASTValue(value) {
  if (!value || typeof value !== 'object') return value;
  if (value.kind === 'int') return value.value;
  if (value.kind === 'str') return value.value;
  if (value.kind === 'bool') return value.value;
  if (value.kind === 'app') {
    if (value.opcode === 'Map' && value.args) {
      const result = {};
      for (const arg of value.args) {
        if (arg.kind === 'app' && arg.opcode === 'Tup' && arg.args?.length === 2) {
          result[parseQuintASTValue(arg.args[0])] = parseQuintASTValue(arg.args[1]);
        }
      }
      return result;
    }
    if (value.opcode === 'Set' && value.args) return value.args.map(parseQuintASTValue);
    if (value.opcode === 'Tup' && value.args) return value.args.map(parseQuintASTValue);
    if (value.opcode === 'Rec' && value.args) {
      const result = {};
      for (let i = 0; i < value.args.length; i += 2) {
        result[value.args[i].value] = parseQuintASTValue(value.args[i + 1]);
      }
      return result;
    }
    if (value.opcode === 'variant' && value.args) {
      const tag = value.args[0].value;
      if (tag === 'None') return null;
      if (tag === 'Some') return parseQuintASTValue(value.args[1]);
      return { tag, value: parseQuintASTValue(value.args[1]) };
    }
  }
  return value;
}

function parseQuintASTState(state, index) {
  if (state.kind !== 'app' || state.opcode !== 'Rec') {
    return { id: index, label: 'S' + index, action: null, balances: {}, nondetPicks: {}, isInitial: index === 0, isViolation: false };
  }
  const parsed = parseQuintASTValue(state);
  return { id: index, label: 'S' + index, action: parsed['mbt::actionTaken'] || null, balances: parsed.balances || {}, nondetPicks: parsed['mbt::nondetPicks'] || {}, isInitial: index === 0, isViolation: false };
}

function parseQuintASTFormat(data) {
  const states = data.trace || [];
  const status = data.status || 'ok';
  const isViolation = status === 'violation';
  const nodes = states.map((state, index) => {
    const node = parseQuintASTState(state, index);
    if (isViolation && index === states.length - 1) node.isViolation = true;
    return node;
  });
  const links = [];
  for (let i = 1; i < nodes.length; i++) {
    links.push({ source: i - 1, target: i, action: nodes[i].action, label: formatLinkLabel(nodes[i].action, nodes[i].nondetPicks) });
  }
  const actions = [...new Set(nodes.map(n => n.action).filter(Boolean))];
  return { nodes, links, actions, isViolation };
}

function parseData(data) {
  colorIndex = 0;
  return isITFFormat(data) ? parseITFFormat(data) : parseQuintASTFormat(data);
}

function formatLinkLabel(action, nondetPicks) {
  if (!action) return '';
  if (!nondetPicks || (!nondetPicks.account && !nondetPicks.amount)) return action;
  const parts = [];
  if (nondetPicks.account) parts.push(nondetPicks.account);
  if (nondetPicks.amount !== null && nondetPicks.amount !== undefined) parts.push(nondetPicks.amount);
  return parts.length > 0 ? action + '(' + parts.join(', ') + ')' : action;
}

function formatBalanceValue(value) {
  if (typeof value === 'number') return value.toString();
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function updateStatusIndicator(isViolation) {
  const indicator = document.getElementById('status-indicator');
  if (isViolation) {
    indicator.className = 'status-indicator violation';
    indicator.textContent = 'Invariant Violation';
  } else {
    indicator.className = 'status-indicator ok';
    indicator.textContent = 'Trace OK';
  }
}

function updateLegend(actions, isViolation) {
  const legendItems = document.getElementById('legend-items');
  legendItems.innerHTML = '';
  selectedActions.clear();
  const items = [{ color: '#58a6ff', label: 'Initial state', action: 'init' }, ...actions.map(a => ({ color: getActionColor(a), label: a, action: a }))];
  if (isViolation) items.push({ color: '#f85149', label: 'Violation state', action: 'violation', pulse: true });
  items.forEach(item => {
    const div = document.createElement('div');
    div.className = 'legend-item';
    div.dataset.action = item.action;
    div.innerHTML = '<div class="legend-color" style="background: ' + item.color + ';"></div><span>' + item.label + '</span>';
    div.onclick = () => {
      if (selectedActions.has(item.action)) { selectedActions.delete(item.action); div.classList.remove('selected'); }
      else { selectedActions.add(item.action); div.classList.add('selected'); }
      updateNodeOpacity();
    };
    legendItems.appendChild(div);
  });
}

function updateActionStats(links, actions) {
  const actionStats = document.getElementById('action-stats');
  actionStats.innerHTML = '';
  actions.forEach(action => {
    const count = links.filter(l => l.action === action).length;
    const stat = document.createElement('div');
    stat.className = 'stat';
    stat.innerHTML = '<span class="stat-label">' + action + '</span><span class="stat-value">' + count + '</span>';
    actionStats.appendChild(stat);
  });
}

function updateNodeOpacity() {
  if (!currentNodeSelection || !currentLinkSelection) return;
  const activeActions = hoveredAction ? new Set([hoveredAction]) : selectedActions;
  const hasFilter = hoveredAction || selectedActions.size > 0;
  currentNodeSelection.transition().duration(200).style('opacity', d => {
    if (!hasFilter) return 1;
    const nodeAction = d.isViolation ? 'violation' : (d.isInitial ? 'init' : d.action);
    return activeActions.has(nodeAction) ? 1 : 0.3;
  });
  currentLinkSelection.transition().duration(200).style('opacity', d => !hasFilter ? 0.6 : (activeActions.has(d.action) ? 0.6 : 0.15));
  if (currentLinkLabelSelection) {
    currentLinkLabelSelection.transition().duration(200).style('opacity', d => !hasFilter ? 1 : (activeActions.has(d.action) ? 1 : 0.3));
  }
}

function buildTooltipHTML(d) {
  let html = '<h3>State ' + d.id + (d.isViolation ? '<span class="violation-badge">VIOLATION</span>' : '') + '</h3>';
  if (d.action) { html += '<div class="section-title">Action</div><span class="badge badge-blue">' + d.action + '</span>'; }
  if (d.nondetPicks && (d.nondetPicks.account || d.nondetPicks.amount !== null)) {
    html += '<div class="nondet-info">';
    if (d.nondetPicks.account) html += '<div class="balance-item"><span class="balance-key">account</span><span class="balance-value">' + d.nondetPicks.account + '</span></div>';
    if (d.nondetPicks.amount !== null && d.nondetPicks.amount !== undefined) html += '<div class="balance-item"><span class="balance-key">amount</span><span class="balance-value">' + d.nondetPicks.amount + '</span></div>';
    html += '</div>';
  }
  if (d.balances && Object.keys(d.balances).length > 0) {
    html += '<div class="section-title">Balances</div>';
    for (const [account, balance] of Object.entries(d.balances)) {
      const isNegative = typeof balance === 'number' && balance < 0;
      html += '<div class="balance-item"><span class="balance-key">' + account + '</span><span class="balance-value' + (isNegative ? ' negative' : '') + '">' + formatBalanceValue(balance) + '</span></div>';
    }
  }
  return html;
}

function createVisualization(data) {
  currentData = data;
  QuintUtils.updateURL(data);
  // Hide the Load Example button once data is loaded
  var exampleBtn = document.getElementById('load-example');
  if (exampleBtn) exampleBtn.style.display = 'none';
  const { nodes, links, actions, isViolation } = parseData(data);
  document.getElementById('state-count').textContent = nodes.length;
  document.getElementById('transition-count').textContent = links.length;
  updateStatusIndicator(isViolation);
  updateActionStats(links, actions);
  updateLegend(actions, isViolation);
  const svg = d3.select('#graph-svg');
  const container = document.getElementById('graph');
  const width = container.clientWidth;
  const height = container.clientHeight;
  svg.selectAll('*').remove();
  if (nodes.length === 0) return;
  const nodeRadius = 20;
  const horizontalSpacing = 100;
  const startX = 60;
  const centerY = height / 2;
  nodes.forEach((node, index) => { node.x = startX + index * horizontalSpacing; node.y = centerY; });
  const zoom = d3.zoom().scaleExtent([0.1, 4]).on('zoom', (event) => { g.attr('transform', event.transform); });
  svg.call(zoom);
  const g = svg.append('g');
  const defs = svg.append('defs');
  defs.append('marker').attr('id', 'arrowhead').attr('viewBox', '-0 -5 10 10').attr('refX', 20).attr('refY', 0).attr('orient', 'auto').attr('markerWidth', 8).attr('markerHeight', 8).append('path').attr('d', 'M 0,-5 L 10,0 L 0,5').attr('fill', '#484f58');
  if (hoverTimeout) { clearTimeout(hoverTimeout); hoverTimeout = null; }
  hoveredAction = null;
  const link = g.append('g').selectAll('line').data(links).join('line').attr('class', 'link').attr('x1', d => nodes[d.source].x + nodeRadius).attr('y1', d => nodes[d.source].y).attr('x2', d => nodes[d.target].x - nodeRadius).attr('y2', d => nodes[d.target].y).attr('stroke', d => getActionColor(d.action)).attr('stroke-width', 2).attr('marker-end', 'url(#arrowhead)');
  currentLinkSelection = link;
  const linkLabel = g.append('g').selectAll('text').data(links).join('text').attr('class', 'link-label').attr('x', d => (nodes[d.source].x + nodes[d.target].x) / 2).attr('y', d => nodes[d.source].y - 25).attr('text-anchor', 'middle').text(d => d.label);
  currentLinkLabelSelection = linkLabel;
  const node = g.append('g').selectAll('g').data(nodes).join('g').attr('class', d => 'node' + (d.isViolation ? ' violation' : '')).attr('transform', d => 'translate(' + d.x + ',' + d.y + ')');
  currentNodeSelection = node;
  node.append('circle').attr('r', nodeRadius).attr('fill', d => getActionColor(d.action, d.isInitial, d.isViolation)).attr('stroke', d => d.isViolation ? '#f85149' : (d.isInitial ? '#fff' : getActionColor(d.action))).attr('stroke-width', d => d.isViolation ? 3 : 2);
  node.append('text').attr('dy', 4).attr('text-anchor', 'middle').attr('fill', '#fff').attr('font-size', '11px').attr('font-weight', '600').text(d => d.label);
  const tooltip = document.getElementById('tooltip');
  node.on('mouseenter', function(event, d) {
    tooltip.innerHTML = buildTooltipHTML(d);
    tooltip.classList.add('visible');
    const rect = container.getBoundingClientRect();
    tooltip.style.left = (event.clientX - rect.left + 15) + 'px';
    tooltip.style.top = (event.clientY - rect.top + 15) + 'px';
    d3.select(this).select('circle').transition().duration(150).attr('r', nodeRadius * 1.15);
    if (hoverTimeout) { clearTimeout(hoverTimeout); hoverTimeout = null; }
    const nodeAction = d.isViolation ? 'violation' : (d.isInitial ? 'init' : d.action);
    if (nodeAction && !selectedActions.has(nodeAction)) {
      hoverTimeout = setTimeout(() => { hoveredAction = nodeAction; updateNodeOpacity(); }, 500);
    }
  });
  node.on('mouseleave', function() {
    tooltip.classList.remove('visible');
    d3.select(this).select('circle').transition().duration(150).attr('r', nodeRadius);
    if (hoverTimeout) { clearTimeout(hoverTimeout); hoverTimeout = null; }
    if (hoveredAction) { hoveredAction = null; updateNodeOpacity(); }
  });
  node.on('mousemove', (event) => {
    const rect = container.getBoundingClientRect();
    tooltip.style.left = (event.clientX - rect.left + 15) + 'px';
    tooltip.style.top = (event.clientY - rect.top + 15) + 'px';
  });
  node.on('click', function(event, d) {
    event.stopPropagation();
    const nodeAction = d.isViolation ? 'violation' : (d.isInitial ? 'init' : d.action);
    if (!nodeAction) return;
    if (selectedActions.has(nodeAction)) selectedActions.delete(nodeAction);
    else selectedActions.add(nodeAction);
    document.querySelectorAll('.legend-item').forEach(item => {
      if (item.dataset.action === nodeAction) item.classList.toggle('selected', selectedActions.has(nodeAction));
    });
    updateNodeOpacity();
  });
  document.getElementById('reset-zoom').onclick = () => { svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity); };
  document.getElementById('center-graph').onclick = () => {
    const bounds = g.node().getBBox();
    const fullWidth = width;
    const fullHeight = height;
    const widthRatio = fullWidth / bounds.width;
    const heightRatio = fullHeight / bounds.height;
    const scale = 0.8 * Math.min(widthRatio, heightRatio, 1);
    const tx = (fullWidth - bounds.width * scale) / 2 - bounds.x * scale;
    const ty = (fullHeight - bounds.height * scale) / 2 - bounds.y * scale;
    svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  };
  setTimeout(() => document.getElementById('center-graph').click(), 100);
}

// Handle file upload - supports both single and multiple files
// Helper to read file as text using FileReader (more compatible than file.text())
function readFileAsText(file) {
  return new Promise(function(resolve, reject) {
    var reader = new FileReader();
    reader.onload = function(e) { resolve(e.target.result); };
    reader.onerror = function(e) { reject(e); };
    reader.readAsText(file);
  });
}

document.getElementById('json-file').addEventListener('change', async function(event) {
  const files = event.target.files;
  if (files.length === 0) return;

  if (files.length === 1) {
    // Single file - use existing logic with format redirect
    const file = files[0];
    try {
      const text = await readFileAsText(file);
      const data = JSON.parse(text);
      const format = QuintUtils.detectFormat(data);
      const targetPage = QuintUtils.getPageForFormat(format);
      if (targetPage !== 'simulate') {
        const result = await QuintUtils.createShortURL(data);
        if (result && result.url) { window.location.href = result.url; return; }
      }
      createVisualization(data);
    } catch (err) {
      console.error('Failed to parse JSON:', err);
      alert('Failed to parse JSON file: ' + (err.message || err));
    }
  } else {
    // Multiple files - create macro and redirect to selection
    const items = [];
    const errors = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const text = await readFileAsText(files[i]);
        const data = JSON.parse(text);
        items.push({ data, name: files[i].name });
      } catch (err) {
        console.error('Failed to parse ' + files[i].name + ':', err);
        errors.push(files[i].name);
      }
    }
    if (items.length > 0) {
      const result = await QuintUtils.createMultiShortURL(items);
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

// Load Example button handler
document.getElementById('load-example').addEventListener('click', async function() {
  try {
    const response = await fetch('/example.json');
    if (!response.ok) throw new Error('Failed to fetch example');
    const data = await response.json();
    const format = QuintUtils.detectFormat(data);
    const targetPage = QuintUtils.getPageForFormat(format);
    if (targetPage !== 'simulate') {
      const result = await QuintUtils.createShortURL(data);
      if (result && result.url) { window.location.href = result.url; return; }
    }
    createVisualization(data);
  } catch (err) {
    console.error('Failed to load example:', err);
    alert('Failed to load example: ' + (err.message || err));
  }
});

// Render file selector if macro context exists
function renderFileSelector() {
  if (!window.__MACRO_CONTEXT__) return;
  const ctx = window.__MACRO_CONTEXT__;
  const container = document.createElement('div');
  container.className = 'file-selector';
  container.innerHTML = '<div class="file-selector-nav"><button id="fs-prev">←</button></div>' +
    '<select class="file-selector-dropdown" id="fs-dropdown"></select>' +
    '<div class="file-selector-nav"><button id="fs-next">→</button></div>';
  const dropdown = container.querySelector('#fs-dropdown');
  ctx.items.forEach(function(item, i) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = item.name + ' (' + item.page + ')';
    opt.selected = i === ctx.currentIndex;
    dropdown.appendChild(opt);
  });
  dropdown.onchange = function() {
    const item = ctx.items[dropdown.value];
    window.location.href = '/' + item.page + '?s=' + ctx.macroId + '&i=' + dropdown.value;
  };
  container.querySelector('#fs-prev').onclick = function() {
    if (ctx.currentIndex > 0) {
      const item = ctx.items[ctx.currentIndex - 1];
      window.location.href = '/' + item.page + '?s=' + ctx.macroId + '&i=' + (ctx.currentIndex - 1);
    }
  };
  container.querySelector('#fs-next').onclick = function() {
    if (ctx.currentIndex < ctx.items.length - 1) {
      const item = ctx.items[ctx.currentIndex + 1];
      window.location.href = '/' + item.page + '?s=' + ctx.macroId + '&i=' + (ctx.currentIndex + 1);
    }
  };
  container.querySelector('#fs-prev').disabled = ctx.currentIndex === 0;
  container.querySelector('#fs-next').disabled = ctx.currentIndex === ctx.items.length - 1;
  const sidebarContent = document.querySelector('.sidebar-content');
  if (sidebarContent) sidebarContent.insertBefore(container, sidebarContent.firstChild);
}
renderFileSelector();

// Check for preloaded data first
if (window.__PRELOADED_DATA__) {
  try {
    const data = QuintUtils.decompress(window.__PRELOADED_DATA__);
    if (data) createVisualization(data);
  } catch (e) { console.error('Failed to load preloaded data:', e); }
} else {
  const urlData = QuintUtils.getDataFromURL();
  if (urlData) {
    createVisualization(urlData);
  } else {
    fetch('itf.json').then(r => { if (!r.ok) throw new Error('Not found'); return r.json(); })
      .then(data => createVisualization(data))
      .catch(() => {
        fetch('state.json').then(r => { if (!r.ok) throw new Error('Not found'); return r.json(); })
          .then(data => createVisualization(data))
          .catch(() => console.log('No default JSON file found'));
      });
  }
}
`;

export function generateSimulatePage(options: TemplateOptions): string {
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
  <title>Simulate - Quint Visualizer</title>
  ${styleTag}
  <script src="https://d3js.org/d3.v7.min.js"></script>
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
        <h1>State Transitions</h1>
        <div class="file-input">
          <label>
            <input type="file" accept=".json" id="json-file" multiple>
            Load JSON file(s)
          </label>
          <button class="file-input-btn" id="load-example">Load Example</button>
        </div>
        <div id="status-indicator"></div>
        <h2>Statistics</h2>
        <div id="stats">
          <div class="stat">
            <span class="stat-label">States</span>
            <span class="stat-value" id="state-count">-</span>
          </div>
          <div class="stat">
            <span class="stat-label">Transitions</span>
            <span class="stat-value" id="transition-count">-</span>
          </div>
        </div>
        <div id="action-stats"></div>
        <div class="legend">
          <h2>Legend</h2>
          <div id="legend-items"></div>
        </div>
        <div class="controls">
          <button class="btn" id="reset-zoom">Reset View</button>
          <button class="btn" id="center-graph">Center</button>
        </div>
        <div class="format-info">
          <strong>Supported formats:</strong><br>
          <code>ITF format</code> (--out=itf)<br>
          <code>Raw AST format</code> (--out=json)
        </div>
      </div>
    </div>
    <div class="main-content" id="graph">
      <svg id="graph-svg"></svg>
      <div class="tooltip" id="tooltip"></div>
    </div>
  </div>
  ${preloadedDataScript}
  ${macroContextScript}
  <script>${PAGE_SCRIPT}</script>
</body>
</html>`;
}
