const assert = require("node:assert/strict");
const test = require("node:test");
const {parseCombination, compareCombination, normalizeDraw, validISO} = require("../../src/main/resources/static/assets/js/dashboard-v11.js");
test("combinaisons valides et séparateurs", () => {
  assert.deepEqual(parseCombination("6, 18 28;35-46","10"),{numbers:[6,18,28,35,46],chance:10});
});
test("rejette doublons, limites, décimales et texte",()=>{
  for(const s of ["6 6 28 35 46","0 18 28 35 46","50 18 28 35 46","6 18 28 35 4.6","6 18 28 35","x 18 28 35 46"])assert.equal(parseCombination(s,10),null);
  assert.equal(parseCombination("6 18 28 35 46",11),null);
});
test("comparaison factuelle",()=>{
  assert.deepEqual(compareCombination({numbers:[1,6,18,30,46],chance:10},{numbers:[6,18,28,35,46],chance:10}),{matches:[6,18,46],chance:true});
});
test("dates réelles et chance en plage",()=>{
  assert.equal(validISO("2026-02-31"),false);
  assert.equal(validISO("2024-02-29"),true);
  const x={dateDeTirage:"28/12/2026",boule1:6,boule2:18,boule3:28,boule4:35,boule5:46,numeroChance:10};
  assert.deepEqual(normalizeDraw(x),{iso:"2026-12-28",numbers:[6,18,28,35,46],chance:10});
  assert.equal(normalizeDraw({...x,numeroChance:11}),null);
});
