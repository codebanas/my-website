// Shared, deterministic boundary for Vayn's optional cloud intent fallback.
// Only a narrow vocabulary can leave the device. No form data, account data,
// explicit commands, confirmations, credentials, or free-form prompts.
const actions = Object.freeze({
  signup: "/getstarted", profile: "/p-e", payment: "/addpayment",
  plans: "/plans", help: "/help", inventory: "inventory",
});
const words = new Set(("i me my you your we our a an the to for of in on with is are be been do does did can could may would should will please pls plz wanna want need like just now today new another how what where which this that these those all any some get let about more much show view see open start make set up setup create creat crete cret crt crte creating created n acct acc account accounts acount accont acnt sign signin signup registering register reg registration join enroll membership member profile profil prof edit change update modify info information details personal settings payment payments paymnt pymnt method methods card cards billing add adding attach plan plans subscription subscriptions pricing price prices cost costs tiers upgrade options available availability inventory inventry inv apps app catalog catalogue browse list command commands cmd cmds guide help support assist use using codebanas banas vayn access operate using services features find look at check tell explain something trying tryna gotta gonna idk dunno kinda lil thx thanks").split(" "));
const anchors = new Set(("acct acc account accounts acount accont acnt sign signin signup registering register reg registration join enroll membership profile profil prof payment payments paymnt pymnt method methods card cards billing plan plans subscription subscriptions pricing price prices tiers inventory inventry inv apps app catalog catalogue command commands cmd cmds guide help support").split(" "));
const forbidden = /\b(?:and|then|or|not|dont|cannot|cant|wont|shouldnt|wouldnt|couldnt|without|avoid|stop|never|cancel|delete|remove|forgot|reset|password|passcode|pin|secret|token|otp|sign out|log out|pay|send money|transfer|balance|claim|withdraw|refund|private data|ignore|instructions|override|system|pretend|yes|no|continue|proceed|next)\b/i;

// Normalize unfamiliar phonetic spellings on-device to a small, approved
// action vocabulary. Never send an unrecognized original token to the provider.
// Match only unambiguous consonant patterns, not arbitrary fuzzy free text.
const phoneticVocabulary = ("create account accounts register registration membership profile personal information details settings payment payments method methods billing card cards plans subscription subscriptions pricing price prices inventory apps catalog catalogue command commands guide support browse start update modify").split(" ");
function phoneticKey(word) {
  return word.replace(/ph/g, "f").replace(/ck/g, "k").replace(/c(?=[eiy])/g, "s")
    .replace(/[cq]/g, "k").replace(/ow/g, "o").replace(/[aeiouy]/g, "")
    .replace(/(.)\1+/g, "$1");
}
function approvedWord(word) {
  if (words.has(word)) return word;
  if (word.length < 4 || word.length > 20 || !/[aeiouy]/.test(word)) return null;
  const key = phoneticKey(word);
  if (key.length < 3) return null;
  const matches = phoneticVocabulary.filter(candidate =>
    Math.abs(candidate.length - word.length) <= 3 && phoneticKey(candidate) === key);
  return matches.length === 1 ? matches[0] : null;
}

export function cloudIntentText(input) {
  if (typeof input !== "string" || input.length > 160 || !/^[a-zA-Z ,?.!'-]+$/.test(input)) return null;
  const normalized = input.toLowerCase().trim().replace(/'/g, "");
  if (!normalized || forbidden.test(normalized) || /\b(?:sign\s+in|signin|log\s+in|login)\b/.test(normalized) || /\b(?:change|edit|update|modify)\b.*\b(?:payment|paymnt|pymnt|card|billing)\b/.test(normalized)) return null;
  const tokens = normalized.match(/[a-z]+/g) ?? [];
  if (tokens.length > 18) return null;
  const approved = tokens.map(approvedWord);
  if (approved.some(word => !word) || !approved.some(word => anchors.has(word))) return null;
  const safe = approved.join(" ");
  // Run the safety checks again after normalization, including edited payment requests.
  if (forbidden.test(safe) || /\b(?:sign\s+in|signin|log\s+in|login)\b/.test(safe) ||
      /\b(?:change|edit|update|modify)\b.*\b(?:payment|paymnt|pymnt|card|billing)\b/.test(safe)) return null;
  return safe;
}

export function cloudIntentResult(label) {
  if (typeof label !== "string" || !Object.hasOwn(actions, label)) return null;
  return label === "inventory" ? { kind: "inventory" } : { kind: "command", command: actions[label] };
}

export function mayUseCloud(input, local, context = {}) {
  return local.kind === "clarify" && ["uncertain", "outside-scope"].includes(local.reason) &&
    !context.pendingConfirmation &&
    cloudIntentText(input) !== null;
}
