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
.tooltip .kv-row { display: flex; justify-content: space-between; padding: 3px 0; gap: 12px; align-items: flex-start; }
.tooltip .kv-key { color: #8b949e; flex-shrink: 0; min-width: 40px; }
.tooltip .kv-value { color: #c9d1d9; font-family: var(--font-mono); font-size: 12px; word-break: break-word; text-align: right; }
.tooltip .kv-value.negative { color: #f85149; }
.tooltip .state-var-header { color: #58a6ff; font-weight: 600; font-size: 11px; margin-top: 10px; margin-bottom: 4px; padding-bottom: 2px; border-bottom: 1px solid #30363d; }
.tooltip .violation-badge { background: rgba(248, 81, 73, 0.2); color: #f85149; padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; margin-left: 8px; }
.link-label { font-size: 11px; fill: #c9d1d9; pointer-events: none; font-weight: 500; }
.node, .link, .link-label { transition: opacity 0.2s ease; }
.legend-note { font-size: 11px; color: #8b949e; padding: 8px 12px; margin-bottom: 8px; background: rgba(139, 148, 158, 0.1); border-radius: 6px; border-left: 3px solid #8b949e; }
.legend-note code { background: rgba(110, 118, 129, 0.4); padding: 1px 4px; border-radius: 3px; font-size: 10px; }
.legend-item.no-filter { opacity: 0.6; cursor: default; }
.legend-item.no-filter:hover { background: transparent; }
.graph-notice { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); background: rgba(30, 35, 42, 0.95); border: 1px solid #30363d; border-radius: 8px; padding: 10px 16px; font-size: 12px; color: #8b949e; z-index: 10; display: flex; align-items: center; gap: 8px; }
.graph-notice svg { flex-shrink: 0; }
.graph-notice code { background: rgba(110, 118, 129, 0.4); padding: 1px 4px; border-radius: 3px; font-family: var(--font-mono); }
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
  // Extract all state variables (any key not starting with 'mbt::')
  const stateVars = {};
  for (const [key, value] of Object.entries(state)) {
    if (!key.startsWith('mbt::')) {
      stateVars[key] = parseITFValue(value);
    }
  }
  return { id: index, label: 'S' + index, action, stateVars, nondetPicks, isInitial: index === 0, isViolation: false };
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
  return { nodes, links, actions, isViolation, hasTraceActions: actions.length > 0 };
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
    return { id: index, label: 'S' + index, action: null, stateVars: {}, nondetPicks: {}, isInitial: index === 0, isViolation: false };
  }
  const parsed = parseQuintASTValue(state);
  // Extract all state variables (any key not starting with 'mbt::')
  const stateVars = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (!key.startsWith('mbt::')) {
      stateVars[key] = value;
    }
  }
  return { id: index, label: 'S' + index, action: parsed['mbt::actionTaken'] || null, stateVars, nondetPicks: parsed['mbt::nondetPicks'] || {}, isInitial: index === 0, isViolation: false };
}

function extractActionsFromModules(data) {
  // Extract action definitions from modules (when mbt::actionTaken not in trace)
  if (!data.modules || !Array.isArray(data.modules)) return [];
  const actions = [];
  for (const mod of data.modules) {
    if (!mod.declarations) continue;
    for (const decl of mod.declarations) {
      if (decl.qualifier === 'action' && decl.name) {
        actions.push(shortenVarName(decl.name));
      }
    }
  }
  return [...new Set(actions)];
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
  // Get actions from trace, or fall back to module definitions
  let actions = [...new Set(nodes.map(n => n.action).filter(Boolean))];
  const hasTraceActions = actions.length > 0;
  if (!hasTraceActions) {
    actions = extractActionsFromModules(data);
  }
  return { nodes, links, actions, isViolation, hasTraceActions };
}

function isValidSimulationData(data) {
  // ITF format - must have states array
  if (isITFFormat(data)) {
    return data.states && Array.isArray(data.states) && data.states.length > 0;
  }
  // Quint AST trace format - must have trace array
  return data.trace && Array.isArray(data.trace) && data.trace.length > 0;
}

function parseData(data) {
  colorIndex = 0;
  return isITFFormat(data) ? parseITFFormat(data) : parseQuintASTFormat(data);
}

function formatLinkLabel(action, nondetPicks) {
  // Shorten action name if it's qualified (Module::action)
  const shortAction = action ? shortenVarName(action) : null;
  if (!shortAction) return '';
  if (!nondetPicks || Object.keys(nondetPicks).length === 0) return shortAction;
  // Format all nondetPicks values generically
  const parts = [];
  for (const [key, value] of Object.entries(nondetPicks)) {
    if (value !== null && value !== undefined) {
      parts.push(typeof value === 'object' ? formatValue(value) : String(value));
    }
  }
  return parts.length > 0 ? shortAction + '(' + parts.join(', ') + ')' : shortAction;
}

function formatValue(value, depth = 0) {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number') return value.toString();
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) {
    if (value.length === 0) return '∅';
    if (depth > 1) return '[' + value.length + ' items]';
    return '[' + value.map(v => formatValue(v, depth + 1)).join(', ') + ']';
  }
  if (typeof value === 'object') {
    // Handle tag/value variant records (common in Quint)
    if ('tag' in value && 'value' in value) {
      const tagVal = formatValue(value.value, depth + 1);
      return value.tag + (tagVal && tagVal !== '∅' ? '(' + tagVal + ')' : '');
    }
    // Handle Set representation
    if ('#set' in value && Array.isArray(value['#set'])) {
      const items = value['#set'];
      if (items.length === 0) return '∅';
      return '{' + items.map(v => formatValue(v, depth + 1)).join(', ') + '}';
    }
    // Handle Map representation
    if ('#map' in value && Array.isArray(value['#map'])) {
      const entries = value['#map'];
      if (entries.length === 0) return '∅';
      if (depth > 0) return 'Map(' + entries.length + ')';
      return entries.map(e => formatValue(e[0], depth + 1) + ' → ' + formatValue(e[1], depth + 1)).join(', ');
    }
    // Handle BigInt representation
    if ('#bigint' in value) return value['#bigint'];
    // Generic object - show compact
    const keys = Object.keys(value);
    if (keys.length === 0) return '{}';
    if (depth > 1) return '{...}';
    return '{' + keys.map(k => k + ': ' + formatValue(value[k], depth + 1)).join(', ') + '}';
  }
  return String(value);
}

function shortenVarName(name) {
  // Shorten qualified names like "Module::SubModule::varName" to just "varName"
  if (!name || typeof name !== 'string') return name;
  const parts = name.split('::');
  return parts[parts.length - 1];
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

function updateLegend(actions, isViolation, hasTraceActions) {
  const legendItems = document.getElementById('legend-items');
  legendItems.innerHTML = '';
  selectedActions.clear();

  // Add note if actions come from module definitions (not trace)
  if (!hasTraceActions && actions.length > 0) {
    const note = document.createElement('div');
    note.className = 'legend-note';
    note.innerHTML = 'Actions defined in spec but not tracked in trace. Run with <code>--mbt</code> flag to enable action labels on transitions.';
    legendItems.appendChild(note);
  }

  const items = [{ color: '#58a6ff', label: 'Initial state', action: 'init' }];
  if (hasTraceActions) {
    items.push(...actions.map(a => ({ color: getActionColor(a), label: a, action: a })));
  }
  if (isViolation) items.push({ color: '#f85149', label: 'Violation state', action: 'violation', pulse: true });

  // Add action list separately when no trace actions
  if (!hasTraceActions && actions.length > 0) {
    const actionListHeader = document.createElement('div');
    actionListHeader.className = 'section-title';
    actionListHeader.style.marginTop = '12px';
    actionListHeader.textContent = 'Defined Actions';
    legendItems.appendChild(actionListHeader);
    actions.forEach(a => {
      const div = document.createElement('div');
      div.className = 'legend-item no-filter';
      div.innerHTML = '<div class="legend-color" style="background: ' + getActionColor(a) + '; opacity: 0.5;"></div><span>' + a + '</span>';
      legendItems.appendChild(div);
    });
  }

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
    // Insert state items at the beginning, before the note
    if (legendItems.firstChild && legendItems.firstChild.className === 'legend-note') {
      legendItems.insertBefore(div, legendItems.firstChild);
    } else {
      legendItems.insertBefore(div, legendItems.firstChild);
    }
  });
}

function updateActionStats(links, actions, hasTraceActions) {
  const actionStats = document.getElementById('action-stats');
  actionStats.innerHTML = '';
  if (!hasTraceActions) {
    // No per-transition action data
    if (actions.length > 0) {
      const stat = document.createElement('div');
      stat.className = 'stat';
      stat.innerHTML = '<span class="stat-label">Defined actions</span><span class="stat-value">' + actions.length + '</span>';
      actionStats.appendChild(stat);
    }
    return;
  }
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

function isSpecialITFValue(value) {
  // Check if value is a special ITF representation (#set, #map, #bigint, tag/value)
  if (!value || typeof value !== 'object') return false;
  return '#set' in value || '#map' in value || '#bigint' in value || ('tag' in value && 'value' in value);
}

function buildTooltipHTML(d) {
  let html = '<h3>State ' + d.id + (d.isViolation ? '<span class="violation-badge">VIOLATION</span>' : '') + '</h3>';
  if (d.action) { html += '<div class="section-title">Action</div><span class="badge badge-blue">' + shortenVarName(d.action) + '</span>'; }
  // Display all nondetPicks generically
  if (d.nondetPicks && Object.keys(d.nondetPicks).length > 0) {
    html += '<div class="nondet-info">';
    for (const [key, value] of Object.entries(d.nondetPicks)) {
      if (value !== null && value !== undefined) {
        html += '<div class="kv-row"><span class="kv-key">' + shortenVarName(key) + '</span><span class="kv-value">' + formatValue(value) + '</span></div>';
      }
    }
    html += '</div>';
  }
  // Display all state variables generically
  if (d.stateVars && Object.keys(d.stateVars).length > 0) {
    html += '<div class="section-title">State</div>';
    for (const [varName, varValue] of Object.entries(d.stateVars)) {
      const shortName = shortenVarName(varName);
      // Check if it's a plain object that should show nested (not special ITF values or arrays)
      if (typeof varValue === 'object' && varValue !== null && !Array.isArray(varValue) && !isSpecialITFValue(varValue)) {
        // For map/record types, show nested key-value pairs
        html += '<div class="state-var-header">' + shortName + '</div>';
        for (const [k, v] of Object.entries(varValue)) {
          html += '<div class="kv-row"><span class="kv-key">' + k + '</span><span class="kv-value">' + formatValue(v) + '</span></div>';
        }
      } else {
        // For primitive types, arrays, or special ITF values, show inline
        html += '<div class="kv-row"><span class="kv-key">' + shortName + '</span><span class="kv-value">' + formatValue(varValue) + '</span></div>';
      }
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
  const { nodes, links, actions, isViolation, hasTraceActions } = parseData(data);
  document.getElementById('state-count').textContent = nodes.length;
  document.getElementById('transition-count').textContent = links.length;
  updateStatusIndicator(isViolation);
  updateActionStats(links, actions, hasTraceActions);
  updateLegend(actions, isViolation, hasTraceActions);
  const svg = d3.select('#graph-svg');
  const container = document.getElementById('graph');
  const width = container.clientWidth;
  const height = container.clientHeight;
  svg.selectAll('*').remove();

  // Remove any existing graph notice
  const existingNotice = container.querySelector('.graph-notice');
  if (existingNotice) existingNotice.remove();

  // Add notice when action data is not available
  if (!hasTraceActions && actions.length > 0) {
    const notice = document.createElement('div');
    notice.className = 'graph-notice';
    notice.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="#8b949e"><path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM0 8a8 8 0 1116 0A8 8 0 010 8zm6.5-.25A.75.75 0 017.25 7h1a.75.75 0 01.75.75v2.75h.25a.75.75 0 010 1.5h-2a.75.75 0 010-1.5h.25v-2h-.25a.75.75 0 01-.75-.75zM8 6a1 1 0 100-2 1 1 0 000 2z"/></svg>' +
      '<span>Action labels unavailable. Run Quint with <code>--mbt</code> to track actions per transition.</span>';
    container.appendChild(notice);
  }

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
        // Fallback: redirect to correct page with compressed data in URL
        const compressed = QuintUtils.compress(data);
        window.location.href = '/' + targetPage + '?s=local:' + compressed;
        return;
      }
      // Validate that the data has actual simulation trace
      if (!isValidSimulationData(data)) {
        alert('This file does not contain simulation trace data. Expected ITF format with states array or Quint output with trace array.');
        return;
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
      const compressed = QuintUtils.compress(data);
      window.location.href = '/' + targetPage + '?s=local:' + compressed;
      return;
    }
    if (!isValidSimulationData(data)) {
      alert('Example file does not contain valid simulation data.');
      return;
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
    if (data) {
      if (!isValidSimulationData(data)) {
        // Redirect to correct page
        const format = QuintUtils.detectFormat(data);
        const targetPage = QuintUtils.getPageForFormat(format);
        if (targetPage !== 'simulate') {
          const compressed = QuintUtils.compress(data);
          window.location.href = '/' + targetPage + '?s=local:' + compressed;
        } else {
          console.error('Data does not contain valid simulation trace');
        }
      } else {
        createVisualization(data);
      }
    }
  } catch (e) { console.error('Failed to load preloaded data:', e); }
} else {
  const urlData = QuintUtils.getDataFromURL();
  if (urlData) {
    if (!isValidSimulationData(urlData)) {
      const format = QuintUtils.detectFormat(urlData);
      const targetPage = QuintUtils.getPageForFormat(format);
      if (targetPage !== 'simulate') {
        const compressed = QuintUtils.compress(urlData);
        window.location.href = '/' + targetPage + '?s=local:' + compressed;
      } else {
        console.error('URL data does not contain valid simulation trace');
      }
    } else {
      createVisualization(urlData);
    }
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
