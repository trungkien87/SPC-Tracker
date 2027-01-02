/* Runs in the page: draws the example of a chart once for every other value of every input, and returns what the
   chart says as { "input=value": [statistics, figure] }. Used by check O1 of run.js,
   which gives the mixes of tests/option-mixes.json. */
module.exports = async (type, onlyRead, mixes = []) => {
  /* some choices need other inputs as well; one input at a time would only end in a message */
  const each = (rows, work) => rows.map((row, index) => (index ? work([...row], index) : row));
  const scaled =
    (index, factor, from = 1, until = Infinity) =>
    (row, at = from) => {
      if (at >= from && at < until && typeof row[index] === "number") {
        row[index] = Number((row[index] * factor).toPrecision(6));
      }
      return row;
    };
  const SCENARIOS = {
    // the biggest loss is quality, then speed
    func: [
      { expr: "sin(x) + 2*x - 3/(x^2 + 1)" },
      { expr: "exp(-x/2) * sqrt(abs(x)) + log(x + 5)", x0: "-3", x1: "7" },
    ],
    oee: [
      // pieces that were worked again
      {
        rows: (rows, column) =>
          rows.map((row, index) =>
            index ? [...row, Math.floor((row[column("t")] - row[column("k")]) / 2)] : [...row, "Rework"],
          ),
        w: "last",
      },
      // by machine
      {
        rows: (rows, column) =>
          rows.map((row, index) =>
            index
              ? [
                  ...(index % 3 ? row : scaled(column("t"), 0.9)(scaled(column("k"), 0.85)([...row]))),
                  "M" + (index % 3),
                ]
              : [...row, "Machine"],
          ),
        g: "last",
      },
      { rows: (rows, column) => each(rows, scaled(column("s"), 0.5)), h1: "-1", h2: "-1" },
      // pieces made and good pieces together; good pieces only
      {
        rows: (rows, column) => each(rows, (row) => scaled(column("t"), 0.6)(scaled(column("k"), 0.6)(row))),
      },
      { rows: (rows, column) => each(rows, scaled(column("k"), 0.6)) },
    ],
    // two groups of different size
    rmanova: [
      {
        rows: (rows, column) => {
          const people = [...new Set(rows.slice(1).map((row) => row[column("s")]))];
          const groupOf = (row) => (people.indexOf(row[column("s")]) % 3 ? "P" : "Q");
          return [[...rows[0], "Team"], ...rows.slice(1).map((row) => [...row, groupOf(row)])];
        },
        g: "last",
      },
      // times that are numbers, not in order
      {
        rows: (rows, column) => {
          const times = [...new Set(rows.slice(1).map((row) => row[column("t")]))];
          return each(rows, (row) =>
            row.with(column("t"), [8, 2, 10, 4, 6][times.indexOf(row[column("t")])]),
          );
        },
      },
    ],
    shiftreport: [{ rows: (rows, column) => each(rows, scaled(column("a") + 1, 1.5, 2, 4)) }],
    trainsheet: [
      { rows: (rows, column) => each(rows, (row, at) => (at === 2 ? row.with(column("n"), "") : row)) },
    ],
    vendorscore: [
      { rows: (rows, column) => each(rows, scaled(column("v1"), 0.5)) },
      // two suppliers with the same scores
      { rows: (rows, column) => each(rows, (row) => row.with(column("v2"), row[column("v1")])) },
    ],
    // one reading of each setting: Lenth's method
    doe: [{ rows: (rows) => rows.filter((_, index) => !index || index % 3 === 1) }],
    punchlist: [{ at: "2027-03-20" }, { at: "2027-06-01" }],
    runchart: [
      {
        rows: (rows, column) =>
          each(rows, (row) => row.with(column("c"), Number(row[column("c")].toPrecision(2)))),
      },
    ],
    xbar: [{ base: "10" }, { base: "1" }],
    tolstack: [
      // off the middle, with a dimension that counts twice
      {
        rows: (rows, column) => rows.map((row, at) => (at === 3 ? row.with(column("d"), 2) : row)),
        lsl: "0.0005",
        usl: "0.03",
      },
      // the worst combination just fits
      { lsl: "-0.0035", usl: "0.0185" },
      {
        rows: (rows, column) => each(rows, (row) => scaled(column("l"), 1.5)(scaled(column("u"), 1.5)(row))),
      },
      {
        rows: (rows, column) => each(rows, (row) => scaled(column("l"), 2.5)(scaled(column("u"), 2.5)(row))),
      },
      {
        rows: (rows, column) => each(rows, (row) => scaled(column("l"), 0.3)(scaled(column("u"), 0.3)(row))),
      },
    ],
    guardband: [
      { U: "0.06", r: "1" },
      // both limits close: the guard band is made wider, or there is no room for it
      { U: "0.087", r: "1" },
      { U: "0.08", r: "0.8224" },
      { U: "0.095", r: "1", message: true },
      { U: "0.3", r: "1", message: true },
    ],
    gaugesheet: [
      // a gauge that repeats badly
      {
        rows: (rows, column) => {
          const values = rows.slice(1).map((row) => row[column("c")]);
          const middle = Core.mean(values);
          return each(rows, (row) =>
            row.with(column("c"), Number((middle + (row[column("c")] - middle) * 6).toFixed(4))),
          );
        },
      },
    ],
    relreport: [
      // the second stage is higher and drifts
      {
        rows: (rows, column) => {
          const spread = Core.stdev(rows.slice(1).map((row) => row[column("c")]));
          const moved = (row, at) =>
            row.with(
              column("c"),
              Number((row[column("c")] + spread * (0.5 + (2 * at) / rows.length)).toFixed(5)),
            );
          return [
            [...rows[0], "Stage"],
            ...rows.slice(1).map((row) => [...row, "FAT"]),
            ...rows.slice(1).map((row, index) => [...moved(row, index), "SAT"]),
          ];
        },
        g: "last",
      },
      { grr: "0.2" },
      { grr: "45", cgk: "1.1" },
      { cgk: "1.33" },
      // good enough in spread, but off the middle
      { lsl: "11.980", usl: "11.997" },
      // an earlier stage with half the spread
      {
        rows: (rows, column) => {
          const values = rows.slice(1).map((row) => row[column("c")]);
          const middle = Core.mean(values);
          return [
            [...rows[0], "Stage"],
            ...rows
              .slice(1)
              .map((row) => [
                ...row.with(column("c"), Number((middle + (row[column("c")] - middle) * 0.5).toFixed(5))),
                "FAT",
              ]),
            ...rows.slice(1).map((row) => [...row, "SAT"]),
          ];
        },
        g: "last",
      },
    ],
    procreport: [
      { rows: (rows, column) => each(rows, scaled(column("c"), 1.06, 1, Math.ceil(rows.length * 0.2))) },
    ],
    probcalc: [
      { dist: "binomial", a: "20", b: "0.1", x: "3", q: "0.9" },
      { dist: "poisson", a: "4", x: "6", q: "0.95" },
      { dist: "exponential", a: "2", x: "3", q: "0.5" },
      { dist: "normal", a: "10", b: "2", x: "13", q: "0.975" },
    ],
    power: [
      { kind: "p2", diff: "0.1", sd: "0.05", power: "0.8" },
      { kind: "t1", diff: "0.4", sd: "1" },
    ],
    doeplan: [
      { f: "A:1:2 ; B:3:5 ; C:1:9 ; D:2:4 ; E:0:1", frac: "quarter" },
      { f: "A:1:2 ; B:3:5 ; C:1:9 ; D:2:4 ; E:0:1 ; F:5:6", frac: "eight" },
      { f: "A:1:2 ; B:3:5 ; C:1:9 ; D:2:4 ; E:0:1 ; F:5:6 ; G:1:3", frac: "half", r: "1" },
    ],
    rsmplan: [
      { f: "A:1:3 ; B:10:20 ; C:0:4", alpha: "bbd", c: "3" },
      { f: "A:1:3 ; B:10:20 ; C:0:4 ; D:5:9", alpha: "rot", c: "6" },
    ],
    mixplan: [{ n: "A ; B ; C ; D", m: "3" }],
    johnson: [{ lsl: "11.997", usl: "12.015" }],
    sprtplan: [
      // rejected at the third failure, and accepted in spite of one
      { seq: "0 1" + " 0".repeat(21) + " 1 0 1" },
      { seq: "0 1" + " 0".repeat(48) },
      { seq: "0 1 1 0 1" },
      { seq: "0 0 0 1 0" },
      { seq: Array(30).fill("0").join(" ") },
      { r0: "99.5", r1: "95", a: "2", b: "5" },
    ],
    demoplan: [
      { k: "2", n: "40", f: "1", have: "60" },
      { r: "95", cl: "95", m: "2", beta: "1.5" },
    ],
    capbatch: [{ small: "table", table: "5:2.5 ; 25:1.9 ; 50:1.6 ; 125:1.33", usl: "99" }, { usl: "99" }],
    optimizer: [
      { g1: "target", l1: "1.4 ; 2.2 ; 1.65", g2: "min", l2: "24.3 ; 25" },
      { g1: "max", l1: "1.5 ; 2" },
    ],
    copula: [
      { kind: "t", th: "0.5" },
      { kind: "clayton", th: "2" },
      { kind: "frank", th: "-3" },
      { kind: "gumbel", th: "1.8" },
      { kind: "gaussian", th: "-0.4" },
    ],
    gumbudget: [
      { mode: "rel", y: "20" },
      { mode: "pct", y: "20", k: "t95" },
      { y: "20", k: "t9545" },
    ],
    aql: [{ aql: "0.1", rql: "0.5" }, { lot: "500" }, { lot: "1200", aql: "0.65", rql: "4" }],
    sumtest: [
      { rows: (rows) => rows.slice(0, 2), mu: "249.5" },
      { rows: (rows) => rows.slice(0, 3), conf: "90" },
      { rows: (rows) => rows.slice(0, 3) },
    ],
    zscore: [{ sp: "" }],
    cpkmonth: [{ need: "1.67" }, { need: "", index: "cmk" }],
    acceptchart: [{ usl: "" }, { lsl: "11.994", usl: "11.996", message: true }],
    wilcoxon: [
      { a: "4", b: "3" },
      { b: "-1", mu: "1" },
    ],
    prop: [
      { k1: "1200", k2: "1150", message: true },
      { k2: "", n2: "", p0: "0.03" },
      { k2: "", n2: "", k1: "9", n1: "20" },
    ],
    concession: [{ need: "1.33", ask: "1.1" }],
  };
  const pause = (time) => new Promise((done) => setTimeout(done, time));
  /* changes of the chart before are dropped; the dialog closes after an event */
  const quiet = async () => {
    const dialog = document.getElementById("saveDlg");
    if (!dialog.open) return;
    const closed = new Promise((done) => dialog.addEventListener("close", done, { once: true }));
    document.getElementById("saveDrop").click();
    await closed;
  };
  const openExample = async () => {
    SPCApp.open(type);
    await quiet();
    document.querySelector("#sampleBar button.see")?.click();
    await quiet();
  };
  if (!onlyRead) {
    await openExample();
    if (document.getElementById("type").value !== type) throw new Error(type + " did not open");
  }
  /* ten digits: the last ones depend on the order of the additions, not on the method */
  const rounded = (key, value) =>
    typeof value === "number"
      ? Math.abs(value) < 1e-12
        ? 0
        : Number(value.toPrecision(10))
      : ArrayBuffer.isView(value)
        ? Array.from(value, (item) => rounded("", item))
        : value;
  const write = (element, value) => {
    element.value = value;
    element.dispatchEvent(new Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  };
  const read = () => {
    const figure = chart.data
      ? [
          chart.data,
          chart.layout?.shapes || [],
          // where a note points to belongs to the result; its place on the paper does not
          (chart.layout?.annotations || []).map((item) => [
            item.text,
            item.xref === "paper" ? null : item.x,
            item.yref === "paper" ? null : item.y,
          ]),
          ["title", "xaxis", "yaxis"].map(
            (name) => (name === "title" ? chart.layout?.title : chart.layout?.[name]?.title)?.text,
          ),
        ]
      : document.getElementById("empty").textContent + chart.textContent;
    return [
      document.getElementById("stats").textContent,
      JSON.stringify(window.plainFigure([figure]), rounded),
    ];
  };
  if (onlyRead) return read();
  /* the page is bilingual, except for the reports: these are drawn in one language and read in both */
  const said = async () => {
    const first = read();
    const language = document.querySelector('#extraCtl [data-k="rl"]');
    if (!language) return first;
    write(language, "en");
    await pause(5);
    const second = read();
    write(language, "auto");
    await pause(5);
    return first.map((text, index) => text + second[index]);
  };
  const inputs = () =>
    [
      ...document.querySelectorAll(
        "#extraCtl [data-k], #funcWrap input, #fitWrap select, #aggWrap select, #fsWrap input, #specWrap input, #rulesWrap select, #baseWrap input, #subWrap input",
      ),
    ].filter((element) => !element.closest("[id$=Wrap]")?.hidden && element.dataset.k !== "rl");
  const nameOf = (element) => element.dataset.k || element.id;
  const control = (element) =>
    (Extra.types[type]?.controls || []).find((item) => item.id === element.dataset.k) || {};
  /* a typical measured value, for inputs that are empty */
  const typical = () => {
    const table = SPCApp.table() || [[]];
    const column = table[0].findLastIndex((_, index) => typeof table[1]?.[index] === "number");
    const values = table
      .slice(1)
      .map((row) => row[column])
      .filter((value) => typeof value === "number");
    return values.length ? Core.mean(values) : 1;
  };
  const find = (name) => inputs().find((element) => nameOf(element) === name);
  const otherValues = (element) => {
    if (element.tagName === "SELECT") {
      const options = [...element.options].map((option) => option.value);
      const others = options.filter((value) => value !== element.value);
      if (control(element).kind !== "col") return others;
      // a column: left out where that is allowed, and another column with the same kind of values
      const rows = SPCApp.table() || [[]];
      const isNumber = (column) => rows.slice(1, 9).some((row) => typeof row[column] === "number");
      const used = inputs().map((other) => control(other).kind === "col" && other.value);
      const similar = others
        .filter((value) => value !== "-1" && !used.includes(value) && rows[1]?.[value] !== undefined)
        .filter((value) => element.value === "-1" || isNumber(value) === isNumber(element.value));
      return [others.includes("-1") && "-1", similar.at(-1)].filter(Boolean);
    }
    if (/\d[\s,;]+\d/.test(element.value)) {
      // a list of numbers
      return [
        element.value.replace(/\d+(\.\d+)?/, (number) => String(Number((number * 1.5).toPrecision(4)))),
      ];
    }
    const value = Number(element.value);
    if (element.value.trim() === "") return [String(Number((typical() * 1.01).toPrecision(4)))];
    if (!Number.isFinite(value)) return [];
    if (/^(lsl|usl)$/.test(nameOf(element))) {
      // a limit moves by a part of the tolerance, so that it stays on its side
      const [lower, upper] = ["lsl", "usl"].map((name) => parseFloat(find(name)?.value));
      const width = upper > lower ? upper - lower : Math.abs(value) * 0.05;
      return [-0.15, 0.1].map((part) => String(Number((value + part * width).toPrecision(6))));
    }
    // a percentage stays below 100
    if (value >= 80 && value < 100) return [value - 8, (value + 100) / 2].map(String);
    if (Number.isInteger(value)) return [value + 1, ...(value > 1 ? [value - 1, value * 2] : [])].map(String);
    return [1.1, 0.5].map((factor) => String(Number((value * factor).toPrecision(4))));
  };
  const answers = {};
  const useTable = (rows) => SPCApp.setSampleTable(rows.map((row) => row.join("\t")).join("\n"));
  window.afterOption?.(type, "");
  const example = JSON.stringify(SCENARIOS[type] ? await said() : 0);
  const start = inputs().map((element) => [nameOf(element), element.value]);
  const reset = () => {
    for (const [name, first] of start) {
      if (find(name) && find(name).value !== first) write(find(name), first);
    }
  };
  const plans = inputs().flatMap((element) => otherValues(element).map((value) => [nameOf(element), value]));
  for (const [name, value] of plans) {
    reset();
    if (!find(name)) continue;
    write(find(name), value);
    await pause(5);
    answers[`${name}=${value}`] = await said();
    window.afterOption?.(type, `${name}=${value}`);
  }
  for (const [index, scenario] of (SCENARIOS[type] || []).entries()) {
    reset();
    const { rows, message, ...values } = scenario;
    const original = SPCApp.table();
    if (rows) {
      const column = (name) => Number(find(name).value);
      useTable(rows(original, column));
      await pause(5);
      reset();
      SPCApp.draw();
    }
    const unknown = [];
    for (const [name, value] of Object.entries(values)) {
      const element = find(name);
      const wanted = value === "last" ? [...element.options].at(-1).value : value;
      write(element, wanted);
      if (element.value !== wanted) unknown.push(name);
    }
    await pause(5);
    const answer = await said();
    // a scenario that changes nothing, or ends in a message, tests nothing
    if (JSON.stringify(answer) === example) answer.push("is the same as the example");
    if (!chart.data !== Boolean(message)) answer.push(message ? "gives no message" : "is not drawn");
    if (unknown.length) answer.push("has no such choice: " + unknown);
    answers["scenario " + (index + 1)] = answer;
    window.afterOption?.(type, "scenario " + (index + 1));
    if (rows) {
      useTable(original);
      await pause(5);
    }
  }
  /* other data: reports say something else about a process that is very good, drifts or jumps */
  const table = SPCApp.isSample() && SPCApp.table();
  const tables = [table];
  if (table && table.length > 4) {
    const isNumber = (value) => typeof value === "number";
    const last = table[0].findLastIndex((_, column) =>
      table.slice(1).some((row) => !Number.isInteger(row[column]) && isNumber(row[column])),
    );
    const change = (work) =>
      table.map((row, index) => (index ? row.map((value, column) => work(value, index, column)) : row));
    const typicalOf = table[0].map((_, column) =>
      Core.mean(
        table
          .slice(1)
          .map((row) => row[column])
          .filter(isNumber),
      ),
    );
    const typicalSpread = table[0].map((_, column) => {
      const values = table
        .slice(1)
        .map((row) => row[column])
        .filter(isNumber);
      return values.length > 1 ? Core.stdev(values) : 0;
    });
    const half = Math.ceil(table.length * 0.6);
    const datasets = {
      "fewer rows": table.slice(0, half),
      "one large value": change((value, index, column) =>
        index === 4 && column === last && isNumber(value) ? Number((value * 1.6).toPrecision(6)) : value,
      ),
      "wider spread": change((value, index, column) =>
        column === last && isNumber(value)
          ? Number((value * (1 + 0.06 * Math.sin(index * 2.4))).toPrecision(6))
          : value,
      ),
      "narrow spread": change((value, _, column) =>
        column === last && isNumber(value)
          ? Number((typicalOf[column] + (value - typicalOf[column]) * 0.2).toPrecision(8))
          : value,
      ),
      drift: change((value, index, column) =>
        column === last && isNumber(value)
          ? Number((value * (1 + (0.05 * index) / table.length)).toPrecision(6))
          : value,
      ),
      "every number changes": change((value, index, column) =>
        isNumber(value) && !Number.isInteger(value)
          ? Number((value * (1 + 0.02 * Math.sin(index * 1.7 + column))).toPrecision(6))
          : value,
      ),
      "a hundred times larger": change((value) =>
        isNumber(value) && !Number.isInteger(value) ? Number((value * 100).toPrecision(8)) : value,
      ),
      // each label moves three rows on, so that the groups hold other values
      "other groups": change((value, index, column) =>
        isNumber(value) ? value : table[1 + ((index + 2) % (table.length - 1))][column],
      ),
      "second half higher": change((value, index, column) =>
        column === last && isNumber(value) && index > table.length / 2
          ? Number((value + typicalSpread[column] * 0.7).toPrecision(7))
          : value,
      ),
      "an empty cell": change((value, index, column) => (index === 6 && column === last ? "" : value)),
    };
    for (const [name, rows] of Object.entries(datasets)) {
      useTable(rows);
      await pause(5);
      reset();
      SPCApp.draw();
      answers[name] = await said();
      window.afterOption?.(type, name);
    }
    // the mixes were chosen with these six
    tables.push(...Object.values(datasets).slice(0, 6));
  }
  /* several inputs at once, on one of these tables. The number of a mix decides its values; the mixes that reach
     more of the code were chosen from many by "node scripts/mutate.js --choose". */
  const further = (element) => {
    const value = Number(element.value);
    if (element.tagName === "SELECT" || !Number.isFinite(value)) return otherValues(element);
    if (element.value.trim() === "") return [...otherValues(element), "1.1", "1.6", "12", "35"];
    return [
      ...otherValues(element),
      ...[0.2, 4].map((factor) => String(Number((value * factor).toPrecision(3)))),
    ];
  };
  for (const mix of mixes) {
    let state = mix * 7919;
    const pick = (list) => list[(state = (state * 48271) % 2147483647) % list.length];
    if (table) {
      useTable(tables[mix % tables.length]);
      await pause(5);
    }
    let changed = null;
    for (const element of inputs()) {
      const first = start.find(([name]) => name === nameOf(element))?.[1];
      if (first !== undefined) element.value = first;
      // two of three inputs keep their value: with many changes at once the result is mostly a message
      if (control(element).kind === "col" || pick([0, 1, 2]) > 0) continue;
      const others = further(element);
      if (others.length) [element.value, changed] = [pick(others), element];
    }
    if (!changed) continue;
    write(changed, changed.value);
    await pause(5);
    answers["mix " + mix] = await said();
    window.afterOption?.(type, "mix " + mix);
  }
  await quiet();
  return answers;
};
