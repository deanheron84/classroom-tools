// Automatic checks for classroom-tools. Run with: node checks/run.js
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright-core");

const root = path.resolve(__dirname, "..");
const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
const read = f => fs.readFileSync(path.join(root, f), "utf8");

// Worked out by hand, separately from the page. A new question needs its answer adding here.
const ANSWERS = {
  "Worked example: −3 + 5": 2, "Worked example: −2 − 4": -6,
  "Do Now d) Start at −2, 4 right": 2, "Do Now c) 5 − 7 (temperature)": -2,
  "Whiteboards a) −4 + 3": -1, "Whiteboards b) 2 − 6": -4, "Whiteboards c) −1 − 3": -4, "Whiteboards d) −5 + 5": 0,
  "Hinge 1: −3 − 4": -7,
  "Pattern: 5 + (−1)": 4, "Pattern: 5 + (−2)": 3, "Pattern: 5 − (−1)": 6, "Pattern: 5 − (−2)": 7,
  "Rewrite: 5 + (−3)": 2, "Rewrite: −2 + (−4)": -6, "Rewrite: 3 − (−2)": 5, "Rewrite: −4 − (−6)": 2,
  "Your turn a) 6 + (−4)": 2, "Your turn b) −1 + (−2)": -3, "Your turn c) 2 − (−3)": 5, "Your turn d) −5 − (−2)": -3,
  "Hinge 2: −2 − (−5)": 3,
  "Spot the mistake: −6 − 8": -14, "Spot the mistake: −12 − (−5)": -7,
  "Exit 1) −2 + 6": 4, "Exit 2) 3 − 8": -5, "Exit 3) 4 + (−7)": -3, "Exit 4) −2 − (−6)": 4, "Exit 5★) 1 − (−4)": 5,
};
const PLACES = { "Norwich": 2, "Do Now c)": -2, "Edinburgh": -4, "The freezer": 1, "Ski trip": 3, "Snow day": -4, "Your own": 3 };
const num = t => Number(t.replace("−", "-").replace("°C", ""));

async function answers(browser) {
  const bad = [];
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const url = pathToFileURL(path.join(root, "negative-numbers/index.html")).href;
  const open = async hash => { await page.goto("about:blank"); await page.goto(url + hash); };
  const sets = [
    { select: "#nl-preset", hash: "", next: "#nl-next", result: "#nl-eq .ans", expected: ANSWERS },
    { select: "#th-preset", hash: "#thermometer", next: "#th-next", result: "#th-read", expected: PLACES },
  ];
  for (const { select, hash, next, result, expected } of sets) {
    await open(hash);
    const names = (await page.$$eval(select + " option", o => o.map(x => x.text))).filter(n => !n.endsWith("…"));
    for (const name of Object.keys(expected)) if (!names.includes(name)) bad.push(`"${name}" is in the check but not on the page`);
    for (const name of names) {
      if (!(name in expected)) { bad.push(`"${name}" has no answer in checks/run.js`); continue; }
      await open(hash);
      await page.selectOption(select, { label: name });
      await page.evaluate(id => { const b = document.querySelector(id); for (let i = 0; i < 60 && !b.disabled; i++) b.click(); }, next);
      const got = await page.$(result) ? num(await page.textContent(result)) : "nothing";
      if (got !== expected[name]) bad.push(`"${name}": page shows ${got}, should be ${expected[name]}`);
    }
  }
  await page.close();
  return bad;
}

async function pages(browser) {
  const bad = [];
  for (const file of files.filter(f => f.endsWith(".html"))) {
    for (const [name, width, height] of [["projector", 1920, 1080], ["phone", 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const note = m => bad.push(`${file} (${name}): ${m}`);
      page.on("pageerror", e => note(e.message));
      page.on("console", m => m.type() === "error" && note(m.text()));
      page.on("requestfailed", r => note("could not load " + r.url().slice(0, 100)));
      try {
        await page.goto(pathToFileURL(path.join(root, file)).href);
        // press every tab so hidden views are drawn too
        for (const tab of await page.$$('[role="tab"]')) await tab.click();
        await page.waitForTimeout(200);
      } catch (e) { note(e.message.split("\n")[0]); }
      await page.close();
    }
  }
  return bad;
}

async function links() {
  const bad = [], web = new Map();
  const site = /^https:\/\/deanheron84\.github\.io\/classroom-tools\/?/;
  for (const file of files.filter(f => /\.(html|md)$/.test(f))) {
    const text = read(file);
    const found = file.endsWith(".md")
      ? [...text.matchAll(/\]\(<?([^)>\s]+)|(?<!\]\(<?)(https?:\/\/[^\s)>\]"'`]+)/g)].map(m => m[1] || m[2])
      : [...text.matchAll(/<(?:a|link|script|img)\b[^>]*?\s(?:href|src)="([^"]+)"/g)].map(m => m[1]);
    for (let link of found) {
      link = link.replace(/[.,;:]+$/, "");
      if (/^(#|data:|mailto:|tel:)/.test(link)) continue;
      const own = site.test(link);
      if (!own && /^https?:/.test(link)) { web.set(link, file); continue; }
      const target = decodeURI(link.replace(site, "").split(/[?#]/)[0]);
      let full = path.join(own ? root : path.join(root, path.dirname(file)), target);
      // a folder link on the website needs an index.html inside it
      if (file.endsWith(".html") && fs.existsSync(full) && fs.statSync(full).isDirectory()) full = path.join(full, "index.html");
      if (!fs.existsSync(full)) bad.push(`${file}: broken link ${link}`);
    }
  }
  await Promise.all([...web].map(async ([link, file]) => {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await fetch(link, { signal: AbortSignal.timeout(10000) });
        // only "page not found" counts; some sites refuse robots with other codes
        if (res.status === 404 || res.status === 410) bad.push(`${file}: ${link} says ${res.status}`);
        return;
      } catch (e) { if (attempt === 2) bad.push(`${file}: could not reach ${link}`); }
    }
  }));
  return bad;
}

// Serve the site, visit once, stop the server, and open every saved page again.
async function offline(browser) {
  const bad = [];
  const types = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
  const server = require("http").createServer((req, res) => {
    let file = path.join(root, decodeURI(req.url.split("?")[0]));
    if (file.endsWith(path.sep)) file += "index.html";
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.statusCode = 404; return res.end(); }
    res.setHeader("content-type", types[path.extname(file)] || "application/octet-stream");
    res.end(fs.readFileSync(file));
  });
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/`;
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(url);
    await page.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(no, 10000, new Error("offline copy was not saved")))]));
    server.closeAllConnections();
    await new Promise(r => server.close(r));
    for (const [place, title] of [["", "Classroom Tools"], ["negative-numbers/#thermometer", "Negative Numbers Toolkit"]]) {
      await page.goto(url + place);
      if (await page.title() !== title) bad.push(`"${title}" did not open without the internet`);
    }
  } catch (e) { bad.push(e.message.split("\n")[0]); }
  await context.close();
  server.close(() => {});
  return bad;
}

function safe() {
  const bad = [];
  for (const file of files) {
    const size = fs.statSync(path.join(root, file)).size;
    if (size > 1000000) bad.push(`${file} is ${(size / 1e6).toFixed(1)} MB (limit 1 MB)`);
    if (/\.(docx?|dotx?|xlsx?|xlsm|csv|pptx?|pdf|odt|ods|odp|pages|numbers|key|zip)$/i.test(file)) bad.push(`${file} looks like a document (not allowed in this public repo)`);
    // say where, never print the address: these logs are public
    read(file).split("\n").forEach((line, i) => {
      if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/.test(line)) bad.push(`${file} line ${i + 1} has an email address`);
    });
  }
  return bad;
}

(async () => {
  const { BROWSER_CHANNEL: channel, BROWSER_PATH: executablePath } = process.env;
  const browser = await chromium.launch(channel ? { channel } : executablePath ? { executablePath } : {});
  const results = [
    ["Lesson questions give the right answer", await answers(browser)],
    ["Pages open with no errors (projector and phone)", await pages(browser)],
    ["Pages open without the internet after one visit", await offline(browser)],
    ["All links work", await links()],
    ["Safe to publish (size, emails, documents)", safe()],
  ];
  await browser.close();
  const report = results.map(([name, bad]) => `${bad.length ? "❌" : "✅"} ${name}` + bad.map(b => `\n    - ${b}`).join("")).join("\n");
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + "\n");
  process.exit(results.some(([, bad]) => bad.length) ? 1 : 0);
})().catch(e => { console.error("❌ The checks could not run:", e.message); process.exit(1); });
