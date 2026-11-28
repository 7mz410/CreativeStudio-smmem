#!/usr/bin/env node
// Lists hard-coded English UI text in src/components and src/app, and i18n keys
// used in code but missing from src/lib/i18n/{en,ar}.json. Exits 1 if any.
// Heuristic by design: a line with `// i18n-ignore` (or the line above it) is skipped.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
// Root layout holds SEO metadata and JSON-LD, which stay English on purpose.
const SKIP_FILES = new Set(["src/app/layout.tsx"]);
const SCAN_DIRS = ["src/components", "src/app"];
const KEY_DIRS = ["src/components", "src/app", "src/lib/i18n"];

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

const CODE_CHARS = /[=;{}<>()[\]$\\]|=>|&&|\|\|/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx$/.test(name) && !/\.test\.|\.spec\./.test(name)) out.push(p);
  }
  return out;
}

// Is the string literal user-visible English text (has a real English word, not all brand/format tokens)?
function isEnglishText(s) {
  // Code-ish tokens (identifiers, paths, env names, URLs, ALLCAPS) are never UI text.
  if (s.split(/\s+/).some((tok) => /[_\/?=#@{}()]/.test(tok) || /^[A-Z0-9]{2,}$/.test(tok) || /^\w+\.\w+/.test(tok))) return false;
  const words = s.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  const real = words.filter((w) => w.length >= 2 && !ALLOW.has(w));
  return real.length > 0 && !/^[\w.-]+\/[\w./-]+$/.test(s.trim()) && !/^[a-z]+(-[a-z]+)+$/.test(s.trim());
}

const findings = [];
const keysUsed = new Map(); // key -> first location

for (const dir of SCAN_DIRS) {
  for (const file of walk(join(ROOT, dir))) {
    const rel = relative(ROOT, file);
    if (SKIP_FILES.has(rel)) continue;
    const lines = readFileSync(file, "utf8").split("\n");
    let inBlock = false;
    lines.forEach((raw, i) => {
      // Skip block comments (/** ... */) entirely.
      const wasBlock = inBlock;
      if (raw.includes("/*") && !raw.includes("*/")) inBlock = true;
      if (inBlock && raw.includes("*/")) inBlock = false;
      if (wasBlock || /^\s*\*/.test(raw) || raw.includes("/*")) return;
      const ignored = /i18n-ignore/.test(raw) || (i > 0 && /i18n-ignore/.test(lines[i - 1]));
      if (ignored) return;
      const line = raw.replace(/\{\/\*.*?\*\/\}/g, "").replace(/^\s*\/\/.*$/, "");
      const where = `${rel}:${i + 1}`;
      const hits = new Set();

      // 1. JSX text nodes: >text< on one line
      for (const m of line.matchAll(/(?<!=)>([^<>{}]+)</g)) {
        const txt = m[1].trim();
        if (txt && !CODE_CHARS.test(txt) && isEnglishText(txt)) hits.add(txt);
      }
      // 1b. Text right after a self-closing icon: <Icon /> Sign out
      const afterIcon = line.match(/\/>\s+([A-Z][^<>{}]*?)\s*$/);
      if (afterIcon && !CODE_CHARS.test(afterIcon[1]) && isEnglishText(afterIcon[1].replace(/&amp;/g, "&"))) hits.add(afterIcon[1]);
      // 2. JSX text on its own line (multi-line element content)
      const own = line.trim();
      if (
        own &&
        /^[A-Za-z][A-Za-z0-9 ,’&…\-]*[.!?…]?$/.test(own) &&
        !own.endsWith(",") &&
        !/^[a-z]\w*,?$/.test(own) &&
        !(/^\w+,?$/.test(own) && (own.endsWith(",") || /[a-z][A-Z]/.test(own) || /^[A-Z][a-z]+[A-Z]/.test(own))) &&
        !/^(import|export|return|const|let|var|if|else|function|type|interface|case|default|void|throw|await|typeof|delete|yield|break|continue|catch|finally|while|switch)\b/.test(own) &&
        isEnglishText(own)
      ) {
        hits.add(own);
      }
      // 3. String props for user-visible attributes and object labels
      for (const m of line.matchAll(
        /\b(placeholder|title|aria-label|aria-description|alt|description|message|tooltip|caption|emptyText|helperText)\s*[=:]\s*(?:"([^"]*)"|'([^']*)')/g,
      )) {
        const s = m[2] ?? m[3] ?? "";
        if (isEnglishText(s)) hits.add(s);
      }
      // 3a. Template-literal attributes: aria-label={`Open ${x} templates`}
      for (const m of line.matchAll(/\b(placeholder|title|aria-label|alt)=\{`([^`]*)`\}/g)) {
        const body = m[2].replace(/\$\{[^{}]*\}/g, "{v}");
        if (isEnglishText(body)) hits.add(body);
      }
      // 3b. Ternary / fallback literals: cond ? 'Text' : ..., x || 'Text'
      for (const m of line.matchAll(/(\?\s*|:\s*|\|\|\s*)(['"])([A-Z][a-z]+(?: [A-Za-z’'.,!?…]+)*)\2/g)) {
        if (isEnglishText(m[3])) hits.add(m[3]);
      }
      // 4. Toast / alert / confirm literal messages
      for (const m of line.matchAll(/\b(toast\w*|alert|confirm)\(\s*(?:"([^"]*)"|'([^']*)'|`([^`$]*)`)/g)) {
        const s = m[2] ?? m[3] ?? m[4] ?? "";
        if (isEnglishText(s)) hits.add(s);
      }
      for (const h of hits) findings.push(`${where}  ${h.slice(0, 90)}`);
    });

    for (const m of lines.join("\n").matchAll(/\bt\(\s*(["'`])([^"'`$]+)\1/g)) {
      if (!keysUsed.has(m[2])) keysUsed.set(m[2], rel);
    }
  }
}

// Keys: collect from all scanned dirs including i18n, then check dictionaries.
for (const dir of KEY_DIRS) {
  for (const file of walk(join(ROOT, dir))) {
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/\bt\(\s*(["'`])([^"'`$]+)\1/g)) {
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

const ts = new Date().toISOString();
console.log(`check-i18n ${ts}`);
console.log(`hard-coded English: ${findings.length}`);
for (const f of findings) console.log(`  ${f}`);
console.log(`missing keys: ${missing.length}`);
for (const m of missing) console.log(`  ${m}`);
const ok = findings.length === 0 && missing.length === 0;
console.log(ok ? "PASS" : "FAIL");
process.exit(ok ? 0 : 1);
