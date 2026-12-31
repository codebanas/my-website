import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {test} from "node:test";
const source=readFileSync(new URL("../../account-sheet.js",import.meta.url),"utf8");
const code=source.slice(source.indexOf("const faceEvent="),source.indexOf("export function AccountFacePicker")).replace("export function","function");
test("account face is scoped to current login and late loads cannot undo sign-out",async()=>{
  const events=new EventTarget(),storage=new Map(),calls=[];
  const api=new Function("window","localStorage","fetch","authUrl","publicKey","sessionKey",code+";return {watchAccountFace,faceRequest,notifyFace}");
  const {watchAccountFace,faceRequest,notifyFace}=api(events,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    (url,options)=>new Promise(resolve=>calls.push({url,options,resolve})),"https://example.invalid/auth/v1","public","session");
  const tick=()=>new Promise(r=>setImmediate(r));
  let face;const stop=watchAccountFace(v=>face=v);
  await tick();assert.equal(face,"");assert.equal(calls.length,0);
  storage.set("session",JSON.stringify({access_token:"one",refresh_token:"r",expires_at:Date.now()+60000}));
  notifyFace();await tick();assert.equal(calls[0].options.headers.Authorization,"Bearer one");
  calls[0].resolve({ok:true,json:()=>[{photo:"mine"}]});await tick();assert.equal(face,"mine");
  await assert.rejects(faceRequest("POST","new","other"));
  assert.equal(calls.length,1);
  const save=faceRequest("POST","new","one");await tick();
  assert.deepEqual(JSON.parse(calls[1].options.body),{photo:"new"});
  calls[1].resolve({ok:true});await save;await tick();
  storage.delete("session");notifyFace();await tick();
  calls[2].resolve({ok:true,json:()=>[{photo:"new"}]});await tick();assert.equal(face,"");
  stop();
});
