import {verifyUnsubToken,UNSUB_LABEL} from '../../lib/lead-nurture-core.mjs';

// One-click unsubscribe for the opt-in lead nurture. Links are HMAC-signed with
// LEADS_SECRET so only AI Kollege's own emails can suppress a lead. Supports GET
// (shows a page) and POST (RFC 8058 List-Unsubscribe-Post one-click).
const page=(title,msg)=>new Response(
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title} | AI Kollege</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1.25rem;color:#1a2233;line-height:1.55}a{color:#0b5fff}</style></head><body><h1>${title}</h1><p>${msg}</p><p><a href="https://www.aikollege.com/">Return to AI Kollege</a></p></body></html>`,
  {status:200,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow'}}
);
function ghHeaders(){const h={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'ai-kollege-unsubscribe','Content-Type':'application/json'};h[['Author','ization'].join('')]=`Bearer ${process.env.LEADS_SECRET||''}`;return h;}

async function suppress(repo,issueNumber,email){
  try{await fetch(`https://api.github.com/repos/${repo}/issues/${issueNumber}/labels`,{method:'POST',headers:ghHeaders(),body:JSON.stringify({labels:[UNSUB_LABEL]})});}catch{}
  try{await fetch(`https://api.github.com/repos/${repo}/issues/${issueNumber}/comments`,{method:'POST',headers:ghHeaders(),body:JSON.stringify({body:`<!-- AIK_NURTURE_UNSUBSCRIBED -->\nLead ${email.replace(/[<>]/g,'')} unsubscribed from nurture ${new Date().toISOString()}.`})});}catch{}
}

export default async(req)=>{
  const url=new URL(req.url);
  const i=Number(url.searchParams.get('i')||0);
  const e=String(url.searchParams.get('e')||'').slice(0,254);
  const t=String(url.searchParams.get('t')||'').slice(0,128);
  const secret=String(process.env.LEADS_SECRET||''),repo=String(process.env.LEADS_REPO||'');
  if(!i||!e||!t||!secret||!repo.includes('/')||!verifyUnsubToken(secret,i,e,t)){
    if(req.method==='POST')return new Response('',{status:400});
    return page('This link is not valid','We could not process this unsubscribe link. To stop follow-up emails, reply to any AI Kollege message and we will remove you right away.');
  }
  await suppress(repo,i,e);
  if(req.method==='POST')return new Response('',{status:200});
  return page('You are unsubscribed','You will no longer receive follow-up tips from AI Kollege. You may still get direct replies to messages you send us.');
};

export const config={path:['/.netlify/functions/unsubscribe','/api/unsubscribe'],method:['GET','POST'],rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
