/* © 2026 Atlantis · 春和照相馆 · All rights reserved. See LICENSE.md for scope. */
import { $, $$, state, pressed } from '../session.js?v=e23dab39df8d';

// All the crops below refer to the original prints. Only the viewing window moves.
// No stored pointer samples, timing, pressure, or account information.
export function bindAlbumTools({sounds, chooseSeat, selectPlate, toggleLoupe, schedule, invalidatePlates}) {
  const svgNS = 'http://www.w3.org/2000/svg';
  function element(tag, cls, label) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (label) el.textContent = label;
    return el;
  }
  function button(title, cls, fn) {
    const b = element('button', 'tool-key ' + cls, title);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function changeLayout() {
    invalidatePlates();
    schedule();
  }
  const flip = (b, yes, on, off) => {
    pressed(b, yes);
    b.textContent = yes ? on : off;
  };
  const zhou = $('#zhou-pair');
  const loupe = zhou.querySelector('[data-action=loupe]');
  const plateName = zhou.querySelector('figcaption span');
  let previousPlate = 'father', wasZoomed = false;
  const twin = button('并排看椅子', 'twin-key', () => {
    parallel(!zhou.classList.contains('parallel'));
    sounds.play('paper');
  });
  pressed(twin, false);
  zhou.querySelector('.pair-strip').appendChild(twin);
  function parallel(show, selection) {
    if (show) {
      previousPlate = zhou.querySelector('[data-plate][aria-pressed=true]').dataset.plate;
      wasZoomed = zhou.classList.contains('zoomed');
      toggleLoupe(false);
      for (const s of zhou.querySelectorAll('.pair-window > span')) s.hidden = false;
      for (const b of zhou.querySelectorAll('[data-plate]')) pressed(b, false);
      plateName.textContent = '河街十二号　木椅局部';
      loupe.setAttribute('aria-label', '左为小相机，右为木箱相机。返回单张照片');
      pressed(loupe, true);
    } else {
      selectPlate(selection || previousPlate, true);
      toggleLoupe(selection ? false : wasZoomed);
    }
    zhou.classList.toggle('parallel', show);
    flip(twin, show, '收起对照', '并排看椅子');
    changeLayout();
  }
  zhou.addEventListener('click', (ev) => {
    if (!zhou.classList.contains('parallel')) return;
    const key = ev.target.closest('[data-plate], [data-action=loupe]');
    if (!key) return;
    parallel(false, key.dataset.plate);
    ev.stopPropagation();
    sounds.play('paper');
  });

  // Use the same aperture and the same origin for both prints even during a crossfade.
  const compare = $('.same');
  const enlarge = button('看局部', 'enlarge-key', () => {
    setDetail(!compare.classList.contains('detail-open'));
    sounds.play('paper');
  });
  enlarge.setAttribute('aria-label','放大母亲的鬓发和双手');
  pressed(enlarge,false);
  compare.querySelector('.compare-actions').appendChild(enlarge);
  function setDetail(on) {
    reflectTool(compare,enlarge,on,'看全照','看局部');
    enlarge.setAttribute('aria-label',on?'回到整张林家合影':'放大母亲的鬓发和双手');
  }
  function reflectTool(box, key, on, active, idle) {
    box.classList.toggle('detail-open',on);
    flip(key, on, active, idle);
  }
  // On a small screen the tiny white thread and the two red shoes cannot be compared at 1x.
  const contact = $('.contact-strip');
  const shoe = button('放大鞋跟', 'shoe-key', () => {
    reflectTool(contact,shoe,!contact.classList.contains('detail-open'),'退回原处','放大鞋跟');
    sounds.play('paper');
  });
  pressed(shoe,false);
  contact.appendChild(shoe);
  const returned = $('.returned');
  const closer = button('放大右一', 'face-key', () => {
    reflectTool(returned,closer,!returned.classList.contains('detail-open'),'看全照','放大右一');
    sounds.play('paper');
  });
  pressed(closer,false);
  returned.querySelector('figcaption').after(closer);
  const families = $$('[data-register]');
  const setups = [];
  let line = '', editing = null;
  const ring = (d) => {
    for(const holder of $$('.pencil-ring')) {
      let mark = holder.querySelector('svg');
      if (!d) {
        if (mark) mark.remove();
        holder.classList.remove('by-hand');
        continue;
      }
      if(!mark) {
        mark=traceView('-100 -110 200 220');
        holder.appendChild(mark);
        holder.classList.add('by-hand');
      }
      draw(mark,d);
    }
  };
  function traceView(view) {
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('viewBox',view);
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('preserveAspectRatio','none');
    for (const kind of ['wax','pencil']) {
      const p=document.createElementNS(svgNS,'path');
      p.setAttribute('class',kind);
      p.setAttribute('fill','none');
      p.setAttribute('stroke-linecap','round');
      p.setAttribute('stroke-linejoin','round');
      svg.appendChild(p);
    }
    return svg;
  }
  function draw(svg,d){
    for(const p of svg.querySelectorAll('path'))p.setAttribute('d',d);
  }
  // A light smoothing pass keeps a reader's own start, break, and unevenness.
  function path(points){
    if (!points.length) return '';
    let d='M'+points[0].join(' ');
    for(let i=1;i<points.length-1;i++){
      const a=points[i],b=points[i+1];
      d+='Q'+a.join(' ')+' '+Math.round((a[0]+b[0])/2)+' '+Math.round((a[1]+b[1])/2);
    }
    return d+'L'+points[points.length-1].join(' ');
  }
  function surrounds(points){
    let arc=0, x1=0,x2=0,y1=0,y2=0;
    for(let i=0;i<points.length;i++) {
      const [x,y]=points[i];
      x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
      if (i) {
        const [u,v]=points[i-1];
        arc+=Math.atan2(u*y-v*x,u*x+v*y);
      }
    }
    return points.length>=5&&x1<-36&&x2>36&&y1<-42&&y2>42&&Math.abs(arc)>4.05;
  }
  function makeInk(box){
    const front=box.querySelector('.print-front');
    const target=front.querySelector('[data-face="4"]');
    const note=box.querySelector('.person-note');
    const book=box.classList.contains('family');
    const tools=element('div','pencil-tools');
    const pad=element('div','pencil-pad');
    const lens=element('div','pencil-crop');
    const label=element('span','pencil-step','右一');
    const glass=traceView('-270 -180 540 360');
    // Copy the original image URL only while this local inspection is open.
    // The native photo remains the no-drag and keyboard path.
    const photo=element('img');
    photo.alt='';
    photo.draggable=false;
    photo.addEventListener('load',()=>{
      photo.classList.add('scan-ready');
      photo.classList.remove('scan-missing');
    });
    photo.addEventListener('error',()=>{
      photo.classList.remove('scan-ready');
      photo.classList.add('scan-missing');
    });
    front.querySelector('.seat-print').addEventListener('load',ev=>{
      if(editing===self&&photo.src!==ev.target.src)photo.src=ev.target.src;
    });
    const mark=button('拿铅笔画圈','pencil-key',()=>editing===self?close(true):open());
    const single=button('点一下留圈','simple-key',()=>accept(''));
    const reverse=box.querySelector('[data-action=reverse]');
    let pen=null,points=[],oldText='';
    pad.hidden=true;
    single.hidden=true;
    lens.append(photo,glass,label);
    pad.appendChild(lens);
    if(reverse) {
      reverse.before(tools);
      tools.appendChild(reverse);
    } else note.after(tools);
    tools.append(mark,single);
    front.appendChild(pad);
    function text(){
      mark.hidden = !!state.sent || box.classList.contains('turn') || (!book && state.verified) || !window.PointerEvent;
      if(editing===self){
        mark.textContent='收起铅笔';
        pressed(mark,true);
      } else {
        mark.textContent=state.verified?'重画圈记':'拿铅笔画圈';
        pressed(mark,false);
      }
      if(!book)tools.hidden=mark.hidden;
    }
    function open(){
      if(state.sent||box.classList.contains('turn')||box.closest('[hidden]'))return;
      if (editing) editing.close();
      oldText=note.textContent;
      editing=self;
      const selected=front.querySelector('.seat-print');
      photo.dataset.art=selected.dataset.art;
      photo.src=selected.src;
      photo.classList.toggle('scan-missing', selected.classList.contains('scan-missing'));
      draw(glass,line);
      pad.hidden=single.hidden=false;
      for(const b of front.querySelectorAll('button'))b.inert=true;
      if(reverse)reverse.hidden=true;
      box.classList.add('writing');
      note.textContent='沿着脸画个圈，或点一下留圈。';
      text();
      const pos=pad.getBoundingClientRect();
      const top=$('.masthead').getBoundingClientRect().bottom+6;
      if(pos.top < top || pos.bottom>innerHeight) window.scrollBy(0,pos.top-top-6);
      changeLayout();
    }
    function clearStroke(){
      if(pen!==null&&glass.hasPointerCapture(pen))glass.releasePointerCapture(pen);
      pen=null;
      points=[];
      draw(glass,line);
    }
    function close(focus=false){
      if (editing!==self)return;
      editing=null;
      clearStroke();
      pad.hidden=single.hidden=true;
      if(reverse)reverse.hidden=false;
      for(const b of front.querySelectorAll('button'))b.inert=false;
      box.classList.remove('writing');
      note.textContent=oldText;
      text();
      if(focus&&!mark.hidden)mark.focus({preventScroll:true});
      changeLayout();
    }
    function accept(d){
      if(editing!==self||state.sent)return;
      close();
      line=d;
      ring(line);
      chooseSeat(target);
      refresh();
      if(book)mark.focus({preventScroll:true});
    }
    function coord(ev){
      const point=glass.createSVGPoint();
      point.x=ev.clientX;point.y=ev.clientY;
      const matrix=glass.getScreenCTM();
      if(!matrix)return null;
      const q=point.matrixTransform(matrix.inverse());
      return [Math.max(-269,Math.min(269,Math.round(q.x))),Math.max(-179,Math.min(179,Math.round(q.y)))];
    }
    function start(ev) {
      if(editing!==self || pen!==null || ev.button!==0 || ev.isPrimary===false)return;
      const pt=coord(ev);
      if(!pt)return;
      ev.preventDefault();
      glass.setPointerCapture(ev.pointerId);
      pen=ev.pointerId;
      points=[pt];
      draw(glass,'');
    }
    function move(ev){
      if(pen!==ev.pointerId)return;
      const pt=coord(ev),prev=points[points.length-1];
      if(!pt||Math.hypot(pt[0]-prev[0],pt[1]-prev[1])<2.4)return;
      if(points.length>=220)points=points.filter((_,i)=>i%2===0);
      points.push(pt);
      draw(glass,path(points));
    }
    function end(ev){
      if(ev.pointerId!==pen)return;
      if(ev.type!=='pointerup'){clearStroke();return;}
      move(ev);
      const d=path(points), encircled=surrounds(points);
      const tap=points.length<5&&Math.hypot(...points[0])<111&&Math.hypot(...points[points.length-1])<111;
      clearStroke();
      if(encircled)accept(d);
      else if(tap)accept('');
      else note.textContent='没圈住脸。可以重画，也可以点一下留圈。';
    }
    glass.addEventListener('touchstart',ev=>{
      if(editing===self&&ev.touches.length===1&&ev.cancelable)ev.preventDefault();
      else if(ev.touches.length>1)clearStroke();
    },{passive:false});
    glass.addEventListener('pointerdown',start);
    glass.addEventListener('pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])glass.addEventListener(type,end);
    const self={close,text,clearStroke,box};
    return self;
  }
  for(const box of families)setups.push(makeInk(box));
  function refresh(){
    if(editing&&(state.sent||editing.box.closest('[hidden]')))editing.close();
    for(const s of setups)s.text();
  }
  for (const b of $$('[data-action=reverse]')) b.addEventListener('click',()=>requestAnimationFrame(refresh));
  document.addEventListener('keydown',(e)=>{
    if(e.key==='Escape'&&editing&&!$('dialog[open]')){e.preventDefault();editing.close(true);}
  });
  window.addEventListener('blur',()=>{if(editing)editing.clearStroke();});
  document.addEventListener('click',e=>{
    if(editing && e.target.closest('button,a')&&!editing.box.contains(e.target)) editing.close();
  },true);
  function reset(){
    if(editing)editing.close();
    line='';ring('');
    wasZoomed=false;
    parallel(false,'father');
    setDetail(false);
    reflectTool(contact,shoe,false,'退回原处','放大鞋跟');
    reflectTool(returned,closer,false,'看全照','放大右一');
    refresh();
  }
  return {refresh,reset};
}
