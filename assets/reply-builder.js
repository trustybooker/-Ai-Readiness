// AI Kollege — WhatsApp Reply Builder. Fully client-side: no network, no API cost.
(function(){
  'use strict';
  function track(name,params){try{if(typeof window.gtag==='function')window.gtag('event',name,params||{});if(typeof window.plausible==='function')window.plausible(name,{props:params||{}});}catch(e){}}

  // Template library: situation -> tone -> message. [name] = customer, [business] = your name.
  var T={
    newEnquiry:{
      friendly:"Hi [name]! 😊 Thanks so much for reaching out to [business]. I'd love to help — tell me a little about what you're looking for and I'll sort you out quickly.",
      professional:"Hello [name], thank you for contacting [business]. I'd be glad to help. Could you share a few details about what you need so I can give you the right information?",
      short:"Hi [name]! Thanks for messaging [business]. What can I help you with today?"
    },
    priceQuestion:{
      friendly:"Great question, [name]! [item/service] is [price], and that includes [what's included]. Want me to get you started?",
      professional:"Hello [name], thank you for asking. [item/service] is [price], which includes [what's included]. Let me know if you'd like to proceed and I'll take care of it.",
      short:"Hi [name]! [item/service] is [price] (includes [what's included]). Shall I book you in?"
    },
    availability:{
      friendly:"Hi [name]! 🎉 Yes, we have [item] available. Would you like me to set one aside for you?",
      professional:"Hello [name], yes — [item] is currently available. Would you like me to reserve it for you?",
      short:"Hi [name]! Yes, [item] is available. Want me to hold it for you?"
    },
    booking:{
      friendly:"Perfect, [name]! 🎉 You're booked for [date/time]. Looking forward to seeing you — just message me if anything changes.",
      professional:"Hello [name], your booking is confirmed for [date/time]. Please let me know in advance if you need to reschedule. Thank you.",
      short:"Hi [name]! Confirmed for [date/time] 👍 See you then."
    },
    followUp:{
      friendly:"Hi [name]! 😊 Just checking in about [item/service] — are you still interested? Happy to answer any questions or hold your spot.",
      professional:"Hello [name], I wanted to follow up on your enquiry about [item/service]. I'm happy to help whenever you're ready — just let me know.",
      short:"Hi [name]! Following up on [item/service] — still interested?"
    },
    paymentReminder:{
      friendly:"Hi [name]! 😊 Just a gentle reminder about the balance of [price] for [item/service]. No rush — let me know if you have any questions!",
      professional:"Hello [name], a friendly reminder that the balance of [price] for [item/service] is still outstanding. Please let me know if you have any questions. Thank you.",
      short:"Hi [name]! Friendly reminder: [price] for [item/service] is still due. Thank you!"
    },
    orderReady:{
      friendly:"Great news, [name]! 🎉 Your [item] is ready. When would you like to collect it, or should I arrange delivery?",
      professional:"Hello [name], your [item] is now ready. Please let me know a convenient time for collection or delivery. Thank you.",
      short:"Hi [name]! Your [item] is ready ✅ Pickup or delivery?"
    },
    thankYou:{
      friendly:"Thank you so much, [name]! 🙏 It was a real pleasure. If you're happy, a quick recommendation to a friend means the world to a small business like [business]!",
      professional:"Thank you, [name], for choosing [business]. It was a pleasure serving you. If you were satisfied, we'd be grateful for a recommendation. We look forward to helping you again.",
      short:"Thank you, [name]! 🙏 Great working with you — tell a friend about [business]!"
    }
  };

  var sit=document.getElementById('rb-situation');
  var tone=document.getElementById('rb-tone');
  var cust=document.getElementById('rb-name');
  var biz=document.getElementById('rb-biz');
  var out=document.getElementById('rb-output');
  var bubble=document.getElementById('rb-bubble-text');
  var gen=document.getElementById('rb-generate');
  var copy=document.getElementById('rb-copy');
  var status=document.getElementById('rb-status');
  if(!sit||!tone||!out){return;}

  function build(){
    var s=sit.value,t=tone.value;
    var msg=(T[s]&&T[s][t])||'';
    var n=(cust&&cust.value||'').trim();
    var b=(biz&&biz.value||'').trim();
    msg=msg.replace(/\[name\]/g,n||'there').replace(/\[business\]/g,b||'us');
    out.value=msg;
    if(bubble){bubble.textContent=msg;}
    if(status){status.textContent='';}
    track('reply_generated',{situation:s,tone:t});
  }

  gen&&gen.addEventListener('click',build);
  sit.addEventListener('change',build);
  tone.addEventListener('change',build);
  cust&&cust.addEventListener('input',function(){if(out.value)build();});
  biz&&biz.addEventListener('input',function(){if(out.value)build();});
  out.addEventListener('input',function(){if(bubble)bubble.textContent=out.value;});

  copy&&copy.addEventListener('click',function(){
    if(!out.value){build();}
    var done=function(){if(status)status.textContent='Copied! Paste it straight into WhatsApp. 📋';track('template_copied',{situation:sit.value,tone:tone.value});};
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(out.value).then(done,function(){out.focus();out.select();if(status)status.textContent='Press Ctrl/Cmd + C to copy.';});
    }else{out.focus();out.select();if(status)status.textContent='Press Ctrl/Cmd + C to copy.';}
  });

  var ai=document.getElementById('rb-ai');
  ai&&ai.addEventListener('click',function(){
    if(!out.value){build();}
    var orig=ai.textContent;ai.disabled=true;ai.textContent='Polishing…';if(status)status.textContent='';
    var payload={situation:sit.value,tone:tone.value,customerName:(cust&&cust.value)||'',businessName:(biz&&biz.value)||'',note:out.value};
    var endpoints=['/.netlify/functions/reply-draft','/api/reply-draft'];
    var done=function(msg){ai.disabled=false;ai.textContent=orig;if(status&&msg)status.textContent=msg;};
    track('reply_ai_requested',{situation:sit.value,tone:tone.value});
    (function tryNext(i){
      if(i>=endpoints.length){return done('Could not reach AI just now — your reply is ready to copy.');}
      var ctrl=new AbortController(),t=setTimeout(function(){ctrl.abort();},12000);
      fetch(endpoints[i],{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:ctrl.signal})
        .then(function(r){clearTimeout(t);return r.json().then(function(j){return{status:r.status,ok:r.ok,j:j};},function(){return{status:r.status,ok:r.ok,j:{}};});})
        .then(function(res){
          if(res.ok&&res.j&&res.j.reply){out.value=res.j.reply;if(bubble)bubble.textContent=res.j.reply;track('reply_ai_polished',{situation:sit.value,tone:tone.value});return done('Polished with AI ✨ Read it, then copy.');}
          if(res.status===404){return tryNext(i+1);}
          if(res.status===429){return done('AI is busy right now — your template reply is ready to copy.');}
          if(res.status===503){return done('AI polish is off right now — your template reply is ready to copy.');}
          return done('Could not polish just now — your template reply is ready to copy.');
        })
        .catch(function(){clearTimeout(t);tryNext(i+1);});
    })(0);
  });

  track('tool_opened',{tool:'whatsapp_reply_builder'});
  build();
})();
