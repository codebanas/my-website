import assert from "node:assert/strict";
import fs from "node:fs";
import * as THREE from "three";
import {readSystemAppearance,watchSystemAppearance} from "../system-appearance.mjs";
import {createMobileRobotLook} from "../ar/ar-mobile-realism.mjs";
import {createDesktopEnvironment} from "../ar/ar-desktop-preview.mjs";
for (const modern of [true,false]) {
  let listener, removed=false;
  const media={matches:false};
  media[modern?"addEventListener":"addListener"]=(...args)=>listener=args.at(-1);
  media[modern?"removeEventListener":"removeListener"]=(...args)=>{assert.equal(args.at(-1),listener);removed=true;};
  const win={matchMedia:()=>media,document:{documentElement:{}},getComputedStyle:()=>({getPropertyValue:k=>k==="--neutral-white"?" #FAFAFA ":" #000000 "})};
  const received=[];
  const off=watchSystemAppearance(value=>received.push(value),win);
  assert.deepEqual(received[0],{mode:"dark",background:"#000000",foreground:"#FAFAFA"});
  media.matches=true;listener();assert.deepEqual(received[1],{mode:"light",background:"#FAFAFA",foreground:"#000000"});
  media.matches=false;listener();assert.deepEqual(received[2],received[0]);off();assert.ok(removed);
}
const dark=readSystemAppearance(undefined),light={mode:"light",background:"#FAFAFA",foreground:"#000000"};
for(const contactShadows of [true,false]){
  const scene=new THREE.Scene(), group=new THREE.Group(),floor=createDesktopEnvironment(scene,dark.background);
  const make=(name,color)=>{const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.35});mat.name=name;group.add(new THREE.Mesh(new THREE.BoxGeometry(),mat));return mat;};
  const eye=make("Robot_EyeGlow",0xffffff),visor=make("Robot_VisorBlack",0x222222),fur=make("Robot_Red",0xa84032);
  const look=createMobileRobotLook({scene,reflection:false,contactShadows});
  look.setTheme(dark);look.bind(group,group);assert.equal(eye.color.getHexString(),"fafafa");assert.equal(visor.color.getHexString(),"000000");
  look.setTheme(light);
  for(let i=0;i<60;i++)look.update(.1,{placed:false});
  assert.equal(eye.color.getHexString(),"000000");assert.equal(eye.emissiveIntensity,0);assert.equal(visor.color.getHexString(),"fafafa");assert.equal(fur.color.getHexString(),"a84032");
  assert.equal(look.shadows.length,contactShadows?3:0);assert.ok(Math.abs(look.lights.key.intensity-(contactShadows?1.8:1.15))<.001);
  look.setTheme(dark);
  for(let i=0;i<60;i++)look.update(.1,{placed:false});
  assert.ok(Math.abs(look.lights.key.intensity-1.8)<.001);assert.equal(eye.emissive.getHexString(),"fafafa");look.dispose();
}
const css=fs.readFileSync(new URL("../globals.css",import.meta.url),"utf8");
assert.match(css,/prefers-color-scheme: light/);assert.match(css,/--theme-background: var\(--neutral-white\)/);assert.match(css,/--theme-foreground: var\(--neutral-black\)/);
console.log("PASS system dark/light changes, older Safari listener, token bridge, Vayn eye/visor, fur unchanged, studio illumination, AR shadows");
