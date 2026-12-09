(function () {
  'use strict';
  if (parent === window) return;
  var parentActive = false, lastState = '';
  var nativeHidden = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden').get;
  // The supplied React video and auto-choice timers already respect document.hidden.
  // Include the host chapter's visibility in that same lifecycle.
  Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return !parentActive || nativeHidden.call(document); } });
  function state(extra) {
    var crown = document.querySelector('.s02__hotspot--crown.is-done');
    var belt = document.querySelector('.s02__hotspot--belt.is-done');
    var parade = document.querySelector('.s03__seal.is-visible');
    var bow = document.querySelector('.s05__seal.is-visible');
    var card = document.querySelector('.s05__card-layer.is-visible');
    var seals = { crown: !!crown, belt: !!belt, parade: !!parade, bow: !!bow };
    // Preserve earned stamps while the user scrolls back through earlier scenes.
    if (parade) earnedParade = true;
    seals.parade = earnedParade;
    seals.count = Object.values(seals).filter(Boolean).length;
    var data = Object.assign({ type: 'changan-zhuangyuan-state', seals: seals, complete: !!card }, extra);
    var key = JSON.stringify(data);
    if (key !== lastState) { lastState = key; parent.postMessage(data, location.origin); }
  }
  var earnedParade = false;
  window.addEventListener('message', function (event) {
    if (event.source !== parent || event.origin !== location.origin || event.data?.type !== 'changan-zhuangyuan-visibility') return;
    var next = !!event.data.active;
    if (next === parentActive) return;
    parentActive = next;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') state({ escape: true }); });
  new MutationObserver(function () { state(); }).observe(document.getElementById('root'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'inert'] });
  state();
})();
