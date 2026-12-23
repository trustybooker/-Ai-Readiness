import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLeadIssue,eligible,dueStep,sentStepIds,NURTURE_STEPS,unsubToken,verifyUnsubToken,buildUnsubUrl,UNSUB_LABEL} from '../lib/lead-nurture-core.mjs';

const DAY=86400000;
const issue=(over={})=>({number:7,created_at:new Date(Date.now()-10*DAY).toISOString(),labels:[{name:'lead'}],body:'# AI Kollege Lead\n- Name: Ama\n- Email: ama@example.com\n- Nurture opt-in: yes\n',...over});

test('parseLeadIssue extracts contact + opt-in', ()=>{
  const l=parseLeadIssue(issue());
  assert.equal(l.email,'ama@example.com');
  assert.equal(l.name,'Ama');
  assert.equal(l.opt_in,true);
  assert.equal(l.issue_number,7);
});

test('opt-in must be an explicit yes', ()=>{
  assert.equal(parseLeadIssue(issue({body:'- Email: a@b.com\n- Nurture opt-in: no'})).opt_in,false);
  assert.equal(parseLeadIssue(issue({body:'- Email: a@b.com'})).opt_in,false);
});

test('eligible requires opt-in, valid email, and not unsubscribed', ()=>{
  assert.equal(eligible(parseLeadIssue(issue())),true);
  assert.equal(eligible(parseLeadIssue(issue({body:'- Email: a@b.com\n- Nurture opt-in: no'}))),false);
  assert.equal(eligible(parseLeadIssue(issue({labels:[{name:'lead'},{name:UNSUB_LABEL}]}))),false);
  assert.equal(eligible(parseLeadIssue(issue({body:'- Email: notanemail\n- Nurture opt-in: yes'}))),false);
});

test('dueStep respects order and timing', ()=>{
  const now=Date.now();
  assert.equal(dueStep({createdAt:new Date(now-1*DAY).toISOString(),sentIds:new Set(),now}),null);
  assert.equal(dueStep({createdAt:new Date(now-3*DAY).toISOString(),sentIds:new Set(),now})?.id,NURTURE_STEPS[0].id);
  assert.equal(dueStep({createdAt:new Date(now-3*DAY).toISOString(),sentIds:new Set([NURTURE_STEPS[0].id]),now}),null);
  assert.equal(dueStep({createdAt:new Date(now-6*DAY).toISOString(),sentIds:new Set([NURTURE_STEPS[0].id]),now})?.id,NURTURE_STEPS[1].id);
  assert.equal(dueStep({createdAt:new Date(now-30*DAY).toISOString(),sentIds:new Set(NURTURE_STEPS.map(s=>s.id)),now}),null);
  assert.equal(dueStep({createdAt:'not-a-date',sentIds:new Set(),now}),null);
});

test('sentStepIds parses comment markers', ()=>{
  const s=sentStepIds([{body:'<!-- AIK_NURTURE_SENT:tips-1 -->\nsent'},{body:'unrelated comment'}]);
  assert.equal(s.has('tips-1'),true);
  assert.equal(s.has('tips-2'),false);
});

test('unsubscribe token verifies and rejects tampering', ()=>{
  const secret='s3cr3t';
  const t=unsubToken(secret,7,'Ama@Example.com');
  assert.equal(verifyUnsubToken(secret,7,'ama@example.com',t),true); // email normalized
  assert.equal(verifyUnsubToken(secret,7,'ama@example.com','deadbeef'),false);
  assert.equal(verifyUnsubToken(secret,8,'ama@example.com',t),false);
  assert.equal(verifyUnsubToken('other-secret',7,'ama@example.com',t),false);
});

test('buildUnsubUrl includes the api path and a token', ()=>{
  assert.match(buildUnsubUrl('s',7,'a@b.com'),/^https:\/\/www\.aikollege\.com\/api\/unsubscribe\?i=7&e=a%40b\.com&t=[0-9a-f]{32}$/);
});

test('every step is truthful and carries unsubscribe + address', ()=>{
  const ctx={name:'Ama',address:'123 Main St, Suite 4, City, ST 00000',unsubUrl:'https://www.aikollege.com/api/unsubscribe?i=1&e=a&t=b'};
  for(const s of NURTURE_STEPS){
    assert.ok(s.subject.length<=120,'subject length');
    const text=s.text(ctx),html=s.html(ctx);
    assert.match(text,/unsubscribe/i);
    assert.ok(text.includes(ctx.address),'postal address present in text');
    assert.match(html,/Unsubscribe/);
    assert.doesNotMatch(text,/\bguarantee(d)?\b|double your|get rich|\b10x\b|risk-free/i);
  }
});
