/**
 * ⏱ Timer menu for Google Slides  (v2.4, 26 Dec 2026)
 * Adds a "⏱ Timer" menu to put a countdown timer on a slide (corner or full screen)
 * and set how long it runs by typing, e.g. "3min", "90s" or "2:30".
 * Needs: the three "Slides Timer 30 min - ....mp4" videos in your Google Drive,
 *        and the "Google Slides API" service added (Services +).
 * The older 10-minute videos still work, and are used if a 30-minute one is missing.
 */

// ---- SETTINGS: your timer videos ----
// Optional: add your Drive file IDs, e.g. ['ID_ONE', 'ID_TWO']. The first one is used for new timers.
// Left empty, the videos are found by their file names (below).
const CORNER_IDS = [];
const FULL_IDS = [];
// Search by name, if the lists above are empty or none of the IDs work
const CORNER_FILE = 'Slides Timer - Corner.mp4';
const FULL_FILE = 'Slides Timer - Full Screen.mp4';
// -------------------------------------

const CORNER_30 = 'Slides Timer 30 min - Corner.mp4';
const WIDE_30 = 'Slides Timer 30 min - Full Screen 16x9.mp4';
const CLASSIC_30 = 'Slides Timer 30 min - Full Screen 4x3.mp4';
const LONG_LENGTH = 1800;  // seconds in the 30-minute videos
const SHORT_LENGTH = 600;  // seconds in the older 10-minute videos
const DEFAULT_SECS = 300;  // new timers start at 5 minutes
const WIDTH_SHARE = 0.22;  // corner timer width as a share of the slide width
const MARGIN_SHARE = 0.015;

function onOpen() {
  SlidesApp.getUi().createMenu('⏱ Timer')
    .addItem('Add corner timer (5 min)', 'addCornerTimer')
    .addItem('Add full-screen timer (5 min)', 'addFullTimer')
    .addSeparator()
    .addItem('Set how long…', 'showPicker')
    .addToUi();
}

function addCornerTimer() { addTimer_(false); }
function addFullTimer() { addTimer_(true); }

function addTimer_(full) {
  const presId = SlidesApp.getActivePresentation().getId();
  const slide = currentSlide_();
  const ps = Slides.Presentations.get(presId, { fields: 'pageSize' }).pageSize;
  const sw = ps.width.magnitude, sh = ps.height.magnitude;
  // Full screen: pick the video that matches the slide shape (widescreen or 4:3)
  let fileId = fileByName_(full ? (sw / sh > 1.55 ? WIDE_30 : CLASSIC_30) : CORNER_30);
  const length = fileId ? LONG_LENGTH : SHORT_LENGTH;
  if (!fileId) fileId = full ? videoId_(FULL_IDS, FULL_FILE) : videoId_(CORNER_IDS, CORNER_FILE);
  let w, h, x, y;
  if (full) { w = sw; h = sh; x = 0; y = 0; }
  else { w = sw * WIDTH_SHARE; h = w * 9 / 16; x = sw - w - sw * MARGIN_SHARE; y = sw * MARGIN_SHARE; }
  const id = 'timer_' + Utilities.getUuid().replace(/-/g, '').slice(0, 20);
  Slides.Presentations.batchUpdate({ requests: [
    { createVideo: { objectId: id, source: 'DRIVE', id: fileId, elementProperties: {
        pageObjectId: slide.getObjectId(),
        size: { width: { magnitude: w, unit: 'EMU' }, height: { magnitude: h, unit: 'EMU' } },
        transform: { scaleX: 1, scaleY: 1, translateX: x, translateY: y, unit: 'EMU' } } } },
    { updateVideoProperties: { objectId: id,
        videoProperties: { autoPlay: true, start: length - DEFAULT_SECS }, fields: 'autoPlay,start' } }
  ] }, presId);
}

// Pop-up where you type how long the timer should run
function showPicker() {
  const timers = timersOnSlide_(currentSlide_());
  if (!timers.length) {
    SlidesApp.getUi().alert('No timer on this slide yet. Use ⏱ Timer → Add corner timer first.'); return;
  }
  const longest = Math.min.apply(null, timers.map(t => t.length)) / 60;
  const html = HtmlService.createHtmlOutput(
    '<style>body{font-family:Calibri,Arial,sans-serif;margin:16px;color:#002060}' +
    'input{font-size:30px;width:100%;box-sizing:border-box;padding:8px;border:2px solid #002060;border-radius:8px;background:#DEEAF6;color:#002060}' +
    'button{margin-top:12px;width:100%;font-size:18px;padding:10px;background:#002060;color:#fff;border:0;border-radius:8px;cursor:pointer}' +
    '.hint{font-size:13px;margin-top:6px;color:#3D5A80}#m{margin-top:8px;color:#C00000}</style>' +
    '<label for="t"><b>How long?</b></label><input id="t" value="5min" autofocus onfocus="this.select()" ' +
    'onkeydown="if(event.key===\'Enter\')go()"><div class="hint">e.g. 3min, 90s, 2min 30s or 2:30 (up to ' + longest + 'min)</div>' +
    '<button id="b" onclick="go()">Set timer ✓</button><div id="m"></div>' +
    '<script>function go(){var b=document.getElementById("b");b.disabled=true;b.textContent="Saving…";' +
    'google.script.run.withSuccessHandler(function(){google.script.host.close()}).withFailureHandler(function(e){' +
    'document.getElementById("m").textContent=e.message;b.disabled=false;b.textContent="Set timer ✓"}).setDuration(document.getElementById("t").value)}</script>'
  ).setWidth(280).setHeight(220);
  SlidesApp.getUi().showModalDialog(html, '⏱ Set timer');
}

function setDuration(text) {
  const secs = parseDuration_(text);
  if (secs < 0) throw new Error('Seconds only go up to 59. For example, type 3:15 rather than 2:75.');
  if (!secs) throw new Error('Sorry, I didn\'t understand "' + text + '". Try 3min, 90s or 2:30.');
  const timers = timersOnSlide_(currentSlide_());
  if (!timers.length) throw new Error('No timer on this slide.');
  const longest = Math.min.apply(null, timers.map(t => t.length));
  if (secs > longest) throw new Error('The longest timer on this slide is ' + longest / 60 + 'min.');
  Slides.Presentations.batchUpdate({ requests: timers.map(t => ({ updateVideoProperties: {
    objectId: t.objectId, videoProperties: { autoPlay: true, start: t.length - secs }, fields: 'autoPlay,start' } })) },
    SlidesApp.getActivePresentation().getId());
}

// "3min", "3 mins", "3", "90s", "90 sec", "2:30", "1m30", "1 min 30 s", "1.5min"
function parseDuration_(text) {
  const t = String(text || '').toLowerCase().replace(/\s+/g, '');
  let m;
  if ((m = t.match(/^(\d{1,2}):(\d{1,2})$/))) return +m[2] > 59 ? -1 : +m[1] * 60 + +m[2];
  if ((m = t.match(/^(\d+(?:\.\d+)?)$/))) return Math.round(+m[1] * 60);           // plain number = minutes
  if ((m = t.match(/^(\d+)(?:s|sec|secs|second|seconds)$/))) return +m[1];
  if ((m = t.match(/^(\d+(?:\.\d+)?)(?:m|min|mins|minute|minutes)(?:(\d+)(?:s|sec|secs|second|seconds)?)?$/)))
    return m[2] && +m[2] > 59 ? -1 : Math.round(+m[1] * 60) + (m[2] ? +m[2] : 0);
  return 0;
}

// ---- helpers ----
function currentSlide_() {
  const page = SlidesApp.getActivePresentation().getSelection().getCurrentPage();
  if (!page) throw new Error('Click on a slide first, then use the ⏱ Timer menu.');
  return page.asSlide();
}

function timersOnSlide_(slide) {
  const page = Slides.Presentations.Pages.get(SlidesApp.getActivePresentation().getId(), slide.getObjectId());
  return (page.pageElements || [])
    .filter(e => e.video && e.video.source === 'DRIVE')
    .map(e => ({ objectId: e.objectId, length: videoLength_(e.video.id) }))
    .filter(t => t.length);
}

// Seconds in a timer video, or 0 if the video is not a timer. Copies named "... (1).mp4" count too.
function videoLength_(id) {
  if (CORNER_IDS.indexOf(id) !== -1 || FULL_IDS.indexOf(id) !== -1) return SHORT_LENGTH;
  let name;
  try { name = DriveApp.getFileById(id).getName(); } catch (e) { return 0; }  // not a file you can open
  if (/^Slides Timer 30 min - (Corner|Full Screen (16x9|4x3))( \(\d+\))?\.mp4$/i.test(name)) return LONG_LENGTH;
  return /^Slides Timer - (Corner|Full Screen)( \(\d+\))?\.mp4$/i.test(name) ? SHORT_LENGTH : 0;
}

// ID of a file with this name that is not in the bin, or null
function fileByName_(name) {
  const files = DriveApp.getFilesByName(name);
  while (files.hasNext()) {
    const file = files.next();
    if (!file.isTrashed()) return file.getId();
  }
  return null;
}

// The first listed copy that still exists, otherwise a file with the right name
function videoId_(ids, name) {
  for (let i = 0; i < ids.length; i++) {
    try { if (!DriveApp.getFileById(ids[i]).isTrashed()) return ids[i]; } catch (e) {}  // try the next one
  }
  const found = fileByName_(name);
  if (found) return found;
  throw new Error('The timer video "' + name + '" is missing from your Google Drive. Check the bin, or upload it again, then retry.');
}
