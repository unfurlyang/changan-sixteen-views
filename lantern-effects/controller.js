import { mountMicroSlats } from './micro-slats.js';

let lantern=null,micro=null,rootObserver=null,focusObserver=null;
function sync() {
  const nextLantern=document.getElementById('lzRoot');
  if(nextLantern && nextLantern!==lantern) {
    lantern=nextLantern;
    const container=document.createElement('div');
    container.className='lp-microslats';container.setAttribute('aria-hidden','true');
    lantern.prepend(container);
    try { micro=mountMicroSlats(container); } catch(error) { console.warn('[MicroSlats] Static background retained:',error.message); container.remove(); }
    rootObserver=new MutationObserver(sync);rootObserver.observe(lantern,{attributes:true,attributeFilter:['class']});
    const focus=lantern.querySelector('.lp-focus');
    if(focus){focusObserver=new MutationObserver(sync);focusObserver.observe(focus,{attributes:true,attributeFilter:['class']});}
  }
  const opening=document.getElementById('lzOpening');
  if(micro) {
    const active=!document.hidden && !opening && document.body.getAttribute('data-view')!=='module' && lantern.classList.contains('lp-built') && !lantern.querySelector('.lp-focus.lp-on');
    micro.setActive(active);
  }
}
const bodyObserver=new MutationObserver(sync);
bodyObserver.observe(document.body,{childList:true,attributes:true,attributeFilter:['data-view']});
const entryObserver=new MutationObserver(sync);
let openingWatch=null;
function watchOpening() {
  const opening=document.getElementById('lzOpening');
  if(opening!==openingWatch){entryObserver.disconnect();openingWatch=opening;if(opening)entryObserver.observe(opening,{attributes:true,attributeFilter:['class']});}
  sync();
}
const openingObserver=new MutationObserver(watchOpening);
openingObserver.observe(document.body,{childList:true});
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',()=>{micro?.destroy();bodyObserver.disconnect();entryObserver.disconnect();openingObserver.disconnect();rootObserver?.disconnect();focusObserver?.disconnect();});
window.__ChanganEffects={status:()=>({micro:micro?.status()||null})};
document.addEventListener('DOMContentLoaded',watchOpening,{once:true});
watchOpening();
