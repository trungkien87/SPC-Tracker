/* The main tests in Firefox and WebKit (Safari): node tests/browsers.js [file] [firefox] [webkit] [chromium]
   Every chart must give the results that Chromium gives; project files, drafts and large tables must work.
   Install the browsers first: npx playwright install --with-deps firefox webkit */
const playwright = require("playwright");
const fs = require("fs");
const os = require("os");
const path = require("path");
const scenarios = require("./project.js");

const [file = "dist/spc-tracker.html", ...chosen] = process.argv.slice(2);
const FILE = "file://" + path.resolve(file);
const engines = chosen.length ? chosen : ["firefox", "webkit"];
const SIZE = { width: 1440, height: 900 };
const ENV = { ...process.env, LC_ALL: "C.UTF-8" };
const PARTS = 2;
let failed = 0;

const report = (engine, name, found) => {
  if (found.length) failed++;
  console.log(
    `${found.length ? "FAIL" : "PASS"} ${engine.padEnd(9)}${name}${found.length ? `  [${found.join(" | ")}]` : ""}`,
  );
  /* shown beside the run on GitHub */
  if (found.length && process.env.GITHUB_ACTIONS) {
    console.log(
      `::error title=${engine}::${name}: ${found.join(" | ").slice(0, 3000).replace(/%/g, "%25").replace(/\n/g, " ")}`,
    );
  }
};
const launch = (engine) => playwright[engine].launch({ env: ENV });

async function openPage(source, errors) {
  const context = source.newContext
    ? await source.newContext({ viewport: SIZE, acceptDownloads: true })
    : source;
  const page = source.newContext ? await context.newPage() : context.pages()[0] || (await context.newPage());
  page.setDefaultTimeout(20000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(FILE);
  await page.waitForTimeout(500);
  return page;
}

/* the results of every chart with its example, in both languages */
const results = (page, part) =>
  page.evaluate(
    async ([part, parts]) => {
      const found = {};
      const nap = () => new Promise((done) => setTimeout(done, 20));
      const types = [...new Set([...document.getElementById("type").options].map(({ value }) => value))];
      types.push(...Object.keys(Extra.types).filter((type) => !types.includes(type)));
      for (const type of types.filter((_, index) => index % parts === part)) {
        SPCApp.open(type);
        document.querySelector("#sampleBar button.see")?.click();
        await SPCApp.whenDrawn();
        await nap();
        found[type] = [stats.innerText.replace(/\s+/g, " ").trim(), chart.data?.length || 0].join(
          " # traces: ",
        );
      }
      return found;
    },
    [part, PARTS],
  );
async function allResults(source, errors) {
  const parts = await Promise.all(
    Array.from({ length: PARTS }, async (_, part) => {
      const page = await openPage(source, errors);
      const found = await results(page, part);
      await page.context().close();
      return found;
    }),
  );
  return Object.assign({}, ...parts);
}

async function draft(engine, errors) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "spc-"));
  let context;
  const start = async () => {
    context = await playwright[engine].launchPersistentContext(folder, { viewport: SIZE, env: ENV });
    return openPage(context, errors);
  };
  const found = await scenarios.draft(await start(), async () => (await context.close(), start()));
  await context.close();
  fs.rmSync(folder, { recursive: true, force: true });
  return found;
}

async function run(engine, expected) {
  const errors = [];
  const attempt = async (name, work) => {
    try {
      report(engine, name, await work());
    } catch (error) {
      report(engine, name, [error.message.split("\n").slice(0, 3).join(" ")]);
    }
  };
  const source = await launch(engine);
  await Promise.all([
    attempt("every chart gives the results of Chromium", async () => {
      const [wanted, found] = [await expected, await allResults(source, errors)];
      const other = Object.keys(wanted).filter((type) => wanted[type] !== found[type]);
      if (Object.keys(wanted).length < 140) other.push("too few charts");
      return other.map((type, index) =>
        index < 5 ? `${type}: ${wanted[type]?.slice(0, 200)} <> ${found[type]?.slice(0, 200)}` : type,
      );
    }),
    attempt("project file: saved, opened in another page, bad files refused", async () => {
      const [page, other] = [await openPage(source, errors), await openPage(source, errors)];
      const { found, text } = await scenarios.roundTrip(page, other);
      found.push(...(await scenarios.badFiles(other, text)));
      await Promise.all([page, other].map((item) => item.context().close()));
      return found;
    }),
  ]);
  await Promise.all([
    attempt("draft: the browser is closed without saving", () => draft(engine, errors)),
    attempt("30,000 rows: background calculation and fewer markers", async () => {
      const page = await openPage(source, errors);
      const found = await scenarios.large(page);
      await page.context().close();
      return found;
    }),
  ]);
  report(engine, "no JavaScript errors", [...new Set(errors)]);
  await source.close();
}

(async () => {
  const chromium = await launch("chromium");
  const expected = allResults(chromium, []);
  for (const engine of engines) await run(engine, expected);
  await chromium.close();
  console.log(failed ? `${failed} failed` : "all passed");
  process.exit(failed ? 1 : 0);
})();
