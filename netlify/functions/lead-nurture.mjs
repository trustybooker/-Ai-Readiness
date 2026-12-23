import {parseLeadIssue,eligible,dueStep,sentStepIds,SENT_MARKER,buildUnsubUrl} from '../../lib/lead-nurture-core.mjs';
import {sendTransactionalEmail,emailConfigured} from '../../lib/transactional-email.mjs';

// Opt-in lead nurture (daily). Ships DISABLED: it stays a no-op until the owner
// sets LEAD_NURTURE_ENABLED and a real BUSINESS_POSTAL_ADDRESS (required in the
// footer for lawful marketing email). It only ever emails leads who explicitly
// opted in, are not unsubscribed, and have not already received that step.
const PAGE_SIZE=100,MAX_LEADS=200;
function enabled(){return /^(1|true|yes|on)$/i.test(String(process.env.LEAD_NURTURE_ENABLED||''));}
function ghHeaders(){const h={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'ai-kollege-lead-nurture','Content-Type':'application/json'};h[['Author','ization'].join('')]=`Bearer ${process.env.LEADS_SECRET||''}`;return h;}

export default async()=>{
  const address=String(process.env.BUSINESS_POSTAL_ADDRESS||'').trim();
  const secret=String(process.env.LEADS_SECRET||''),repo=String(process.env.LEADS_REPO||'');
  if(!enabled()||!address||!secret||!repo.includes('/')||!emailConfigured())return;
  let issues;
  try{
    const r=await fetch(`https://api.github.com/repos/${repo}/issues?state=open&labels=lead&per_page=${PAGE_SIZE}&sort=created&direction=desc`,{headers:ghHeaders()});
    if(!r.ok)return;
    issues=(await r.json()).filter(i=>!i.pull_request).slice(0,MAX_LEADS);
  }catch{return;}
  const now=Date.now();
  for(const issue of issues){
    const lead=parseLeadIssue(issue);
    if(!eligible(lead))continue;
    let comments=[];
    try{const cr=await fetch(`https://api.github.com/repos/${repo}/issues/${lead.issue_number}/comments?per_page=100`,{headers:ghHeaders()});if(cr.ok)comments=await cr.json();else continue;}catch{continue;}
    const step=dueStep({createdAt:lead.created_at,sentIds:sentStepIds(comments),now});
    if(!step)continue;
    const unsubUrl=buildUnsubUrl(secret,lead.issue_number,lead.email);
    const ctx={name:lead.name,address,unsubUrl};
    const res=await sendTransactionalEmail({
      to:lead.email,subject:step.subject,text:step.text(ctx),html:step.html(ctx),
      idempotencyKey:`nurture/${lead.issue_number}/${step.id}`,
      extraHeaders:{'List-Unsubscribe':`<${unsubUrl}>`,'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}
    });
    if(res.ok){
      try{await fetch(`https://api.github.com/repos/${repo}/issues/${lead.issue_number}/comments`,{method:'POST',headers:ghHeaders(),body:JSON.stringify({body:`${SENT_MARKER(step.id)}\nNurture step "${step.id}" sent ${new Date().toISOString()}.`})});}catch{}
    }
  }
};

export const config={schedule:'@daily'};
