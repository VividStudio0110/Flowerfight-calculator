import assert from 'node:assert/strict'
import {deck,combinations,rank} from './rules.mjs'
const all=combinations(deck)
assert.equal(all.length,190)
assert.equal(all[0].name,'38광땡')
assert.equal(all.filter(r=>r.score>20).length,13)
for(const {pair:[a,b],name} of all)assert.equal(rank(b,a).name,name)
assert.deepEqual(combinations([deck[0],deck[4],deck[14]]).map(r=>r.score),[32,31,31])
assert.match(rank(deck[4],deck[12]).special.name,/땡잡이/)
assert.equal(rank(deck[0],deck[3]).name,'알리')
console.log('190 pairs checked')
assert.deepEqual(all.filter(r=>r.special).map(r=>r.special.name).sort(),
  ['구사','구사','구사','멍텅구리 구사','땡잡이','암행어사'].sort())
assert.equal(rank(deck[6],deck[16]).special.name,'멍텅구리 구사')
assert.equal(rank(deck[7],deck[16]).special.name,'구사')
