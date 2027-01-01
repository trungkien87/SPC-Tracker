/* Analyses from summary data: means, nested ANOVA, uncertainty budget, Weibayes. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const Spc = window.Spc;
  const { col, num, sel, text, py: r } = Extra;
  const c = Extra.stats;
  const { sum, fTail, tCdf, pText, conf, CONF, add } = c.util;
  const g = (t, n) => Dist.quantile("t", 1 - t / 2, [n]);
  const $ = (t) => {
    const e = String(t ?? "")
      .trim()
      .replace(",", ".");
    if (e === "") {
      return null;
    } else {
      return Number(e);
    }
  };
  const b = (t, e) => {
    if (new Set(e.map(Number)).size !== e.length) {
      t.fail("Each role must be a different column.", "Mỗi vai trò phải là một cột khác nhau.");
    }
  };
  const y = (t, e) => Number(t.v[e]) >= 0;
  function summary(t, e, n) {
    const a = t.length;
    const i = sum(t);
    const s = sum(t.map((t, n) => t * e[n])) / i;
    const ssb = sum(t.map((t, n) => t * (e[n] - s) ** 2));
    const ssw = sum(t.map((t, e) => (t - 1) * n[e] ** 2));
    const df1 = a - 1;
    const df2 = i - a;
    const d = ssb / df1 / (ssw / df2);
    const f = {
      N: i,
      ssb,
      ssw,
      df1,
      df2,
      f: d,
      p: ssw > 0 ? fTail(d, df1, df2) : null,
      sp: Math.sqrt(ssw / df2),
      welch: null,
      pairs: [],
    };
    if (n.every((t) => t > 0)) {
      const i = t.map((t, e) => t / n[e] ** 2);
      const s = sum(i);
      const o = sum(i.map((t, n) => t * e[n])) / s;
      const r = sum(i.map((e, n) => (1 - e / s) ** 2 / (t[n] - 1)));
      const p = sum(i.map((t, n) => t * (e[n] - o) ** 2)) / df1 / (1 + (((a - 2) * 2) / (a * a - 1)) * r);
      const d = (a * a - 1) / (r * 3);
      f.welch = {
        f: p,
        df1,
        df2: d,
        p: fTail(p, df1, d),
      };
      for (let i = 0; i < a; i++) {
        for (let s = i + 1; s < a; s++) {
          const o = n[i] ** 2 / t[i];
          const r = n[s] ** 2 / t[s];
          const h = Math.sqrt(o + r);
          const l = (o + r) ** 2 / ((o * o) / (t[i] - 1) + (r * r) / (t[s] - 1));
          const m = e[i] - e[s];
          f.pairs.push({
            i,
            j: s,
            d: m,
            se: h,
            df: l,
            p:
              a === 2
                ? tCdf(-Math.abs(m / h), l) * 2
                : Math.min(1, Math.max(0, 1 - c.ptukey((Math.abs(m) / h) * Math.SQRT2, a, l))),
          });
        }
      }
    }
    return f;
  }
  function weibayes(t, n, a, i, s) {
    const o = Math.max(...t);
    const r = sum(t.map((t, e) => n[e] * (t / o) ** a));
    const chi = Dist.quantile("chi2", s, [i * 2 + 2]);
    const eta = o * (r / (chi / 2)) ** (1 / a);
    return {
      eta,
      chi,
      at: (t) => Math.exp(-((t / eta) ** a)),
      life: (t) => eta * (-Math.log(1 - t)) ** (1 / a),
    };
  }
  function budget(t) {
    const part = t.map((t) => Math.abs(t.c) * t.u);
    const n = Math.sqrt(sum(part.map((t) => t * t)));
    const a = sum(t.map((t, n) => (Number.isFinite(t.df) ? part[n] ** 4 / t.df : 0)));
    return {
      part,
      uc: n,
      veff: a > 0 ? n ** 4 / a : Infinity,
    };
  }
  Object.assign(c, {
    summary,
    weibayes,
    budget,
  });
  const w = [
    [/^(|normal|chuẩn|std|a)$/i, 1],
    [/^(rect.*|uniform|chữ nhật|hcn|đều)$/i, Math.sqrt(3)],
    [/^(tri.*|tam giác)$/i, Math.sqrt(6)],
    [/^(u|arcsine|u-shape.*|chữ u)$/i, Math.SQRT2],
  ];
  Extra.add("gumbudget", {
    group: "spc",
    name: [
      "Uncertainty budget from a table (GUM, sensitivity coefficients)",
      "Ngân sách độ không đảm bảo đo dạng bảng (GUM, có hệ số nhạy)",
    ],
    fn: "gum welch satterthwaite sensitivity",
    controls: [
      col("name", "Component name column", "Cột tên thành phần", {
        pick: 0,
        any: true,
      }),
      col("u", "Value column (standard u, U or half-width)", "Cột giá trị (u chuẩn, U hoặc nửa độ rộng)", {
        loose: true,
        pick: 1,
      }),
      col(
        "d",
        "Divisor column: number, normal, rect, tri, u (optional)",
        "Cột số chia: số, chuẩn, chữ nhật, tam giác, u (tuỳ chọn)",
        {
          pick: 2,
          optional: true,
          any: true,
        },
      ),
      col("c", "Sensitivity coefficient column (optional)", "Cột hệ số nhạy (tuỳ chọn)", {
        loose: true,
        pick: 3,
        optional: true,
      }),
      col("df", "Degrees of freedom column (optional)", "Cột bậc tự do (tuỳ chọn)", {
        loose: true,
        pick: 4,
        optional: true,
      }),
      sel("mode", "Values are", "Giá trị là", [
        ["abs", "Absolute", "Tuyệt đối"],
        ["rel", "Relative (fraction of the result)", "Tương đối (phần của kết quả)"],
        ["pct", "Relative, in %", "Tương đối, tính bằng %"],
      ]),
      text("y", "Measurement result", "Kết quả đo", ""),
      sel("k", "Coverage factor", "Hệ số phủ", [
        ["two", "k = 2", "k = 2"],
        ["t95", "t, 95%", "t, 95%"],
        ["t9545", "t, 95.45%", "t, 95,45%"],
      ]),
    ],
    draw(e) {
      const a = ["d", "c", "df"].filter((t) => y(e, t));
      b(e, [e.v.name, e.v.u, ...a.map((t) => e.v[t])]);
      const i = e.num(e.v.u);
      const s = e.text(e.v.name);
      const o = y(e, "d") ? e.text(e.v.d) : null;
      const c = y(e, "c") ? e.num(e.v.c) : null;
      const h = y(e, "df") ? e.num(e.v.df) : null;
      const l = $(e.v.y);
      const u = e.v.mode !== "abs";
      const m = e.fmt;
      const p = [];
      if (l !== null && !Number.isFinite(l)) {
        e.fail("Check the measurement result.", "Kiểm tra lại kết quả đo.");
      }
      if (u && !l) {
        e.fail(
          "Relative values need the measurement result (not zero).",
          "Giá trị tương đối cần có kết quả đo (khác 0).",
        );
      }
      i.forEach((t, n) => {
        if (t === null && !String(s[n]).trim()) {
          return;
        }
        const a = n + 1;
        const i = o
          ? ((t) => {
              const e = String(t ?? "").trim();
              const n = w.find((t) => t[0].test(e));
              if (n) {
                return n[1];
              }
              const a = $(e.replace(/^k\s*=\s*/i, ""));
              if (a > 0) {
                return a;
              } else {
                return null;
              }
            })(o[n])
          : 1;
        if (t === null || t < 0) {
          e.fail(
            `Row ${a}: the value must be a number, 0 or more.`,
            `Dòng ${a}: giá trị phải là số không âm.`,
          );
        }
        if (i === null) {
          e.fail(
            `Row ${a}: divisor "${o[n]}" is not understood. Use a number, normal, rect, tri or u.`,
            `Dòng ${a}: không hiểu số chia "${o[n]}". Hãy dùng số, chuẩn, chữ nhật, tam giác hoặc u.`,
          );
        }
        if (!!h && h[n] !== null && !(h[n] > 0)) {
          e.fail(`Row ${a}: degrees of freedom must be positive.`, `Dòng ${a}: bậc tự do phải là số dương.`);
        }
        p.push({
          name: String(s[n]).trim() || `#${a}`,
          u: (t / i) * (e.v.mode === "pct" ? 0.01 : 1),
          c: c && c[n] !== null ? c[n] : 1,
          df: h && h[n] !== null ? h[n] : Infinity,
        });
      });
      if (!p.length || p.length > 60) {
        e.fail("Needs 1 to 60 components.", "Cần từ 1 đến 60 thành phần.");
      }
      const d = budget(p);
      if (!(d.uc > 0)) {
        e.fail("All components are zero.", "Mọi thành phần đều bằng 0.");
      }
      const f = e.v.k === "t95" ? 0.05 : 0.0455;
      const v = e.v.k === "two" ? 2 : d.veff > 1000000 ? -Spc.normInv(f / 2) : g(f, Math.max(1, d.veff));
      const S = u ? Math.abs(l) : 1;
      const x = d.uc * S;
      const M = v * x;
      const C = d.part.map((t) => (t * 100 * t) / (d.uc * d.uc));
      if (l !== null) {
        e.stat("Result", "Kết quả", `${Extra.pair(l, M)}  (k = ${m(v)})`);
      }
      e.stat("Expanded uncertainty U", "Độ không đảm bảo mở rộng U", m(M));
      e.stat("Combined standard uncertainty u_c", "Độ không đảm bảo chuẩn tổng hợp u_c", m(x));
      if (u) {
        e.stat("Relative u_c / U", "u_c / U tương đối", `${m(d.uc * 100)}% / ${m(v * 100 * d.uc)}%`);
      }
      e.stat("Effective degrees of freedom", "Bậc tự do hiệu dụng", d.veff > 1000000 ? "∞" : m(d.veff));
      p.forEach((t, n) =>
        e.stat(
          `${t.name}: u / |c|·u / share`,
          `${t.name}: u / |c|·u / tỉ phần`,
          `${m(t.u)} / ${m(d.part[n])} / ${C[n].toFixed(2)}%`,
        ),
      );
      if (e.v.k === "two" && d.veff < 30) {
        e.note(
          "Fewer than 30 effective degrees of freedom: k = 2 gives less than 95% coverage. Choose the t option.",
          "Bậc tự do hiệu dụng dưới 30: k = 2 không đủ độ phủ 95%. Hãy chọn hệ số t.",
        );
      }
      e.note(
        "Components are assumed independent. For the mean of n repeats enter s/√n; for a single reading enter s.",
        "Giả định các thành phần độc lập. Với trung bình n lần lặp, nhập s/√n; với một lần đo đơn, nhập s.",
      );
      const N = C.map((t, e) => e).sort((t, e) => C[t] - C[e]);
      const T = N.map((t) => p[t].name);
      const D = N.map((t) => C[t]);
      const title = `U = ${m(M)} (k = ${m(v)})`;
      return {
        traces: [
          {
            type: "bar",
            orientation: "h",
            x: D,
            y: T.map(e.safe),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
        ],
        layout: {
          yaxis: {
            type: "category",
            automargin: true,
          },
        },
        legend: false,
        title,
        xTitle: e.tr("Share of u_c² (%)", "Tỉ phần trong u_c² (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.barh(${r(T)}, ${r(D)})`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("weibayes", {
    group: "spc",
    name: ["Weibayes (few or no failures, known β)", "Weibayes (ít hoặc không có mẫu hỏng, biết trước β)"],
    fn: "weibayes zero failure",
    controls: [
      col(
        "t",
        "Test time column (all samples, failed or not)",
        "Cột thời gian thử (mọi mẫu, hỏng hay chưa)",
        {
          loose: true,
        },
      ),
      col("n", "Number of samples with that time (optional)", "Cột số mẫu có thời gian đó (tuỳ chọn)", {
        loose: true,
        pick: 1,
        optional: true,
      }),
      num("beta", "Weibull β (known)", "Hệ số Weibull β (biết trước)", 2),
      num("r", "Number of failures", "Số mẫu đã hỏng", 0),
      num("cl", "Confidence %", "Mức tin cậy %", 90),
      text("at", "Required life (same unit)", "Tuổi thọ yêu cầu (cùng đơn vị)", ""),
    ],
    draw(t) {
      const e = t.num(t.v.t);
      const n = y(t, "n");
      const a = n ? t.num(t.v.n) : null;
      if (n) {
        b(t, [t.v.t, t.v.n]);
      }
      const i = e.map((t, e) => t !== null && (!n || a[e] !== null));
      const s = e.filter((t, e) => i[e]);
      const o = n ? a.filter((t, e) => i[e]) : s.map(() => 1);
      const c = t.n("beta");
      const l = t.n("r");
      const u = t.n("cl") / 100;
      const m = $(t.v.at);
      const p = t.fmt;
      const d = sum(o);
      if (!s.length || s.some((t) => !(t > 0)) || o.some((t) => !Number.isInteger(t) || !(t > 0))) {
        t.fail(
          "Needs positive test times and whole sample counts.",
          "Cần thời gian thử dương và số mẫu là số nguyên dương.",
        );
      }
      if (!(c > 0) || !(c <= 50) || !(u > 0) || !(u < 1) || !Number.isInteger(l) || !(l >= 0) || !(l <= d)) {
        t.fail(
          "Check β (0–50), confidence (0–100) and failures (whole number, not above the sample count).",
          "Kiểm tra β (0–50), mức tin cậy (0–100) và số mẫu hỏng (số nguyên, không quá số mẫu).",
        );
      }
      if (m !== null && !(m > 0)) {
        t.fail("The required life must be positive.", "Tuổi thọ yêu cầu phải là số dương.");
      }
      const f = weibayes(s, o, c, l, u);
      const g = (t) => `${(t * 100).toFixed(3)}%`;
      t.stat("Samples / failures", "Số mẫu / số hỏng", `${d} / ${l}`);
      t.stat("Characteristic life η, lower bound", "Tuổi thọ đặc trưng η, cận dưới", p(f.eta));
      t.stat("B10 life, lower bound", "Tuổi thọ B10, cận dưới", p(f.life(0.1)));
      if (m !== null) {
        t.stat(`Reliability at ${p(m)}, lower bound`, `Độ tin cậy tại ${p(m)}, cận dưới`, g(f.at(m)));
        t.stat(
          "Same, if β is 20% lower / higher",
          "Như trên, nếu β thấp hơn / cao hơn 20%",
          [0.8, 1.2].map((t) => g(weibayes(s, o, c * t, l, u).at(m))).join(" / "),
        );
      } else {
        t.note(
          "Enter the required life to get the reliability at that time.",
          "Nhập tuổi thọ yêu cầu để có độ tin cậy tại thời điểm đó.",
        );
      }
      t.note(
        "β must come from earlier failures of the same mechanism. If β is guessed, the result is only as good as the guess.",
        "β phải lấy từ các mẫu hỏng trước đây có cùng cơ chế. Nếu β chỉ là phỏng đoán thì kết quả cũng chỉ là phỏng đoán.",
      );
      const v = Math.max(...s, m || 0) * 1.5;
      const k = Array.from(
        {
          length: 80,
        },
        (t, e) => (v * e) / 79,
      );
      const w = k.map((t) => f.at(t) * 100);
      const title = `Weibayes: β = ${p(c)}, ${u * 100}%`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x: k,
            y: w,
            name: t.tr("Reliability, lower bound", "Độ tin cậy, cận dưới"),
          },
          ...(m
            ? [
                {
                  type: "scatter",
                  mode: "markers",
                  x: [m],
                  y: [f.at(m) * 100],
                  name: t.tr("Required life", "Tuổi thọ yêu cầu"),
                  marker: {
                    size: 10,
                    color: "#CF272D",
                  },
                },
              ]
            : []),
        ],
        layout: {
          yaxis: {
            range: [0, 102],
          },
        },
        title,
        xTitle: t.head[t.v.t],
        yTitle: t.tr("Reliability (%)", "Độ tin cậy (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(k)}, ${r(w)})`,
          ...(m ? [`ax.plot(${r([m])}, ${r([f.at(m) * 100])}, "ro")`] : []),
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  add(
    "sumtest",
    "Compare means from summary data (n, mean, SD)",
    "So sánh trung bình từ dữ liệu tóm tắt (n, trung bình, SD)",
    "t-test / anova summary welch games-howell",
    [
      col("g", "Group name column", "Cột tên nhóm", {
        pick: 0,
        any: true,
      }),
      col("n", "Sample size column", "Cột cỡ mẫu n", {
        loose: true,
        pick: 1,
      }),
      col("m", "Mean column", "Cột trung bình", {
        loose: true,
        pick: 2,
      }),
      col("s", "Standard deviation column (not SE)", "Cột độ lệch chuẩn SD (không phải SE)", {
        loose: true,
        pick: 3,
      }),
      text("mu", "Target mean (for one row)", "Trung bình mục tiêu (khi chỉ có một dòng)", ""),
      CONF,
    ],
    (t) => {
      b(
        t,
        ["g", "n", "m", "s"].map((e) => t.v[e]),
      );
      const e = conf(t);
      const n = t.text(t.v.g);
      const a = ["n", "m", "s"].map((e) => t.num(t.v[e]));
      const i = a[0].map((t, e) => a.every((t) => t[e] !== null));
      const [s, o, c] = a.map((t) => t.filter((t, e) => i[e]));
      const h = n.filter((t, e) => i[e]).map((t, e) => String(t).trim() || `#${e + 1}`);
      const l = t.fmt;
      const d = s.length;
      if (!d || d > 30 || s.some((t) => !Number.isInteger(t) || !(t >= 2)) || c.some((t) => t < 0)) {
        t.fail(
          "Needs 1 to 30 rows: n a whole number of 2 or more, SD not negative.",
          "Cần 1 đến 30 dòng: n là số nguyên từ 2, SD không âm.",
        );
      }
      const f = i.filter((t, e) => !t && (a.some((t) => t[e] !== null) || String(n[e]).trim())).length;
      if (f) {
        t.note(`${f} incomplete rows skipped.`, `Bỏ qua ${f} dòng thiếu số.`);
      }
      const y = (n) =>
        t.stat(
          "Conclusion",
          "Kết luận",
          n < 1 - e
            ? t.tr("Significant difference", "Khác biệt có ý nghĩa")
            : t.tr("Not enough evidence of a difference", "Chưa đủ bằng chứng là khác"),
        );
      if (d === 1) {
        const n = $(t.v.mu);
        if (n === null || !Number.isFinite(n)) {
          t.fail(
            "One row: enter the target mean to compare with.",
            "Chỉ có một dòng: hãy nhập trung bình mục tiêu để so.",
          );
        }
        if (!(c[0] > 0)) {
          t.fail("The standard deviation must be above 0.", "Độ lệch chuẩn phải lớn hơn 0.");
        }
        const a = c[0] / Math.sqrt(s[0]);
        const i = (o[0] - n) / a;
        const r = tCdf(-Math.abs(i), s[0] - 1) * 2;
        const h = g(1 - e, s[0] - 1) * a;
        t.stat("t / DF / p", "t / bậc tự do / p", `${l(i)} / ${s[0] - 1} / ${pText(r)}`);
        t.stat(
          `Mean (${e * 100}% CI)`,
          `Trung bình (KTC ${e * 100}%)`,
          `${l(o[0])} (${l(o[0] - h)} … ${l(o[0] + h)})`,
        );
        y(r);
      } else {
        const n = summary(s, o, c);
        if (!(n.ssw > 0)) {
          t.fail("All standard deviations are zero.", "Mọi độ lệch chuẩn đều bằng 0.");
        }
        if (d === 2) {
          const a = o[0] - o[1];
          const i = n.sp * Math.sqrt(1 / s[0] + 1 / s[1]);
          const r = g(1 - e, n.df2) * i;
          if (n.welch) {
            const i = n.pairs[0];
            const s = g(1 - e, i.df) * i.se;
            t.stat(
              "Welch t / DF / p (variances may differ)",
              "t Welch / bậc tự do / p (phương sai có thể khác)",
              `${l(a / i.se)} / ${l(i.df)} / ${pText(i.p)}`,
            );
            t.stat(
              `Difference (${e * 100}% CI, Welch)`,
              `Hiệu (KTC ${e * 100}%, Welch)`,
              `${l(a)} (${l(a - s)} … ${l(a + s)})`,
            );
          }
          t.stat(
            "Pooled t / DF / p (equal variances)",
            "t gộp / bậc tự do / p (phương sai bằng nhau)",
            `${l(a / i)} / ${n.df2} / ${pText(n.p)}`,
          );
          if (!n.welch) {
            t.stat(
              `Difference (${e * 100}% CI)`,
              `Hiệu (KTC ${e * 100}%)`,
              `${l(a)} (${l(a - r)} … ${l(a + r)})`,
            );
          }
          y(n.welch ? n.pairs[0].p : n.p);
        } else {
          t.stat(
            "Factor: DF / SS / MS",
            "Yếu tố: bậc tự do / SS / MS",
            `${n.df1} / ${l(n.ssb)} / ${l(n.ssb / n.df1)}`,
          );
          t.stat(
            "Error: DF / SS / MS",
            "Sai số: bậc tự do / SS / MS",
            `${n.df2} / ${l(n.ssw)} / ${l(n.ssw / n.df2)}`,
          );
          t.stat(
            "ANOVA F / p (equal variances)",
            "ANOVA F / p (phương sai bằng nhau)",
            `${l(n.f)} / ${pText(n.p)}`,
          );
          if (n.welch) {
            t.stat(
              "Welch F / DF / p (variances may differ)",
              "Welch F / bậc tự do / p (phương sai có thể khác)",
              `${l(n.welch.f)} / ${l(n.welch.df2)} / ${pText(n.welch.p)}`,
            );
          }
          y(n.welch ? n.welch.p : n.p);
          if (d <= 8) {
            n.pairs.forEach((e) =>
              t.stat(
                `Games-Howell: ${h[e.i]} − ${h[e.j]}`,
                `Games-Howell: ${h[e.i]} − ${h[e.j]}`,
                `${l(e.d)}, p ${e.p < 0.001 ? "< 0.001" : "= " + e.p.toFixed(3)}`,
              ),
            );
          } else {
            t.note(
              "Pairwise comparisons are shown for up to 8 groups.",
              "So từng cặp chỉ hiện khi tối đa 8 nhóm.",
            );
          }
        }
        if (n.welch) {
          if (Math.max(...c) > Math.min(...c) * 2) {
            t.note(
              "Standard deviations differ by more than 2 times: rely on the Welch result.",
              "Độ lệch chuẩn chênh nhau hơn 2 lần: hãy dùng kết quả Welch.",
            );
          }
        } else {
          t.note(
            "A group has SD = 0, so the Welch test is not available; only the equal-variance result is shown.",
            "Có nhóm SD = 0 nên không tính được Welch; chỉ có kết quả giả định phương sai bằng nhau.",
          );
        }
      }
      t.note(
        "Make sure the column is SD, not standard error. If the source gives SE, use SD = SE × √n. Outliers and shape cannot be checked from summary data.",
        "Hãy chắc cột này là SD, không phải sai số chuẩn SE. Nếu tài liệu cho SE thì SD = SE × √n. Dữ liệu tóm tắt không cho phép kiểm ngoại lai và dạng phân bố.",
      );
      const array = s.map((t, n) => (g(1 - e, t - 1) * c[n]) / Math.sqrt(t));
      const title = t.tr("Means from summary data", "Trung bình từ dữ liệu tóm tắt");
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: h.map(t.safe),
            y: o,
            marker: {
              size: 9,
              symbol: "diamond",
              color: "#1C1C1C",
            },
            error_y: {
              type: "data",
              array,
              width: 8,
              thickness: 2,
              color: "#129ECB",
            },
          },
        ],
        layout: {
          xaxis: {
            type: "category",
          },
        },
        legend: false,
        title,
        yTitle: t.head[t.v.m],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.errorbar(${r(h)}, ${r(o)}, yerr=${r(array)}, fmt="D", capsize=5)`,
          `ax.set_title(${r(t.head[t.v.m])})`,
        ],
      };
    },
  );
  add(
    "nestedanova",
    "Nested ANOVA (B inside A) with variance components",
    "ANOVA lồng nhau (B nằm trong A), kèm thành phần phương sai",
    "nested",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      col("a", "Upper factor A (e.g. batch, sire)", "Yếu tố trên A (ví dụ lô, con đực)", {
        pick: 0,
        any: true,
      }),
      col("b", "Factor B inside A (e.g. sample, dam)", "Yếu tố B nằm trong A (ví dụ mẫu, con cái)", {
        pick: 1,
        any: true,
      }),
    ],
    (t) => {
      b(t, [t.v.y, t.v.a, t.v.b]);
      const e = t.num(t.v.y);
      const n = t.text(t.v.a);
      const a = t.text(t.v.b);
      const i = e.map((t, e) => t !== null && n[e] !== "" && a[e] !== "");
      const [s, o, h] = [e, n, a].map((t) => t.filter((t, e) => i[e]));
      const u = s.length ? c.gageNested(s, o, h) : null;
      const p = t.fmt;
      if (!u || !(u.msE > 0)) {
        t.fail(
          "Needs a balanced design with some variation: 2 or more levels of A, the same number of B levels (2+) in each A and the same number of readings (2+) in each B.",
          "Cần thiết kế cân bằng và có biến động: A từ 2 mức, mỗi mức A có cùng số mức B (từ 2), mỗi B có cùng số lần đo (từ 2).",
        );
      }
      const d = t.head[t.v.a];
      const f = t.head[t.v.b];
      const g = u.msO / u.msP;
      const $ = u.msP / u.msE;
      t.stat(
        `${d}: DF / SS / MS / F / p`,
        `${d}: bậc tự do / SS / MS / F / p`,
        `${u.dfO} / ${p(u.ssO)} / ${p(u.msO)} / ${p(g)} / ${u.msP > 0 ? pText(fTail(g, u.dfO, u.dfP)) : "—"}`,
      );
      t.stat(
        `${f} (${d}): DF / SS / MS / F / p`,
        `${f} (${d}): bậc tự do / SS / MS / F / p`,
        `${u.dfP} / ${p(u.ssP)} / ${p(u.msP)} / ${p($)} / ${pText(fTail($, u.dfP, u.dfE))}`,
      );
      t.stat("Error: DF / SS / MS", "Sai số: bậc tự do / SS / MS", `${u.dfE} / ${p(u.ssE)} / ${p(u.msE)}`);
      const y = [
        [d, u.reprod],
        [`${f} (${d})`, u.partVar],
        ["Error", u.repeat, "Sai số"],
      ];
      y.forEach(([e, n, a]) =>
        t.stat(
          `${e}: variance component / share`,
          `${a || e}: thành phần phương sai / tỉ phần`,
          `${p(n)} / ${((n * 100) / u.total).toFixed(2)}%`,
        ),
      );
      t.note(
        `${d} is tested against ${f}, not against the error. Variance components assume both factors are random; negative estimates are set to 0.`,
        `${d} được kiểm định so với ${f}, không so với sai số. Thành phần phương sai giả định cả hai yếu tố là ngẫu nhiên; ước lượng âm được đặt bằng 0.`,
      );
      const title = `Nested ANOVA: ${t.head[t.v.y]}`;
      const S = y.map((t) => (t[1] * 100) / u.total);
      return {
        traces: [
          {
            type: "bar",
            x: y.map((e) => t.safe(e[0])),
            y: S,
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
        ],
        layout: {
          xaxis: {
            type: "category",
          },
        },
        legend: false,
        title,
        yTitle: t.tr("Share of total variance (%)", "Tỉ phần trong tổng phương sai (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${r(y.map((t) => t[0]))}, ${r(S)})`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  );
})();
