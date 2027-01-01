import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLANS } from "./vayn-plans.mjs";

test("three distinct Vayn plans cover the same five categories", () => {
  assert.equal(PLANS.length, 3);
  assert.doesNotMatch(JSON.stringify(PLANS), /\d+\s*[×x]\s*\d+/i);
  assert.equal(new Set(PLANS.map(plan => plan.id)).size, 3);
  assert.equal(new Set(PLANS.map(plan => plan.name)).size, 3);
  for (const plan of PLANS) {
    assert.equal(plan.features.length, 5);
    for (const [index, pattern] of [/face|mood|skin/i, /voice/i, /note/i, /treat/i, /expire|sync|storage/i].entries()) {
      const value = typeof plan.features[index] === "object" ? `${plan.features[index].text}${plan.features[index].bold}` : plan.features[index];
      assert.match(value, pattern);
    }
  }
});

test("cards only show included features and preserve the swipe wrapper", () => {
  const page = readFileSync(new URL("./page.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("./pricing.module.css", import.meta.url), "utf8");
  assert.match(page, /<PlanCarousel names=/);
  assert.match(page, /<CheckIcon \/>/);
  assert.doesNotMatch(page + JSON.stringify(PLANS), /coming\s*soon|CrossIcon|template|auto-?play|120 seconds|unlimited saved notes|styled banner|webhook|custom reward|MCP/i);
  assert.doesNotMatch(css, /\.badge\b|\.iconCross|\.featureExcluded/);
});

test("the three published prices match the confirmed monthly rates", () => {
  assert.deepEqual(PLANS.map(({name,price,cadence})=>[name,price,cadence]), [
    ["Free","$0",null], ["Plus","$12","/month"], ["Pro","$25","/month"],
  ]);
});

test("paid buttons match their plan names", () => {
  for (const plan of PLANS.slice(1)) {
    assert.equal(plan.cta, `Get Banas ${plan.name}`);
    assert.equal(plan.id, plan.name.toLowerCase());
  }
});

test("paid cards carry the studio symbols and the carousel leaves room above", () => {
  const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
  const css = read("pricing.module.css");
  assert.ok(read("page.js").includes("data-plan={plan.id}"));
  assert.match(css, /data-plan="plus"[^{}]*\{[^}]*plus\.webp/);
  assert.match(css, /data-plan="pro"[^{}]*\{[^}]*crown\.webp/);
  assert.doesNotMatch(css, /data-plan="free"::before/);
  assert.match(css, /padding: 36px 24px 4px/);
});

test("pricing ticks use the muted neutral foreground in both themes", () => {
  const css = readFileSync(new URL("./pricing.module.css", import.meta.url), "utf8");
  assert.match(css, /\.iconCheck\s*\{[^}]*background-color:\s*color-mix\(in srgb, var\(--theme-foreground\) 55%, transparent\)/);
});

test("pricing uses the interaction label and reserves hero type for amounts", () => {
  const css = readFileSync(new URL("./pricing.module.css", import.meta.url), "utf8");
  const hero = readFileSync(new URL("./PricingHero.jsx", import.meta.url), "utf8");
  assert.ok(hero.includes('<span aria-hidden="true">/ </span>{HEADING_TEXT}'));
  assert.match(css, /\.hero\s*\{[^}]*text-align: left;[^}]*gap: 16px;/);
  assert.match(css, /\.heroTitle\s*\{[^}]*var\(--weight-medium\)[^}]*opacity: \.75/);
  assert.match(css, /\.price\s*\{[^}]*clamp\(56px, 7\.5vw, 144px\)[^}]*var\(--weight-bold\)[^}]*letter-spacing: -0\.045em/);
  assert.match(css, /\.price\s*\{[^}]*clamp\(44px, 13vw, 56px\)/);
  assert.match(css, /\.cadence\s*\{[^}]*font-size: var\(--font-size-16\)/);
});
