/* Chart colours and default Plotly layout. */
(function () {
  "use strict";

  const linecolor = "#1C1C1C";
  const gridcolor = "#E6E6E6";
  const colorway = ["#2F6CB6", "#AC6D9A", "#12687A", "#A0745C", "#129ECB", "#464B7E", "#54954F"];
  const sequential = [
    "#E6F5FF",
    "#C2E6FF",
    "#8CCBFF",
    "#5CB0FF",
    "#2789F2",
    "#0067E6",
    "#0050BF",
    "#003B99",
    "#002873",
  ].map((item, index) => [index / 8, item]);
  window.HEATSCALE = sequential;
  const xaxis = {
    showline: true,
    mirror: true,
    linecolor,
    linewidth: 1,
    ticks: "outside",
    ticklen: 5,
    tickcolor: linecolor,
    gridcolor,
    gridwidth: 1,
    zeroline: false,
    automargin: true,
  };
  const yaxis = {
    showline: true,
    linecolor,
    linewidth: 2,
    ticks: "outside",
    tickcolor: linecolor,
    gridcolor: "#cfcfcf",
    zeroline: false,
    showbackground: false,
    tickfont: {
      size: 12,
    },
    title: {
      font: {
        size: 12,
      },
    },
  };
  const cameraAt = (distance) => ({
    eye: {
      x: distance * 1.6,
      y: distance * -1.6,
      z: distance * 0.92,
    },
    center: {
      x: 0,
      y: 0,
      z: -0.2,
    },
  });
  const camera = cameraAt(1);
  const CHART_THEME = {
    layout: {
      font: {
        get family() {
          return window.SPCLanguage.sans();
        },
        size: 13,
        color: linecolor,
      },
      title: {
        font: {
          size: 15,
        },
      },
      colorway,
      colorscale: {
        sequential,
        sequentialminus: sequential,
        diverging: sequential,
      },
      xaxis,
      yaxis: xaxis,
      scene: {
        xaxis: yaxis,
        yaxis,
        zaxis: yaxis,
        camera,
        aspectmode: "cube",
      },
      polar: {
        angularaxis: {
          linecolor,
          gridcolor,
          ticks: "outside",
        },
        radialaxis: {
          linecolor,
          gridcolor,
          angle: 80,
          tickangle: 80,
          nticks: 5,
          tickfont: {
            size: 12,
          },
        },
      },
    },
  };
  function contourSettings(values) {
    const firstValue = Array.isArray(values[0]) ? values[0] : values;
    const sortedItems = [...new Set(firstValue)]
      .filter(Number.isFinite)
      .sort((first, second) => first - second);
    if (sortedItems.length < 2) {
      return null;
    }
    const difference = sortedItems[sortedItems.length - 1] - sortedItems[0];
    const maximum = Math.max(1, Math.ceil((sortedItems.length - 1) / 30));
    const size = (difference / (sortedItems.length - 1)) * maximum;
    if (size > 0) {
      return {
        show: true,
        start: sortedItems[0],
        end: sortedItems[sortedItems.length - 1],
        size,
        color: "#1C1C1C",
        width: 1,
        highlight: false,
      };
    } else {
      return null;
    }
  }
  const ALARM = "#CF272D";
  /* a point out of limits is red and a larger diamond: it is also seen in black and white */
  function shapeAlarms(trace) {
    const { color, symbol, size } = trace.marker || {};
    if (!/^(scatter)?$/.test(trace.type || "") || symbol || !Array.isArray(color) || !color.includes(ALARM)) {
      return trace;
    }
    const pick = (alarm, other) => color.map((value) => (value === ALARM ? alarm : other));
    const marker = { ...trace.marker, symbol: pick("diamond", "circle") };
    if (!Array.isArray(size)) {
      marker.size = pick((size ?? 6) * 1.6, size ?? 6);
      /* plotly.js fades points of different sizes and gives them a border */
      marker.opacity ??= 1;
      marker.line ??= { width: 0 };
    }
    return { ...trace, marker };
  }
  function styleTrace(trace) {
    if (trace.meta === "sheet") {
      return trace;
    }
    const result = Object.assign({}, trace);
    const type = trace.type || "scatter";
    if (type === "table") {
      result.header = Object.assign({}, trace.header, {
        fill: { color: "#E6E6E6" },
        line: { color: "#CFCFCF" },
        font: { size: 13, color: linecolor, weight: 700 },
      });
      result.cells = Object.assign({}, trace.cells, {
        fill: { color: "#FFFFFF" },
        line: { color: "#E6E6E6" },
        font: { size: 13, color: linecolor },
        height: 26,
      });
      return result;
    }
    if (type === "scatter" || type === "scatterpolar") {
      if (trace.line) {
        result.line = Object.assign({}, trace.line, {
          width: Math.min(trace.line.width === undefined ? 1.3 : trace.line.width, 4),
        });
      } else {
        result.line = {
          width: 1.3,
        };
      }
      const result2 = Object.assign({}, trace.marker);
      if (
        !Array.isArray(result2.size) &&
        (result2.size === undefined || result2.size <= 9) &&
        result2.size !== 0
      ) {
        result2.size = 6;
      }
      if (
        trace.mode === "markers" &&
        !result2.symbol &&
        !Array.isArray(result2.size) &&
        result2.opacity === undefined
      ) {
        result2.size = 7;
        result2.opacity = 0.75;
      }
      result.marker = result2;
    } else if (type === "bar" || type === "histogram" || type === "barpolar") {
      const result2 = Object.assign({}, trace.marker);
      result2.line = {
        color: "#1C1C1C",
        width: 0.8,
      };
      result.marker = result2;
    } else if (type === "pie") {
      result.marker = Object.assign(
        {
          colors: colorway,
          line: {
            color: "#1C1C1C",
            width: 0.8,
          },
        },
        trace.marker,
      );
    } else if (/^(contour|heatmap|histogram2d|histogram2dcontour)$/.test(type) && !trace.colorscale) {
      /* lines on white need the darker part of the scale */
      result.colorscale =
        trace.contours && trace.contours.coloring === "lines"
          ? sequential.slice(2).map(([, item], index) => [index / 6, item])
          : sequential;
    } else if (type === "surface" && Array.isArray(trace.x) && Array.isArray(trace.y)) {
      const contourSettingsResult = contourSettings(trace.x);
      const contourSettingsResult2 = Array.isArray(trace.y[0])
        ? contourSettings(trace.y.map((row) => row[0]))
        : contourSettings(trace.y);
      if (contourSettingsResult && contourSettingsResult2 && !trace.hidesurface) {
        result.contours = Object.assign(
          {
            x: contourSettingsResult,
            y: contourSettingsResult2,
          },
          trace.contours,
        );
      }
      if (!trace.colorscale || trace.colorscale === "Viridis") {
        result.colorscale = sequential;
      }
      result.lighting = Object.assign(
        {
          ambient: 0.85,
          diffuse: 0.4,
          specular: 0.05,
        },
        trace.lighting,
      );
    }
    return result;
  }
  const MIN_TEXT = 12;
  const raiseText = (font) => {
    if (font && typeof font.size === "number" && font.size < MIN_TEXT) {
      font.size = MIN_TEXT;
    }
  };
  /* one reading size on every chart: text of 12 px or more, axis titles all alike. 3D scenes keep their own */
  function evenText(layout) {
    for (const [name, axis] of Object.entries(layout)) {
      if (/^[xy]axis\d*$/.test(name) && axis) {
        raiseText(axis.tickfont);
        if (axis.title && axis.title.font && layout.meta !== "report") {
          delete axis.title.font.size;
        }
      }
    }
    (layout.annotations || []).forEach((annotation) => raiseText(annotation.font));
    if (layout.legend) {
      raiseText(layout.legend.font);
    }
  }
  const plotlyReact = window.Plotly.react.bind(window.Plotly);
  window.Plotly.react = (value, values, amount, value2) => {
    const element = typeof value == "string" ? document.getElementById(value) : value;
    const condition = element && element.clientWidth > 0 && element.clientWidth < 520;
    const zaxis = Object.assign({}, yaxis, {
      nticks: 5,
      tickfont: {
        size: 9,
      },
      title: {
        font: {
          size: 9,
        },
      },
    });
    const condition2 = condition && {
      layout: Object.assign({}, CHART_THEME.layout, {
        scene: {
          xaxis: zaxis,
          yaxis: zaxis,
          zaxis,
          camera: cameraAt(1.35),
          aspectmode: "cube",
        },
      }),
    };
    const result = Object.assign({}, amount, {
      template: condition2 || CHART_THEME,
    });
    if (
      values.some((value) =>
        ["surface", "scatter3d", "mesh3d", "cone", "streamtube", "isosurface", "volume"].includes(value.type),
      )
    ) {
      result.margin = Object.assign({}, result.margin, {
        l: 10,
        r: 10,
        b: 10,
        t: 45,
      });
    }
    evenText(result);
    values.forEach((trace) => raiseText(trace.textfont));
    return plotlyReact(
      value,
      values.map((trace) => styleTrace(shapeAlarms(trace))),
      result,
      value2,
    );
  };
})();
