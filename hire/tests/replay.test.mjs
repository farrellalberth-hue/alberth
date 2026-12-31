import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL('../'+name, import.meta.url), 'utf8');
const runs = JSON.parse(read('projects/alberth-terminal-v6/runs.json'));

test('all saved simulations reconcile in cents and use chronological partitions', () => {
  assert.equal(runs.length, 3);
  for (const model of runs) {
    assert.equal(model.length, 3);
    for (const [i,parts] of model.entries()) {
      assert.equal(parts.length, 3);
      const [full,early,late] = parts;
      assert.equal(early.start,full.start);
      assert.equal(early.equity.length,Math.floor(full.equity.length*.7));
      assert.equal(Date.parse(late.start),Date.parse(full.start)+86400000*early.equity.length);
      assert.equal(early.equity.length+late.equity.length,full.equity.length);
      for (const {start,cost,trades,equity,dd} of parts) {
        assert.equal(i===1, cost===0);
        assert.ok(equity.every(v=>Number.isSafeInteger(v)&&v>0));
        let cash=1000000, peak=cash, trough=0, prev=start;
        for (const [entry,exit,pnl,rule] of trades) {
          assert.ok(prev<=entry && entry<=exit && rule);
          prev=exit;
          cash+=pnl;
          const bar=(Date.parse(exit)-Date.parse(start))/86400000;
          assert.equal(cash,equity[bar]);
        }
        for (const v of equity) {
          peak=Math.max(v,peak);
          trough=Math.min(trough,(v/peak-1)*10000);
        }
        assert.ok(Math.abs(trough-dd)<1);
        assert.equal(equity.at(-1),cash);
      }
    }
  }
});
test('replay matches the archived V6 engine and the public cost comparison', () => {
  assert.deepEqual(runs.map(r=>r[0][0].equity.at(-1)),[901985,975422,682013]);
  assert.equal(runs[1][1][0].equity.at(-1),1001046);
  assert.equal(runs[0][0][2].trades.length,1);
  assert.equal(runs[1][0][0].trades.length,9);
  assert.equal(runs[1][1][0].trades.length,9);
});
test('gallery, global pager and category data agree on all project routes',()=>{
  const cards=[...read('projects/index.html').matchAll(/<article id="([^"]+)" data-kind="([^"]+)"/g)];
  const records=JSON.parse(read('scene/cases.js').split('const projects=')[1].split('];')[0]+']');
  assert.deepEqual(records.map(p=>p.slug), cards.map(c=>c[1]));
  for (const [i,item] of records.entries()) {
    assert.deepEqual(item.categories.slice().sort(),cards[i][2].split(' ').sort());
    const page=read('projects/'+item.slug+'/index.html');
    const pager=page.split('class="pager"')[1].split('</div>')[0];
    const links=[...pager.matchAll(/<a href="\.\.\/([^/]+)\//g)].map(m=>m[1]);
    assert.deepEqual(links,[records.at(i-1).slug,records[(i+1)%records.length].slug]);
    assert.ok(pager.includes(String(i+1).padStart(2,'0')+' <i>/</i> '+records.length));
  }
});
