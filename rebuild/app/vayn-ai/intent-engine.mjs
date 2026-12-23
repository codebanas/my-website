// Local Codebanas intent classifier. No network, storage, or privileged actions.
import model from "./model.json" with { type: "json" };

const labels = Object.freeze({
  signup: "/getstarted",
  profile: "/p-e",
  payment: "/addpayment",
  plans: "/plans",
  help: "/help",
  apps: "inventory",
});
const unknown = (reason = "uncertain") => ({ kind: "clarify", reason });
const normalize = text => String(text ?? "").toLowerCase().trim().replace(/[’']/g, "");

const scopeWords = new Set([...model.scopeWords, ...("i me my you your we ours our it its the a an to for of in on from at with is are am be been do does did can could may would should will please pls plz wanna want need like just now today fresh new another r how what where this that these those all any some get let me about more much show little bit kinda ok okay yo hey hi").split(" ")]);
function nearWord(a, b) {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3 || Math.abs(a.length-b.length)>2) return false;
  const distance = Array.from({length:a.length+1},(_,i)=>[i]);
  for(let j=0;j<=b.length;j++) distance[0][j]=j;
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) {
    distance[i][j]=Math.min(distance[i-1][j]+1,distance[i][j-1]+1,distance[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) distance[i][j]=Math.min(distance[i][j],distance[i-2][j-2]+1);
  }
  return distance[a.length][b.length]<=(Math.max(a.length,b.length)>=6?2:1);
}
function isInScope(text) {
  if (/\b(?:netflix|amazon|apple|google|gmail|facebook|instagram|tiktok|chatgpt|claude|gemini|linux|windows|iphone|android|youtube|spotify|weather|homework|politics)\b/.test(text)) return false;
  return (text.match(/[a-z0-9]+/g)??[]).every(word => scopeWords.has(word) || [...scopeWords].some(known => nearWord(word,known)));
}

function features(text) {
  const words = text.match(/[a-z0-9]+/g) ?? [];
  const counts = new Map();
  const add = (k, n = 1) => counts.set(k, (counts.get(k) ?? 0) + n);
  for (const word of words) {
    add("w:" + word, 2);
    const padded = "^" + word + "$";
    for (const n of [2, 3, 4]) {
      for (let i = 0; i <= padded.length - n; i++) add("c:" + padded.slice(i, i + n));
    }
  }
  for (let i = 1; i < words.length; i++) add("b:" + words[i - 1] + "_" + words[i]);
  return counts;
}

export function predictIntent(input) {
  const text = normalize(input);
  if (!text || text.length > 160) return [];
  const counts = features(text);
  const scores = [...model.bias];
  let squared = 0;
  const active = [];
  for (const [key, count] of counts) {
    if (!Object.hasOwn(model.features, key)) continue;
    const f = model.features[key];
    const weight = (1 + Math.log(count)) * f[0];
    squared += weight * weight;
    active.push([weight, f]);
  }
  if (!squared) return [];
  const norm = Math.sqrt(squared);
  for (const [weight, f] of active) {
    for (let i = 0; i < scores.length; i++) scores[i] += weight * f[i+1] / norm;
  }
  const max = Math.max(...scores);
  const exp = scores.map(s => Math.exp(s - max));
  const total = exp.reduce((sum, s) => sum+s, 0);
  return model.classes.map((intent, i) => ({ intent, score: exp[i]/total })).sort((a,b) => b.score-a.score);
}

// Only route requests to known actions. The normal CLI owns authorization and
// form validation. Explicit yes/no confirmations never come from the model.
export function resolveVaynIntent(input, context = {}) {
  const text = normalize(input);
  if (context.pendingConfirmation) return unknown("confirmation");
  if (!text || text.length > 160) return unknown();
  // Treat secrets, account identifiers and compound/negated actions as unclear.
  if (/@|https?:|\b\d{4,}\b|[\r\n;]|\b(?:and|then|or|not|dont|cannot|cant|wont|shouldnt|wouldnt|couldnt|without|avoid|stop|never|cancel|delete|remove|forgot|reset|password|sign out|log out)\b/.test(text)) return unknown();
  if (/^(?:continue|continue please|please continue|next|next step|go on|go to the next step|proceed)$/.test(text)) {
    return context.canContinue ? { kind:"command", command:"/c" } : unknown("no-active-form");
  }
  // Do not classify explicit confirmations, transactions or requests for private data.
  if (/^(?:yes|no|y|n)$|\b(?:pay|send money|transfer|balance|claim|withdraw|refund|private data)\b/.test(text)) return unknown();
  if (/^(?:(?:open|show|view|browse)(?: me)?(?: the| my)? )?inventory$/.test(text)) return context.unfinishedWorkflow ? unknown("finish-flow") : {kind:"inventory"};
  if (!isInScope(text)) return unknown("outside-scope");
  const predictions = predictIntent(text);
  const best = predictions[0], second = predictions[1];
  if (!best || best.intent === "unknown" || best.score < 0.50 || best.score - (second?.score ?? 0) < 0.27) return unknown();
  if (!Object.hasOwn(labels, best.intent)) return unknown();
  if (best.intent === "apps") return context.unfinishedWorkflow ? unknown("finish-flow") : {kind:"inventory"};
  return { kind:"command", command:labels[best.intent] };
}

// Explicit CLI syntax goes through the existing command handler unchanged.
// Natural language cannot synthesize confirmations or privileged commands.
export function resolveVaynSubmission(input, context = {}) {
  const text = String(input ?? "").trim();
  if (/^\/(?:inventory|apps)$/i.test(text)) return context.pendingConfirmation ? unknown("confirmation") : context.unfinishedWorkflow ? unknown("finish-flow") : {kind:"inventory"};
  if (/^\/[a-z][a-z0-9_-]*(\([a-z][a-z0-9_-]*\))?$/i.test(text)) {
    return {kind:"command", command:text.toLowerCase()};
  }
  if (text.startsWith("/")) return unknown();
  const normalized = text.toLowerCase();
  if (context.pendingConfirmation) {
    if (/^(?:y|yes|n|no)$/.test(normalized)) return {kind:"command",command:normalized === "y" || normalized === "yes" ? "/y" : "/n"};
    return unknown("confirmation");
  }
  const shortcuts = {"gs":"/getstarted","getstarted":"/getstarted","p-e":"/p-e","profile-edit":"/p-e","ap":"/addpayment","addpayment":"/addpayment","h":"/help","help":"/help","plans":"/plans"};
  if (Object.hasOwn(shortcuts, normalized)) return {kind:"command",command:shortcuts[normalized]};
  if (normalized === "c") return context.canContinue ? {kind:"command",command:"/c"} : unknown("no-active-form");
  return resolveVaynIntent(text, context);
}
