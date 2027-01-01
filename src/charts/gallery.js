/* General 2D, polar and 3D charts. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const { col, num, sel, text, py: r } = Extra;
  const Core = window.Core;
  for (const [e, a, n] of [
    ["line", "Lines", "Đường"],
    ["scatter", "Scatter & bubble", "Phân tán & bong bóng"],
    ["data", "Data distribution", "Phân bố dữ liệu"],
    ["discrete", "Discrete data", "Dữ liệu rời rạc"],
    ["polar", "Polar", "Toạ độ cực"],
    ["contour", "Contour", "Đường mức"],
    ["vector", "Vector fields", "Trường vectơ"],
    ["surface", "Surface & mesh", "Mặt & lưới"],
    ["volume", "Volume & streams", "Khối & dòng chảy"],
    ["other", "Images & animation", "Ảnh & chuyển động"],
  ]) {
    Extra.group(e, a, n);
  }
  const l = (t, e, a) =>
    Array.from(
      {
        length: a,
      },
      (n, o) => t + ((e - t) * o) / (a - 1),
    );
  const i = ["#2F6CB6", "#129ECB", "#15803D", "#AC6D9A", "#12687A", "#8A435B", "#796640", "#545454"];
  const c = (t) => [...new Set(t)];
  const m = "fig, ax = plt.subplots(figsize=(9, 6))";
  const fig = ["fig = plt.figure(figsize=(9, 7))", 'ax = fig.add_subplot(projection="3d")'];
  const h = ["fig = plt.figure(figsize=(8, 8))", 'ax = fig.add_subplot(projection="polar")'];
  function u(t, ...e) {
    const a = e.map((e) => t.num(t.v[e]));
    const n = a[0].map((t, e) => a.every((t) => t[e] !== null));
    const o = a.map((t) => t.filter((t, e) => n[e]));
    if (o[0].length < 2) {
      t.fail("Needs at least 2 complete numeric rows.", "Cần ít nhất 2 dòng đủ số.");
    }
    const r = n.filter((t) => !t).length;
    if (r) {
      t.note(`${r} incomplete rows skipped.`, `Bỏ qua ${r} dòng thiếu số.`);
    }
    o.keep = n;
    return o;
  }
  const x = (t, ...e) => e.map((e) => t.head[t.v[e]]);
  const y = (t, e, a) => {
    if (e.length > a) {
      t.fail(`Too many points for this chart (max ${a}).`, `Quá nhiều điểm cho loại này (tối đa ${a}).`);
    }
  };
  const g = (t, e, a) => ({
    scene: {
      xaxis: {
        title: {
          text: t,
        },
      },
      yaxis: {
        title: {
          text: e,
        },
      },
      zaxis: {
        title: {
          text: a,
        },
      },
    },
  });
  const d = (e, group, n, o, r, controls, draw, i) =>
    Extra.add(
      e,
      Object.assign(
        {
          group,
          name: [n, o],
          fn: r,
          controls,
          draw,
        },
        i,
      ),
    );
  const f = (t, pick, n) =>
    col(
      t,
      t.toUpperCase() + " column",
      "Cột " + t.toUpperCase(),
      Object.assign(
        {
          pick,
        },
        n,
      ),
    );
  const $ = (t, a, n, pick, r) =>
    col(
      t,
      a,
      n,
      Object.assign(
        {
          pick,
        },
        r,
      ),
    );
  const b = [f("x", 0), f("y", 1)];
  const v = [...b, f("z", 2)];
  const w = (t, title, traces, n, o) =>
    Object.assign(
      {
        title,
        traces,
        py: n.concat(`plt.gcf().suptitle(${r(title)})`),
      },
      o,
    );
  d("stairs", "line", "Stairs", "Bậc thang", "step", b, (t) => {
    const [e, a] = u(t, "x", "y");
    const [xTitle, yTitle] = x(t, "x", "y");
    return w(
      0,
      `${yTitle} / ${xTitle}`,
      [
        {
          type: "scatter",
          mode: "lines",
          x: e,
          y: a,
          line: {
            shape: "hv",
            color: t.color,
          },
        },
      ],
      [m, `ax.step(${r(e)}, ${r(a)}, where="post")`],
      {
        xTitle,
        yTitle,
      },
    );
  });
  d(
    "area",
    "line",
    "Area (stacked)",
    "Miền (xếp chồng)",
    "area",
    [
      ...b,
      $("y2", "Second Y (optional)", "Cột Y thứ hai (tuỳ chọn)", 2, {
        optional: true,
      }),
    ],
    (t) => {
      const e = t.v.y2 >= 0 ? ["x", "y", "y2"] : ["x", "y"];
      const [a, ...n] = u(t, ...e);
      const o = x(t, ...e);
      return w(
        0,
        o.slice(1).join(" + "),
        n.map((t, e) => ({
          type: "scatter",
          mode: "lines",
          x: a,
          y: t,
          name: o[e + 1],
          stackgroup: "a",
        })),
        [m, `ax.stackplot(${r(a)}, ${n.map(r).join(", ")})`],
        {
          xTitle: o[0],
        },
      );
    },
  );
  d("plot3", "line", "3D line", "Đường 3D", "line3d", v, (t) => {
    const [e, a, n] = u(t, "x", "y", "z");
    const o = x(t, "x", "y", "z");
    return w(
      0,
      o.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "lines",
          x: e,
          y: a,
          z: n,
          line: {
            color: t.color,
            width: 4,
          },
        },
      ],
      [...fig, `ax.plot(${r(e)}, ${r(a)}, ${r(n)})`],
      {
        layout: g(...o),
      },
    );
  });
  d("scatter3", "scatter", "3D scatter", "Phân tán 3D", "scatter3d", v, (t) => {
    const [e, a, n] = u(t, "x", "y", "z");
    const o = x(t, "x", "y", "z");
    return w(
      0,
      o.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "markers",
          x: e,
          y: a,
          z: n,
          marker: {
            color: t.color,
            size: 4,
          },
        },
      ],
      [...fig, `ax.scatter(${r(e)}, ${r(a)}, ${r(n)})`],
      {
        layout: g(...o),
      },
    );
  });
  const M = (t) => {
    const e = Math.max(...t.map(Math.abs)) || 1;
    return t.map((t) => 8 + Math.sqrt(Math.abs(t) / e) * 40);
  };
  function z(t) {
    const e = (Math.max(...t) - Math.min(...t) || 1) / 40;
    const a = new Map();
    return t.map((t) => {
      const n = Math.round(t / e);
      const o = a.get(n) || 0;
      a.set(n, o + 1);
      return (o % 2 ? 1 : -1) * Math.ceil(o / 2) * 0.04;
    });
  }
  d(
    "bubble",
    "scatter",
    "Bubble",
    "Bong bóng",
    "bubble",
    [...b, $("s", "Size column", "Cột kích thước", 2)],
    (t) => {
      const [e, a, n] = u(t, "x", "y", "s");
      const o = x(t, "x", "y", "s");
      return w(
        0,
        `${o[1]} / ${o[0]} (${o[2]})`,
        [
          {
            type: "scatter",
            mode: "markers",
            x: e,
            y: a,
            text: n,
            marker: {
              size: M(n),
              color: t.color,
              opacity: 0.55,
            },
          },
        ],
        [m, `ax.scatter(${r(e)}, ${r(a)}, s=${r(M(n).map((t) => t * t))}, alpha=0.55)`],
        {
          xTitle: o[0],
          yTitle: o[1],
        },
      );
    },
  );
  d(
    "bubble3",
    "scatter",
    "3D bubble",
    "Bong bóng 3D",
    "bubble3d",
    [...v, $("s", "Size column", "Cột kích thước", 3)],
    (t) => {
      const [e, a, n, o] = u(t, "x", "y", "z", "s");
      const s = x(t, "x", "y", "z");
      return w(
        0,
        s.join(" – "),
        [
          {
            type: "scatter3d",
            mode: "markers",
            x: e,
            y: a,
            z: n,
            marker: {
              size: M(o).map((t) => t / 2),
              color: t.color,
              opacity: 0.55,
            },
          },
        ],
        [...fig, `ax.scatter(${r(e)}, ${r(a)}, ${r(n)}, s=${r(M(o).map((t) => (t * t) / 4))}, alpha=0.55)`],
        {
          layout: g(...s),
        },
      );
    },
  );
  const k = $("g", "Group column (optional)", "Cột nhóm (tuỳ chọn)", 0, {
    optional: true,
    any: true,
  });
  function C(t, e) {
    const a = t.v.g >= 0 ? t.text(t.v.g).filter((t, a) => e[a]) : null;
    const list = a ? c(a) : [""];
    return {
      g: a,
      list,
      at: (t) => (a ? list.indexOf(a[t]) : 0),
    };
  }
  d(
    "swarm",
    "scatter",
    "Swarm chart",
    "Biểu đồ swarm",
    "swarm",
    [$("y", "Value column", "Cột giá trị", 0), k],
    (t) => {
      const e = u(t, "y");
      const [a] = e;
      const n = C(t, e.keep);
      y(t, a, 5000);
      const o = Array(a.length);
      n.list.forEach((t, e) => {
        const r = a.map((t, e) => e).filter((t) => n.at(t) === e);
        z(r.map((t) => a[t])).forEach((t, a) => (o[r[a]] = e + Math.max(-0.45, Math.min(0.45, t))));
      });
      return w(
        0,
        x(t, "y")[0],
        [
          {
            type: "scatter",
            mode: "markers",
            x: o,
            y: a,
            marker: {
              color: o.map((t, e) => i[n.at(e) % 8]),
              size: 7,
            },
          },
        ],
        [m, `ax.scatter(${r(o)}, ${r(a)}, s=14)`],
        {
          layout: {
            xaxis: {
              tickvals: n.list.map((t, e) => e),
              ticktext: n.list.map(t.safe),
            },
          },
        },
      );
    },
  );
  d("swarm3", "scatter", "3D swarm", "Biểu đồ swarm 3D", "swarm3d", v, (t) => {
    const [e, a, n] = u(t, "x", "y", "z");
    const o = x(t, "x", "y", "z");
    y(t, n, 5000);
    const s = c(e)
      .map(Number)
      .sort((t, e) => t - e);
    const l = s.slice(1).reduce((t, e, a) => Math.min(t, e - s[a]), Infinity);
    const i = Number.isFinite(l) ? l : 1;
    const m = z(n);
    const h = e.map((t, e) => t + Math.max(-0.4, Math.min(0.4, m[e])) * i);
    t.note(
      "X positions are jittered sideways to show overlapping points.",
      "Vị trí X được xê dịch nhẹ để thấy các điểm trùng nhau.",
    );
    return w(
      0,
      o.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "markers",
          x: h,
          y: a,
          z: n,
          marker: {
            size: 3,
            color: t.color,
          },
        },
      ],
      [...fig, `ax.scatter(${r(h)}, ${r(a)}, ${r(n)})`],
      {
        layout: g(...o),
      },
    );
  });
  d("binscatter", "scatter", "Binned scatter", "Mật độ điểm theo ô (binned scatter)", "binned", b, (t) => {
    const [e, a] = u(t, "x", "y");
    const [xTitle, yTitle] = x(t, "x", "y");
    return w(
      0,
      `${yTitle} / ${xTitle}`,
      [
        {
          type: "histogram2d",
          x: e,
          y: a,
          colorscale: window.HEATSCALE,
        },
      ],
      [m, `im = ax.hist2d(${r(e)}, ${r(a)}, bins=30, cmin=1)`, "fig.colorbar(im[3])"],
      {
        xTitle,
        yTitle,
      },
    );
  });
  const T = [num("max", "Columns used (numeric, from the left)", "Số cột dùng (cột số, từ trái sang)", 10)];
  function j(t, e) {
    const idx = t.head
      .map((t, e) => e)
      .filter((e) => t.isNum(e))
      .slice(0, e || Math.max(2, Math.floor(Number(t.v.max)) || 10));
    if (idx.length < 2) {
      t.fail("Needs at least 2 numeric columns.", "Cần ít nhất 2 cột số.");
    }
    const n = idx.map((e) => t.num(e));
    const rows = n[0].map((t, e) => n.map((t) => t[e])).filter((t) => t.every((t) => t !== null));
    if (rows.length < 2) {
      t.fail("Needs at least 2 complete rows.", "Cần ít nhất 2 dòng đủ số.");
    }
    return {
      idx,
      rows,
      labels: idx.map((e) => t.safe(t.head[e])),
      cols: idx.map((t, e) => rows.map((t) => t[e])),
    };
  }
  d("spy", "scatter", "Sparsity pattern", "Mẫu ô khác 0 (spy)", "sparsity", T, (t) => {
    const e = j(t, 200);
    const a = [];
    const n = [];
    e.rows.forEach((t, e) =>
      t.forEach((t, o) => {
        if (t !== 0) {
          a.push(o + 1);
          n.push(e + 1);
        }
      }),
    );
    t.stat("Non-zero cells", "Số ô khác 0", String(a.length));
    return w(
      0,
      t.tr("Sparsity pattern", "Mẫu ô khác 0"),
      [
        {
          type: "scatter",
          mode: "markers",
          x: a,
          y: n,
          marker: {
            symbol: "square",
            size: 7,
            color: t.color,
          },
        },
      ],
      [m, `ax.spy(np.array(${r(e.rows)}), aspect="auto")`],
      {
        layout: {
          yaxis: {
            autorange: "reversed",
          },
        },
        xTitle: t.tr("Column", "Cột"),
        yTitle: t.tr("Row", "Dòng"),
      },
    );
  });
  d(
    "gscatter",
    "scatter",
    "Scatter by group",
    "Phân tán theo nhóm",
    "grouped",
    [
      ...b,
      $("g", "Group column", "Cột nhóm", 0, {
        any: true,
      }),
    ],
    (t) => {
      const e = u(t, "x", "y");
      const [a, n] = e;
      const o = C(t, e.keep);
      const [xTitle, yTitle] = x(t, "x", "y");
      if (o.list.length > 30) {
        t.fail("Too many groups (max 30).", "Quá nhiều nhóm (tối đa 30).");
      }
      const c = o.list.map((t, e) => ({
        type: "scatter",
        mode: "markers",
        name: t,
        x: a.filter((t, a) => o.at(a) === e),
        y: n.filter((t, a) => o.at(a) === e),
        marker: {
          color: i[e % 8],
        },
      }));
      return w(
        0,
        `${yTitle} / ${xTitle}`,
        c,
        [m, ...c.map((t) => `ax.scatter(${r(t.x)}, ${r(t.y)}, label=${r(String(t.name))})`), "ax.legend()"],
        {
          xTitle,
          yTitle,
        },
      );
    },
  );
  d("hist2", "data", "Bivariate histogram", "Histogram hai biến", "histogram2d", b, (t) => {
    const [e, a] = u(t, "x", "y");
    const [xTitle, yTitle] = x(t, "x", "y");
    const s = (t) => {
      const e = Math.min(...t);
      const a = (Math.max(...t) - e) / 12 || 1;
      return {
        lo: e,
        w: a,
        bin: (t) => Math.min(11, Math.floor((t - e) / a)),
      };
    };
    const l = s(e);
    const i = s(a);
    const c = Array.from(
      {
        length: 12,
      },
      () => Array(12).fill(0),
    );
    e.forEach((t, e) => c[i.bin(a[e])][l.bin(t)]++);
    const p = c[0].map((t, e) => l.lo + l.w * (e + 0.5));
    const h = c.map((t, e) => i.lo + i.w * (e + 0.5));
    return w(
      0,
      `${yTitle} × ${xTitle}`,
      [
        {
          type: "heatmap",
          x: p,
          y: h,
          z: c,
          colorscale: window.HEATSCALE,
          texttemplate: "%{z}",
        },
      ],
      [m, `ax.hist2d(${r(e)}, ${r(a)}, bins=12)`],
      {
        xTitle,
        yTitle,
      },
    );
  });
  d("scatterhist", "data", "Scatter with histograms", "Phân tán kèm histogram", "marginal", b, (t) => {
    const [e, a] = u(t, "x", "y");
    const [xTitle, yTitle] = x(t, "x", "y");
    const s = [
      {
        type: "scatter",
        mode: "markers",
        x: e,
        y: a,
        marker: {
          color: t.color,
        },
      },
      {
        type: "histogram",
        x: e,
        yaxis: "y2",
        marker: {
          color: "#7B9FC3",
        },
      },
      {
        type: "histogram",
        y: a,
        xaxis: "x2",
        marker: {
          color: "#7B9FC3",
        },
      },
    ];
    return w(
      0,
      `${yTitle} / ${xTitle}`,
      s,
      [
        'fig, ax = plt.subplot_mosaic([["t", "."], ["m", "r"]], width_ratios=[4, 1], height_ratios=[1, 4], figsize=(8, 8))',
        `ax["m"].scatter(${r(e)}, ${r(a)})`,
        `ax["t"].hist(${r(e)})`,
        `ax["r"].hist(${r(a)}, orientation="horizontal")`,
      ],
      {
        legend: false,
        layout: {
          xaxis: {
            domain: [0, 0.82],
          },
          yaxis: {
            domain: [0, 0.78],
          },
          xaxis2: {
            domain: [0.85, 1],
            nticks: 3,
          },
          yaxis2: {
            domain: [0.84, 1],
            nticks: 3,
          },
          bargap: 0.05,
        },
        xTitle,
        yTitle,
      },
    );
  });
  const S = (t) => (e) => {
    const a = u(e, "y");
    const [n] = a;
    const o = C(e, a.keep);
    const s = o.list.map((a, r) =>
      Object.assign(
        {
          type: "violin",
          name: a || x(e, "y")[0],
          line: {
            color: i[r % 8],
          },
        },
        {
          y: n.filter((t, e) => o.at(e) === r),
        },
        t
          ? {
              x: undefined,
              side: "positive",
              points: "all",
              pointpos: -0.6,
              jitter: 0.5,
              box: {
                visible: true,
              },
            }
          : {
              box: {
                visible: true,
              },
              points: false,
            },
      ),
    );
    return w(
      0,
      x(e, "y")[0],
      s,
      [
        m,
        `ax.violinplot([${s.map((t) => r(t.y)).join(", ")}], showmedians=True)`,
        ...(t
          ? s.map(
              (t, e) =>
                `ax.scatter(np.random.uniform(${e + 0.65}, ${e + 0.85}, ${t.y.length}), ${r(t.y)}, s=8)`,
            )
          : []),
      ],
      {
        legend: false,
      },
    );
  };
  function A(t) {
    const e = t.text(t.v.l);
    const a = t.v.val >= 0 ? t.num(t.v.val) : null;
    const n = new Map();
    e.forEach((t, e) => {
      if (t !== "" && (!a || a[e] !== null)) {
        n.set(t, (n.get(t) || 0) + (a ? a[e] : 1));
      }
    });
    const o = [...n].sort((t, e) => e[1] - t[1]);
    if (!o.length || !!o.some(([, t]) => t < 0)) {
      t.fail("Needs names and non-negative values.", "Cần cột tên và giá trị không âm.");
    }
    return {
      labels: o.map((t) => t[0]),
      values: o.map((t) => t[1]),
    };
  }
  d(
    "violin",
    "data",
    "Violin plot",
    "Biểu đồ violin",
    "violin",
    [$("y", "Value column", "Cột giá trị", 0), k],
    S(false),
  );
  d(
    "raincloud",
    "data",
    "Raincloud plot",
    "Biểu đồ đám mây mưa",
    "raincloud",
    [$("y", "Value column", "Cột giá trị", 0), k],
    S(true),
  );
  const D = [
    $("l", "Name column", "Cột tên", 0, {
      any: true,
    }),
    $("val", "Value column (none = count rows)", "Cột giá trị (không = đếm dòng)", 0, {
      optional: true,
    }),
  ];
  function P(t) {
    const e = [];
    for (const a of t) {
      let t = 0;
      let n = 0;
      for (let o = 0; o < 4000; o++) {
        const r = o * 0.3;
        const s = r * 1.2;
        t = s * Math.cos(r);
        n = s * Math.sin(r) * 0.6;
        if (
          !e.some((e) =>
            a.r
              ? Math.hypot(e.x - t, e.y - n) < e.r + a.r + 1
              : Math.abs(e.x - t) * 2 < e.w + a.w && Math.abs(e.y - n) * 2 < e.h + a.h,
          )
        ) {
          break;
        }
      }
      e.push(
        Object.assign(
          {
            x: t,
            y: n,
          },
          a,
        ),
      );
    }
    return e;
  }
  d("donut", "data", "Donut chart", "Biểu đồ vành khuyên", "donut", D, (t) => {
    const e = A(t);
    return w(
      0,
      x(t, "l")[0],
      [
        {
          type: "pie",
          hole: 0.55,
          labels: e.labels.map(t.safe),
          values: e.values,
        },
      ],
      [m, `ax.pie(${r(e.values)}, labels=${r(e.labels)}, autopct="%1.1f%%", wedgeprops={"width": 0.45})`],
      {
        legend: true,
      },
    );
  });
  const xaxis = {
    visible: false,
    scaleanchor: undefined,
  };
  d("wordcloud", "data", "Word cloud", "Đám mây chữ", "wordcloud", D, (t) => {
    const e = A(t);
    const a = e.values[0] || 1;
    const n = P(
      e.labels.slice(0, 80).map((t, n) => {
        const size = 12 + Math.sqrt(e.values[n] / a) * 34;
        return {
          l: t,
          size,
          w: (t.length * size * 0.62) / 3,
          h: size / 2.2,
        };
      }),
    );
    return w(
      0,
      x(t, "l")[0],
      [
        {
          type: "scatter",
          mode: "text",
          x: n.map((t) => t.x),
          y: n.map((t) => t.y),
          text: n.map((e) => t.safe(e.l)),
          textfont: {
            size: n.map((t) => t.size),
            color: n.map((t, e) => i[e % 8]),
          },
          hovertext: e.values,
          hoverinfo: "text",
        },
      ],
      [
        m,
        ...n.map(
          (t, e) =>
            `ax.text(${t.x}, ${t.y}, ${r(t.l)}, fontsize=${t.size * 0.75}, ha="center", va="center", color="${i[e % 8]}")`,
        ),
        `ax.set_xlim(${Math.min(...n.map((t) => t.x - t.w))}, ${Math.max(...n.map((t) => t.x + t.w))})`,
        `ax.set_ylim(${Math.min(...n.map((t) => t.y - t.h))}, ${Math.max(...n.map((t) => t.y + t.h))})`,
        'ax.axis("off")',
      ],
      {
        layout: {
          xaxis,
          yaxis: xaxis,
        },
      },
    );
  });
  d("bubblecloud", "data", "Bubble cloud", "Đám mây bong bóng", "bubblecloud", D, (t) => {
    const e = A(t);
    const a = e.values[0] || 1;
    const n = P(
      e.labels.slice(0, 80).map((t, n) => ({
        l: t,
        v: e.values[n],
        r: 6 + Math.sqrt(e.values[n] / a) * 26,
      })),
    );
    const shapes = n.map((t, e) => ({
      type: "circle",
      x0: t.x - t.r,
      x1: t.x + t.r,
      y0: t.y - t.r,
      y1: t.y + t.r,
      fillcolor: i[e % 8],
      opacity: 0.35,
      line: {
        width: 0,
      },
    }));
    const s = Math.max(...n.map((t) => Math.hypot(t.x, t.y) + t.r));
    return w(
      0,
      x(t, "l")[0],
      [
        {
          type: "scatter",
          mode: "text",
          x: n.map((t) => t.x),
          y: n.map((t) => t.y),
          text: n.map((e) => t.safe(e.l)),
          hovertext: n.map((t) => String(t.v)),
          hoverinfo: "text",
        },
      ],
      [
        m,
        ...n.flatMap((t, e) => [
          `ax.add_patch(plt.Circle((${t.x}, ${t.y}), ${t.r}, alpha=0.35, color="${i[e % 8]}"))`,
          `ax.text(${t.x}, ${t.y}, ${r(t.l)}, ha="center")`,
        ]),
        `ax.set_xlim(${-s}, ${s}); ax.set_ylim(${-s}, ${s}); ax.set_aspect("equal"); ax.axis("off")`,
      ],
      {
        layout: {
          shapes,
          xaxis: {
            visible: false,
            range: [-s, s],
          },
          yaxis: {
            visible: false,
            range: [-s, s],
            scaleanchor: "x",
          },
        },
      },
    );
  });
  d(
    "heatmap",
    "data",
    "Heatmap",
    "Bản đồ nhiệt",
    "heatmap",
    [
      $("a", "Column names (X)", "Cột làm trục X", 0, {
        any: true,
      }),
      $("b", "Row names (Y)", "Cột làm trục Y", 1, {
        any: true,
      }),
      $("val", "Value column (none = count)", "Cột giá trị (không = đếm)", 0, {
        optional: true,
      }),
    ],
    (t) => {
      const e = t.text(t.v.a);
      const a = t.text(t.v.b);
      const n = t.v.val >= 0 ? t.num(t.v.val) : null;
      const o = c(e.filter(Boolean));
      const s = c(a.filter(Boolean));
      if (o.length > 100 || s.length > 100) {
        t.fail("Too many different names (max 100).", "Quá nhiều tên khác nhau (tối đa 100).");
      }
      const l = s.map(() => Array(o.length).fill(null));
      e.forEach((t, e) => {
        const r = o.indexOf(t);
        const i = s.indexOf(a[e]);
        if (r >= 0 && i >= 0 && (!n || n[e] !== null)) {
          l[i][r] = (l[i][r] || 0) + (n ? n[e] : 1);
        }
      });
      t.note("Rows with the same pair are added together.", "Các dòng trùng cặp được cộng lại.");
      return w(
        0,
        x(t, "a", "b").join(" × "),
        [
          {
            type: "heatmap",
            x: o.map(t.safe),
            y: s.map(t.safe),
            z: l,
            colorscale: window.HEATSCALE,
            texttemplate: "%{z}",
          },
        ],
        [
          m,
          `im = ax.imshow(np.array(${r(l)}, dtype=float), aspect="auto")`,
          `ax.set_xticks(range(${o.length}), ${r(o)})`,
          `ax.set_yticks(range(${s.length}), ${r(s)})`,
          "fig.colorbar(im)",
        ],
        {
          layout: {
            xaxis: {
              type: "category",
            },
            yaxis: {
              type: "category",
            },
          },
        },
      );
    },
  );
  d("parallel", "data", "Parallel coordinates", "Toạ độ song song", "parallel", T, (t) => {
    const e = j(t);
    const a = e.cols.map((t) => [Math.min(...t), Math.max(...t)]);
    const tickvals = e.labels.map((t, e) => e);
    const o = a[0][1] - a[0][0] || 1;
    const s = (t) => {
      const HEATSCALE = window.HEATSCALE;
      const n = Math.min(
        HEATSCALE.length - 1,
        Math.max(0, Math.round(((t - a[0][0]) / o) * (HEATSCALE.length - 1))),
      );
      if (Array.isArray(HEATSCALE[n])) {
        return HEATSCALE[n][1];
      } else {
        return HEATSCALE[n];
      }
    };
    const l = e.rows.slice(0, 500).map((t) => ({
      type: "scatter",
      mode: "lines",
      x: tickvals,
      y: t.map((t, e) => (t - a[e][0]) / (a[e][1] - a[e][0] || 1)),
      text: t.map(String),
      hoverinfo: "text",
      line: {
        color: s(t[0]),
        width: 1,
      },
      showlegend: false,
    }));
    if (e.rows.length > 500) {
      t.note("Only the first 500 rows are drawn.", "Chỉ vẽ 500 dòng đầu.");
    }
    return w(
      0,
      "Parallel coordinates",
      l,
      [
        m,
        `M = np.array(${r(e.rows)}, dtype=float)`,
        "Z = (M - M.min(0)) / np.where(np.ptp(M, 0) == 0, 1, np.ptp(M, 0))",
        "ax.plot(Z.T, alpha=0.5)",
        `ax.set_xticks(range(${e.idx.length}), ${r(e.labels)})`,
      ],
      {
        legend: false,
        layout: {
          margin: {
            t: 110,
            r: 60,
            b: 90,
            l: 70,
          },
          xaxis: {
            tickvals,
            ticktext: e.labels.map((e, n) => `${t.safe(e)}<br>${t.fmt(a[n][0])} … ${t.fmt(a[n][1])}`),
          },
          yaxis: {
            showticklabels: false,
          },
        },
      },
    );
  });
  d("plotmatrix", "data", "Scatter matrix", "Ma trận phân tán", "matrix", [...T, k], (t) => {
    const e = j(t, Math.min(8, Math.max(2, Number(t.v.max) || 6)));
    const a =
      t.v.g >= 0
        ? (() => {
            const a = e.idx.map((e) => t.num(e));
            return t.text(t.v.g).filter((t, e) => a.every((t) => t[e] !== null));
          })()
        : null;
    const n = a ? c(a) : [];
    const rows = e.cols.length;
    const color = a ? a.map((t) => i[n.indexOf(t) % 8]) : t.color;
    const l = [];
    const layout = {
      grid: {
        rows,
        columns: rows,
        pattern: "independent",
      },
      height: Math.max(520, rows * 125),
      showlegend: false,
      margin: {
        t: 60,
        r: 20,
        b: 60,
        l: 70,
      },
    };
    for (let t = 0; t < rows; t++) {
      for (let a = 0; a < rows; a++) {
        const n = t * rows + a + 1;
        const r = n === 1 ? "" : String(n);
        l.push(
          t === a
            ? {
                type: "histogram",
                x: e.cols[t],
                xaxis: "x" + r,
                yaxis: "y" + r,
                marker: {
                  color: "#9AC8EC",
                },
                hoverinfo: "x+y",
              }
            : {
                type: "scatter",
                mode: "markers",
                x: e.cols[a],
                y: e.cols[t],
                xaxis: "x" + r,
                yaxis: "y" + r,
                marker: {
                  size: 4,
                  color,
                },
                name: `${e.labels[a]} / ${e.labels[t]}`,
              },
        );
        layout["xaxis" + r] = Object.assign(
          {
            nticks: 4,
          },
          t === rows - 1
            ? {
                title: {
                  text: e.labels[a],
                },
              }
            : {},
        );
        layout["yaxis" + r] = {
          nticks: 3,
        };
        if (a === 0) {
          layout["yaxis" + r] = Object.assign(layout["yaxis" + r] || {}, {
            title: {
              text: e.labels[t],
            },
          });
        }
      }
    }
    return w(
      0,
      t.tr("Scatter matrix", "Ma trận phân tán"),
      l,
      [
        `M = np.array(${r(e.rows)}, dtype=float)`,
        `n = ${e.idx.length}`,
        "fig, axes = plt.subplots(n, n, figsize=(9, 9))",
        "for i in range(n):\n    for j in range(n):\n        axes[i][j].hist(M[:, i]) if i == j else axes[i][j].scatter(M[:, j], M[:, i], s=6)",
      ],
      {
        layout,
      },
    );
  });
  d("andrews", "data", "Andrews curves", "Đường cong Andrews", "andrews", T, (t) => {
    const e = j(t);
    y(t, e.rows, 500);
    const a = l(0, 1, 101);
    const n = e.rows.map((t) =>
      a.map((e) =>
        t.reduce(
          (t, a, n) =>
            t +
            a * (n === 0 ? Math.SQRT1_2 : (n % 2 ? Math.sin : Math.cos)(Math.PI * 2 * Math.ceil(n / 2) * e)),
          0,
        ),
      ),
    );
    return w(
      0,
      "Andrews plot",
      n.map((t) => ({
        type: "scatter",
        mode: "lines",
        x: a,
        y: t,
        line: {
          width: 1,
        },
        opacity: 0.6,
      })),
      [m, `for y in ${r(n)}:\n    ax.plot(${r(a)}, y, lw=1, alpha=0.6)`],
      {
        legend: false,
        xTitle: "t",
      },
    );
  });
  d("glyph", "data", "Star glyphs", "Hình sao (glyph)", "glyph / star", T, (t) => {
    const e = j(t);
    y(t, e.rows, 100);
    const a = e.cols.map((t) => {
      const e = Math.min(...t);
      const a = Math.max(...t) - e || 1;
      return t.map((t) => 0.1 + ((t - e) * 0.9) / a);
    });
    const n = Math.ceil(Math.sqrt(e.rows.length));
    const o = e.idx.length;
    const s = e.rows.map((t, e) => {
      const r = (e % n) * 2.4;
      const s = -Math.floor(e / n) * 2.4;
      const i = l(0, Math.PI * 2, o + 1);
      return {
        type: "scatter",
        mode: "lines",
        fill: "toself",
        name: String(e + 1),
        x: i.map((t, n) => r + a[n % o][e] * Math.cos(t)),
        y: i.map((t, n) => s + a[n % o][e] * Math.sin(t)),
      };
    });
    t.note(
      `Spokes, counter-clockwise from the right: ${e.idx.map((e) => t.head[e]).join(", ")}`,
      `Các cánh, ngược kim đồng hồ từ bên phải: ${e.idx.map((e) => t.head[e]).join(", ")}`,
    );
    return w(
      0,
      "Glyph plot",
      s,
      [
        m,
        ...s.map((t) => `ax.fill(${r(t.x)}, ${r(t.y)}, alpha=0.5)`),
        'ax.set_aspect("equal"); ax.axis("off")',
      ],
      {
        legend: false,
        layout: {
          xaxis: {
            visible: false,
          },
          yaxis: {
            visible: false,
            scaleanchor: "x",
          },
          annotations: e.rows.map((t, e) => ({
            x: (e % n) * 2.4,
            y: -Math.floor(e / n) * 2.4 - 1.15,
            text: String(e + 1),
            showarrow: false,
          })),
        },
      },
    );
  });
  d("biplot", "data", "PCA biplot", "Biplot (PCA)", "pca + biplot", T, (t) => {
    const e = j(t);
    const a = e.cols.map((t) => {
      const e = t.reduce((t, e) => t + e, 0) / t.length;
      const a = Math.sqrt(t.reduce((t, a) => t + (a - e) ** 2, 0) / (t.length - 1)) || 1;
      return t.map((t) => (t - e) / a);
    });
    const n = e.rows.length;
    const o = (function (t) {
      const e = t.length;
      const a = t.map((t) => t.slice());
      const n = t.map((e, a) => t.map((t, e) => (a === e ? 1 : 0)));
      for (let t = 0; t < 60; t++) {
        for (let t = 0; t < e; t++) {
          for (let o = t + 1; o < e; o++) {
            if (Math.abs(a[t][o]) < 1e-14) {
              continue;
            }
            const r = Math.atan2(a[t][o] * 2, a[o][o] - a[t][t]) * 0.5;
            const s = Math.cos(r);
            const l = Math.sin(r);
            for (let n = 0; n < e; n++) {
              const e = a[n][t];
              const r = a[n][o];
              a[n][t] = s * e - l * r;
              a[n][o] = l * e + s * r;
            }
            for (let r = 0; r < e; r++) {
              const e = a[t][r];
              const i = a[o][r];
              a[t][r] = s * e - l * i;
              a[o][r] = l * e + s * i;
              const c = n[r][t];
              const m = n[r][o];
              n[r][t] = s * c - l * m;
              n[r][o] = l * c + s * m;
            }
          }
        }
      }
      return a
        .map((t, e) => ({
          value: t[e],
          vector: n.map((t) => t[e]),
        }))
        .sort((t, e) => e.value - t.value);
    })(a.map((t) => a.map((e) => t.reduce((t, a, n) => t + a * e[n], 0) / (n - 1))));
    const s = o.reduce((t, e) => t + e.value, 0);
    if (!(s > 0)) {
      t.fail(
        "Every column is constant, so there is nothing to separate.",
        "Mọi cột đều là hằng số nên không có gì để phân tách.",
      );
    }
    const l = (t) => a[0].map((e, n) => a.reduce((e, a, r) => e + a[n] * o[t].vector[r], 0));
    const i = l(0);
    const c = l(1);
    const p = Math.max(...i.map(Math.abs), ...c.map(Math.abs)) || 1;
    t.stat(
      "Variance explained PC1 / PC2",
      "Phương sai giải thích PC1 / PC2",
      `${((o[0].value * 100) / s).toFixed(1)}% / ${((o[1].value * 100) / s).toFixed(1)}%`,
    );
    t.note("Columns are standardised (correlation PCA).", "Các cột đã chuẩn hoá (PCA theo tương quan).");
    const h = e.labels.map((t, e) => ({
      l: t,
      x: o[0].vector[e] * p,
      y: o[1].vector[e] * p,
    }));
    const u = [];
    h.forEach((t) => {
      const e = p * 0.09 * (t.y < 0 ? -1 : 1);
      let a = t.y + e * 0.7;
      while (u.some((n) => Math.abs(n.x - t.x) < p * 0.45 && Math.abs(n.y - a) < Math.abs(e) * 0.95)) {
        a += e;
      }
      u.push({
        x: t.x,
        y: a,
        l: t.l,
      });
    });
    return w(
      0,
      "PCA biplot",
      [
        {
          type: "scatter",
          mode: "markers",
          x: i,
          y: c,
          marker: {
            color: "#7B9FC3",
          },
        },
        ...h.map((t) => ({
          type: "scatter",
          mode: "lines",
          x: [0, t.x],
          y: [0, t.y],
          line: {
            color: "#CF272D",
          },
        })),
        {
          type: "scatter",
          mode: "markers+text",
          marker: {
            opacity: 0,
          },
          x: u.map((t) => t.x),
          y: u.map((t) => t.y),
          text: u.map((t) => t.l),
          textposition: "middle center",
          hoverinfo: "skip",
        },
      ],
      [
        m,
        `ax.scatter(${r(i)}, ${r(c)})`,
        ...h.map(
          (t, e) =>
            `ax.plot([0, ${t.x}], [0, ${t.y}], color="red"); ax.text(${u[e].x}, ${u[e].y}, ${r(t.l)}, ha="center", va="center")`,
        ),
      ],
      {
        legend: false,
        xTitle: "PC1",
        yTitle: "PC2",
      },
    );
  });
  d(
    "variability",
    "data",
    "Variability chart",
    "Biểu đồ biến thiên",
    "variability",
    [
      $("y", "Value column", "Cột giá trị", 2),
      $("g1", "Factor 1", "Yếu tố 1", 0, {
        any: true,
      }),
      $("g2", "Factor 2 (optional)", "Yếu tố 2 (tuỳ chọn)", 1, {
        optional: true,
        any: true,
      }),
    ],
    (t) => {
      const e = t.num(t.v.y);
      const a = t.text(t.v.g1);
      const n = t.v.g2 >= 0 ? t.text(t.v.g2) : a.map(() => "");
      const o = a.map((t, e) => (n[e] ? `${t} | ${n[e]}` : t));
      const s = c(o.filter((t, a) => e[a] !== null));
      if (s.length > 100) {
        t.fail("Too many groups (max 100).", "Quá nhiều nhóm (tối đa 100).");
      }
      const l = s.map((t) => {
        const a = e.filter((e, a) => e !== null && o[a] === t);
        return a.reduce((t, e) => t + e, 0) / a.length;
      });
      const i = o.map((t, e) => e).filter((t) => e[t] !== null);
      return w(
        0,
        x(t, "y")[0],
        [
          {
            type: "scatter",
            mode: "markers",
            name: "data",
            x: i.map((e) => t.safe(o[e])),
            y: i.map((t) => e[t]),
          },
          {
            type: "scatter",
            mode: "lines+markers",
            name: "mean",
            x: s.map(t.safe),
            y: l,
            line: {
              color: "#CF272D",
            },
          },
        ],
        [
          m,
          `ax.plot(${r(i.map((t) => o[t]))}, ${r(i.map((t) => e[t]))}, "o")`,
          `ax.plot(${r(s)}, ${r(l)}, "s-", color="red")`,
        ],
        {
          layout: {
            xaxis: {
              type: "category",
            },
          },
        },
      );
    },
  );
  const _ = [
    $("x", "Name column", "Cột tên", 0, {
      any: true,
    }),
    $("y", "Value column", "Cột giá trị", 0),
    $("y2", "Second value (optional)", "Giá trị thứ hai (tuỳ chọn)", 1, {
      optional: true,
    }),
  ];
  function q(t) {
    const e = t.text(t.v.x);
    const a = t.num(t.v.y);
    const n = t.v.y2 >= 0 ? t.num(t.v.y2) : null;
    const labels = c(e.filter((t, e) => t !== "" && a[e] !== null));
    if (!labels.length) {
      t.fail("No data.", "Không có dữ liệu.");
    }
    if (labels.length > 200) {
      t.fail("Too many categories (max 200).", "Quá nhiều tên (tối đa 200).");
    }
    const r = (t) => labels.map((a) => e.reduce((e, n, o) => e + (n === a && t[o] !== null ? t[o] : 0), 0));
    t.note("Rows with the same name are added together.", "Các dòng trùng tên được cộng lại.");
    const series = [
      {
        name: x(t, "y")[0],
        v: r(a),
      },
    ];
    if (n) {
      series.push({
        name: x(t, "y2")[0],
        v: r(n),
      });
    }
    return {
      labels,
      series,
    };
  }
  const Y = (t, e) => (a) => {
    const n = q(a);
    const o = n.labels.map(a.safe);
    const s = n.series.map((e, n) => ({
      type: "bar",
      name: e.name,
      orientation: t ? "h" : "v",
      x: t ? e.v : o,
      y: t ? o : e.v,
      marker: {
        color: n ? i[n] : a.color,
      },
    }));
    const l = n.series.map((a, o) => {
      const s = e && o ? `, ${t ? "left" : "bottom"}=${r(n.series[0].v)}` : "";
      const l = 0.8 / n.series.length;
      const i =
        e || n.series.length === 1
          ? `np.arange(${n.labels.length})`
          : `np.arange(${n.labels.length}) + ${(o - 0.5) * l}`;
      return `ax.${t ? "barh" : "bar"}(${i}, ${r(a.v)}, ${e || n.series.length === 1 ? 0.8 : l}, label=${r(a.name)}${s})`;
    });
    return w(
      0,
      n.series.map((t) => t.name).join(" + "),
      s,
      [m, ...l, `ax.set_${t ? "y" : "x"}ticks(range(${n.labels.length}), ${r(n.labels)})`, "ax.legend()"],
      {
        layout: {
          barmode: e ? "stack" : "group",
          [t ? "yaxis" : "xaxis"]: {
            type: "category",
            automargin: true,
          },
        },
      },
    );
  };
  d("barh", "discrete", "Horizontal bar", "Cột ngang", "horizontal", _, Y(true, false));
  d("barstack", "discrete", "Stacked bar", "Cột xếp chồng", "stacked", _, Y(false, true));
  const X = (t) => (e) => {
    const a = q(e);
    y(e, a.labels, 60);
    const n = a.series.map((a, n) =>
      (function (t, color) {
        const a = [];
        const n = [];
        const o = [];
        const r = [];
        const s = [];
        const l = [];
        const i = [
          [0, 1, 2],
          [0, 2, 3],
          [4, 5, 6],
          [4, 6, 7],
          [0, 1, 5],
          [0, 5, 4],
          [1, 2, 6],
          [1, 6, 5],
          [2, 3, 7],
          [2, 7, 6],
          [3, 0, 4],
          [3, 4, 7],
        ];
        t.forEach(([t, e, c, m, p, h], u) => {
          for (const r of [p, h]) {
            for (const [s, l] of [
              [t, c],
              [e, c],
              [e, m],
              [t, m],
            ]) {
              a.push(s);
              n.push(l);
              o.push(r);
            }
          }
          for (const t of i) {
            r.push(u * 8 + t[0]);
            s.push(u * 8 + t[1]);
            l.push(u * 8 + t[2]);
          }
        });
        return {
          type: "mesh3d",
          x: a,
          y: n,
          z: o,
          i: r,
          j: s,
          k: l,
          color,
          flatshading: true,
        };
      })(
        a.v.map((e, a) =>
          t
            ? [Math.min(0, e), Math.max(0, e), a, a + 0.7, n, n + 0.5]
            : [a, a + 0.7, n, n + 0.5, Math.min(0, e), Math.max(0, e)],
        ),
        n ? i[n] : e.color,
      ),
    );
    const o = a.series.flatMap((e, a) => [
      t
        ? `ax.bar3d(np.zeros(${e.v.length}), np.arange(${e.v.length}), ${a}, ${r(e.v)}, 0.7, 0.5)`
        : `ax.bar3d(np.arange(${e.v.length}), ${a}, 0, 0.7, 0.5, ${r(e.v)})`,
    ]);
    const s = {
      tickvals: a.labels.map((t, e) => e + 0.35),
      ticktext: a.labels.map(e.safe),
      title: {
        text: "",
      },
    };
    const l = {
      title: {
        text: x(e, "y")[0],
      },
    };
    return w(0, a.series.map((t) => t.name).join(", "), n, [...fig, ...o], {
      legend: false,
      layout: {
        scene: {
          xaxis: t ? l : s,
          yaxis: t
            ? s
            : {
                title: {
                  text: "",
                },
              },
          zaxis: t
            ? {
                title: {
                  text: "",
                },
              }
            : l,
        },
      },
    });
  };
  d("bar3", "discrete", "3D bar", "Cột 3D", "bar3d", _, X(false));
  d("bar3h", "discrete", "3D horizontal bar", "Cột ngang 3D", "barh3d", _, X(true));
  const B = (t, e) => ({
    sx: t.flatMap((t) => [t, t, null]),
    sy: e.flatMap((t) => [0, t, null]),
  });
  d("stem", "discrete", "Stem", "Biểu đồ que", "stem", b, (t) => {
    const [e, a] = u(t, "x", "y");
    const [xTitle, yTitle] = x(t, "x", "y");
    const s = B(e, a);
    return w(
      0,
      `${yTitle} / ${xTitle}`,
      [
        {
          type: "scatter",
          mode: "lines",
          x: s.sx,
          y: s.sy,
          line: {
            color: t.color,
            width: 1,
          },
          hoverinfo: "skip",
        },
        {
          type: "scatter",
          mode: "markers",
          x: e,
          y: a,
          marker: {
            color: t.color,
          },
        },
      ],
      [m, `ax.stem(${r(e)}, ${r(a)})`],
      {
        legend: false,
        xTitle,
        yTitle,
      },
    );
  });
  d("stem3", "discrete", "3D stem", "Que 3D", "stem3d", v, (t) => {
    const [e, a, n] = u(t, "x", "y", "z");
    const o = x(t, "x", "y", "z");
    const s = B(e, n);
    return w(
      0,
      o.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "lines",
          x: s.sx,
          y: a.flatMap((t) => [t, t, null]),
          z: s.sy,
          line: {
            color: t.color,
            width: 3,
          },
        },
        {
          type: "scatter3d",
          mode: "markers",
          x: e,
          y: a,
          z: n,
          marker: {
            size: 4,
            color: t.color,
          },
        },
      ],
      [...fig, `ax.stem(${r(e)}, ${r(a)}, ${r(n)})`],
      {
        legend: false,
        layout: g(...o),
      },
    );
  });
  const Z = sel("unit", "Angle unit", "Đơn vị góc", [
    ["deg", "Degrees", "Độ"],
    ["rad", "Radians", "Radian"],
  ]);
  const N = [$("a", "Angle column", "Cột góc", 0), $("r", "Radius column", "Cột bán kính", 1), Z];
  const O = (t, e) => (t.v.unit === "rad" ? e : e.map((t) => (t * Math.PI) / 180));
  const V = (t, e, a, n) => {
    ((t) => {
      if (t.v.unit !== "rad" && t.v.a >= 0 && t.num(t.v.a).every((t) => t === null || Math.abs(t) <= 6.3)) {
        t.note(
          'Angles are read as degrees. If your data are in radians, change "Angle unit".',
          'Góc đang được đọc là độ. Nếu dữ liệu là radian, hãy đổi "Đơn vị góc".',
        );
      }
    })(t);
    return w(0, n, e, [...h, ...a], {
      legend: false,
    });
  };
  const L = (t, theta, a, n) =>
    Object.assign(
      {
        type: "scatterpolar",
        theta,
        r: a,
        thetaunit: t.v.unit === "rad" ? "radians" : "degrees",
      },
      n,
    );
  d("polarplot", "polar", "Polar line", "Đường cực", "polar", N, (t) => {
    const [e, a] = u(t, "a", "r");
    return V(
      t,
      [
        L(t, e, a, {
          mode: "lines+markers",
          line: {
            color: t.color,
          },
        }),
      ],
      [`ax.plot(${r(O(t, e))}, ${r(a)})`],
      x(t, "r")[0],
    );
  });
  d("polarscatter", "polar", "Polar scatter", "Phân tán cực", "polar", N, (t) => {
    const [e, a] = u(t, "a", "r");
    return V(
      t,
      [
        L(t, e, a, {
          mode: "markers",
          marker: {
            color: t.color,
          },
        }),
      ],
      [`ax.scatter(${r(O(t, e))}, ${r(a)})`],
      x(t, "r")[0],
    );
  });
  d(
    "polarbubble",
    "polar",
    "Polar bubble",
    "Bong bóng cực",
    "polar",
    [...N, $("s", "Size column", "Cột kích thước", 2)],
    (t) => {
      const [e, a, n] = u(t, "a", "r", "s");
      return V(
        t,
        [
          L(t, e, a, {
            mode: "markers",
            marker: {
              size: M(n),
              color: t.color,
              opacity: 0.55,
            },
          }),
        ],
        [`ax.scatter(${r(O(t, e))}, ${r(a)}, s=${r(M(n).map((t) => t * t))}, alpha=0.55)`],
        x(t, "r")[0],
      );
    },
  );
  d(
    "polarhist",
    "polar",
    "Polar histogram",
    "Histogram cực",
    "rose",
    [$("a", "Angle column", "Cột góc", 0), Z, num("bins", "Number of sectors", "Số hình quạt", 12)],
    (t) => {
      const [e] = u(t, "a");
      const a = Math.max(3, Math.min(72, Math.floor(Number(t.v.bins)) || 12));
      const n = Math.PI * 2;
      const o = Array(a).fill(0);
      O(t, e).forEach((t) => o[Math.min(a - 1, Math.floor(((((t % n) + n) % n) / n) * a))]++);
      const theta = o.map((t, e) => ((e + 0.5) * 360) / a);
      return V(
        t,
        [
          {
            type: "barpolar",
            theta,
            r: o,
            width: Array(a).fill(360 / a),
            marker: {
              color: t.color,
              line: {
                color: "#fff",
              },
            },
          },
        ],
        [`ax.bar(${r(theta.map((t) => (t * Math.PI) / 180))}, ${r(o)}, width=${n / a}, edgecolor="white")`],
        x(t, "a")[0],
      );
    },
  );
  d("compass", "polar", "Compass plot", "Biểu đồ la bàn", "compass", N, (t) => {
    const [e, a] = u(t, "a", "r");
    y(t, e, 500);
    const n = e.map((e, n) =>
      L(t, [e, e], [0, a[n]], {
        mode: "lines+markers",
        line: {
          color: t.color,
        },
        marker: {
          symbol: ["circle", "triangle-up"],
          size: [0, 9],
        },
      }),
    );
    return V(
      t,
      n,
      O(t, e).map(
        (t, e) =>
          `ax.annotate("", xy=(${t}, ${a[e]}), xytext=(0, 0), arrowprops={"arrowstyle": "->"}); ax.plot(${t}, ${a[e]}, alpha=0)`,
      ),
      x(t, "r")[0],
    );
  });
  const H = (t, e, a) => {
    let n = String(t.v[e]).toLowerCase();
    a.forEach((t, e) => (n = n.replace(new RegExp(`(?<![a-z])${t}(?![a-z])`, "g"), ` c${e + 1} `)));
    const o = Core.compileExpr(n, a.length);
    if (!o) {
      t.fail(
        `Invalid expression. Use ${a.join(", ")} with + − * / ^ sin cos sqrt exp ln…`,
        `Biểu thức không hợp lệ. Dùng ${a.join(", ")} với + − * / ^ sin cos sqrt exp ln…`,
      );
    }
    return {
      f: (...t) => {
        const e = o.f(t);
        if (Number.isFinite(e)) {
          return e;
        } else {
          return null;
        }
      },
      py: a.reduce((t, e, a) => t.split(`c[${a}]`).join(e), o.py),
    };
  };
  const I = (t, e, a) => {
    const n = t.n(e);
    const o = t.n(a);
    if (n === null || o === null || n >= o) {
      t.fail("Check the range.", "Kiểm tra khoảng giá trị.");
    }
    return [n, o];
  };
  function R(t) {
    const [e, a, n] = u(t, "x", "y", "z");
    const o = c(e).sort((t, e) => t - e);
    const r = c(a).sort((t, e) => t - e);
    if (o.length < 2 || r.length < 2 || o.length * r.length > 90000) {
      t.fail("Needs X and Y with at least 2 different values.", "Cần X, Y có ít nhất 2 giá trị khác nhau.");
    }
    const s = new Map(e.map((t, e) => [`${t};${a[e]}`, n[e]]));
    if (s.size < o.length * 0.8 * r.length) {
      t.fail(
        "The data is not a grid: Z is needed at most (X, Y) pairs.",
        "Dữ liệu chưa thành lưới: cần Z ở hầu hết các cặp (X, Y).",
      );
    }
    return {
      x: o,
      y: r,
      z: r.map((t) => o.map((e) => s.get(`${e};${t}`) ?? null)),
      n: x(t, "x", "y", "z"),
    };
  }
  d(
    "fpolar",
    "polar",
    "Polar function r(t)",
    "Hàm cực r(t)",
    "polar",
    [
      text("f", "r(t) =", "r(t) =", "1 + cos(t)"),
      num("a", "t from", "t từ", 0),
      num("b", "t to", "t đến", 6.2832),
    ],
    (t) => {
      const e = H(t, "f", ["t"]);
      const theta = l(...I(t, "a", "b"), 500);
      const n = theta.map((t) => e.f(t));
      return V(
        t,
        [
          {
            type: "scatterpolar",
            mode: "lines",
            theta,
            r: n,
            thetaunit: "radians",
            line: {
              color: t.color,
            },
          },
        ],
        [
          `t = np.linspace(${theta[0]}, ${theta[theta.length - 1]}, 500)`,
          `ax.plot(t, ${e.py} * np.ones_like(t))`,
        ],
        `r = ${t.v.f}`,
      );
    },
    {
      noData: true,
    },
  );
  d(
    "fplot3",
    "line",
    "Parametric 3D curve",
    "Đường tham số 3D",
    "parametric",
    [
      text("x", "x(t) =", "x(t) =", "cos(t)"),
      text("y", "y(t) =", "y(t) =", "sin(t)"),
      text("z", "z(t) =", "z(t) =", "t/5"),
      num("a", "t from", "t từ", 0),
      num("b", "t to", "t đến", 20),
    ],
    (t) => {
      const e = ["x", "y", "z"].map((e) => H(t, e, ["t"]));
      const a = l(...I(t, "a", "b"), 600);
      const [n, o, r] = e.map((t) => a.map((e) => t.f(e)));
      return w(
        0,
        t.tr("Parametric curve", "Đường tham số"),
        [
          {
            type: "scatter3d",
            mode: "lines",
            x: n,
            y: o,
            z: r,
            line: {
              color: t.color,
              width: 4,
            },
          },
        ],
        [
          ...fig,
          `t = np.linspace(${a[0]}, ${a[a.length - 1]}, 600)`,
          `ax.plot(${e.map((t) => `${t.py} * np.ones_like(t)`).join(", ")})`,
        ],
        {
          layout: g("x", "y", "z"),
        },
      );
    },
    {
      noData: true,
    },
  );
  const F = (t) => [`X, Y = np.meshgrid(${r(t.x)}, ${r(t.y)})`, `Z = np.array(${r(t.z)}, dtype=float)`];
  const Q = (t, color) => [
    ...t.y.map((a, n) => ({
      type: "scatter3d",
      mode: "lines",
      x: t.x,
      y: t.x.map(() => a),
      z: t.z[n],
      line: {
        color,
        width: 2,
      },
    })),
    ...t.x.map((a, n) => ({
      type: "scatter3d",
      mode: "lines",
      x: t.y.map(() => a),
      y: t.y,
      z: t.z.map((t) => t[n]),
      line: {
        color,
        width: 2,
      },
    })),
  ];
  const G = (t, e) =>
    Object.assign(
      {
        type: "surface",
        x: t.x,
        y: t.y,
        z: t.z,
        colorscale: window.HEATSCALE,
      },
      e,
    );
  const U = (t) => {
    const e = t.z.flat().filter((t) => t !== null);
    return [Math.min(...e), Math.max(...e)];
  };
  const K = (t, e, a, n, o) =>
    d(t, "surface", e, a, n, v, (t) => {
      const e = R(t);
      const a = o(e, t);
      return w(0, e.n.join(" – "), a.traces, [...fig, ...F(e), ...a.py], {
        legend: false,
        layout: g(...e.n),
      });
    });
  const W = (t) => {
    const [e, a] = U(t);
    return e - (a - e) * 0.3;
  };
  K("surfc", "Surface with contour below", "Mặt kèm đường mức đáy", "surface", (t) => ({
    traces: [
      G(t, {
        contours: {
          z: {
            show: true,
            usecolormap: true,
            project: {
              z: true,
            },
          },
        },
      }),
    ],
    py: [
      'ax.plot_surface(X, Y, Z, cmap="Blues")',
      `ax.contour(X, Y, Z, zdir="z", offset=${W(t)})`,
      `ax.set_zlim(${W(t)}, None)`,
    ],
  }));
  K("surfl", "Surface with lighting", "Mặt có chiếu sáng", "lighting", (t) => ({
    traces: [
      G(t, {
        colorscale: "Greys",
        lighting: {
          ambient: 0.4,
          diffuse: 0.9,
          specular: 0.6,
          roughness: 0.3,
        },
        lightposition: {
          x: 1000,
          y: 1000,
          z: 1000,
        },
      }),
    ],
    py: ['ax.plot_surface(X, Y, Z, cmap="gray", shade=True)'],
  }));
  K("mesh", "Mesh", "Lưới", "wireframe", (t, e) => {
    y(e, [...t.x, ...t.y], 160);
    return {
      traces: Q(t, e.color),
      py: ["ax.plot_wireframe(X, Y, Z)"],
    };
  });
  K("meshc", "Mesh with contour below", "Lưới kèm đường mức đáy", "wireframe", (t, e) => {
    y(e, [...t.x, ...t.y], 160);
    return {
      traces: [
        ...Q(t, e.color),
        G(t, {
          opacity: 0.05,
          showscale: false,
          contours: {
            z: {
              show: true,
              usecolormap: true,
              project: {
                z: true,
              },
            },
          },
        }),
      ],
      py: [
        "ax.plot_wireframe(X, Y, Z)",
        `ax.contour(X, Y, Z, zdir="z", offset=${W(t)})`,
        `ax.set_zlim(${W(t)}, None)`,
      ],
    };
  });
  K("meshz", "Mesh with curtain", "Lưới có rèm", "curtain", (t, e) => {
    y(e, [...t.x, ...t.y], 160);
    const a = U(t)[0];
    const n = t.y.length - 1;
    const o = t.x.length - 1;
    const r = [
      ...t.x.map((e, a) => [e, t.y[0], t.z[0][a]]),
      ...t.x.map((e, a) => [e, t.y[n], t.z[n][a]]),
      ...t.y.map((e, a) => [t.x[0], e, t.z[a][0]]),
      ...t.y.map((e, a) => [t.x[o], e, t.z[a][o]]),
    ];
    return {
      traces: [
        ...Q(t, e.color),
        {
          type: "scatter3d",
          mode: "lines",
          x: r.flatMap((t) => [t[0], t[0], null]),
          y: r.flatMap((t) => [t[1], t[1], null]),
          z: r.flatMap((t) => [a, t[2], null]),
          line: {
            color: e.color,
          },
        },
      ],
      py: [
        "ax.plot_wireframe(X, Y, Z)",
        ...r.map(
          (t) =>
            `ax.plot([${t[0]}, ${t[0]}], [${t[1]}, ${t[1]}], [${a}, ${t[2] === null ? a : t[2]}], color="C0", lw=0.5)`,
        ),
      ],
    };
  });
  K("waterfall", "Waterfall", "Thác nước", "waterfall", (t, e) => {
    y(e, t.y, 200);
    const a = U(t)[0];
    return {
      traces: t.y.map((e, n) => ({
        type: "scatter3d",
        mode: "lines",
        x: [t.x[0], ...t.x, t.x[t.x.length - 1]],
        y: Array(t.x.length + 2).fill(e),
        z: [a, ...t.z[n], a],
        line: {
          color: i[n % 8],
          width: 4,
        },
      })),
      py: ["for j in range(len(Y)):\n    ax.plot(X[j], Y[j], Z[j])"],
    };
  });
  K("ribbon", "Ribbon", "Dải băng", "ribbon", (t, e) => {
    y(e, t.x, 60);
    const a = (t.x[1] - t.x[0]) * 0.35;
    return {
      traces: t.x.map((e, n) => ({
        type: "surface",
        x: [e - a, e + a],
        y: t.y,
        z: t.z.map((t) => [t[n], t[n]]),
        showscale: false,
        colorscale: [
          [0, i[n % 8]],
          [1, i[n % 8]],
        ],
      })),
      py: [
        `for i in range(X.shape[1]):\n    ax.plot_surface(np.stack([X[:, i] - ${a}, X[:, i] + ${a}], 1), np.stack([Y[:, i]] * 2, 1), np.stack([Z[:, i]] * 2, 1))`,
      ],
    };
  });
  K("contour3", "3D contour", "Đường mức 3D", "contour3d", (t) => {
    const [start, end] = U(t);
    return {
      traces: [
        G(t, {
          hidesurface: true,
          showscale: false,
          contours: {
            z: {
              show: true,
              usecolormap: true,
              start,
              end,
              size: (end - start) / 12 || 1,
              width: 16,
            },
          },
        }),
      ],
      py: ["ax.contour(X, Y, Z, levels=12)"],
    };
  });
  d("pcolor", "surface", "Pseudocolor", "Màu giả (pcolor)", "pseudocolor", v, (t) => {
    const e = R(t);
    return w(
      0,
      e.n[2],
      [
        {
          type: "heatmap",
          x: e.x,
          y: e.y,
          z: e.z,
          colorscale: window.HEATSCALE,
        },
      ],
      [m, ...F(e), 'fig.colorbar(ax.pcolormesh(X, Y, Z, shading="auto"))'],
      {
        xTitle: e.n[0],
        yTitle: e.n[1],
      },
    );
  });
  d("contourline", "contour", "Contour lines", "Đường mức (chỉ đường)", "isoline", v, (t) => {
    const e = R(t);
    return w(
      0,
      e.n[2],
      [
        {
          type: "contour",
          x: e.x,
          y: e.y,
          z: e.z,
          contours: {
            coloring: "lines",
            showlabels: true,
          },
          line: {
            width: 2,
          },
          connectgaps: true,
        },
      ],
      [m, ...F(e), "ax.clabel(ax.contour(X, Y, Z, levels=12))"],
      {
        xTitle: e.n[0],
        yTitle: e.n[1],
      },
    );
  });
  const J = [
    text("f", "f(x, y) =", "f(x, y) =", "sin(x) + cos(y)"),
    num("a", "x, y from", "x, y từ", -5),
    num("b", "x, y to", "x, y đến", 5),
  ];
  const tt = (t, e, a, n, o, r, s) =>
    d(
      t,
      e,
      a,
      n,
      o,
      J,
      (t) => {
        const e = (function (t, e) {
          const a = H(t, "f", ["x", "y"]);
          const n = l(...I(t, "a", "b"), e);
          return {
            x: n,
            y: n,
            z: n.map((t) => n.map((e) => a.f(e, t))),
            py: [
              `x = np.linspace(${n[0]}, ${n[e - 1]}, ${e})`,
              "x, y = np.meshgrid(x, x)",
              `Z = ${a.py} * np.ones_like(x)`,
            ],
          };
        })(t, r);
        const a = s(e, t);
        return w(
          0,
          `${o}: ${t.v.f}`,
          a.traces,
          [...a.fig, ...e.py, ...a.py],
          Object.assign(
            {
              legend: false,
            },
            a.more,
          ),
        );
      },
      {
        noData: true,
      },
    );
  tt("fsurf", "surface", "Function surface", "Mặt của hàm số", "function", 60, (t) => ({
    traces: [G(t)],
    fig,
    py: ['ax.plot_surface(x, y, Z, cmap="Blues")'],
    more: {
      layout: g("x", "y", "z"),
    },
  }));
  tt("fmesh", "surface", "Function mesh", "Lưới của hàm số", "function", 30, (t, e) => ({
    traces: Q(t, e.color),
    fig,
    py: ["ax.plot_wireframe(x, y, Z)"],
    more: {
      layout: g("x", "y", "z"),
    },
  }));
  tt("fcontour", "contour", "Function contour", "Đường mức của hàm số", "function", 100, (t) => ({
    traces: [
      {
        type: "contour",
        x: t.x,
        y: t.y,
        z: t.z,
        contours: {
          coloring: "lines",
          showlabels: true,
        },
        line: {
          width: 2,
        },
      },
    ],
    fig: [m],
    py: ["ax.clabel(ax.contour(x, y, Z, levels=12))"],
  }));
  tt("fimplicit", "line", "Implicit curve f(x,y) = 0", "Đường ẩn f(x,y) = 0", "implicit", 200, (t, e) => ({
    traces: [
      {
        type: "contour",
        x: t.x,
        y: t.y,
        z: t.z,
        contours: {
          coloring: "lines",
          start: 0,
          end: 0,
          size: 1,
        },
        line: {
          color: e.color,
          width: 2,
        },
        colorscale: [
          [0, e.color],
          [1, e.color],
        ],
        showscale: false,
      },
    ],
    fig: [m],
    py: ["ax.contour(x, y, Z, levels=[0])", 'ax.set_aspect("equal")'],
  }));
  d(
    "fimplicit3",
    "surface",
    "Implicit surface f(x,y,z) = 0",
    "Mặt ẩn f(x,y,z) = 0",
    "implicit3d",
    [
      text("f", "f(x, y, z) =", "f(x, y, z) =", "x^2 + y^2 - z^2 - 1"),
      num("a", "from", "từ", -3),
      num("b", "to", "đến", 3),
    ],
    (t) => {
      const e = H(t, "f", ["x", "y", "z"]);
      const a = l(...I(t, "a", "b"), 35);
      const n = [];
      const o = [];
      const r = [];
      const value = [];
      for (const t of a) {
        for (const l of a) {
          for (const i of a) {
            n.push(t);
            o.push(l);
            r.push(i);
            value.push(e.f(t, l, i) ?? 1e30);
          }
        }
      }
      t.note(
        "The Python export draws the zero points as a cloud, not a smooth surface.",
        "Code Python vẽ các điểm gần 0 dạng đám điểm, không phải mặt trơn.",
      );
      return w(
        0,
        `f = ${t.v.f}`,
        [
          {
            type: "isosurface",
            x: n,
            y: o,
            z: r,
            value,
            isomin: 0,
            isomax: 0,
            surface: {
              count: 1,
            },
            caps: {
              x: {
                show: false,
              },
              y: {
                show: false,
              },
              z: {
                show: false,
              },
            },
            showscale: false,
            colorscale: [
              [0, t.color],
              [1, t.color],
            ],
          },
        ],
        [
          ...fig,
          `g = np.linspace(${a[0]}, ${a[34]}, 80)`,
          "x, y, z = np.meshgrid(g, g, g)",
          `v = ${e.py}`,
          "m = np.abs(v) < np.abs(np.diff(g))[0]",
          "ax.scatter(x[m], y[m], z[m], s=1)",
        ],
        {
          layout: g("x", "y", "z"),
        },
      );
    },
    {
      noData: true,
    },
  );
  const et = [...b, f("u", 2), f("v", 3)];
  function at(t, e, a, n, o) {
    const r = [];
    const s = [];
    t.forEach((t, l) => {
      const i = t + a[l] * o;
      const c = e[l] + n[l] * o;
      const m = Math.atan2(n[l], a[l]);
      const p = Math.hypot(a[l], n[l]) * o * 0.28;
      r.push(t, i, i - p * Math.cos(m - 0.45), i, i - p * Math.cos(m + 0.45), null);
      s.push(e[l], c, c - p * Math.sin(m - 0.45), c, c - p * Math.sin(m + 0.45), null);
    });
    return {
      x: r,
      y: s,
    };
  }
  d("quiver", "vector", "Quiver (arrows)", "Trường mũi tên", "arrows / vector", et, (t) => {
    const [e, a, n, o] = u(t, "x", "y", "u", "v");
    y(t, e, 3000);
    const s = Math.max(Math.max(...e) - Math.min(...e), Math.max(...a) - Math.min(...a)) || 1;
    const l = Math.max(...n.map((t, e) => Math.hypot(t, o[e]))) || 1;
    const i = at(e, a, n, o, s / Math.sqrt(e.length) / l);
    t.note("Arrow lengths are rescaled to fit.", "Độ dài mũi tên được co cho vừa hình.");
    return w(
      0,
      t.tr("Vector field", "Trường vectơ"),
      [
        {
          type: "scatter",
          mode: "lines",
          x: i.x,
          y: i.y,
          line: {
            color: t.color,
          },
        },
      ],
      [m, `ax.quiver(${r(e)}, ${r(a)}, ${r(n)}, ${r(o)})`],
      {
        legend: false,
        xTitle: x(t, "x")[0],
        yTitle: x(t, "y")[0],
      },
    );
  });
  d("feather", "vector", "Feather plot", "Biểu đồ lông chim", "feather", [f("u", 0), f("v", 1)], (t) => {
    const [e, a] = u(t, "u", "v");
    y(t, e, 1000);
    const n = e.map((t, e) => e + 1);
    const o = at(
      n,
      n.map(() => 0),
      e,
      a,
      1,
    );
    return w(
      0,
      t.tr("Feather plot", "Biểu đồ lông vũ"),
      [
        {
          type: "scatter",
          mode: "lines",
          x: o.x,
          y: o.y,
          line: {
            color: t.color,
          },
        },
      ],
      [
        m,
        `ax.quiver(${r(n)}, np.zeros(${n.length}), ${r(e)}, ${r(a)}, angles="xy", scale_units="xy", scale=1)`,
      ],
      {
        legend: false,
        layout: {
          yaxis: {
            scaleanchor: "x",
          },
        },
      },
    );
  });
  const nt = [...v, f("u", 3), f("v", 4), f("w", 5)];
  const ot = (t, e, a, n, o, s, l) =>
    d(t, e, a, n, o, nt, (t) => {
      const [e, a, n, i, c, m] = u(t, "x", "y", "z", "u", "v", "w");
      const h = x(t, "x", "y", "z");
      y(t, e, 20000);
      return w(
        0,
        o,
        [
          Object.assign(
            {
              x: e,
              y: a,
              z: n,
              u: i,
              v: c,
              w: m,
              colorscale: window.HEATSCALE,
            },
            s,
          ),
        ],
        [...fig, l(r(e), r(a), r(n), r(i), r(c), r(m))],
        {
          legend: false,
          layout: g(...h),
        },
      );
    });
  ot(
    "quiver3",
    "vector",
    "3D quiver",
    "Mũi tên 3D",
    "arrows3d",
    {
      type: "cone",
      sizemode: "scaled",
      sizeref: 0.8,
      anchor: "tail",
    },
    (...t) =>
      `ax.quiver(${t.join(", ")}, length=0.8 / (np.sqrt(sum(np.square(c) for c in (${t.slice(3).join(", ")},))).max() or 1))`,
  );
  ot(
    "coneplot",
    "volume",
    "Cone plot",
    "Biểu đồ hình nón",
    "cones",
    {
      type: "cone",
      sizemode: "scaled",
      sizeref: 0.8,
    },
    (...t) => `ax.quiver(${t.join(", ")}, length=0.5, normalize=True)`,
  );
  ot(
    "streamtube",
    "volume",
    "Stream tube",
    "Ống dòng",
    "streamtube",
    {
      type: "streamtube",
    },
    (...t) =>
      `ax.quiver(${t.join(", ")}, length=0.8 / (np.sqrt(sum(np.square(c) for c in (${t.slice(3).join(", ")},))).max() or 1))`,
  );
  d("streamline", "volume", "Streamlines (2-D field)", "Đường dòng (trường 2D)", "streamlines", et, (t) => {
    const [e, a, n, o] = u(t, "x", "y", "u", "v");
    const s = c(e).sort((t, e) => t - e);
    const i = c(a).sort((t, e) => t - e);
    const p = new Map(e.map((t, e) => [`${t};${a[e]}`, [n[e], o[e]]]));
    if (s.length < 2 || i.length < 2 || p.size < s.length * i.length) {
      t.fail(
        "Streamlines need U, V on a complete X × Y grid.",
        "Đường dòng cần U, V trên lưới X × Y đầy đủ.",
      );
    }
    const h = (t, e) => {
      let a = 0;
      while (a < t.length - 2 && t[a + 1] < e) {
        a++;
      }
      return [a, (e - t[a]) / (t[a + 1] - t[a])];
    };
    const x = (t, e) => {
      if (t < s[0] || t > s[s.length - 1] || e < i[0] || e > i[i.length - 1]) {
        return null;
      }
      const [a, n] = h(s, t);
      const [o, r] = h(i, e);
      const l = [
        p.get(`${s[a]};${i[o]}`),
        p.get(`${s[a + 1]};${i[o]}`),
        p.get(`${s[a]};${i[o + 1]}`),
        p.get(`${s[a + 1]};${i[o + 1]}`),
      ];
      const c = [(1 - n) * (1 - r), n * (1 - r), (1 - n) * r, n * r];
      const m = [0, 1].map((t) => l.reduce((e, a, n) => e + a[t] * c[n], 0));
      const u = Math.hypot(...m);
      if (u > 1e-12) {
        return [m[0] / u, m[1] / u];
      } else {
        return null;
      }
    };
    const y = Math.min(s[s.length - 1] - s[0], i[i.length - 1] - i[0]) / 150;
    const g = [];
    const d = [];
    for (const t of l(s[0], s[s.length - 1], 9)) {
      for (const e of l(i[0], i[i.length - 1], 7)) {
        for (const a of [1, -1]) {
          let n = t;
          let o = e;
          for (let t = 0; t < 120; t++) {
            g.push(n);
            d.push(o);
            const t = x(n, o);
            if (!t) {
              break;
            }
            const e = x(n + (a * y * t[0]) / 2, o + (a * y * t[1]) / 2);
            if (!e) {
              break;
            }
            n += a * y * e[0];
            o += a * y * e[1];
          }
          g.push(null);
          d.push(null);
        }
      }
    }
    return w(
      0,
      t.tr("Streamlines", "Đường dòng"),
      [
        {
          type: "scatter",
          mode: "lines",
          x: g,
          y: d,
          line: {
            color: t.color,
            width: 1,
          },
        },
      ],
      [
        m,
        `ax.streamplot(np.array(${r(s)}), np.array(${r(i)}), np.array(${r(i.map((t) => s.map((e) => p.get(`${e};${t}`)[0])))}), np.array(${r(i.map((t) => s.map((e) => p.get(`${e};${t}`)[1])))}))`,
      ],
      {
        legend: false,
      },
    );
  });
  d(
    "slice",
    "volume",
    "Volume slices",
    "Lát cắt khối",
    "slice",
    [...v, $("v", "Value column", "Cột giá trị", 3)],
    (t) => {
      const [e, a, n, o] = u(t, "x", "y", "z", "v");
      const s = x(t, "x", "y", "z");
      const l = [e, a, n].map((t) => c(t).sort((t, e) => t - e));
      if (
        l.some((t) => t.length < 2) ||
        e.length !== l[0].length * l[1].length * l[2].length ||
        e.length > 60000
      ) {
        t.fail("Needs a complete X × Y × Z grid.", "Cần lưới X × Y × Z đầy đủ.");
      }
      const i = e.map((t, e) => e).sort((t, o) => e[t] - e[o] || a[t] - a[o] || n[t] - n[o]);
      const m = (t) => t[Math.floor(t.length / 2)];
      const h = (t) => i.map((e) => t[e]);
      return w(
        0,
        x(t, "v")[0],
        [
          {
            type: "volume",
            x: h(e),
            y: h(a),
            z: h(n),
            value: h(o),
            isomin: Math.min(...o),
            isomax: Math.max(...o),
            surface: {
              show: false,
            },
            caps: {
              x: {
                show: false,
              },
              y: {
                show: false,
              },
              z: {
                show: false,
              },
            },
            slices: {
              x: {
                show: true,
                locations: [m(l[0])],
              },
              y: {
                show: true,
                locations: [m(l[1])],
              },
              z: {
                show: true,
                locations: [m(l[2])],
              },
            },
            colorscale: window.HEATSCALE,
          },
        ],
        [...fig, `ax.scatter(${r(e)}, ${r(a)}, ${r(n)}, c=${r(o)})`],
        {
          legend: false,
          layout: g(...s),
        },
      );
    },
  );
  d("imagesc", "other", "Matrix as image", "Ma trận dạng ảnh", "image", T, (t) => {
    const e = j(t, 200);
    return w(
      0,
      t.tr("Matrix as image", "Ma trận dạng ảnh"),
      [
        {
          type: "heatmap",
          z: e.rows,
          colorscale: window.HEATSCALE,
        },
      ],
      [m, `fig.colorbar(ax.imshow(np.array(${r(e.rows)}), aspect="auto"))`],
      {
        layout: {
          yaxis: {
            autorange: "reversed",
          },
        },
        xTitle: t.tr("Column", "Cột"),
        yTitle: t.tr("Row", "Dòng"),
      },
    );
  });
  let rt = null;
  const st = (t, e, a, n, o) =>
    d(t, "other", e, a, n, o ? v : b, (t) => {
      const e = u(t, ...(o ? ["x", "y", "z"] : ["x", "y"]));
      const [a, n, s] = e;
      const l = x(t, ...(o ? ["x", "y", "z"] : ["x", "y"]));
      const i = (t) => {
        const e = Math.min(...t);
        const a = Math.max(...t);
        const n = (a - e) * 0.05 || 1;
        return [e - n, a + n];
      };
      const type = o ? "scatter3d" : "scatter";
      const h = Object.assign(
        {
          type,
          mode: "lines",
          x: a.slice(),
          y: n.slice(),
          line: {
            color: t.color,
            width: 3,
          },
        },
        o
          ? {
              z: s.slice(),
            }
          : {},
      );
      t.note(
        "Change any option to replay. The exported image shows the whole path.",
        "Đổi một tuỳ chọn để chạy lại. Ảnh xuất ra là cả đường.",
      );
      return w(
        0,
        l.join(" – "),
        [h],
        o ? [...fig, `ax.plot(${r(a)}, ${r(n)}, ${r(s)})`] : [m, `ax.plot(${r(a)}, ${r(n)})`],
        {
          layout: o
            ? {
                scene: {
                  xaxis: {
                    range: i(a),
                  },
                  yaxis: {
                    range: i(n),
                  },
                  zaxis: {
                    range: i(s),
                  },
                },
              }
            : {
                xaxis: {
                  range: i(a),
                },
                yaxis: {
                  range: i(n),
                },
              },
          after: (t) =>
            (function (t, e, a) {
              clearInterval(rt);
              let n = 2;
              const o = e.x.length;
              const r = Math.max(1, Math.ceil(o / 120));
              const s = t.data;
              rt = setInterval(() => {
                if (t.data !== s) {
                  return clearInterval(rt);
                }
                n = Math.min(o, n + r);
                const l = {
                  x: [e.x.slice(0, n)],
                  y: [e.y.slice(0, n)],
                };
                if (a === "scatter3d") {
                  l.z = [e.z.slice(0, n)];
                }
                window.Plotly.restyle(t, l, [0]);
                if (n >= o) {
                  clearInterval(rt);
                }
              }, 30);
            })(
              t,
              {
                x: a,
                y: n,
                z: s,
              },
              type,
            ),
        },
      );
    });
  st("comet", "Comet / animated line", "Sao chổi / đường động", "animated", false);
  st("comet3", "3D comet", "Sao chổi 3D", "animated3d", true);
})();
