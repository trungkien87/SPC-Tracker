/* Edits made on the chart: title, axis names, legend, colours. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  /* what the red points say, for those who do not see the chart */
  function alarmsText(traces) {
    const places = traces.flatMap(({ marker, x }) =>
      Array.isArray(marker?.color) && Array.isArray(x)
        ? x.filter((_, index) => marker.color[index] === "#CF272D")
        : [],
    );
    const list = [...new Set(places)].slice(0, 20).join(", ");
    return list
      ? ". " +
          window.SPCUI.say([
            `Điểm ngoài giới hạn hoặc có tín hiệu: ${list}`,
            `Points out of limits or with a signal: ${list}`,
          ])
      : "";
  }

  const plotlyReact = window.Plotly.react.bind(window.Plotly);
  let seriesEdits = {};
  let layoutEdits = {};
  let seriesIndexes = [];
  let startVisible = [];
  let sourceTitle = "";
  function resetEdits() {
    seriesEdits = {};
    layoutEdits = {};
  }
  function smoothCurve(values, steps) {
    const list = [];
    for (let index = 0; index < values.length - 1; index++) {
      const value = values[Math.max(0, index - 1)];
      const value2 = values[index];
      const value3 = values[index + 1];
      const value4 = values[Math.min(values.length - 1, index + 2)];
      for (let step = 0; step < steps; step++) {
        const ratio = step / steps;
        list.push(
          (value2 * 2 +
            (value3 - value) * ratio +
            (value * 2 - value2 * 5 + value3 * 4 - value4) * ratio * ratio +
            (value2 * 3 - value - value3 * 3 + value4) * ratio * ratio * ratio) *
            0.5,
        );
      }
    }
    list.push(values[values.length - 1]);
    return list;
  }
  const setPath = (target2, path, value) => {
    const parts = path.replace(/\[(\d+)\]/g, ".$1").split(".");
    let target = target2;
    for (let index = 0; index < parts.length - 1; index++) {
      const part = parts[index];
      const text = target[part];
      target[part] = Array.isArray(text)
        ? text.slice()
        : typeof text == "string"
          ? {
              text,
            }
          : Object.assign({}, text);
      target = target[part];
    }
    target[parts[parts.length - 1]] = value;
  };
  /* texts that have their own input are kept there, so each option lives in one place */
  const TEXT_INPUTS = { "title.text": "title", "xaxis.title.text": "xLabel", "yaxis.title.text": "yLabel" };
  /* what is hidden is kept with the edits under "#name" */
  const HIDE = "#";
  /* the look of a part is kept there too, under "@part.option" */
  const LOOK = "@";
  const SPCLook = window.SPCLook;
  const ALL = "all";
  const isHidden = (name) => layoutEdits[HIDE + name] === true;
  const isAcross = (shape) =>
    shape.type === "line" &&
    ((shape.xref === "paper" && shape.y0 === shape.y1) || (shape.yref === "paper" && shape.x0 === shape.x1));
  function hideParts(result) {
    const without = (key) =>
      (result[key] = Object.assign({}, result[key], {
        title: Object.assign({}, result[key] && result[key].title, { text: "" }),
      }));
    if (isHidden("title")) {
      result.title = Object.assign({}, result.title, { text: "" });
    }
    for (const letter of ["x", "y"]) {
      if (isHidden(letter)) {
        Object.keys(result)
          .filter((key) => new RegExp(`^${letter}axis\\d*$`).test(key))
          .forEach(without);
      }
    }
    const hide = (item) => Object.assign({}, item, { visible: false });
    const shapes = result.shapes || [];
    /* the text beside a line goes with the line */
    const limits = shapes.filter((shape) => isAcross(shape) && shape.name !== "spc-line");
    const isBeside = (note) =>
      !note.showarrow &&
      !note.name &&
      limits.some(
        (shape) =>
          (note.yref === "paper" && shape.yref === "paper" && note.x === shape.x0) ||
          (note.xref === "paper" && shape.xref === "paper" && note.y === shape.y0),
      );
    if (isHidden("limits") || isHidden("lines")) {
      result.shapes = shapes.map((shape) =>
        (shape.name === "spc-line" ? isHidden("lines") : isHidden("limits") && isAcross(shape))
          ? hide(shape)
          : shape,
      );
    }
    if (result.annotations) {
      result.annotations = result.annotations.map((note) =>
        (note.name === "spc-note" && isHidden("notes")) ||
        (note.name === "spc-line" && isHidden("lines")) ||
        (isHidden("limits") && isBeside(note))
          ? hide(note)
          : note,
      );
    }
  }
  /* a note at a name that the Y axis does not have has no place on the chart */
  function dropLostNotes(result, traces) {
    const isLost = (note) =>
      note.name === "spc-note" &&
      typeof note.y === "string" &&
      !traces.some((trace) => Array.isArray(trace.y) && trace.y.some((item) => String(item) === note.y));
    if ((result.annotations || []).some(isLost)) {
      result.annotations = result.annotations.map((note) =>
        isLost(note) ? { text: note.text, name: note.name, visible: false } : note,
      );
    }
  }
  /* what is set for all series, then what is set for this one */
  const editsFor = (index) =>
    seriesEdits[ALL] || seriesEdits[index] ? { ...seriesEdits[ALL], ...seriesEdits[index] } : null;
  /* "all" means all: what single series had before is replaced */
  function setAll(key, value) {
    (seriesEdits[ALL] = seriesEdits[ALL] || {})[key] = value;
    for (const [index, edits] of Object.entries(seriesEdits)) {
      if (index !== ALL) {
        delete edits[key];
      }
    }
  }
  const announce = (changes) => document.dispatchEvent(new CustomEvent("spc:plot", { detail: changes }));
  function rememberLayoutEdits(value) {
    announce(byId("chart").quiet ? undefined : value);
    if (byId("chart").quiet) {
      return;
    }
    for (const [key, entry] of Object.entries(value || {})) {
      if (TEXT_INPUTS[key]) {
        byId(TEXT_INPUTS[key]).value = String(entry || "")
          .replace(/<[^>]*>/g, " ")
          .trim()
          .normalize("NFC");
        delete layoutEdits[HIDE + { title: "title", xLabel: "x", yLabel: "y" }[TEXT_INPUTS[key]]];
        continue;
      }
      if (/(^|\.)title(\.text)?$|^legend\.[xy]$|^annotations\[\d+\]\./.test(key)) {
        layoutEdits[key] = entry;
      }
    }
  }
  function rememberTraceNames(value) {
    const [item, part] = value || [];
    if (item && item.name) {
      (part || []).forEach((entry, index) => {
        (seriesEdits[entry] = seriesEdits[entry] || {}).name = Array.isArray(item.name)
          ? item.name[index]
          : item.name;
      });
      announce();
    }
    /* a press on the legend hides or shows a series: kept like the same command of the menu */
    if (item && item.visible !== undefined) {
      (part || []).forEach((entry, index) => {
        const visible = Array.isArray(item.visible)
          ? item.visible[index % item.visible.length]
          : item.visible;
        const hidden = visible === "legendonly" || visible === false;
        const edits = (seriesEdits[entry] = seriesEdits[entry] || {});
        if (hidden === (startVisible[entry] === "legendonly")) {
          delete edits.hidden;
        } else {
          edits.hidden = hidden;
        }
      });
      announce();
    }
  }
  const labelText = (value) => (typeof value === "number" ? window.SPCApp.number(value) : "");
  function withValueLabels(trace) {
    const type = trace.type || "scatter";
    if (trace.meta === "sheet" || !Array.isArray(trace.y)) {
      return trace;
    }
    if (type === "bar") {
      const values = trace.orientation === "h" ? trace.x : trace.y;
      return Object.assign({}, trace, { text: values.map(labelText), textposition: "auto" });
    }
    if (type === "scatter" && /markers/.test(trace.mode || "") && trace.y.length <= 400) {
      return Object.assign({}, trace, {
        mode: trace.mode + (/text/.test(trace.mode) ? "" : "+text"),
        text: trace.y.map(labelText),
        textposition: "top center",
      });
    }
    return trace;
  }
  window.Plotly.react = (value, values, amount, value2) => {
    let flag = false;
    startVisible = values.map((trace) => trace.visible);
    let mapped = values.map((amount) => {
      const value = byId("edSmooth").checked
        ? (function (value) {
            const z = value.z;
            if (
              value.type !== "surface" ||
              !Array.isArray(value.x) ||
              !Array.isArray(value.y) ||
              !Array.isArray(z) ||
              !Array.isArray(z[0]) ||
              Array.isArray(value.x[0]) ||
              Array.isArray(value.y[0])
            ) {
              return null;
            }
            const firstZCount = z[0].length;
            const zCount = z.length;
            if (
              firstZCount < 3 ||
              zCount < 3 ||
              Math.max(firstZCount, zCount) > 60 ||
              z.some((row) => row.some((item) => !Number.isFinite(item))) ||
              value.x.some((item) => !Number.isFinite(+item)) ||
              value.y.some((item) => !Number.isFinite(+item))
            ) {
              return null;
            }
            const maximum = Math.max(2, Math.min(8, Math.floor(160 / Math.max(firstZCount, zCount))));
            const smoothCurveResults = z.map((item) => smoothCurve(item, maximum));
            const smoothCurveResults2 = smoothCurveResults[0].map((item, index) =>
              smoothCurve(
                smoothCurveResults.map((smoothCurveResult) => smoothCurveResult[index]),
                maximum,
              ),
            );
            const smoothCurveResultEntries = smoothCurveResults2[0].map((item, index) =>
              smoothCurveResults2.map((smoothCurveResult) => smoothCurveResult[index]),
            );
            const refineAxis = (values) => {
              const list = [];
              for (let index = 0; index < values.length - 1; index++) {
                for (let step = 0; step < maximum; step++) {
                  list.push(+values[index] + ((values[index + 1] - values[index]) * step) / maximum);
                }
              }
              list.push(+values[values.length - 1]);
              return list;
            };
            const result = Object.assign({}, value, {
              x: refineAxis(value.x),
              y: refineAxis(value.y),
              z: smoothCurveResultEntries,
            });
            delete result.surfacecolor;
            return result;
          })(amount)
        : null;
      if (value) {
        flag = true;
      }
      return value || amount;
    });
    mapped = SPCLook.applyPalette(mapped, layoutEdits[LOOK + "chart.palette"]);
    mapped = mapped.map((item, index) =>
      editsFor(index)
        ? (function (item, seriesEdit) {
            const result = Object.assign({}, item);
            if (seriesEdit.name !== undefined) {
              result.name = seriesEdit.name;
              result.showlegend = true;
            }
            if (seriesEdit.color) {
              if (result.type === "surface" || result.type === "mesh3d") {
                result.colorscale = [
                  [0, seriesEdit.color],
                  [1, seriesEdit.color],
                ];
                result.color = seriesEdit.color;
              } else {
                const line = result.line && result.line.color;
                const result2 = Object.assign({}, result.marker);
                if (result.line || (result.type || "scatter").startsWith("scatter")) {
                  result.line = Object.assign({}, result.line, {
                    color: seriesEdit.color,
                  });
                }
                result2.color = Array.isArray(result2.color)
                  ? result2.color.map((value) => (value === line ? seriesEdit.color : value))
                  : seriesEdit.color;
                result.marker = result2;
                result.fillcolor &&= seriesEdit.color;
              }
            }
            if (seriesEdit.width) {
              result.line = Object.assign({}, result.line, {
                width: seriesEdit.width,
              });
            }
            if (seriesEdit.dash) {
              result.line = Object.assign({}, result.line, {
                dash: seriesEdit.dash,
              });
            }
            if (seriesEdit.symbol) {
              result.marker = Object.assign({}, result.marker, {
                symbol: seriesEdit.symbol,
              });
            }
            if (seriesEdit.hidden !== undefined) {
              result.visible = seriesEdit.hidden ? "legendonly" : true;
            }
            if (seriesEdit.size !== undefined) {
              result.marker = Object.assign({}, result.marker, {
                size: seriesEdit.size,
              });
            }
            return SPCLook.styleSeries(result, seriesEdit);
          })(item, editsFor(index))
        : item,
    );
    const result = Object.assign({}, amount);
    sourceTitle =
      (result.title && result.title.text) || (typeof result.title == "string" ? result.title : "");
    if (sourceTitle && !byId("title").value.trim()) {
      result.title = Object.assign({}, typeof result.title == "string" ? {} : result.title, {
        text: window.SPCChartInfo.title(byId("type").value, sourceTitle),
      });
    }
    // .plot is the group that takes the keyboard focus, so it carries the name of the chart
    byId("chart").parentElement.setAttribute(
      "aria-label",
      ((result.title && result.title.text) || (byId("type").selectedOptions[0] || {}).text || "") +
        alarmsText(mapped),
    );
    for (const [key, entry] of Object.entries(layoutEdits)) {
      const place = /^annotations\[(\d+)\]/.exec(key);
      if (!/^[#@]/.test(key) && !(place && !(result.annotations || [])[place[1]])) {
        setPath(result, key, entry);
      }
    }
    dropLostNotes(result, mapped);
    hideParts(result);
    // 125000.5 on an axis, not 125.0005k and not 125,000.5: a comma is the decimal mark in Vietnamese
    if (window.SPCApp.needsManyDigits()) {
      result.separators ??= ".";
      for (const key of Object.keys(result).filter((name) => /^[xy]axis\d*$/.test(name))) {
        result[key] = Object.assign({ exponentformat: "none" }, result[key]);
      }
    }
    const size = Number(byId("edFont").value);
    if (size >= 8 && size <= 40) {
      result.font = Object.assign({}, result.font, {
        size,
      });
    }
    const edGridValue = byId("edGrid").value;
    if (edGridValue) {
      new Set(["xaxis", "yaxis", ...Object.keys(result).filter((key) => /^[xy]axis\d*$/.test(key))]).forEach(
        (item) =>
          (result[item] = Object.assign({}, result[item], {
            showgrid: edGridValue === "on",
          })),
      );
      if (
        result.scene ||
        mapped.some((item) => ["surface", "scatter3d", "mesh3d", "cone"].includes(item.type))
      ) {
        result.scene = Object.assign({}, result.scene);
        ["xaxis", "yaxis", "zaxis"].forEach(
          (item) =>
            (result.scene[item] = Object.assign({}, result.scene[item], {
              showgrid: edGridValue === "on",
            })),
        );
      }
    }
    const legendPlace = byId("edLegend").value;
    if (legendPlace) {
      result.showlegend = legendPlace !== "off";
    }
    const INSIDE = {
      top: { orientation: "h", x: 0.5, xanchor: "center", y: 1.02, yanchor: "bottom" },
      topleft: { orientation: "v", x: 0.02, xanchor: "left", y: 0.98, yanchor: "top" },
      topright: { orientation: "v", x: 0.98, xanchor: "right", y: 0.98, yanchor: "top" },
      bottomleft: { orientation: "v", x: 0.02, xanchor: "left", y: 0.02, yanchor: "bottom" },
      bottomright: { orientation: "v", x: 0.98, xanchor: "right", y: 0.02, yanchor: "bottom" },
    };
    if (INSIDE[legendPlace]) {
      delete layoutEdits["legend.x"];
      delete layoutEdits["legend.y"];
      result.legend = Object.assign({}, result.legend, INSIDE[legendPlace]);
    }
    if (legendPlace === "right" || legendPlace === "bottom") {
      delete layoutEdits["legend.x"];
      delete layoutEdits["legend.y"];
      result.legend = Object.assign(
        {},
        result.legend,
        legendPlace === "right"
          ? { orientation: "v", x: 1.02, xanchor: "left", y: 1, yanchor: "top" }
          : { orientation: "h", x: 0.5, xanchor: "center", y: -0.18, yanchor: "top" },
      );
    }
    SPCLook.apply(
      result,
      mapped,
      Object.fromEntries(
        Object.entries(layoutEdits)
          .filter(([key]) => key.startsWith(LOOK))
          .map(([key, value]) => [key.slice(1), value]),
      ),
    );
    if (byId("edLabels").checked) {
      mapped = mapped.map(withValueLabels);
    }
    if (flag) {
      result.annotations = [
        ...(result.annotations || []),
        {
          xref: "paper",
          yref: "paper",
          x: 0,
          y: 0,
          xanchor: "left",
          yanchor: "bottom",
          showarrow: false,
          font: {
            size: 11,
            color: "#666666",
          },
          text: "Smoothed by interpolation · Mặt làm mịn bằng nội suy",
        },
      ];
    }
    seriesIndexes = mapped;
    (function (mapped) {
      const edSeriesElement = byId("edSeries");
      const edSeriesValue = edSeriesElement.value;
      edSeriesElement.replaceChildren(
        ...mapped
          .slice(0, 40)
          .map(
            (item, index) =>
              new Option(
                `${index + 1}. ${String(item.name || item.type || "scatter").replace(/<[^>]*>/g, "")}`,
                String(index),
              ),
          ),
      );
      edSeriesElement.append(new Option("*", ALL));
      if (edSeriesValue && (edSeriesValue === ALL || Number(edSeriesValue) < mapped.length)) {
        edSeriesElement.value = edSeriesValue;
      }
    })(mapped);
    byId("editor").hidden = false;
    const plotGlPixelRatio = Math.min(4, Math.max(3, (window.devicePixelRatio || 1) * 2));
    if (window.SPCView && result.scene) {
      result.scene = Object.assign({}, result.scene, {
        dragmode: window.SPCView === "pan" ? "pan" : "turntable",
      });
    } else if (!result.scene) {
      /* dragging does nothing until a tool is chosen: no zoom by mistake */
      result.dragmode = window.SPCView || false;
    }
    const result2 = Object.assign({}, value2, {
      displayModeBar: false,
      showTips: false,
      plotGlPixelRatio,
      edits: {
        titleText: true,
        axisTitleText: true,
        legendText: true,
        legendPosition: true,
        annotationTail: true,
        annotationPosition: true,
        colorbarTitleText: true,
      },
    });
    /* Plotly.react and resize drop a range with one open end: draw anew, then fix the end Plotly found */
    const openAxes = Object.keys(result).filter(
      (key) =>
        /^[xy]axis\d*$/.test(key) && Array.isArray(result[key].range) && result[key].range.includes(null),
    );
    const plotlyReactResult = openAxes.length
      ? window.Plotly.newPlot(value, mapped, result, result2).then((drawn) =>
          window.Plotly.relayout(
            drawn,
            Object.fromEntries(openAxes.map((key) => [key + ".range", drawn._fullLayout[key].range.slice()])),
          ),
        )
      : plotlyReact(value, mapped, result, result2);
    const element = typeof value == "string" ? byId(value) : value;
    if (element.on) {
      element.removeListener("plotly_relayout", rememberLayoutEdits);
      element.removeListener("plotly_restyle", rememberTraceNames);
      element.on("plotly_relayout", rememberLayoutEdits);
      element.on("plotly_restyle", rememberTraceNames);
    }
    return plotlyReactResult.then((drawn) => {
      announce();
      return drawn;
    });
  };
  const redraw = () => window.SPCApp.draw();
  const editSeries = (index, value) => {
    const number = byId("edSeries").value;
    if (number === ALL) {
      setAll(index, value);
      redraw();
    } else if (seriesIndexes[number]) {
      (seriesEdits[number] = seriesEdits[number] || {})[index] = value;
      redraw();
    }
  };
  byId("edColor").oninput = () => editSeries("color", byId("edColor").value);
  byId("edWidth").onchange = () =>
    editSeries("width", Math.min(12, Math.max(0.2, Number(byId("edWidth").value) || 1.3)));
  byId("edDash").onchange = () => editSeries("dash", byId("edDash").value);
  byId("edSymbol").onchange = () => editSeries("symbol", byId("edSymbol").value);
  byId("edSize").onchange = () =>
    editSeries("size", Math.min(60, Math.max(0, Number(byId("edSize").value) || 0)));
  byId("edName").onchange = () => editSeries("name", byId("edName").value);
  byId("edMode").onchange = () => editSeries("mode", byId("edMode").value);
  byId("edShape").onchange = () => editSeries("shape", byId("edShape").value);
  byId("edFill").oninput = () => editSeries("fill", byId("edFill").value);
  byId("edEdge").oninput = () => editSeries("edge", byId("edEdge").value);
  const numberOrNone = (id, low, high) => {
    const typed = byId(id).value.trim().replace(",", ".");
    return typed === "" || !Number.isFinite(Number(typed))
      ? undefined
      : Math.min(high, Math.max(low, Number(typed)));
  };
  byId("edEdgeWidth").onchange = () => editSeries("edgeWidth", numberOrNone("edEdgeWidth", 0, 8));
  byId("edOpacity").onchange = () => editSeries("opacity", numberOrNone("edOpacity", 5, 100));
  const SERIES_INPUTS = {
    edMode: "mode",
    edShape: "shape",
    edEdgeWidth: "edgeWidth",
    edOpacity: "opacity",
    edWidth: "width",
    edDash: "dash",
    edSymbol: "symbol",
    edSize: "size",
    edName: "name",
  };
  function showSeries() {
    const edits = seriesEdits[byId("edSeries").value] || {};
    for (const [id, key] of Object.entries(SERIES_INPUTS)) {
      byId(id).value = edits[key] ?? "";
    }
    for (const [id, key] of Object.entries({ edColor: "color", edFill: "fill", edEdge: "edge" })) {
      if (edits[key]) {
        byId(id).value = edits[key];
      }
    }
  }
  byId("edSeries").onchange = showSeries;
  /* a moved note is remembered by its place in the list: forget the places when a note goes */
  const countNotes = () =>
    byId("annot")
      .value.split("\n")
      .filter((row) => row.trim()).length;
  let noteCount = 0;
  byId("annot").addEventListener("input", () => {
    const count = countNotes();
    if (count < noteCount) {
      window.SPCEditor.forgetNotes();
    }
    noteCount = count;
  });
  window.SPCEditor = {
    get: (index, key) => (seriesEdits[index] || {})[key],
    set: (index, key, value) => {
      byId("edSeries").value = String(index);
      const edits = (seriesEdits[index] = seriesEdits[index] || {});
      if (index === ALL) {
        setAll(key, value);
      } else {
        edits[key] = value;
      }
      if (key === "hidden" && !!value === (startVisible[index] === "legendonly")) {
        delete edits.hidden;
      }
      showSeries();
      redraw();
    },
    anyHidden: () =>
      Object.values(seriesEdits).some((item) => item.hidden) ||
      Object.keys(layoutEdits).some((key) => key.startsWith(HIDE) || key.endsWith("].visible")),
    showAll: () => {
      Object.values(seriesEdits).forEach((item) => delete item.hidden);
      Object.keys(layoutEdits)
        .filter((key) => key.startsWith(HIDE) || key.endsWith("].visible"))
        .forEach((key) => delete layoutEdits[key]);
      redraw();
    },
    isHidden,
    hide: (name, value) => {
      if (value) {
        layoutEdits[HIDE + name] = true;
      } else {
        delete layoutEdits[HIDE + name];
      }
      redraw();
    },
    hideLabel: (index) => {
      layoutEdits[`annotations[${index}].visible`] = false;
      redraw();
    },
    look: (name) => layoutEdits[LOOK + name],
    /* for a saved style: the look of the parts, without what belongs to one chart */
    looks: () =>
      Object.fromEntries(
        Object.entries(layoutEdits).filter(([key]) => key.startsWith(LOOK) && !/\.(step|digits)$/.test(key)),
      ),
    setLooks: (looks) => {
      for (const [key, value] of Object.entries(looks)) {
        if (key.startsWith(LOOK)) {
          layoutEdits[key] = value;
        }
      }
    },
    setLook: (name, value) => {
      if (value === undefined || value === "") {
        delete layoutEdits[LOOK + name];
      } else {
        layoutEdits[LOOK + name] = value;
      }
      redraw();
    },
    sourceTitle: () => sourceTitle,
    reset: () => byId("edReset").click(),
    clear: clearEdits,
    /* without empty entries, so that going back to automatic equals never having changed it */
    state: () => {
      const series = {};
      for (const [index, edits] of Object.entries(seriesEdits)) {
        const filled = Object.entries(edits).filter(([, value]) => value !== undefined && value !== "");
        if (filled.length) {
          series[index] = Object.fromEntries(filled.sort());
        }
      }
      return { series, layout: Object.fromEntries(Object.entries(layoutEdits).sort()) };
    },
    load: (state) => {
      seriesEdits = structuredClone(state.series);
      layoutEdits = structuredClone(state.layout);
      showSeries();
    },
    forgetNotes: () => {
      for (const key of Object.keys(layoutEdits)) {
        if (key.startsWith("annotations[")) {
          delete layoutEdits[key];
        }
      }
    },
  };
  for (const [id, name] of Object.entries({ title: "title", xLabel: "x", yLabel: "y" })) {
    byId(id).addEventListener("input", () => delete layoutEdits[HIDE + name], true);
  }
  for (const item of ["edFont", "edGrid", "edLegend", "edLabels", "edSmooth"]) {
    byId(item).onchange = redraw;
  }
  function clearEdits() {
    resetEdits();
    for (const item of [
      "edWidth",
      "edSize",
      "edName",
      "edFont",
      "edGrid",
      "edLegend",
      "edDash",
      "edSymbol",
      "edMode",
      "edShape",
      "edEdgeWidth",
      "edOpacity",
    ]) {
      byId(item).value = "";
    }
    byId("edSmooth").checked = false;
    byId("edLabels").checked = false;
  }
  byId("edReset").onclick = () => {
    clearEdits();
    redraw();
  };
})();
