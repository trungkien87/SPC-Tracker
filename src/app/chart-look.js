/* How the parts of a chart look. Every option is a property that Plotly draws itself; nothing here touches a result.
   A note or a reference line carries its own look at the end of its text: "8; 54; New roll {size=14 bold}". */
(function () {
  "use strict";

  const SANS = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const FAMILIES = {
    sans: SANS,
    serif: '"Times New Roman", Times, serif',
    mono: 'Consolas, "Courier New", monospace',
  };
  const FONTS = [
    ["sans", "Segoe UI", "Segoe UI"],
    ["serif", "Times New Roman", "Times New Roman"],
    ["mono", "Consolas", "Consolas"],
  ];
  const DASHES = [
    ["solid", "———", "———"],
    ["dash", "– – –", "– – –"],
    ["dot", "· · · ·", "· · · ·"],
    ["dashdot", "– · –", "– · –"],
    ["longdash", "—— ——", "—— ——"],
  ];
  /* seven colours of the chart, then the strong ones used for marks */
  const SWATCHES = [
    ...["#2f6cb6", "#ac6d9a", "#12687a", "#a0745c", "#129ecb", "#464b7e", "#54954f"],
    ...["#c62828", "#e07b00", "#1c1c1c", "#666666", "#ffffff"],
  ];
  const PALETTES = {
    standard: ["#2F6CB6", "#AC6D9A", "#12687A", "#A0745C", "#129ECB", "#464B7E", "#54954F"],
    /* Okabe and Ito: told apart with every common kind of colour blindness */
    safe: ["#0072B2", "#E69F00", "#009E73", "#D55E00", "#56B4E9", "#CC79A7", "#000000"],
    grey: ["#1C1C1C", "#6B6B6B", "#9A9A9A", "#444444", "#838383", "#B3B3B3", "#2E2E2E"],
  };

  /* ---- the look written behind a text */
  const WORD =
    "(?:bold|italic|underline|noarrow|(?:size|width)=\\d+(?:\\.\\d+)?|(?:color|fill|border)=#[0-9a-f]{6}|font=(?:sans|serif|mono)|dash=(?:solid|dash|dot|dashdot|longdash))";
  const STYLE = new RegExp(`\\s*\\{(${WORD}(?: +${WORD})*)\\}\\s*$`, "i");
  function readStyle(source) {
    const match = STYLE.exec(source);
    const style = {};
    if (match) {
      for (const word of match[1].toLowerCase().split(/ +/)) {
        const [key, value] = word.split("=");
        style[key] = value === undefined ? true : /^(size|width)$/.test(key) ? Number(value) : value;
      }
    }
    return { text: match ? source.slice(0, match.index) : source, style };
  }
  function writeStyle(text, style) {
    const list = Object.entries(style)
      .filter(([, value]) => value !== undefined && value !== "" && value !== false)
      .map(([key, value]) => (value === true ? key : `${key}=${value}`));
    return text + (list.length ? ` {${list.join(" ")}}` : "");
  }
  const between = (value, low, high) => Math.min(high, Math.max(low, value));
  const without = (object) => Object.fromEntries(Object.entries(object).filter(([, value]) => value != null));
  const fontOf = (style) =>
    without({
      size: style.size ? between(style.size, 6, 72) : null,
      color: style.color,
      family: FAMILIES[style.font],
      weight: style.bold ? "bold" : null,
      style: style.italic ? "italic" : null,
      lineposition: style.underline ? "under" : null,
    });
  const noteLook = (style) =>
    without({
      font: Object.keys(fontOf(style)).length ? fontOf(style) : null,
      bgcolor: style.fill,
      bordercolor: style.border,
      borderwidth: style.border ? 1 : null,
      borderpad: style.border || style.fill ? 4 : null,
      arrowcolor: style.color,
      arrowwidth: style.width ? between(style.width, 0.5, 8) : null,
      ...(style.noarrow ? { showarrow: false } : {}),
    });
  const lineLook = (style) =>
    without({
      color: style.color,
      width: style.width ? between(style.width, 0.5, 12) : null,
      dash: style.dash,
    });

  /* ---- options of the Format tab: [key, kind, Vietnamese, English, settings] in groups */
  const number = (key, vietnamese, english, min, max, more) => ({
    key,
    kind: "number",
    label: [vietnamese, english],
    min,
    max,
    ...more,
  });
  const color = (key, vietnamese, english) => ({ key, kind: "color", label: [vietnamese, english] });
  const choice = (key, vietnamese, english, options) => ({
    key,
    kind: "select",
    label: [vietnamese, english],
    options,
  });
  const ON_OFF = [
    ["on", "Có", "Yes"],
    ["off", "Không", "No"],
  ];
  const TYPEFACE = [
    ["regular", "Thường", "Regular"],
    ["bold", "Đậm", "Bold"],
    ["italic", "Nghiêng", "Italic"],
    ["both", "Đậm nghiêng", "Bold italic"],
  ];
  const textFields = (prefix, vietnamese, english) => ({
    title: [vietnamese, english],
    fields: [
      number(prefix + "Size", "Cỡ chữ", "Font size", 6, 72),
      color(prefix + "Color", "Màu chữ", "Text colour"),
      choice(prefix + "Face", "Kiểu chữ", "Font style", TYPEFACE),
      choice(prefix + "Font", "Phông chữ", "Font", FONTS),
    ],
  });
  const lineFields = (vietnamese, english) => ({
    title: [vietnamese, english],
    fields: [
      color("color", "Màu", "Colour"),
      number("width", "Độ dày (px)", "Width (px)", 0.5, 12),
      choice("dash", "Kiểu đường", "Line style", DASHES),
    ],
  });
  const axisGroups = [
    textFields("name", "Tên trục", "Axis name"),
    {
      title: ["Số trên trục", "Numbers on the axis"],
      fields: [
        number("step", "Bước chia", "Step", 0, Infinity, { linear: true }),
        number("digits", "Số lẻ", "Decimals", 0, 8, { linear: true }),
        number("tickSize", "Cỡ chữ", "Font size", 6, 72),
        color("tickColor", "Màu chữ", "Text colour"),
        number("angle", "Góc xoay (°)", "Angle (°)", -90, 90),
      ],
    },
    {
      title: ["Đường trục và lưới", "Axis line and grid"],
      fields: [
        color("lineColor", "Màu trục", "Axis colour"),
        number("lineWidth", "Nét trục (px)", "Axis (px)", 0, 8),
        color("gridColor", "Màu lưới", "Grid colour"),
        number("gridWidth", "Nét lưới (px)", "Grid (px)", 0.5, 6),
        choice("grid", "Lưới", "Grid", ON_OFF),
      ],
    },
  ];
  const GROUPS = {
    chart: [
      {
        title: ["Chữ và nền", "Text and background"],
        fields: [
          choice("font", "Phông chữ", "Font", FONTS),
          color("textColor", "Màu chữ", "Text colour"),
          color("plotFill", "Nền vùng vẽ", "Plot fill"),
          color("paperFill", "Nền ngoài", "Outer fill"),
          choice("palette", "Bảng màu chuỗi", "Series colours", [
            ["standard", "Mặc định", "Standard"],
            ["safe", "Dễ phân biệt", "Colour-blind safe"],
            ["grey", "Thang xám", "Greys"],
          ]),
        ],
      },
    ],
    title: [
      textFields("text", "Chữ", "Text"),
      {
        fields: [
          choice("align", "Căn", "Alignment", [
            ["left", "Trái", "Left"],
            ["center", "Giữa", "Centre"],
            ["right", "Phải", "Right"],
          ]),
        ],
      },
    ],
    x: axisGroups,
    y: axisGroups,
    legend: [
      {
        title: ["Chữ và khung", "Text and frame"],
        fields: [
          number("size", "Cỡ chữ", "Font size", 6, 72),
          color("color", "Màu chữ", "Text colour"),
          color("fill", "Màu nền", "Background"),
          color("border", "Màu viền", "Border colour"),
        ],
      },
    ],
    limits: [lineFields("Đường giới hạn", "Limit lines")],
    center: [lineFields("Đường tâm", "Centre line")],
  };

  /* ---- writing the options into the figure */
  const isAcross = (shape) =>
    shape.type === "line" &&
    shape.name !== "spc-line" &&
    ((shape.xref === "paper" && shape.y0 === shape.y1) || (shape.yref === "paper" && shape.x0 === shape.x1));
  const isDashed = (shape) => !!shape.line && !!shape.line.dash && shape.line.dash !== "solid";
  const kindOfLine = (shape) => (isAcross(shape) ? (isDashed(shape) ? "limits" : "center") : null);
  const fontFrom = (get, prefix) => {
    const face = get(prefix + "Face");
    return without({
      size: get(prefix + "Size"),
      color: get(prefix + "Color"),
      family: FAMILIES[get(prefix + "Font")],
      weight: face && (/^(bold|both)$/.test(face) ? "bold" : "normal"),
      style: face && (/^(italic|both)$/.test(face) ? "italic" : "normal"),
    });
  };
  const titleWith = (title, font) => {
    const base = typeof title === "string" ? { text: title } : title || {};
    return { ...base, font: { ...base.font, ...font } };
  };
  function styleAxis(axis, get, isMain) {
    const nameFont = fontFrom(get, "name");
    const tickFont = without({ size: get("tickSize"), color: get("tickColor") });
    const grid = get("grid");
    const result = {
      ...axis,
      ...without({
        tickangle: get("angle"),
        linecolor: get("lineColor"),
        tickcolor: get("lineColor"),
        linewidth: get("lineWidth"),
        gridcolor: get("gridColor"),
        gridwidth: get("gridWidth"),
        showgrid: grid && grid === "on",
      }),
    };
    if (Object.keys(nameFont).length) {
      result.title = titleWith(axis.title, nameFont);
    }
    if (Object.keys(tickFont).length) {
      result.tickfont = { ...axis.tickfont, ...tickFont };
    }
    /* a step or decimals belong to the numbers of one axis, not to the panels below it */
    if (isMain && !/^(log|category|date|multicategory)$/.test(axis.type || "") && !axis.ticktext) {
      if (get("step") > 0) {
        result.dtick = get("step");
        result.tickmode = "linear";
      }
      if (get("digits") !== undefined) {
        result.tickformat = `.${get("digits")}f`;
      }
    }
    return result;
  }
  /* a step far too small for its axis would draw thousands of lines and stop the browser */
  function safeStep(axis, step, values) {
    const range = Array.isArray(axis.range) && axis.range.every(Number.isFinite) ? axis.range : values;
    const span = range.length ? Math.abs(range[1] - range[0]) : 0;
    return !(span / step > 200);
  }
  function extent(traces, letter) {
    let [low, high] = [Infinity, -Infinity];
    for (const trace of traces) {
      if ((trace[letter + "axis"] || letter) !== letter || !Array.isArray(trace[letter])) {
        continue;
      }
      for (const value of trace[letter]) {
        if (typeof value === "number" && Number.isFinite(value)) {
          low = Math.min(low, value);
          high = Math.max(high, value);
        }
      }
    }
    return low < high ? [low, high] : [];
  }
  function apply(layout, traces, looks) {
    const partGetter = (part) => (key) => looks[`${part}.${key}`];
    const has = (part) => Object.keys(looks).some((key) => key.startsWith(part + "."));
    if (has("chart")) {
      const get = partGetter("chart");
      layout.font = {
        ...layout.font,
        ...without({ family: FAMILIES[get("font")], color: get("textColor") }),
      };
      Object.assign(layout, without({ plot_bgcolor: get("plotFill"), paper_bgcolor: get("paperFill") }));
    }
    if (has("title") && layout.title) {
      const get = partGetter("title");
      layout.title = titleWith(layout.title, fontFrom(get, "text"));
      const place = { left: 0, center: 0.5, right: 1 }[get("align")];
      if (place !== undefined) {
        Object.assign(layout.title, { x: place, xref: "paper", xanchor: get("align") });
      }
    }
    for (const letter of ["x", "y"]) {
      if (!has(letter)) {
        continue;
      }
      const get = partGetter(letter);
      const getSafe = (axis) => (key) =>
        key === "step" && get("step") > 0 && !safeStep(axis, get("step"), extent(traces, letter))
          ? undefined
          : get(key);
      if (layout.scene) {
        const axis = (layout.scene[letter + "axis"] = { ...layout.scene[letter + "axis"] });
        layout.scene[letter + "axis"] = styleAxis(axis, getSafe(axis), true);
        continue;
      }
      const names = new Set([
        letter + "axis",
        ...Object.keys(layout).filter((key) => new RegExp(`^${letter}axis\\d*$`).test(key)),
      ]);
      for (const name of names) {
        const axis = layout[name] || {};
        layout[name] = styleAxis(axis, getSafe(axis), name === letter + "axis");
      }
    }
    if (has("legend")) {
      const get = partGetter("legend");
      layout.legend = {
        ...layout.legend,
        font: {
          ...(layout.legend || {}).font,
          ...without({ size: get("size"), color: get("color") }),
        },
        ...without({
          bgcolor: get("fill"),
          bordercolor: get("border"),
          borderwidth: get("border") ? 1 : null,
        }),
      };
    }
    if (has("limits") || has("center")) {
      layout.shapes = (layout.shapes || []).map((shape) => {
        const kind = kindOfLine(shape);
        if (!kind || !has(kind)) {
          return shape;
        }
        const get = partGetter(kind);
        return {
          ...shape,
          line: {
            ...shape.line,
            ...without({ color: get("color"), width: get("width"), dash: get("dash") }),
          },
        };
      });
    }
  }
  /* another set of colours for the series; a colour that marks points out of the limits stays */
  function applyPalette(traces, name) {
    const colors = PALETTES[name];
    if (!colors) {
      return traces;
    }
    const known = PALETTES.standard.map((item) => item.toLowerCase());
    let next = 0;
    const taken = new Map();
    const swap = (value) => {
      const key = String(value).toLowerCase();
      if (!known.includes(key)) {
        return value;
      }
      if (!taken.has(key)) {
        taken.set(key, colors[next++ % colors.length]);
      }
      return taken.get(key);
    };
    return traces.map((trace) => {
      const result = { ...trace };
      const isPlain = !(trace.line || {}).color && !(trace.marker || {}).color && !trace.fillcolor;
      if (isPlain && /^(scatter|bar|histogram|box|violin)$/.test(trace.type || "scatter")) {
        result.marker = { ...trace.marker, color: colors[next++ % colors.length] };
        if (!/^(bar|histogram)$/.test(trace.type || "scatter")) {
          result.line = { ...trace.line, color: result.marker.color };
        }
        return result;
      }
      if (trace.line && trace.line.color) {
        result.line = { ...trace.line, color: swap(trace.line.color) };
      }
      if (trace.marker && trace.marker.color) {
        const value = trace.marker.color;
        result.marker = {
          ...trace.marker,
          color: Array.isArray(value)
            ? value.map((item) => (typeof item === "string" ? swap(item) : item))
            : swap(value),
        };
      }
      return result;
    });
  }
  /* options of a series beyond its colour, line and symbol */
  function styleSeries(trace, edits) {
    const type = trace.type || "scatter";
    const isLine = /^scatter(3d|gl)?$/.test(type);
    if (edits.mode && isLine && !/text/.test(trace.mode || "")) {
      trace.mode = edits.mode;
    }
    if (edits.shape && type === "scatter") {
      trace.line = { ...trace.line, shape: edits.shape };
    }
    if (edits.opacity !== undefined && edits.opacity !== "") {
      trace.opacity = between(edits.opacity, 5, 100) / 100;
    }
    if (edits.fill && !/^(surface|mesh3d|heatmap|contour)$/.test(type)) {
      const value = (trace.marker || {}).color;
      if (/^(box|violin)$/.test(type)) {
        trace.fillcolor = edits.fill;
      } else {
        /* points marked red or hollow keep their colour: only the usual colour changes */
        const count = (item) => value.filter((other) => other === item).length;
        const first = Array.isArray(value)
          ? [...new Set(value.filter((item) => typeof item === "string"))].sort(
              (one, two) => count(two) - count(one),
            )[0]
          : null;
        trace.marker = {
          ...trace.marker,
          color: first ? value.map((item) => (item === first ? edits.fill : item)) : edits.fill,
        };
      }
    }
    if (edits.edge || edits.edgeWidth !== undefined) {
      const line = without({ color: edits.edge, width: edits.edgeWidth ?? (edits.edge ? 1 : null) });
      if (/^(box|violin)$/.test(type)) {
        trace.line = { ...trace.line, ...line };
      } else if (trace.marker || /markers/.test(trace.mode || "") || /^(bar|histogram)$/.test(type)) {
        trace.marker = { ...trace.marker, line: { ...(trace.marker || {}).line, ...line } };
      }
    }
    return trace;
  }
  window.SPCLook = {
    FONTS,
    DASHES,
    SWATCHES,
    FAMILIES,
    GROUPS,
    readStyle,
    writeStyle,
    noteLook,
    lineLook,
    kindOfLine,
    apply,
    applyPalette,
    styleSeries,
  };
})();
