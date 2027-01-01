/* Logistic regression, general ANOVA, nested gauge study, mixture designs. */
(function () {
  "use strict";

  const Extra = window.Extra;
  window.Dist;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, sel, text, py: r } = Extra;
  const l = Extra.stats.util;
  const { sum, mean, ssq, variance, invert, fTail, tail, tCdf, pText, number, conf, CONF, tablePy, add } = l;
  const M = (t, e) => sum(t.map((t, a) => t * e[a]));
  function lsq(t, e) {
    const inv = invert(t.map((e) => t.map((t) => M(e, t))));
    if (!inv) {
      return null;
    }
    const n = t.map((t) => M(t, e));
    const beta = inv.map((t) => M(t, n));
    const fitted = e.map((e, a) => sum(beta.map((e, n) => e * t[n][a])));
    return {
      beta,
      inv,
      fitted,
      sse: sum(e.map((t, e) => (t - fitted[e]) ** 2)),
    };
  }
  function logistic(t, a) {
    const n = t.length;
    const s = a.map(mean);
    const i = a.map((t) => Math.sqrt(variance(t)));
    if (i.some((t) => !(t > 0))) {
      return null;
    }
    const o = [t.map(() => 1), ...a.map((t, e) => t.map((t) => (t - s[e]) / i[e]))];
    let r = o.map(() => 0);
    let l = null;
    let p = [];
    for (let e = 0; e < 60; e++) {
      p = t.map((t, e) => 1 / (1 + Math.exp(-sum(r.map((t, a) => t * o[a][e])))));
      const e = p.map((t) => t * (1 - t));
      l = invert(o.map((t) => o.map((a) => sum(t.map((t, n) => t * e[n] * a[n])))));
      if (!l) {
        return null;
      }
      const a = o.map((e) => sum(e.map((e, a) => e * (t[a] - p[a]))));
      const n = l.map((t) => M(t, a));
      r = r.map((t, e) => t + n[e]);
      if (r.some((t) => Math.abs(t) > 30)) {
        return {
          separated: true,
        };
      }
      if (Math.max(...n.map(Math.abs)) < 1e-10) {
        break;
      }
    }
    p = t.map((t, e) => 1 / (1 + Math.exp(-((t) => sum(r.map((e, a) => e * o[a][t])))(e))));
    const u = sum(t.map((t, e) => Math.log(Math.max(1e-300, t ? p[e] : 1 - p[e]))));
    const f = sum(t);
    const d = f * Math.log(f / n) + (n - f) * Math.log(1 - f / n);
    const y = r.map((t, e) =>
      r.map((t, a) => (e === 0 ? (a === 0 ? 1 : -s[a - 1] / i[a - 1]) : e === a ? 1 / i[e - 1] : 0)),
    );
    const coef = y.map((t) => M(t, r));
    const $ = y.map((t) =>
      Math.sqrt(
        M(
          t,
          l.map((e) => M(e, t)),
        ),
      ),
    );
    return {
      coef,
      se: $,
      z: coef.map((t, e) => t / $[e]),
      p: coef.map((t, a) => (1 - Spc.normCdf(Math.abs(t / $[a]))) * 2),
      fitted: p,
      ll: u,
      r2: 1 - u / d,
      aic: u * -2 + r.length * 2,
      g: (u - d) * 2,
    };
  }
  function glm(t, e, a) {
    const n = e.map((t) => {
      const e = [...new Set(t)];
      return e.slice(0, -1).map((a) => t.map((t) => (t === a ? 1 : t === e[e.length - 1] ? -1 : 0)));
    });
    if (n.some((t) => !t.length)) {
      return null;
    }
    const s = n.map((cols, e) => ({
      set: [e],
      cols,
    }));
    if (a) {
      for (let t = 0; t < e.length; t++) {
        for (let a = t + 1; a < e.length; a++) {
          s.push({
            set: [t, a],
            cols: n[t].flatMap((t) => n[a].map((e) => t.map((t, a) => t * e[a]))),
          });
        }
      }
    }
    const i = t.map(() => 1);
    const o = [i, ...s.flatMap((t) => t.cols)];
    if (t.length - o.length < 1) {
      return null;
    }
    const r = lsq(o, t);
    if (!r) {
      return null;
    }
    const dfE = t.length - o.length;
    const mse = r.sse / dfE;
    return {
      dfE,
      sse: r.sse,
      mse,
      total: ssq(t),
      r2: 1 - r.sse / ssq(t),
      terms: s.map((e) => {
        const a = lsq([i, ...s.filter((t) => t !== e).flatMap((t) => t.cols)], t).sse - r.sse;
        const n = e.cols.length;
        const o = a / n / mse;
        return {
          set: e.set,
          df: n,
          ss: a,
          ms: a / n,
          f: o,
          p: fTail(o, n, dfE),
        };
      }),
      resid: t.map((t, e) => t - r.fitted[e]),
      fitted: r.fitted,
    };
  }
  function gageNested(t, e, a) {
    const n = new Map();
    t.forEach((t, s) => {
      if (!n.has(e[s])) {
        n.set(e[s], new Map());
      }
      const i = n.get(e[s]);
      if (!i.has(a[s])) {
        i.set(a[s], []);
      }
      i.get(a[s]).push(t);
    });
    const s = n.size;
    const i = [...n.values()].map((t) => t.size);
    const o = i[0];
    const r = [...n.values()].flatMap((t) => [...t.values()]);
    const l = r[0].length;
    if (s < 2 || o < 2 || l < 2 || i.some((t) => t !== o) || r.some((t) => t.length !== l)) {
      return null;
    }
    const m = mean(t);
    const ssO = sum([...n.values()].map((t) => o * l * (mean([...t.values()].flat()) - m) ** 2));
    const ssP = sum(
      [...n.values()].map((t) => {
        const e = mean([...t.values()].flat());
        return sum([...t.values()].map((t) => l * (mean(t) - e) ** 2));
      }),
    );
    const ssE = sum(r.map(ssq));
    const dfO = s - 1;
    const dfP = s * (o - 1);
    const dfE = s * o * (l - 1);
    const msO = ssO / dfO;
    const msP = ssP / dfP;
    const msE = ssE / dfE;
    const repeat = msE;
    const partVar = Math.max(0, (msP - msE) / l);
    const reprod = Math.max(0, (msO - msP) / (o * l));
    const grr = repeat + reprod;
    return {
      o: s,
      p: o,
      r: l,
      ssO,
      ssP,
      ssE,
      dfO,
      dfP,
      dfE,
      msO,
      msP,
      msE,
      repeat,
      reprod,
      partVar,
      grr,
      total: grr + partVar,
      ndc: grr > 0 ? Math.max(1, Math.floor(Math.sqrt(partVar / grr) * 1.41)) : null,
    };
  }
  function fleiss(t) {
    const e = t.length;
    const a = sum(t[0]);
    const n = t[0].length;
    const s = Array.from(
      {
        length: n,
      },
      (n, s) => sum(t.map((t) => t[s])) / (e * a),
    );
    const i = mean(t.map((t) => (sum(t.map((t) => t * t)) - a) / (a * (a - 1))));
    const o = sum(s.map((t) => t * t));
    if (o < 1) {
      return (i - o) / (1 - o);
    } else {
      return 1;
    }
  }
  function cohen(t, e) {
    const a = [...new Set([...t, ...e])];
    const n = t.length;
    const s = t.filter((t, a) => t === e[a]).length / n;
    const i = sum(
      a.map((a) => (t.filter((t) => t === a).length / n) * (e.filter((t) => t === a).length / n)),
    );
    if (i < 1) {
      return (s - i) / (1 - i);
    } else {
      return 1;
    }
  }
  function gpdPwm(t) {
    const e = t.slice().sort((t, e) => t - e);
    const a = e.length;
    const n = mean(e);
    const s = mean(e.map((t, e) => t * (1 - (e + 0.65) / a)));
    return {
      shape: -(n / (n - s * 2) - 2),
      scale: (n * 2 * s) / (n - s * 2),
    };
  }
  Extra.kappa = {
    fleiss,
    cohen,
  };
  const q = (t, e) =>
    Math.abs(e.shape) < 1e-9
      ? 1 - Math.exp(-t / e.scale)
      : 1 - Math.pow(Math.max(0, 1 + (e.shape * t) / e.scale), -1 / e.shape);
  function simplex(t, e) {
    const a = [];
    const n = (s, i) => {
      if (i.length !== t - 1) {
        for (let t = s; t >= 0; t--) {
          n(s - t, [...i, t]);
        }
      } else {
        a.push([...i, s].map((t) => t / e));
      }
    };
    n(e, []);
    if (!a.some((e) => e.every((e) => Math.abs(e - 1 / t) < 1e-9))) {
      a.push(Array(t).fill(1 / t));
    }
    return a;
  }
  function scheffe(t, e) {
    const a = e.length;
    const names = e.map((t, e) => [e]);
    for (let t = 0; t < a; t++) {
      for (let e = t + 1; e < a; e++) {
        names.push([t, e]);
      }
    }
    const s = names.map((a) => t.map((t, n) => a.reduce((t, a) => t * e[a][n], 1)));
    if (t.length <= names.length) {
      return null;
    }
    const i = lsq(s, t);
    if (!i) {
      return null;
    }
    if (!(ssq(t) > 0)) {
      return null;
    }
    const o = i.sse / (t.length - names.length);
    const r = i.inv.map((t, e) => Math.sqrt(o * t[e]));
    return {
      names,
      coef: i.beta,
      se: r,
      s: Math.sqrt(o),
      r2: 1 - i.sse / ssq(t),
      at: (t) => sum(names.map((e, a) => i.beta[a] * e.reduce((e, a) => e * t[a], 1))),
    };
  }
  const desire = (t, e) => {
    const a = (t) => Math.max(0, Math.min(1, t));
    if (e.goal === "max") {
      return a((t - e.lo) / (e.hi - e.lo));
    } else if (e.goal === "min") {
      return a((e.hi - t) / (e.hi - e.lo));
    } else if (t <= e.target) {
      return a((t - e.lo) / (e.target - e.lo));
    } else {
      return a((e.hi - t) / (e.hi - e.target));
    }
  };
  Object.assign(Extra.stats, {
    lsq,
    logistic,
    glm,
    gageNested,
    fleiss,
    cohen,
    gpdPwm,
    simplex,
    scheffe,
    desire,
  });
  const z = (t, e, a = []) => {
    const n = e.map((e) => t.num(e));
    const s = a.map((e) => t.text(e));
    const i = (n[0] || s[0]).length;
    const o = Array.from(
      {
        length: i,
      },
      (t, e) => n.every((t) => t[e] !== null) && s.every((t) => t[e] !== ""),
    );
    return {
      nums: n.map((t) => t.filter((t, e) => o[e])),
      texts: s.map((t) => t.filter((t, e) => o[e])),
    };
  };
  const N = (t, e) => {
    if (new Set(e).size !== e.length) {
      t.fail("Each role must be a different column.", "Mỗi vai trò phải là một cột khác nhau.");
    }
  };
  const D = (t, e, a, pick) =>
    col(t, `${e} (optional)`, `${a} (tuỳ chọn)`, {
      pick,
      optional: true,
      any: true,
    });
  const G = (t, e, domain, n, s) => {
    t["xaxis" + e] = {
      domain,
      anchor: "y" + e,
    };
    t["yaxis" + e] = {
      domain: n,
      anchor: "x" + e,
    };
    t.annotations.push({
      xref: "paper",
      yref: "paper",
      x: (domain[0] + domain[1]) / 2,
      y: n[1],
      xanchor: "center",
      yanchor: "bottom",
      showarrow: false,
      text: s,
    });
  };
  const _ = (t, e, pick, optional) =>
    col(
      t,
      `Predictor X${e}${optional ? " (optional)" : ""}`,
      `Biến giải thích X${e}${optional ? " (tuỳ chọn)" : ""}`,
      {
        pick,
        optional,
      },
    );
  add(
    "logistic",
    "Binary logistic regression",
    "Hồi quy logistic nhị phân",
    "logistic",
    [
      col("y", "Response (2 values, e.g. OK/NG)", "Đáp ứng (2 giá trị, ví dụ OK/NG)", {
        pick: 1,
        any: true,
      }),
      _("a", 1, 0),
      _("b", 2, 1, true),
      _("c", 3, 2, true),
      _("d", 4, 0, true),
      text(
        "event",
        "Value counted as the event (empty = the larger)",
        "Giá trị tính là sự kiện (trống = giá trị lớn hơn)",
        "",
      ),
    ],
    (t) => {
      const e = ["a", "b", "c", "d"].map((e) => t.v[e]).filter((t) => t >= 0);
      N(t, [t.v.y, ...e]);
      const a = z(t, e, [t.v.y]);
      const n = a.texts[0];
      const s = [...new Set(n)].sort((t, e) => Number(t) - Number(e) || t.localeCompare(e));
      if (s.length !== 2) {
        t.fail(
          `The response must have exactly 2 values (it has ${s.length}).`,
          `Đáp ứng phải có đúng 2 giá trị (đang có ${s.length}).`,
        );
      }
      const i = String(t.v.event).trim() || s[1];
      if (!s.includes(i)) {
        t.fail(`"${i}" is not in the response column.`, `Cột đáp ứng không có "${i}".`);
      }
      const o = n.map((t) => (t === i ? 1 : 0));
      const l = o.length > e.length + 2 ? logistic(o, a.nums) : null;
      if (l && l.separated) {
        t.fail(
          "The predictors separate the two outcomes perfectly, so no finite estimate exists. More data near the boundary is needed.",
          "Các biến giải thích tách hai kết quả hoàn toàn nên không có ước lượng hữu hạn. Cần thêm dữ liệu quanh ranh giới.",
        );
      }
      if (!l) {
        t.fail(
          "Cannot fit: need more rows, and predictors that are not constant or duplicates.",
          "Không khớp được: cần thêm dòng, và biến giải thích không hằng, không trùng nhau.",
        );
      }
      const h = ["Constant", ...e.map((e) => t.head[e])];
      t.stat("Event / events / rows", "Sự kiện / số sự kiện / số dòng", `${i} / ${sum(o)} / ${o.length}`);
      l.coef.forEach((e, a) =>
        t.stat(
          `${h[a]}: coef / SE / z / p${a ? " / odds ratio (95% CI)" : ""}`,
          `${h[a]}: hệ số / SE / z / p${a ? " / tỉ số odds (KTC 95%)" : ""}`,
          `${t.fmt(e)} / ${t.fmt(l.se[a])} / ${t.fmt(l.z[a])} / ${pText(l.p[a])}${a ? ` / ${t.fmt(Math.exp(e))} (${t.fmt(Math.exp(e - l.se[a] * 1.96))} … ${t.fmt(Math.exp(e + l.se[a] * 1.96))})` : ""}`,
        ),
      );
      t.stat(
        "Deviance R-sq / AIC",
        "R² theo deviance / AIC",
        `${(l.r2 * 100).toFixed(2)}% / ${t.fmt(l.aic)}`,
      );
      const p = (t, e) => o.filter((a, n) => a === t && (l.fitted[n] >= 0.5 ? 1 : 0) === e).length;
      t.stat(
        "Cut 0.5: true+, false+, true−, false−",
        "Ngưỡng 0,5: đúng+, sai+, đúng−, sai−",
        `${p(1, 1)}, ${p(0, 1)}, ${p(0, 0)}, ${p(1, 0)}`,
      );
      const title = `Logistic regression: P(${t.head[t.v.y]} = ${i})`;
      if (e.length === 1) {
        const n = Math.min(...a.nums[0]);
        const s = Math.max(...a.nums[0]);
        const i = Array.from(
          {
            length: 101,
          },
          (t, e) => n + ((s - n) * e) / 100,
        );
        const c = i.map((t) => 1 / (1 + Math.exp(-(l.coef[0] + l.coef[1] * t))));
        return {
          traces: [
            {
              type: "scatter",
              mode: "markers",
              x: a.nums[0],
              y: o,
              name: "data",
            },
            {
              type: "scatter",
              mode: "lines",
              x: i,
              y: c,
              name: "P",
              line: {
                color: "#CF272D",
              },
            },
          ],
          layout: {},
          legend: false,
          title,
          xTitle: t.head[e[0]],
          yTitle: "P",
          py: [
            "fig, ax = plt.subplots(figsize=(9, 5))",
            `ax.plot(${r(a.nums[0])}, ${r(o)}, "o")`,
            `ax.plot(${r(i)}, ${r(c)}, color="red")`,
            `ax.set_title(${r(title)})`,
          ],
        };
      }
      const g = [0, 1].map((t) => l.fitted.filter((e, a) => o[a] === t));
      return {
        traces: g.map((e, a) => ({
          type: "box",
          y: e,
          name: t.safe(a ? i : s.find((t) => t !== i)),
          boxpoints: "all",
        })),
        layout: {
          yaxis: {
            range: [-0.03, 1.03],
          },
        },
        legend: false,
        title,
        yTitle: t.tr("Predicted probability", "Xác suất dự đoán"),
        py: ["fig, ax = plt.subplots(figsize=(9, 5))", `ax.boxplot(${r(g)})`, `ax.set_title(${r(title)})`],
      };
    },
  );
  add(
    "glm",
    "General ANOVA (unbalanced allowed)",
    "ANOVA tổng quát (cho phép không cân bằng)",
    "glm",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      col("a", "Factor A", "Yếu tố A", {
        pick: 0,
        any: true,
      }),
      col("b", "Factor B", "Yếu tố B", {
        pick: 1,
        any: true,
      }),
      D("c", "Factor C", "Yếu tố C", 0),
      sel("i", "Two-factor interactions", "Tương tác hai yếu tố", [
        ["yes", "include", "có tính"],
        ["no", "main effects only", "chỉ hiệu ứng chính"],
      ]),
    ],
    (t) => {
      const a = ["a", "b", "c"].map((e) => t.v[e]).filter((t) => t >= 0);
      N(t, [t.v.y, ...a]);
      const n = z(t, [t.v.y], a);
      const s = n.nums[0];
      if (n.texts.some((t) => new Set(t).size > 15)) {
        t.fail("Each factor can have at most 15 levels.", "Mỗi yếu tố tối đa 15 mức.");
      }
      const i = s.length > 3 ? glm(s, n.texts, t.v.i === "yes") : null;
      if (!i || !(i.mse > 0)) {
        t.fail(
          "Cannot fit: empty level combinations or too few rows for these terms. Try main effects only.",
          'Không khớp được: có tổ hợp mức bị trống hoặc quá ít dòng cho các số hạng này. Thử "chỉ hiệu ứng chính".',
        );
      }
      t.note(
        "Every row is treated as a separate, fully randomised run. For hard-to-change factors use Split-plot ANOVA; for the same subjects measured several times use Repeated measures ANOVA. Otherwise the p-values here can be too small.",
        "Mỗi dòng được coi là một lần thử riêng, bố trí ngẫu nhiên hoàn toàn. Nếu có yếu tố khó thay đổi, hãy dùng mục Split-plot; nếu đo cùng đối tượng nhiều lần, hãy dùng mục Đo lặp. Nếu không, p ở đây có thể nhỏ hơn thực tế.",
      );
      const o = (e) => e.map((e) => t.head[a[e]]).join(" × ");
      i.terms.forEach((e) =>
        t.stat(
          `${o(e.set)}: DF / Adj SS / Adj MS / F / p`,
          `${o(e.set)}: bậc tự do / SS hiệu chỉnh / MS / F / p`,
          `${e.df} / ${t.fmt(e.ss)} / ${t.fmt(e.ms)} / ${t.fmt(e.f)} / ${pText(e.p)}`,
        ),
      );
      t.stat(
        "Error: DF / SS / MS",
        "Sai số: bậc tự do / SS / MS",
        `${i.dfE} / ${t.fmt(i.sse)} / ${t.fmt(i.mse)}`,
      );
      t.stat("R-sq", "R²", `${(i.r2 * 100).toFixed(2)}%`);
      t.note(
        "Adjusted (Type III) sums of squares: with unbalanced data they need not add up to the total.",
        "Tổng bình phương hiệu chỉnh (Type III): dữ liệu không cân bằng thì các SS không nhất thiết cộng đủ tổng.",
      );
      const l = Spc.qq(i.resid);
      const title = `ANOVA: ${t.head[t.v.y]}`;
      const layout = {
        annotations: [],
      };
      G(layout, "", [0, 0.45], [0, 0.92], "Residuals vs fitted");
      G(layout, "2", [0.55, 1], [0, 0.92], "Normal probability plot");
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: i.fitted,
            y: i.resid,
          },
          {
            type: "scatter",
            mode: "markers",
            x: l.x,
            y: l.z,
            xaxis: "x2",
            yaxis: "y2",
          },
        ],
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(1, 2, figsize=(11, 4.5))",
          `axes[0].plot(${r(i.fitted)}, ${r(i.resid)}, "o")`,
          'axes[0].axhline(0, color="red")',
          `axes[1].plot(${r(l.x)}, ${r(l.z)}, "o")`,
          'axes[0].set_title("Residuals vs fitted")',
          'axes[1].set_title("Normal probability plot")',
          `fig.suptitle(${r(title)})`,
        ],
      };
    },
  );
  add(
    "gagenested",
    "Gage R&R nested (destructive)",
    "Gage R&R lồng (đo phá huỷ)",
    "gage",
    [
      col("y", "Measurement column", "Cột số đo", {
        pick: 2,
      }),
      col("o", "Operator column", "Cột người đo", {
        pick: 0,
        any: true,
      }),
      col("p", "Part column", "Cột chi tiết", {
        pick: 1,
        any: true,
      }),
      text("tol", "Tolerance width USL − LSL (optional)", "Độ rộng dung sai USL − LSL (tuỳ chọn)", ""),
    ],
    (t) => {
      N(t, [t.v.y, t.v.o, t.v.p]);
      const e = z(t, [t.v.y], [t.v.o, t.v.p]);
      const a = e.nums[0].length ? gageNested(e.nums[0], e.texts[0], e.texts[1]) : null;
      if (!a || !(a.total > 0)) {
        t.fail(
          "Needs a balanced nested study: at least 2 operators, the same number of parts (2+) per operator and repeats (2+) per part.",
          "Cần nghiên cứu lồng cân bằng: ít nhất 2 người đo, mỗi người cùng số chi tiết (từ 2), mỗi chi tiết cùng số lần đo (từ 2).",
        );
      }
      for (const [e, n, s, i, o] of [
        ["Operator", "Người đo", a.dfO, a.ssO, a.msO],
        ["Part (operator)", "Chi tiết (người đo)", a.dfP, a.ssP, a.msP],
        ["Repeatability", "Độ lặp lại", a.dfE, a.ssE, a.msE],
      ]) {
        t.stat(`${e}: DF / SS / MS`, `${n}: bậc tự do / SS / MS`, `${s} / ${t.fmt(i)} / ${t.fmt(o)}`);
      }
      const n = [
        ["Total Gage R&R", a.grr, "Gage R&R tổng"],
        ["Repeatability", a.repeat, "Độ lặp lại"],
        ["Reproducibility", a.reprod, "Độ tái lập"],
        ["Part-to-part", a.partVar, "Giữa các chi tiết"],
      ];
      n.forEach(([e, n, s]) =>
        t.stat(
          `${e}: variance / %contribution / %study var`,
          `${s}: phương sai / %đóng góp / %biến động`,
          `${t.fmt(n)} / ${((n * 100) / a.total).toFixed(2)}% / ${(Math.sqrt(n / a.total) * 100).toFixed(2)}%`,
        ),
      );
      t.stat("Distinct categories (ndc)", "Số nhóm phân biệt được (ndc)", String(a.ndc ?? "—"));
      if (String(t.v.tol ?? "").trim()) {
        const e = Number(String(t.v.tol).trim().replace(",", "."));
        if (!(e > 0)) {
          t.fail("Tolerance width must be a positive number.", "Độ rộng dung sai phải là số dương.");
        }
        t.stat(
          "Gage R&R %tolerance (6σ / tolerance)",
          "Gage R&R %dung sai (6σ / dung sai)",
          `${((Math.sqrt(a.grr) * 600) / e).toFixed(2)}%`,
        );
      }
      t.note(
        "In a destructive study, pieces called one part must be nearly identical (same bar, batch or melt). Any difference between them is counted as repeatability error.",
        "Khi đo phá huỷ, các mẩu coi là một chi tiết phải gần như giống hệt nhau (cùng thanh, cùng mẻ). Khác biệt giữa chúng sẽ bị tính vào sai số lặp lại.",
      );
      const s = n.map((t) => t[0]);
      const title = `Gage R&R (nested): ${t.head[t.v.y]}`;
      const o = n.map((t) => (t[1] * 100) / a.total);
      const l = n.map((t) => Math.sqrt(t[1] / a.total) * 100);
      return {
        traces: [
          {
            type: "bar",
            x: s,
            y: o,
            name: "%Contribution",
          },
          {
            type: "bar",
            x: s,
            y: l,
            name: "%Study var",
          },
        ],
        layout: {
          barmode: "group",
          showlegend: true,
        },
        title,
        yTitle: "%",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          "i = np.arange(4)",
          `ax.bar(i - 0.2, ${r(o)}, 0.4, label="%Contribution")`,
          `ax.bar(i + 0.2, ${r(l)}, 0.4, label="%Study var")`,
          `ax.set_xticks(i, ${r(s)})`,
          "ax.legend()",
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  );
  add(
    "linearity",
    "Gage linearity and bias",
    "Độ tuyến tính và độ chệch của thiết bị đo",
    "linearity / bias",
    [
      col("r", "Reference (true) value column", "Cột giá trị chuẩn", {
        pick: 0,
      }),
      col("y", "Measurement column", "Cột số đo", {
        pick: 1,
      }),
      text("pv", "Process variation (optional, e.g. 6σ)", "Biến động quá trình (tuỳ chọn, ví dụ 6σ)", ""),
    ],
    (e) => {
      N(e, [e.v.r, e.v.y]);
      const [a, n] = z(e, [e.v.r, e.v.y]).nums;
      const s = n.map((t, e) => t - a[e]);
      if (n.length < 5 || new Set(a).size < 2 || ssq(s) === 0) {
        e.fail(
          "Needs at least 5 rows, 2 different reference values and some variation.",
          "Cần ít nhất 5 dòng, 2 giá trị chuẩn khác nhau và có biến động.",
        );
      }
      const i = Extra.stats.regress(s, [a]);
      const o = Extra.stats.ttest1(s, 0);
      const [l, c] = i.terms;
      e.stat("Average bias / p", "Độ chệch trung bình / p", `${e.fmt(o.mean)} / ${pText(o.p)}`);
      for (const n of [...new Set(a)].sort((t, e) => t - e).slice(0, 12)) {
        const i = s.filter((t, e) => a[e] === n);
        e.stat(
          `Bias at ${e.fmt(n)} / p`,
          `Độ chệch tại ${e.fmt(n)} / p`,
          i.length > 1 && ssq(i) > 0
            ? `${e.fmt(mean(i))} / ${pText(Extra.stats.ttest1(i, 0).p)}`
            : e.fmt(mean(i)),
        );
      }
      e.stat("Slope: coef / p", "Độ dốc: hệ số / p", `${e.fmt(c.coef)} / ${pText(c.p)}`);
      e.stat("Intercept: coef / p", "Hệ số chặn / p", `${e.fmt(l.coef)} / ${pText(l.p)}`);
      e.stat(
        "%Linearity (|slope| × 100)",
        "%Tuyến tính (|độ dốc| × 100)",
        `${(Math.abs(c.coef) * 100).toFixed(2)}%`,
      );
      if (String(e.v.pv).trim()) {
        const t = number(e, "pv", "the process variation", "biến động quá trình");
        if (!(t > 0)) {
          e.fail("Process variation must be positive.", "Biến động quá trình phải dương.");
        }
        e.stat(
          "%Bias of process variation",
          "Độ chệch tính theo % biến động quá trình",
          `${((Math.abs(o.mean) * 100) / t).toFixed(2)}%`,
        );
      }
      const m = Math.min(...a);
      const g = Math.max(...a);
      const u = [l.coef + c.coef * m, l.coef + c.coef * g];
      const title = `Gage linearity and bias: ${e.head[e.v.y]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: a,
            y: s,
          },
          {
            type: "scatter",
            mode: "lines",
            x: [m, g],
            y: u,
            line: {
              color: "#CF272D",
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: [m, g],
            y: [0, 0],
            line: {
              color: "#404040",
              dash: "dash",
            },
          },
        ],
        layout: {},
        legend: false,
        title,
        xTitle: e.head[e.v.r],
        yTitle: e.tr("Bias", "Độ chệch"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(a)}, ${r(s)}, "o")`,
          `ax.plot(${r([m, g])}, ${r(u)}, color="red")`,
          'ax.axhline(0, color="gray", ls="--")',
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  );
  add(
    "agreement",
    "Attribute agreement analysis",
    "Phân tích đồng thuận đánh giá thuộc tính",
    "kappa",
    [
      col("a", "Appraiser column", "Cột người đánh giá", {
        pick: 0,
        any: true,
      }),
      col("s", "Sample column", "Cột mẫu", {
        pick: 1,
        any: true,
      }),
      col("r", "Rating column", "Cột kết quả đánh giá", {
        pick: 2,
        any: true,
      }),
      D("k", "Known standard column", "Cột đáp án chuẩn", 3),
    ],
    (e) => {
      const a = e.v.k >= 0;
      const n = [e.v.a, e.v.s, e.v.r, ...(a ? [e.v.k] : [])];
      N(e, n);
      const [s, i, o, l] = z(e, [], n).texts;
      const c = [...new Set(s)];
      const h = [...new Set(i)];
      const p = [...new Set([...o, ...(l || [])])];
      if (c.length < 1 || h.length < 2 || p.length < 2 || p.length > 10) {
        e.fail(
          "Needs at least 2 samples and 2 to 10 rating categories.",
          "Cần ít nhất 2 mẫu và 2 đến 10 loại kết quả.",
        );
      }
      const m = c.map((t) => h.map((e) => o.filter((a, n) => s[n] === t && i[n] === e)));
      const g = m[0][0].length;
      if (!g || !!m.flat().some((t) => t.length !== g)) {
        e.fail(
          "Every appraiser must rate every sample the same number of times.",
          "Mỗi người phải đánh giá mọi mẫu với số lần bằng nhau.",
        );
      }
      if (a && h.some((t) => new Set(l.filter((e, a) => i[a] === t)).size > 1)) {
        e.fail(
          "The known standard differs between rows of the same sample.",
          "Đáp án chuẩn của cùng một mẫu không giống nhau giữa các dòng.",
        );
      }
      const u = a ? h.map((t) => l[i.indexOf(t)]) : null;
      const f = (e) => {
        const a = Extra.stats.prop1(e, h.length, 0.5);
        return `${e}/${h.length} = ${(a.phat * 100).toFixed(1)}% (${(a.lo * 100).toFixed(1)} … ${(a.hi * 100).toFixed(1)})`;
      };
      const d = [];
      const y = [];
      c.forEach((t, a) => {
        const n = m[a].filter((t) => t.every((e) => e === t[0])).length;
        d.push((n * 100) / h.length);
        if (g > 1) {
          e.stat(`${t}: agrees with self (95% CI)`, `${t}: tự nhất quán (KTC 95%)`, f(n));
        }
        if (u) {
          const n = m[a].filter((t, e) => t.every((t) => t === u[e])).length;
          y.push((n * 100) / h.length);
          e.stat(
            `${t}: matches standard / kappa`,
            `${t}: khớp chuẩn / kappa`,
            `${f(n)} / ${cohen(
              m[a].flat(),
              m[a].flatMap((t, e) => t.map(() => u[e])),
            ).toFixed(3)}`,
          );
        }
      });
      if (c.length > 1 || g > 1) {
        const t = h.map((t, e) => m.flatMap((t) => t[e]));
        e.stat(
          "All appraisers agree with each other",
          "Mọi người đồng thuận với nhau",
          f(t.filter((t) => t.every((e) => e === t[0])).length),
        );
        e.stat(
          "Fleiss' kappa (all ratings)",
          "Fleiss kappa (mọi lượt đánh giá)",
          fleiss(t.map((t) => p.map((e) => t.filter((t) => t === e).length))).toFixed(3),
        );
        if (u) {
          e.stat(
            "All appraisers match the standard",
            "Mọi người đều khớp chuẩn",
            f(t.filter((t, e) => t.every((t) => t === u[e])).length),
          );
        }
      }
      if (c.length > 1 && c.length <= 6) {
        c.forEach((t, a) =>
          c
            .slice(a + 1)
            .forEach((n, s) =>
              e.stat(
                `${t} vs ${n}: kappa`,
                `${t} so với ${n}: kappa`,
                cohen(m[a].flat(), m[a + 1 + s].flat()).toFixed(3),
              ),
            ),
        );
      }
      if (u) {
        p.filter((t) => u.includes(t)).forEach((t) =>
          c.forEach((a, n) => {
            const s = m[n].flatMap((e, a) => (u[a] === t ? e : []));
            const i = s.filter((e) => e !== t).length;
            e.stat(
              `${a}: standard = ${t}, rated wrong`,
              `${a}: chuẩn = ${t}, chấm sai`,
              `${i}/${s.length} = ${((i * 100) / s.length).toFixed(1)}%`,
            );
          }),
        );
      }
      const x = u || o;
      const $ = Math.max(...p.map((t) => x.filter((e) => e === t).length)) / x.length;
      if ($ > 0.8) {
        e.note(
          `${($ * 100).toFixed(0)}% of the samples fall in one category: agreement looks high by chance and kappa becomes unstable. A common mix is about 1/3 clearly good, 1/3 clearly bad and 1/3 borderline.`,
          `${($ * 100).toFixed(0)}% mẫu thuộc cùng một loại: tỉ lệ đồng ý cao phần nào do ngẫu nhiên và kappa kém ổn định. Cách chọn thường dùng: khoảng 1/3 đạt rõ, 1/3 lỗi rõ, 1/3 ở ranh giới.`,
        );
      }
      e.note(
        "Common guide: kappa above 0.9 is excellent, below 0.7 the measurement system needs work.",
        "Mức tham khảo: kappa trên 0,9 là tốt, dưới 0,7 hệ đo cần cải thiện.",
      );
      const b = c.map(e.safe);
      const traces = [];
      const k = ["fig, ax = plt.subplots(figsize=(9, 5))", `i = np.arange(${c.length})`];
      if (g > 1) {
        traces.push({
          type: "bar",
          x: b,
          y: d,
          name: e.tr("Within appraiser", "Tự nhất quán"),
        });
        k.push(`ax.bar(i - 0.2, ${r(d)}, 0.4, label="Within")`);
      }
      if (u) {
        traces.push({
          type: "bar",
          x: b,
          y,
          name: e.tr("vs standard", "So với chuẩn"),
        });
        k.push(`ax.bar(i + 0.2, ${r(y)}, 0.4, label="vs standard")`);
      }
      if (!traces.length) {
        e.fail(
          "With one trial and no standard there is nothing to compare per appraiser.",
          "Một lần đánh giá và không có chuẩn thì không có gì để so từng người.",
        );
      }
      const title = "Attribute agreement (%)";
      return {
        traces,
        layout: {
          barmode: "group",
          showlegend: true,
          yaxis: {
            range: [0, 105],
          },
          xaxis: {
            type: "category",
          },
        },
        title,
        yTitle: "%",
        py: [...k, `ax.set_xticks(i, ${r(c)})`, "ax.legend()", `ax.set_title(${r(title)})`],
      };
    },
  );
  const Y = (t) =>
    sel("g" + t, `Goal for Y${t}`, `Mục tiêu cho Y${t}`, [
      ["max", "maximise", "càng lớn càng tốt"],
      ["min", "minimise", "càng nhỏ càng tốt"],
      ["target", "hit a target", "đạt giá trị đích"],
    ]);
  const B = (t) =>
    text("l" + t, `Y${t} limits: low ; high ; target`, `Giới hạn Y${t}: thấp ; cao ; đích`, "");
  add(
    "optimizer",
    "DOE: multi-response optimiser",
    "DOE: tối ưu nhiều đáp ứng",
    "desirability",
    [
      col("a", "Factor X1", "Yếu tố X1", {
        pick: 0,
      }),
      col("b", "Factor X2", "Yếu tố X2", {
        pick: 1,
      }),
      col("c", "Factor X3 (optional)", "Yếu tố X3 (tuỳ chọn)", {
        pick: 0,
        optional: true,
      }),
      col("y1", "Response Y1", "Đáp ứng Y1", {
        pick: 2,
      }),
      Y(1),
      B(1),
      col("y2", "Response Y2 (optional)", "Đáp ứng Y2 (tuỳ chọn)", {
        pick: 3,
        optional: true,
      }),
      Y(2),
      B(2),
      col("y3", "Response Y3 (optional)", "Đáp ứng Y3 (tuỳ chọn)", {
        pick: 0,
        optional: true,
      }),
      Y(3),
      B(3),
    ],
    (e) => {
      const a = ["a", "b", "c"].map((t) => e.v[t]).filter((t) => t >= 0);
      const n = [1, 2, 3].filter((t) => e.v["y" + t] >= 0);
      const s = n.map((t) => e.v["y" + t]);
      N(e, [...a, ...s]);
      const i = z(e, [...a, ...s]).nums;
      const o = i.slice(0, a.length);
      const l = i.slice(a.length);
      const c = n.map((t, a) => {
        const n = String(e.v["l" + t])
          .split(";")
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => Number(t.replace(",", ".")));
        const goal = e.v["g" + t];
        if (n.some((t) => !Number.isFinite(t))) {
          e.fail(
            `Y${t} limits must be numbers separated by ;`,
            `Giới hạn Y${t} phải là các số cách nhau bằng ;`,
          );
        }
        const i = {
          goal,
          lo: n[0] ?? Math.min(...l[a]),
          hi: n[1] ?? Math.max(...l[a]),
          target: n[2],
        };
        if (!(i.hi > i.lo) || (goal === "target" && (!(i.target > i.lo) || !(i.target < i.hi)))) {
          e.fail(
            `Y${t}: need low < high${goal === "target" ? " and a target between them" : ""}.`,
            `Y${t}: cần thấp < cao${goal === "target" ? " và đích nằm giữa" : ""}.`,
          );
        }
        return i;
      });
      const h = l.map((e) => Extra.stats.rsm(e, o));
      if (h.some((t) => !t)) {
        e.fail(
          "Cannot fit a quadratic model: each factor needs 3 levels and enough runs (use CCD or Box-Behnken).",
          "Không khớp được mô hình bậc hai: mỗi yếu tố cần 3 mức và đủ số lần chạy (dùng CCD hoặc Box-Behnken).",
        );
      }
      const p = (t) =>
        Math.pow(
          h.reduce((e, a, n) => e * desire(a.at(t), c[n]), 1),
          1 / h.length,
        );
      const m = Array.from(
        {
          length: 41,
        },
        (t, e) => (e * 2) / 40 - 1,
      );
      let g = {
        d: -1,
        c: null,
      };
      const u = (t) => {
        if (t.length === o.length) {
          const e = p(t);
          if (e > g.d) {
            g = {
              d: e,
              c: t,
            };
          }
          return;
        }
        m.forEach((e) => u([...t, e]));
      };
      u([]);
      const f = h[0];
      e.stat(
        "Best settings",
        "Điều kiện tốt nhất",
        a.map((t, a) => `${e.head[t]} = ${e.fmt(f.mid[a] + f.half[a] * g.c[a])}`).join(", "),
      );
      h.forEach((t, a) =>
        e.stat(
          `${e.head[s[a]]}: predicted / desirability / R-sq`,
          `${e.head[s[a]]}: dự đoán / độ mong muốn / R²`,
          `${e.fmt(t.at(g.c))} / ${desire(t.at(g.c), c[a]).toFixed(3)} / ${(t.fit.r2 * 100).toFixed(1)}%`,
        ),
      );
      e.stat("Overall desirability D", "Độ mong muốn chung D", g.d.toFixed(3));
      if (g.d === 0) {
        e.note(
          "No setting in the tested range satisfies all limits at once.",
          "Không điều kiện nào trong vùng thử thoả mọi giới hạn cùng lúc.",
        );
      }
      e.note(
        "Search stays inside the tested range. Confirm with verification runs.",
        "Chỉ tìm trong vùng đã thử. Phải chạy xác nhận lại.",
      );
      const d = m.map((t) => f.mid[0] + f.half[0] * t);
      const y = m.map((t) => f.mid[1] + f.half[1] * t);
      const x = m.map((t) => m.map((e) => p([e, t, ...g.c.slice(2)])));
      const $ = f.mid[0] + f.half[0] * g.c[0];
      const b = f.mid[1] + f.half[1] * g.c[1];
      const title = `Desirability D = ${g.d.toFixed(3)}`;
      return {
        traces: [
          {
            type: "contour",
            x: d,
            y,
            z: x,
            colorscale: window.HEATSCALE || "Viridis",
            zmin: 0,
            zmax: 1,
          },
          {
            type: "scatter",
            mode: "markers",
            x: [$],
            y: [b],
            marker: {
              color: "#CF272D",
              size: 14,
              symbol: "star",
            },
          },
        ],
        layout: {},
        legend: false,
        title,
        xTitle: e.head[a[0]],
        yTitle: e.head[a[1]],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 6))",
          `cs = ax.contourf(${r(d)}, ${r(y)}, ${r(x)}, 16)`,
          "fig.colorbar(cs)",
          `ax.plot([${$}], [${b}], "r*", ms=14)`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  );
  add(
    "mixplan",
    "Mixture: create simplex lattice design",
    "Hỗn hợp: tạo bảng thiết kế mạng simplex (simplex lattice)",
    "simplex lattice",
    [
      text("n", "Components, separated by ;", "Thành phần, cách nhau bằng ;", "A ; B ; C"),
      num("m", "Lattice degree (2–4)", "Bậc mạng (2–4)", 2),
    ],
    (t) => {
      const e = String(t.v.n)
        .split(";")
        .map((t) => t.trim())
        .filter(Boolean);
      const a = Math.floor(Number(t.v.m));
      if (e.length < 3 || e.length > 5 || !(a >= 2) || !(a <= 4)) {
        t.fail("Use 3 to 5 components and degree 2 to 4.", "Dùng 3 đến 5 thành phần và bậc 2 đến 4.");
      }
      const n = [t.tr("Run", "Lần chạy"), ...e, t.tr("Response", "Kết quả đo")];
      const s = simplex(e.length, a).map((t, e) => [e + 1, ...t.map((t) => +t.toFixed(4)), ""]);
      t.stat("Runs", "Số lần chạy", String(s.length));
      t.note(
        'Proportions add to 1. Randomise the order, then use "Mixture: analyse".',
        'Tỉ lệ cộng bằng 1. Xáo thứ tự khi chạy, rồi dùng "Hỗn hợp: phân tích".',
      );
      const i = [n, ...s].map((t) => t.join("\t")).join("\n");
      return {
        traces: [
          {
            type: "table",
            header: {
              values: n.map(t.safe),
            },
            cells: {
              values: n.map((e, a) => s.map((e) => t.safe(String(e[a])))),
            },
          },
        ],
        layout: {
          height: Math.min(900, 140 + s.length * 26),
        },
        title: `Simplex lattice {${e.length}, ${a}}`,
        py: tablePy(i, n, s),
      };
    },
  );
  Extra.types.mixplan.noData = true;
  add(
    "mixture",
    "Mixture: analyse (Scheffé quadratic)",
    "Hỗn hợp: phân tích (Scheffé bậc hai)",
    "mixture",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 3,
      }),
      col("a", "Component 1", "Thành phần 1", {
        pick: 0,
      }),
      col("b", "Component 2", "Thành phần 2", {
        pick: 1,
      }),
      col("c", "Component 3", "Thành phần 3", {
        pick: 2,
      }),
    ],
    (t) => {
      const e = [t.v.a, t.v.b, t.v.c];
      N(t, [t.v.y, ...e]);
      const a = z(t, [t.v.y, ...e]).nums;
      const n = a[0];
      const s = a.slice(1);
      const i = n.map((t, e) => sum(s.map((t) => t[e])));
      const o = i[0] > 1.5 ? i[0] : 1;
      if (!n.length || i.some((t) => Math.abs(t - o) > o * 0.01) || s.flat().some((t) => t < 0)) {
        t.fail(
          "The three components must be non-negative and add to the same total (1 or 100) on every row.",
          "Ba thành phần phải không âm và cộng bằng cùng một tổng (1 hoặc 100) ở mọi dòng.",
        );
      }
      const l = scheffe(
        n,
        s.map((t) => t.map((t, e) => t / i[e])),
      );
      if (!l) {
        t.fail(
          "Needs more than 6 runs covering the triangle (use a simplex lattice design).",
          "Cần hơn 6 lần chạy phủ tam giác (dùng thiết kế simplex).",
        );
      }
      const h = e.map((e) => t.head[e]);
      l.names.forEach((e, a) =>
        t.stat(
          `${e.map((t) => h[t]).join(" × ")}: coef / SE`,
          `${e.map((t) => h[t]).join(" × ")}: hệ số / SE`,
          `${t.fmt(l.coef[a])} / ${t.fmt(l.se[a])}`,
        ),
      );
      t.stat("S / R-sq", "S / R²", `${t.fmt(l.s)} / ${(l.r2 * 100).toFixed(2)}%`);
      const p = simplex(3, 40);
      const color = p.map((t) => l.at(t));
      const g = color.indexOf(Math.max(...color));
      const u = color.indexOf(Math.min(...color));
      for (const [e, a, n] of [
        ["Highest predicted", "Dự đoán cao nhất", g],
        ["Lowest predicted", "Dự đoán thấp nhất", u],
      ]) {
        t.stat(e, a, `${h.map((e, a) => `${e} = ${t.fmt(p[n][a] * o)}`).join(", ")} → ${t.fmt(color[n])}`);
      }
      const title = `Mixture surface: ${t.head[t.v.y]}`;
      const d = p.map((t) => t[1] + t[2] / 2);
      const y = p.map((t) => (t[2] * Math.sqrt(3)) / 2);
      return {
        traces: [
          {
            type: "scatterternary",
            mode: "markers",
            a: p.map((t) => t[0]),
            b: p.map((t) => t[1]),
            c: p.map((t) => t[2]),
            marker: {
              size: 9,
              symbol: "hexagon",
              color,
              colorscale: window.HEATSCALE || "Viridis",
              showscale: true,
            },
          },
        ],
        layout: {
          ternary: {
            sum: 1,
            aaxis: {
              title: {
                text: t.safe(h[0]),
              },
            },
            baxis: {
              title: {
                text: t.safe(h[1]),
              },
            },
            caxis: {
              title: {
                text: t.safe(h[2]),
              },
            },
          },
        },
        legend: false,
        title,
        py: [
          "fig, ax = plt.subplots(figsize=(8, 7))",
          `cs = ax.tricontourf(${r(d)}, ${r(y)}, ${r(color)}, 16)`,
          "fig.colorbar(cs)",
          `for x, y, t in [(0, 0, ${r(h[0])}), (1, 0, ${r(h[1])}), (0.5, 0.87, ${r(h[2])})]:`,
          '    ax.text(x, y, t, ha="center", weight="bold")',
          'ax.axis("off")',
          'ax.set_aspect("equal")',
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  );
  add(
    "multivari",
    "Multi-vari chart",
    "Biểu đồ multi-vari",
    "multi-vari",
    [
      col("y", "Measurement column", "Cột số đo", {
        pick: 2,
      }),
      col("a", "Factor 1 (x axis)", "Yếu tố 1 (trục x)", {
        pick: 0,
        any: true,
      }),
      col("b", "Factor 2 (lines)", "Yếu tố 2 (đường)", {
        pick: 1,
        any: true,
      }),
      D("c", "Factor 3 (panels)", "Yếu tố 3 (ô)", 0),
    ],
    (t) => {
      const e = [t.v.a, t.v.b, ...(t.v.c >= 0 ? [t.v.c] : [])];
      N(t, [t.v.y, ...e]);
      const a = z(t, [t.v.y], e);
      const n = a.nums[0];
      const [s, i, o] = a.texts;
      const l = [...new Set(s)];
      const c = [...new Set(i)];
      const p = o ? [...new Set(o)] : [""];
      if (!n.length || l.length > 20 || c.length > 10 || p.length > 4) {
        t.fail(
          "Limits: 20 levels for factor 1, 10 for factor 2, 4 panels.",
          "Giới hạn: yếu tố 1 tối đa 20 mức, yếu tố 2 tối đa 10, tối đa 4 ô.",
        );
      }
      const traces = [];
      const layout = {
        annotations: [],
        showlegend: true,
      };
      const u = [`fig, axes = plt.subplots(1, ${p.length}, figsize=(11, 4.5), sharey=True, squeeze=False)`];
      const f = [
        "#2F6CB6",
        "#129ECB",
        "#464B7E",
        "#AC6D9A",
        "#54954F",
        "#12687A",
        "#A0745C",
        "#000000",
        "#8F8F8F",
        "#E3769B",
      ];
      p.forEach((e, a) => {
        const d = a ? String(a + 1) : "";
        const y = 1 / p.length;
        layout["xaxis" + d] = {
          domain: [a * y + 0.02, (a + 1) * y - 0.02],
          anchor: "y" + d,
          type: "category",
          categoryorder: "array",
          categoryarray: l.map(t.safe),
        };
        layout["yaxis" + d] = {
          anchor: "x" + d,
          matches: a ? "y" : undefined,
        };
        if (o) {
          layout.annotations.push({
            xref: "paper",
            yref: "paper",
            x: (a + 0.5) * y,
            y: 1,
            xanchor: "center",
            yanchor: "bottom",
            showarrow: false,
            text: t.safe(`${t.head[t.v.c]} = ${e}`),
          });
        }
        c.forEach((c, p) => {
          const g = (t) => i[t] === c && (!o || o[t] === e);
          const y = l.map((t) => {
            const e = n.filter((e, a) => g(a) && s[a] === t);
            if (e.length) {
              return mean(e);
            } else {
              return null;
            }
          });
          traces.push({
            type: "scatter",
            mode: "lines+markers",
            x: l.map(t.safe),
            y,
            name: t.safe(c),
            legendgroup: "b" + p,
            showlegend: a === 0,
            line: {
              color: f[p],
            },
            marker: {
              color: f[p],
              size: 9,
            },
            xaxis: "x" + d,
            yaxis: "y" + d,
          });
          const x = n.map((t, e) => e).filter(g);
          traces.push({
            type: "scatter",
            mode: "markers",
            x: x.map((e) => t.safe(s[e])),
            y: x.map((t) => n[t]),
            legendgroup: "b" + p,
            showlegend: false,
            marker: {
              color: f[p],
              size: 4,
              symbol: "circle-open",
            },
            xaxis: "x" + d,
            yaxis: "y" + d,
          });
          u.push(`axes[0, ${a}].plot(${r(l)}, ${r(y)}, "o-", color="${f[p]}", label=${r(c)})`);
        });
        if (o) {
          u.push(`axes[0, ${a}].set_title(${r(`${t.head[t.v.c]} = ${e}`)})`);
        }
      });
      const title = `Multi-vari: ${t.head[t.v.y]}`;
      return {
        traces,
        layout,
        title,
        yTitle: t.head[t.v.y],
        py: [...u, "axes[0, 0].legend()", `fig.suptitle(${r(title)})`],
      };
    },
  );
  add(
    "refcurve",
    "Data with a user-defined curve",
    "Dữ liệu và đường cong tự nhập",
    "reference",
    [
      col("x", "X column", "Cột X", {
        pick: 0,
      }),
      col("y", "Y column", "Cột Y", {
        pick: 1,
      }),
      text("f", "Curve y = f(x)", "Đường y = f(x)", "x"),
    ],
    (t) => {
      const [e, n] = z(t, [t.v.x, t.v.y]).nums;
      const s = Core.compileExpr(String(t.v.f));
      if (!e.length) {
        t.fail("No numeric rows.", "Không có dòng số.");
      }
      if (!s) {
        t.fail(
          "Cannot read the formula. Example: 2*x^2 + 3*x - 1",
          "Không đọc được công thức. Ví dụ: 2*x^2 + 3*x - 1",
        );
      }
      const i = Math.min(...e);
      const o = Math.max(...e);
      const l = Array.from(
        {
          length: 201,
        },
        (t, e) => i + ((o - i) * e) / 200,
      );
      const c = l.map((t) => {
        const e = s.f(t);
        if (Number.isFinite(e)) {
          return e;
        } else {
          return null;
        }
      });
      const p = e.map((t, e) => n[e] - s.f(t)).filter(Number.isFinite);
      if (p.length) {
        t.stat(
          "Root mean square error against the curve",
          "Sai lệch bình phương trung bình so với đường",
          t.fmt(Math.sqrt(mean(p.map((t) => t * t)))),
        );
      }
      const title = `${t.head[t.v.y]} vs ${t.head[t.v.x]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: e,
            y: n,
            name: "data",
          },
          {
            type: "scatter",
            mode: "lines",
            x: l,
            y: c,
            name: t.safe(`y = ${t.v.f}`),
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {},
        title,
        xTitle: t.head[t.v.x],
        yTitle: t.head[t.v.y],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(e)}, ${r(n)}, "o")`,
          `ax.plot(${r(l)}, ${r(c)}, color="red")`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  );
  add(
    "paretotails",
    "Distribution with Pareto tails",
    "Phân bố có đuôi Pareto",
    "tails",
    [
      col("c", "Measurement column", "Cột số đo", {
        pick: 0,
      }),
      num("t", "Fraction in each tail (%)", "Tỉ lệ mỗi đuôi (%)", 10),
    ],
    (t) => {
      const e = t
        .num(t.v.c)
        .filter((t) => t !== null)
        .sort((t, e) => t - e);
      const a = Number(t.v.t) / 100;
      const n = e.length;
      if (!(a >= 0.02) || !(a <= 0.3)) {
        t.fail("Tail fraction must be 2 to 30%.", "Tỉ lệ đuôi từ 2 đến 30%.");
      }
      const s = Math.floor(n * a);
      if (s < 5 || new Set(e).size < 20) {
        t.fail(
          "Each tail needs at least 5 points and the data at least 20 distinct values.",
          "Mỗi đuôi cần ít nhất 5 điểm và dữ liệu cần ít nhất 20 giá trị khác nhau.",
        );
      }
      const i = e[s];
      const o = e[n - 1 - s];
      const l = gpdPwm(e.slice(0, s).map((t) => i - t));
      const c = gpdPwm(e.slice(n - s).map((t) => t - o));
      if (![l.scale, c.scale].every((t) => t > 0 && Number.isFinite(t))) {
        t.fail(
          "A tail cannot be fitted (too many identical values).",
          "Không khớp được một đuôi (quá nhiều giá trị trùng).",
        );
      }
      const h = s / n;
      const p = 1 - s / n;
      const m = e[n - 1] - e[0];
      const g = Array.from(
        {
          length: 300,
        },
        (t, a) => e[0] - m * 0.1 + (m * 1.2 * a) / 299,
      );
      const u = g.map((t) =>
        t < i
          ? h * (1 - q(i - t, l))
          : t > o
            ? p + (1 - p) * q(t - o, c)
            : Math.min(
                p,
                Math.max(
                  h,
                  ((t) => {
                    let a = 0;
                    while (a < n - 1 && e[a + 1] <= t) {
                      a++;
                    }
                    const s = e[a];
                    const i = e[Math.min(n - 1, a + 1)];
                    return (a + 0.5 + (i > s ? (t - s) / (i - s) : 0)) / n;
                  })(t),
                ),
              ),
      );
      t.stat(
        "Lower tail: threshold / shape / scale",
        "Đuôi dưới: ngưỡng / hệ số hình dạng / hệ số tỉ lệ",
        `${t.fmt(i)} / ${t.fmt(l.shape)} / ${t.fmt(l.scale)}`,
      );
      t.stat(
        "Upper tail: threshold / shape / scale",
        "Đuôi trên: ngưỡng / hệ số hình dạng / hệ số tỉ lệ",
        `${t.fmt(o)} / ${t.fmt(c.shape)} / ${t.fmt(c.scale)}`,
      );
      t.note(
        "Tails fitted by probability-weighted moments; software using maximum likelihood gives slightly different values.",
        "Đuôi khớp bằng mô-men trọng số xác suất; phần mềm dùng hợp lý cực đại sẽ ra số hơi khác.",
      );
      const f = e.map((t, e) => (e + 0.5) / n);
      const title = `Pareto tails: ${t.head[t.v.c]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: e,
            y: f,
            name: "data",
          },
          {
            type: "scatter",
            mode: "lines",
            x: g,
            y: u,
            name: "CDF",
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {},
        title,
        xTitle: t.head[t.v.c],
        yTitle: "CDF",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(e)}, ${r(f)}, "o", ms=3)`,
          `ax.plot(${r(g)}, ${r(u)}, color="red")`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  );
})();
(function () {
  "use strict";

  const Extra = window.Extra;
  const e = [
    [
      "st_rep",
      "One-page reports",
      "Báo cáo một trang",
      [
        "procreport",
        "relreport",
        "charreport",
        "shiftreport",
        "gaugesheet",
        "gaugestable",
        "grrsheet",
        "agreesheet",
        "lifesheet",
        "trainsheet",
        "guardband",
        "tolstack",
        "acceptchart",
        "threeway",
        "oee",
      ],
    ],
    [
      "st_new",
      "New machine project (idea → SOP)",
      "Dự án máy mới (ý tưởng → SOP)",
      [
        "machneed",
        "vendorscore",
        "tco",
        "fmeasheet",
        "linesim",
        "runtest",
        "gatereport",
        "punchlist",
        "pminterval",
      ],
    ],
    [
      "st_spc",
      "Control charts (SPC)",
      "Biểu đồ kiểm soát (SPC)",
      ["xbar", "ma", "attr", "ewma", "cusum", "shortrun", "runchart", "fishbone", "aql"],
    ],
    [
      "st_cap",
      "Process capability (Cp/Cpk, Pp/Ppk)",
      "Năng lực quá trình (Cp/Cpk, Pp/Ppk)",
      [
        "capreport",
        "capsummary",
        "capsigma",
        "cpkmonth",
        "capbatch",
        "concession",
        "cmk",
        "boxcox",
        "johnson",
        "qq",
      ],
    ],
    [
      "st_msa",
      "Measurement systems (MSA, Gage R&R)",
      "Phân tích hệ thống đo (MSA, Gage R&R)",
      ["gagetype1", "gage", "gagetype3", "gagenested", "linearity", "agreement", "multivari"],
    ],
    [
      "st_metro",
      "Metrology & calibration",
      "Đo lường & hiệu chuẩn",
      ["uncert", "gumbudget", "enscore", "zscore", "calib"],
    ],
    ["st_test", "Hypothesis tests, ANOVA & regression", "Kiểm định giả thuyết, ANOVA & hồi quy", []],
    [
      "st_doe",
      "Design of experiments (DOE)",
      "Thiết kế thực nghiệm / thí nghiệm (DOE)",
      [
        "doe",
        "splitplot",
        "doeplan",
        "rsm",
        "rsmplan",
        "optimizer",
        "mixplan",
        "mixture",
        "maineffects",
        "interaction",
      ],
    ],
    [
      "st_life",
      "Reliability & life (Weibull)",
      "Độ tin cậy & tuổi thọ (Weibull)",
      ["weibullan", "weibayes", "demoplan", "altplan", "accfactor", "sprtplan"],
    ],
  ];
  e.forEach(([e, a, n]) => Extra.group(e, a, n));
  Object.entries(Extra.types).forEach(([t, a]) => {
    if (a.group === "spc" || a.group === "tests") {
      a.group = (e.find((e) => e[3].includes(t)) || e.find((t) => t[0] === "st_test"))[0];
    }
  });
  delete Extra.GROUPS.spc;
  delete Extra.GROUPS.tests;
  Object.keys(Extra.GROUPS)
    .filter((t) => !t.startsWith("st_"))
    .forEach((e) => {
      const a = Extra.GROUPS[e];
      delete Extra.GROUPS[e];
      Extra.GROUPS[e] = a;
    });
})();
