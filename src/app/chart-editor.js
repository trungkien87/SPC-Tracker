/* Edits made on the chart: title, axis names, legend, colours. */
(function () {
  "use strict";

  const byId = (e) => document.getElementById(e);
  const t = window.Plotly.react.bind(window.Plotly);
  let n = {};
  let o = {};
  let a = "";
  let r = [];
  function s() {
    n = {};
    o = {};
  }
  function i(e, t) {
    const n = [];
    for (let o = 0; o < e.length - 1; o++) {
      const a = e[Math.max(0, o - 1)];
      const r = e[o];
      const s = e[o + 1];
      const i = e[Math.min(e.length - 1, o + 2)];
      for (let e = 0; e < t; e++) {
        const o = e / t;
        n.push(
          (r * 2 + (s - a) * o + (a * 2 - r * 5 + s * 4 - i) * o * o + (r * 3 - a - s * 3 + i) * o * o * o) *
            0.5,
        );
      }
    }
    n.push(e[e.length - 1]);
    return n;
  }
  const l = (e, t, n) => {
    const o = t.replace(/\[(\d+)\]/g, ".$1").split(".");
    let a = e;
    for (let e = 0; e < o.length - 1; e++) {
      const t = o[e];
      const text = a[t];
      a[t] = Array.isArray(text)
        ? text.slice()
        : typeof text == "string"
          ? {
              text,
            }
          : Object.assign({}, text);
      a = a[t];
    }
    a[o[o.length - 1]] = n;
  };
  function c(e) {
    for (const [t, n] of Object.entries(e || {})) {
      if (/(^|\.)title(\.text)?$|^legend\.[xy]$|^annotations\[\d+\]\./.test(t)) {
        o[t] = n;
      }
    }
  }
  function d(e) {
    const [t, o] = e || [];
    if (t && t.name) {
      (o || []).forEach((e, o) => {
        (n[e] = n[e] || {}).name = Array.isArray(t.name) ? t.name[o] : t.name;
      });
    }
  }
  window.Plotly.react = (m, h, y, u) => {
    const g = byId("type").value;
    if (g !== a) {
      a = g;
      s();
    }
    let f = false;
    let p = h.map((t) => {
      const n = byId("edSmooth").checked
        ? (function (e) {
            const t = e.z;
            if (
              e.type !== "surface" ||
              !Array.isArray(e.x) ||
              !Array.isArray(e.y) ||
              !Array.isArray(t) ||
              !Array.isArray(t[0]) ||
              Array.isArray(e.x[0]) ||
              Array.isArray(e.y[0])
            ) {
              return null;
            }
            const n = t[0].length;
            const o = t.length;
            if (
              n < 3 ||
              o < 3 ||
              Math.max(n, o) > 60 ||
              t.some((e) => e.some((e) => !Number.isFinite(e))) ||
              e.x.some((e) => !Number.isFinite(+e)) ||
              e.y.some((e) => !Number.isFinite(+e))
            ) {
              return null;
            }
            const a = Math.max(2, Math.min(8, Math.floor(160 / Math.max(n, o))));
            const r = t.map((e) => i(e, a));
            const s = r[0].map((e, t) =>
              i(
                r.map((e) => e[t]),
                a,
              ),
            );
            const l = s[0].map((e, t) => s.map((e) => e[t]));
            const c = (e) => {
              const t = [];
              for (let n = 0; n < e.length - 1; n++) {
                for (let o = 0; o < a; o++) {
                  t.push(+e[n] + ((e[n + 1] - e[n]) * o) / a);
                }
              }
              t.push(+e[e.length - 1]);
              return t;
            };
            const d = Object.assign({}, e, {
              x: c(e.x),
              y: c(e.y),
              z: l,
            });
            delete d.surfacecolor;
            return d;
          })(t)
        : null;
      if (n) {
        f = true;
      }
      return n || t;
    });
    p = p.map((e, t) =>
      n[t]
        ? (function (e, t) {
            const n = Object.assign({}, e);
            if (t.name !== undefined) {
              n.name = t.name;
              n.showlegend = true;
            }
            if (t.color) {
              if (n.type === "surface" || n.type === "mesh3d") {
                n.colorscale = [
                  [0, t.color],
                  [1, t.color],
                ];
                n.color = t.color;
              } else {
                const e = n.line && n.line.color;
                const o = Object.assign({}, n.marker);
                if (n.line || (n.type || "scatter").startsWith("scatter")) {
                  n.line = Object.assign({}, n.line, {
                    color: t.color,
                  });
                }
                o.color = Array.isArray(o.color) ? o.color.map((n) => (n === e ? t.color : n)) : t.color;
                n.marker = o;
                n.fillcolor &&= t.color;
              }
            }
            if (t.width) {
              n.line = Object.assign({}, n.line, {
                width: t.width,
              });
            }
            if (t.dash) {
              n.line = Object.assign({}, n.line, {
                dash: t.dash,
              });
            }
            if (t.symbol) {
              n.marker = Object.assign({}, n.marker, {
                symbol: t.symbol,
              });
            }
            if (t.size !== undefined) {
              n.marker = Object.assign({}, n.marker, {
                size: t.size,
              });
            }
            return n;
          })(e, n[t])
        : e,
    );
    const b = Object.assign({}, y);
    for (const [e, t] of Object.entries(o)) {
      l(b, e, t);
    }
    const size = Number(byId("edFont").value);
    if (size >= 8 && size <= 40) {
      b.font = Object.assign({}, b.font, {
        size,
      });
    }
    const v = byId("edGrid").value;
    if (v) {
      new Set(["xaxis", "yaxis", ...Object.keys(b).filter((e) => /^[xy]axis\d*$/.test(e))]).forEach(
        (e) =>
          (b[e] = Object.assign({}, b[e], {
            showgrid: v === "on",
          })),
      );
      if (b.scene || p.some((e) => ["surface", "scatter3d", "mesh3d", "cone"].includes(e.type))) {
        b.scene = Object.assign({}, b.scene);
        ["xaxis", "yaxis", "zaxis"].forEach(
          (e) =>
            (b.scene[e] = Object.assign({}, b.scene[e], {
              showgrid: v === "on",
            })),
        );
      }
    }
    if (byId("edLegend").value) {
      b.showlegend = byId("edLegend").value === "on";
    }
    if (f) {
      b.annotations = [
        ...(b.annotations || []),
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
    r = p;
    (function (t) {
      const n = byId("edSeries");
      const o = n.value;
      n.replaceChildren(
        ...t
          .slice(0, 40)
          .map(
            (e, t) =>
              new Option(
                `${t + 1}. ${String(e.name || e.type || "scatter").replace(/<[^>]*>/g, "")}`,
                String(t),
              ),
          ),
      );
      if (o && Number(o) < t.length) {
        n.value = o;
      }
    })(p);
    byId("editor").hidden = false;
    const plotGlPixelRatio = Math.min(4, Math.max(3, (window.devicePixelRatio || 1) * 2));
    const O = Object.assign({}, u, {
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
    const j = t(m, p, b, O);
    const A = typeof m == "string" ? byId(m) : m;
    if (A.on) {
      A.removeListener("plotly_relayout", c);
      A.removeListener("plotly_restyle", d);
      A.on("plotly_relayout", c);
      A.on("plotly_restyle", d);
    }
    return j;
  };
  const m = () => window.VeNhanh.draw();
  const h = (t, o) => {
    const a = Number(byId("edSeries").value);
    if (r[a]) {
      (n[a] = n[a] || {})[t] = o;
      m();
    }
  };
  byId("edColor").oninput = () => h("color", byId("edColor").value);
  byId("edWidth").onchange = () =>
    h("width", Math.min(12, Math.max(0.2, Number(byId("edWidth").value) || 1.3)));
  byId("edDash").onchange = () => h("dash", byId("edDash").value);
  byId("edSymbol").onchange = () => h("symbol", byId("edSymbol").value);
  byId("edSize").onchange = () => h("size", Math.min(60, Math.max(0, Number(byId("edSize").value) || 0)));
  byId("edName").onchange = () => h("name", byId("edName").value);
  byId("edSeries").onchange = () => {
    byId("edName").value = "";
  };
  for (const t of ["edFont", "edGrid", "edLegend", "edSmooth"]) {
    byId(t).onchange = m;
  }
  byId("edReset").onclick = () => {
    s();
    for (const t of ["edWidth", "edSize", "edName", "edFont", "edGrid", "edLegend", "edDash", "edSymbol"]) {
      byId(t).value = "";
    }
    byId("edSmooth").checked = false;
    m();
  };
  ["paste", "file", "sheet"].forEach(
    (t) => byId(t) && byId(t).addEventListener(t === "paste" ? "input" : "change", s),
  );
  byId("sample").addEventListener("click", s);
})();
