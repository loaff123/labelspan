import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, mkdirSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { examples } from "../site/examples.mjs";
import { solve } from "../site/engine.mjs";

const root = process.env.STATIC_ROOT || "site",
  dest = process.env.CAPTURE || "dist/browser";
mkdirSync(dest, { recursive: true });
const files = readdirSync(root).filter((f) => f !== ".nojekyll");
const server = createServer((req, res) => {
  const file = req.url.slice("/labelspan/".length) || "index.html";
  if (!req.url.startsWith("/labelspan/") || !files.includes(file)) return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    file.endsWith(".mjs")
      ? "application/javascript"
      : file.endsWith(".css")
        ? "text/css"
        : file.endsWith(".html")
          ? "text/html"
          : "text/plain",
  );
  res.end(readFileSync(root + "/" + file));
});
if (!process.argv[2]) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
}
const url = process.argv[2] || "http://127.0.0.1:" + server.address().port + "/labelspan/";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
const errors = [];
let scans = 0,
  replays = 0;
try {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 720 : 900 },
      isMobile: width !== 1280,
      hasTouch: width !== 1280,
    });
    page.setDefaultTimeout(12000);
    const seen = new Set();
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type())) errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("requestfailed", (r) => errors.push(r.url()));
    page.on("response", (r) => {
      if (!r.url().startsWith(url) || !r.ok()) return errors.push(r.status() + " " + r.url());
      const name = r.url().slice(url.length) || "index.html";
      if (seen.has(name)) return;
      seen.add(name);
    });
    const locator = (s) => page.locator(s);
    const ready = () => page.waitForSelector("#status[data-state=ready]", { state: "attached" });
    async function scan(label) {
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        label + " overflow " + width,
      );
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]),
      );
      if (issues.length) errors.push({ label, width, issues });
      scans++;
    }
    async function capture(name) {
      await page.screenshot({ path: dest + "/" + width + "-" + name + ".png", fullPage: true });
    }
    async function save(name, x) {
      const waiting = page.waitForEvent("download");
      await locator("#download").click();
      const file = dest + "/" + width + "-" + name + ".json";
      await (await waiting).saveAs(file);
      assert.deepEqual(JSON.parse(readFileSync(file)), solve(x));
      execFileSync(process.execPath, ["cli.mjs", "--verify", file]);
      replays++;
    }
    await page.goto(url);
    await ready();
    await page.reload();
    await ready();
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.equal(await locator("html").getAttribute("lang"), "en");
    assert.match(await locator("#baseline").innerText(), /0\.743/);
    await capture("default");
    await scan("default");
    await save("classic", examples.classic);
    await locator("#cut").fill("1/0");
    await locator("#check").click();
    assert.match(await locator("#audit-status").innerText(), /fraction/);
    await locator("#cut").fill("4/5");
    await locator("#check").press("Enter");
    await locator("#save-audit").waitFor();
    const auditDownload = page.waitForEvent("download");
    await locator("#save-audit").click();
    const downloaded = dest + "/" + width + "-audit.json";
    await (await auditDownload).saveAs(downloaded);
    assert.deepEqual(
      JSON.parse(readFileSync(downloaded)),
      JSON.parse(readFileSync("evidence/crossing.json")),
    );
    execFileSync(process.execPath, ["cli.mjs", "--verify", downloaded]);
    replays++;
    await scan("audit");
    await capture("audit");
    await locator("#audit-results button").nth(1).press("Enter");
    assert.match(await locator("#summary").innerText(), /38\/47/);
    await locator('[data-budget="1"]').press("Enter");
    await locator("#high").press("Space");
    assert.match(await locator("#summary").innerText(), /38\/47/);
    await locator("#summary button").first().press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.row), "7");
    await page.keyboard.press("Enter");
    await scan("editor");
    await locator('#editor input[value="1"]').uncheck();
    await locator("#apply-cell").click();
    await ready();
    assert(await locator("#save-audit").isHidden());
    const edited = structuredClone(examples.classic);
    edited.options[7][2] = "345";
    await save("edited", edited);
    await locator("#budget").selectOption("1");
    await ready();
    edited.budget = 1;
    await save("limited", edited);
    await locator("#language").press("Enter");
    assert.match(await locator("h1").innerText(), /一致/);
    await scan("zh");
    for (const key of ["fork", "films", "collapse"]) {
      await locator("#preset").selectOption(key);
      await ready();
      await save(key, examples[key]);
      await scan(key);
      if (key === "films") await capture("films");
    }
    await locator("#undefined").click();
    assert.equal(await locator("#undefined").getAttribute("aria-pressed"), "true");
    await locator("#open-json").click();
    await locator("#json").fill('{"categories":8}');
    await locator("#load-json").click();
    assert(await locator("#json-error").innerText());
    await scan("error");
    const blank = {
      categories: 2,
      budget: 5,
      rows: ["1-", "-2"],
      options: [
        ["2", ""],
        ["", "1"],
      ],
    };
    await locator("#json").fill(JSON.stringify(blank));
    await locator("#load-json").click();
    await ready();
    assert(await locator("#low").isDisabled());
    await scan("no pairs");
    await save("blank", blank);
    await locator("#open-json").click();
    await locator("#json").fill(readFileSync(downloaded, "utf8"));
    await locator("#load-json").click();
    await ready();
    assert.match(await locator("#baseline").innerText(), /0\.743/);
    await locator("#language").click();
    await locator("details summary").click();
    await scan("expanded");
    // Worker termination can release a DevTools response body before it
    // can be read. Check actual request status above and fetch every
    // payload separately, including the licence and the root index.
    assert.deepEqual([...seen].sort(), files.filter((f) => f !== "LICENSE").sort());
    // Use the page's own networking stack for same-origin asset checks.
    // A separate Node request client may not have the browser's routing.
    const licence = await locator("footer a").getAttribute("href");
    assert.equal(new URL(licence, url).href, url + "LICENSE");
    for (const file of ["", ...files]) {
      const bytes = await page.evaluate(async (href) => {
        const response = await fetch(href, { cache: "no-store" });
        if (!response.ok) throw Error("Unexpected response " + response.status);
        return Array.from(new Uint8Array(await response.arrayBuffer()));
      }, url + file);
      assert.deepEqual(Buffer.from(bytes), readFileSync(root + "/" + (file || "index.html")), file);
    }
    assert.deepEqual([...seen].sort(), files.sort());
    await page.close();
    console.log({ width, scans, replays, errors });
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ version: browser.version(), scans, replays, files, errors }));
} finally {
  await browser.close();
  server.close();
}
