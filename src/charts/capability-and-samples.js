/* Capability variants, sample statistics, gauge study Type 3. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const Spc = window.Spc;
  const { col, num, sel, text, py: s } = Extra;
  const r = (t) => t.reduce((t, e) => t + e, 0);
  const h = (t) => r(t) / t.length;
  const c = (t) =>
    Math.sqrt(
      ((t) => {
        const e = h(t);
        return r(t.map((t) => (t - e) ** 2)) / (t.length - 1);
      })(t),
    );
  const m = (t) => {
    const e = String(t).trim().replace(",", ".");
    if (e === "") {
      return null;
    } else {
      return Number(e);
    }
  };
  const u = (t) => (t < 0.001 ? "< 0.001" : t.toFixed(3));
  const p = (t, e, n) => {
    const a = t.num(t.v[e]).filter((t) => t !== null);
    if (a.length < n) {
      t.fail(`Needs at least ${n} values.`, `Cần ít nhất ${n} dữ liệu.`);
    }
    return a;
  };
  const g = (t, n) => Dist.gammaP(n / 2, t / 2);
  const d = (t, e, n) => ({
    type: "bar",
    x: t,
    y: e,
    name: n,
    marker: {
      color: "#9AC8EC",
      line: {
        color: "#303030",
        width: 1,
      },
    },
  });
  Extra.add("gagetype3", {
    group: "spc",
    name: ["Gage study Type 3 (no operator)", "Nghiên cứu thiết bị đo Type 3 (không có người đo)"],
    fn: "gage type 3",
    controls: [
      col("a", "1st reading (one row per part)", "Lần đo 1 (mỗi dòng một mẫu)"),
      col("b", "2nd reading", "Lần đo 2", {
        pick: 1,
      }),
      col("c", "3rd reading (optional)", "Lần đo 3 (tuỳ chọn)", {
        optional: true,
      }),
      text("tol", "Tolerance USL − LSL (optional)", "Dung sai USL − LSL (tuỳ chọn)", ""),
      sel("layout", "Table layout", "Dạng bảng", [
        ["wide", "One column per reading", "Mỗi cột một lần đo"],
        ["stacked", "Column 1 = part number, column 2 = readings", "Cột 1 là mã mẫu, cột 2 là số đo"],
      ]),
    ],
    draw(t) {
      const e = ["a", "b", "c"].filter((e) => Number(t.v[e]) >= 0);
      if (new Set(e.map((e) => t.v[e])).size !== e.length) {
        t.fail("Pick a different column for each reading.", "Mỗi lần đo phải là một cột khác nhau.");
      }
      const n = e.map((e) => t.num(t.v[e]));
      let a = n[0].map((t, e) => n.map((t) => t[e])).filter((t) => t.every((t) => t !== null));
      if (t.v.layout === "stacked" && e.length !== 2) {
        t.fail("Stacked data needs exactly two columns.", "Dữ liệu xếp chồng cần đúng hai cột.");
      }
      if (e.length === 2) {
        const e = new Map();
        a.forEach(([t, n]) => {
          if (!e.has(t)) {
            e.set(t, []);
          }
          e.get(t).push(n);
        });
        const n = [...new Set([...e.values()].map((t) => t.length))];
        const l = [...e.keys()].every(Number.isInteger) && n.length === 1 && n[0] >= 2;
        if (t.v.layout === "stacked") {
          if (!l) {
            t.fail(
              "Column 1 must be part numbers, each repeated the same number of times.",
              "Cột 1 phải là mã mẫu, mỗi mã lặp đúng số lần như nhau.",
            );
          }
          a = [...e.values()];
          t.note(
            "Column 1 read as the part number, column 2 as the readings (stacked data).",
            "Đã hiểu cột 1 là mã mẫu, cột 2 là số đo (dữ liệu xếp chồng).",
          );
        } else if (l) {
          t.note(
            "Column 1 looks like a part number: if so, set Table layout to stacked.",
            "Cột 1 giống mã mẫu: nếu đúng vậy hãy chọn Dạng bảng là xếp chồng.",
          );
        }
      }
      const l = a.length;
      const i = a.length ? a[0].length : e.length;
      const o = m(t.v.tol);
      if (l < 5) {
        t.fail("Needs at least 5 parts (25 is usual).", "Cần ít nhất 5 mẫu (thường 25).");
      }
      if (o !== null && !(o > 0)) {
        t.fail("Tolerance must be a positive number.", "Dung sai phải là số dương.");
      }
      const c = a.map(h);
      const u = h(c);
      const p = (i * r(c.map((t) => (t - u) ** 2))) / (l - 1);
      const g = r(a.map((t, e) => r(t.map((t) => (t - c[e]) ** 2)))) / (l * (i - 1));
      const d = Math.sqrt(g);
      const b = Math.sqrt(Math.max(0, (p - g) / i));
      const f = Math.hypot(d, b);
      const y = t.fmt;
      if (!(f > 0)) {
        t.fail("All readings are equal.", "Mọi số đo bằng nhau.");
      }
      const v = (d * 100) / f;
      const k = o === null ? null : (d * 600) / o;
      const x = k === null ? v : k;
      const $ = d > 0 ? Math.max(1, Math.floor((b * 1.41) / d)) : null;
      t.stat("Repeatability standard deviation", "Độ lệch chuẩn lặp lại", y(d));
      t.stat("Part-to-part standard deviation", "Độ lệch chuẩn giữa các mẫu", y(b));
      t.stat("%GRR of study variation", "%GRR theo biến động nghiên cứu", `${y(v)}%`);
      if (k !== null) {
        t.stat("%GRR of tolerance (6 × s)", "%GRR theo dung sai (6 × s)", `${y(k)}%`);
      }
      t.stat("Number of distinct categories", "Số nhóm phân biệt được (ndc)", $ === null ? "—" : String($));
      t.stat("Parts / readings per part", "Số mẫu / số lần đo mỗi mẫu", `${l} / ${i}`);
      t.stat(
        "Conclusion (10% / 30% rule)",
        "Kết luận (mức 10% / 30%)",
        x <= 10
          ? l < 25
            ? t.tr("Preliminary: within 10%, but too few parts", "Sơ bộ: trong mức 10% nhưng còn ít mẫu")
            : t.tr("Acceptable", "Đạt")
          : x <= 30
            ? t.tr("Marginal", "Chấp nhận có điều kiện")
            : t.tr("Not acceptable", "Không đạt"),
      );
      if (l < 25) {
        t.note(
          "Fewer than 25 parts: the estimate is rough. The usual Type 3 study has 25 parts measured twice.",
          "Dưới 25 mẫu: ước lượng còn thô. Type 3 thường dùng 25 mẫu, mỗi mẫu đo 2 lần.",
        );
      }
      const C = a.map((t, e) => e + 1);
      const title = `Type 3: %GRR = ${y(x)}%`;
      return {
        traces: e.map((e, n) => ({
          type: "scatter",
          mode: "markers",
          x: C,
          y: a.map((t) => t[n]),
          name: t.safe(t.head[t.v[e]]),
        })),
        title,
        xTitle: t.tr("Part", "Mẫu"),
        yTitle: t.tr("Reading", "Số đo"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...e.map((t, e) => `ax.plot(${s(C)}, ${s(a.map((t) => t[e]))}, "o")`),
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  Extra.add("describe", {
    group: "tests",
    name: ["Descriptive statistics", "Thống kê mô tả"],
    fn: "mean std skewness kurtosis",
    controls: [col("c", "Data column", "Cột dữ liệu")],
    draw(a) {
      const l = p(a, "c", 3);
      const i = l.length;
      const o = c(l);
      const m = h(l);
      const g = l.slice().sort((t, e) => t - e);
      const d = a.fmt;
      if (!(o > 0)) {
        a.fail("All values are equal.", "Mọi dữ liệu bằng nhau.");
      }
      const b = (t) => {
        const e = Math.min(i, Math.max(1, (i + 1) * t));
        const n = Math.floor(e);
        return g[n - 1] + (e - n) * ((g[n] ?? g[n - 1]) - g[n - 1]);
      };
      const f = r(l.map((t) => ((t - m) / o) ** 3));
      const y = r(l.map((t) => ((t - m) / o) ** 4));
      const v = i > 2 ? (f * i) / ((i - 1) * (i - 2)) : null;
      const k =
        i > 3
          ? (y * i * (i + 1)) / ((i - 1) * (i - 2) * (i - 3)) - ((i - 1) ** 2 * 3) / ((i - 2) * (i - 3))
          : null;
      const x = Extra.stats.ttest1(l, 0, "two", 0.95);
      const $ = [
        Math.sqrt(((i - 1) * o * o) / Dist.quantile("chi2", 0.975, [i - 1])),
        Math.sqrt(((i - 1) * o * o) / Dist.quantile("chi2", 0.025, [i - 1])),
      ];
      a.stat("N", "N", String(i));
      a.stat("Mean", "Trung bình", d(m));
      a.stat("Standard error of mean", "Sai số chuẩn của trung bình", d(o / Math.sqrt(i)));
      a.stat("Standard deviation", "Độ lệch chuẩn", d(o));
      a.stat("Variance", "Phương sai", d(o * o));
      a.stat(
        "Coefficient of variation",
        "Hệ số biến thiên",
        m === 0 ? "—" : `${d((o * 100) / Math.abs(m))}%`,
      );
      a.stat(
        "Minimum / Q1 / median",
        "Nhỏ nhất / Q1 / trung vị",
        `${d(g[0])} / ${d(b(0.25))} / ${d(b(0.5))}`,
      );
      a.stat(
        "Q3 / maximum / range",
        "Q3 / lớn nhất / khoảng biến thiên",
        `${d(b(0.75))} / ${d(g[i - 1])} / ${d(g[i - 1] - g[0])}`,
      );
      if (v !== null) {
        a.stat("Skewness", "Hệ số bất đối xứng (skewness)", d(v));
      }
      if (k !== null) {
        a.stat("Excess kurtosis", "Hệ số nhọn dư (excess kurtosis = kurtosis − 3)", d(k));
      }
      a.stat("95% interval for the mean", "Khoảng tin cậy 95% của trung bình", `${d(x.lo)} … ${d(x.hi)}`);
      a.stat(
        "95% interval for the standard deviation",
        "Khoảng tin cậy 95% của độ lệch chuẩn",
        `${d($[0])} … ${d($[1])}`,
      );
      const C = Spc.andersonDarling(l);
      if (C) {
        a.stat("Normality, Anderson-Darling p", "Phân bố chuẩn, Anderson-Darling p", u(C.p));
      }
      const title = `${a.tr("Histogram", "Biểu đồ tần số")}: ${a.head[a.v.c]}`;
      return {
        traces: [
          {
            type: "histogram",
            x: l,
            name: a.safe(a.head[a.v.c]),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
        ],
        title,
        xTitle: a.head[a.v.c],
        yTitle: a.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${s(l)}, bins="auto")`,
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  Extra.add("var1", {
    group: "tests",
    name: ["One-sample variance test (chi-square)", "Kiểm định phương sai một mẫu (khi bình phương)"],
    fn: "variance",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      text("s0", "Claimed standard deviation σ0", "Độ lệch chuẩn cần so σ0", ""),
      sel("alt", "Alternative", "Giả thuyết đối", [
        ["two", "Not equal ≠", "Khác ≠"],
        ["less", "Less than <", "Nhỏ hơn <"],
        ["greater", "Greater than >", "Lớn hơn >"],
      ]),
    ],
    draw(t) {
      const n = p(t, "c", 3);
      const a = n.length;
      const l = c(n);
      const i = m(t.v.s0);
      const o = t.fmt;
      if (i === null || !(i > 0)) {
        t.fail("Enter σ0 (a positive number).", "Hãy nhập σ0 (số dương).");
      }
      const r = ((a - 1) * l * l) / (i * i);
      const h = g(r, a - 1);
      const d = t.v.alt === "less" ? h : t.v.alt === "greater" ? 1 - h : Math.min(1, Math.min(h, 1 - h) * 2);
      t.stat("N / standard deviation", "N / độ lệch chuẩn", `${a} / ${o(l)}`);
      t.stat("Chi-square / degrees of freedom", "Khi bình phương / bậc tự do", `${o(r)} / ${a - 1}`);
      t.stat("p-value", "Giá trị p", u(d));
      t.stat(
        "95% interval for σ",
        "Khoảng tin cậy 95% của σ",
        `${o(Math.sqrt(((a - 1) * l * l) / Dist.quantile("chi2", 0.975, [a - 1])))} … ${o(Math.sqrt(((a - 1) * l * l) / Dist.quantile("chi2", 0.025, [a - 1])))}`,
      );
      t.stat(
        "Conclusion",
        "Kết luận",
        d < 0.05
          ? t.tr("p < 0.05: reject H0", "p < 0,05: bác bỏ H0")
          : t.tr("p ≥ 0.05: not enough evidence", "p ≥ 0,05: chưa đủ bằng chứng"),
      );
      t.note("This test assumes normal data.", "Kiểm định này giả định dữ liệu theo phân bố chuẩn.");
      const title = `σ0 = ${o(i)}, s = ${o(l)}`;
      return {
        traces: [
          {
            type: "histogram",
            x: n,
            name: t.safe(t.head[t.v.c]),
            marker: {
              color: "#9AC8EC",
            },
          },
        ],
        title,
        xTitle: t.head[t.v.c],
        yTitle: t.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${s(n)}, bins="auto")`,
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  Extra.add("gof", {
    group: "tests",
    name: ["Chi-square goodness-of-fit", "Kiểm định khi bình phương độ phù hợp"],
    fn: "goodness",
    controls: [
      col("o", "Observed counts column", "Cột số đếm quan sát"),
      col("e", "Expected ratios column (empty = all equal)", "Cột tỉ lệ kỳ vọng (trống = bằng nhau)", {
        optional: true,
      }),
    ],
    draw(t) {
      const e = Number(t.v.e) >= 0;
      const n = t.num(t.v.o);
      const a = e ? t.num(t.v.e) : null;
      const l = n.map((t, n) => t !== null && (!e || a[n] !== null));
      const i = n.filter((t, e) => l[e]);
      const o = e ? a.filter((t, e) => l[e]) : i.map(() => 1);
      const h = i.length;
      const c = r(i);
      const m = t.fmt;
      if (h < 2 || i.some((t) => t < 0 || !Number.isInteger(t)) || !(c > 0) || o.some((t) => !(t > 0))) {
        t.fail(
          "Needs at least 2 categories, whole non-negative counts and positive expected ratios.",
          "Cần ít nhất 2 nhóm, số đếm nguyên không âm và tỉ lệ kỳ vọng dương.",
        );
      }
      const p = o.map((t) => (c * t) / r(o));
      const b = r(i.map((t, e) => (t - p[e]) ** 2 / p[e]));
      const f = 1 - g(b, h - 1);
      t.stat("Categories / total count", "Số nhóm / tổng số đếm", `${h} / ${c}`);
      t.stat("Chi-square / degrees of freedom", "Khi bình phương / bậc tự do", `${m(b)} / ${h - 1}`);
      t.stat("p-value", "Giá trị p", u(f));
      t.stat(
        "Conclusion",
        "Kết luận",
        f < 0.05
          ? t.tr("p < 0.05: does not fit the expected ratios", "p < 0,05: không khớp tỉ lệ kỳ vọng")
          : t.tr(
              "p ≥ 0.05: no evidence against the expected ratios",
              "p ≥ 0,05: chưa có bằng chứng là không khớp",
            ),
      );
      if (p.some((t) => t < 5)) {
        t.note(
          "Some expected counts are below 5; combine categories if possible.",
          "Có số đếm kỳ vọng dưới 5; nên gộp nhóm nếu được.",
        );
      }
      const y = i.map((t, e) => String(e + 1));
      const title = `χ² = ${m(b)}, p = ${u(f)}`;
      return {
        traces: [
          d(y, i, t.tr("Observed", "Quan sát")),
          {
            type: "scatter",
            mode: "lines+markers",
            x: y,
            y: p,
            name: t.tr("Expected", "Kỳ vọng"),
            line: {
              color: "#CF272D",
            },
          },
        ],
        title,
        xTitle: t.tr("Category (row number)", "Nhóm (số thứ tự dòng)"),
        yTitle: t.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${s(y)}, ${s(i)})`,
          `ax.plot(${s(y)}, ${s(p)}, "o-r")`,
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  const b = (t) => {
    const e = t.map((t, e) => [t, e]).sort((t, e) => t[0] - e[0]);
    const n = new Array(t.length);
    for (let t = 0; t < e.length;) {
      let a = t;
      while (a < e.length && e[a][0] === e[t][0]) {
        a++;
      }
      for (let l = t; l < a; l++) {
        n[e[l][1]] = (t + a + 1) / 2;
      }
      t = a;
    }
    return n;
  };
  const f = (t, e) =>
    col(t, `Column ${e} (optional)`, `Cột ${e} (tuỳ chọn)`, {
      optional: true,
    });
  Extra.add("corr", {
    group: "tests",
    name: ["Correlation matrix (Pearson / Spearman)", "Ma trận tương quan (Pearson / Spearman)"],
    fn: "correlation",
    controls: [
      col("a", "Column 1", "Cột 1"),
      col("b", "Column 2", "Cột 2", {
        pick: 1,
      }),
      f("c", 3),
      f("d", 4),
      f("e", 5),
      sel("method", "Method", "Phương pháp", [
        ["pearson", "Pearson", "Pearson"],
        ["spearman", "Spearman (ranks)", "Spearman (theo hạng)"],
      ]),
    ],
    draw(t) {
      const n = [...new Set(["a", "b", "c", "d", "e"].map((e) => Number(t.v[e])).filter((t) => t >= 0))];
      if (n.length < 2) {
        t.fail("Pick at least 2 different columns.", "Chọn ít nhất 2 cột khác nhau.");
      }
      const a = n.map((e) => t.num(e));
      const l = a[0].map((t, e) => a.every((t) => t[e] !== null));
      let i = a.map((t) => t.filter((t, e) => l[e]));
      const o = i[0].length;
      const r = t.fmt;
      if (o < 3) {
        t.fail("Needs at least 3 complete rows.", "Cần ít nhất 3 dòng đủ dữ liệu.");
      }
      if (t.v.method === "spearman") {
        i = i.map(b);
      }
      const c = n.map((e) => t.safe(t.head[e]));
      const m = i.map((t) =>
        i.map((e) =>
          ((t, e) => {
            const n = h(t);
            const a = h(e);
            let l = 0;
            let i = 0;
            let o = 0;
            t.forEach((t, s) => {
              l += (t - n) * (e[s] - a);
              i += (t - n) ** 2;
              o += (e[s] - a) ** 2;
            });
            if (i > 0 && o > 0) {
              return l / Math.sqrt(i * o);
            } else {
              return null;
            }
          })(t, e),
        ),
      );
      if (m.some((t) => t.some((t) => t === null))) {
        t.fail("A column has no variation.", "Có cột không thay đổi giá trị.");
      }
      const p = (t) =>
        Math.abs(t) >= 0.999999999999999
          ? 0
          : Dist.D.t.cdf(-Math.abs(t) * Math.sqrt((o - 2) / (1 - t * t)), o - 2) * 2;
      for (let e = 0; e < n.length; e++) {
        for (let a = e + 1; a < n.length; a++) {
          t.stat(
            `r, p: ${t.head[n[e]]} × ${t.head[n[a]]}`,
            `r, p: ${t.head[n[e]]} × ${t.head[n[a]]}`,
            `${r(m[e][a])} ; p ${u(p(m[e][a]))}`,
          );
        }
      }
      t.stat("N", "N", String(o));
      t.note("Correlation does not prove cause.", "Tương quan không chứng minh quan hệ nhân quả.");
      const title = t.tr("Correlation matrix", "Ma trận tương quan");
      return {
        traces: [
          {
            type: "heatmap",
            x: c,
            y: c,
            z: m,
            zmin: -1,
            zmax: 1,
            colorscale: "RdBu",
            reversescale: false,
            text: m.map((t) => t.map((t) => t.toFixed(2))),
            texttemplate: "%{text}",
          },
        ],
        layout: {
          yaxis: {
            autorange: "reversed",
          },
        },
        title,
        py: [
          "fig, ax = plt.subplots(figsize=(7, 6))",
          `im = ax.imshow(${s(m)}, vmin=-1, vmax=1, cmap="RdBu_r")`,
          "fig.colorbar(im)",
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  Extra.add("probcalc", {
    group: "tests",
    name: ["Probability calculator", "Máy tính xác suất"],
    fn: "quantile",
    noData: true,
    controls: [
      sel("dist", "Distribution", "Phân bố", [
        ["normal", "Normal (μ, σ)", "Chuẩn (μ, σ)"],
        ["binomial", "Binomial (n, p)", "Nhị thức (n, p)"],
        ["poisson", "Poisson (λ)", "Poisson (λ)"],
        ["exponential", "Exponential (mean)", "Mũ (trung bình)"],
      ]),
      num("a", "1st parameter (μ, n, λ or mean)", "Tham số 1 (μ, n, λ hoặc trung bình)", 0),
      num("b", "2nd parameter (σ or p)", "Tham số 2 (σ hoặc p)", 1),
      text("x", "Value x → probability", "Giá trị x → xác suất", "1.96"),
      text("q", "Probability → value (0 to 1, optional)", "Xác suất → giá trị (0 đến 1, tuỳ chọn)", ""),
    ],
    draw(t) {
      const n = t.v.dist;
      const a = t.n("a");
      const l = t.n("b");
      const i = m(t.v.x);
      const o = m(t.v.q);
      const h = t.fmt;
      const c = n === "binomial" || n === "poisson";
      if (n === "normal" && !(l > 0)) {
        t.fail("σ must be positive.", "σ phải dương.");
      }
      if (n === "binomial" && (!Number.isInteger(a) || !(a >= 1) || !(a <= 1000) || !(l >= 0) || !(l <= 1))) {
        t.fail("n: whole number 1–1000; p: 0 to 1.", "n: số nguyên 1–1000; p: từ 0 đến 1.");
      }
      if ((n === "poisson" || n === "exponential") && (!(a > 0) || (n === "poisson" && !(a <= 500)))) {
        t.fail(
          "The first parameter must be positive (λ at most 500).",
          "Tham số 1 phải dương (λ tối đa 500).",
        );
      }
      if (i === null || !Number.isFinite(i)) {
        t.fail("Enter x.", "Hãy nhập x.");
      }
      if (o !== null && (!(o > 0) || !(o < 1))) {
        t.fail("The probability must be between 0 and 1.", "Xác suất phải trong khoảng 0 đến 1.");
      }
      let u;
      let p;
      let g;
      let d;
      let b = null;
      let f = null;
      if (c) {
        const t = (t) =>
          n === "binomial"
            ? ((t, n, a) =>
                t < 0 || t > n
                  ? 0
                  : a <= 0
                    ? +(t === 0)
                    : a >= 1
                      ? +(t === n)
                      : Math.exp(
                          Dist.lgam(n + 1) -
                            Dist.lgam(t + 1) -
                            Dist.lgam(n - t + 1) +
                            t * Math.log(a) +
                            (n - t) * Math.log(1 - a),
                        ))(t, a, l)
            : ((t, n) => (t < 0 ? 0 : Math.exp(t * Math.log(n) - n - Dist.lgam(t + 1))))(t, a);
        const s = n === "binomial" ? a : Math.ceil(a + Math.sqrt(a) * 8 + 10);
        u = Array.from(
          {
            length: s + 1,
          },
          (t, e) => e,
        );
        p = u.map(t);
        g = r(p.filter((t, e) => e <= i));
        d = Math.max(0, 1 - r(p.filter((t, e) => e < i)));
        b = Number.isInteger(i) ? t(i) : 0;
        if (o !== null) {
          let t = 0;
          f = u.find((e) => (t += p[e]) >= o - 1e-12) ?? s;
        }
      } else {
        const t = n === "normal" ? [a, l] : [a];
        const s = Dist.D[n];
        g = s.cdf(i, ...t);
        d = 1 - g;
        if (o !== null) {
          f = Dist.quantile(n, o, t);
        }
        const r = n === "normal" ? a - l * 4 : 0;
        const h = n === "normal" ? a + l * 4 : a * 7;
        u = Array.from(
          {
            length: 201,
          },
          (t, e) => r + (e * (h - r)) / 200,
        );
        p = u.map((e) => s.pdf(e, ...t));
      }
      t.stat(`P(X ≤ ${h(i)})`, `P(X ≤ ${h(i)})`, g.toFixed(6));
      t.stat(c ? `P(X ≥ ${h(i)})` : `P(X > ${h(i)})`, c ? `P(X ≥ ${h(i)})` : `P(X > ${h(i)})`, d.toFixed(6));
      if (b !== null) {
        t.stat(`P(X = ${h(i)})`, `P(X = ${h(i)})`, b.toFixed(6));
      }
      if (f !== null) {
        t.stat(`Smallest x with P(X ≤ x) ≥ ${o}`, `x nhỏ nhất có P(X ≤ x) ≥ ${o}`, h(f));
      }
      const title = `${n} (${h(a)}${n === "normal" || n === "binomial" ? `, ${h(l)}` : ""})`;
      return {
        traces: [
          c
            ? {
                type: "bar",
                x: u,
                y: p,
                marker: {
                  color: u.map((t) => (t <= i ? "#2F6CB6" : "#CFCFCF")),
                },
                name: "P(X = k)",
              }
            : {
                type: "scatter",
                mode: "lines",
                x: u,
                y: p,
                name: "f(x)",
              },
          ...(c
            ? []
            : [
                {
                  type: "scatter",
                  mode: "lines",
                  x: u.filter((t) => t <= i),
                  y: p.filter((t, e) => u[e] <= i),
                  fill: "tozeroy",
                  name: "P(X ≤ x)",
                  line: {
                    width: 0,
                  },
                  fillcolor: "rgba(47,108,182,0.3)",
                },
              ]),
        ],
        title,
        xTitle: "x",
        yTitle: c ? t.tr("Probability", "Xác suất") : t.tr("Density", "Mật độ"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          c ? `ax.bar(${s(u)}, ${s(p)})` : `ax.plot(${s(u)}, ${s(p)})`,
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  const y = [
    ["auto", "Best fit (lowest AIC)", "Tự chọn (AIC nhỏ nhất)"],
    ["normal", "Normal", "Chuẩn"],
    ["lognormal", "Lognormal", "Lô-ga chuẩn"],
    ["weibull", "Weibull", "Weibull"],
    ["gamma", "Gamma", "Gamma"],
    ["exponential", "Exponential", "Mũ"],
    ["logistic", "Logistic", "Logistic"],
    ["loglogistic", "Log-logistic", "Log-logistic"],
  ];
  const v = [3, 4, 5, 6];
  const k = (t) =>
    t >= 2 ? "A++" : t >= 1.67 ? "A+" : t >= 1.33 ? "A" : t >= 1 ? "B" : t >= 0.67 ? "C" : "D";
  Extra.add("capsigma", {
    group: "spc",
    name: [
      "Capability by sigma level (3σ–6σ), choose distribution",
      "Năng lực theo mức sigma (3σ–6σ), chọn phân bố",
    ],
    fn: "sigma level percentile capability",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      sel("level", "Required level", "Mức yêu cầu", [
        ["4", "4σ (Ppk ≥ 1.33), usual", "4σ (Ppk ≥ 1,33), thông dụng"],
        ["3", "3σ (Ppk ≥ 1.00)", "3σ (Ppk ≥ 1,00)"],
        ["5", "5σ (Ppk ≥ 1.67)", "5σ (Ppk ≥ 1,67)"],
        ["6", "6σ (Ppk ≥ 2.00)", "6σ (Ppk ≥ 2,00)"],
      ]),
      sel("model", "Distribution model", "Mô hình phân bố", y),
    ],
    draw(t) {
      const n = p(t, "c", 10);
      const a = m(t.v.lsl);
      const l = m(t.v.usl);
      const i = Number(t.v.level) || 4;
      const o = t.fmt;
      if (a === null && l === null) {
        t.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (a !== null && !Number.isFinite(a)) ||
        (l !== null && !Number.isFinite(l)) ||
        (a !== null && l !== null && a >= l)
      ) {
        t.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      const r = y
        .slice(1)
        .map((t) => t[0])
        .filter((t) => Dist.D[t])
        .map((t) => ({
          id: t,
          fit: Dist.fit(t, n),
        }))
        .filter((t) => t.fit && Number.isFinite(t.fit.aic))
        .sort((t, e) => t.fit.aic - e.fit.aic);
      const h = t.v.model && t.v.model !== "auto" ? r.find((e) => e.id === t.v.model) : r[0];
      if (!h) {
        t.fail(
          "This distribution cannot be fitted to these data (for example zero or negative values).",
          "Không khớp được phân bố này với dữ liệu (ví dụ có số 0 hoặc số âm).",
        );
      }
      const c = Dist.D[h.id];
      const u = h.fit.params;
      const g = (t) => Dist.quantile(h.id, Dist.D.normal.cdf(t, 0, 1), u);
      const d = g(0);
      const b = g(-3);
      const f = g(3);
      const x = Math.min(
        l === null ? Infinity : (l - d) / (f - d),
        a === null ? Infinity : (d - a) / (d - b),
      );
      const $ = ((a === null ? 0 : c.cdf(a, ...u)) + (l === null ? 0 : 1 - c.cdf(l, ...u))) * 1000000;
      const C = y.find((t) => t[0] === h.id);
      t.stat("Distribution used", "Phân bố đang dùng", t.tr(C[1], C[2]));
      t.stat("Ppk (percentile method, overall)", "Ppk (phương pháp phân vị, toàn bộ)", o(x));
      t.stat("Expected out of limits (ppm)", "Ngoài giới hạn dự kiến (ppm)", o($));
      const w = Math.min(
        l === null
          ? Infinity
          : -Dist.quantile("normal", Math.min(0.5, Math.max(1e-16, 1 - c.cdf(l, ...u))), [0, 1]),
        a === null
          ? Infinity
          : -Dist.quantile("normal", Math.min(0.5, Math.max(1e-16, c.cdf(a, ...u))), [0, 1]),
      );
      t.stat("Ppk (Z-score method, for comparison)", "Ppk (cách Z-score, để đối chiếu)", o(w / 3));
      t.stat("Grade", "Xếp hạng", k(x));
      for (const e of v) {
        const n = g(-e);
        const a = g(e);
        const l = x >= e / 3 - 1e-9;
        t.stat(
          `${e}σ: Ppk ≥ ${(e / 3).toFixed(2)}`,
          `${e}σ: Ppk ≥ ${(e / 3).toFixed(2)}`,
          `${l ? t.tr("PASS", "ĐẠT") : t.tr("FAIL", "KHÔNG ĐẠT")} ; ${t.tr(`±${e}σ spread`, `dải ±${e}σ`)} ${o(n)} … ${o(a)}`,
        );
      }
      if (r.length > 1) {
        t.stat(
          "Models by AIC (smaller is better)",
          "Xếp mô hình theo AIC (nhỏ hơn là khớp hơn)",
          r
            .slice(0, 4)
            .map((t) => `${y.find((e) => e[0] === t.id)[1]} ${t.fit.aic.toFixed(1)}`)
            .join(", "),
        );
      }
      t.note(
        "Levels are read as Ppk ≥ level ÷ 3 with no 1.5σ shift. Check how your company or customer defines them.",
        "Mức được hiểu là Ppk ≥ mức ÷ 3, không cộng dịch chuyển 1,5σ. Hãy đối chiếu định nghĩa của công ty hoặc khách hàng.",
      );
      if (n.length < 100) {
        t.note(
          "Fewer than 100 values: the tails of the fitted model are uncertain.",
          "Dưới 100 dữ liệu: phần đuôi của mô hình chưa chắc chắn.",
        );
      }
      const S = Math.min(g(-i), ...n, a === null ? d : a);
      const M = Math.max(g(i), ...n, l === null ? d : l);
      const L = Array.from(
        {
          length: 200,
        },
        (t, e) => S + (e * (M - S)) / 199,
      );
      const P = L.map((t) => c.pdf(t, ...u));
      const N = [
        ["LSL", a, "#CF272D"],
        ["USL", l, "#CF272D"],
        [`−${i}σ`, g(-i), "#AC6D9A"],
        [`+${i}σ`, g(i), "#AC6D9A"],
      ].filter((t) => t[1] !== null);
      const title = `${t.head[t.v.c]}: Ppk = ${o(x)} (${C[1]})`;
      return {
        traces: [
          {
            type: "histogram",
            x: n,
            histnorm: "probability density",
            name: t.tr("Data", "Dữ liệu"),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: L,
            y: P,
            name: t.tr("Fitted model", "Mô hình khớp"),
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {
          shapes: N.map((t) => ({
            type: "line",
            x0: t[1],
            x1: t[1],
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color: t[2],
              dash: "dash",
            },
          })),
          annotations: N.map((t) => ({
            x: t[1],
            yref: "paper",
            y: 1,
            yanchor: "bottom",
            showarrow: false,
            text: t[0],
            font: {
              color: t[2],
            },
          })),
        },
        title,
        xTitle: t.head[t.v.c],
        yTitle: t.tr("Density", "Mật độ"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${s(n)}, bins="auto", density=True)`,
          `ax.plot(${s(L)}, ${s(P)}, color="red")`,
          ...N.map((t) => `ax.axvline(${t[1]}, ls="--")`),
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  Extra.add("cpkmonth", {
    group: "spc",
    name: ["Capability by month / period (Cpk, Ppk, Cmk)", "Năng lực theo tháng / kỳ (Cpk, Ppk, Cmk)"],
    fn: "capability by group",
    controls: [
      col("c", "Measurement column", "Cột số đo"),
      col("g", "Month / period column", "Cột tháng / kỳ", {
        pick: 1,
        any: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      sel("index", "Index judged", "Chỉ số dùng để kết luận", [
        ["cpk", "Cpk (short-term spread)", "Cpk (biến động ngắn hạn)"],
        ["ppk", "Ppk (overall spread)", "Ppk (biến động toàn bộ)"],
        ["cmk", "Cmk (machine run)", "Cmk (chạy máy)"],
      ]),
      text(
        "need",
        "Required value (empty: Cmk 1.67, else 1.33)",
        "Giá trị yêu cầu (trống: Cmk 1,67; còn lại 1,33)",
        "",
      ),
    ],
    draw(t) {
      const e = t.num(t.v.c);
      const n = t.text(t.v.g);
      const a = m(t.v.lsl);
      const l = m(t.v.usl);
      const i = t.v.index || "cpk";
      const o = m(t.v.need) ?? (i === "cmk" ? 1.67 : 1.33);
      const u = t.fmt;
      if (t.v.c === t.v.g) {
        t.fail("Measurement and period must be different columns.", "Cột số đo và cột kỳ phải khác nhau.");
      }
      if (a === null && l === null) {
        t.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (a !== null && !Number.isFinite(a)) ||
        (l !== null && !Number.isFinite(l)) ||
        (a !== null && l !== null && a >= l)
      ) {
        t.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      const p = new Map();
      e.forEach((t, e) => {
        if (t !== null && n[e] !== "") {
          if (!p.has(n[e])) {
            p.set(n[e], []);
          }
          p.get(n[e]).push(t);
        }
      });
      if (!p.size || p.size > 60) {
        t.fail("Needs 1 to 60 periods.", "Cần từ 1 đến 60 kỳ.");
      }
      const g = (t, e) =>
        Math.min(l === null ? Infinity : (l - t) / (e * 3), a === null ? Infinity : (t - a) / (e * 3));
      const d = [...p].map(([t, e]) => {
        if (e.length < 2) {
          return {
            name: t,
            n: e.length,
          };
        }
        const n = h(e);
        const a = c(e);
        const l = r(e.slice(1).map((t, n) => Math.abs(t - e[n]))) / (e.length - 1) / 1.128;
        const cpk = l > 0 ? g(n, l) : null;
        const ppk = a > 0 ? g(n, a) : null;
        return {
          name: t,
          n: e.length,
          m: n,
          cpk,
          ppk,
          judged: i === "cpk" ? cpk : ppk,
        };
      });
      const b = (e) =>
        e.judged === null || e.judged === undefined
          ? t.tr("Not enough data", "Chưa đủ dữ liệu")
          : e.judged >= o
            ? "Capable"
            : "Not capable";
      const yTitle = i === "cpk" ? "Cpk" : i === "ppk" ? "Ppk" : "Cmk";
      for (const e of d) {
        t.stat(
          e.name,
          e.name,
          e.judged === null || e.judged === undefined
            ? `n = ${e.n} ; ${b(e)}`
            : `n = ${e.n} ; ${i === "cmk" ? `Cmk ${u(e.ppk)}` : `Cpk ${e.cpk === null ? "—" : u(e.cpk)} ; Ppk ${u(e.ppk)}`} ; ${k(e.judged)} ; ${b(e)}`,
        );
      }
      const y = d.filter((t) => t.judged >= o).length;
      t.stat("Periods capable", "Số kỳ đạt (capable)", `${y} / ${d.length}`);
      if (d.some((t) => t.n < (i === "cmk" ? 50 : 30))) {
        t.note(
          "Some periods have few values; their index is uncertain.",
          "Có kỳ ít dữ liệu; chỉ số của kỳ đó chưa chắc chắn.",
        );
      }
      if (i === "cpk") {
        t.note(
          "Cpk uses the average moving range of consecutive values (subgroup size 1).",
          "Cpk dùng độ rộng trượt trung bình của các số đo liên tiếp (cỡ nhóm 1).",
        );
      }
      const v = d.map((e) => t.safe(e.name));
      const x = d.map((t) => t.judged ?? null);
      const title = `${yTitle}: ${t.head[t.v.c]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines+markers+text",
            x: v,
            y: x,
            name: yTitle,
            text: x.map((t) => (t === null ? "" : t.toFixed(2))),
            textposition: "top center",
            marker: {
              size: 9,
              color: d.map((t) => (t.judged >= o ? "#15803D" : "#CF272D")),
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: v,
            y: v.map(() => o),
            name: t.tr("Required", "Yêu cầu"),
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          },
        ],
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: t.head[t.v.g],
        yTitle,
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${s(d.map((t) => t.name))}, ${s(x)}, "o-")`,
          `ax.axhline(${o}, color="red", ls="--")`,
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
  Extra.add("capbatch", {
    group: "spc",
    name: ["Capability across batches (between / within)", "Năng lực nhiều lô (giữa lô / trong lô)"],
    fn: "between within capability batch",
    controls: [
      col("c", "Measurement column", "Cột số đo"),
      col("g", "Batch / lot column", "Cột lô / mẻ (lot, batch)", {
        pick: 1,
        any: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      num("need", "Required value", "Giá trị yêu cầu", 1.33),
      sel("judge", "Judge by", "Đánh giá theo", [
        ["lot", "Each lot separately", "Từng lô riêng"],
        ["all", "All lots together", "Gộp mọi lô"],
      ]),
      sel("small", "Small lots (below 125 values)", "Lô ít mẫu (dưới 125)", [
        ["same", "Same required value", "Giữ nguyên ngưỡng"],
        ["step", "Raise the limit in steps of 0.33", "Nâng ngưỡng theo bậc 0,33"],
        ["table", "My own table (below)", "Bảng ngưỡng của tôi (ô bên dưới)"],
      ]),
      text(
        "table",
        "My limit table: count:limit ; …",
        "Bảng ngưỡng: số mẫu:ngưỡng ; … (vd 25:2.28; 75:1.78; 125:1.33)",
        "",
      ),
    ],
    draw(t) {
      const n = t.num(t.v.c);
      const a = t.text(t.v.g);
      const l = m(t.v.lsl);
      const i = m(t.v.usl);
      const o = t.n("need");
      const u = t.fmt;
      if (t.v.c === t.v.g) {
        t.fail("Measurement and batch must be different columns.", "Cột số đo và cột lô phải khác nhau.");
      }
      if (l === null && i === null) {
        t.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (l !== null && !Number.isFinite(l)) ||
        (i !== null && !Number.isFinite(i)) ||
        (l !== null && i !== null && l >= i)
      ) {
        t.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      const p = new Map();
      n.forEach((t, e) => {
        if (t !== null && a[e] !== "") {
          if (!p.has(a[e])) {
            p.set(a[e], []);
          }
          p.get(a[e]).push(t);
        }
      });
      const g = [...p].map(([t, e]) => ({
        name: t,
        v: e,
        n: e.length,
        m: h(e),
      }));
      if (g.length < 2 || g.length > 100 || g.some((t) => t.n < 2)) {
        t.fail(
          "Needs 2 to 100 batches with at least 2 values each.",
          "Cần từ 2 đến 100 lô, mỗi lô ít nhất 2 số đo.",
        );
      }
      const d = g.flatMap((t) => t.v);
      const b = d.length;
      const f = g.length;
      const y = h(d);
      const v = r(g.map((t) => r(t.v.map((e) => (e - t.m) ** 2)))) / (b - f);
      const k = r(g.map((t) => t.n * (t.m - y) ** 2)) / (f - 1);
      const x = b - f + 1;
      const $ = Math.sqrt(2 / (x - 1)) * Math.exp(Dist.lgam(x / 2) - Dist.lgam((x - 1) / 2));
      const C = Math.sqrt(v) / $;
      const w = r(g.slice(1).map((t, e) => Math.abs(t.m - g[e].m))) / (f - 1);
      const S = Math.sqrt(Math.max(0, (w / 1.128) ** 2 - (C * C * r(g.map((t) => 1 / t.n))) / f));
      const M = Math.hypot(C, S);
      const L = c(d);
      if (!(C > 0)) {
        t.fail("No variation inside the batches.", "Trong mỗi lô các số đo giống hệt nhau.");
      }
      const P = (t, e) =>
        Math.min(i === null ? Infinity : (i - t) / (e * 3), l === null ? Infinity : (t - l) / (e * 3));
      const N = k / v > 0 ? 1 - Dist.D.f.cdf(k / v, f - 1, b - f) : 1;
      const q = P(y, C);
      const T = P(y, L);
      const D = g.map((t) => P(t.m, c(t.v) || C));
      let A = null;
      if (t.v.small === "table") {
        A = String(t.v.table)
          .split(";")
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => t.split(":").map((t) => Number(t.trim().replace(",", "."))))
          .sort((t, e) => t[0] - e[0]);
        if (!A.length || !!A.some((t) => t.length !== 2 || !(t[0] > 0) || !(t[1] > 0))) {
          t.fail(
            "Type your table as count:limit ; count:limit, e.g. 25:2.28; 75:1.78; 125:1.33",
            "Nhập bảng dạng số mẫu:ngưỡng ; số mẫu:ngưỡng, ví dụ 25:2.28; 75:1.78; 125:1.33",
          );
        }
        if (g.some((t) => t.n < A[0][0])) {
          t.fail(
            `Your table starts at ${A[0][0]} values: a lot has fewer.`,
            `Bảng của bạn bắt đầu từ ${A[0][0]} số đo: có lô ít hơn thế.`,
          );
        }
        t.note(
          "A lot between two rows takes the row below (the stricter one).",
          "Lô nằm giữa hai dòng thì lấy dòng dưới (ngưỡng chặt hơn).",
        );
      }
      t.note(
        "Each lot is judged by Ppk (overall spread of that lot): one lot alone does not prove stability, so Cpk is shown for information only.",
        "Từng lô được xét theo Ppk (độ phân tán toàn bộ của lô): một lô riêng chưa chứng minh được quá trình ổn định, nên Cpk chỉ để tham khảo.",
      );
      const E = (e) =>
        A
          ? ([...A].reverse().find((t) => t[0] <= e)?.[1] ?? A[0][1])
          : t.v.small !== "step" || e >= 125
            ? o
            : Math.round((o + (e >= 100 ? 1 : e >= 50 ? 2 : 3) / 3 + 0.004) * 100) / 100;
      const U = D.filter((t, e) => t >= E(g[e].n)).length;
      const F = (t, e = b) => (t >= E(e) ? "Capable" : "Not capable");
      if (t.v.judge !== "all") {
        t.stat(
          "Conclusion (each lot judged on its own)",
          "Kết luận (đánh giá từng lô)",
          `${U === f ? "Capable" : "Not capable"} ; ${U} / ${f}`,
        );
      } else {
        t.stat("Conclusion (all lots together)", "Kết luận (gộp mọi lô)", F(T));
      }
      t.stat(
        "All batches together: Ppk (what the customer receives)",
        "Gộp mọi lô: Ppk (đúng với hàng giao đi)",
        `${u(T)} ; ${F(T)}`,
      );
      t.stat(
        "Between / within: Cpk",
        "Giữa và trong lô (between/within): Cpk",
        `${u(P(y, M))} ; ${F(P(y, M))}`,
      );
      t.stat(
        "Within batch only: Cpk at the overall mean",
        "Chỉ trong lô: Cpk tại trung bình chung",
        `${u(q)} ; ${F(q)}`,
      );
      t.stat("Standard deviation within / between", "Độ lệch chuẩn trong lô / giữa lô", `${u(C)} / ${u(S)}`);
      t.stat(
        "Share of variation from batch shifts",
        "Phần biến động do lệch giữa các lô",
        `${u((S * 100 * S) / (M * M))}%`,
      );
      t.stat(
        "Batch means differ? (ANOVA p)",
        "Trung bình các lô có khác nhau? (ANOVA p)",
        N < 0.001 ? "p < 0.001" : u(N),
      );
      t.stat("Batches capable on their own", "Số lô tự đạt", `${U} / ${f}`);
      g.slice(0, 40).forEach((e, n) =>
        t.stat(
          e.name,
          e.name,
          `n = ${e.n} ; X̄ ${u(e.m)} ; Ppk ${u(D[n])} ; Cpk (MR) ${u(((t) => (t.v.length > 1 ? P(t.m, r(t.v.slice(1).map((e, n) => Math.abs(e - t.v[n]))) / (t.v.length - 1) / 1.128) : NaN))(e))} ; ${t.tr("required", "yêu cầu")} ${u(E(e.n))} ; ${F(D[n], e.n)}`,
        ),
      );
      if (g.some((t) => t.n < 25)) {
        t.note(
          "Some lots have fewer than 25 values: avoid this, their Cpk is very uncertain.",
          "Có lô dưới 25 số đo: nên tránh, Cpk của lô đó rất kém chắc chắn.",
        );
      }
      if (T < o && U === f) {
        t.note(
          "Every batch passes alone but the total fails: the problem is the shift between batches (material, setup, mould), not the spread inside a batch.",
          "Từng lô đều đạt nhưng gộp lại thì không: vấn đề là lệch giữa các lô (vật liệu, chỉnh máy, khuôn), không phải biến động trong lô.",
        );
      }
      t.note(
        "Between-batch spread is estimated from the moving range of the batch means, so keep the batches in production order.",
        "Độ lệch giữa lô ước lượng từ độ rộng trượt của trung bình các lô, nên dữ liệu phải xếp đúng thứ tự sản xuất.",
      );
      t.note(
        "Judging lot by lot should be agreed in writing with the customer or quality department.",
        "Đánh giá riêng từng lô cần được khách hàng hoặc bộ phận chất lượng chấp thuận bằng văn bản.",
      );
      const G = ["#2F6CB6", "#129ECB", "#54954F", "#AC6D9A", "#A0745C", "#12687A"];
      let K = 0;
      const traces = [];
      g.forEach((e, n) => {
        const a = e.v.map(() => ++K);
        const color = G[n % G.length];
        traces.push({
          type: "scatter",
          mode: "markers",
          x: a,
          y: e.v,
          name: t.safe(e.name),
          marker: {
            color,
            size: 6,
          },
          showlegend: false,
        });
        traces.push({
          type: "scatter",
          mode: "lines",
          x: [a[0] - 0.4, a[a.length - 1] + 0.4],
          y: [e.m, e.m],
          line: {
            color,
            width: 3,
          },
          showlegend: false,
          hoverinfo: "skip",
        });
      });
      let R = 0;
      const shapes = [
        ["LSL", l],
        ["USL", i],
      ]
        .filter((t) => t[1] !== null)
        .map((t) => ({
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: t[1],
          y1: t[1],
          line: {
            color: "#CF272D",
            dash: "dash",
          },
        }));
      g.slice(0, -1).forEach((t) => {
        R += t.n;
        shapes.push({
          type: "line",
          x0: R + 0.5,
          x1: R + 0.5,
          yref: "paper",
          y0: 0,
          y1: 1,
          line: {
            color: "#8F8F8F",
            dash: "dot",
          },
        });
      });
      let j = 0;
      const annotations = g
        .map((e) => {
          const n = {
            x: j + (e.n + 1) / 2,
            yref: "paper",
            y: 1,
            yanchor: "bottom",
            showarrow: false,
            text: t.safe(e.name),
          };
          j += e.n;
          return n;
        })
        .slice(0, 25);
      const title = `${t.head[t.v.c]}: ${t.tr("steps by batch", "bậc thang theo lô")}`;
      return {
        traces,
        layout: {
          shapes,
          annotations,
        },
        title,
        xTitle: t.tr("Order", "Thứ tự"),
        yTitle: t.head[t.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(10, 5))",
          `ax.plot(range(1, ${b + 1}), ${s(d)}, ".")`,
          ...[l, i].filter((t) => t !== null).map((t) => `ax.axhline(${t}, color="red", ls="--")`),
          `ax.set_title(${s(title)})`,
        ],
      };
    },
  });
})();
