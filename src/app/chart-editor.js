/* Edits made on the chart: title, axis names, legend, colours. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const plotlyReact = window.Plotly.react.bind(window.Plotly);
  let seriesEdits = {};
  let layoutEdits = {};
  let seriesIndexes = [];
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
          .trim();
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
  }
  const labelText = (value) => (typeof value === "number" ? String(Number(value.toPrecision(5))) : "");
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
    mapped = mapped.map((item, index) =>
      seriesEdits[index]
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
            if (seriesEdit.hidden) {
              result.visible = "legendonly";
            }
            if (seriesEdit.size !== undefined) {
              result.marker = Object.assign({}, result.marker, {
                size: seriesEdit.size,
              });
            }
            return result;
          })(item, seriesEdits[index])
        : item,
    );
    const result = Object.assign({}, amount);
    for (const [key, entry] of Object.entries(layoutEdits)) {
      setPath(result, key, entry);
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
      if (edSeriesValue && Number(edSeriesValue) < mapped.length) {
        edSeriesElement.value = edSeriesValue;
      }
    })(mapped);
    byId("editor").hidden = false;
    const plotGlPixelRatio = Math.min(4, Math.max(3, (window.devicePixelRatio || 1) * 2));
    if (window.SPCView && result.scene) {
      result.scene = Object.assign({}, result.scene, {
        dragmode: window.SPCView === "pan" ? "pan" : "turntable",
      });
    } else if (window.SPCView) {
      result.dragmode = window.SPCView;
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
    const number = Number(byId("edSeries").value);
    if (seriesIndexes[number]) {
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
  const SERIES_INPUTS = {
    edWidth: "width",
    edDash: "dash",
    edSymbol: "symbol",
    edSize: "size",
    edName: "name",
  };
  function showSeries() {
    const edits = seriesEdits[Number(byId("edSeries").value)] || {};
    for (const [id, key] of Object.entries(SERIES_INPUTS)) {
      byId(id).value = edits[key] ?? "";
    }
    if (edits.color) {
      byId("edColor").value = edits.color;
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
      (seriesEdits[index] = seriesEdits[index] || {})[key] = value;
      showSeries();
      redraw();
    },
    anyHidden: () => Object.values(seriesEdits).some((item) => item.hidden),
    showAll: () => {
      Object.values(seriesEdits).forEach((item) => delete item.hidden);
      redraw();
    },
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
