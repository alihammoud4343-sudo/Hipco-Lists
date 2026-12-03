/* HIPCO app – motion & polish layer. Pure DOM add-on: reads what the app already shows, never touches data. */
(function(){
  'use strict';
  var RM=false;try{RM=window.matchMedia('(prefers-reduced-motion: reduce)').matches}catch(_){}
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  function deb(f,t){var h;return function(){clearTimeout(h);h=setTimeout(f,t)}}

  /* ---- floating paper sheets (header + home) ---- */
  function sheets(host,cls,n){
    if(!host||host.querySelector('.'+cls))return;
    var d=document.createElement('div');d.className=cls;d.setAttribute('aria-hidden','true');
    for(var i=0;i<n;i++)d.appendChild(document.createElement('i'));
    host.insertBefore(d,host.firstChild);
  }
  sheets($('.hero'),'ev-sheets',5);
  sheets($('#homeScreen'),'ev-homesheets',6);

  /* ---- touch ripple on home cards ---- */
  document.addEventListener('pointerdown',function(e){
    var c=e.target.closest&&e.target.closest('.home-card');if(!c||RM)return;
    var r=c.getBoundingClientRect(),s=document.createElement('span');s.className='ev-ripple';
    s.style.left=(e.clientX-r.left)+'px';s.style.top=(e.clientY-r.top)+'px';c.appendChild(s);
    setTimeout(function(){s.remove()},650);
  },{passive:true});

  /* ---- KPI count-up (animates the existing numbers; first time from 0, later from the previous value) ---- */
  var last={};
  function countUp(){
    var row=$('#statsRow');if(!row)return;
    $$('.v',row).forEach(function(v,i){
      var tn=null;for(var n=v.firstChild;n;n=n.nextSibling){if(n.nodeType===3&&/\d/.test(n.nodeValue)){tn=n;break}}
      if(!tn)return;
      var to=parseFloat(tn.nodeValue.replace(/,/g,''));if(isNaN(to))return;
      var from=last[i]==null?0:last[i];last[i]=to;
      if(RM||from===to){return}
      var comma=/,/.test(tn.nodeValue)||to>=1000,t0=null,dur=900;
      v.classList.remove('ev-bump');void v.offsetWidth;v.classList.add('ev-bump');
      function fmt(x){x=Math.round(x);return comma?x.toLocaleString('en-US'):String(x)}
      tn.nodeValue=fmt(from);
      (function step(ts){
        if(!tn.parentNode)return;if(t0==null)t0=ts;var p=Math.min(1,(ts-t0)/dur),e=1-Math.pow(1-p,3);
        tn.nodeValue=fmt(from+(to-from)*e);if(p<1)requestAnimationFrame(step);else tn.nodeValue=fmt(to);
      })(performance.now());
    });
  }
  var sr=$('#statsRow');
  if(sr)new MutationObserver(deb(countUp,30)).observe(sr,{childList:true});

  /* ---- list cards: staggered entrance as they scroll into view ---- */
  var io=null;
  if('IntersectionObserver' in window&&!RM){
    io=new IntersectionObserver(function(es){
      es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('ev-in');io.unobserve(en.target)}});
    },{rootMargin:'0px 0px -6% 0px'});
  }
  function watchCards(){
    $$('#list .card:not([data-ev])').forEach(function(c,i){
      c.setAttribute('data-ev','1');
      if(io){c.style.opacity='0';c.style.animationDelay=Math.min(i,8)*60+'ms';
        io.observe(c);c.addEventListener('animationend',function(){c.style.opacity='';c.style.animationDelay=''},{once:true});}
    });
  }

  /* ---- footer ticker built from the cards on screen ---- */
  function ticker(){
    var f=$('footer');if(!f)return;
    var items=$$('#list .card').map(function(c){
      var ref=($('.ref',c)||{}).textContent||'',mt=($('.qty .n',c)||{}).textContent||'',pr=($('.product',c)||{}).firstChild;
      pr=pr&&pr.nodeType===3?pr.nodeValue:'';
      if(!ref)return null;return {ref:ref.trim(),mt:mt.trim(),pr:pr.trim()};
    }).filter(Boolean).slice(0,24);
    var t=f.querySelector('.ev-ticker');
    if(!items.length){if(t)t.remove();return}
    var html=items.map(function(x){return '<span class="ev-item"><b>'+esc(x.ref.split('-')[0])+'</b>'+esc(x.pr)+'<em>'+esc(x.mt)+' MT</em></span>'}).join('');
    if(!t){t=document.createElement('div');t.className='ev-ticker';t.setAttribute('aria-hidden','true');f.insertBefore(t,f.firstChild)}
    var key=html;if(t.getAttribute('data-k')===key)return;t.setAttribute('data-k',key);
    t.innerHTML='<div class="ev-track">'+html+html+'</div>';
    t.firstChild.style.setProperty('--ev-dur',Math.max(30,items.length*5)+'s');
  }
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  /* ---- result summary under the search box (lists on screen + total MT) ---- */
  function summary(){
    var tb=$('#toolbar'),list=$('#list');if(!tb||!list)return;
    var s=$('.ev-sum',tb);if(!s){s=document.createElement('div');s.className='ev-sum';s.hidden=true;tb.insertBefore(s,$('.filters',tb)||null)}
    var cs=$$('.card',list);
    if(!cs.length){s.hidden=true;return}
    var tot=0;cs.forEach(function(c){var n=parseFloat((($('.qty .n',c)||{}).textContent||'').replace(/,/g,''));if(!isNaN(n))tot+=n});
    s.innerHTML='Showing <b>'+cs.length+'</b> list'+(cs.length===1?'':'s')+' &middot; <b>'+Math.round(tot).toLocaleString('en-US')+'</b> MT';
    s.hidden=false;
  }

  /* ---- back-to-top ---- */
  var up=document.createElement('button');up.type='button';up.className='ev-top';up.setAttribute('aria-label','Back to top');
  up.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>';
  up.onclick=function(){window.scrollTo({top:0,behavior:RM?'auto':'smooth'})};
  document.body.appendChild(up);
  var tick=false;window.addEventListener('scroll',function(){
    if(tick)return;tick=true;requestAnimationFrame(function(){tick=false;
      var list=$('#list'),show=window.scrollY>600&&list&&!list.hidden;up.classList.toggle('on',!!show)})
  },{passive:true});

  /* ---- "/" focuses search (desktop) ---- */
  document.addEventListener('keydown',function(e){
    if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')){var s=$('#search');if(s&&s.offsetParent){e.preventDefault();s.focus()}}
  });

  /* ---- keep everything in sync with the app's own re-renders ---- */
  var sync=deb(function(){watchCards();ticker()},60);
  var list=$('#list');if(list)new MutationObserver(sync).observe(list,{childList:true});
  sync();
})();
