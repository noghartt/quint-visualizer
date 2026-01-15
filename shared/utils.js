// Quint Visualizer - Shared Utilities

// LZ-String compression library (minified)
// https://github.com/pieroxy/lz-string
var LZString=function(){var r=String.fromCharCode,o="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$",n={};function e(r,o){if(!n[r]){n[r]={};for(var e=0;e<r.length;e++)n[r][r.charAt(e)]=e}return n[r][o]}var t={compressToEncodedURIComponent:function(r){return null==r?"":t._compress(r,6,function(r){return o.charAt(r)})},decompressFromEncodedURIComponent:function(r){return null==r?"":""==r?null:(r=r.replace(/ /g,"+"),t._decompress(r.length,32,function(n){return e(o,r.charAt(n))}))},_compress:function(o,n,e){if(null==o)return"";var t,i,s,u={},c={},a="",p="",h="",l=2,f=3,d=2,m=[],v=0,g=0;for(s=0;s<o.length;s+=1)if(a=o.charAt(s),Object.prototype.hasOwnProperty.call(u,a)||(u[a]=f++,c[a]=!0),p=h+a,Object.prototype.hasOwnProperty.call(u,p))h=p;else{if(Object.prototype.hasOwnProperty.call(c,h)){if(h.charCodeAt(0)<256){for(t=0;t<d;t++)v<<=1,g==n-1?(g=0,m.push(e(v)),v=0):g++;for(i=h.charCodeAt(0),t=0;t<8;t++)v=v<<1|1&i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i>>=1}else{for(i=1,t=0;t<d;t++)v=v<<1|i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i=0;for(i=h.charCodeAt(0),t=0;t<16;t++)v=v<<1|1&i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i>>=1}0==--l&&(l=Math.pow(2,d),d++),delete c[h]}else for(i=u[h],t=0;t<d;t++)v=v<<1|1&i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i>>=1;0==--l&&(l=Math.pow(2,d),d++),u[p]=f++,h=String(a)}if(""!==h){if(Object.prototype.hasOwnProperty.call(c,h)){if(h.charCodeAt(0)<256){for(t=0;t<d;t++)v<<=1,g==n-1?(g=0,m.push(e(v)),v=0):g++;for(i=h.charCodeAt(0),t=0;t<8;t++)v=v<<1|1&i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i>>=1}else{for(i=1,t=0;t<d;t++)v=v<<1|i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i=0;for(i=h.charCodeAt(0),t=0;t<16;t++)v=v<<1|1&i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i>>=1}0==--l&&(l=Math.pow(2,d),d++),delete c[h]}else for(i=u[h],t=0;t<d;t++)v=v<<1|1&i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i>>=1;0==--l&&(l=Math.pow(2,d),d++)}for(i=2,t=0;t<d;t++)v=v<<1|1&i,g==n-1?(g=0,m.push(e(v)),v=0):g++,i>>=1;for(;;){if(v<<=1,g==n-1){m.push(e(v));break}g++}return m.join("")},_decompress:function(o,n,e){var t,i,s,u,c,a,p,h=[],l=4,f=4,d=3,m="",v=[],g={val:e(0),position:n,index:1};for(t=0;t<3;t+=1)h[t]=t;for(s=0,c=Math.pow(2,2),a=1;a!=c;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*a,a<<=1;switch(s){case 0:for(s=0,c=Math.pow(2,8),a=1;a!=c;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*a,a<<=1;p=r(s);break;case 1:for(s=0,c=Math.pow(2,16),a=1;a!=c;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*a,a<<=1;p=r(s);break;case 2:return""}for(h[3]=p,i=p,v.push(p);;){if(g.index>o)return"";for(s=0,c=Math.pow(2,d),a=1;a!=c;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*a,a<<=1;switch(p=s){case 0:for(s=0,c=Math.pow(2,8),a=1;a!=c;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*a,a<<=1;h[f++]=r(s),p=f-1,l--;break;case 1:for(s=0,c=Math.pow(2,16),a=1;a!=c;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*a,a<<=1;h[f++]=r(s),p=f-1,l--;break;case 2:return v.join("")}if(0==l&&(l=Math.pow(2,d),d++),h[p])m=h[p];else{if(p!==f)return null;m=i+i.charAt(0)}v.push(m),h[f++]=i+m.charAt(0),i=m,0==--l&&(l=Math.pow(2,d),d++)}}};return t}();

// Utility functions
const QuintUtils = {
  // Compress JSON data to URL-safe string
  compress(data) {
    const json = typeof data === 'string' ? data : JSON.stringify(data);
    return LZString.compressToEncodedURIComponent(json);
  },

  // Decompress URL-safe string to JSON
  decompress(compressed) {
    const json = LZString.decompressFromEncodedURIComponent(compressed);
    return json ? JSON.parse(json) : null;
  },

  LOCAL_PREFIX: 'local:',

  // Get data from URL query param (?s= with optional local: prefix)
  getDataFromURL() {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('s');

    // Check for local compressed data (?s=local:...)
    if (s && s.startsWith(this.LOCAL_PREFIX)) {
      try {
        const compressed = s.slice(this.LOCAL_PREFIX.length);
        return this.decompress(compressed);
      } catch (err) {
        console.error('Failed to decompress local data:', err);
      }
    }

    // Check for preloaded data (set by server when using ?s=<kv-id>)
    if (window.__PRELOADED_DATA__) {
      try {
        return this.decompress(window.__PRELOADED_DATA__);
      } catch (err) {
        console.error('Failed to decompress preloaded data:', err);
      }
    }

    return null;
  },

  // Create short URL via API
  async createShortURL(data) {
    try {
      const response = await fetch('/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create short URL');
      return await response.json();
    } catch (err) {
      console.error('Failed to create short URL:', err);
      return null;
    }
  },

  // Check if URL already has a KV ID (not local)
  hasKVId() {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('s');
    return s && !s.startsWith(this.LOCAL_PREFIX);
  },

  // Update URL with short ID (async)
  async updateURL(data) {
    // Skip if we already have a KV ID - no need to re-store
    if (this.hasKVId()) {
      return null;
    }

    const result = await this.createShortURL(data);
    if (result && result.s) {
      const url = new URL(window.location.href);
      url.searchParams.set('s', result.s);
      window.history.replaceState({}, '', url);
      return result;
    }
    // Don't fallback to local mode in browser - just leave URL as-is
    return null;
  },

  // Detect Quint output format
  detectFormat(data) {
    if (!data || typeof data !== 'object') return 'unknown';

    // ITF format
    if (data['#meta']?.format === 'ITF') return 'itf';

    // Stage-based format detection
    if (data.stage) {
      switch (data.stage) {
        case 'parsing': return 'parse';
        case 'compiling': return 'compile';
        case 'testing': return 'test';
        case 'verifying': return 'verify';
      }
    }

    // Raw Quint AST (trace format)
    if (data.trace && Array.isArray(data.trace)) return 'trace';

    // Has modules array (could be any stage)
    if (data.modules && Array.isArray(data.modules)) return 'quint-ast';

    return 'unknown';
  },

  // Map format to page (mirrors server-side getPageForFormat)
  getPageForFormat(format) {
    switch (format) {
      case 'itf':
      case 'trace':
        return 'simulate';
      case 'parse':
      case 'quint-ast':
        return 'parse';
      case 'compile':
        return 'compile';
      case 'test':
        return 'test';
      case 'verify':
        return 'verify';
      default:
        return 'simulate';
    }
  },

  // Create file input handler
  createFileHandler(callback) {
    return (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = JSON.parse(e.target.result);
            callback(data);
          } catch (err) {
            console.error('Failed to parse JSON:', err);
            alert('Failed to parse JSON file');
          }
        };
        reader.readAsText(file);
      }
    };
  },

  // Create multi-file input handler
  createMultiFileHandler(callback) {
    return async (event) => {
      const files = Array.from(event.target.files);
      if (files.length === 0) return;

      const items = [];
      const errors = [];

      for (const file of files) {
        try {
          const text = await file.text();
          const data = JSON.parse(text);
          items.push({
            data,
            name: file.name,
            format: this.detectFormat(data)
          });
        } catch (err) {
          errors.push({ file: file.name, error: err.message });
        }
      }

      if (errors.length > 0) {
        console.error('Failed to parse some files:', errors);
      }

      if (items.length > 0) {
        callback(items, errors);
      } else {
        alert('No valid JSON files found');
      }
    };
  },

  // Create short URL for multiple items
  async createMultiShortURL(items) {
    try {
      const response = await fetch('/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map(item => ({
            data: item.data,
            name: item.name
          }))
        })
      });
      if (!response.ok) throw new Error('Failed to create short URL');
      return await response.json();
    } catch (err) {
      console.error('Failed to create multi short URL:', err);
      return null;
    }
  },

  // Check if current URL has macro context
  getMacroContext() {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('s');
    const i = params.get('i');

    if (!s) return null;

    const isMacro = s.startsWith('m_') || s.startsWith('local:m:');
    return isMacro ? {
      macroId: s,
      itemIndex: i !== null ? parseInt(i, 10) : null
    } : null;
  },

  // Format type annotation to string
  formatType(typeAnnotation) {
    if (!typeAnnotation) return '';

    const format = (t) => {
      if (!t || typeof t !== 'object') return String(t || '');

      switch (t.kind) {
        case 'int': return 'int';
        case 'str': return 'str';
        case 'bool': return 'bool';
        case 'fun':
          return `${format(t.arg)} -> ${format(t.res)}`;
        case 'set':
          return `Set[${format(t.elem)}]`;
        case 'list':
          return `List[${format(t.elem)}]`;
        case 'tup':
          return `(${(t.fields || t.elems || []).map(format).join(', ')})`;
        case 'rec':
          const fields = t.fields || {};
          const fieldStrs = Object.entries(fields).map(([k, v]) => `${k}: ${format(v)}`);
          return `{ ${fieldStrs.join(', ')} }`;
        case 'oper':
          const args = (t.args || []).map(format).join(', ');
          return `(${args}) => ${format(t.res)}`;
        default:
          return t.kind || '';
      }
    };

    return format(typeAnnotation.type || typeAnnotation);
  },

  // Get qualifier display info
  getQualifierInfo(qualifier) {
    const info = {
      pureval: { label: 'pure val', color: 'green', badge: 'badge-green' },
      puredef: { label: 'pure def', color: 'green', badge: 'badge-green' },
      val: { label: 'val', color: 'orange', badge: 'badge-orange' },
      def: { label: 'def', color: 'blue', badge: 'badge-blue' },
      action: { label: 'action', color: 'purple', badge: 'badge-purple' },
      nondet: { label: 'nondet', color: 'yellow', badge: 'badge-yellow' },
      temporal: { label: 'temporal', color: 'pink', badge: 'badge-purple' },
      run: { label: 'run', color: 'blue', badge: 'badge-blue' }
    };
    return info[qualifier] || { label: qualifier || 'def', color: 'gray', badge: 'badge-gray' };
  },

  // Format effect to string
  formatEffect(effect) {
    if (!effect) return '';

    const formatEntity = (e) => {
      if (!e) return '';
      if (e.kind === 'concrete' && e.stateVariables) {
        return e.stateVariables.map(v => v.name).join(', ');
      }
      if (e.kind === 'variable') return e.name;
      if (e.kind === 'union' && e.entities) {
        return e.entities.map(formatEntity).filter(Boolean).join(' | ');
      }
      return '';
    };

    const formatComponent = (c) => {
      if (!c) return '';
      const entity = formatEntity(c.entity);
      if (!entity) return '';
      return `${c.kind}(${entity})`;
    };

    if (effect.kind === 'concrete' && effect.components) {
      return effect.components.map(formatComponent).filter(Boolean).join(', ');
    }
    if (effect.kind === 'arrow') {
      return '(...) => ...';
    }

    return '';
  },

  // Color palette for actions
  ACTION_COLORS: {
    init: '#58a6ff',
    deposit: '#3fb950',
    withdraw: '#f85149'
  },
  DEFAULT_COLORS: ['#a371f7', '#f0883e', '#39d353', '#db61a2', '#768390'],

  getActionColor(action, isInitial = false, isViolation = false) {
    if (isViolation) return '#f85149';
    if (isInitial) return '#58a6ff';
    if (!action) return '#8b949e';

    if (!this.ACTION_COLORS[action]) {
      const idx = Object.keys(this.ACTION_COLORS).length - 3; // Subtract predefined
      this.ACTION_COLORS[action] = this.DEFAULT_COLORS[idx % this.DEFAULT_COLORS.length];
    }
    return this.ACTION_COLORS[action];
  }
};

// Export for use in pages
window.QuintUtils = QuintUtils;
window.LZString = LZString;
