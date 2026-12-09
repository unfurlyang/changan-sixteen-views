(()=>{'use strict';
const tasks=new Set();let pending=false,observer;
function flush(){pending=false;for(const fn of tasks)fn();}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(flush);}
function connect(){if(observer)return;const panels=document.getElementById('panels');if(!panels)return;observer=new MutationObserver(schedule);observer.observe(panels,{childList:true,subtree:true});schedule();}
window.ChanganProgram={voiceFiles:[],watchMount(fn){tasks.add(fn);connect();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',connect,{once:true});else schedule();}};
})();
