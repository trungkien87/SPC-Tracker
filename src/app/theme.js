/* Chart colours and default Plotly layout. */
(function () {
  "use strict";

  const linecolor = "#1C1C1C";
  const gridcolor = "#E6E6E6";
  const colorway = ["#2F6CB6", "#129ECB", "#464B7E", "#AC6D9A", "#54954F", "#12687A", "#A0745C"];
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
  ].map((e, i) => [i / 8, e]);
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
      size: 11,
    },
    title: {
      font: {
        size: 12,
      },
    },
  };
  const o = (e) => ({
    eye: {
      x: e * 1.6,
      y: e * -1.6,
      z: e * 0.92,
    },
    center: {
      x: 0,
      y: 0,
      z: -0.2,
    },
  });
  const camera = o(1);
  const c = {
    layout: {
      font: {
        family: "Arial, Helvetica, sans-serif",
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
            size: 11,
          },
        },
      },
    },
  };
  function l(e) {
    const i = Array.isArray(e[0]) ? e[0] : e;
    const t = [...new Set(i)].filter(Number.isFinite).sort((e, i) => e - i);
    if (t.length < 2) {
      return null;
    }
    const s = t[t.length - 1] - t[0];
    const r = Math.max(1, Math.ceil((t.length - 1) / 30));
    const size = (s / (t.length - 1)) * r;
    if (size > 0) {
      return {
        show: true,
        start: t[0],
        end: t[t.length - 1],
        size,
        color: "#1C1C1C",
        width: 1,
        highlight: false,
      };
    } else {
      return null;
    }
  }
  function d(e) {
    if (e.meta === "sheet") {
      return e;
    }
    const i = Object.assign({}, e);
    const r = e.type || "scatter";
    if (r === "scatter" || r === "scatterpolar") {
      if (e.line) {
        i.line = Object.assign({}, e.line, {
          width: Math.min(e.line.width === undefined ? 1.3 : e.line.width, 4),
        });
      } else {
        i.line = {
          width: 1.3,
        };
      }
      const t = Object.assign({}, e.marker);
      if (!Array.isArray(t.size) && (t.size === undefined || t.size <= 9) && t.size !== 0) {
        t.size = 6;
      }
      if (e.mode === "markers" && !t.symbol && !Array.isArray(t.size) && t.opacity === undefined) {
        t.size = 7;
        t.opacity = 0.75;
      }
      i.marker = t;
    } else if (r === "bar" || r === "histogram" || r === "barpolar") {
      const t = Object.assign({}, e.marker);
      t.line = {
        color: "#1C1C1C",
        width: 0.8,
      };
      i.marker = t;
    } else if (r === "pie") {
      i.marker = Object.assign(
        {
          colors: colorway,
          line: {
            color: "#1C1C1C",
            width: 0.8,
          },
        },
        e.marker,
      );
    } else if (r === "surface" && Array.isArray(e.x) && Array.isArray(e.y)) {
      const t = l(e.x);
      const r = Array.isArray(e.y[0]) ? l(e.y.map((e) => e[0])) : l(e.y);
      if (t && r && !e.hidesurface) {
        i.contours = Object.assign(
          {
            x: t,
            y: r,
          },
          e.contours,
        );
      }
      if (!e.colorscale || e.colorscale === "Viridis") {
        i.colorscale = sequential;
      }
      i.lighting = Object.assign(
        {
          ambient: 0.85,
          diffuse: 0.4,
          specular: 0.05,
        },
        e.lighting,
      );
    }
    return i;
  }
  const u = window.Plotly.react.bind(window.Plotly);
  window.Plotly.react = (e, i, t, s) => {
    const r = typeof e == "string" ? document.getElementById(e) : e;
    const n = r && r.clientWidth > 0 && r.clientWidth < 520;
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
    const y = n && {
      layout: Object.assign({}, c.layout, {
        scene: {
          xaxis: zaxis,
          yaxis: zaxis,
          zaxis,
          camera: o(1.35),
          aspectmode: "cube",
        },
      }),
    };
    const g = Object.assign({}, t, {
      template: y || c,
    });
    if (
      i.some((e) =>
        ["surface", "scatter3d", "mesh3d", "cone", "streamtube", "isosurface", "volume"].includes(e.type),
      )
    ) {
      g.margin = Object.assign({}, g.margin, {
        l: 10,
        r: 10,
        b: 10,
        t: 45,
      });
    }
    return u(e, i.map(d), g, s);
  };
})();
