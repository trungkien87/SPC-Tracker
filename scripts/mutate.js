/* Measures how good the tests are: puts one deliberate fault at a time into the formulas and counts how many of them
   change a result that the tests compare. Not part of npm test.

     node scripts/mutate.js [faults, 400] [seed, 1] [--again]

   node scripts/mutate.js --choose   writes tests/option-mixes.json: after a new chart or option

   1. Opens every chart in a browser, runs through its options as check O1 does, and records what each chart and
      each function of the core is given.
      With --again the last recording is used.
   2. In plain Node, without a browser: replays these calls with the original code, then with each fault.
   A fault is found when a shown result or a figure changes, or when a value of tests/reference.json no longer fits. */
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const FILES = [
  ...fs.readFileSync(path.join(SRC, "index.html"), "utf8").matchAll(/src="((?:core|charts)\/[^"]+)"/g),
].map((match) => match[1]);
/* where the formulas are; gallery.js draws function plots, registry.js holds no formula */
const TARGETS = FILES.filter((file) => !/gallery|registry/.test(file));
/* what only changes the look of a figure, or the Python code that is written out */
const LOOK =
  /^(py|layout|margin|legend|font|size|width|height|domain|marker|line|range|tickvals|dtick|offset|pad|xshift|yshift|ax|ay|arrowsize|arrowwidth|columnwidth|cells|header|annotations|hovertemplate|customdata|nticks|opacity|autoexpand)$/i;

/* compares with the reference values */
const VALIDATION = "app/validation.js";

const MIXES = path.join(ROOT, "tests/option-mixes.json");
/* mixes that --choose tries for each chart */
const TRIED = 60;
const RECORDS = path.join(ROOT, "tests/.tmp/records.json");

const sourceOf = (file) => fs.readFileSync(path.join(SRC, file), "utf8");

/* simulations take seconds: three drawings of each are enough */
const SLOW = ["linesim"];

function findFaults() {
  const acorn = require("acorn");
  const walk = require("acorn-walk");
  const faults = [];
  for (const file of TARGETS) {
    const code = sourceOf(file);
    const add = (node, start, end, text) =>
      faults.push({
        file,
        line: code.slice(0, start).split("\n").length,
        was: code.slice(node.start, node.end).replace(/\s+/g, " ").slice(0, 90),
        now: text.trim(),
        start,
        end,
        text,
      });
    const sheet = /report-/.test(file);
    /* places and sizes on a sheet: arguments of report.say(…), sums with "top", widths of columns */
    const forLook = (ancestors) =>
      ancestors.some(
        (node, index) =>
          (node.type === "Property" && LOOK.test(node.key.name || node.key.value)) ||
          // a line of the Python code that the user can copy; A2 compares it
          (node.type === "TemplateLiteral" &&
            /^(ax|fig|plt|np|x|y) *[.,=[]/.test(node.quasis[0].value.raw)) ||
          // an annotation or a shape that is placed on the paper
          (node.type === "ObjectExpression" &&
            node.properties.some(
              (item) => /^[xy]ref$/.test(item.key?.name) && item.value.value === "paper",
            )) ||
          (node.type === "CallExpression" &&
            /^(report|settings)$/.test(node.callee.object?.name) &&
            !/Function/.test(ancestors[index + 1]?.type)) ||
          (sheet && node.type === "ArrayExpression") ||
          (node.type === "BinaryExpression" &&
            /\b(top|tab|domain|ceil|nticks)\b/.test(code.slice(node.start, node.end))),
      );
    walk.ancestor(acorn.parse(code, { ecmaVersion: 2024 }), {
      BinaryExpression(node, _, ancestors) {
        const other = { "+": "-", "-": "+", "*": "/", "/": "*" }[node.operator];
        const whole = code.slice(node.start, node.end);
        if (!other || /["'`]/.test(whole) || forLook(ancestors)) return;
        const between = code.slice(node.left.end, node.right.start);
        add(node, node.left.end, node.right.start, between.replace(node.operator, other));
      },
      Literal(node, _, ancestors) {
        if (
          typeof node.value !== "number" ||
          Number.isInteger(node.value) ||
          Math.abs(node.value) < 1e-5 ||
          forLook(ancestors)
        )
          return;
        add(ancestors.at(-2), node.start, node.end, String(Number((node.value * 1.01).toPrecision(12))));
      },
      MemberExpression(node, _, ancestors) {
        const other = { min: "max", max: "min" }[node.property.name];
        if (node.object.name !== "Math" || !other || forLook(ancestors)) return;
        add(ancestors.at(-2), node.property.start, node.property.end, other);
      },
    });
  }
  return faults;
}

/* what the files expect of a browser; the clock stands still */
function prepare(sandbox) {
  vm.runInContext(
    `globalThis.window = globalThis;
     globalThis.console = { error() {}, log() {}, warn() {} };
     const Real = Date;
     globalThis.Date = class extends Real {
       constructor(...parts) { super(...(parts.length ? parts : [${Date.UTC(2026, 11, 31, 10)}])); }
       static now() { return ${Date.UTC(2026, 11, 31, 10)}; }
     };
     globalThis.SPCApp = { flat: (text) => String(text).replace(/<[^>]*>/g, ""), number: String };`,
    sandbox,
  );
}

/* ---- the choice of the mixes of tests/options.js, in a worker ---- */
/* keeps a mix when it runs code of the formulas that the options one by one and the mixes before do not reach */
function choose({ records }) {
  const { Session } = require("inspector");
  const session = new Session();
  session.connect();
  session.post("Profiler.enable");
  session.post("Profiler.startPreciseCoverage", { callCount: true, detailed: true });
  const sandbox = vm.createContext({});
  prepare(sandbox);
  const reached = new Map();
  for (const file of FILES) {
    const code = sourceOf(file);
    new vm.Script(code, { filename: file }).runInContext(sandbox);
    reached.set(file, new Uint8Array(code.length));
  }
  const draw = vm.runInContext(`(${drawn})`, sandbox);
  const gain = () => {
    let total = 0;
    session.post("Profiler.takePreciseCoverage", (error, { result }) => {
      for (const { url, functions } of result) {
        const known = reached.get(url);
        if (!known) continue;
        for (const { ranges } of functions) {
          const [whole] = ranges;
          if (!whole.count) continue;
          const now = new Uint8Array(whole.endOffset - whole.startOffset);
          for (const range of ranges) {
            now.fill(
              range.count ? 1 : 0,
              range.startOffset - whole.startOffset,
              range.endOffset - whole.startOffset,
            );
          }
          // an inner function that was not called counts on its own
          for (const other of functions) {
            const [inner] = other.ranges;
            if (inner.startOffset > whole.startOffset && inner.endOffset <= whole.endOffset) {
              now.fill(0, inner.startOffset - whole.startOffset, inner.endOffset - whole.startOffset);
            }
          }
          now.forEach((value, index) => {
            if (!value || known[whole.startOffset + index]) return;
            known[whole.startOffset + index] = 1;
            total++;
          });
        }
      }
    });
    return total;
  };
  const isMix = ({ option }) => option.startsWith("mix ");
  const chosen = {};
  for (const record of [...records].sort((first, second) => isMix(first) - isMix(second))) {
    try {
      sandbox.text = JSON.stringify(record);
      draw(vm.runInContext("JSON.parse(text)", sandbox));
    } catch (error) {
      /* a message for the user is an answer as well */
    }
    // a few characters are only another value of one expression
    if (gain() > 15 && isMix(record)) (chosen[record.id] ||= []).push(Number(record.option.slice(4)));
  }
  parentPort.postMessage({ chosen });
}

/* ---- the replay, in a worker ---- */
function replay({ records, calls, reference, faults }) {
  const scripts = new Map();
  const scriptOf = (file, code) => new vm.Script(code, { filename: file });
  for (const file of [...FILES, VALIDATION]) scripts.set(file, scriptOf(file, sourceOf(file)));
  const input = new vm.Script(`globalThis.data = ${JSON.stringify({ records, calls, reference })}`);
  const runner = new vm.Script(`globalThis.drawn = ${drawn}; (${runAll})(data)`);
  const ownerOf = {};
  const took = [];
  /* the drawings of the file with the fault come first; slow simulations of other files are left out */
  function orderFor(fault) {
    const all = records.map((_, index) => index);
    if (!fault) return all;
    const own = (index) => ownerOf[records[index].id] === fault.file;
    // a simulation is replayed a few times only
    const slow = all.filter((index) => own(index) && took[index] > 300).slice(0, 3);
    const quick = all.filter((index) => own(index) && took[index] <= 300);
    return [...quick, ...slow, ...all.filter((index) => !own(index) && took[index] < 50)];
  }
  function run(fault, expected) {
    const sandbox = vm.createContext({
      expected,
      order: orderFor(fault),
      file: fault?.file,
      took,
      now: () => performance.now(),
    });
    prepare(sandbox);
    try {
      for (const file of [...FILES, VALIDATION]) {
        const changed = fault && fault.file === file;
        const code = changed && sourceOf(file);
        const script = changed
          ? scriptOf(file, code.slice(0, fault.start) + fault.text + code.slice(fault.end))
          : scripts.get(file);
        script.runInContext(sandbox, { timeout: 5000 });
        if (!fault) for (const id of Object.keys(sandbox.Extra?.types || {})) ownerOf[id] ||= file;
      }
      input.runInContext(sandbox);
      // the original code is replayed whole; a fault that makes an endless loop is stopped sooner
      return runner.runInContext(sandbox, { timeout: fault ? 30000 : 180000 });
    } catch (error) {
      return { found: "stops: " + String(error.message).slice(0, 60) };
    }
  }
  const first = run();
  if (first.found) throw new Error("the original code " + first.found);
  const again = run({ file: "" }, first.answers);
  if (again.found) throw new Error("not repeatable: " + again.found);
  for (const fault of faults) {
    const began = Date.now();
    parentPort.postMessage({ fault, found: run(fault, first.answers).found, ms: Date.now() - began });
  }
}

/* runs in the sandbox: draws a chart with the recorded inputs */
function drawn(record) {
  const said = [];
  const both = (english, vietnamese) => (english === vietnamese ? english : `${english} ¦ ${vietnamese}`);
  const number = (value) =>
    typeof value === "number" && Number.isFinite(value)
      ? String(Number(value.toPrecision(5)))
      : String(value);
  const context = {
    v: record.v,
    head: record.head,
    title: record.title,
    color: "#000",
    fmt: number,
    safe: String,
    num: (id) => (record.num[id] || []).slice(),
    text: (id) => (record.text[id] || []).slice(),
    isNum: (id) => record.isNum[id],
    skipped: (id) => record.skipped[id],
    n: (key) => record.n[key] ?? null,
    // both languages at once, as on the page of check O1
    tr: both,
    stat: (en, vi, value) => said.push([both(en, vi), value]),
    note: (en, vi) => said.push(both(en, vi)),
    fail: (_, vi) => {
      throw new Error(vi);
    },
  };
  // a report is in one language, so it is drawn in both
  return (record.v.rl ? ["vi", "en"] : [""]).map((language) => {
    if (language) context.v = { ...record.v, rl: language };
    const { traces, title, xTitle, yTitle, layout = {} } = Extra.types[record.id].draw(context);
    return [
      said.splice(0),
      [title, xTitle, yTitle],
      traces,
      layout.shapes || [],
      (layout.annotations || []).map((item) => [
        item.text,
        item.xref === "paper" ? null : item.x,
        item.yref === "paper" ? null : item.y,
      ]),
    ];
  });
}

/* runs in the sandbox */
function runAll({ records, calls, reference }) {
  const expected = globalThis.expected;
  const answers = [];
  // as in plainFigure of run.js: the look of a figure is not a result
  const UNSEEN =
    /colors?$|^(font|textfont|insidetextfont|outsidetextfont|tickfont|titlefont|hoverlabel|size|width|height|dash|opacity|family|symbol|fillcolor|linecolor|bgcolor|bordercolor|colorscale|textposition|columnwidth|pad|align|lighting|cliponaxis|meta|sizeref)$/i;
  const plain = (key, value) => {
    if (UNSEEN.test(key)) return undefined;
    if (typeof value === "number")
      return Number.isFinite(value) ? Number(value.toPrecision(9)) : String(value);
    if (typeof value === "function") return undefined;
    return ArrayBuffer.isView(value) ? Array.from(value) : value;
  };
  const answer = (name, place, work) => {
    let text;
    try {
      text = JSON.stringify(work(), plain);
    } catch (error) {
      text = "error " + error.message;
    }
    if (expected && expected[place] !== text) return name;
    answers[place] = text;
    return null;
  };
  const { functions, nist, screens } = reference;
  // these are formulas of the core and of statistical-tests.js; a fault in another file cannot change them
  const shared = !globalThis.file || /^(core|app)|statistical/.test(globalThis.file);
  for (const [name, parameters, wanted] of shared ? functions : []) {
    // slow, and in this file only
    if (/tukey/.test(name) && !/statistical/.test(globalThis.file)) continue;
    let fits = false;
    try {
      fits = SPCValidation.functionFits(name, parameters, wanted);
    } catch (error) {
      /* a formula that stops does not fit */
    }
    if (!fits) return { found: "reference " + name };
  }
  for (const set of shared ? nist : []) {
    if (!(SPCValidation.nistDigits(set) >= SPCValidation.digitsAsked(set)))
      return { found: "NIST " + set.name };
  }
  const first = calls.length + records.length;
  for (const [index, [name, { csv, set }]] of Object.entries(screens).entries()) {
    const found = answer(name, first + index, () => {
      const figure = [];
      return [SPCValidation.statisticsOf(name.split(":")[0], csv, set, figure), figure];
    });
    if (found) return { found };
  }
  for (const [index, [name, parameters]] of shared ? calls.entries() : []) {
    const found = answer(name, index, () => {
      const [place, method] = name.split(".");
      return window[place][method](...parameters);
    });
    if (found) return { found };
  }
  for (const index of globalThis.order) {
    const record = records[index];
    const before = globalThis.now();
    const found = answer(record.id + " " + record.option, calls.length + index, () => {
      return globalThis.drawn(record);
    });
    if (!expected) globalThis.took[index] = globalThis.now() - before;
    if (found) return { found };
  }
  return { answers };
}

/* ---- the recording, in a browser ---- */
async function record(mixesOf) {
  const { execFileSync } = require("child_process");
  const { chromium } = require("playwright");
  const file = path.join(ROOT, "tests/.tmp/mutate.html");
  execFileSync("node", [
    path.join(__dirname, "build.js"),
    file,
    "--data",
    path.join(ROOT, "tests/fixtures/data"),
  ]);
  const visit = require("../tests/options.js");
  const browser = await chromium.launch();
  const records = [];
  const calls = new Map();
  let queue = null;
  await Promise.all(
    Array.from({ length: Math.min(4, os.cpus().length) }, async () => {
      const page = await browser.newPage();
      await page.goto("file://" + file);
      await page.waitForFunction(() => window.SPCSave && window.SPCMenu);
      const all = await page.evaluate(() => {
        window.plainFigure = () => 0;
        window.records = [];
        window.calls = {};
        const copy = (value) => JSON.parse(JSON.stringify(value));
        for (const [id, type] of Object.entries(Extra.types)) {
          const draw = type.draw;
          type.draw = (context) => {
            const entry = { id, v: copy(context.v), head: context.head, title: context.title };
            for (const part of ["num", "text", "isNum", "skipped"]) {
              entry[part] = context.head.map((_, index) => context[part](index));
            }
            entry.n = Object.fromEntries(Object.keys(context.v).map((key) => [key, context.n(key)]));
            window.latest = copy(entry);
            return draw(context);
          };
        }
        for (const place of ["Core", "Spc"]) {
          for (const [name, work] of Object.entries(window[place])) {
            if (typeof work !== "function") continue;
            window[place][name] = (...parameters) => {
              const known = (window.calls[`${place}.${name}`] ||= new Set());
              const big = (value) => value?.length > 2000;
              if (known.size < 12 && !parameters.some((value) => big(value) || typeof value === "function")) {
                const text = JSON.stringify(parameters);
                if (text.length < 20000 && !/null/.test(text)) known.add(text);
              }
              return work(...parameters);
            };
          }
        }
        window.afterOption = (type, option) => {
          if (window.latest?.id === type) window.records.push({ ...window.latest, option });
          window.latest = null;
        };
        // function plots and surfaces hold no formula of the targets, and are slow to draw
        return [...document.querySelectorAll("#type option")]
          .map((option) => option.value)
          .filter((id) => (Extra.types[id] ? SPCMenu.place[id][0][0] !== "plots" : !/contour|surf/.test(id)));
      });
      queue ||= all;
      while (queue.length) {
        const type = queue.pop();
        await page.evaluate(`(${visit})(${JSON.stringify(type)}, false, ${JSON.stringify(mixesOf(type))})`);
      }
      const seen = await page.evaluate(() => [
        window.records,
        Object.entries(window.calls).map(([name, known]) => [name, [...known]]),
      ]);
      records.push(...seen[0]);
      for (const [name, texts] of seen[1]) {
        const known = calls.get(name) || calls.set(name, new Set()).get(name);
        for (const text of texts) known.add(text);
      }
    }),
  );
  await browser.close();
  return {
    records,
    calls: [...calls].flatMap(([name, known]) => [...known].map((text) => [name, JSON.parse(text)])),
  };
}

async function main() {
  const again = process.argv.includes("--again");
  const [count = 400, seed = 1] = process.argv.slice(2).filter(Number).map(Number);
  const started = Date.now();
  const { records, calls } = again
    ? JSON.parse(fs.readFileSync(RECORDS, "utf8"))
    : await record((type) => JSON.parse(fs.readFileSync(MIXES, "utf8"))[type]);
  if (!again) fs.writeFileSync(RECORDS, JSON.stringify({ records, calls }));
  const used = {};
  const kept = records.filter(({ id }) => !SLOW.includes(id) || (used[id] = (used[id] || 0) + 1) <= 3);
  const reference = JSON.parse(fs.readFileSync(path.join(ROOT, "tests/reference.json"), "utf8"));
  const nist = require("./nist.js");
  reference.nist = nist.names().map(nist.read);
  const all = findFaults();
  let state = seed;
  const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
  for (let step = 0; step < 10; step++) random();
  const chosen = [];
  while (chosen.length < count && all.length) {
    chosen.push(all.splice(Math.floor(random() * all.length), 1)[0]);
  }
  console.log(
    `${records.length} drawings, ${calls.length} calls, ${chosen.length} faults, recorded in ${Math.round((Date.now() - started) / 1000)} s`,
  );
  const missed = [];
  let found = 0;
  const workers = Math.min(4, os.cpus().length);
  await Promise.all(
    Array.from(
      { length: workers },
      (_, part) =>
        new Promise((resolve, reject) => {
          const faults = chosen.filter((_, index) => index % workers === part);
          const worker = new Worker(__filename, { workerData: { records: kept, calls, reference, faults } });
          worker.on("message", (result) => (result.found ? found++ : missed.push(result.fault)));
          worker.on("error", reject);
          worker.on("exit", resolve);
        }),
    ),
  );
  missed.sort((first, second) => (first.file + first.line).localeCompare(second.file + second.line));
  for (const fault of missed)
    console.log(`MISSED ${fault.file}:${fault.line}  ${fault.was}  →  ${fault.now}`);
  console.log(`found ${found} of ${chosen.length} (${((100 * found) / chosen.length).toFixed(1)}%)`);
}

/* writes tests/option-mixes.json */
async function chooseMixes() {
  const tried = Array.from({ length: TRIED }, (_, index) => index + 1);
  const { records } = await record((type) => (SLOW.includes(type) ? [1, 2] : tried));
  const types = [...new Set(records.map(({ id }) => id))].filter((id) => !SLOW.includes(id));
  const chosen = {};
  const workers = Math.min(4, os.cpus().length);
  await Promise.all(
    Array.from(
      { length: workers },
      (_, part) =>
        new Promise((resolve, reject) => {
          const own = records.filter(({ id }) => types.indexOf(id) % workers === part);
          const worker = new Worker(__filename, { workerData: { records: own, choose: true } });
          worker.on("message", (result) => Object.assign(chosen, result.chosen));
          worker.on("error", reject);
          worker.on("exit", resolve);
        }),
    ),
  );
  for (const type of SLOW) chosen[type] = [1, 2];
  const lines = Object.keys(chosen)
    .sort()
    .map((type) => `  ${JSON.stringify(type)}: [${chosen[type].join(", ")}]`);
  fs.writeFileSync(MIXES, `{\n${lines.join(",\n")}\n}\n`);
  console.log(`${records.length} drawings, ${Object.values(chosen).flat().length} mixes chosen`);
}

if (!isMainThread) (workerData.choose ? choose : replay)(workerData);
else if (process.argv.includes("--choose")) chooseMixes();
else main();
