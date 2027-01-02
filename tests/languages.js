/* Scenarios for Japanese, Chinese and Korean, used by run.js. The English screen is the reference: the same
   numbers, and no text left without a translation. */
const fs = require("fs");
const { pause, prepare, saveProject, openProject } = require("./project.js");

/* names and symbols that are written the same in every language */
const NAMES = new RegExp(
  "^(" +
    [
      "en|AI|DOE|FFT|ndc|OEE|AQL|FMEA|FAT|SAT|FAT / SAT|MTTR|ANOVA|EWMA|CUSUM|SPRT|ECDF|CCD / BBD|LSL|USL",
      "I-MR|Xbar-R|p / np / c / u|Gage R&R|R-sq|S / R-sq|C(p|pk|m|mk|pm|g|gk)|Cp / Cpk|Pp / Ppk|Cpk / Ppk",
      "Cm / Cmk|Cg / Cgk|LSL / USL|Anderson-Darling A² / p|[3-6]σ \\(Ppk ≥ [\\d.]+\\)|r, p: .*|f\\(.*",
      "Weibull|Weibayes|Wilcoxon|Pearson|Box-Cox|Johnson|Birnbaum-Saunders|Burr Type XII|Nakagami|Clayton",
      "Frank|Gumbel|Western Electric \\(4\\)|Nelson \\(8\\)|Segoe UI|Times New Roman|Consolas|PT-\\d+",
      "Excel \\(\\.xlsx\\)|Word \\(\\.docx\\)|PowerPoint \\(\\.pptx\\)|histogram, weibull, polar…",
      "Claude \\(Anthropic\\)|DeepSeek|ChatGPT \\(OpenAI\\)|FPC-A012|(ED|RA) copper: β / η / B10|\\d\\. .*",
    ].join("|") +
    ")$",
);
/* texts that were translated before and come back as a value: they have letters of the new language */
const LOCAL = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/;

/* what every chart shows with its example: numbers of the results and of the figure, texts left over */
async function collect(page, language, part, parts) {
  await page.evaluate((code) => document.querySelector(`[data-lang=${code}]`).click(), language);
  await pause(page);
  return page.evaluate(
    async ([part, parts]) => {
      const VIETNAMESE = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
      const numbersOf = (text) => text.match(/\d+(?:\.\d+)?/g) || [];
      const charts = {};
      for (const [index, { value: type }] of document.querySelectorAll("#type option").entries()) {
        if (index % parts !== part) continue;
        SPCLanguage.missing.clear();
        SPCApp.open(type);
        SPCApp.showExample(type);
        await new Promise((done) => setTimeout(done, 30));
        const texts = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const { parentElement, data } = walker.currentNode;
          if (
            VIETNAMESE.test(data) &&
            !parentElement.closest("script, style") &&
            parentElement.checkVisibility()
          )
            texts.push(data.trim().slice(0, 60));
        }
        const plain = JSON.stringify(window.plainFigure(chart.data || []), (key, value) =>
          typeof value === "string" ? "" : value,
        );
        charts[type] = {
          results: [...document.querySelectorAll("#stats tr")].map((row) =>
            row.cells.length === 2 ? numbersOf(row.cells[1].textContent) : [],
          ),
          figure: type.startsWith("comet") ? "" : plain,
          missing: [...SPCLanguage.missing],
          vietnamese: texts,
          wide: document.documentElement.scrollWidth > innerWidth,
        };
      }
      return charts;
    },
    [part, parts],
  );
}
function compare(language, found, english) {
  const texts = new Set();
  const numbers = [];
  for (const [type, chart] of Object.entries(found)) {
    chart.missing.filter((text) => !NAMES.test(text) && !LOCAL.test(text)).forEach((text) => texts.add(text));
    chart.vietnamese.forEach((text) => texts.add(text));
    /* "raised by half" may become "1.5 times": a number may be added, none may be lost or changed */
    english[type].results.forEach((expected, row) => {
      const left = [...(chart.results[row] || [])];
      for (const number of expected) {
        const index = left.indexOf(number);
        if (index < 0) numbers.push(`${language} ${type}: ${number} is not in result ${row + 1}`);
        else left.splice(index, 1);
      }
    });
    if (chart.figure !== english[type].figure) numbers.push(`${language} ${type}: figure`);
    if (chart.wide) numbers.push(`${language} ${type}: page too wide`);
  }
  return { texts: [...texts].map((text) => `${language}: ${text}`), numbers };
}

/* names of the user are never translated, also when the dictionary has the word */
async function userNames(page) {
  await page.setInputFiles("#file", {
    name: "names.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Width,Machine\n" +
        Array.from(
          { length: 24 },
          (_, index) => `${(5 + Math.sin(index * 3.1)).toFixed(4)},${["Mean", "Total", "Left"][index % 3]}`,
        ).join("\n"),
    ),
  });
  await pause(page, 500);
  const found = [];
  for (const language of ["zh", "ja", "ko"]) {
    await page.evaluate((code) => document.querySelector(`[data-lang=${code}]`).click(), language);
    await page.evaluate(() => SPCApp.open("anova1"));
    await pause(page);
    const text = await page.evaluate(() => stats.innerText + "\n" + chart.layout.title.text);
    for (const name of ["Mean:", "Total:", "Left:", "Width"])
      if (!text.replace(/：/g, ":").includes(name)) found.push(`${language}: ${name} is gone`);
    if (!LOCAL.test(text)) found.push(language + ": nothing translated");
  }
  return found;
}

/* a project with a report made in one of the new languages */
async function project(page, other) {
  const found = [];
  await page.evaluate(() => document.querySelector("[data-lang=ja]").click());
  await prepare(page);
  const { text } = await saveProject(page);
  const saved = JSON.parse(text);
  if (saved.formatVersion !== 2) found.push("version " + saved.formatVersion);
  const message = await openProject(other, text);
  const item = await other.evaluate(() => {
    const [first] = SPCReport();
    return first && [first.lang, first.title, first.stats];
  });
  if (!item || item[0] !== "ja" || !LOCAL.test(item[1]) || !LOCAL.test(item[2]))
    found.push("report item " + String(item).slice(0, 80) + message);
  /* PowerPoint chooses the font by the language of the text */
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.evaluate(() => document.getElementById("pptOut").click()),
  ]);
  const bytes = fs.readFileSync(await file.path()).toString("latin1");
  if (!bytes.startsWith("PK")) found.push("PowerPoint file");
  return found;
}

/* words of the language find charts and commands, from the middle of a name as well */
async function search(page) {
  const found = [];
  for (const [language, word, expected] of [
    ["ja", "管理図", /管理図/],
    ["zh", "控制图", /控制图/],
    ["ko", "관리도", /관리도/],
    ["zh", "weibull", /Weibull/],
  ]) {
    await page.evaluate((code) => document.querySelector(`[data-lang=${code}]`).click(), language);
    await page.evaluate(() => document.getElementById("findOpen").click());
    await page.keyboard.type(word);
    await pause(page);
    const text = await page.evaluate(() => document.getElementById("chartHits").innerText);
    if (!expected.test(text)) found.push(`${language} ${word}: ${text.slice(0, 60)}`);
    await page.keyboard.press("Escape");
    await pause(page, 100);
  }
  return found;
}

/* the File page: opened by button and key, closed by Escape, says what is open */
async function filePage(page) {
  const found = [];
  /* "Sample data" follows the language that is chosen later */
  await page.evaluate(() => {
    SPCApp.showExample("imr");
    document.querySelector("[data-lang=ja]").click();
  });
  await pause(page);
  const source = await page.textContent("#dataInfo");
  if (/Dữ liệu|Sample/.test(source)) found.push("data named in another language: " + source);
  await page.reload();
  await page.evaluate(() => document.querySelector("[data-lang=vi]").click());
  await pause(page);
  const isOpen = () => page.evaluate(() => document.getElementById("filePage").open);
  const first = await page.evaluate(() => {
    const [file, tabs] = ["fileTab", "ribbonTabs"].map((id) =>
      document.getElementById(id).getBoundingClientRect(),
    );
    return file.right <= tabs.left + 1;
  });
  if (!first) found.push("not left of the tabs");
  await page.click("#fileTab");
  if (!(await isOpen())) found.push("the button does not open it");
  await page.keyboard.press("Escape");
  if (await isOpen()) found.push("Escape does not close it");
  await prepare(page);
  await page.keyboard.press("Control+o");
  if (!(await isOpen())) found.push("Ctrl+O does not open it");
  const facts = await page.innerText("#fileFacts");
  if (!/60/.test(facts)) found.push("rows of the table: " + facts);
  await page.evaluate(() => (window.showSaveFilePicker = undefined));
  const [file] = await Promise.all([page.waitForEvent("download"), page.click("#projectSave")]);
  if (!file.suggestedFilename().endsWith(".spct")) found.push(file.suggestedFilename());
  if (await isOpen()) await page.click("#fileBack");
  await page.evaluate(() => document.getElementById("findOpen").click());
  await page.keyboard.type("mở dự án");
  await pause(page);
  await page.keyboard.press("Enter");
  await pause(page, 500);
  if (!(await isOpen())) found.push("search does not lead to it");
  return found;
}

module.exports = { collect, compare, userNames, project, search, filePage };
