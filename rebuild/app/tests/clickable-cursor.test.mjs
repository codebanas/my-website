import assert from "node:assert/strict";
import fs from "node:fs";
const app=new URL("../",import.meta.url);
const css=fs.readFileSync(new URL("globals.css",app),"utf8");
assert.match(css,/--cursor-clickable: url\("\/icons\/pointer\.png"\) 8 1, pointer;/);
assert.match(css,/:where\(a\[href\], button, summary[^\n]+:not\(:disabled, \[aria-disabled="true"\], \[inert\]\)/);
assert.match(css,/\[aria-disabled="true"\], \[inert\] \{ cursor: default; \}/);
const png=fs.readFileSync(new URL("../public/icons/pointer.png",app));
assert.equal(png.readUInt32BE(16),27);
assert.equal(png.readUInt32BE(20),32);
const svg=fs.readFileSync(new URL("../public/icons/pointer.svg",app),"utf8");
assert.match(svg,/viewBox="0 0 275\.895 325\.141"/);
for (const file of ["command.module.css","navigation.module.css","account-sheet.module.css","ar/ar.module.css","ar/ar-color-picker.module.css","vayn-viewer.module.css"]) {
 const styles=fs.readFileSync(new URL(file,app),"utf8");
 assert.match(styles,/cursor: var\(--cursor-clickable\)/);
 assert.doesNotMatch(styles,/cursor:\s*pointer\s*[;}]/);
}
console.log("PASS shared cursor asset, hotspot, enabled-control selectors, existing CSS callsites");
