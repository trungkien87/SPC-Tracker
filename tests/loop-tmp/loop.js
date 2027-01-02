/* temporary: finds where the project scenario stops in WebKit */
const playwright = require("playwright");
const path = require("path");
const scenarios = require("../project.js");
const engine = process.argv[2] || "webkit";
const MINUTES = Number(process.argv[3] || 8);
(async () => {
  const until = Date.now() + MINUTES * 60000;
  const source = await playwright[engine].launch({ env: { ...process.env, LC_ALL: "C.UTF-8" } });
  const open = async () => {
    const context = await source.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.log = [];
    page.on("pageerror", (error) => page.log.push("ERR " + error.message));
    await page.goto("file://" + path.resolve("dist/spc-tracker.html"));
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      window.trace = [];
      const t0 = performance.now();
      const note = (text) => trace.push(Math.round(performance.now() - t0) + " " + text);
      const real = Plotly.toImage;
      Plotly.toImage = (...args) => {
        note("toImage start");
        const made = real(...args);
        made.then(
          () => note("toImage done"),
          (error) => note("toImage failed " + error),
        );
        return made;
      };
      document
        .getElementById("repAdd")
        .addEventListener(
          "click",
          () => note("click data=" + chart.data?.length + " loading=" + SPCApp.isLoading?.()),
          true,
        );
      document.addEventListener("spc:report", () => note("report " + SPCReport().length));
    });
    return page;
  };
  let busy = true;
  const load = (async () => {
    while (busy) {
      const page = await open();
      await page
        .evaluate(async () => {
          for (const { value } of [...document.querySelectorAll("#type option")].slice(0, 90)) {
            SPCApp.open(value);
            document.querySelector("#sampleBar button.see")?.click();
            await SPCApp.whenDrawn();
            await new Promise((done) => setTimeout(done, 20));
          }
        })
        .catch(() => {});
      await page.context().close();
    }
  })();
  let runs = 0;
  let bad = 0;
  while (Date.now() < until) {
    runs++;
    const pages = [await open(), await open()];
    try {
      const { found } = await scenarios.roundTrip(...pages);
      if (found.length) throw new Error(found.join(" | "));
    } catch (error) {
      bad++;
      const states = await Promise.all(
        pages.map((page) =>
          page
            .evaluate(() => [
              trace,
              SPCReport().length,
              chart.data?.length,
              document.getElementById("type").value,
              toast.textContent,
              document.querySelector("dialog[open]")?.id,
            ])
            .catch((e) => e.message),
        ),
      );
      console.log(
        "BAD run",
        runs,
        error.message.slice(0, 200),
        JSON.stringify(states),
        pages.map((page) => page.log),
      );
    }
    await Promise.all(pages.map((page) => page.context().close()));
  }
  busy = false;
  await load;
  console.log(`runs ${runs}, bad ${bad}`);
  await source.close();
})();
