(function(){
  'use strict';
  let enabled=true,blocked=false,opening=null,button=null;
  const contexts=new Set(),media=new Map();
  function render(){
    if(!button)return;
    button.textContent=blocked&&enabled?'开启声音':enabled?'声音 · 开':'声音 · 关';
    button.setAttribute('aria-pressed',String(enabled&&!blocked));
    button.setAttribute('aria-label',enabled&&!blocked?'关闭网页声音':'开启网页声音');
  }
  for(const key of ['AudioContext','webkitAudioContext']){
    const Native=window[key];if(!Native)continue;
    function TrackedContext(...args){
      const context=new Native(...args),resume=context.resume.bind(context);
      contexts.add(context);
      context.resume=function(){return enabled?resume():Promise.resolve();};
      context.addEventListener('statechange',()=>{if(context.state==='closed')contexts.delete(context);});
      if(!enabled)context.suspend().catch(()=>{});
      return context;
    }
    TrackedContext.prototype=Native.prototype;Object.setPrototypeOf(TrackedContext,Native);window[key]=TrackedContext;
  }
  function track(element){
    if(media.has(element))return;
    media.set(element,element.muted);
    element.addEventListener('volumechange',()=>{if(!enabled&&!element.muted)element.muted=true;});
    if(!enabled)element.muted=true;
  }
  function setOn(value){
    enabled=!!value;blocked=false;
    for(const [element,wasMuted] of media){
      if(!element.isConnected){media.delete(element);continue;}
      element.muted=enabled?wasMuted:true;
    }
    if(opening?.isConnected){opening.muted=!enabled;opening.volume=.5;if(enabled&&!opening.ended)opening.play().catch(()=>{blocked=true;render();});}
    for(const context of contexts){if(enabled&&!document.hidden)context.resume().catch(()=>{});else context.suspend().catch(()=>{});}
    if(!enabled)window.speechSynthesis?.cancel();
    render();window.dispatchEvent(new CustomEvent('changan-sound-change',{detail:{enabled}}));
  }
  const nativeSpeak=window.speechSynthesis?.speak.bind(window.speechSynthesis);
  if(nativeSpeak)window.speechSynthesis.speak=function(utterance){if(enabled)nativeSpeak(utterance);};
  window.__ChanganSound={isOn:()=>enabled,isBlocked:()=>blocked,markBlocked(){blocked=true;render();},setOn,
    registerOpening(video){video.volume=.5;opening=video;track(video);media.set(video,false);},
    status:()=>({enabled,blocked,contexts:[...contexts].map(c=>c.state)})};
  const oldControls='#soundDock,#audioHUD,#bgBar,#bgmDock,#bgmBtn,#bgmVolWrap,#bgmTip,.qav-ctl';
  function mount(){
    document.querySelectorAll(oldControls).forEach(node=>node.remove());
    document.querySelectorAll('audio,video').forEach(track);
    button=document.createElement('button');button.type='button';button.id='siteSoundToggle';
    button.addEventListener('click',event=>{event.stopPropagation();setOn(blocked?true:!enabled);});
    button.addEventListener('keydown',event=>{if(event.key===' '||event.key==='Enter')event.stopPropagation();});
    document.body.append(button);render();
    new MutationObserver(records=>{
      for(const record of records)for(const node of record.addedNodes){
        if(node.nodeType!==1)continue;
        if(node.matches(oldControls)){node.remove();continue;}
        node.querySelectorAll(oldControls).forEach(element=>element.remove());
        if(node.matches('audio,video'))track(node);
        node.querySelectorAll('audio,video').forEach(track);
      }
    }).observe(document.body,{childList:true,subtree:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(mount,0),{once:true});else setTimeout(mount,0);
})();
