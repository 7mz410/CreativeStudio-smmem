#!/usr/bin/env node
// Brand check: the visible app name is Smmem (صمّم), not Canvix.
// Scans text files under src/ and public/ for "Canvix" / "Canva" (the word,
// not "canvas"). Exits 1 on any hit. Skipped on purpose:
//   - comments (// ... , /* ... */, JSX {/* */}, lines starting with * )
//   - credit lines (the upstream author, MIT notice, upstream repo links)
//   - code identifiers that must stay: CANVIX_* env vars, canvix_* cookies and
//     DB names, canvix-* storage keys, canvix:* event names, legacy name in router, com.canvix.* plugin ids, canvixPluginApi /
//     engines.canvix, CanvixWordCloud globals, clipboard envelope tag 'canvix'
//   - src/lib/templates (template data)
//   - test files (*.test.* / *.spec.*): fixtures and mock hosts, not shipped UI
//   - public/funding.json and public/.well-known/ (upstream funding manifest)
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SCAN_DIRS = ["src", "public"];
const SKIP_DIRS = new Set(["node_modules", ".next", "templates"]);

const HIT = /\bcanvix\b|\bcanva\b/i;

// Lines that are credit or upstream references: allowed.
const CREDIT = /Ashiq|mir-ashiq|Hussain Mir|MIT|Built on Canvix/i;

// Code identifiers that must stay as they are.
const IDENTIFIERS = [
  /CANVIX_[A-Z0-9_]+/,
  /\bcanvix_[a-z0-9_]+/,
  /\bcanvix:[\w:-]*/,
  /com\.canvix[\w.*-]*/,
  /\bcanvix[A-Z]\w*/,
  /\bCanvix[A-Z]\w*/,
  /\.canvix\b/,
  /engines\.canvix/,
  /'canvix'|"canvix"/,
  /\bcanvix-[\w.-]+/,
  /\bcanvix\.[\w.-]+/,
  /x-canvix/,
  /cd canvix/,
  /canvix(?=[ |)])/,
];

function stripComments(line) {
  return line
    .replace(/\{\/\*.*?\*\/\}/g, "")
    .replace(/\/\*.*?\*\//g, "")
    .replace(/(^|\s)\/\/.*$/, "");
}

function isCommentLine(line) {
  return /^\s*(\/\/|\*|\/\*|\{\/\*|<!--|#\s)/.test(line);
}

function isText(buf) {
  return !buf.subarray(0, 8000).includes(0);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const hits = [];
for (const d of SCAN_DIRS) {
  for (const file of walk(join(ROOT, d))) {
    const rel = relative(ROOT, file);
    if (rel.startsWith("src/lib/templates")) continue;
    if (/\.(test|spec)\./.test(rel)) continue;
    if (rel === "public/funding.json" || rel.startsWith("public/.well-known/")) continue;
    const buf = readFileSync(file);
    if (!isText(buf)) continue;
    const lines = buf.toString("utf8").split("\n");
    lines.forEach((raw, i) => {
      if (isCommentLine(raw)) return;
      if (CREDIT.test(raw)) return;
      let line = stripComments(raw);
      if (!HIT.test(line)) return;
      for (const re of IDENTIFIERS) line = line.replace(new RegExp(re.source, "g"), "");
      if (HIT.test(line)) hits.push(`${rel}:${i + 1}: ${raw.trim().slice(0, 160)}`);
    });
  }
}

if (hits.length) {
  console.log(hits.join("\n"));
  console.log(`\ncheck-brand: ${hits.length} hit(s)`);
  process.exit(1);
}
console.log("check-brand: ok");
