// Minimal stand-in for the design canvas runtime, so the prototype runs as a plain web page.
// It supports what app.dc.html uses: {{ path }} lookups in text and attributes, <sc-if value>,
// <sc-for list as>, onClick / onChange handlers, and a Component class with setState + renderVals.
(function () {
  var tpl = document.getElementById('dc').content;
  var codeEl = tpl.querySelector('script[type="text/x-dc"]');
  var code = codeEl.textContent;
  codeEl.parentNode.removeChild(codeEl);
  var nodes = Array.prototype.slice.call(tpl.childNodes);
  var SVG = 'http://www.w3.org/2000/svg';
  var HOLE = /\{\{\s*([\w$.]+)\s*\}\}/g, ONLY = /^\s*\{\{\s*([\w$.]+)\s*\}\}\s*$/;
  var queued = false, comp, root;

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    Object.assign(this.state, typeof p === 'function' ? p(this.state) : p);
    if (!queued) { queued = true; Promise.resolve().then(render); }
  };

  function lookup(path, scope) {
    var parts = path.split('.'), v;
    for (var i = scope.length - 1; i >= 0; i--) { if (scope[i] && parts[0] in scope[i]) { v = scope[i][parts[0]]; break; } }
    for (var j = 1; j < parts.length && v != null; j++) v = v[parts[j]];
    return v;
  }
  function value(str, scope) {
    var m = str.match(ONLY);
    if (m) return lookup(m[1], scope);
    return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }

  function build(list, scope, ns, out) {
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.nodeType === 3) { out.push(document.createTextNode(n.data.indexOf('{{') < 0 ? n.data : String(value(n.data, scope) == null ? '' : value(n.data, scope)))); continue; }
      if (n.nodeType !== 1) continue;
      var tag = n.localName;
      if (tag === 'sc-if') { if (value(n.getAttribute('value') || '', scope)) build(n.childNodes, scope, ns, out); continue; }
      if (tag === 'sc-for') {
        var arr = value(n.getAttribute('list') || '', scope) || [], as = n.getAttribute('as') || 'item';
        for (var k = 0; k < arr.length; k++) { var s = {}; s[as] = arr[k]; build(n.childNodes, scope.concat([s]), ns, out); }
        continue;
      }
      var elNs = tag === 'svg' ? SVG : ns;
      var el = elNs ? document.createElementNS(elNs, tag) : document.createElement(tag);
      var h = {};
      for (var a = 0; a < n.attributes.length; a++) {
        var at = n.attributes[a], name = at.name, low = name.toLowerCase();
        if (low.indexOf('hint-') === 0) continue;
        if (low === 'onclick') { h.click = value(at.value, scope); continue; }
        if (low === 'onchange' || low === 'oninput') { h.input = value(at.value, scope); continue; }
        var v = value(at.value, scope);
        if (low === 'value' && !elNs) { el.__value = v; el.value = v == null ? '' : String(v); continue; }
        if (v === false || v == null) continue;
        el.setAttribute(name, v === true ? '' : String(v));
      }
      el.__h = h;
      var kids = [];
      build(n.childNodes, scope, elNs, kids);
      for (var c = 0; c < kids.length; c++) el.appendChild(kids[c]);
      out.push(el);
    }
    return out;
  }

  function patch(parent, kids) {
    var old = Array.prototype.slice.call(parent.childNodes);
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i], o = old[i];
      if (!o) { parent.appendChild(n); continue; }
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { parent.replaceChild(n, o); continue; }
      if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; continue; }
      var a, j;
      for (j = o.attributes.length - 1; j >= 0; j--) { a = o.attributes[j]; if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); }
      for (j = 0; j < n.attributes.length; j++) { a = n.attributes[j]; if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); }
      o.__h = n.__h;
      if ('__value' in n) { var v = n.__value == null ? '' : String(n.__value); if (o.value !== v) o.value = v; }
      patch(o, Array.prototype.slice.call(n.childNodes));
    }
    for (var k = old.length - 1; k >= kids.length; k--) parent.removeChild(old[k]);
  }

  var lastTab;
  function render() {
    queued = false;
    patch(root, build(nodes, [comp.renderVals()], null, []));
    // a new tab or screen starts at the top, as in a real app
    var tab = comp.state.tab, main = root.querySelector('main');
    if (main && lastTab !== undefined && tab !== lastTab) main.scrollTop = 0;
    lastTab = tab;
  }

  function handler(kind) {
    return function (e) {
      for (var t = e.target; t && t !== root; t = t.parentNode) {
        if (t.__h && typeof t.__h[kind] === 'function') { t.__h[kind](e); return; }
        if (kind === 'input') return;
      }
    };
  }

  var Component = new Function('DCLogic', code + '\nreturn Component;')(DCLogic);
  root = document.getElementById('root');
  root.addEventListener('click', handler('click'));
  root.addEventListener('input', handler('input'));
  comp = new Component({});
  render();
})();
