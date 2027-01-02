/* Drawing only the points that can be seen. The browser makes one element for each marker, so 100,000 markers
   take many seconds, although most of them lie under other markers. A trace with more than LIMIT markers is
   drawn with one marker for each small cell of the plot (a line: the first, last, lowest and highest point of
   each column of pixels). Calculations never use this: they have all values before anything is drawn. Zooming
   in chooses again, so every point of a small region is shown. */
(function () {
  "use strict";

  const Plotly = window.Plotly;
  const plotlyReact = Plotly.react.bind(Plotly);
  const LIMIT = 10000;
  const BOX_LIMIT = 2000;
  const COLUMNS = 2000;
  const MARKER_COLUMNS = 500;
  const BOX_LEVELS = 150;
  const BOX_ACROSS = 12;
  const CELLS_ACROSS = 200;
  const CELLS_UP = 100;
  const STROKE_CELLS = 30;

  const isScatter = (trace) => /^(scatter)?$/.test(trace.type || "");
  const isRising = (values) =>
    values.every((value, index) => index === 0 || (typeof value === "number" && value >= values[index - 1]));
  const isMany = (trace) =>
    isScatter(trace) &&
    /^(markers|lines|lines\+markers)$/.test(trace.mode || "") &&
    !(trace.fill && trace.fill !== "none") &&
    !trace.stackgroup &&
    Array.isArray(trace.x) &&
    Array.isArray(trace.y) &&
    trace.y.length > LIMIT &&
    trace.x.length === trace.y.length;
  /* separate strokes: two points and a gap, again and again */
  const isStems = (trace) =>
    trace.mode === "lines" &&
    trace.y.length % 3 === 0 &&
    trace.y.every((value, index) => (value === null || value === undefined) === (index % 3 === 2));
  /* a box with all its points; its quartiles are given, so they do not depend on the points that are drawn */
  const isCrowdedBox = (trace) =>
    trace.type === "box" &&
    trace.boxpoints === "all" &&
    Array.isArray(trace.q1) &&
    Array.isArray(trace.y) &&
    trace.y.some((values) => Array.isArray(values) && values.length > BOX_LIMIT);

  /* position of each value along the axis, 0 to 1; null outside the range. Names count in order of appearance. */
  function placesOf(values, range, isLog) {
    const isNumber = (value) => typeof value === "number";
    const scale = isLog ? (value) => Math.log10(value) : (value) => value;
    if (!values.every((value) => value === null || isNumber(value))) {
      const order = new Map();
      values.forEach((value) => order.has(value) || order.set(value, order.size));
      return { names: true, at: values.map((value) => order.get(value)) };
    }
    let [low, high] = range ? [Math.min(...range), Math.max(...range)] : [Infinity, -Infinity];
    const scaled = values.map((value) => (value === null ? NaN : scale(value)));
    if (!range) {
      for (const value of scaled) {
        if (!Number.isFinite(value)) continue;
        if (value < low) low = value;
        if (value > high) high = value;
      }
    }
    const span = high - low || 1;
    return {
      names: false,
      at: scaled.map((value) =>
        Number.isFinite(value) && value >= low && value <= high ? (value - low) / span : null,
      ),
    };
  }

  const looksOf = (trace) => {
    const { color, symbol, size } = trace.marker || {};
    const lists = [color, symbol, size].filter(Array.isArray);
    const isScale = Array.isArray(color) && typeof color[0] === "number";
    return lists.length && !isScale ? (index) => lists.map((list) => list[index]).join("|") : () => "";
  };

  /* positions of the points to draw, in order */
  function choose(trace, { xRange, yRange, xLog, yLog, share = 1 } = {}) {
    if (trace.mode !== "markers" && !isRising(trace.x))
      return isStems(trace)
        ? xRange
          ? everyIndex(trace)
          : chooseStems(trace)
        : chooseStrokes(trace, yRange);
    const across = placesOf(trace.x, xRange, xLog);
    const up = placesOf(trace.y, yRange, yLog);
    const look = looksOf(trace);
    const hasLine = /lines/.test(trace.mode);
    const shrink = Math.sqrt(share);
    const columns = trace.mode === "lines" ? COLUMNS : MARKER_COLUMNS;
    const kept = new Set();
    const cells = new Map();
    /* the whole range must still be found when the zoom is taken back */
    const ends = {};
    const extreme = (key, value, index, isLower) => {
      if (
        typeof value === "number" &&
        (!ends[key] || (isLower ? value < ends[key][0] : value > ends[key][0]))
      )
        ends[key] = [value, index];
    };
    for (let index = 0; index < trace.y.length; index++) {
      extreme("left", trace.x[index], index, true);
      extreme("right", trace.x[index], index, false);
      extreme("low", trace.y[index], index, true);
      extreme("high", trace.y[index], index, false);
      const column = across.at[index];
      const level = up.at[index];
      if (column === null || level === null) {
        /* a gap in a line stays a gap */
        if (hasLine && trace.y[index] === null && trace.y[index - 1] !== null) kept.add(index);
        continue;
      }
      if (hasLine) {
        const key = (across.names ? column : Math.floor(column * columns * shrink)) + "/" + look(index);
        const cell = cells.get(key);
        if (!cell) {
          cells.set(key, { first: index, last: index, low: index, high: index });
        } else {
          cell.last = index;
          if (trace.y[index] < trace.y[cell.low]) cell.low = index;
          if (trace.y[index] > trace.y[cell.high]) cell.high = index;
        }
      } else {
        const key =
          (across.names ? column : Math.floor(column * CELLS_ACROSS * shrink)) +
          "/" +
          (up.names ? level : Math.floor(level * CELLS_UP * shrink)) +
          "/" +
          look(index);
        if (!cells.has(key)) cells.set(key, { first: index });
      }
    }
    for (const cell of cells.values()) for (const index of Object.values(cell)) kept.add(index);
    for (const [, index] of Object.values(ends)) kept.add(index);
    return [...kept].sort((first, second) => first - second);
  }

  const everyIndex = (trace) => trace.y.map((_, index) => index);
  const GAP = -1;
  /* a line that runs to and fro, for example between the names of a few groups: of the strokes between the same
     two places one is drawn. The strokes are separated by gaps. */
  function chooseStrokes(trace, yRange) {
    const cellsOf = (values, range) => {
      const names = new Map();
      const numbers = values.filter(Number.isFinite);
      const [low, high] = range || [
        numbers.reduce((least, value) => Math.min(least, value), Infinity),
        numbers.reduce((most, value) => Math.max(most, value), -Infinity),
      ];
      return values.map((value) => {
        if (typeof value === "number") return Math.round(((value - low) / (high - low || 1)) * STROKE_CELLS);
        return value && (names.get(value) || (names.set(value, "n" + names.size), names.get(value)));
      });
    };
    const isGap = (index) => trace.y[index] === null || trace.y[index] === undefined;
    const [across, up] = [cellsOf(trace.x), cellsOf(trace.y, yRange)];
    const [look, seen, ends] = [looksOf(trace), new Set(), {}];
    for (let index = 0; index < trace.y.length; index++) {
      if (isGap(index)) continue;
      if (!("low" in ends) || trace.y[index] < trace.y[ends.low]) ends.low = index;
      if (!("high" in ends) || trace.y[index] > trace.y[ends.high]) ends.high = index;
    }
    const wanted = new Set(Object.values(ends));
    const place = (index) => `${across[index]}/${up[index]}/${look(index)}`;
    const chosen = [];
    for (let index = 1; index < trace.y.length; index++) {
      if (isGap(index) || isGap(index - 1)) continue;
      const key = `${place(index - 1)} ${place(index)}`;
      if (seen.has(key) && !wanted.has(index) && !wanted.has(index - 1)) continue;
      seen.add(key);
      if (chosen.at(-1) !== index - 1) chosen.push(GAP, index - 1);
      chosen.push(index);
    }
    return chosen.slice(1);
  }

  /* as many points at each height as can lie side by side */
  function thinBox(values) {
    const numbers = values.filter((value) => typeof value === "number");
    const low = numbers.reduce((least, value) => Math.min(least, value), Infinity);
    const high = numbers.reduce((most, value) => Math.max(most, value), -Infinity);
    const counts = new Map();
    return numbers.filter((value) => {
      const level = Math.floor(((value - low) / (high - low || 1)) * BOX_LEVELS);
      counts.set(level, (counts.get(level) || 0) + 1);
      return counts.get(level) <= BOX_ACROSS || value === low || value === high;
    });
  }
  /* strokes: in each column of pixels the longest of them */
  function chooseStems(trace) {
    const across = placesOf(trace.x.map((value, index) => (index % 3 === 2 ? trace.x[index - 1] : value)));
    const columns = new Map();
    for (let index = 0; index < trace.y.length; index += 3) {
      const column = Math.floor(across.at[index] * COLUMNS);
      const [first, second] = [trace.y[index], trace.y[index + 1]];
      const kept = columns.get(column) || { low: index, high: index };
      if (Math.min(first, second) < Math.min(trace.y[kept.low], trace.y[kept.low + 1])) kept.low = index;
      if (Math.max(first, second) > Math.max(trace.y[kept.high], trace.y[kept.high + 1])) kept.high = index;
      columns.set(column, kept);
    }
    return [...new Set([...columns.values()].flatMap(({ low, high }) => [low, high]))]
      .sort((first, second) => first - second)
      .flatMap((index) => [index, index + 1, index + 2]);
  }

  /* every list with one entry for each point is shortened in the same way */
  function pick(part, total, chosen) {
    return Object.fromEntries(
      Object.entries(part).map(([key, value]) => {
        if (Array.isArray(value) && value.length === total)
          return [key, chosen.map((index) => (index === GAP ? null : value[index]))];
        const isPlain = value && Object.getPrototypeOf(value) === Object.prototype;
        return [key, isPlain ? pick(value, total, chosen) : value];
      }),
    );
  }

  const axisOf = (trace, letter) => `${letter}axis${(trace[letter + "axis"] || letter).slice(1)}`;
  let full = null;
  let chosen = [];
  let shownView = "";
  const viewOf = (chart) =>
    JSON.stringify(
      Object.entries(chart._fullLayout || {})
        .filter(([key, axis]) => /^[xy]axis\d*$/.test(key) && axis?.range)
        .map(([key, axis]) => [key, axis.autorange ? "all" : axis.range]),
    );
  function thin(traces, layout, chart) {
    const many = traces.filter(isMany);
    /* the cells are shared by the plots of one figure */
    const plots = new Set(many.map((trace) => (trace.xaxis || "x") + (trace.yaxis || "y"))).size;
    chosen = [];
    return traces.map((trace, index) => {
      if (isCrowdedBox(trace))
        return {
          ...trace,
          y: trace.y.map((values) => (values.length > BOX_LIMIT ? thinBox(values) : values)),
        };
      if (!isMany(trace)) return trace;
      const settings = { share: 1 / Math.max(1, plots) };
      for (const letter of ["x", "y"]) {
        const key = axisOf(trace, letter);
        const axis = chart ? chart._fullLayout[key] : layout[key];
        settings[letter + "Log"] = axis?.type === "log";
        if (axis?.range && axis.autorange !== true && axis.range.every(Number.isFinite))
          settings[letter + "Range"] = axis.range;
      }
      chosen[index] = choose(trace, settings);
      return pick(trace, trace.y.length, chosen[index]);
    });
  }

  function chooseAgain() {
    const chart = document.getElementById("chart");
    if (!full || viewOf(chart) === shownView) return;
    shownView = viewOf(chart);
    /* names, colours and visibility may have been changed on the chart since it was drawn */
    const traces = full.map((trace, index) =>
      isMany(trace)
        ? { ...trace, visible: chart.data[index].visible, name: chart.data[index].name }
        : chart.data[index],
    );
    plotlyReact(chart, thin(traces, chart.layout, chart), chart.layout, chart._context);
  }

  Plotly.react = (target, traces, layout, config) => {
    const chart = typeof target === "string" ? document.getElementById(target) : target;
    if (!traces.some((trace) => isMany(trace) || isCrowdedBox(trace))) {
      full = null;
      chosen = [];
      return plotlyReact(target, traces, layout, config);
    }
    full = traces;
    const drawn = plotlyReact(target, thin(traces, layout), layout, config);
    shownView = viewOf(chart);
    chart.removeListener("plotly_relayout", chooseAgain);
    chart.on("plotly_relayout", chooseAgain);
    return drawn;
  };

  window.SPCPoints = {
    LIMIT,
    choose,
    /* the point of the data behind a drawn point */
    original: (trace, point) => (chosen[trace] ? chosen[trace][point] : point),
    drawn: (trace, point) => (chosen[trace] ? chosen[trace].indexOf(point) : point),
    total: (trace) => full?.[trace]?.y.length,
    /* [drawn, all] for the traces that are not drawn in full; null when every point is shown */
    counts: () => {
      const thinned = chosen.flatMap((list, index) =>
        list && /markers/.test(full[index].mode)
          ? [[new Set(list.filter((item) => item !== GAP)).size, full[index].y.length]]
          : [],
      );
      return thinned.length
        ? thinned.reduce(([shown, all], [some, total]) => [shown + some, all + total], [0, 0])
        : null;
    },
  };
})();
