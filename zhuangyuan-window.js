(function () {
  'use strict';
  var root, frame, full = false, inView = false, pending = false, ready = false, nativeFull = false;
  var seals = { crown: false, belt: false, parade: false, bow: false, count: 0 };
  var source = './新增互动/状元礼/dist/index.html';
  function panel() { return document.getElementById('panel-etiquette'); }
  function active() {
    var p = panel();
    return !document.hidden && (full || !!(p && inView && p.isConnected && p.getAttribute('aria-hidden') !== 'true' && !p.hasAttribute('inert') && getComputedStyle(p).display !== 'none'));
  }
  function sync() {
    if (ready && frame) frame.contentWindow.postMessage({ type: 'changan-zhuangyuan-visibility', active: active() }, location.origin);
  }
  function setMode(value) {
    if (!root || full === !!value) return;
    full = !!value;
    if (full) {
      // Moving an iframe with appendChild reloads it. Use a state-preserving move
      // where available, or the browser's fullscreen top layer on older browsers.
      if (typeof document.body.moveBefore === 'function') document.body.moveBefore(root, null);
      else {
        nativeFull = true;
        if (root.requestFullscreen) root.requestFullscreen().catch(function () { nativeFull = false; setMode(false); });
        else { nativeFull = false; full = false; return; }
      }
    }
    else {
      var p = panel(), hero = p && p.querySelector('.eq-hero');
      if (nativeFull) {
        nativeFull = false;
        if (document.fullscreenElement === root) document.exitFullscreen().catch(function () {});
      } else if (hero && root.parentNode !== hero.parentNode) {
        if (typeof hero.parentNode.moveBefore === 'function') hero.parentNode.moveBefore(root, hero.nextSibling);
        else hero.after(root);
      }
      if (p && (p.getAttribute('aria-hidden') === 'true' || getComputedStyle(p).display === 'none') && window.Hub) window.Hub.open('etiquette');
    }
    root.classList.toggle('is-full', full);
    document.documentElement.classList.toggle('zy-lock', full);
    var button = root.querySelector('.zy-win__fs');
    button.textContent = full ? '⤡ 收起' : '⤢ 全屏';
    button.setAttribute('aria-label', full ? '退出全屏沉浸' : '全屏沉浸模式');
    if (window.__LENIS) {
      var method = full ? 'stop' : 'start';
      if (typeof window.__LENIS[method] === 'function') window.__LENIS[method]();
    }
    sync();
  }
  function mount() {
    var p = panel(), hero = p && p.querySelector('.eq-hero');
    if (!hero) return false;
    if (!root) {
      root = document.createElement('section');
      root.id = 'zyWindow'; root.className = 'zy-window';
      root.innerHTML = '<header class="zy-win__head"><div class="zy-win__tt"><span class="zy-win__rank">礼之序 · 沉浸体验</span><h3>状元礼 · 金榜至御前</h3></div><div class="zy-win__actions"><button type="button" class="zy-win__fs" aria-label="全屏沉浸模式">⤢ 全屏</button><button type="button" class="zy-win__return">回到礼之序</button></div></header>';
      frame = document.createElement('iframe');
      frame.className = 'zy-frame'; frame.title = '状元礼 · 第一至五幕修复版';
      frame.setAttribute('allow', 'autoplay; fullscreen');
      frame.addEventListener('load', function () { sync(); });
      root.appendChild(frame);
      root.querySelector('.zy-win__fs').onclick = function () { setMode(!full); };
      root.querySelector('.zy-win__return').onclick = function () { setMode(false); root.querySelector('.zy-win__fs').focus({ preventScroll: true }); };
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        // Load the supplied experience only when its chapter window comes into view.
        if (inView && !frame.getAttribute('src')) frame.src = source;
        sync();
      }, { threshold: 0 }).observe(root);
    }
    if (!full && !p.contains(root)) {
      if (root.isConnected && typeof hero.parentNode.moveBefore === 'function') hero.parentNode.moveBefore(root, hero.nextSibling);
      else hero.after(root);
    }
    sync();
    return true;
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; mount(); });
  }
  window.addEventListener('message', function (event) {
    if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin) return;
    var data = event.data;
    if (!data || data.type !== 'changan-zhuangyuan-state') return;
    ready = true;
    seals = data.seals;
    if (data.complete && seals.crown && seals.belt && seals.parade && seals.bow && window.__FRAG) {
      window.__FRAG.unlock('etiquette', 'mx-zhuangyuan');
    }
    if (data.escape && full) setMode(false);
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('fullscreenchange', function () { if (nativeFull && !document.fullscreenElement) setMode(false); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && full) { event.stopPropagation(); setMode(false); } }, true);
  new MutationObserver(schedule).observe(document.getElementById('panels') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-hidden', 'inert'] });
  new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  mount();
  window.__ZY = { mode: function () { return full ? 'full' : 'mini'; }, seals: function () { return Object.assign({}, seals); }, setMode: setMode, mount: mount, refresh: sync };
})();
