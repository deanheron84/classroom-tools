/**
 * ⏱ Timer menu for Google Slides  (v1.0, 8 Nov 2026)
 * Adds a "⏱ Timer" menu that puts the countdown video in the top-right corner
 * (starting at 5 minutes, plays automatically) and lets you change the time from a dropdown (15-second steps).
 * Needs: the video "Slides Timer 10 min - Light.mp4" (or "- Dark.mp4") in your Google Drive,
 *        and the "Google Slides API" service added (Services +).
 */
const TIMER_FILES = ['Slides Timer 10 min - Light.mp4', 'Slides Timer 10 min - Dark.mp4'];
const TIMER_LENGTH = 10;   // minutes in the video
const DEFAULT_MINS = 5;
const WIDTH_SHARE = 0.22;  // timer width as a share of the slide width
const MARGIN_SHARE = 0.02; // gap from the top and right edges

function onOpen() {
  SlidesApp.getUi().createMenu('⏱ Timer')
    .addItem('Add 5-minute timer to this slide', 'addTimer')
    .addItem('Change time on this slide…', 'showPicker')
    .addSeparator()
    .addItem('Switch light / dark style', 'switchStyle')
    .addToUi();
}

// Small pop-up with a dropdown in 15-second steps (0:15 to 10:00)
function showPicker() {
  const ids = timersOnSlide_(currentSlide_());
  if (!ids.length) { SlidesApp.getUi().alert('No timer on this slide yet. Use ⏱ Timer → Add 5-minute timer first.'); return; }
  let current = DEFAULT_MINS * 60;
  const page = Slides.Presentations.Pages.get(SlidesApp.getActivePresentation().getId(), currentSlide_().getObjectId());
  (page.pageElements || []).forEach(e => { if (e.objectId === ids[0] && e.video.videoProperties && e.video.videoProperties.start != null) current = TIMER_LENGTH * 60 - e.video.videoProperties.start; });
  let opts = '';
  for (let s = 15; s <= TIMER_LENGTH * 60; s += 15) {
    const label = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    opts += '<option value="' + s + '"' + (s === current ? ' selected' : '') + '>' + label + '</option>';
  }
  const html = HtmlService.createHtmlOutput(
    '<style>body{font-family:Arial,sans-serif;margin:16px;color:#1E2B2F}select{font-size:28px;width:100%;padding:6px;border:2px solid #0B8F4A;border-radius:8px}' +
    'button{margin-top:14px;width:100%;font-size:18px;padding:10px;background:#0B8F4A;color:#fff;border:0;border-radius:8px;cursor:pointer}#m{margin-top:8px;color:#C8373A}</style>' +
    '<label for="t"><b>Countdown starts at</b></label><select id="t">' + opts + '</select>' +
    '<button onclick="this.disabled=true;this.textContent=\'Saving…\';google.script.run.withSuccessHandler(()=>google.script.host.close()).withFailureHandler(e=>{document.getElementById(\'m\').textContent=e.message}).setSeconds(+document.getElementById(\'t\').value)">Set timer ✓</button><div id="m"></div>'
  ).setWidth(260).setHeight(190);
  SlidesApp.getUi().showModalDialog(html, '⏱ Set timer');
}

function setSeconds(secs) {
  secs = Math.max(15, Math.min(TIMER_LENGTH * 60, Math.round(secs / 15) * 15));
  const ids = timersOnSlide_(currentSlide_());
  if (!ids.length) throw new Error('No timer on this slide.');
  Slides.Presentations.batchUpdate({ requests: ids.map(id => ({ updateVideoProperties: {
    objectId: id, videoProperties: { autoPlay: true, start: TIMER_LENGTH * 60 - secs }, fields: 'autoPlay,start' } })) },
    SlidesApp.getActivePresentation().getId());
}

function addTimer() {
  const pres = SlidesApp.getActivePresentation();
  const slide = currentSlide_();
  const fileId = timerFileId_();
  const pageSize = Slides.Presentations.get(pres.getId(), { fields: 'pageSize' }).pageSize;
  const slideW = pageSize.width.magnitude, slideH = pageSize.height.magnitude;
  const w = slideW * WIDTH_SHARE, h = w / 2, gap = slideW * MARGIN_SHARE;
  const id = 'timer_' + Utilities.getUuid().replace(/-/g, '').slice(0, 20);
  Slides.Presentations.batchUpdate({ requests: [
    { createVideo: { objectId: id, source: 'DRIVE', id: fileId, elementProperties: {
        pageObjectId: slide.getObjectId(),
        size: { width: { magnitude: w, unit: 'EMU' }, height: { magnitude: h, unit: 'EMU' } },
        transform: { scaleX: 1, scaleY: 1, translateX: slideW - w - gap, translateY: gap, unit: 'EMU' } } } },
    { updateVideoProperties: { objectId: id,
        videoProperties: { autoPlay: true, start: (TIMER_LENGTH - DEFAULT_MINS) * 60 },
        fields: 'autoPlay,start' } }
  ] }, pres.getId());
  toast_('⏱ 5-minute timer added. Copy and paste it onto other slides.');
}

function switchStyle() {
  const props = PropertiesService.getDocumentProperties();
  const now = props.getProperty('timerStyle') === 'Dark' ? 'Light' : 'Dark';
  props.setProperty('timerStyle', now);
  props.deleteProperty('timerFileId');
  timerFileId_(); // check the file exists
  SlidesApp.getUi().alert('New timers will use the ' + now + ' style. (Existing timers stay as they are.)');
}

// ---- helpers ----
function currentSlide_() {
  const page = SlidesApp.getActivePresentation().getSelection().getCurrentPage();
  if (!page) throw new Error('Click on a slide first, then use the ⏱ Timer menu.');
  return page.asSlide();
}

function timersOnSlide_(slide) {
  const fileIds = TIMER_FILES.map(n => fileIdByName_(n)).filter(Boolean);
  const page = Slides.Presentations.Pages.get(SlidesApp.getActivePresentation().getId(), slide.getObjectId());
  return (page.pageElements || [])
    .filter(e => e.video && e.video.source === 'DRIVE' && fileIds.indexOf(e.video.id) !== -1)
    .map(e => e.objectId);
}

function timerFileId_() {
  const props = PropertiesService.getDocumentProperties();
  const saved = props.getProperty('timerFileId');
  if (saved) return saved;
  const style = props.getProperty('timerStyle') || 'Light';
  const names = style === 'Dark' ? [TIMER_FILES[1], TIMER_FILES[0]] : TIMER_FILES;
  for (const n of names) {
    const id = fileIdByName_(n);
    if (id) { props.setProperty('timerFileId', id); return id; }
  }
  throw new Error('Could not find "' + TIMER_FILES[0] + '" in your Google Drive. Upload it, wait a few minutes, then try again.');
}

function fileIdByName_(name) {
  const files = DriveApp.getFilesByName(name);
  return files.hasNext() ? files.next().getId() : null;
}

function toast_(msg) { SlidesApp.getUi().alert(msg); }
