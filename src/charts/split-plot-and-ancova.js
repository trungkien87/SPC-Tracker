/* Split-plot ANOVA and ANCOVA. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const { col, sel, text, py: i } = Extra;
  const { sum, mean, ssq, invert, fTail, tCdf, pText, conf, CONF, add } = Extra.stats.util;
  const f = (e, t) => sum(e.map((e, n) => e * t[n]));
  const b = (e) => [...new Set(e)];
  const $ = (e, n) => Dist.quantile("t", 1 - e / 2, [n]);
  const v = (e, t, n, a) => ({
    name: e,
    ss: t,
    df: n,
    ms: t / n,
    f: a ? t / n / a.ms : null,
    p: a ? fTail(t / n / a.ms, n, a.df) : null,
  });
  function y(e, t) {
    const inv = invert(e.map((t) => e.map((e) => f(t, e))));
    if (!inv) {
      return null;
    }
    const a = e.map((e) => f(e, t));
    const beta = inv.map((e) => f(e, a));
    const fitted = t.map((t, n) => sum(beta.map((t, a) => t * e[a][n])));
    return {
      inv,
      beta,
      fitted,
      sse: sum(t.map((e, t) => (e - fitted[t]) ** 2)),
    };
  }
  const k = (e, t) => t.slice(0, -1).map((n) => e.map((e) => (e === n ? 1 : e === t[t.length - 1] ? -1 : 0)));
  function splitplot(e, t, n, a, s) {
    const i = b(t);
    const c = b(n);
    const l = b(a);
    const m = i.length;
    const p = c.length;
    const u = l.length;
    if (m < 2 || p < 2 || u < 2) {
      return {
        bad: "few",
      };
    }
    if (
      e.length !== m * p * u ||
      new Set(e.map((e, s) => JSON.stringify([t[s], n[s], a[s]]))).size !== e.length
    ) {
      return {
        bad: "cells",
      };
    }
    const g = mean(e);
    const d = (t) => mean(e.filter((e, n) => t(n)));
    const f = (e) => sum(e.map((e) => (e - g) ** 2));
    const $ = i.map((e) => d((n) => t[n] === e));
    const y = c.map((e) => d((t) => n[t] === e));
    const k = l.map((e) => d((t) => a[t] === e));
    const w = i.flatMap((e) => c.map((a) => d((s) => t[s] === e && n[s] === a)));
    const cell = c.map((e) => l.map((t) => d((s) => n[s] === e && a[s] === t)));
    const A = p * u * f($);
    const S = m * u * f(y);
    const M = u * f(w);
    const T = m * p * f(k);
    const j = m * f(cell.flat()) - S - T;
    const total = ssq(e);
    const errA = s
      ? v("Error a (plots)", M - S, p * (m - 1))
      : v("Error a (block × A)", M - A - S, (m - 1) * (p - 1));
    const errB = v("Error b", total - M - T - j, p * (m - 1) * (u - 1));
    if (!(errB.ss > total * 1e-12) || !(errA.ss > total * 1e-12)) {
      return {
        bad: "noerror",
      };
    }
    const sed = {
      A: Math.sqrt((errA.ms * 2) / (m * u)),
      B: Math.sqrt((errB.ms * 2) / (m * p)),
      BinA: Math.sqrt((errB.ms * 2) / m),
      AinB: Math.sqrt((((u - 1) * errB.ms + errA.ms) * 2) / (m * u)),
    };
    return {
      a: c,
      b: l,
      r: m,
      g,
      mA: y,
      mB: k,
      cell,
      total,
      block: s ? null : v("Block", A, m - 1, errA),
      A: v("A", S, p - 1, errA),
      errA,
      B: v("B", T, u - 1, errB),
      AB: v("AB", j, (p - 1) * (u - 1), errB),
      errB,
      sed,
      cvA: (Math.sqrt(errA.ms) * 100) / Math.abs(g),
      cvB: (Math.sqrt(errB.ms) * 100) / Math.abs(g),
    };
  }
  function repeated(e, t) {
    const n = e[0].length;
    const a = e.length;
    const s = b(t);
    const i = s.length;
    const c = a - i;
    if (n < 2 || c < 1 || s.some((e) => t.filter((t) => t === e).length < 2)) {
      return null;
    }
    const p = e.map(mean);
    const u = s.map((e) => t.flatMap((t, n) => (t === e ? [n] : [])));
    const cell = u.map((t) => e[0].map((n, a) => mean(t.map((t) => e[t][a]))));
    const d = n * sum(u.map((e) => ssq(e.map((e) => p[e]))));
    const f = n * ssq(p) - d;
    const $ = e.flatMap((e, t) => e.map((e) => e - p[t]));
    const w = e.flatMap((e) => e.map((e, t) => t));
    const x = e.flatMap((e, n) => e.map(() => t[n]));
    const A = k(
      w,
      e[0].map((e, t) => t),
    );
    const S = (i > 1 ? k(x, s) : []).flatMap((e) => A.map((t) => e.map((e, n) => e * t[n])));
    const M = y([...A, ...S], $);
    if (!M) {
      return null;
    }
    const T = c * (n - 1);
    const j = ssq(e.flat());
    if (!(M.sse > j * 1e-12) || !(d > j * 1e-12)) {
      return {
        bad: true,
      };
    }
    const err = v("Error", M.sse, T);
    const subj = v("Subject", d, c, err);
    const G = e[0].map((t, n) =>
      e[0].map(
        (t, a) =>
          sum(u.map((t, s) => sum(t.map((t) => (e[t][n] - cell[s][n]) * (e[t][a] - cell[s][a]))))) / c,
      ),
    );
    const N = G.map(mean);
    const E = mean(N);
    const F = G.map((e, t) => e.map((e, n) => e - N[t] - N[n] + E));
    const q = Math.min(1, sum(F.map((e, t) => e[t])) ** 2 / ((n - 1) * sum(F.flat().map((e) => e * e))));
    const O = n - 1;
    const D = O * (c - O * q);
    const H = D > 0 ? Math.max(q, Math.min(1, ((c + 1) * O * q - 2) / D)) : 1;
    const z = (e, t, n) => {
      const a = v(e, (n.length ? y(n, $).sse : sum($.map((e) => e * e))) - M.sse, t.length, err);
      a.pGG = fTail(a.f, a.df * q, T * q);
      a.pHF = fTail(a.f, a.df * H, T * H);
      return a;
    };
    const time = z("Time", A, S);
    const inter = i > 1 ? z("Group × time", S, A) : null;
    const pairs = [];
    const L = (n * (n - 1)) / 2;
    const _ = sum(u.map((e) => 1 / e.length)) / (i * i);
    for (let e = 0; e < n; e++) {
      for (let t = e + 1; t < n; t++) {
        const n = mean(cell.map((n) => n[t] - n[e]));
        const a = G[e][e] + G[t][t] - G[e][t] * 2;
        const s = Math.sqrt(Math.max(0, a) * _);
        pairs.push({
          s: e,
          t,
          d: n,
          p: s > Math.sqrt(j) * 1e-12 ? Math.min(1, L * 2 * tCdf(-Math.abs(n / s), c)) : n ? 0 : 1,
        });
      }
    }
    return {
      G: s,
      T: n,
      N: a,
      cell,
      sizes: u.map((e) => e.length),
      sd: u.map((t, n) =>
        cell[n].map((n, a) => Math.sqrt(sum(t.map((t) => (e[t][a] - n) ** 2)) / (t.length - 1))),
      ),
      group: i > 1 ? v("Group", f, i - 1, subj) : null,
      subj,
      time,
      inter,
      err,
      gg: q,
      hf: H,
      pairs,
    };
  }
  function ancova(e, t, n) {
    const a = b(n);
    const s = a.length;
    const i = e.length;
    const c = i - s - 1;
    const p = mean(t);
    const u = Math.sqrt(ssq(t) / (i - 1));
    if (s < 2 || c < 1 || !(u > 0)) {
      return null;
    }
    const g = t.map((e) => (e - p) / u);
    const d = e.map(() => 1);
    const $ = k(n, a);
    const w = y([d, g, ...$], e);
    if (!w || !(w.sse > ssq(e) * 1e-12)) {
      return null;
    }
    const err = v("Error", w.sse, c);
    const A = y([d, g], e).sse;
    const S = y([d, ...$], e).sse;
    const M = y([d, g, ...$, ...$.map((e) => e.map((e, t) => e * g[t]))], e);
    const T = i - s * 2;
    const j = a.every((e) => new Set(t.filter((t, a) => n[a] === e)).size > 1);
    const slopes =
      M && T > 0 && j && M.sse > ssq(e) * 1e-12
        ? v("Slopes", w.sse - M.sse, s - 1, {
            ms: M.sse / T,
            df: T,
          })
        : null;
    const C = (e) => [1, 0, ...a.slice(0, -1).map((t, n) => (e === s - 1 ? -1 : n === e ? 1 : 0))];
    const G = (e) =>
      Math.sqrt(
        err.ms *
          f(
            e,
            w.inv.map((t) => f(t, e)),
          ),
      );
    const adj = a.map((a, s) => ({
      name: a,
      n: n.filter((e) => e === a).length,
      raw: mean(e.filter((e, t) => n[t] === a)),
      x: mean(t.filter((e, t) => n[t] === a)),
      mean: f(C(s), w.beta),
      se: G(C(s)),
    }));
    const pairs = [];
    const F = (s * (s - 1)) / 2;
    for (let e = 0; e < s; e++) {
      for (let t = e + 1; t < s; t++) {
        const n = C(e).map((e, n) => e - C(t)[n]);
        const a = f(n, w.beta);
        const s = G(n);
        pairs.push({
          i: e,
          j: t,
          d: a,
          se: s,
          p: Math.min(1, F * 2 * tCdf(-Math.abs(a / s), c)),
        });
      }
    }
    const q = sum(a.map((e) => ssq(t.filter((t, a) => n[a] === e))));
    const balance = q > 0 ? fTail((ssq(t) - q) / (s - 1) / (q / (i - s)), s - 1, i - s) : 0;
    return {
      G: a,
      n: i,
      xm: p,
      slope: w.beta[1] / u,
      group: v("Group", A - w.sse, s - 1, err),
      cov: v("Covariate", S - w.sse, 1, err),
      covFirst: ssq(e) - A,
      err,
      r2: 1 - w.sse / ssq(e),
      slopes,
      adj,
      pairs,
      balance,
      line: (e) => (t) => adj[e].mean + (w.beta[1] / u) * (t - p),
    };
  }
  Object.assign(Extra.stats, {
    splitplot,
    repeated,
    ancova,
  });
  const S = ["DF / SS / MS / F / p", "bậc tự do / SS / MS / F / p"];
  const M = (e, t, n, a) =>
    e.stat(
      `${t}: ${a.f === null ? "DF / SS / MS" : S[0]}`,
      `${n}: ${a.f === null ? "bậc tự do / SS / MS" : S[1]}`,
      `${a.df} / ${e.fmt(a.ss)} / ${e.fmt(a.ms)}${a.f === null ? "" : ` / ${e.fmt(a.f)} / ${pText(a.p)}`}`,
    );
  const T = (e, t) => {
    if (new Set(t.map(Number)).size !== t.length) {
      e.fail("Each role must be a different column.", "Mỗi vai trò phải là một cột khác nhau.");
    }
  };
  const j = (e, t, n) => {
    const a = t.map((t) => e.num(t));
    const s = n.map((t) => e.text(t).map((e) => String(e).trim()));
    const i = a[0].length;
    const o = Array.from(
      {
        length: i,
      },
      (e, t) => a.every((e) => e[t] !== null) && s.every((e) => e[t] !== ""),
    );
    const r = o.filter(
      (e, t) => !e && ((e) => a.some((t) => t[e] !== null) || s.some((t) => t[e] !== ""))(t),
    ).length;
    if (r) {
      e.note(
        `${r} rows with an empty or non-numeric cell skipped.`,
        `Bỏ qua ${r} dòng có ô trống hoặc không phải số.`,
      );
    }
    return {
      nums: a.map((e) => e.filter((e, t) => o[t])),
      texts: s.map((e) => e.filter((e, t) => o[t])),
    };
  };
  const B = (e, t, n, a, s) =>
    a.map((a, i) =>
      Object.assign(
        {
          type: "scatter",
          mode: "lines+markers",
          x: n.map(e.safe),
          y: a,
          name: e.safe(t[i]),
        },
        s
          ? {
              error_y: {
                type: "data",
                array: s[i],
                width: 4,
                thickness: 1,
              },
            }
          : {},
      ),
    );
  const C = (e, t, n, a) => [
    "fig, ax = plt.subplots(figsize=(9, 5))",
    ...n.map((n, a) => `ax.plot(${i(t)}, ${i(n)}, "o-", label=${i(e[a])})`),
    "ax.legend()",
    `ax.set_title(${i(a)})`,
  ];
  add(
    "splitplot",
    "Split-plot ANOVA (hard-to-change factor)",
    "ANOVA kiểu chia ô, ô chính – ô phụ (split-plot)",
    "split-plot",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 3,
      }),
      col("k", "Block or replicate column", "Cột khối hoặc lần lặp", {
        pick: 0,
        any: true,
      }),
      col("a", "Whole-plot factor A (hard to change)", "Yếu tố ô chính A (khó thay đổi)", {
        pick: 1,
        any: true,
      }),
      col("b", "Subplot factor B (easy to change)", "Yếu tố ô phụ B (dễ thay đổi)", {
        pick: 2,
        any: true,
      }),
      sel("plan", "Whole plots laid out", "Cách bố trí ô chính", [
        ["rcb", "In blocks", "Theo khối"],
        ["crd", "Completely randomised (column = replicate)", "Ngẫu nhiên hoàn toàn (cột = lần lặp)"],
      ]),
      CONF,
    ],
    (e) => {
      T(e, [e.v.y, e.v.k, e.v.a, e.v.b]);
      const t = conf(e);
      const n = j(e, [e.v.y], [e.v.k, e.v.a, e.v.b]);
      const a = n.nums[0];
      const [s, i, o] = n.texts;
      const r = e.v.plan === "crd";
      if ([s, i, o].some((e) => new Set(e).size > 30)) {
        e.fail("More than 30 levels: check the chosen columns.", "Hơn 30 mức: kiểm tra lại cột đã chọn.");
      }
      const h = splitplot(a, s, i, o, r);
      if (h.bad === "few") {
        e.fail(
          "Needs at least 2 blocks (or replicates), 2 levels of A and 2 levels of B.",
          "Cần ít nhất 2 khối (hoặc lần lặp), 2 mức A và 2 mức B.",
        );
      }
      if (h.bad === "cells") {
        e.fail(
          "Every block × A × B combination must appear exactly once (balanced design, no missing cells).",
          "Mỗi tổ hợp khối × A × B phải có đúng một số đo (thiết kế cân bằng, không thiếu ô).",
        );
      }
      if (h.bad) {
        e.fail(
          "No variation left for one of the error terms.",
          "Không còn biến động để ước lượng một trong hai sai số.",
        );
      }
      const xTitle = e.head[e.v.a];
      const l = e.head[e.v.b];
      const m = e.fmt;
      if (h.block) {
        M(e, `Block (${e.head[e.v.k]})`, `Khối (${e.head[e.v.k]})`, h.block);
      }
      M(e, `${xTitle} (whole plot)`, `${xTitle} (ô chính)`, h.A);
      M(e, "Error a (tests the whole-plot factor)", "Sai số a (dùng cho yếu tố ô chính)", h.errA);
      M(e, `${l} (subplot)`, `${l} (ô phụ)`, h.B);
      M(e, `${xTitle} × ${l}`, `${xTitle} × ${l}`, h.AB);
      M(
        e,
        "Error b (tests the subplot factor and interaction)",
        "Sai số b (dùng cho yếu tố ô phụ và tương tác)",
        h.errB,
      );
      e.stat(
        "CV: whole plot / subplot",
        "CV: ô chính / ô phụ",
        `${h.cvA.toFixed(2)}% / ${h.cvB.toFixed(2)}%`,
      );
      const p = $(1 - t, h.errA.df);
      const g = $(1 - t, h.errB.df);
      [
        [`${xTitle}`, h.sed.A, p],
        [`${l}`, h.sed.B, g],
      ].forEach(([t, n, a]) =>
        e.stat(`${t}: SE of difference / LSD`, `${t}: sai số chuẩn của hiệu / LSD`, `${m(n)} / ${m(a * n)}`),
      );
      e.stat(
        `${l} at the same ${xTitle}: SE of difference / LSD`,
        `${l} trong cùng ${xTitle}: sai số chuẩn của hiệu / LSD`,
        `${m(h.sed.BinA)} / ${m(g * h.sed.BinA)}`,
      );
      h.a.forEach(
        (t, n) => n < 15 && e.stat(`${xTitle} = ${t}: mean`, `${xTitle} = ${t}: trung bình`, m(h.mA[n])),
      );
      h.b.forEach((t, n) => n < 15 && e.stat(`${l} = ${t}: mean`, `${l} = ${t}: trung bình`, m(h.mB[n])));
      e.note(
        "LSD does not correct for many comparisons: use it only when the F test is significant and for a few planned comparisons.",
        "LSD không hiệu chỉnh khi so nhiều cặp: chỉ dùng khi kiểm định F có ý nghĩa và cho vài cặp đã định trước.",
      );
      if (h.AB.p < 1 - t) {
        e.note(
          "The interaction is significant: compare levels of one factor within each level of the other, not the overall means.",
          "Tương tác có ý nghĩa: hãy so các mức của yếu tố này trong từng mức của yếu tố kia, không so trung bình chung.",
        );
      }
      if (h.errA.df < 5) {
        e.note(
          `Only ${h.errA.df} degrees of freedom for error a: the test of the whole-plot factor is weak.`,
          `Sai số a chỉ có ${h.errA.df} bậc tự do: kiểm định yếu tố ô chính yếu, dễ bỏ sót khác biệt.`,
        );
      }
      const title = `Split-plot: ${e.head[e.v.y]}`;
      return {
        traces: B(
          e,
          h.b.map((e) => `${l} = ${e}`),
          h.a,
          h.b.map((e, t) => h.cell.map((e) => e[t])),
        ),
        layout: {
          xaxis: {
            type: "category",
          },
          showlegend: true,
        },
        title,
        xTitle,
        yTitle: e.head[e.v.y],
        py: C(
          h.b.map((e) => `${l} = ${e}`),
          h.a,
          h.b.map((e, t) => h.cell.map((e) => e[t])),
          title,
        ),
      };
    },
  );
  add(
    "rmanova",
    "Repeated measures ANOVA (same subjects measured several times)",
    "ANOVA đo lặp (cùng đối tượng đo nhiều lần)",
    "repeated",
    [
      sel("shape", "Table layout", "Dạng bảng", [
        ["long", "One row per reading", "Mỗi dòng một lần đo"],
        ["wide", "One row per subject, one column per time", "Mỗi dòng một đối tượng, mỗi cột một thời điểm"],
      ]),
      col("s", "Subject column (person, animal, part)", "Cột đối tượng (người, con vật, chi tiết)", {
        pick: 0,
        any: true,
        id_ok: true,
      }),
      col(
        "t",
        "Time or condition column (wide table: first reading column)",
        "Cột thời điểm hoặc điều kiện (bảng ngang: cột đo đầu tiên)",
        {
          pick: 1,
          any: true,
        },
      ),
      col(
        "y",
        "Measurement column (wide table: last reading column)",
        "Cột số đo (bảng ngang: cột đo cuối cùng)",
        {
          pick: 2,
        },
      ),
      col("g", "Group column (optional)", "Cột nhóm (tuỳ chọn)", {
        pick: 3,
        optional: true,
        any: true,
      }),
      CONF,
    ],
    (e) => {
      const t = conf(e);
      const showlegend = Number(e.v.g) >= 0;
      const a = e.v.shape === "wide";
      const s = Number(e.v.t);
      const i = Number(e.v.y);
      const o = Number(e.v.s);
      const h = Number(e.v.g);
      T(e, [e.v.s, e.v.t, e.v.y, ...(showlegend ? [e.v.g] : [])]);
      let c;
      let l = [];
      let m = [];
      let g = 0;
      let d = 0;
      if (a) {
        if (i <= s) {
          e.fail(
            "The last reading column must be to the right of the first one.",
            "Cột đo cuối phải nằm bên phải cột đo đầu.",
          );
        }
        const t = Array.from(
          {
            length: i - s + 1,
          },
          (e, t) => s + t,
        );
        if (t.includes(o) || (showlegend && t.includes(h))) {
          e.fail(
            "The subject and group columns must be outside the reading columns.",
            "Cột đối tượng và cột nhóm phải nằm ngoài các cột đo.",
          );
        }
        c = t.map((t) => e.head[t]);
        const a = t.map((t) => e.num(t));
        const r = showlegend ? e.text(h).map((e) => String(e).trim()) : null;
        const p = e.text(o).map((e) => String(e).trim());
        const u = new Set();
        a[0].forEach((t, n) => {
          const s = a.map((e) => e[n]);
          if (s.every((e) => e === null)) {
            return;
          }
          if (s.some((e) => e === null) || (r && !r[n]) || !p[n]) {
            g++;
            return;
          }
          const i = JSON.stringify([r ? r[n] : "", p[n]]);
          if (u.has(i)) {
            e.fail(
              "A subject appears on more than one row. Use one row per subject.",
              "Có đối tượng nằm ở nhiều dòng. Bảng ngang cần mỗi đối tượng một dòng.",
            );
          }
          u.add(i);
          l.push(s);
          m.push(r ? r[n] : "");
        });
      } else {
        const t = j(e, [e.v.y], [e.v.s, e.v.t, ...(showlegend ? [e.v.g] : [])]);
        const [a, s, i] = t.texts;
        const o = new Map();
        c = b(s);
        if (c.length > 30) {
          e.fail(
            "More than 30 times: check the chosen columns.",
            "Hơn 30 thời điểm: kiểm tra lại cột đã chọn.",
          );
        }
        if (c.every((e) => Number.isFinite(Number(e)))) {
          c.sort((e, t) => e - t);
        }
        t.nums[0].forEach((e, t) => {
          const n = JSON.stringify([i ? i[t] : "", a[t]]);
          if (!o.has(n)) {
            o.set(n, {
              g: i ? i[t] : "",
              r: c.map(() => []),
            });
          }
          o.get(n).r[c.indexOf(s[t])].push(e);
        });
        for (const e of o.values()) {
          if (e.r.some((e) => !e.length)) {
            g++;
          } else {
            if (e.r.some((e) => e.length > 1)) {
              d++;
            }
            l.push(e.r.map(mean));
            m.push(e.g);
          }
        }
      }
      if (g) {
        e.note(
          `${g} subjects without a reading at every time were left out.`,
          `Đã bỏ ${g} đối tượng không đủ số đo ở mọi thời điểm.`,
        );
      }
      if (d) {
        e.note(
          `${d} subjects have several readings at one time; their average is used.`,
          `${d} đối tượng có nhiều số đo ở một thời điểm; app dùng trung bình của chúng.`,
        );
      }
      const f = l.length > 1 ? repeated(l, m) : null;
      if (!f) {
        e.fail(
          "Needs at least 2 times and at least 2 complete subjects in every group. Each subject must be measured at every time.",
          "Cần ít nhất 2 thời điểm và mỗi nhóm ít nhất 2 đối tượng đủ số đo. Mỗi đối tượng phải được đo ở mọi thời điểm.",
        );
      }
      if (f.bad) {
        e.fail("No variation left to estimate the error.", "Không còn biến động để ước lượng sai số.");
      }
      const xTitle = a ? e.tr("Time", "Thời điểm") : e.head[s];
      const y = a ? "Time" : e.head[s];
      const k = a ? "Thời điểm" : e.head[s];
      const w = showlegend ? e.head[h] : "";
      const A = e.fmt;
      const S = 1 - t;
      e.stat("Subjects / times", "Số đối tượng / số thời điểm", `${f.N} / ${f.T}`);
      if (f.group) {
        M(e, `${w} (between subjects)`, `${w} (giữa các đối tượng)`, f.group);
      }
      M(e, "Subjects", "Đối tượng", f.subj);
      M(e, `${y} (within subjects)`, `${k} (trong đối tượng)`, f.time);
      if (f.inter) {
        M(e, `${w} × ${y}`, `${w} × ${k}`, f.inter);
      }
      M(e, "Error (within subjects)", "Sai số (trong đối tượng)", f.err);
      if (f.T > 2) {
        e.stat(
          "ε Greenhouse-Geisser / Huynh-Feldt",
          "ε Greenhouse-Geisser / Huynh-Feldt",
          `${f.gg.toFixed(3)} / ${f.hf.toFixed(3)}`,
        );
        for (const [t, n, a] of [
          [y, k, f.time],
          ...(f.inter ? [[`${w} × ${y}`, `${w} × ${k}`, f.inter]] : []),
        ]) {
          e.stat(
            `${t}: corrected p, GG / HF`,
            `${n}: p đã hiệu chỉnh, GG / HF`,
            `${pText(a.pGG)} / ${pText(a.pHF)}`,
          );
        }
        if (f.gg < 0.75) {
          e.note(
            "ε is below 0.75: readings close in time are more alike than distant ones. Report the Greenhouse-Geisser p-value.",
            "ε dưới 0,75: các lần đo gần nhau giống nhau hơn các lần đo xa nhau. Hãy báo cáo p theo Greenhouse-Geisser.",
          );
        } else if (f.gg < 0.999) {
          e.note(
            "Report a corrected p-value (Huynh-Feldt is usual when ε is 0.75 or more).",
            "Nên báo cáo p đã hiệu chỉnh (ε từ 0,75 trở lên thường dùng Huynh-Feldt).",
          );
        }
      }
      e.stat(
        "Conclusion",
        "Kết luận",
        f.time.pGG < S
          ? e.tr(
              "The mean changes over time (corrected p)",
              "Trung bình thay đổi theo thời điểm (p đã hiệu chỉnh)",
            )
          : e.tr(
              "Not enough evidence of a change over time",
              "Chưa đủ bằng chứng là có thay đổi theo thời điểm",
            ),
      );
      if (f.inter && f.inter.pGG < S) {
        e.note(
          "The group × time interaction is significant: groups change differently, so compare them at each time.",
          "Tương tác nhóm × thời điểm có ý nghĩa: các nhóm thay đổi khác nhau, hãy so nhóm tại từng thời điểm.",
        );
      }
      if (f.T <= 6) {
        f.pairs.forEach((t) =>
          e.stat(
            `${c[t.t]} − ${c[t.s]}`,
            `${c[t.t]} − ${c[t.s]}`,
            `${A(t.d)}, p (Bonferroni) ${t.p < 0.001 ? "< 0.001" : "= " + t.p.toFixed(3)}`,
          ),
        );
      } else {
        e.note(
          "Pairwise comparisons are shown for up to 6 times.",
          "So từng cặp chỉ hiện khi tối đa 6 thời điểm.",
        );
      }
      e.note(
        "Error bars are 95% intervals of each mean. They show spread between subjects and are not a test of the change over time.",
        "Vạch sai số là khoảng tin cậy 95% của từng trung bình. Chúng cho thấy khác biệt giữa các đối tượng, không dùng để kiểm định thay đổi theo thời điểm.",
      );
      const G = showlegend ? f.G.map((e) => `${w} = ${e}`) : [e.tr("Mean", "Trung bình")];
      const N = f.sd.map((e, t) => e.map((e) => ($(0.05, f.sizes[t] - 1) * e) / Math.sqrt(f.sizes[t])));
      const yTitle = a ? e.tr("Reading", "Số đo") : e.head[i];
      const title = a ? e.tr("Repeated measures", "Đo lặp") : `Repeated measures: ${e.head[i]}`;
      return {
        traces: B(e, G, c, f.cell, N),
        layout: {
          xaxis: {
            type: "category",
          },
          showlegend,
        },
        title,
        xTitle,
        yTitle,
        py: C(G, c, f.cell, title),
      };
    },
  );
  add(
    "ancova",
    "ANCOVA (compare groups, adjusted for a covariate)",
    "Phân tích hiệp phương sai, ANCOVA (so nhóm, đã hiệu chỉnh theo hiệp biến)",
    "ancova",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      col("g", "Group column", "Cột nhóm", {
        pick: 0,
        any: true,
      }),
      col("x", "Covariate column (e.g. value before treatment)", "Cột hiệp biến (ví dụ giá trị ban đầu)", {
        pick: 1,
      }),
      CONF,
    ],
    (e) => {
      T(e, [e.v.y, e.v.g, e.v.x]);
      const t = conf(e);
      const n = j(e, [e.v.y, e.v.x], [e.v.g]);
      const [a, s] = n.nums;
      const o = n.texts[0];
      if (new Set(o).size > 15) {
        e.fail("At most 15 groups: check the group column.", "Tối đa 15 nhóm: kiểm tra lại cột nhóm.");
      }
      const r = a.length > 3 ? ancova(a, s, o) : null;
      if (!r) {
        e.fail(
          "Cannot fit: needs 2 or more groups, more rows than groups + 1, a covariate that varies inside the groups and some scatter in the response.",
          "Không khớp được: cần từ 2 nhóm, số dòng nhiều hơn số nhóm + 1, hiệp biến phải thay đổi trong nhóm và đáp ứng phải có biến động.",
        );
      }
      const h = e.head[e.v.g];
      const xTitle = e.head[e.v.x];
      const l = e.fmt;
      const m = $(1 - t, r.err.df);
      M(e, `${h} (adjusted)`, `${h} (đã hiệu chỉnh)`, r.group);
      M(e, `${xTitle} (covariate, adjusted)`, `${xTitle} (hiệp biến, đã hiệu chỉnh)`, r.cov);
      M(e, "Error", "Sai số", r.err);
      e.stat("Common slope / R-sq", "Độ dốc chung / R²", `${l(r.slope)} / ${(r.r2 * 100).toFixed(2)}%`);
      if (r.slopes) {
        e.stat(
          "Equal slopes test: F / p",
          "Kiểm định các độ dốc bằng nhau: F / p",
          `${l(r.slopes.f)} / ${pText(r.slopes.p)}`,
        );
      }
      e.stat(
        "Conclusion",
        "Kết luận",
        r.group.p < 1 - t
          ? e.tr("Adjusted group means differ", "Trung bình hiệu chỉnh của các nhóm khác nhau")
          : e.tr(
              "Not enough evidence that adjusted means differ",
              "Chưa đủ bằng chứng là trung bình hiệu chỉnh khác nhau",
            ),
      );
      r.adj.forEach((n) =>
        e.stat(
          `${n.name}: N / raw mean / adjusted mean (${t * 100}% CI)`,
          `${n.name}: N / trung bình gốc / trung bình hiệu chỉnh (KTC ${t * 100}%)`,
          `${n.n} / ${l(n.raw)} / ${l(n.mean)} (${l(n.mean - m * n.se)} … ${l(n.mean + m * n.se)})`,
        ),
      );
      if (r.G.length <= 6) {
        r.pairs.forEach((t) =>
          e.stat(
            `${r.G[t.i]} − ${r.G[t.j]} (adjusted)`,
            `${r.G[t.i]} − ${r.G[t.j]} (đã hiệu chỉnh)`,
            `${l(t.d)}, p (Bonferroni) ${t.p < 0.001 ? "< 0.001" : "= " + t.p.toFixed(3)}`,
          ),
        );
      }
      e.note(
        `Adjusted means are read at ${xTitle} = ${l(r.xm)}, the overall mean.`,
        `Trung bình hiệu chỉnh lấy tại ${xTitle} = ${l(r.xm)}, là trung bình chung.`,
      );
      if (r.slopes && r.slopes.p < 0.05) {
        e.note(
          "The slopes differ between groups (p < 0.05): one adjusted difference does not describe all values of the covariate. Do not rely on the comparison above.",
          "Độ dốc khác nhau giữa các nhóm (p < 0,05): một con số chênh lệch không đúng cho mọi giá trị hiệp biến. Không nên dựa vào phép so ở trên.",
        );
      }
      if (!r.slopes) {
        e.note(
          "Too few rows per group to test whether the slopes are equal.",
          "Mỗi nhóm quá ít dòng để kiểm tra các độ dốc có bằng nhau không.",
        );
      }
      if (r.balance < 0.05) {
        e.note(
          "The covariate itself differs between groups. If the treatment could have changed it, or groups were not randomised, the adjustment can mislead.",
          "Bản thân hiệp biến đã khác nhau giữa các nhóm. Nếu xử lý có thể làm thay đổi nó, hoặc nhóm không được chia ngẫu nhiên, phép hiệu chỉnh có thể gây hiểu sai.",
        );
      }
      const g = ["#2F6CB6", "#129ECB", "#AC6D9A", "#4D6905", "#12687A", "#A0745C", "#796640"];
      const title = `ANCOVA: ${e.head[e.v.y]}`;
      const traces = [];
      const b = ["fig, ax = plt.subplots(figsize=(9, 5))"];
      r.G.forEach((t, n) => {
        const h = s.filter((e, n) => o[n] === t);
        const c = a.filter((e, n) => o[n] === t);
        const l = [Math.min(...h), Math.max(...h)];
        const m = l.map(r.line(n));
        const color = g[n % g.length];
        traces.push(
          {
            type: "scatter",
            mode: "markers",
            x: h,
            y: c,
            name: e.safe(t),
            marker: {
              color,
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: l,
            y: m,
            line: {
              color,
            },
            showlegend: false,
            hoverinfo: "skip",
          },
        );
        b.push(
          `ax.plot(${i(h)}, ${i(c)}, "o", color="${color}", label=${i(t)})`,
          `ax.plot(${i(l)}, ${i(m)}, color="${color}")`,
        );
      });
      return {
        traces,
        layout: {
          showlegend: true,
        },
        title,
        xTitle,
        yTitle: e.head[e.v.y],
        py: [...b, "ax.legend()", `ax.set_title(${i(title)})`],
      };
    },
  );
})();
