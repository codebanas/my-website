import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STUDIO_COMPOSER_MS,studioResultsVisible,studioComposerFont} from "../ar-studio-composer.mjs";
const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
test("Vayn stays visible for normal, ready and typing; only open results hide him",()=>{
 assert.equal(STUDIO_COMPOSER_MS,280);
 assert.equal(studioResultsVisible(false,false),false);
 assert.equal(studioResultsVisible(true,false),false);
 assert.equal(studioResultsVisible(true,true),true);
 // Prior conversation remains intact but must not hide Vayn when closed.
 assert.equal(studioResultsVisible(false,true),false);
});
test("no pop, spin, shrink or animation gate remains; original rig is restored",()=>{
 const harness=read("../ar-harness.js"),css=read("../ar.module.css");
 assert.match(harness,/botAnchor.add\(heading\)/);
 assert.match(harness,/botRootRef.current.visible=!composerResultsRef.current/);
 assert.match(harness,/if\(composerResultsRef.current\)\{/);
 assert.doesNotMatch(harness,/composerPresentation|composerFurPopRef|composerMotionRef|composerVisualRef/);
 assert.match(css,/\.shell\[data-studio-results="true"\] \.arCanvas,[\s\S]*?opacity: 0;/);
 assert.match(css,/\.studioHeroTitle\[data-composer-results="true"\] \{ opacity: 0; \}/);
});
test("real results notify before paint and keep prior results on reopen",()=>{
 const home=read("../../home-page.js"),harness=read("../ar-harness.js");
 assert.match(home,/useLayoutEffect\(\(\) => \{\s*if \(studio\) onStudioState\?\.\(\{ typing: studioActive && commandFocused && commandTyping, results: showResults, focused: studioActive && commandFocused \}\)/);
 assert.match(harness,/data-studio-results=\{composerResults\}/);
 assert.match(harness,/composerResults=\{composerResults\}/);
 assert.match(harness,/aria-hidden=\{composerResults\}/);
});
test("Ask Vayn hides the home notice including in results without reserving its height",()=>{
 const harness=read("../ar-harness.js"),ar=read("../ar.module.css"),css=read("../../command.module.css");
 assert.ok(harness.includes('data-studio-composer={composerOpen}'));
 assert.ok(harness.includes('aria-hidden={composerOpen} className={styles.studioLegalNote}'));
 assert.ok(harness.includes("By continuing, you agree"));
 assert.ok(ar.includes('.shell[data-studio-composer="true"] .studioLegalNote { visibility: hidden; }'));
 assert.ok(!ar.includes(".studioLegalNote::after"));
 assert.ok(!css.includes("--studio-legal-height"));
 assert.ok(css.includes("--command-results-top: calc(24px + max(0px, env(safe-area-inset-top"));
 assert.match(css,/\.dock\[data-studio="true"\]\[data-results="true"\] \.results \{[^}]*overflow-y: auto; padding-block: var\(--command-results-top\)/);
});
test("single-row headings retain fluid hero sizes when they fit",()=>{
 const measure=(t,n)=>t.length*n*.6;
 assert.equal(studioComposerFont(343,50.7,measure),50.7);
 for(const w of [288,343,390,768,1600]){
  const font=studioComposerFont(w, w<768?64:160,measure);
  assert.equal(font%4,0);
  assert.ok(measure("I'M READY",font)<=w);
  assert.ok(measure("TYPING...",font)<=w);
 }
});
test("original composer is embedded with no duplicate nav and matched mobile gutters",()=>{
 const harness=read("../ar-harness.js"),home=read("../../home-page.js"),css=read("../../command.module.css");
 assert.match(harness,/<HomePage studio studioActive=\{composerOpen\}/);
 assert.match(harness,/if\(composerGateRef.current\)return/);
 assert.match(home,/\{!studio && <Navigation/);
 assert.match(home,/onStudioState\?\.\(\{ typing: studioActive && commandFocused && commandTyping/);
 assert.match(css,/\.dock\[data-studio="true"\] \{[\s\S]*?width: calc\(100% - 32px\)/);
});
