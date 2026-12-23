// Pure, testable core for the opt-in lead nurture.
// No network calls here: scheduling, consent parsing, unsubscribe tokens, and
// the (truthful, no-guarantee) email content live here so they can be unit tested.
import crypto from 'node:crypto';

export const SITE='https://www.aikollege.com';
export const UNSUB_LABEL='nurture-unsubscribed';
const DAY=86400000;

function esc(v=''){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function clean(v='',max=300){return String(v??'').replace(/[\u0000-\u001f\u007f<>]/g,' ').trim().slice(0,max);}
export function isEmail(v=''){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());}

export function pickField(body,name){return (String(body||'').match(new RegExp(`^- ${name}:\\s*(.*)$`,'mi'))||[])[1]?.trim()||'';}

export function parseLeadIssue(issue={}){
  const body=String(issue?.body||'');
  return {
    issue_number:Number(issue?.number)||0,
    email:clean(pickField(body,'Email'),254),
    name:clean(pickField(body,'Name'),120),
    opt_in:/^yes$/i.test(pickField(body,'Nurture opt-in')),
    created_at:issue?.created_at||'',
    labels:(issue?.labels||[]).map(l=>typeof l==='string'?l:clean(l?.name,80))
  };
}

export function unsubscribed(lead={}){return (lead.labels||[]).includes(UNSUB_LABEL);}
export function eligible(lead={}){return lead.opt_in===true&&isEmail(lead.email)&&!unsubscribed(lead);}

export const SENT_MARKER=id=>`<!-- AIK_NURTURE_SENT:${id} -->`;
export function sentStepIds(comments=[]){
  const ids=new Set();
  for(const c of comments){const m=String(c?.body||'').match(/AIK_NURTURE_SENT:([a-z0-9-]+)/i);if(m)ids.add(m[1]);}
  return ids;
}

export function unsubToken(secret,issueNumber,email){
  return crypto.createHmac('sha256',String(secret||'')).update(`${Number(issueNumber)||0}:${String(email||'').trim().toLowerCase()}`).digest('hex').slice(0,32);
}
export function verifyUnsubToken(secret,issueNumber,email,token){
  const expected=unsubToken(secret,issueNumber,email);
  const a=Buffer.from(String(token||'')),b=Buffer.from(expected);
  return a.length===b.length&&crypto.timingSafeEqual(a,b);
}
export function buildUnsubUrl(secret,issueNumber,email){
  return `${SITE}/api/unsubscribe?i=${encodeURIComponent(Number(issueNumber)||0)}&e=${encodeURIComponent(email)}&t=${unsubToken(secret,issueNumber,email)}`;
}

function footerText({address,unsubUrl}){
  return `\n\n—\nAI Kollege · operated by Fify Now LLC\n${address}\nYou're receiving this because you asked AI Kollege to follow up on your request. Unsubscribe anytime: ${unsubUrl}`;
}
function footerHtml({address,unsubUrl}){
  return `<hr><p style="font-size:12px;color:#667">AI Kollege · operated by Fify Now LLC<br>${esc(address)}<br>You're receiving this because you asked AI Kollege to follow up on your request. <a href="${esc(unsubUrl)}">Unsubscribe anytime</a>.</p>`;
}

// Short, honest, value-first sequence. No guarantees, no invented stats.
export const NURTURE_STEPS=[
  {
    id:'tips-1',
    afterDays:2,
    subject:'A quick win for your customer replies',
    text:(ctx)=>`Hi ${ctx.name||'there'},\n\nThanks for reaching out to AI Kollege. Here's one thing you can put to use today.\n\nWhen a customer messages after hours, a single saved reply keeps them from drifting to someone else. For example:\n"Thanks for your message! We're closed right now, but we've got you — we'll confirm first thing in the morning. Anything you'd like us to prepare?"\n\nOur free WhatsApp Reply Builder writes replies like this in your own words:\n${SITE}/whatsapp-reply-builder.html\n\nWant a hand setting it up for your business? Grab a time here:\n${SITE}/booking.html${footerText(ctx)}`,
    html:(ctx)=>`<p>Hi ${esc(ctx.name||'there')},</p><p>Thanks for reaching out to AI Kollege. Here's one thing you can put to use today.</p><p>When a customer messages after hours, a single saved reply keeps them from drifting to someone else. For example:</p><blockquote>"Thanks for your message! We're closed right now, but we've got you — we'll confirm first thing in the morning. Anything you'd like us to prepare?"</blockquote><p>Our free <a href="${SITE}/whatsapp-reply-builder.html">WhatsApp Reply Builder</a> writes replies like this in your own words.</p><p>Want a hand setting it up for your business? <a href="${SITE}/booking.html">Grab a time here.</a></p>${footerHtml(ctx)}`
  },
  {
    id:'tips-2',
    afterDays:5,
    subject:'The small fix for missed customer messages',
    text:(ctx)=>`Hi ${ctx.name||'there'},\n\nMost small businesses we talk to aren't losing customers on price — they're losing them to slow or missed replies. A few saved replies, plus one clear "who answers when" rule, usually closes that gap.\n\nIf you'd rather have it set up for you, here's how our done-for-you setup works:\n${SITE}/done-for-you.html\n\nOr book a short, no-pressure call:\n${SITE}/booking.html${footerText(ctx)}`,
    html:(ctx)=>`<p>Hi ${esc(ctx.name||'there')},</p><p>Most small businesses we talk to aren't losing customers on price — they're losing them to slow or missed replies. A few saved replies, plus one clear "who answers when" rule, usually closes that gap.</p><p>If you'd rather have it set up for you, here's how our <a href="${SITE}/done-for-you.html">done-for-you setup</a> works.</p><p>Or book a short, no-pressure call: <a href="${SITE}/booking.html">pick a time</a>.</p>${footerHtml(ctx)}`
  }
];

// Steps are ordered by afterDays. Return the earliest unsent step whose delay
// has elapsed; never skip ahead to a later step before an earlier one is sent.
export function dueStep({createdAt,sentIds=new Set(),now=Date.now()}={}){
  const created=Date.parse(createdAt);
  if(!Number.isFinite(created))return null;
  for(const step of NURTURE_STEPS){
    if(sentIds.has(step.id))continue;
    return (now-created>=step.afterDays*DAY)?step:null;
  }
  return null;
}
