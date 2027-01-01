/* Process capability report (Cp, Cpk, Pp, Ppk, PPM). */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text, sel } = Extra;
  const i = (n) => n.reduce((n, t) => n + t, 0);
  const h = (n) => i(n) / n.length;
  const p = [0, 0, 1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078];
  function within(n, r, l) {
    if (r === 1) {
      return Core.imr(n).sigma;
    }
    if (l !== "rbar") {
      return Spc.pooledSigma(n, r);
    }
    const o = Math.floor(n.length / r);
    const a = Array.from(
      {
        length: o,
      },
      (t, e) => n.slice(e * r, (e + 1) * r),
    );
    return h(a.map((n) => Math.max(...n) - Math.min(...n))) / p[r];
  }
  function indices(n, t, e, r) {
    const lower = e === null ? null : (n - e) / (t * 3);
    const upper = r === null ? null : (r - n) / (t * 3);
    const a = [lower, upper].filter((n) => n !== null);
    return {
      both: e !== null && r !== null ? (r - e) / (t * 6) : null,
      lower,
      upper,
      k: a.length ? Math.min(...a) : null,
    };
  }
  Extra.cap = {
    within,
    indices,
  };
  Extra.add("capreport", {
    group: "spc",
    name: [
      "Process capability report (Cp, Cpk, Pp, Ppk, PPM)",
      "Báo cáo năng lực quá trình (Cp, Cpk, Pp, Ppk, PPM)",
    ],
    fn: "capability cpk ppk monthly report normal",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thứ tự thời gian)"),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      text("target", "Target (may be empty)", "Đích, target (có thể trống)", ""),
      num("n", "Subgroup size (1 = individuals)", "Cỡ nhóm con (1 = đo đơn)", 1),
      sel("how", "Within-subgroup σ (size 2 or more)", "σ trong nhóm (cỡ nhóm từ 2)", [
        ["pooled", "Pooled standard deviation", "Độ lệch chuẩn gộp"],
        ["rbar", "R-bar / d2", "R trung bình / d2"],
      ]),
      num("need", "Required Cpk", "Cpk yêu cầu", 1.33),
    ],
    draw(n) {
      const r = n.fmt;
      const l = (t, e) => {
        const r = String(n.v[t]).trim().replace(",", ".");
        if (!r) {
          return null;
        }
        const l = Number(r);
        if (!Number.isFinite(l)) {
          n.fail(`${e} is not a number.`, `${e} không phải là số.`);
        }
        return l;
      };
      const o = l("lsl", "LSL");
      const a = l("usl", "USL");
      const p = l("target", "Target");
      const u = Number(String(n.v.n).trim() || 1);
      const g = n.v.how;
      const m = n.n("need");
      if (o !== null && a !== null && o >= a) {
        n.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      if (!Number.isInteger(u) || !(u >= 1) || !(u <= 50)) {
        n.fail(
          "Subgroup size must be a whole number from 1 to 50.",
          "Cỡ nhóm con phải là số nguyên từ 1 đến 50.",
        );
      }
      if (g === "rbar" && u > 10) {
        n.fail(
          "R-bar / d2 is for subgroups of 2 to 10; choose the pooled standard deviation.",
          "R trung bình / d2 chỉ dùng cho nhóm 2 đến 10; hãy chọn độ lệch chuẩn gộp.",
        );
      }
      if (!(m > 0)) {
        n.fail("Required Cpk must be positive.", "Cpk yêu cầu phải là số dương.");
      }
      const d = n.num(n.v.c);
      while (d.length && d[d.length - 1] === null) {
        d.pop();
      }
      const f = d.indexOf(null);
      if (u > 1 && f >= 0) {
        n.fail(
          `Data row ${f + 1} is empty or not a number; subgroups follow row order.`,
          `Dòng dữ liệu ${f + 1} trống hoặc không phải số; nhóm con chia theo thứ tự dòng.`,
        );
      }
      const b = d.filter((n) => n !== null);
      const y = b.length;
      if (y < 8 || y < u * 2 || new Set(b).size < 2) {
        n.fail(
          "Needs at least 8 values that are not all equal, and 2 full subgroups.",
          "Cần ít nhất 8 giá trị không bằng nhau hết, và đủ 2 nhóm con.",
        );
      }
      if (d.length > y) {
        n.note(d.length - y + " empty cells skipped.", `Bỏ qua ${d.length - y} ô trống.`);
      }
      if (y % u) {
        n.note(
          `The last ${y % u} values do not fill a subgroup: used for the mean and overall σ, not for the within σ.`,
          (y % u) +
            " số cuối không đủ một nhóm: vẫn tính vào trung bình và σ toàn bộ, không tính vào σ trong nhóm.",
        );
      }
      const x = h(b);
      const k = ((n) => {
        const t = h(n);
        return Math.sqrt(i(n.map((n) => (n - t) ** 2)) / (n.length - 1));
      })(b);
      const C = within(b, u, g);
      if (!(C > 0)) {
        n.fail("No variation within subgroups.", "Trong nhóm con không có biến động.");
      }
      const w = o !== null || a !== null;
      const $ = indices(x, C, o, a);
      const P = indices(x, k, o, a);
      const v = (n) => (n === null ? "—" : n.toFixed(2));
      const S = (n) =>
        n === null ? "—" : n >= 100 ? Math.round(n).toLocaleString("en-US").replace(/,/g, " ") : n.toFixed(2);
      const L =
        p !== null && o !== null && a !== null
          ? (a - o) / (Math.sqrt(i(b.map((n) => (n - p) ** 2)) / y) * 6)
          : null;
      const M = (n) => (b.filter(n).length * 1000000) / y;
      const N = [
        [
          "< LSL",
          o === null ? null : M((n) => n < o),
          o === null ? null : Spc.ppm(x, C, o, null),
          o === null ? null : Spc.ppm(x, k, o, null),
        ],
        [
          "> USL",
          a === null ? null : M((n) => n > a),
          a === null ? null : Spc.ppm(x, C, null, a),
          a === null ? null : Spc.ppm(x, k, null, a),
        ],
      ];
      N.push([n.tr("Total", "Tổng"), ...[1, 2, 3].map((n) => (w ? (N[0][n] ?? 0) + (N[1][n] ?? 0) : null))]);
      const T = Spc.andersonDarling(b);
      const q = T ? (T.p < 0.005 ? "< 0.005" : T.p.toFixed(3)) : "—";
      const z = Core.imr(b);
      const U = u === 1 ? new Set(z.out.concat(z.mrOut)).size : 0;
      const A = $.k === null ? null : Spc.cpkInterval($.k, y);
      const O = w && $.k >= m;
      n.stat("N / mean", "N / trung bình", `${y} / ${r(x)}`);
      n.stat("σ within / σ overall", "σ trong nhóm / σ toàn bộ", `${r(C)} / ${r(k)}`);
      if (w) {
        n.stat("Cp / Cpk (within)", "Cp / Cpk (trong nhóm)", `${v($.both)} / ${v($.k)}`);
        n.stat("Pp / Ppk (overall)", "Pp / Ppk (toàn bộ)", `${v(P.both)} / ${v(P.k)}`);
        n.stat("Cpk 95% interval", "Khoảng tin cậy 95% của Cpk", `${v(A[0])} … ${v(A[1])}`);
        if (L !== null) {
          n.stat("Cpm", "Cpm", v(L));
        }
        n.stat(
          "PPM observed / within / overall",
          "PPM quan sát / trong nhóm / toàn bộ",
          N[2].slice(1).map(S).join(" / "),
        );
        n.stat(
          "Conclusion",
          "Kết luận",
          O
            ? n.tr(`Cpk ≥ ${m}: capable`, `Cpk ≥ ${m}: đạt`)
            : n.tr(`Cpk < ${m}: not capable`, `Cpk < ${m}: chưa đạt`),
        );
      } else {
        n.note(
          "Enter LSL and/or USL on the left to get Cp, Cpk, Pp, Ppk and PPM.",
          "Hãy nhập LSL và/hoặc USL ở khung bên trái để có Cp, Cpk, Pp, Ppk và PPM.",
        );
      }
      n.stat("Anderson-Darling p", "Giá trị p Anderson-Darling", q);
      if (U) {
        n.note(
          `${U} of ${y} points are outside the I-MR control limits (data in time order): find the cause before using Cp/Cpk.`,
          `${U} trên ${y} điểm nằm ngoài giới hạn kiểm soát I-MR (dữ liệu theo thời gian): tìm nguyên nhân trước khi dùng Cp/Cpk.`,
        );
      }
      if (T && T.p < 0.05) {
        n.note(
          "Data do not look normal: Cp/Cpk and PPM may mislead. Consider the Box-Cox or Johnson type.",
          "Dữ liệu không giống phân bố chuẩn: Cp/Cpk và PPM có thể sai lệch. Cân nhắc loại Box-Cox hoặc Johnson.",
        );
      }
      if (y < 100) {
        n.note(
          "Fewer than 100 values: the indices are uncertain, see the 95% interval.",
          "Dưới 100 dữ liệu: chỉ số còn dao động nhiều, hãy xem khoảng tin cậy 95%.",
        );
      }
      const D = w && Spc.coarse(b, o, a);
      if (D) {
        n.note(...D);
      }
      const E = Math.min(...b);
      const R = Math.max(...b);
      const B = Math.max(8, Math.min(30, Math.ceil(Math.sqrt(y)) + 2));
      const width = (R - E) / B;
      const I = Array(B).fill(0);
      b.forEach((n) => I[Math.min(B - 1, Math.floor((n - E) / width))]++);
      const W = Math.min(E, x - k * 3.6, o ?? Infinity, p ?? Infinity);
      const J = Math.max(R, x + k * 3.6, a ?? -Infinity, p ?? -Infinity);
      const K = (J - W) * 0.08;
      const j = Array.from(
        {
          length: 161,
        },
        (n, t) => W - K + ((J - W + K * 2) * t) / 160,
      );
      const H = (n) =>
        j.map((t) => (y * width * Math.exp(-((t - x) ** 2) / (n * 2 * n))) / (n * Math.sqrt(Math.PI * 2)));
      const _ = Math.max(...I, ...H(Math.min(C, k)));
      const G = 0.655;
      const Q = w ? 0.33 : 0.08;
      const traces = [
        {
          type: "bar",
          x: I.map((n, t) => E + width * (t + 0.5)),
          y: I,
          width,
          marker: {
            color: "#C2E6FF",
            line: {
              color: "#7784B1",
              width: 1,
            },
          },
          name: n.tr("Data", "Dữ liệu"),
        },
        {
          type: "scatter",
          mode: "lines",
          x: j,
          y: H(C),
          line: {
            color: "#CF272D",
            width: 2.5,
          },
          name: n.tr("Within", "Trong nhóm"),
        },
        {
          type: "scatter",
          mode: "lines",
          x: j,
          y: H(k),
          line: {
            color: "#1C1C1C",
            width: 2,
            dash: "dash",
          },
          name: n.tr("Overall", "Toàn bộ"),
        },
      ];
      const X = [
        ["LSL", o, "#CF272D"],
        [n.tr("Target", "Đích"), p, "#15803D"],
        ["USL", a, "#CF272D"],
      ].filter((n) => n[1] !== null);
      const shapes = X.map(([, n, color]) => ({
        type: "line",
        x0: n,
        x1: n,
        yref: "y",
        y0: 0,
        y1: _ * 1.12,
        line: {
          color,
          width: 2,
          dash: "dashdot",
        },
      }));
      const annotations = X.map(([n, t, color]) => ({
        x: t,
        y: _ * 1.12,
        yanchor: "bottom",
        showarrow: false,
        text: `${n} ${r(t)}`,
        font: {
          size: 12,
          color,
          weight: 700,
        },
      }));
      const nn = (n) => n / 560;
      const tn = (n, t, e, r, l, o) => {
        const a = 30 + l.length * 21 + 6;
        shapes.push(
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0: n,
            x1: t,
            y0: e - nn(a),
            y1: e,
            fillcolor: "#F5F5F5",
            line: {
              color: "#CFCFCF",
              width: 1,
            },
            layer: "below",
          },
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0: n,
            x1: t,
            y0: e - nn(26),
            y1: e,
            fillcolor: o || "#E6E6E6",
            line: {
              width: 0,
            },
            layer: "below",
          },
        );
        const i = (n, t, e, xanchor, l) =>
          annotations.push(
            Object.assign(
              {
                xref: "paper",
                yref: "paper",
                x: n,
                y: t,
                xanchor,
                yanchor: "middle",
                showarrow: false,
                text: e,
                font: {
                  size: 13,
                  color: "#1C1C1C",
                },
              },
              l,
            ),
          );
        i(n + 0.008, e - nn(13), r, "left", {
          font: {
            size: o ? 12 : 13,
            color: o ? "#fff" : "#1C1C1C",
            weight: 700,
          },
        });
        l.forEach(([r, l, o], a) => {
          const h = e - nn(39 + a * 21);
          i(n + 0.008, h, r, "left");
          i(
            t - 0.008,
            h,
            l,
            "right",
            o
              ? {
                  font: {
                    size: 15,
                    color: "#1C1C1C",
                    weight: 700,
                  },
                }
              : {},
          );
        });
        return e - nn(a + 8);
      };
      const en = (n) =>
        String(n)
          .replace(/\u2063/g, " · ")
          .replace(/\u2064/g, "");
      let rn = 1;
      rn = tn(
        0.675,
        1,
        rn,
        w
          ? `Cpk ${O ? "≥" : "<"} ${m}: ${en(O ? n.tr("CAPABLE", "ĐẠT") : n.tr("NOT CAPABLE", "CHƯA ĐẠT"))}`
          : en(n.tr("Enter LSL / USL", "Nhập LSL / USL")),
        [
          [n.tr("Values N", "Số giá trị"), String(y)],
          [n.tr("Mean", "Trung bình"), r(x)],
          [n.tr("σ within", "σ trong nhóm"), r(C)],
          [n.tr("σ overall", "σ toàn bộ"), r(k)],
          [n.tr("Subgroup size", "Cỡ nhóm"), String(u)],
          ["Anderson-Darling p", q],
        ],
        w ? (O ? "#15803D" : "#CF272D") : "#545454",
      );
      if (w) {
        rn = tn(0.675, 1, rn, n.tr("Within (short term)", "Trong nhóm"), [
          ["Cp", v($.both), true],
          ["Cpk", v($.k), true],
          ["CPL / CPU", `${v($.lower)} / ${v($.upper)}`],
          [n.tr("Cpk 95% CI", "Cpk, KTC 95%"), `${v(A[0])} … ${v(A[1])}`],
        ]);
        tn(0.675, 1, rn, n.tr("Overall (long term)", "Toàn bộ"), [
          ["Pp", v(P.both), true],
          ["Ppk", v(P.k), true],
          ["PPL / PPU", `${v(P.lower)} / ${v(P.upper)}`],
          ["Cpm", v(L)],
        ]);
        const t = 0.19;
        const e = [0.012, 0.5, 0.75, 0.985].map((n) => n * G);
        const r = (n, t, r) =>
          t.forEach((t, l) =>
            annotations.push({
              xref: "paper",
              yref: "paper",
              x: e[l],
              y: n,
              xanchor: l ? "right" : "left",
              yanchor: "middle",
              showarrow: false,
              text: t,
              font: {
                size: 13,
                color: "#1C1C1C",
                weight: r ? 700 : 400,
              },
            }),
          );
        shapes.push(
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0: 0,
            x1: G,
            y0: t - nn(95),
            y1: t,
            fillcolor: "#F5F5F5",
            line: {
              color: "#CFCFCF",
              width: 1,
            },
            layer: "below",
          },
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0: 0,
            x1: G,
            y0: t - nn(26),
            y1: t,
            fillcolor: "#E6E6E6",
            line: {
              width: 0,
            },
            layer: "below",
          },
        );
        r(
          t - nn(13),
          ["PPM", n.tr("Observed", "Quan sát"), n.tr("Within", "Trong nhóm"), n.tr("Overall", "Toàn bộ")],
          true,
        );
        N.forEach((n, e) => r(t - nn(39 + e * 21), [n[0], ...n.slice(1).map(S)], e === 2));
      }
      const ln = JSON.stringify;
      return {
        traces,
        title: `${n.tr("Process capability", "Năng lực quá trình")}: ${n.head[n.v.c]}`,
        legend: true,
        xTitle: n.head[n.v.c],
        yTitle: n.tr("Frequency", "Số lần"),
        layout: {
          height: 690,
          meta: "report",
          margin: {
            t: 90,
            r: 20,
            b: 40,
            l: 60,
          },
          bargap: 0,
          showlegend: true,
          legend: {
            orientation: "h",
            x: 0,
            y: 1.005,
            xanchor: "left",
            yanchor: "bottom",
            font: {
              size: 12,
            },
          },
          xaxis: {
            domain: [0, G],
            range: [j[0], j[160]],
            zeroline: false,
          },
          yaxis: {
            domain: [Q, 1],
            range: [0, _ * 1.32],
            zeroline: false,
          },
          shapes,
          annotations,
        },
        py: [
          `x = np.array(${ln(b)})`,
          `lsl, usl, mean, within, overall = ${o ?? "None"}, ${a ?? "None"}, ${x}, ${C}, ${k}`,
          "fig, ax = plt.subplots(figsize=(10, 5.5))",
          `count, edges, _ = ax.hist(x, bins=${B}, color="#C2E6FF", edgecolor="#7784B1")`,
          `grid = np.linspace(${j[0]}, ${j[160]}, 300)`,
          'for s, c, ls, name in [(within, "red", "-", "Within"), (overall, "black", "--", "Overall")]:',
          "    ax.plot(grid, len(x) * (edges[1] - edges[0]) * np.exp(-(grid - mean) ** 2 / (2 * s * s)) / (s * np.sqrt(2 * np.pi)), color=c, ls=ls, label=name)",
          ...X.map((n) => `ax.axvline(${n[1]}, color="${n[2]}", ls="-.")`),
          ...(w
            ? [
                "k = lambda s: min(q for q in [(usl - mean) / (3 * s) if usl is not None else None, (mean - lsl) / (3 * s) if lsl is not None else None] if q is not None)",
                'ax.text(0.98, 0.97, f"Cpk = {k(within):.2f}\\nPpk = {k(overall):.2f}", transform=ax.transAxes, ha="right", va="top")',
              ]
            : []),
          "ax.legend()",
          `ax.set_title(${ln(`Process capability: ${n.head[n.v.c]}`)})`,
        ],
      };
    },
  });
})();
