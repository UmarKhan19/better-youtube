import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const read = (relative) => readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");
const popupHtml = read("popup/index.html");
const popupCss = read("popup/style.css");
const popupJs = read("popup/settings.js");
const contentJs = read("content/settings.js");
const manifest = JSON.parse(read("manifest.json"));

const switchTags = popupHtml.match(/<input\b[^>]*>/g) ?? [];
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]+)"`))?.[1];
const popupIds = switchTags.map((tag) => attr(tag, "id"));
const contentKeys = contentJs
  .match(/const settingKeys = \[([^\]]+)\]/s)[1]
  .match(/"([^"]+)"/g)
  .map((key) => JSON.parse(key));

test("popup switches and content setting keys stay in sync", () => {
  assert.deepEqual(popupIds, contentKeys);
});

test("every switch is labelled for assistive tech", () => {
  assert.ok(switchTags.length > 0);
  for (const tag of switchTags) {
    assert.equal(attr(tag, "role"), "switch", tag);
    const descriptionId = attr(tag, "aria-describedby");
    assert.ok(descriptionId, `missing aria-describedby: ${tag}`);
    assert.ok(popupHtml.includes(`id="${descriptionId}"`), `missing description: ${descriptionId}`);
  }
});

test("setting groups use fieldset and legend", () => {
  const fieldsets = popupHtml.match(/<fieldset\b/g) ?? [];
  const legends = popupHtml.match(/<legend>/g) ?? [];
  assert.ok(fieldsets.length > 0);
  assert.equal(fieldsets.length, legends.length);
});

test("popup version comes from the manifest, not hardcoded HTML", () => {
  assert.doesNotMatch(popupHtml, /id="ext-version">v/);
  assert.ok(popupJs.includes("getManifest().version"));
});

test("manifest references existing files", () => {
  const files = [
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
    manifest.action.default_popup,
    ...manifest.content_scripts.flatMap((script) => [...(script.css ?? []), ...(script.js ?? [])]),
  ];
  for (const file of files) {
    assert.ok(existsSync(fileURLToPath(new URL(`../${file}`, import.meta.url))), `missing file: ${file}`);
  }
});

test("manifest has a stable Firefox add-on id", () => {
  const gecko = manifest.browser_specific_settings?.gecko;
  assert.ok(gecko?.id, "browser_specific_settings.gecko.id is missing");
  // Firefox only accepts a braced GUID or an email-like id here.
  // A bare UUID makes Firefox reject the manifest as invalid.
  assert.match(
    gecko.id,
    /^(\{[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\}|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+)$/,
  );
  assert.ok(gecko.strict_min_version, "strict_min_version is missing");
});

test("popup transitions use shared motion tokens, not hardcoded values", () => {
  assert.match(popupCss, /--duration-quick:\s*150ms;/);
  assert.match(popupCss, /--ease-smooth-out:\s*cubic-bezier\(0\.22, 1, 0\.36, 1\);/);
  assert.match(popupCss, /--scale-medium:\s*0\.97;/);
  assert.doesNotMatch(popupCss, /var\(--ease-out\)/);
  const declarations = (popupCss.match(/transition:[^;]+;/g) ?? []).filter((d) => !d.includes("none"));
  assert.ok(declarations.length >= 4, "expected animated transitions in popup CSS");
  for (const declaration of declarations) {
    assert.match(declaration, /var\(--duration-quick\)/, declaration);
    assert.match(declaration, /var\(--ease-smooth-out\)/, declaration);
    assert.doesNotMatch(declaration, /\d+ms/, declaration);
    assert.doesNotMatch(declaration, /(?<![-\w])ease(?![-\w])/, declaration);
  }
});

test("footer button transition covers its confirming state colours", () => {
  const block = [...popupCss.matchAll(/#footer button \{([^}]+)\}/g)].map((m) => m[1]).find((b) => b.includes("transform var")) ?? "";
  assert.match(block, /border-color var\(--duration-quick\)/);
  assert.match(block, /color var\(--duration-quick\)/);
  assert.ok(popupCss.includes("scale(var(--scale-medium))"));
});

test("hover background eases from the :enabled rules it is built on", () => {
  const labelBlock = popupCss.match(/\.setting-container > label:has\(:enabled\) \{([^}]+)\}/)?.[1] ?? "";
  const buttonBlock = popupCss.match(/#footer button:enabled \{([^}]+)\}/)?.[1] ?? "";
  assert.match(labelBlock, /transition:[^;]*background-color var\(--duration-quick\) var\(--ease-smooth-out\)/);
  assert.match(buttonBlock, /transition:[^;]*background-color var\(--duration-quick\) var\(--ease-smooth-out\)/);
});

test("reduced-motion guard disables every popup transition", () => {
  const start = popupCss.indexOf("@media (prefers-reduced-motion: reduce)");
  assert.ok(start >= 0, "missing reduced-motion block");
  const block = popupCss.slice(start, popupCss.indexOf("@media (forced-colors: active)", start));
  for (const selector of [".setting-container > label", ".setting-container input", ".setting-container input::after", "#footer button"]) {
    assert.ok(block.includes(selector), `reduced-motion block missing ${selector}`);
  }
  assert.ok(block.includes("transition: none !important"));
  assert.ok(block.includes("transform: none"));
});

test("active count reserves its full width so the footer text does not jump", () => {
  // Two digit slots for the 10-switch maximum: "features active" starts at
  // the same x at 9 and at 10, and the invisible plural "s" holds "active"
  // in place at 1.
  assert.match(popupCss, /#active-count \{[^}]*min-width:\s*2ch;/s);
  assert.match(popupCss, /#active-features\.is-singular #active-plural-s \{[^}]*visibility:\s*hidden;/);
  assert.ok(popupHtml.includes('id="active-count"'));
  assert.ok(popupHtml.includes('id="active-plural-s"'));
  assert.ok(popupJs.includes('classList.toggle("is-singular", count === 1)'));
});

test("initial switch states are applied without animating", () => {
  assert.match(popupCss, /body:not\(\.is-ready\)[^{]*\{[^}]*transition:\s*none;/);
  assert.ok(popupJs.includes('classList.remove("is-ready")'));
  assert.ok(popupJs.includes("void document.body.offsetWidth"));
  assert.ok(popupJs.includes('classList.add("is-ready")'));
});
