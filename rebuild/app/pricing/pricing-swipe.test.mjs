import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {planProgress} from "./pricing-swipe.mjs";

test("scaling tracks both swipe directions and clamps bounce at either edge",()=>{
  for(const step of [280,350.5,452]){
    for(const i of [0,1,2]){
      const {active,scales}=planProgress(i*step,step,3);
      assert.equal(active,i);
      assert.deepEqual(scales,[0,1,2].map(j=>j===i?1:.95));
    }
    assert.deepEqual(planProgress(-40,step,3).scales,[1,.95,.95]);
    assert.deepEqual(planProgress(step*2+40,step,3).scales,[.95,.95,1]);
    assert.deepEqual(planProgress(step/2,step,3).scales,[.975,.975,.95]);
    assert.equal(planProgress(step*1.49,step,3).active,1);
    assert.equal(planProgress(step*1.51,step,3).active,2);
  }
});

test("one page per plan below the desktop breakpoint, with reduced motion and accessible controls",()=>{
  const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
  const css=read("pricing.module.css"),view=read("PlanCarousel.jsx");
  assert.match(css,/grid-template-columns: repeat\(3,/);
  assert.match(css,/@media \(max-width: 960px\)[\s\S]*scroll-snap-type: x mandatory/);
  assert.match(css,/scroll-snap-align: center/);
  assert.match(css,/prefers-reduced-motion: reduce[\s\S]*transform: none/);
  assert.match(view,/aria-current=/);
  assert.match(view,/ArrowLeft/);
  assert.match(view,/ArrowRight/);
  assert.match(view,/ResizeObserver/);
});
