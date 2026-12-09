(function () {
  'use strict';
  const source = './新增互动/丝路万象/双击打开-丝路地图.html';
  let dialog, host, frame, heading, returnTo, owner, timer, fullscreenButton;
  let pending = false, expanded = false, nativeFull = false;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function close() {
    if (!dialog || !dialog.open) return;
    if (nativeFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    nativeFull = false;
    setExpanded(false);
    dialog.close();
  }
  function setExpanded(value) {
    expanded = value;
    dialog.classList.toggle('is-expanded', value);
    fullscreenButton.textContent = value ? '退出全屏' : '全屏观看';
  }
  function build() {
    if (dialog) return;
    dialog = element('dialog', 'silk-dialog');
    dialog.setAttribute('aria-labelledby', 'silk-dialog-title');
    const header = element('header', 'silk-dialog-head');
    heading = element('h2', '', '丝路万象');
    heading.id = 'silk-dialog-title';
    const actions = element('div', 'silk-dialog-actions');
    const full = element('button', '', '全屏观看');
    fullscreenButton = full;
    const exit = element('button', '', '返回商之脉');
    full.type = exit.type = 'button';
    full.onclick = () => {
      if (expanded) {
        if (nativeFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
        nativeFull = false;
        setExpanded(false);
      } else {
        setExpanded(true);
        // Dialogs cannot themselves enter native fullscreen. Expand the root;
        // the viewport layout also works in browsers without native fullscreen.
        document.documentElement.requestFullscreen?.().then(() => {
          if (dialog.open && expanded) nativeFull = true;
          else document.exitFullscreen().catch(() => {});
        }).catch(() => {});
      }
    };
    document.addEventListener('fullscreenchange', () => {
      if (nativeFull && !document.fullscreenElement) { nativeFull = false; setExpanded(false); }
    });
    exit.onclick = close;
    actions.append(full, exit);
    header.append(heading, actions);
    host = element('div', 'silk-dialog-host');
    dialog.append(header, host);
    document.body.append(dialog);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('close', () => {
      clearTimeout(timer);
      host.replaceChildren();
      frame = null;
      owner = null;
      returnTo?.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
    window.addEventListener('keydown', event => {
      if (!dialog.open) return;
      event.stopImmediatePropagation();
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    }, true);
  }
  function load() {
    clearTimeout(timer);
    host.replaceChildren();
    const loading = element('div', 'silk-dialog-loading');
    loading.setAttribute('role', 'status');
    const text = element('p', '', '正在展开丝路画卷…');
    const retry = element('button', '', '重新加载');
    retry.type = 'button';
    retry.hidden = true;
    retry.onclick = load;
    const standalone = element('a', '', '在独立页面打开');
    standalone.href = source;
    standalone.target = '_blank';
    standalone.rel = 'noopener';
    standalone.hidden = true;
    loading.append(text, retry, standalone);
    frame = element('iframe', 'silk-dialog-frame');
    frame.title = '丝路万象：海陆丝路、城市故事与六件珍货';
    frame.allow = 'fullscreen';
    frame.setAttribute('allowfullscreen', '');
    const current = frame;
    current.onload = () => {
      if (current !== frame || !dialog.open) return;
      try {
        if (!current.contentDocument?.querySelector('#map-art')) {
          clearTimeout(timer);
          text.textContent = '画卷未能加载，请重试或在独立页面打开。';
          retry.hidden = standalone.hidden = false;
          return;
        }
      } catch (_) {}
      clearTimeout(timer);
      loading.remove();
      // Keep the supplied map untouched. Escape first dismisses its own details.
      try {
        const child = current.contentDocument;
        child.addEventListener('keydown', event => {
          if (event.key !== 'Escape' || child.querySelector('dialog[open]') ||
              child.querySelector('#route-closeup:not([hidden]), #story-panel:not([hidden])')) return;
          event.preventDefault();
          close();
        });
      } catch (_) { /* The external return button always remains available. */ }
    };
    current.onerror = () => {
      text.textContent = '画卷未能加载，请重试或在独立页面打开。';
      retry.hidden = standalone.hidden = false;
    };
    host.append(current, loading);
    current.src = source;
    timer = setTimeout(() => {
      text.textContent = '画卷加载时间较长，可重新加载或在独立页面打开。';
      retry.hidden = standalone.hidden = false;
    }, 20000);
  }
  function mount() {
    const panel = document.getElementById('panel-commerce');
    const lead = panel?.querySelector('.mod--commerce .mod__lead');
    if (lead && !panel.querySelector('.silk-entry')) {
      const entry = element('section', 'silk-entry');
      entry.setAttribute('aria-labelledby', 'silk-entry-title');
      const image = element('img', 'silk-entry-image');
      image.src = './新增互动/丝路万象/silk-road-map.png';
      image.alt = '丝路万象地图，山川间的城池、驼队与海上商船';
      image.loading = 'lazy';
      image.width = 1600;
      image.height = 1067;
      const content = element('div', 'silk-entry-content');
      const title = element('h3', '', '丝路万象');
      title.id = 'silk-entry-title';
      const intro = element('p', 'silk-entry-intro', '循驼铃越山海，随帆影看珍货。');
      const description = element('p', 'silk-entry-description', '展开海陆丝路，探访沿途城池；跟随商队与商船，细看六件珍货的实物照片，把一路故事收进行囊。');
      const button = element('button', 'silk-entry-launch', '展开丝路万象');
      button.type = 'button';
      button.setAttribute('aria-haspopup', 'dialog');
      const open = event => {
        build();
        owner = panel;
        returnTo = event.currentTarget;
        dialog.showModal();
        load();
      };
      content.append(title, intro, description, button);
      const cover = element('button','silk-entry-cover');
      cover.type = 'button';
      cover.setAttribute('aria-label', '展开丝路万象互动地图');
      cover.setAttribute('aria-haspopup', 'dialog');
      cover.append(image);
      cover.onclick = button.onclick = open;
      entry.append(cover, content);
      lead.after(entry);
    }
    if (owner && (!owner.isConnected || owner.getAttribute('aria-hidden') === 'true' ||
        document.body.dataset.view !== 'module')) close();
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; mount(); });
  }
  function init() {
    mount();
    const panels = document.getElementById('panels');
    if (panels) new MutationObserver(schedule).observe(panels, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['aria-hidden']
    });
    new MutationObserver(schedule).observe(document.body, {
      attributes: true, attributeFilter: ['data-view']
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
