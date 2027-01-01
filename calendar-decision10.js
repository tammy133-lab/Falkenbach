/* KAL-014: pure decision model; not an authorization boundary. */
(function(root){
'use strict';
const valid = new Set(['yes','no','maybe']);
function horseDecision(main, coowners, responses){
 if(typeof main!=='string'||!main||!Array.isArray(coowners)||coowners.includes(main)||new Set(coowners).size!==coowners.length) throw new Error('Invalid ownership');
 const answer=id=>Object.hasOwn(responses,id)?responses[id]:undefined;
 for(const id of [main,...coowners]) if(answer(id)!==undefined&&!valid.has(answer(id))) throw new Error('Invalid response');
 const primary=answer(main);
 // Explicit reset is distinguished from absence of a response. Conservative proposal, pending confirmation.
 const decided=primary==='yes'||primary==='no';
 const supporting=coowners.filter(id=>answer(id)==='yes');
 const status=decided?primary:primary==='maybe'?'maybe':supporting.length?'yes':'maybe';
 return {status,decidedBy:decided||primary==='maybe'?[main]:supporting,coownerResponseRequired:status==='maybe'&&primary!=='maybe',coownerMayOverride:!decided&&primary!=='maybe'};
}
const api=Object.freeze({horseDecision});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.calendarDecision10=api;
})(globalThis);
