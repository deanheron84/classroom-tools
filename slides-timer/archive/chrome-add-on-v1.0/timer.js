// Slides Countdown Timer: finds text like "Timer 5:00" or "⏱ 5:00" on a slide
// while presenting and counts it down live. Keys: + add a minute, - take one off,
// T pause/resume. Last minute turns red; at zero shows "TIME'S UP!" and beeps.
(() => {
  const RED = '#C8373A';
  const PATTERN = /^(\s*(?:⏱️?|timer)\s*)(\d{1,3}):(\d{2})\s*$/i;
  const timers = new Map(); // text element -> state
  let paused = false, pausedAt = 0;

  function presenting() {
    try {
      const top = window.top;
      if (/\/present/.test(top.location.pathname)) return true;
      const d = top.document;
      return !!(d.fullscreenElement || d.querySelector('.punch-present-iframe, .punch-full-screen-element'));
    } catch (e) { return true; } // cross-frame access blocked: assume slideshow frame
  }

  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.4, 0.8].forEach(t => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.25, ctx.currentTime + t);
        g.gain.setValueAtTime(0, ctx.currentTime + t + 0.25);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
      });
    } catch (e) {}
  }

  function setText(el, s) {
    const spans = el.querySelectorAll('tspan');
    if (spans.length) { spans[0].textContent = s; for (let i = 1; i < spans.length; i++) spans[i].textContent = ''; }
    else el.textContent = s;
    el.removeAttribute('textLength'); el.removeAttribute('lengthAdjust');
  }
  function setFill(el, c) {
    [el, ...el.querySelectorAll('tspan')].forEach(n => { n.style.fill = c || ''; });
  }

  function scan() {
    for (const [el] of timers) if (!el.isConnected) timers.delete(el);
    if (!presenting()) return;
    document.querySelectorAll('svg text').forEach(el => {
      if (timers.has(el)) return;
      const m = el.textContent.match(PATTERN);
      if (!m) return;
      const secs = parseInt(m[2], 10) * 60 + parseInt(m[3], 10);
      timers.set(el, { prefix: m[1], end: Date.now() + secs * 1000, done: false });
    });
  }

  function remaining(st) { const now = paused ? pausedAt : Date.now(); return Math.max(0, Math.ceil((st.end - now) / 1000)); }

  function tick() {
    scan();
    for (const [el, st] of timers) {
      const r = remaining(st);
      if (r <= 0) {
        if (!st.done) { st.done = true; setText(el, 'TIME’S UP!'); setFill(el, RED); beep(); }
        continue;
      }
      st.done = false;
      const mm = Math.floor(r / 60), ss = String(r % 60).padStart(2, '0');
      setText(el, `${st.prefix}${mm}:${ss}${paused ? ' ⏸' : ''}`);
      setFill(el, r <= 60 ? RED : '');
    }
  }

  function adjust(delta) {
    for (const [, st] of timers) {
      const base = paused ? pausedAt : Date.now();
      if (st.end < base) st.end = base;           // restart from zero if it had finished
      st.end = Math.max(base + 1000, st.end + delta * 1000);
    }
    tick();
  }

  function onKey(e) {
    if (!timers.size) return;
    const k = e.key;
    if (k === '+' || k === '=') adjust(60);
    else if (k === '-' || k === '_') adjust(-60);
    else if (k === 't' || k === 'T') {
      if (paused) { const gap = Date.now() - pausedAt; for (const [, st] of timers) st.end += gap; paused = false; }
      else { paused = true; pausedAt = Date.now(); }
      tick();
    } else return;
    e.preventDefault(); e.stopPropagation();
  }
  window.addEventListener('keydown', onKey, true);
  setInterval(tick, 250);
})();
