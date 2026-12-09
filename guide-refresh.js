(function(){
 'use strict';
 // Retain legacy elements for their callers, but give this soundtrack one owner.
 const nativePlay=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){if(this.id==='bgm'){this.pause();this.muted=true;return Promise.resolve();}return nativePlay.apply(this,arguments);};
 function init(){
  const music=document.createElement('audio');music.id='changanTangMusic';music.src='./hub/assets/audio/tanggong-yeyan-inst-user.ogg';music.loop=true;music.preload='auto';music.volume=.5;document.body.append(music);
  let busy=false,drag=null,suppressClick=false,position=null,figure=null,guide=null,size=.5,selected=false;
  try{position=JSON.parse(localStorage.getItem('changan.guide.free-position.v1'));}catch(_){}
  function soundOn(){return window.__ChanganSound?.isOn()!==false;}
  function syncMusic(){
   const opening=document.getElementById('lzOpening');
   const competing=[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.muted&&!v.ended&&v.getBoundingClientRect().width>0&&v.getBoundingClientRect().height>0&&(v.webkitAudioDecodedByteCount>0||v.audioTracks?.length>0||v.mozHasAudio));
   const shouldPlay=soundOn()&&!document.hidden&&!opening&&![...document.querySelectorAll('dialog:modal')].some(d=>{const r=d.getBoundingClientRect(),s=getComputedStyle(d);return r.width>80&&r.height>80&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0;})&&!competing;
   const volume=window.speechSynthesis?.speaking ? .18:.5;
   if(music.volume!==volume)music.volume=volume;
   music.muted=!soundOn();
   if(!shouldPlay){music.pause();return;}
   if(music.paused&&!busy){busy=true;music.play().then(()=>{if(window.__ChanganSound?.isOn()&&window.__ChanganSound?.isBlocked())window.__ChanganSound.setOn(true);}).catch(error=>{if(error.name==='NotAllowedError')window.__ChanganSound?.markBlocked();}).finally(()=>{busy=false;});}
  }
  function visibleRect(node){if(!node)return null;const r=node.getBoundingClientRect(),s=getComputedStyle(node);return r.width&&r.height&&s.visibility!=='hidden'&&s.display!=='none'?r:null;}
  function blockers(){return [...document.querySelectorAll('#siteSoundToggle,#fragSeal,#guideSum,.sm-entry,.br-entry,#lzRoot .lp-counter')].map(visibleRect).filter(Boolean);}
  function overlaps(a,b){return a.x<b.right+8&&a.x+a.w>b.left-8&&a.y<b.bottom+8&&a.y+a.h>b.top-8;}
  function place(x,y,avoid){
   if(!figure||!guide)return;
   guide.dataset.freePosition='';
   const r=figure.getBoundingClientRect(),g=guide.getBoundingClientRect(),w=r.width,h=r.height;
   if(!w||!h)return;
   const maxX=Math.max(8,innerWidth-w-8),maxY=Math.max(8,innerHeight-h-8);
   const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));x=clamp(x,8,maxX);y=clamp(y,8,maxY);
   if(avoid){const fixed=blockers();for(let pass=0;pass<6;pass++){
    const hit=fixed.find(b=>overlaps({x,y,w,h},b));if(!hit)break;
    const candidates=[[hit.left-w-12,y],[hit.right+12,y],[x,hit.top-h-12],[x,hit.bottom+12]].map(([a,b])=>[clamp(a,8,maxX),clamp(b,8,maxY)]).filter(([a,b])=>!fixed.some(c=>overlaps({x:a,y:b,w,h},c)));
    if(!candidates.length)break;candidates.sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y));[x,y]=candidates[0];
   }}
   guide.dataset.freePosition='';guide.toggleAttribute('data-caption-left',x>innerWidth/2);
   guide.style.setProperty('left',(x-(r.left-g.left))+'px','important');guide.style.setProperty('top',(y-(r.top-g.top))+'px','important');guide.style.setProperty('right','auto','important');guide.style.setProperty('bottom','auto','important');
   const caption=guide.querySelector('.gd__sub');
   if(caption){const c=caption.getBoundingClientRect();let cx=x>innerWidth/2?x-c.width-10:x+w+10,cy=y;
    if(w+c.width+28>innerWidth){cx=x+(w-c.width)/2;cy=y>innerHeight/2?y-c.height-10:y+h+10;}
    cx=clamp(cx,8,Math.max(8,innerWidth-c.width-8));cy=clamp(cy,8,Math.max(8,innerHeight-c.height-8));
    caption.style.setProperty('position','fixed','important');caption.style.setProperty('left',cx+'px','important');caption.style.setProperty('top',cy+'px','important');caption.style.setProperty('right','auto','important');
   }
   position={x:x/Math.max(1,innerWidth-w),y:y/Math.max(1,innerHeight-h)};
  }
  function bind(){const next=document.querySelector('.gd__fig');if(!next||next===figure)return;figure=next;guide=next.closest('.gd');figure.title='左键点选后滚轮缩放；拖动调整位置；Esc取消点选';figure.style.setProperty('--guide-scale',String(size));if(position){const r=figure.getBoundingClientRect();place(position.x*(innerWidth-r.width),position.y*(innerHeight-r.height),true);}}
  function finish(event){if(!drag||event.pointerId!==drag.id)return;const wasMoved=drag.moved;drag=null;guide.classList.remove('is-free-drag');if(wasMoved){const r=figure.getBoundingClientRect();place(r.left,r.top,true);try{localStorage.setItem('changan.guide.free-position.v1',JSON.stringify(position));}catch(_){}suppressClick=true;setTimeout(()=>{suppressClick=false;},300);}try{figure.releasePointerCapture(event.pointerId);}catch(_){} }
  window.addEventListener('pointerdown',event=>{bind();if(event.button!==0||!event.isPrimary||!event.target.closest('.gd__fig'))return;const r=figure.getBoundingClientRect();drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:r.left,top:r.top,moved:false};figure.setPointerCapture(event.pointerId);event.preventDefault();event.stopImmediatePropagation();},true);
  window.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.id)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;guide.classList.add('is-free-drag');place(drag.left+dx,drag.top+dy,false);event.preventDefault();event.stopImmediatePropagation();},true);
  window.addEventListener('pointerup',finish,true);window.addEventListener('pointercancel',finish,true);
  window.addEventListener('click',event=>{
   if(event.target.closest('.gd__fig')){
    event.preventDefault();event.stopImmediatePropagation();
    if(suppressClick){suppressClick=false;return;}
    selected=true;figure.setAttribute('data-resize-selected','');figure.focus({preventScroll:true});
   }else{selected=false;figure?.removeAttribute('data-resize-selected');}
  },true);
  window.addEventListener('wheel',event=>{
   if(!selected||!figure||!event.deltaY)return;
   event.preventDefault();event.stopImmediatePropagation();
   const r=figure.getBoundingClientRect();size=Math.max(.25,Math.min(1,Math.round((size+(event.deltaY<0?.05:-.05))*100)/100));
   figure.style.setProperty('--guide-scale',String(size));place(r.left,r.top,true);
  },{capture:true,passive:false});
  window.addEventListener('keydown',event=>{if(event.key==='Escape'&&selected){selected=false;figure?.removeAttribute('data-resize-selected');event.preventDefault();event.stopImmediatePropagation();}},true);
  window.addEventListener('keydown',event=>{if(!figure||!figure.contains(document.activeElement)||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;const r=figure.getBoundingClientRect(),step=event.shiftKey?32:16;place(r.left+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0),r.top+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0),true);event.preventDefault();event.stopImmediatePropagation();try{localStorage.setItem('changan.guide.free-position.v1',JSON.stringify(position));}catch(_){}},true);
  window.addEventListener('resize',()=>{if(position&&figure){const r=figure.getBoundingClientRect();place(position.x*(innerWidth-r.width),position.y*(innerHeight-r.height),true);}});
  document.addEventListener('visibilitychange',syncMusic);window.addEventListener('changan-sound-change',syncMusic);window.addEventListener('pointerup',syncMusic);
  new MutationObserver(()=>{bind();syncMusic();}).observe(document.body,{childList:true});
  const timer=setInterval(()=>{bind();syncMusic();},750);window.addEventListener('pagehide',()=>{clearInterval(timer);music.pause();},{once:true});bind();syncMusic();
  window.__ChanganGuideRefresh={music,position:()=>position,size:()=>size,selected:()=>selected};
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0),{once:true});else setTimeout(init,0);
})();
