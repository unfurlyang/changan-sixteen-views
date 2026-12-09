(() => {
  'use strict';
  const exhibits = [
    {id:'art', title:'宫乐入境', path:'./新增互动/宫乐/宫乐入境/index.html',
      route:['选画','入画','拖动转动','滚轮靠近']},
    {id:'military', title:'唐代武器展馆', path:'./新增互动/武库/index.html',
      route:['选择展区','点选器物','旋转细看']},
  ];
  const mounted = new Map();
  const el = (tag, name, content) => {
    const node = document.createElement(tag);
    if (name) node.className = name;
    if (content) node.textContent = content;
    return node;
  };

  function toggleExpanded(entry, expand) {
    entry.classList.toggle('cw-expanded', expand);
    const button = entry.querySelector('.cw-full');
    button.textContent = expand ? '退出全屏' : '全屏';
    button.setAttribute('aria-pressed', String(expand));
  }
  function close() {
    mounted.forEach(({entry}) => {
      if (!entry.classList.contains('cw-expanded')) return;
      if (document.fullscreenElement === entry) document.exitFullscreen().catch(() => {});
      toggleExpanded(entry, false);
    });
  }

  function attach(spec, panel, lead) {
    const entry = el('section','cw-entry cw-exhibit');
    entry.dataset.cw = spec.id;
    const header = el('header','cw-exhibit-head');
    const title = el('h3','',spec.title);
    const full = el('button','cw-launch cw-full','全屏');
    full.type = 'button';
    full.setAttribute('aria-pressed','false');
    const guide = el('ol','cw-exhibit-guide');
    guide.setAttribute('aria-label','体验路径');
    spec.route.forEach(step => guide.append(el('li','',step)));
    const stage = el('div','cw-exhibit-stage');
    const frame = el('iframe');
    frame.title = spec.title;
    frame.allow = 'fullscreen';
    frame.setAttribute('allowfullscreen','');
    frame.loading = 'lazy';
    frame.src = spec.path;
    stage.append(frame);
    header.append(title,full);
    entry.append(header,guide,stage);
    lead.after(entry);
    full.onclick = () => {
      if (entry.classList.contains('cw-expanded')) { close(); return; }
      toggleExpanded(entry,true);
      entry.requestFullscreen?.().catch(() => {});
    };
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && entry.classList.contains('cw-expanded')) toggleExpanded(entry,false);
    });
    mounted.set(spec.id,{entry,panel});
  }
  function mount() {
    for (const spec of exhibits) {
      const panel = document.querySelector('#panels > #panel-' + spec.id);
      const lead = panel?.querySelector('.mod__lead');
      if (!lead || panel.querySelector('[data-cw="' + spec.id + '"]')) continue;
      attach(spec,panel,lead);
    }
    if ([...mounted.values()].some(({entry,panel}) => entry.classList.contains('cw-expanded') &&
      (!panel.isConnected || panel.getAttribute('aria-hidden') === 'true' || document.body.dataset.view !== 'module'))) close();
  }
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; mount(); });
  }
  function init() {
    mount();
    const root = document.querySelector('#panels');
    if (root) new MutationObserver(schedule).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-hidden']});
    new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['data-view']});
  }
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && [...mounted.values()].some(({entry}) => entry.classList.contains('cw-expanded'))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    }
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  window.ChanganAddedWindows = {
    close,
    snapshot:() => ({chapters:[...mounted.keys()],open:[...mounted.values()].some(({entry}) => entry.classList.contains('cw-expanded'))})
  };
})();
