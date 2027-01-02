/* temporary: the same start as browsers.js, again and again, each time with new browsers */
const playwright = require("playwright");
const path = require("path");
const scenarios = require("../project.js");
const until = Date.now() + Number(process.argv[2] || 9) * 60000;
const launch = (engine) => playwright[engine].launch({ env: { ...process.env, LC_ALL: "C.UTF-8" } });
const open = async (source) => {
  const context = await source.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.log = [];
  page.on("pageerror", (error) => page.log.push("ERR " + error.message));
  await page.goto("file://" + path.resolve("dist/spc-tracker.html"));
  await page.waitForTimeout(500);
  return page;
};
const walk = async (source) => {
  const page = await open(source);
  await page
    .evaluate(async () => {
      for (const { value } of document.querySelectorAll("#type option")) {
        SPCApp.open(value);
        document.querySelector("#sampleBar button.see")?.click();
        await SPCApp.whenDrawn();
        await new Promise((done) => setTimeout(done, 20));
      }
    })
    .catch(() => {});
};
(async () => {
  let runs = 0;
  let bad = 0;
  while (Date.now() < until) {
    runs++;
    const browsers = [await launch("chromium"), await launch("webkit")];
    browsers.forEach((source) => [walk(source), walk(source)].map((work) => work.catch(() => {})));
    const pages = await Promise.all([open(browsers[1]), open(browsers[1])]);
    for (const page of pages) {
      await page.evaluate(() => {
        window.trace = [];
        const note = (text) => trace.push(Math.round(performance.now()) + " " + text);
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
        const click = () =>
          note(`click data=${chart.data?.length} type=${document.getElementById("type").value}`);
        document.getElementById("repAdd").addEventListener("click", click, true);
        document.addEventListener("spc:report", () => note("report " + SPCReport().length));
        window.addEventListener("unhandledrejection", ({ reason }) => note("rejected " + reason));
      });
    }
    let problem = "";
    try {
      const { found } = await scenarios.roundTrip(...pages);
      problem = found.join(" | ");
    } catch (error) {
      problem = error.message.slice(0, 200);
    }
    const state = await pages[0].evaluate(() => [
      trace,
      SPCReport().length,
      chart.data?.length,
      toast.textContent,
      document.querySelector("dialog[open]")?.id,
      document.getElementById("stats").innerText.slice(0, 200),
    ]);
    if (problem) bad++;
    console.log(
      problem ? "BAD" : "ok",
      runs,
      problem,
      JSON.stringify(problem ? state : state[0]),
      pages[0].log,
    );
    await Promise.all(browsers.map((source) => source.close()));
  }
  console.log(`runs ${runs}, bad ${bad}`);
})();
