/* Distribution plots and fitting. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const { col, num, sel, text, py: l } = Extra;
  Extra.group("dist", "Probability distributions", "Phân bố xác suất");
  const s = Object.entries(Dist.D).map(([t, n]) => [t, n.name, n.name]);
  const o = ["#CF272D", "#15803D", "#AC6D9A"];
  const h = (t, n, a) =>
    Array.from(
      {
        length: a,
      },
      (e, i) => t + ((n - t) * i) / (a - 1),
    );
  function c(t) {
    const n = t.num(t.v.c).filter((t) => t !== null);
    if (n.length < 3) {
      t.fail("At least 3 numbers are needed.", "Cần ít nhất 3 số.");
    }
    return n;
  }
  function m(t) {
    const n = Math.min(...t);
    const a = Math.max(...t);
    const e = Math.max(5, Math.min(40, Math.ceil(Math.sqrt(t.length))));
    const width = (a - n) / e || 1;
    const r = Array(e).fill(0);
    t.forEach((t) => r[Math.min(e - 1, Math.floor((t - n) / width))]++);
    return {
      x: r.map((t, a) => n + width * (a + 0.5)),
      y: r.map((n) => n / (t.length * width)),
      width,
    };
  }
  const u = (t) => ({
    type: "bar",
    x: t.x,
    y: t.y,
    width: t.width,
    name: "data",
    marker: {
      color: "#7B9FC3",
      line: {
        color: "#fff",
        width: 1,
      },
    },
  });
  const d = (t, n, a, color, i) =>
    Object.assign(
      {
        type: "scatter",
        mode: "lines",
        x: t,
        y: n,
        name: a,
        line: {
          color,
        },
      },
      i,
    );
  const p = (title, traces, a) =>
    Object.assign(
      {
        title,
        traces,
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map((t) => {
            var n;
            if (t.type === "bar") {
              n = a.hist;
              return `ax.bar(${l(n.x)}, ${l(n.y)}, width=${n.width}, color="#7B9FC3", label="data")`;
            } else if (t.mode === "markers") {
              return `ax.plot(${l(t.x)}, ${l(t.y)}, "o", label=${l(t.name)})`;
            } else {
              return ((t) =>
                t.line.shape === "hv"
                  ? `ax.step(${l(t.x)}, ${l(t.y)}, where="post", color=${l(t.line.color)}, label=${l(t.name)})`
                  : `ax.plot(${l(t.x)}, ${l(t.y)}, color=${l(t.line.color)}, label=${l(t.name)})`)(t);
            }
          }),
          "ax.legend()",
          `ax.set_title(${l(title)})`,
        ],
      },
      a,
    );
  function f(t, a, e, i, r, color) {
    const s = Dist.D[t];
    const o = e === "cdf" ? s.cdf : s.pdf;
    if (s.discrete) {
      const c = h(Math.max(0, Math.floor(i)), Math.ceil(r), Math.ceil(r) - Math.max(0, Math.floor(i)) + 1);
      const m = e === "cdf" && c.length ? Dist.cumulative(t, a, c[c.length - 1]) : null;
      return {
        type: "scatter",
        mode: "markers",
        x: c,
        y: c.map((t) => (m ? m[t] : o(t, ...a))),
        name: s.fn,
        marker: {
          color,
          size: 9,
        },
        line: {
          color,
        },
      };
    }
    const c = h(i, r, 300);
    return d(
      c,
      c.map((t) => {
        const n = o(t, ...a);
        if (Number.isFinite(n)) {
          return n;
        } else {
          return null;
        }
      }),
      s.fn,
      color,
    );
  }
  const g = (t, a, e) => Dist.D[t].params.map((t, n) => `${t} = ${e(a[n])}`).join(", ");
  Extra.add("distfit", {
    group: "dist",
    name: ["Fit a distribution to data", "Khớp phân bố vào dữ liệu"],
    fn: "distribution / probability",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      sel("dist", "Distribution", "Phân bố", s),
      sel("view", "View", "Cách xem", [
        ["pdf", "Histogram + density", "Histogram + mật độ"],
        ["cdf", "Cumulative (CDF)", "Tích luỹ (CDF)"],
        ["prob", "Probability plot (Q-Q)", "Đồ thị xác suất (Q-Q)"],
      ]),
      text(
        "trials",
        "Binomial only: number of trials n (empty = largest value)",
        "Chỉ cho nhị thức: số phép thử n (trống = giá trị lớn nhất)",
        "",
      ),
    ],
    draw(t) {
      const a = c(t);
      const e = t.v.dist;
      const i = Dist.D[e];
      if (i.discrete && Math.max(...a) > 100000) {
        t.fail(
          "Values are too large for a discrete distribution (max 100 000).",
          "Giá trị quá lớn cho phân bố rời rạc (tối đa 100.000).",
        );
      }
      const r = Dist.fit(e, a, Number(t.v.trials));
      if (e === "binomial" && r && r.params[0] !== Number(t.v.trials)) {
        t.note(
          "n was taken as the largest value; enter the true number of trials to get a meaningful p.",
          "n đang lấy bằng giá trị lớn nhất; hãy nhập đúng số phép thử để p có ý nghĩa.",
        );
      }
      if (!i.fit && !i.start) {
        t.fail(
          'This distribution has no data fit. Use "Distribution curve".',
          'Phân bố này không ước lượng từ dữ liệu. Hãy dùng "Đường phân bố".',
        );
      }
      if (!r) {
        t.fail(
          "This distribution cannot describe these data (wrong range: e.g. needs positive, 0–1 or whole numbers).",
          "Phân bố này không hợp với dữ liệu (sai miền: cần số dương, trong 0–1, hoặc số nguyên).",
        );
      }
      const l = e === "normal" || e === "lognormal";
      t.stat(
        l ? "Parameters (σ with n − 1)" : "Parameters (MLE)",
        l ? "Tham số (σ chia n − 1)" : "Tham số (hợp lý cực đại)",
        g(e, r.params, t.fmt),
      );
      if (l) {
        t.note(
          "σ here is the usual sample standard deviation (divide by n − 1). Pure maximum likelihood divides by n and gives a slightly smaller σ, so log-likelihood, AIC and BIC can differ a little from other software.",
          "σ ở đây là độ lệch chuẩn mẫu thông thường (chia n − 1). Ước lượng hợp lý cực đại thuần chia cho n nên σ nhỏ hơn một chút; vì vậy log-likelihood, AIC, BIC có thể lệch nhẹ so với phần mềm khác.",
        );
      }
      t.stat(
        "Log-likelihood / AIC / BIC",
        "Log-likelihood / AIC / BIC",
        `${t.fmt(r.logLik)} / ${t.fmt(r.aic)} / ${t.fmt(r.bic)}`,
      );
      const s = `${i.fn}: ${t.head[t.v.c]}`;
      const b = Dist.ecdf(a);
      const y = i.discrete ? 0 : b.x[0] - (b.x[b.x.length - 1] - b.x[0]) * 0.1;
      const x = b.x[b.x.length - 1] + (b.x[b.x.length - 1] - b.x[0]) * 0.1;
      if (t.v.view === "prob") {
        const l = Math.max(1, Math.ceil(a.length / 400));
        const o = b.x.map((t, n) => n).filter((t) => t % l === 0 || t === a.length - 1);
        if (l > 1) {
          t.note(
            `Probability plot shows ${o.length} of ${a.length} points.`,
            `Đồ thị xác suất hiện ${o.length} trên ${a.length} điểm.`,
          );
        }
        const h = i.discrete
          ? Dist.cumulative(e, r.params, Math.ceil(Dist.quantile(e, 1 - 0.25 / a.length, r.params)) + 2)
          : null;
        const c = (t) => {
          if (!h) {
            return Dist.quantile(e, t, r.params);
          }
          let a = 0;
          let i = h.length - 1;
          while (a < i) {
            const n = (a + i) >> 1;
            if (h[n] < t) {
              a = n + 1;
            } else {
              i = n;
            }
          }
          return a;
        };
        const m = o.map((t) => c((t + 0.5) / a.length));
        const u = [b.x[0], b.x[b.x.length - 1]];
        const f = [
          {
            type: "scatter",
            mode: "markers",
            x: m,
            y: o.map((t) => b.x[t]),
            name: "data",
          },
          d(u, u, "y = x", "#CF272D"),
        ];
        return p(s, f, {
          xTitle: t.tr("Theoretical quantile", "Phân vị lý thuyết"),
          yTitle: t.head[t.v.c],
        });
      }
      if (t.v.view === "cdf") {
        return p(
          s,
          [
            d(b.x, b.F, "ECDF", "#2F6CB6", {
              line: {
                color: "#2F6CB6",
                shape: "hv",
              },
            }),
            f(e, r.params, "cdf", y, x, o[0]),
          ],
          {
            yTitle: "F(x)",
          },
        );
      }
      const hist = i.discrete
        ? (() => {
            const t = h(0, b.x[b.x.length - 1], b.x[b.x.length - 1] + 1);
            const n = new Map();
            a.forEach((t) => n.set(t, (n.get(t) || 0) + 1));
            return {
              x: t,
              y: t.map((t) => (n.get(t) || 0) / a.length),
              width: 0.8,
            };
          })()
        : m(a);
      return p(s, [u(hist), f(e, r.params, "pdf", y, x, o[0])], {
        hist,
        yTitle: i.discrete ? "P(X = k)" : t.tr("Density", "Mật độ"),
      });
    },
  });
  Extra.add("distrank", {
    group: "dist",
    name: ["Compare all distributions (best fit)", "So sánh mọi phân bố (khớp nhất)"],
    fn: "fitting",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      sel("kind", "These data are", "Dữ liệu này là", [
        ["cont", "Measurements (continuous)", "Số đo (liên tục)"],
        ["count", "Counts (0, 1, 2…)", "Số đếm (0, 1, 2…)"],
      ]),
    ],
    draw(t) {
      const a = c(t);
      const e = t.v.kind === "count";
      const i = a.every((t) => t >= 0 && Number.isInteger(t));
      if (e && !i) {
        t.fail("Counts must be whole numbers 0, 1, 2…", "Số đếm phải là số nguyên 0, 1, 2…");
      }
      if (!e && i && new Set(a).size <= 30) {
        t.note(
          'All values are whole numbers: if they are counts, choose "Counts".',
          'Mọi giá trị là số nguyên: nếu là số đếm, hãy chọn "Số đếm".',
        );
      }
      const r = Object.keys(Dist.D)
        .filter((t) => Dist.D[t].group === "data" || (e && Dist.D[t].group === "discrete"))
        .filter(
          (t) =>
            !!Dist.D[t].discrete === e &&
            !["gp", "uniform", "loguniform", "triangular", "bernoulli", "unid", "binomial"].includes(t),
        )
        .map((t) => ({
          id: t,
          f: Dist.fit(t, a),
        }))
        .filter((t) => t.f)
        .sort((t, n) => t.f.aic - n.f.aic);
      if (!r.length) {
        t.fail("No distribution could be fitted.", "Không khớp được phân bố nào.");
      }
      r.slice(0, 8).forEach((a, e) =>
        t.stat(
          `${e + 1}. ${Dist.D[a.id].fn}`,
          `${e + 1}. ${Dist.D[a.id].fn}`,
          `AIC ${t.fmt(a.f.aic)} · ${g(a.id, a.f.params, t.fmt)}`,
        ),
      );
      t.note(
        "Lowest AIC is only the best of this list; check the probability plot and the process knowledge.",
        "AIC thấp nhất chỉ là tốt nhất trong danh sách này; hãy xem đồ thị xác suất và hiểu biết về quá trình.",
      );
      const l = Math.min(...a);
      const s = Math.max(...a);
      const h = (s - l) * 0.1;
      const hist = m(a);
      const b = r.slice(0, 3).map((t, n) => f(t.id, t.f.params, "pdf", l - h, s + h, o[n]));
      return p(`${t.head[t.v.c]}: top ${b.length}`, e ? b : [u(hist), ...b], {
        hist,
      });
    },
  });
  Extra.add("distplot", {
    group: "dist",
    name: ["Distribution curve (no data)", "Đường phân bố (không cần dữ liệu)"],
    fn: "pdf / cdf",
    noData: true,
    controls: [
      sel("dist", "Distribution", "Phân bố", s),
      sel("what", "Show", "Hiện", [
        ["pdf", "Density / probability", "Mật độ / xác suất"],
        ["cdf", "Cumulative (CDF)", "Tích luỹ (CDF)"],
      ]),
      text(
        "p",
        "Parameters, separated by ; (empty = example)",
        "Tham số, cách nhau bằng ; (trống = ví dụ)",
        "",
      ),
    ],
    draw(t) {
      const a = t.v.dist;
      const e = Dist.D[a];
      const i = t.v.p.trim() ? t.v.p.split(";").map((t) => Number(t.trim().replace(",", "."))) : e.d;
      t.note(`Parameters in order: ${e.params.join("; ")}`, `Thứ tự tham số: ${e.params.join("; ")}`);
      if (!Dist.valid(e, i)) {
        t.fail(
          `Invalid parameters. ${e.fn} needs: ${e.params.join("; ")}`,
          `Tham số không hợp lệ. ${e.fn} cần: ${e.params.join("; ")}`,
        );
      }
      if (e.discrete && i.some((t) => t > 100000)) {
        t.fail(
          "Parameters too large (max 100 000 for discrete distributions).",
          "Tham số quá lớn (tối đa 100.000 với phân bố rời rạc).",
        );
      }
      let r = Dist.quantile(a, 0.001, i);
      let l = Dist.quantile(a, 0.999, i);
      if (e.discrete) {
        r = Math.max(0, Math.floor(r) - 1);
        l = Math.min(Math.ceil(l) + 1, r + 2000);
      }
      t.stat("Parameters", "Tham số", g(a, i, t.fmt));
      return p(`${e.fn}: ${g(a, i, t.fmt)}`, [f(a, i, t.v.what, r, l, "#2F6CB6")], {
        xTitle: "x",
        yTitle: t.v.what,
      });
    },
  });
  Extra.add("kde", {
    group: "dist",
    name: ["Kernel density (ksdensity)", "Mật độ hạt nhân (ksdensity)"],
    fn: "density / kde",
    controls: [col("c", "Data column", "Cột dữ liệu")],
    draw(t) {
      const a = c(t);
      const e = Dist.kde(a);
      const hist = m(a);
      t.stat("Bandwidth", "Độ rộng hạt nhân", t.fmt(e.h));
      return p(`ksdensity: ${t.head[t.v.c]}`, [u(hist), d(e.x, e.y, "KDE", "#CF272D")], {
        hist,
      });
    },
  });
  Extra.add("ecdf", {
    group: "dist",
    name: ["Empirical CDF", "CDF thực nghiệm"],
    fn: "ecdf / empirical",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      sel("shape", "Shape", "Dạng", [
        ["hv", "Steps (empirical)", "Bậc thang (thực nghiệm)"],
        ["linear", "Piecewise linear", "Tuyến tính từng đoạn"],
      ]),
    ],
    draw(t) {
      const a = Dist.ecdf(c(t));
      return p(
        `ECDF: ${t.head[t.v.c]}`,
        [
          d(a.x, a.F, "ECDF", "#2F6CB6", {
            line: {
              color: "#2F6CB6",
              shape: t.v.shape,
            },
          }),
        ],
        {
          yTitle: "F(x)",
        },
      );
    },
  });
  Extra.add("gmm", {
    group: "dist",
    name: ["Gaussian mixture (1 variable)", "Hỗn hợp Gauss (1 biến)"],
    fn: "mixture / gmm",
    controls: [col("c", "Data column", "Cột dữ liệu"), num("k", "Number of components", "Số thành phần", 2)],
    draw(t) {
      const a = c(t);
      if (a.every((t) => t === a[0])) {
        t.fail(
          "All values are identical, so there is no mixture to find.",
          "Mọi giá trị giống hệt nhau nên không có hỗn hợp nào để tách.",
        );
      }
      const e = Math.floor(Number(t.v.k));
      const i = e >= 1 && e <= 5 ? Dist.gmm(a, e) : null;
      if (!i) {
        t.fail(
          "Use 1–5 components and at least 3 values per component.",
          "Chọn 1–5 thành phần và ít nhất 3 giá trị cho mỗi thành phần.",
        );
      }
      i.forEach((n, a) =>
        t.stat(
          `Component ${a + 1}`,
          `Thành phần ${a + 1}`,
          `w = ${t.fmt(n.w)}, mu = ${t.fmt(n.mu)}, sigma = ${t.fmt(n.sigma)}`,
        ),
      );
      const hist = m(a);
      const l = Math.min(...a);
      const s = Math.max(...a);
      const o = h(l - hist.width * 2, s + hist.width * 2, 300);
      const f = o.map((t) => i.reduce((a, e) => a + e.w * Dist.D.normal.pdf(t, e.mu, e.sigma), 0));
      return p(`GMM (${e}): ${t.head[t.v.c]}`, [u(hist), d(o, f, "GMM", "#CF272D")], {
        hist,
      });
    },
  });
  const b = (t, n, a, e, i) => [
    "fig, ax = plt.subplots(figsize=(8, 6))",
    `ax.contour(${l(t)}, ${l(n)}, ${l(a)}, levels=12)`,
    ...(i ? [`ax.plot(${l(i.x)}, ${l(i.y)}, ".", color="black")`] : []),
    `ax.set_title(${l(e)})`,
  ];
  Extra.add("bivar", {
    group: "dist",
    name: ["Bivariate normal / t", "Chuẩn / t hai biến"],
    fn: "bivariate",
    controls: [
      col("a", "Column X", "Cột X"),
      col("b", "Column Y", "Cột Y"),
      sel("kind", "Distribution", "Phân bố", [
        ["n", "Multivariate normal", "Chuẩn nhiều biến"],
        ["t", "Multivariate t (ν = 4)", "t nhiều biến (ν = 4)"],
      ]),
    ],
    draw(t) {
      const a = t.num(t.v.a);
      const e = t.num(t.v.b);
      const i = a.map((t, n) => t !== null && e[n] !== null);
      const r = a.filter((t, n) => i[n]);
      const l = e.filter((t, n) => i[n]);
      const s = r.length;
      const o = (t) => t.reduce((t, n) => t + n, 0) / t.length;
      const c = o(r);
      const m = o(l);
      const u = Math.sqrt(r.reduce((t, n) => t + (n - c) ** 2, 0) / (s - 1));
      const d = Math.sqrt(l.reduce((t, n) => t + (n - m) ** 2, 0) / (s - 1));
      const p = r.reduce((t, n, a) => t + (n - c) * (l[a] - m), 0) / ((s - 1) * u * d);
      if (!!(s < 3) || !(Math.abs(p) < 0.999999)) {
        t.fail("Needs 3+ pairs that are not on one line.", "Cần từ 3 cặp số không nằm trên một đường thẳng.");
      }
      const f = h(c - u * 3.5, c + u * 3.5, 70);
      const g = h(m - d * 3.5, m + d * 3.5, 70);
      const y = g.map((a) => f.map((e) => Dist.bvn(e, a, c, m, u, d, p, t.v.kind === "t" ? 4 : 0)));
      t.stat(
        "Means / SD",
        "Trung bình / độ lệch chuẩn",
        `${t.fmt(c)}, ${t.fmt(m)} / ${t.fmt(u)}, ${t.fmt(d)}`,
      );
      t.stat("Correlation ρ", "Hệ số tương quan ρ", t.fmt(p));
      const title = `${t.head[t.v.a]} × ${t.head[t.v.b]}`;
      return {
        title,
        traces: [
          {
            type: "contour",
            x: f,
            y: g,
            z: y,
            contours: {
              coloring: "lines",
            },
            showscale: false,
          },
          {
            type: "scatter",
            mode: "markers",
            x: r,
            y: l,
            marker: {
              color: "#1C1C1C",
              size: 5,
            },
          },
        ],
        legend: false,
        xTitle: t.head[t.v.a],
        yTitle: t.head[t.v.b],
        py: b(f, g, y, title, {
          x: r,
          y: l,
        }),
      };
    },
  });
  Extra.add("copula", {
    group: "dist",
    name: ["Copula density", "Mật độ copula"],
    fn: "copula",
    noData: true,
    controls: [
      sel("kind", "Family", "Họ", [
        ["gaussian", "Gaussian"],
        ["t", "t (ν = 4)"],
        ["clayton", "Clayton"],
        ["frank", "Frank"],
        ["gumbel", "Gumbel"],
      ]),
      num("th", "Parameter (ρ or θ)", "Tham số (ρ hoặc θ)", ""),
    ],
    draw(t) {
      const a = t.v.kind;
      const e = {
        gaussian: 0.6,
        t: 0.6,
        clayton: 2,
        frank: 5,
        gumbel: 2,
      }[a];
      const i = t.v.th.trim() ? t.n("th") : e;
      if (
        !(a === "gaussian" || a === "t"
          ? i > -1 && i < 1
          : a === "clayton"
            ? i > 0
            : a === "frank"
              ? i !== 0 && i !== null
              : i >= 1)
      ) {
        t.fail(
          "Valid range: ρ in (−1, 1); Clayton θ > 0; Frank θ ≠ 0; Gumbel θ ≥ 1.",
          "Miền hợp lệ: ρ trong (−1, 1); Clayton θ > 0; Frank θ ≠ 0; Gumbel θ ≥ 1.",
        );
      }
      const r = h(0.02, 0.98, 49);
      const l = r.map((t) => r.map((e) => Dist.copula(a, e, t, i)));
      const title = `${a} copula (${t.fmt(i)})`;
      return {
        title,
        traces: [
          {
            type: "contour",
            x: r,
            y: r,
            z: l,
            ncontours: 20,
            colorscale: window.HEATSCALE,
          },
        ],
        xTitle: "u",
        yTitle: "v",
        py: b(r, r, l, title),
      };
    },
  });
})();
