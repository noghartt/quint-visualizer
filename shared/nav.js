// Quint Visualizer - Navigation Component

// Base URL for the deployed instance (override via window.QUINT_BASE_URL if needed)
const BASE_URL = window.QUINT_BASE_URL || 'https://quint-visualizer.workers.dev';

const NAV_ITEMS = [
  { id: 'simulate', label: 'Simulate', path: '/simulate' },
  { id: 'parse', label: 'Parse', path: '/parse' },
  { id: 'compile', label: 'Compile', path: '/compile' },
  { id: 'test', label: 'Test', path: '/test' },
  { id: 'verify', label: 'Verify', path: '/verify' }
];

const HELP_SEEN_KEY = 'quint-help-seen';

const HELP_CONTENT = {
  simulate: {
    title: 'Simulate',
    description: 'Visualize state transitions from Quint simulation traces as an interactive graph.',
    features: [
      'Load ITF format traces (<code>quint run --out=itf</code>)',
      'Load raw AST format traces (<code>quint run --out=json</code>)',
      'Interactive node graph with zoom and pan',
      'Click nodes to filter by action type',
      'Hover to see state details and balances'
    ],
    tip: 'Use the legend to filter states by action. Click multiple actions to see their combined transitions.'
  },
  parse: {
    title: 'Parse',
    description: 'Explore the parsed AST (Abstract Syntax Tree) of your Quint specifications.',
    features: [
      'View module structure and declarations',
      'Inspect types and expressions',
      'Navigate nested definitions',
      'Load parse output (<code>quint parse --out=json</code>)'
    ],
    tip: 'Click on declarations to expand and see their full definition, including type annotations.'
  },
  compile: {
    title: 'Compile',
    description: 'Visualize the compiled Quint specification with resolved types and effects.',
    features: [
      'View fully typed declarations',
      'Inspect inferred types',
      'See effect annotations (Read/Update)',
      'Load compile output (<code>quint compile --out=json</code>)'
    ],
    tip: 'Effects show which state variables each action reads or updates, helping you understand data flow.'
  },
  test: {
    title: 'Test',
    description: 'View test results from Quint test runs with pass/fail status.',
    features: [
      'See test summary with pass/fail counts',
      'View individual test results',
      'Inspect failed test details',
      'Load test output (<code>quint test --out=json</code>)'
    ],
    tip: 'Failed tests show the seed value, which you can use to reproduce the failure deterministically.'
  },
  verify: {
    title: 'Verify',
    description: 'Explore verification results from Quint\'s model checker.',
    features: [
      'View verification status (ok/violation)',
      'Inspect counterexample traces',
      'See invariant violations',
      'Load verify output (<code>quint verify --out=json</code>)'
    ],
    tip: 'When verification finds a violation, the counterexample trace shows the exact steps to reproduce it.'
  }
};

// Detect if we're in standalone/offline mode
function isStandaloneMode() {
  return window.__PRELOADED_DATA__ && window.location.protocol === 'file:';
}

function createNavBar(activePageId) {
  const nav = document.createElement('nav');
  nav.className = 'nav-bar';
  const standalone = isStandaloneMode();

  // Logo
  const logo = document.createElement('div');
  logo.className = 'nav-logo';
  logo.textContent = 'Quint Visualizer';
  if (standalone) {
    logo.style.cursor = 'pointer';
    logo.title = 'Open in browser';
    logo.onclick = () => window.open(BASE_URL, '_blank');
  }
  nav.appendChild(logo);

  // Tabs
  const tabs = document.createElement('div');
  tabs.className = 'nav-tabs';

  NAV_ITEMS.forEach(item => {
    const tab = document.createElement('a');
    const isActive = item.id === activePageId;
    tab.className = 'nav-tab' + (isActive ? ' active' : '');
    tab.textContent = item.label;

    if (standalone) {
      // In standalone mode, redirect to browser-mode URLs
      tab.href = '#';
      tab.onclick = async (e) => {
        e.preventDefault();
        if (isActive) {
          // Current page: upload data to get KV ID, then redirect
          await redirectWithData(item.path);
        } else {
          // Other pages: redirect to browser mode without data
          window.open(BASE_URL + item.path, '_blank');
        }
      };
    } else {
      // Normal browser mode: use relative paths
      tab.href = item.path;
    }
    tabs.appendChild(tab);
  });

  nav.appendChild(tabs);

  // Actions container (for share button, etc.)
  const actions = document.createElement('div');
  actions.className = 'nav-actions';
  actions.id = 'nav-actions';
  nav.appendChild(actions);

  return nav;
}

// Redirect to browser mode with current data (for standalone mode)
async function redirectWithData(pagePath) {
  if (!window.__PRELOADED_DATA__) {
    window.open(BASE_URL + pagePath, '_blank');
    return;
  }

  try {
    // Decompress the preloaded data
    const data = QuintUtils.decompress(window.__PRELOADED_DATA__);
    if (!data) {
      window.open(BASE_URL + pagePath, '_blank');
      return;
    }

    // Call /shorten API to get a KV ID
    const response = await fetch(BASE_URL + '/shorten', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error('Failed to create short URL');
    }

    const result = await response.json();
    if (result && result.s) {
      // Redirect to browser mode with KV ID
      window.open(BASE_URL + pagePath + '?s=' + result.s, '_blank');
    } else {
      throw new Error('No short ID returned');
    }
  } catch (err) {
    console.error('Failed to redirect with data:', err);
    // Fallback: open without data
    window.open(BASE_URL + pagePath, '_blank');
  }
}

function initNav(activePageId) {
  const nav = createNavBar(activePageId);
  document.body.insertBefore(nav, document.body.firstChild);
  // Initialize help modal (adds button, shows on first visit)
  initHelpModal(activePageId);
}

// Add share button to nav
function addShareButton(getData) {
  const actions = document.getElementById('nav-actions');
  if (!actions) return;

  const shareBtn = document.createElement('button');
  shareBtn.className = 'btn btn-small';
  shareBtn.textContent = 'Share';
  shareBtn.onclick = async () => {
    const data = getData();
    if (!data) {
      alert('No data to share');
      return;
    }

    shareBtn.textContent = 'Creating...';
    shareBtn.disabled = true;

    try {
      const result = await QuintUtils.createShortURL(data);
      if (result && result.url) {
        await navigator.clipboard.writeText(result.url);
        shareBtn.textContent = 'Copied!';
        // Update current URL to use short ID
        const url = new URL(window.location.href);
        url.searchParams.set('s', result.s);
        window.history.replaceState({}, '', url);
        setTimeout(() => {
          shareBtn.textContent = 'Share';
          shareBtn.disabled = false;
        }, 2000);
      } else {
        throw new Error('Failed to create short URL');
      }
    } catch (err) {
      console.error('Failed to share:', err);
      shareBtn.textContent = 'Share';
      shareBtn.disabled = false;
      alert('Failed to create share link');
    }
  };

  actions.appendChild(shareBtn);
}

// Help Modal Functions
function createHelpModal() {
  const overlay = document.createElement('div');
  overlay.className = 'help-modal-overlay';
  overlay.id = 'help-modal-overlay';

  const modal = document.createElement('div');
  modal.className = 'help-modal';

  // Header
  const header = document.createElement('div');
  header.className = 'help-modal-header';
  header.innerHTML = '<h2>Welcome to Quint Visualizer</h2>';

  const closeBtn = document.createElement('button');
  closeBtn.className = 'help-modal-close';
  closeBtn.innerHTML = '&times;';
  closeBtn.onclick = closeHelpModal;
  header.appendChild(closeBtn);
  modal.appendChild(header);

  // Tabs
  const tabs = document.createElement('div');
  tabs.className = 'help-tabs';

  NAV_ITEMS.forEach((item, index) => {
    const tab = document.createElement('button');
    tab.className = 'help-tab' + (index === 0 ? ' active' : '');
    tab.textContent = item.label;
    tab.dataset.tab = item.id;
    tab.onclick = () => switchHelpTab(item.id);
    tabs.appendChild(tab);
  });
  modal.appendChild(tabs);

  // Content
  const content = document.createElement('div');
  content.className = 'help-content';

  NAV_ITEMS.forEach((item, index) => {
    const panel = document.createElement('div');
    panel.className = 'help-panel' + (index === 0 ? ' active' : '');
    panel.dataset.panel = item.id;

    const helpData = HELP_CONTENT[item.id];
    panel.innerHTML = `
      <h3>${helpData.title}</h3>
      <p>${helpData.description}</p>
      <ul>
        ${helpData.features.map(f => '<li>' + f + '</li>').join('')}
      </ul>
      <div class="tip">
        <div class="tip-title">Tip</div>
        <div>${helpData.tip}</div>
      </div>
    `;
    content.appendChild(panel);
  });
  modal.appendChild(content);

  overlay.appendChild(modal);

  // Close on overlay click
  overlay.onclick = (e) => {
    if (e.target === overlay) closeHelpModal();
  };

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeHelpModal();
  });

  document.body.appendChild(overlay);
  return overlay;
}

function switchHelpTab(tabId) {
  document.querySelectorAll('.help-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === tabId);
  });
  document.querySelectorAll('.help-panel').forEach(panel => {
    panel.classList.toggle('active', panel.dataset.panel === tabId);
  });
}

function openHelpModal(initialTab) {
  let overlay = document.getElementById('help-modal-overlay');
  if (!overlay) {
    overlay = createHelpModal();
  }
  if (initialTab) {
    switchHelpTab(initialTab);
  }
  overlay.classList.add('visible');
}

function closeHelpModal() {
  const overlay = document.getElementById('help-modal-overlay');
  if (overlay) {
    overlay.classList.remove('visible');
  }
  try {
    localStorage.setItem(HELP_SEEN_KEY, 'true');
  } catch (e) { /* localStorage may be disabled */ }
}

function shouldShowHelpModal() {
  // Don't show in standalone mode
  if (isStandaloneMode()) return false;

  // If URL has ?s parameter, mark as seen and don't show
  const params = new URLSearchParams(window.location.search);
  if (params.has('s')) {
    try {
      localStorage.setItem(HELP_SEEN_KEY, 'true');
    } catch (e) {}
    return false;
  }

  // Check if user has seen the modal before
  try {
    return localStorage.getItem(HELP_SEEN_KEY) !== 'true';
  } catch (e) {
    return false;
  }
}

function addHelpButton() {
  const actions = document.getElementById('nav-actions');
  if (!actions) return;

  const helpBtn = document.createElement('button');
  helpBtn.className = 'help-btn';
  helpBtn.textContent = '?';
  helpBtn.title = 'Help';
  helpBtn.onclick = () => openHelpModal();
  actions.appendChild(helpBtn);
}

function initHelpModal(activePageId) {
  addHelpButton();

  if (shouldShowHelpModal()) {
    // Small delay to let the page render first
    setTimeout(() => openHelpModal(activePageId), 300);
  }
}

// Export for use in pages
window.QuintNav = {
  init: initNav,
  addShareButton: addShareButton,
  initHelpModal: initHelpModal,
  openHelpModal: openHelpModal
};
