// A very small DOM, just enough to run site/js/app.js in Node with no dependencies.
// It is a sanity check. It does not do layout, CSS, or real focus behavior.

const VOID = new Set(["meta", "link", "br", "img", "input", "hr"]);
const ENT = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const decode = (s) => s.replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENT[e]);

class Node {
  constructor() { this.childNodes = []; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(child) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }
  removeChild(child) {
    const i = this.childNodes.indexOf(child);
    if (i < 0) throw new Error("removeChild: not a child");
    this.childNodes.splice(i, 1);
    child.parentNode = null;
    return child;
  }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) { this.childNodes = []; if (v !== "") this.appendChild(new Text(String(v))); }
}
export class Text extends Node {
  constructor(data) { super(); this.data = data; }
  get textContent() { return this.data; }
  set textContent(v) { this.data = String(v); }
}
export class Element extends Node {
  constructor(tag, doc) {
    super();
    this.tagName = tag.toLowerCase();
    this.ownerDocument = doc;
    this.attributes = new Map();
    this.listeners = {};
    this.disabled = false;
    this.value = "";
  }
  setAttribute(n, v) { this.attributes.set(n, String(v)); }
  getAttribute(n) { return this.attributes.has(n) ? this.attributes.get(n) : null; }
  removeAttribute(n) { this.attributes.delete(n); }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type) { if (!(type === "click" && this.disabled)) (this.listeners[type] || []).forEach((fn) => fn({ target: this })); }
  click() { this.dispatch("click"); }
  focus() { this.ownerDocument.activeElement = this; }
  scrollIntoView() {}
  *walk() { for (const c of this.childNodes) if (c instanceof Element) { yield c; yield* c.walk(); } }
  find(fn) { return [...this.walk()].filter(fn); }
  hasClass(c) { return (this.getAttribute("class") || "").split(/\s+/).includes(c); }
  // Text a person could see: skips anything inside a hidden ancestor.
  get visibleText() {
    if (this.attributes.has("hidden")) return "";
    return this.childNodes.map((c) => (c instanceof Element ? c.visibleText : c.textContent)).join(" ").replace(/\s+/g, " ").trim();
  }
}

export function parse(html) {
  const doc = new Element("#document", null);
  doc.ownerDocument = doc;
  doc.createElement = (t) => new Element(t, doc);
  doc.createTextNode = (t) => new Text(t);
  doc.getElementById = (id) => {
    const all = doc.find((e) => e.getAttribute("id") === id);
    if (all.length > 1) throw new Error(`duplicate id: ${id}`);
    return all[0] || null;
  };
  doc.querySelectorAll = (sel) => {
    if (!/^\.[\w-]+$/.test(sel)) throw new Error(`mini-dom only supports .class selectors, got ${sel}`);
    return doc.find((e) => e.hasClass(sel.slice(1)));
  };
  const stack = [doc];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-z][\w-]*)\s*>|<([a-z][\w-]*)((?:\s+[\w:-]+(?:\s*=\s*"[^"]*")?)*)\s*\/?>|([^<]+)/gi;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) {
      const open = stack.pop();
      if (open.tagName !== m[1].toLowerCase()) throw new Error(`mismatched </${m[1]}>, expected </${open.tagName}>`);
    } else if (m[2]) {
      const node = doc.createElement(m[2]);
      for (const a of m[3].matchAll(/([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)) node.setAttribute(a[1], decode(a[2] ?? ""));
      stack[stack.length - 1].appendChild(node);
      if (!VOID.has(node.tagName)) stack.push(node);
    } else if (m[4]) {
      stack[stack.length - 1].appendChild(new Text(decode(m[4])));
    }
  }
  if (stack.length !== 1) throw new Error(`unclosed <${stack[stack.length - 1].tagName}>`);
  return doc;
}
