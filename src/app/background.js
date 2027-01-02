/* Long work outside the page, in a Web Worker, so that the page keeps answering: the calculation of a chart
   for a large table, and reading a data file. The worker runs the same scripts as the page (core/ and charts/,
   taken from the built file), so the results are the same. Where the browser gives no worker, and in the
   unbuilt page, everything runs in the page as before. */
(function () {
  "use strict";

  /* rows from which a chart is calculated in the worker; below it the answer comes faster without */
  const LARGE = 20000;

  const scripts = (pattern) =>
    [...document.querySelectorAll("script[data-file]")]
      .filter((script) => pattern.test(script.dataset.file) && script.textContent)
      .map((script) => script.textContent);

  /* ---- runs inside the worker */
  function serveCharts() {
    const columns = { numbers: new Map(), cells: new Map(), numeric: [] };
    /* a column that the page has not sent yet: the page sends it and asks again */
    class Missing extends Error {}
    const need = (kind, column) => {
      if (!columns[kind].has(column)) throw Object.assign(new Missing(), { need: [kind, column] });
      return columns[kind].get(column).slice();
    };
    self.onmessage = ({ data: message }) => {
      if (message.columns) {
        if (message.fresh) {
          columns.numbers.clear();
          columns.cells.clear();
        }
        for (const [kind, column, values] of message.columns) {
          /* numbers travel as an array of doubles, an empty cell as NaN */
          columns[kind].set(
            column,
            kind === "numbers" ? Array.from(values, (value) => (Number.isNaN(value) ? null : value)) : values,
          );
        }
        columns.numeric = message.numeric;
      }
      const { id, type, settings, levels, typed, scale, book } = message;
      if (book) SPCLanguage.load(settings.language, book);
      self.HEATSCALE = scale;
      self.SPCApp = { flat: ChartContext.flat };
      const { context, stats, notes } = ChartContext.build({
        ...settings,
        fmt: (value) =>
          ChartContext.formatNumber(
            value,
            () => typed,
            () => levels,
          ),
        data: {
          num: (column) => need("numbers", column),
          cells: (column) => need("cells", column),
          isNum: (column) => columns.numeric[column],
        },
      });
      try {
        const drawing = Extra.types[type].draw(context);
        self.postMessage({ id, drawing, stats, notes });
      } catch (error) {
        if (error instanceof Missing) self.postMessage({ id, need: error.need });
        else if (error.name === "DataCloneError") self.postMessage({ id, inPage: true });
        else
          self.postMessage({
            id,
            failure: { message: error.message, refused: error instanceof ChartContext.Refusal },
          });
      }
    };
  }
  function serveFiles() {
    self.onmessage = ({ data: { id, job, request } }) => {
      try {
        self.postMessage({ id, result: ReadTable.jobs[job](request) });
      } catch (error) {
        self.postMessage({ id, failure: error.message });
      }
    };
  }

  function start(pattern, serve) {
    const parts = scripts(pattern);
    if (!parts.length || typeof Worker === "undefined") return null;
    const url = URL.createObjectURL(
      new Blob(["self.window = self;\n", parts.join("\n;\n"), `\n;(${serve})();`], {
        type: "text/javascript",
      }),
    );
    try {
      return new Worker(url);
    } catch (error) {
      return null;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
  }

  /* ---- charts: one calculation at a time; a newer one stops the one before */
  let charts = null;
  let isBroken = false;
  let running = null;
  let sent = { table: null, keys: new Set() };
  let lastId = 0;
  /* the dictionary of a language goes to each worker once */
  const bookFor = (language) => {
    if (sent.languages?.has(language) || !SPCLanguage.has(language)) return null;
    (sent.languages ??= new Set()).add(language);
    return window.SPCApp.dictionary(language);
  };
  function stop() {
    if (!running) return;
    const { answer } = running;
    charts.terminate();
    charts = null;
    running = null;
    answer(null);
  }
  /* request: { table, type, settings, levels, typed, scale, columns: { numbers, cells, numeric } }
     answer: the drawing, its statistics and notes, or why there is none; null when a newer request came */
  function calculate(request) {
    stop();
    if (isBroken) return Promise.resolve({ inPage: true });
    if (!charts) {
      charts = start(/^(core|charts)\//, serveCharts);
      sent = { table: null, keys: new Set() };
      if (!charts) return Promise.resolve({ inPage: true });
    }
    const worker = charts;
    const id = ++lastId;
    return new Promise((answer) => {
      running = { id, answer };
      const ask = (wanted) => {
        const fresh = sent.table !== request.table;
        if (fresh) sent = { ...sent, table: request.table, keys: new Set() };
        const columns = wanted
          .filter((item) => !sent.keys.has(item.join()))
          .map(([kind, column]) => {
            sent.keys.add([kind, column].join());
            const values = request.columns[kind](column);
            return [
              kind,
              column,
              kind === "numbers" ? Float64Array.from(values, (value) => value ?? NaN) : values,
            ];
          });
        const { type, settings, levels, typed, scale } = request;
        worker.postMessage({
          id,
          type,
          settings,
          levels,
          typed,
          scale,
          book: bookFor(settings.language),
          fresh,
          columns,
          numeric: request.columns.numeric,
        });
      };
      worker.onmessage = ({ data }) => {
        if (data.id !== running?.id) return;
        if (data.need) return ask([data.need]);
        running = null;
        answer(data);
      };
      /* a worker that cannot run at all: the page does the work from now on */
      worker.onerror = () => {
        isBroken = true;
        running = null;
        charts = null;
        answer({ inPage: true });
      };
      ask(request.first);
    });
  }

  /* ---- files */
  let reader = null;
  let readerBroken = false;
  const jobs = new Map();
  function read(job, request) {
    const inPage = async () => window.ReadTable.jobs[job](request);
    if (readerBroken) return inPage();
    if (!reader) {
      reader = start(/^(vendor\/xlsx|core\/(linear|chart-math|spc|read-table))/, serveFiles);
      if (!reader) {
        readerBroken = true;
        return inPage();
      }
      reader.onmessage = ({ data }) => {
        const { done, fail } = jobs.get(data.id);
        jobs.delete(data.id);
        if (data.failure === undefined) done(data.result);
        else fail(new Error(data.failure));
      };
      reader.onerror = () => {
        readerBroken = true;
        reader = null;
        for (const { again } of jobs.values()) again();
        jobs.clear();
      };
    }
    return new Promise((done, fail) => {
      const id = ++lastId;
      jobs.set(id, { done, fail, again: () => inPage().then(done, fail) });
      reader.postMessage({ id, job, request });
    });
  }

  window.SPCBackground = {
    LARGE,
    calculate,
    stop,
    read,
    isReady: () => !isBroken && typeof Worker !== "undefined" && !!scripts(/^charts\/registry/).length,
  };
})();
