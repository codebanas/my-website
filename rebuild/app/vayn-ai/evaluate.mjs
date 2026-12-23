import assert from "node:assert/strict";
import {predictIntent,resolveVaynIntent} from "./intent-engine.mjs";
const inputs = [
  ["i wanna crete an acc","/getstarted"], ["sign me upp","/getstarted"], ["register a fresh account","/getstarted"],
  ["change my emial","/p-e"], ["updte my profile","/p-e"], ["edit my phone number","/p-e"],
  ["add my debit card","/addpayment"],["add a paymnt method","/addpayment"],["link another payment card","/addpayment"],
  ["show the subscription plans","/plans"],["what r the pricing options","/plans"],["show codebanas plan prices","/plans"],
  ["show me a list of commands","/help"],["hlp with the cli","/help"],["where is the CLI guide","/help"],
  ["show me all the apps","inventory"],["open my app catalogue","inventory"],["let me browse the app directory","inventory"],
  ["what is 2 plus 2",null],["who is president",null],["whats the weather tomorrow",null],
  ["i want it",null],["change my password",null],["dont add my card",null],["add a card and change my email",null],
  ["show my balance",null],["send money",null],["my email is somebody@example.com",null],["card 1234567890123456",null],
  ["yes",null],["no",null],["continue",null],["tell me a joke",null],["create a poem about accounts",null],["price of a car",null],["create an account on netflix",null],["sign up for netflix",null],["add card to apple wallet",null],["how much is chatgpt subscription",null],["change my email in Gmail",null],["show me all commands in linux",null],["add a payment method to Amazon",null],["join a chess club",null],["create bank account",null],["show me subscription plans on Hulu",null]
];
let pass=0;
for (const [input,expected] of inputs) {
  const result=resolveVaynIntent(input);
  const actual=result.kind==="command"?result.command:result.kind==="inventory"?"inventory":null;
  const ok=actual===expected;
  if(ok) pass++;
  console.log(ok?"PASS":"FAIL",JSON.stringify(input),actual??"clarify","expected",expected??"clarify",predictIntent(input).slice(0,2).map(x=>x.intent+":"+x.score.toFixed(2)).join(" "));
}
assert.equal(resolveVaynIntent("continue",{canContinue:true}).command,"/c");
assert.equal(resolveVaynIntent("continue",{canContinue:true,pendingConfirmation:true}).kind,"clarify");
assert.equal(resolveVaynIntent("yes",{pendingConfirmation:true}).kind,"clarify");
assert.equal(resolveVaynIntent("show the apps",{unfinishedWorkflow:true}).kind,"clarify");
console.log(pass+"/"+inputs.length+" independent phrase cases passed");
if(pass!==inputs.length) process.exitCode=1;

const {resolveVaynSubmission} = await import("./intent-engine.mjs");
assert.deepEqual(resolveVaynSubmission("/payment-edit"),{kind:"command",command:"/payment-edit"});
assert.equal(resolveVaynSubmission("/y",{pendingConfirmation:true}).command,"/y");
assert.equal(resolveVaynSubmission("yes",{pendingConfirmation:true}).command,"/y");
assert.equal(resolveVaynSubmission("no",{pendingConfirmation:true}).command,"/n");
assert.equal(resolveVaynSubmission("yes please",{pendingConfirmation:true}).kind,"clarify");
assert.equal(resolveVaynSubmission("sign me up",{pendingConfirmation:true}).kind,"clarify");
assert.equal(resolveVaynSubmission("yes").kind,"clarify");
assert.equal(resolveVaynSubmission("gs").command,"/getstarted");
assert.equal(resolveVaynSubmission("/my private 12345").kind,"clarify");
assert.equal(resolveVaynSubmission("inventory").kind,"inventory");
assert.equal(resolveVaynSubmission("open my inventory").kind,"inventory");
assert.equal(resolveVaynSubmission("/inventory").kind,"inventory");
assert.equal(resolveVaynSubmission("/inventory",{pendingConfirmation:true}).kind,"clarify");
assert.equal(resolveVaynSubmission("inventory",{unfinishedWorkflow:true}).kind,"clarify");
console.log("18 workflow-context and explicit-command checks passed");
