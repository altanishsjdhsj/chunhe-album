/* © 2026 Atlantis · 春和照相馆 */
import {$, $$, root, state, pressed, save, catalog, movie, restart, endCopy} from '../session.js?v=e23dab39df8d';

// A reference contains only an existing paragraph ID. No scroll stream or personal data.
export function bindReading({invalidatePlates,schedule,forgetPosition}) {
  const type=$('[data-action=type]'), ribbon=$('.thread-link'), resume=$('#resume'),
    tab=$('.folio-tab'), menu=$$('.menu-list a'), chapters=$$('main > section');
  const titles=new Map(menu.map(a=>[a.hash.slice(1),a.querySelector('span').textContent]));
  for(const [k,v] of [['record-a','录音带　A 面'],['record-b','录音带　B 面'],['night-reel','九月十七日　夜'],['after-print','录音带　B 面'],['retouch','修复稿'],['proof','第一张清样'],['project','最后十秒'],['inside','团圆'],['paper-turn','相纸背面'],['end','相纸背面'],['last-light','相纸背面']])titles.set(k,v);
  const passages=new Map();
  // The reading point identifies an authored paragraph, across changes in font, width and orientation.
  for(const part of chapters) {
    if(!part.classList.contains('chapter'))continue;
    const rows=Array.from(part.querySelectorAll('.prose p, .prose blockquote, article > .printout, .correspondence, .leaf, .ch-title, .letter-text, .oral > .kicker, .scan-desk'));
    rows.forEach((el,i)=>{
      if(!el.id)el.id='text-'+part.id+'-'+(i+1);
      passages.set(el.id,el);
    });
  }
  let savedTimer=0, current=null, coverLabel='', displayed='', currentTitle='', picker=null;
  const voices=['','林禾来信','小满　记','小满　记','林禾夹页','小满　记','小满　记','林家自录','林禾　记','小满　记','春和暗房','小满　记','小满　记'];
  function identity(node){
    const owner=node.closest('#post,#letter,#record-a,#record-b,#retouch,main>section');
    return owner?owner.id:'';
  }
  function paintFont(){
    root.classList.toggle('large-reading',!!state.large);
    pressed(type,!!state.large);
  }
  function decorate(part,n){
    const key=n===1?($('#letter').getBoundingClientRect().top<=innerHeight*.44?'letter':'post'):
      n>0?'c'+n:'cover';
    let voice=n===1&&key==='post'?'小满　记':voices[n]||'';
    if(part.id==='after-print')voice='口述　续';
    if(part.id==='night-reel')voice='林家自录';
    if(part.id==='proof'||part.id==='project')voice='第 127 户';
    if(n===9) {
      const r=$('#record-a').getBoundingClientRect();
      if(r.top<=innerHeight*.44 && r.bottom>innerHeight*.44)voice='河街口述';
    }
    if(n===6){
      const r=$('#c6 .lens-switch').getBoundingClientRect();
      if(r.top<innerHeight*.44)voice='春和照相馆';
    }
    const title=titles.get(key);
    const marker=(key==='post'?'卷首':n===11?'终章':n===12?'尾声':String(n).padStart(2,'0'))+'　'+voice;
    if(displayed!==marker||currentTitle!==key){
      displayed=marker;currentTitle=key;
      tab.textContent=title ? marker:'';
      for(const link of menu) {
        if(link.hash==='#'+key)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
  }
  function allowed(el){
    return el&&!el.closest('[hidden]') && el.offsetHeight>0 &&
      (!el.closest('[data-finale]')||state.finale) &&
      (!el.closest('#c12,#paper-turn,#end,#last-light')||state.aware);
  }
  // A closed book has no pixel offset. The first visible line below a
  // pinned print is the starting point, including after an orientation change.
  function contentEdge(el,landing=false) {
    const mast=$('.masthead').getBoundingClientRect().bottom;
    if(innerWidth>760)return mast;
    const group=el.closest('.paired,.oral');
    if(!group||!el.closest('.prose')||getComputedStyle(group).display!=='block')return mast;
    const plate=group.querySelector('.side');
    if(!plate||plate.contains(el))return mast;
    const props=getComputedStyle(plate);
    if(!props.position.includes('sticky'))return mast;
    const r=plate.getBoundingClientRect(),pin=parseFloat(props.top)||mast;
    if(!landing&&r.top>pin+3)return mast;
    return Math.max(mast,landing?pin+r.height:r.bottom);
  }
  function landing(el){
    const mast=$('.masthead').getBoundingClientRect().bottom;
    if(!passages.has(el.id))return null;
    const edge=contentEdge(el,true);
    return Math.round(Math.max(mast+12,Math.min(edge+17,innerHeight-56)));
  }
  function remember(){
    clearTimeout(savedTimer);
    if(!current||current.hidden||current.id==='cover'||state.ended||!current.classList.contains('chapter'))return;
    if(movie.open||catalog.open||restart.open||endCopy.open)return;
    const eye=innerHeight*.39;
    let best=null, distance=Infinity;
    // This runs only after scrolling stops. No line layout inside an animation.
    for(const target of current.querySelectorAll('[id]')){
      if(!passages.has(target.id)||!allowed(target))continue;
      const r=target.getBoundingClientRect();
      const edge=contentEdge(target);
      if(r.bottom<=edge+5||r.top>innerHeight-12)continue;
      const row=Math.max(eye,edge+32);
      const d=Math.max(0,row-r.bottom,r.top-row);
      if(d<distance){best=target; distance=d;}
      if(r.top>eye+innerHeight*.5 && best)break;
    }
    if(!best||distance>innerHeight*.38||state.place===best.id)return;
    state.place=best.id;
    save();mark();
  }
  function update(part,n) {
    current=part;
    decorate(part,n);
    clearTimeout(savedTimer);
    if(!state.ended&&n>0 && part.classList.contains('chapter'))savedTimer=setTimeout(remember,440);
  }
  function mark(){
    let dest=passages.get(state.place);
    if(!allowed(dest)||!state.high||state.ended||
        (state.sent && state.high>=10 && dest.closest('#retouch'))||
        (state.borrowed&&!state.finale&&state.high>=10)||
        (state.finale&&!state.aware&&!dest.closest('#night-reel,#after-print')))dest=null;
    const title=dest && titles.get(identity(dest));
    if(title) {
      resume.href='#'+dest.id;
      resume.textContent='书签　'+title;
    }
    const show=!resume.hidden && state.high>0 && !state.ended;
    ribbon.hidden=!show;
    if(!show)return;
    ribbon.href=resume.hash;
    const name=resume.textContent.replace(/^书签\s*/,'');
    if(coverLabel!==name) {
      ribbon.textContent='续读 · '+name;
      coverLabel=name;
    }
  }
  function rememberFontAnchor() {
    if(!current||!current.classList.contains('chapter'))return null;
    return Array.from(current.querySelectorAll('p[id],.ch-title[id]')).find(el=>{
      const r=el.getBoundingClientRect(),top=contentEdge(el);
      return r.bottom>=top+24&&r.top<Math.max(innerHeight*.55,top+96);
    })||null;
  }
  type.addEventListener('click',()=>{
    const line=rememberFontAnchor();
    const y=line?line.getBoundingClientRect().top:0;
    state.large=!state.large;
    paintFont();
    save();
    invalidatePlates();
    forgetPosition();
    if(line) {
      const want=Math.max(y,landing(line)||0);
      const delta=line.getBoundingClientRect().top-want;
      scrollBy(0,delta);
      picker={line,y:want};
    }
    schedule();
  });
  catalog.addEventListener('close',()=>{
    if(picker){
      const {line,y}=picker;picker=null;
      if(Math.abs(line.getBoundingClientRect().top-y)<innerHeight*.5) {
        scrollBy(0,line.getBoundingClientRect().top-y);schedule();
      }
    }
    type.blur();
  });
  window.addEventListener('pagehide',remember);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)remember();});
  function reset(){
    clearTimeout(savedTimer);
    current=null;coverLabel=displayed=currentTitle='';
    picker=null;
  }
  paintFont();
  return {mark,update,reset,landing};
}
