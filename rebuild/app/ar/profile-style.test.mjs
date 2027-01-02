import test from "node:test";
import assert from "node:assert/strict";
import { savePricingStyle } from "./pricing-style.mjs";
import { saveProfileStyle, readProfileStyle, pickFaces } from "./profile-style.mjs";

function storage() {
  const values = new Map();
  return { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v) };
}

test("checkout freezes only the selected material and plan per profile", () => {
  globalThis.window = { sessionStorage: storage(), localStorage: storage() };
  try {
    const style = { colorA:"#135791", colorB:"#abcdef", angle:90, midpoint:45, gradientStyle:"plaid" };
    savePricingStyle({...style, extra:"excluded"});
    saveProfileStyle("A7K9M2","plus");
    savePricingStyle({...style,colorA:"#000000"});
    saveProfileStyle("ABC345","pro");
    assert.deepEqual(readProfileStyle("A7K9M2"), {...style,plan:"plus"});
    assert.equal(readProfileStyle("ABC345").colorA,"#000000");
    assert.equal(readProfileStyle("OTHER1"),null);
  } finally { delete globalThis.window; }
});

test("three distinct emotions change on refresh even with repeated random values", () => {
  const session = storage();
  const first = pickFaces(()=>0,session);
  const next = pickFaces(()=>0,session);
  assert.equal(new Set([...first,...next]).size,6);
});

test("storage disabled still permits profile navigation and emotions", () => {
  const blocked = { getItem(){throw Error()}, setItem(){throw Error()} };
  saveProfileStyle("XYZ123","free",undefined,blocked);
  assert.equal(readProfileStyle("XYZ123",blocked).plan,"free");
  assert.equal(new Set(pickFaces(Math.random,blocked)).size,3);
});
