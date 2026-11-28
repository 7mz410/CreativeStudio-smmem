#!/usr/bin/env node
// Lists hard-coded English UI text in src/** (.ts and .tsx), and i18n keys
// used in code but missing from src/lib/i18n/{en,ar}.json. Exits 1 if any.
// Uses the TypeScript parser so multi-line JSX text and strings in .ts files are seen.
// Heuristic by design. Skipped on purpose:
//   - a line with `// i18n-ignore` (or the line above it)
//   - entries in scripts/i18n-allowlist.txt: "exact text" or "path:exact text"
//   - src/app/layout.tsx (SEO metadata and JSON-LD stay English on purpose)
//   - src/lib/templates and src/lib/fonts (template and font data, not UI), tests
//   - Error messages, console calls, imports, and class-name strings (not UI)
import ts from "typescript";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SKIP_FILES = new Set(["src/app/layout.tsx"]);
const SCAN_DIRS = ["src/components", "src/app", "src/hooks", "src/lib"];
// API routes, agent/MCP/AI prompts and plugin runtime are server or model facing, not UI.
const SKIP_DIRS = new Set(["node_modules", "templates", "fonts", "i18n", "api", "agent", "mcp", "ai", "design-agent", "design-spec", "design-engine", "plugins"]);
const KEY_DIRS = ["src/components", "src/app", "src/hooks", "src/lib"];

// Brand and format names that stay in Latin in every locale.
const ALLOW = new Set(
  (
    "Canvix Smmem Canva PNG JPG JPEG WebP SVG PDF PPTX GIF MP4 WebM MCP API URL AI OK ID ID's Google Stripe " +
    "Docker GitHub Discord Figma Chrome Safari Firefox Facebook Instagram TikTok YouTube LinkedIn X " +
    "Twitter Pinterest Inter Poppins Open Sans Ctrl Cmd Esc Enter Shift Alt Tab Del Backspace Delete " +
    "px pt em rem HEX RGB CMYK DPI MB KB GB JSON CSV XML HTML CSS JS TS SQL UUID OAuth Apple Windows " +
    "macOS Linux iOS Android TestFlight Play App Store Slack Notion Zapier n8n OpenAI Gemini Claude " +
    "Anthropic Kling Veo fal Remotion Lottie Canvas Preview Markdown Unicode Emoji Dropbox Gmail Cloudflare"
  ).split(/\s+/),
);

// Props and object keys whose string value is shown to the user.
const UI_PROPS = new Set([
  "placeholder", "title", "aria-label", "aria-description", "alt", "label", "description", "message",
  "tooltip", "caption", "emptyText", "helperText", "hint", "subtitle", "heading", "buttonLabel",
  "successMessage", "errorMessage",
]);
const TOAST_CALLEE = /^(?:[\w$.]+\.)?(toast\w*|alert|confirm)(\.\w+)?$/;

const allowFile = join(ROOT, "scripts/i18n-allowlist.txt");
const allow = new Set(
  readFileSync(allowFile, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#")),
);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(p, out);
    } else if (/\.tsx?$/.test(name) && !/\.test\.|\.spec\.|\.d\.ts$/.test(name)) out.push(p);
  }
  return out;
}

// Is the string user-visible English text (a real English word, not only brand/format/code tokens)?
function isEnglishText(s) {
  const t = s.trim();
  if (!t) return false;
  // Code-ish tokens (identifiers, paths, env names, URLs, ALLCAPS) are never UI text.
  if (t.split(/\s+/).some((tok) => /[_\/=#@{}]|\w\(/.test(tok) || /^\w+\.\w+/.test(tok))) return false;
  if (!/\s/.test(t) && /^[A-Z0-9]{2,}$/.test(t)) return false;
  // Single lowercase/hyphenated tokens and class names (bg-red-500) are code, not sentences.
  // Tailwind-style class lists (h-14 items-center px-1) are code.
  if (t.split(/\s+/).every((tok) => /^[a-z0-9:\[\]\/!.-]+$/.test(tok)) && /[-\d]/.test(t)) return false;
  if (!/\s/.test(t) && (/[-\d]/.test(t) || /^[a-z]+$/.test(t))) return false;
  if (/[<>{}[\]$\\]|=>|&&|\|\|/.test(t)) return false;
  const words = t.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  const real = words.filter((w) => w.length >= 2 && !ALLOW.has(w));
  return real.length > 0;
}

const findings = [];
const keysUsed = new Map(); // key -> first location

function report(rel, sf, node, text, manual = false) {
  text = text.replace(/\s+/g, " ").trim();
  manual = manual || text.includes("{v}");
  const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  const lines = sf.text.split("\n");
  const ignored = /i18n-ignore/.test(lines[line]) || (line > 0 && /i18n-ignore/.test(lines[line - 1]));
  if (ignored || allow.has(text) || allow.has(`${rel}:${text}`)) return;
  findings.push({ file: rel, line: line + 1, text: text.replace(/\s+/g, " "), manual });
}

// String value of a node if it is a plain or template literal with no code in it.
function literalText(n) {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => "{v}" + s.literal.text).join("");
  if (ts.isJsxExpression(n) && n.expression) return literalText(n.expression);
  return null;
}

function inCodeOnlyContext(n) {
  for (let p = n.parent; p; p = p.parent) {
    if (ts.isThrowStatement(p)) return true;
    if (ts.isNewExpression(p) && /^Error$|Error$/.test(p.expression.getText())) return true;
    if (ts.isCallExpression(p) && /^console\./.test(p.expression.getText())) return true;
    if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return true;
    if (ts.isFunctionLike(p) || ts.isSourceFile(p)) return false;
  }
  return false;
}

for (const dir of SCAN_DIRS) {
  for (const file of walk(join(ROOT, dir))) {
    const rel = relative(ROOT, file);
    const text = readFileSync(file, "utf8");
    const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    if (!SKIP_FILES.has(rel)) {
      const visit = (n) => {
        // 1. JSX text, including multi-line element content.
        if (ts.isJsxText(n)) {
          const s = n.getText(sf).replace(/&amp;/g, "&").replace(/&[a-z]+;/gi, " ").trim();
          if (s && isEnglishText(s)) report(rel, sf, n, s, n.parent.children.filter((c) => !(ts.isJsxText(c) && !c.getText(sf).trim())).length > 1);
        }
        // 2. String props for user-visible attributes (JSX and object literals).
        if (ts.isJsxAttribute(n) && UI_PROPS.has(n.name.getText(sf))) {
          const s = n.initializer && literalText(n.initializer);
          if (s && isEnglishText(s)) report(rel, sf, n.initializer, s);
        }
        if (ts.isPropertyAssignment(n) && UI_PROPS.has(n.name.getText(sf).replace(/['"]/g, ""))) {
          const s = literalText(n.initializer);
          if (s && isEnglishText(s) && !inCodeOnlyContext(n)) report(rel, sf, n.initializer, s);
        }
        // 3. Toast / alert / confirm messages.
        if (ts.isCallExpression(n) && TOAST_CALLEE.test(n.expression.getText(sf)) && n.arguments[0]) {
          const s = literalText(n.arguments[0]);
          if (s && isEnglishText(s)) report(rel, sf, n.arguments[0], s);
        }
        // 4. Ternary and fallback literals that look like sentences or Titlecase labels.
        if (
          (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) &&
          (ts.isConditionalExpression(n.parent) || (ts.isBinaryExpression(n.parent) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(n.parent.operatorToken.kind)))
        ) {
          const s = n.text;
          if ((/\s/.test(s) || /^[A-Z][a-z]+$/.test(s)) && isEnglishText(s) && !inCodeOnlyContext(n)) report(rel, sf, n, s);
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
    }
  }
}

// Keys: collect t("key") from all scanned dirs including i18n.
for (const dir of [...KEY_DIRS, "src/lib/i18n"]) {
  const files = dir === "src/lib/i18n" ? walk(join(ROOT, dir)) : walk(join(ROOT, dir));
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/\bt\(\s*(["'`])([^"'`$]+)\1/g)) {
      if (!keysUsed.has(m[2])) keysUsed.set(m[2], relative(ROOT, file));
    }
  }
}

const dictPaths = ["src/lib/i18n/en.json", "src/lib/i18n/ar.json"];
const dicts = dictPaths.map((p) => ({ p, d: JSON.parse(readFileSync(join(ROOT, p), "utf8")) }));
const missing = [];
for (const [key, where] of keysUsed) {
  for (const { p, d } of dicts) {
    if (!(key in d)) missing.push(`${p}  missing "${key}" (used in ${where})`);
  }
}

console.log(`check-i18n ${new Date().toISOString()}`);
console.log(`hard-coded English: ${findings.length}`);
for (const f of findings) console.log(`  ${f.file}:${f.line}  ${f.text.slice(0, 90)}`);
if (process.argv.includes("--json")) {
  const out = process.argv[process.argv.indexOf("--json") + 1];
  writeFileSync(out, JSON.stringify(findings, null, 1));
}
console.log(`missing keys: ${missing.length}`);
for (const m of missing) console.log(`  ${m}`);
const ok = findings.length === 0 && missing.length === 0;
console.log(ok ? "PASS" : "FAIL");
process.exit(ok ? 0 : 1);
