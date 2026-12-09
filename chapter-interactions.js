(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const create = (tag, name, text) => {
    const el = document.createElement(tag);
    el.className = name;
    if (text) el.textContent = text;
    return el;
  };

  const scenes = {
    618: ['唐朝建立', '李渊称帝，沿用隋代都城的格局，改大兴为长安。'],
    634: ['大明宫始建', '龙首原上开始营建宫殿，后来形成唐长安的大明宫。'],
    754: ['盛唐长安', '安史之乱前夕，里坊、街市和往来商旅构成了盛唐都城的日常。'],
    904: ['唐廷东迁', '唐廷被迫迁往洛阳，长安宫室的木材也被拆运。'],
    1937: ['抗战中的西安', '战时城门内外，行人、车马与后方运输仍在延续。'],
    2023: ['今日西安', '城墙与现代楼宇并立。2023 年西安地区生产总值为 12,010.76 亿元。'],
  };

  function wireTimeline(timeline) {
    const rows = [...timeline.querySelectorAll('.now__tl-row')];
    if (!rows.length || timeline.dataset.scenes) return;
    timeline.dataset.scenes = '1';
    const track = create('div', 'now-scene-track');
    const preview = create('figure', 'now-scene-preview');
    preview.id = 'nowTimelineScene';
    const art = create('img', 'now-scene-image');
    const caption = create('figcaption', 'now-scene-caption');
    const title = create('b', '');
    const summary = create('p', '');
    caption.append(title, summary);
    preview.append(art, caption);
    preview.setAttribute('aria-live', 'polite');
    [...timeline.children].forEach(child => track.append(child));
    timeline.append(track, preview);

    function show(row, year) {
      const [name, description] = scenes[year];
      rows.forEach(item => {
        item.classList.toggle('is-scene-active', item === row);
        item.querySelector('button').setAttribute('aria-pressed', String(item === row));
      });
      row.classList.add('is-scene-seen');
      art.src = './hub/assets/images/chapters/now/timeline-' + year + '-v01.webp';
      art.alt = year + ' 年 · ' + name + '，生成插画';
      title.textContent = year + ' · ' + name;
      summary.textContent = description;
      if (!reduced.matches) art.animate([{opacity:.35}, {opacity:1}], {duration:420});
    }

    rows.forEach(row => {
      const year = row.querySelector('.now__tl-year').textContent.trim();
      const button = create('button', 'now__tl-dot');
      button.type = 'button';
      button.setAttribute('aria-label', year + ' · ' + scenes[year][0]);
      button.setAttribute('aria-controls', preview.id);
      row.querySelector('.now__tl-dot').replaceWith(button);
      row.addEventListener('click', () => show(row, year));
    });
    show(rows[0], rows[0].querySelector('.now__tl-year').textContent.trim());
  }

  const nightViews = [
    ['钟楼夜环', '钟楼是画面中的静点，车道上的红白光迹把环岛的流动带了出来。'],
    ['大雁塔北广场', '喷泉从广场两侧向中轴汇聚，水柱和蓝绿灯光把塔前的空间拉开。'],
    ['大唐不夜城', '楼檐与红灯沿着步行街延伸，灯下不断经过的游人让街景有了层次。'],
    ['西安城墙灯会', '灯组从城墙延展到步道，近处是结伴而行的人，远处是一重又一重灯影。'],
  ];

  function wireNightGallery(gallery) {
    const items = [...gallery.querySelectorAll('figure')];
    if (items.length !== nightViews.length || gallery.dataset.views) return;
    gallery.dataset.views = '1';
    const stage = create('figure', 'xi-night-stage');
    stage.id = 'xiNightScene';
    const image = create('img', 'xi-night-image');
    const caption = create('figcaption', 'xi-night-caption');
    const title = create('b', '');
    const desc = create('p', '');
    caption.setAttribute('aria-live', 'polite');
    caption.append(title, desc);
    stage.append(image, caption);
    gallery.before(stage);
    const buttons = items.map((figure, i) => {
      const button = create('button', 'xi-night-select');
      button.type = 'button';
      button.setAttribute('aria-controls', stage.id);
      button.setAttribute('aria-label', '观看' + nightViews[i][0]);
      figure.firstElementChild.before(button);
      button.append(figure.querySelector('img'));
      button.addEventListener('click', () => select(i));
      return button;
    });

    function select(i) {
      const original = buttons[i].querySelector('img');
      image.src = original.getAttribute('src');
      image.alt = nightViews[i][0];
      title.textContent = nightViews[i][0];
      desc.textContent = nightViews[i][1];
      buttons.forEach((button, idx) => button.setAttribute('aria-pressed', String(idx === i)));
      image.getAnimations().forEach(animation => animation.cancel());
      if (!reduced.matches) {
        image.animate([{transform:'scale(1.015)', opacity:.55}, {transform:'scale(1.065)', opacity:1, offset:.25},
          {transform:'scale(1.015)', opacity:1}], {duration:4100,easing:'ease-out'});
      }
    }
    select(0);
  }

  function wireCustoms(timeline) {
    if (timeline.dataset.reveal) return;
    const nodes = [...timeline.querySelectorAll('.dz-axis .dz-node')];
    if (!nodes.length) return;
    timeline.dataset.reveal = '1';
    const months = ['正月十五','清明前后','五月初五','七月初七','八月十五','岁末'];
    const axis = timeline.querySelector('.dz-axis');
    const body = create('div', 'dz-year-layout');
    const detail = create('aside', 'dz-year-detail');
    const heading = create('h4', '');
    const intro = create('p', '', '点击左侧节令，查看这一日的习俗。');
    detail.id = 'customsSeasonDetail';
    detail.setAttribute('aria-live', 'polite');
    detail.append(heading, intro);
    axis.before(body);
    body.append(axis, detail);
    nodes.forEach((node, i) => {
      const name = node.querySelector('h4').textContent;
      const description = node.querySelector('p').textContent;
      const month = months[i] || node.querySelector('.dz-node__m').textContent;
      const button = create('button', 'dz-node-select');
      button.type = 'button';
      button.setAttribute('aria-controls', detail.id);
      button.setAttribute('aria-pressed', 'false');
      button.append(create('span','dz-node__m',month),create('b','',name));
      const dot = node.querySelector('.dz-node__dot');
      dot.setAttribute('aria-hidden', 'true');
      node.replaceChildren(dot, button);
      button.addEventListener('click', () => {
        nodes.forEach(other => {
          other.classList.toggle('is-season-active', other === node);
          other.querySelector('button').setAttribute('aria-pressed', String(other === node));
        });
        node.classList.add('is-season-seen');
        heading.textContent = name;
        intro.textContent = description;
        if (!reduced.matches) intro.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:750});
      });
    });
  }

  const militaryBindings = new WeakSet();
  let militaryPanelSequence = 0;
  function wireMilitary(section) {
    if (militaryBindings.has(section)) return;
    const panel = section.querySelector('.military-plate-explain') || create('div','military-plate-explain');
    let figures = [...section.querySelectorAll('.has-plate-note')];
    if (!figures.length) {
      const cards = section.querySelector('.dz-cards4');
      if (!cards) return;
      const plates = [...section.querySelectorAll('.dz-fan figure')];
      const notes = [...cards.querySelectorAll('article')].map(card => {
        const title = card.querySelector('h4')?.textContent.trim();
        return {title, description:card.querySelector('p')?.textContent.trim(),
          figure:plates.find(f => f.querySelector('figcaption')?.textContent.trim() === title)};
      });
      if (!notes.length || !notes.every(note => note.figure && note.description)) return;
      for (const {title, description, figure} of notes) {
        figure.classList.add('has-plate-note');
        figure.dataset.noteTitle = title;
        figure.dataset.noteText = description;
        const button = create('button','plate-note-button','简介');
        button.type = 'button';
        button.setAttribute('aria-label','查看'+title+'简介');
        figure.querySelector('figcaption').append(button);
      }
      figures = notes.map(note => note.figure);
      cards.replaceWith(panel);
    }
    militaryBindings.add(section);
    panel.hidden = true;
    panel.id = 'military-plate-explain-'+(++militaryPanelSequence);
    panel.setAttribute('aria-live','polite');
    let active;
    for (const figure of figures) {
      const button = figure.querySelector('.plate-note-button');
      button.setAttribute('aria-controls',panel.id);
      button.setAttribute('aria-expanded','false');
      figure.addEventListener('click', event => {
        event.stopPropagation();
        active?.setAttribute('aria-expanded','false');
        panel.hidden = active === button && !panel.hidden;
        if (panel.hidden) return;
        active = button;
        button.setAttribute('aria-expanded','true');
        panel.replaceChildren(create('strong','',figure.dataset.noteTitle),create('p','',figure.dataset.noteText));
        const close = create('button','plate-note-button','收起简介');
        close.type = 'button';
        close.onclick = () => {panel.hidden=true;button.setAttribute('aria-expanded','false');button.focus();};
        panel.append(close);
        if (!panel.closest('.module-panel__body')) return;
        const bounds = panel.getBoundingClientRect();
        if (bounds.bottom > innerHeight || bounds.top < 0) panel.scrollIntoView({block:'nearest'});
      });
    }
  }

  const tradeBindings = new WeakSet();
  function wireTrade(section) {
    if (tradeBindings.has(section)) return;
    const cards = section.querySelectorAll('.dz-cards4 article');
    if (!cards.length) return;
    tradeBindings.add(section);
    section.querySelector('.trade-card-preview')?.remove();
    const files = {'漕运':'caoyun','邸店':'didian','飞钱':'feiqian'};
    const preview = create('figure','trade-card-preview');
    preview.hidden = true;
    preview.setAttribute('aria-hidden','true');
    const image = create('img');
    image.alt = '';
    const label = create('figcaption');
    preview.append(image,label);
    section.append(preview);
    const close = () => {preview.hidden = true;};
    for (const card of cards) {
      const title = card.querySelector('h3,h4,strong')?.textContent.trim();
      if (!files[title]) continue;
      const src = './hub/assets/images/chapters/commerce/'+files[title]+'-v01.webp';
      const show = () => {image.src = src; label.textContent = title; preview.hidden = false;};
      card.tabIndex = 0;
      card.addEventListener('pointerenter',show);
      card.addEventListener('pointerleave',close);
      card.addEventListener('focus',show);
      card.addEventListener('blur',close);
    }
    section.closest('.module-panel__body')?.addEventListener('scroll',close,{passive:true});
  }

  function wireHerbs(wrap) {
    if (!wrap || wrap.dataset.herbBrowse) return;
    const list = wrap.querySelector('#medHerb');
    const panel = wrap.querySelector('#medPanel');
    if (!list?.querySelector('button') || !panel?.querySelector('.med__pic')) return;
    wrap.dataset.herbBrowse = 'true';
    const tools = create('div','herb-browse');
    const page = create('span','herb-page');
    const options = () => [...list.querySelectorAll('button')];
    const selected = () => Math.max(0,options().findIndex(button =>
      button.matches('[aria-selected="true"],.is-active,.is-on,.is-lit,[aria-pressed="true"]')));
    const update = () => {page.textContent = (selected()+1)+' / '+options().length;};
    const step = delta => {
      const cards = options();
      cards[(selected()+delta+cards.length)%cards.length]?.click();
      requestAnimationFrame(update);
    };
    const makeButton = (text, action) => {
      const button = create('button','',text);
      button.type = 'button';
      button.onclick = action;
      return button;
    };
    const showImage = () => {
      const source = panel.querySelector('.med__pic img');
      if (!source || !source.complete || !source.naturalWidth) return;
      const dialog = create('dialog','herb-viewer');
      dialog.setAttribute('aria-label',source.alt+'标本大图');
      const close = makeButton('关闭大图',() => dialog.close());
      const image = create('img');
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      dialog.append(close,image);
      document.body.append(dialog);
      dialog.addEventListener('close',() => {dialog.remove();zoom.focus();},{once:true});
      const escape = event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopImmediatePropagation();
        dialog.close();
      };
      window.addEventListener('keydown',escape,true);
      dialog.addEventListener('close',() => window.removeEventListener('keydown',escape,true),{once:true});
      dialog.showModal();
    };
    const zoom = makeButton('查看标本大图',showImage);
    tools.append(makeButton('上一味',() => step(-1)),makeButton('下一味',() => step(1)),zoom,page);
    panel.append(tools);
    list.addEventListener('click',() => requestAnimationFrame(update));
    update();
  }

  function hydrate() {
    document.querySelectorAll("#panel-military .dz-army").forEach(wireMilitary);
    document.querySelectorAll("#panel-commerce .dz-chan").forEach(wireTrade);
    wireHerbs(document.querySelector("#panel-medicine .med__wrap"));
    const timeline = document.querySelector('#panels > #panel-now .now__timeline');
    const gallery = document.querySelector('#panels > #panel-now .nz-films');
    const customs = document.querySelector('#panels > #panel-customs .dz-year');
    if (timeline) wireTimeline(timeline);
    if (gallery) wireNightGallery(gallery);
    if (customs) wireCustoms(customs);
  }

  const panels = document.getElementById('panels');
  if (panels) {
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; hydrate(); });
    }).observe(panels,{childList:true,subtree:true});
    hydrate();
  }
})();
