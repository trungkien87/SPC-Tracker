/* Hypothesis tests, ANOVA, regression, DOE, Gage R&R. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, sel, text, py: i } = Extra;
  Extra.group(
    "tests",
    "Hypothesis tests, ANOVA, capability",
    "Kiểm định giả thuyết, ANOVA, năng lực quá trình",
  );
  const sum = (t) => t.reduce((t, e) => t + e, 0);
  const c = (t) => sum(t) / t.length;
  const ssq = (t) => {
    const e = c(t);
    return sum(t.map((t) => (t - e) ** 2));
  };
  const variance = (t) => ssq(t) / (t.length - 1);
  const median = (t) => {
    const e = t.slice().sort((t, e) => t - e);
    const n = e.length >> 1;
    if (e.length % 2) {
      return e[n];
    } else {
      return (e[n - 1] + e[n]) / 2;
    }
  };
  const tCdf = (t, n) => Dist.D.t.cdf(t, n);
  const g = (t, n) => Dist.quantile("t", 1 - t / 2, [n]);
  const fTail = (t, n, a) => Math.max(0, 1 - Dist.D.f.cdf(t, n, a));
  const $ = (t, n) => Math.max(0, 1 - Dist.gammaP(n / 2, t / 2));
  const tail = (t, e, n) => (n === "less" ? e(t) : n === "greater" ? e(-t) : e(-Math.abs(t)) * 2);
  function ttest1(t, e, n = "two", a = 0.95) {
    const o = t.length;
    const mean = c(t);
    const l = Math.sqrt(variance(t));
    const r = l / Math.sqrt(o);
    const i = o - 1;
    const h = (mean - e) / r;
    const m = g(1 - a, i) * r;
    return {
      n: o,
      mean,
      sd: l,
      se: r,
      df: i,
      t: h,
      p: tail(h, (t) => tCdf(t, i), n),
      lo: mean - m,
      hi: mean + m,
    };
  }
  function ttest2(t, e, n, a = "two", o = 0.95) {
    const s = t.length;
    const l = e.length;
    const r = variance(t);
    const i = variance(e);
    const diff = c(t) - c(e);
    let u;
    let d;
    if (n) {
      d = s + l - 2;
      u = Math.sqrt(((ssq(t) + ssq(e)) / d) * (1 / s + 1 / l));
    } else {
      const t = r / s;
      const e = i / l;
      u = Math.sqrt(t + e);
      d = (t + e) ** 2 / ((t * t) / (s - 1) + (e * e) / (l - 1));
    }
    const $ = diff / u;
    const x = g(1 - o, d) * u;
    return {
      diff,
      se: u,
      df: d,
      t: $,
      p: tail($, (t) => tCdf(t, d), a),
      lo: diff - x,
      hi: diff + x,
    };
  }
  function anova(t) {
    const e = t.flat();
    const grand = c(e);
    const a = t.length;
    const o = e.length;
    const between = sum(t.map((t) => t.length * (c(t) - grand) ** 2));
    const within = sum(t.map(ssq));
    const df1 = a - 1;
    const df2 = o - a;
    const msb = between / df1;
    const msw = within / df2;
    const f = msb / msw;
    return {
      grand,
      between,
      within,
      df1,
      df2,
      msb,
      msw,
      f,
      p: fTail(f, df1, df2),
      r2: between / (between + within),
      sp: Math.sqrt(msw),
    };
  }
  const levene = (t) =>
    anova(
      t.map((t) => {
        const e = median(t);
        return t.map((t) => Math.abs(t - e));
      }),
    );
  function bartlett(t) {
    const e = t.length;
    const n = sum(t.map((t) => t.length - 1));
    const a = sum(t.map(ssq)) / n;
    const o = n * Math.log(a) - sum(t.map((t) => (t.length - 1) * Math.log(variance(t))));
    const s = 1 + (sum(t.map((t) => 1 / (t.length - 1))) - 1 / n) / ((e - 1) * 3);
    return {
      stat: o / s,
      p: $(o / s, e - 1),
    };
  }
  function chisq(t) {
    const e = t.map(sum);
    const n = t[0].map((e, n) => sum(t.map((t) => t[n])));
    const a = sum(e);
    const expected = e.map((t) => n.map((e) => (t * e) / a));
    const stat = sum(t.map((t, e) => sum(t.map((t, n) => (t - expected[e][n]) ** 2 / expected[e][n]))));
    const l = (e.length - 1) * (n.length - 1);
    return {
      stat,
      df: l,
      p: $(stat, l),
      expected,
      small: expected.flat().filter((t) => t < 5).length,
    };
  }
  function prop1(t, n, a, o = 0.95) {
    const s = (t) =>
      Math.exp(
        Dist.lgam(n + 1) -
          Dist.lgam(t + 1) -
          Dist.lgam(n - t + 1) +
          t * Math.log(a) +
          (n - t) * Math.log(1 - a),
      );
    const l = s(t);
    let r = 0;
    for (let t = 0; t <= n; t++) {
      const e = s(t);
      if (e <= l * 1.0000001) {
        r += e;
      }
    }
    const i = (t) => {
      let e = 0;
      let n = 1;
      for (let a = 0; a < 60; a++) {
        const a = (e + n) / 2;
        if (t(a)) {
          n = a;
        } else {
          e = a;
        }
      }
      return (e + n) / 2;
    };
    const h = (1 - o) / 2;
    const c = t === 0 ? 0 : i((a) => Dist.betaI(t, n - t + 1, a) > h);
    const m = t === n ? 1 : i((a) => Dist.betaI(t + 1, n - t, a) > 1 - h);
    return {
      phat: t / n,
      p: Math.min(1, r),
      lo: c,
      hi: m,
    };
  }
  function prop2(t, e, a, o, s = 0.95) {
    const l = t / e;
    const r = a / o;
    const i = Math.sqrt((l * (1 - l)) / e + (r * (1 - r)) / o);
    const h = i > 0 ? (l - r) / i : null;
    const c = Spc.normInv(1 - (1 - s) / 2) * Math.sqrt((l * (1 - l)) / e + (r * (1 - r)) / o);
    return {
      p1: l,
      p2: r,
      diff: l - r,
      z: h,
      p: h === null ? null : (1 - Spc.normCdf(Math.abs(h))) * 2,
      lo: l - r - c,
      hi: l - r + c,
    };
  }
  function ptukey(t, a, o) {
    if (!(t > 0)) {
      return 0;
    }
    const s = (t) => Math.exp((-t * t) / 2) / Math.sqrt(Math.PI * 2);
    const l = (t) => {
      let e = 0;
      for (let o = 0; o <= 200; o++) {
        const l = o * 0.08 - 8;
        e +=
          (o === 0 || o === 200 ? 1 : o % 2 ? 4 : 2) *
          s(l) *
          Math.pow(Math.max(0, Spc.normCdf(l) - Spc.normCdf(l - t)), a - 1);
      }
      return Math.min(1, (a * e * 0.08) / 3);
    };
    if (o > 5000) {
      return l(t);
    }
    const r = 1 / Math.sqrt(o * 2);
    const i = Math.max(0.000001, 1 - r * 8);
    const h = (1 + r * 8 + (o < 10 ? 2 : 0) - i) / 160;
    let c = 0;
    for (let n = 0; n <= 160; n++) {
      const a = i + n * h;
      c +=
        (n === 0 || n === 160 ? 1 : n % 2 ? 4 : 2) *
        Math.exp(
          Math.log(2) +
            (o / 2) * Math.log(o / 2) -
            Dist.lgam(o / 2) +
            (o - 1) * Math.log(a) -
            (o * a * a) / 2,
        ) *
        l(t * a);
    }
    return Math.min(1, (c * h) / 3);
  }
  function tukey(t, e = 0.95) {
    const n = anova(t);
    const a = t.length;
    let o = 0;
    let s = 100;
    for (let t = 0; t < 30; t++) {
      const t = (o + s) / 2;
      if (ptukey(t, a, n.df2) < e) {
        o = t;
      } else {
        s = t;
      }
    }
    const crit = (o + s) / 2;
    const pairs = [];
    for (let e = 0; e < a; e++) {
      for (let o = e + 1; o < a; o++) {
        const diff = c(t[e]) - c(t[o]);
        const i = Math.sqrt((n.msw / 2) * (1 / t[e].length + 1 / t[o].length));
        pairs.push({
          i: e,
          j: o,
          diff,
          lo: diff - crit * i,
          hi: diff + crit * i,
          p: Math.max(0, 1 - ptukey(Math.abs(diff) / i, a, n.df2)),
        });
      }
    }
    return {
      crit,
      pairs,
    };
  }
  function anova2(t, e, n) {
    const a = [...new Set(e)];
    const o = [...new Set(n)];
    const s = a.map(() => o.map(() => []));
    t.forEach((t, l) => s[a.indexOf(e[l])][o.indexOf(n[l])].push(t));
    const l = s[0][0].length;
    if (a.length < 2 || o.length < 2 || l < 1 || s.flat().some((t) => t.length !== l)) {
      return null;
    }
    const r = c(t);
    const i = s.map((t) => c(t.flat()));
    const p = o.map((t, e) => c(s.map((t) => t[e]).flat()));
    const u = o.length * l * sum(i.map((t) => (t - r) ** 2));
    const f = a.length * l * sum(p.map((t) => (t - r) ** 2));
    const total = ssq(t);
    let $ = 0;
    if (l > 1) {
      s.flat().forEach((t) => {
        $ += ssq(t);
      });
    }
    const y = l > 1 ? Math.max(0, total - u - f - $) : 0;
    const x = a.length - 1;
    const b = o.length - 1;
    const v = l > 1 ? x * b : 0;
    const k = t.length - 1 - x - b - v;
    if (l === 1) {
      $ = Math.max(0, total - u - f);
    }
    const M = $ / k;
    const S = (t, e) => ({
      ss: t,
      df: e,
      ms: t / e,
      f: t / e / M,
      p: fTail(t / e / M, e, k),
    });
    return {
      A: S(u, x),
      B: S(f, b),
      AB: l > 1 ? S(y, v) : null,
      E: {
        ss: $,
        df: k,
        ms: M,
      },
      total,
      r2: 1 - $ / total,
    };
  }
  function factorial(t, e, n = []) {
    const a = e.length;
    const o = t.length;
    const s = 1 << a;
    const l = Array(s).fill(0);
    const r = Array(s).fill(0);
    const i = t.map((t, n) => e.reduce((t, e, a) => t | (e[n] > 0 ? 1 << a : 0), 0));
    i.forEach((e, n) => {
      l[e]++;
      r[e] += t[n];
    });
    const p = [...l.keys()].filter((t) => l[t]);
    const runs = p.length;
    const $ = l[p[0]];
    if (runs < 2 || runs & (runs - 1) || p.some((t) => l[t] !== $)) {
      return null;
    }
    const x = [];
    const defining = [];
    for (let t = 1; t < s; t++) {
      const column = p.map((e) => (T(t & ~e) % 2 ? -1 : 1));
      if (column.every((t) => t === column[0])) {
        defining.push({
          mask: t,
          sign: column[0],
        });
        continue;
      }
      const n = x.find(
        (t) => t.column.every((t, n) => t === column[n]) || t.column.every((t, n) => t === -column[n]),
      );
      if (n) {
        n.masks.push({
          mask: t,
          sign: n.column[0] === column[0] ? 1 : -1,
        });
      } else {
        x.push({
          column,
          masks: [
            {
              mask: t,
              sign: 1,
            },
          ],
        });
      }
    }
    if (
      x.length !== runs - 1 ||
      x.some(
        (t, e) =>
          sum(t.column) !== 0 ||
          x.slice(e + 1).some((e) => {
            var n;
            var a;
            return ((n = t.column), (a = e.column), sum(n.map((t, e) => t * a[e]))) !== 0;
          }),
      )
    ) {
      return null;
    }
    const v = t.map((t, e) => (t - r[i[e]] / $) ** 2);
    const k = n.length;
    const M = k ? c(n) : 0;
    const ssE = sum(v) + sum(n.map((t) => (t - M) ** 2));
    const dfE = o - runs + Math.max(0, k - 1);
    const mse = dfE ? ssE / dfE : null;
    const q = (t, e) => T(t.mask) - T(e.mask) || t.mask - e.mask;
    const terms = x
      .map((t) => {
        const e = t.masks.slice().sort(q);
        const n = e[0];
        const a = n.sign;
        const s = a * sum(t.column.map((t, e) => t * r[p[e]]));
        const effect = s / (o / 2);
        return {
          mask: n.mask,
          effect,
          coef: effect / 2,
          ss: (s * s) / o,
          alias: e.slice(1).map((t) => ({
            mask: t.mask,
            sign: t.sign * a,
          })),
        };
      })
      .sort(q);
    let E;
    let A = null;
    if (dfE > 0 && mse > 0) {
      const t = Math.sqrt((mse * 4) / o);
      terms.forEach((e) => {
        e.t = e.effect / t;
        e.p = tail(e.t, (t) => tCdf(t, dfE), "two");
      });
      E = g(0.05, dfE) * t;
    } else if (dfE) {
      E = null;
    } else {
      const t = terms.map((t) => Math.abs(t.effect));
      const e = median(t) * 1.5;
      A = median(t.filter((t) => t < e * 2.5)) * 1.5;
      E = A > 0 ? g(0.05, terms.length / 3) * A : null;
    }
    let D = null;
    if (k) {
      const coef = M - c(t);
      const n = dfE && mse > 0 ? Math.sqrt(mse * (1 / o + 1 / k)) : null;
      const a = n ? coef / n : null;
      D = {
        n: k,
        coef,
        se: n,
        t: a,
        p: a === null ? undefined : tail(a, (t) => tCdf(t, dfE), "two"),
      };
    }
    const N = t.concat(n);
    return {
      center: D,
      se: dfE && mse > 0 ? Math.sqrt(mse / o) : null,
      mean: c(t),
      terms,
      r: $,
      runs,
      defining,
      resolution: defining.length ? Math.min(...defining.map((t) => T(t.mask))) : null,
      dfE,
      ssE,
      mse,
      limit: E,
      pse: A,
      r2: dfE ? 1 - ssE / ssq(N) : null,
    };
  }
  const T = (t) => {
    let e = 0;
    for (; t; t >>= 1) {
      e += t & 1;
    }
    return e;
  };
  function invert(t) {
    const e = t.length;
    const n = t.map((e, n) => [...e, ...t.map((t, e) => (n === e ? 1 : 0))]);
    for (let t = 0; t < e; t++) {
      let a = t;
      for (let o = t + 1; o < e; o++) {
        if (Math.abs(n[o][t]) > Math.abs(n[a][t])) {
          a = o;
        }
      }
      if (!(Math.abs(n[a][t]) > 1e-10)) {
        return null;
      }
      [n[t], n[a]] = [n[a], n[t]];
      const o = n[t][t];
      n[t] = n[t].map((t) => t / o);
      for (let a = 0; a < e; a++) {
        if (a !== t) {
          const e = n[a][t];
          if (e) {
            n[a] = n[a].map((a, o) => a - e * n[t][o]);
          }
        }
      }
    }
    return n.map((t) => t.slice(e));
  }
  function regress(t, e) {
    const n = t.length;
    const a = e.length;
    const dfE = n - a - 1;
    if (dfE < 1) {
      return null;
    }
    const s = e.map(c);
    const l = e.map((t) => Math.sqrt(variance(t)));
    const r = c(t);
    if (l.some((t) => !(t > 0)) || !(ssq(t) > 0)) {
      return null;
    }
    const i = e.map((t, e) => t.map((t) => (t - s[e]) / l[e]));
    const u = invert(i.map((t) => i.map((e) => sum(t.map((t, n) => t * e[n])) / (n - 1))));
    if (!u) {
      return null;
    }
    const g = i.map((e) => sum(e.map((e, n) => e * (t[n] - r))) / (n - 1));
    const $ = u.map((t) => sum(t.map((t, e) => t * g[e]))).map((t, e) => t / l[e]);
    const x = r - sum($.map((t, e) => t * s[e]));
    const fitted = t.map((t, n) => x + sum($.map((t, a) => t * e[a][n])));
    const resid = t.map((t, e) => t - fitted[e]);
    const k = sum(resid.map((t) => t * t));
    const M = ssq(t);
    const S = k / dfE;
    const w = u.map((t, e) => Math.sqrt((S * t[e]) / (n - 1)) / l[e]);
    let C = 0;
    for (let t = 0; t < a; t++) {
      for (let e = 0; e < a; e++) {
        C += (s[t] / l[t]) * u[t][e] * (s[e] / l[e]);
      }
    }
    const q = Math.sqrt(S * (1 / n + C / (n - 1)));
    const F = (coef, e) => ({
      coef,
      se: e,
      t: coef / e,
      p: e > 0 ? tail(coef / e, (t) => tCdf(t, dfE), "two") : 0,
    });
    const E = (M - k) / a / S;
    return {
      terms: [F(x, q), ...$.map((t, e) => F(t, w[e]))],
      vif: u.map((t, e) => t[e]),
      fitted,
      resid,
      s: Math.sqrt(S),
      r2: 1 - k / M,
      adj: 1 - S / (M / (n - 1)),
      f: E,
      p: fTail(E, a, dfE),
      dfE,
      k: a,
    };
  }
  function B(t) {
    const e = t.map((t, e) => e).sort((e, n) => t[e] - t[n]);
    const n = Array(t.length);
    let a = 0;
    for (let o = 0; o < e.length;) {
      let s = o;
      while (s + 1 < e.length && t[e[s + 1]] === t[e[o]]) {
        s++;
      }
      for (let t = o; t <= s; t++) {
        n[e[t]] = (o + s) / 2 + 1;
      }
      const l = s - o + 1;
      a += l * l * l - l;
      o = s + 1;
    }
    return {
      r: n,
      ties: a,
    };
  }
  function mannWhitney(t, e) {
    const a = t.length;
    const o = e.length;
    const s = a + o;
    const { r: l, ties } = B([...t, ...e]);
    const i = sum(l.slice(0, a));
    const c = i - (a * (a + 1)) / 2;
    const m = (a * o) / 2;
    const p = Math.sqrt(((a * o) / 12) * (s + 1 - ties / (s * (s - 1))));
    const u = p > 0 ? (Math.sign(c - m) * Math.max(0, Math.abs(c - m) - 0.5)) / p : 0;
    return {
      u: c,
      w: i,
      z: u,
      p: Math.min(1, (1 - Spc.normCdf(Math.abs(u))) * 2),
    };
  }
  function wilcoxon(t) {
    const e = t.filter((t) => t !== 0);
    const a = e.length;
    const { r: o, ties } = B(e.map(Math.abs));
    const plus = sum(o.filter((t, n) => e[n] > 0));
    const r = (a * (a + 1)) / 4;
    const i = Math.sqrt((a * (a + 1) * (a * 2 + 1)) / 24 - ties / 48);
    const c = (Math.sign(plus - r) * Math.max(0, Math.abs(plus - r) - 0.5)) / i;
    return {
      n: a,
      plus,
      z: c,
      p: Math.min(1, (1 - Spc.normCdf(Math.abs(c))) * 2),
    };
  }
  function kruskal(t) {
    const e = t.flat();
    const n = e.length;
    const { r: a, ties } = B(e);
    let s = 0;
    let l = 0;
    for (const e of t) {
      l += sum(a.slice(s, s + e.length)) ** 2 / e.length;
      s += e.length;
    }
    l = ((12 / (n * (n + 1))) * l - (n + 1) * 3) / (1 - ties / (n * n * n - n));
    return {
      h: l,
      df: t.length - 1,
      p: $(l, t.length - 1),
    };
  }
  function powerT(t, a, o, s, l = 0.05) {
    const r = s ? o * 2 - 2 : o - 1;
    const i = (Math.abs(t) / a) * Math.sqrt(s ? o / 2 : o);
    const h = g(l, r);
    if (i > 12 || r > 2000) {
      return Spc.normCdf(i - h) + Spc.normCdf(-i - h);
    } else {
      return Math.min(1, 1 - Dist.D.nct.cdf(h, r, i) + Dist.D.nct.cdf(-h, r, i));
    }
  }
  function powerP(t, e, a, o = 0.05) {
    const s = Spc.normInv(1 - o / 2);
    const l = (t + e) / 2;
    const r = Math.sqrt((l * 2 * (1 - l)) / a);
    const i = Math.sqrt((t * (1 - t) + e * (1 - e)) / a);
    const h = t - e;
    return Spc.normCdf((h - s * r) / i) + Spc.normCdf((-h - s * r) / i);
  }
  function sampleSize(t, e) {
    let n = 2;
    let a = 4;
    while (t(a) < e && a < 1000000) {
      n = a;
      a *= 2;
    }
    if (t(a) < e) {
      return null;
    }
    while (a - n > 1) {
      const o = (n + a) >> 1;
      if (t(o) >= e) {
        a = o;
      } else {
        n = o;
      }
    }
    if (t(n) >= e) {
      return n;
    } else {
      return a;
    }
  }
  function rsm(t, e) {
    const n = e.length;
    const a = e.map((t) => Math.min(...t));
    const o = e.map((t) => Math.max(...t));
    if (a.some((t, e) => !(o[e] > t))) {
      return null;
    }
    const mid = a.map((t, e) => (t + o[e]) / 2);
    const half = a.map((t, e) => (o[e] - t) / 2);
    const r = e.map((t, e) => t.map((t) => (t - mid[e]) / half[e]));
    const names = [];
    const c = [];
    for (let t = 0; t < n; t++) {
      names.push([t]);
      c.push(r[t]);
    }
    for (let t = 0; t < n; t++) {
      names.push([t, t]);
      c.push(r[t].map((t) => t * t));
    }
    for (let t = 0; t < n; t++) {
      for (let e = t + 1; e < n; e++) {
        names.push([t, e]);
        c.push(r[t].map((t, n) => t * r[e][n]));
      }
    }
    const fit = regress(t, c);
    if (!fit) {
      return null;
    }
    const u = fit.terms.map((t) => t.coef);
    const f = e.map(() => Array(n).fill(0));
    names.forEach((t, e) => {
      if (t.length === 2) {
        const n = u[e + 1];
        if (t[0] === t[1]) {
          f[t[0]][t[0]] = n;
        } else {
          f[t[0]][t[1]] = f[t[1]][t[0]] = n / 2;
        }
      }
    });
    const g = invert(f);
    const point = g ? g.map((t) => sum(t.map((t, e) => t * u[e + 1])) * -0.5) : null;
    const y = f.map((t) => t.slice());
    for (let t = 0; t < 60; t++) {
      for (let t = 0; t < n; t++) {
        for (let e = t + 1; e < n; e++) {
          if (Math.abs(y[t][e]) < 1e-14) {
            continue;
          }
          const a = Math.atan2(y[t][e] * 2, y[e][e] - y[t][t]) * 0.5;
          const o = Math.cos(a);
          const s = Math.sin(a);
          for (let a = 0; a < n; a++) {
            const n = y[a][t];
            const l = y[a][e];
            y[a][t] = o * n - s * l;
            y[a][e] = s * n + o * l;
          }
          for (let a = 0; a < n; a++) {
            const n = y[t][a];
            const l = y[e][a];
            y[t][a] = o * n - s * l;
            y[e][a] = s * n + o * l;
          }
        }
      }
    }
    const eig = y.map((t, e) => t[e]);
    const b = new Map();
    t.forEach((t, n) => {
      const a = e.map((t) => t[n]).join("|");
      (b.get(a) || b.set(a, []).get(a)).push(t);
    });
    const v = sum([...b.values()].map((t) => (t.length > 1 ? ssq(t) : 0)));
    const df2 = t.length - b.size;
    const df1 = fit.dfE - df2;
    let S = null;
    if (df2 > 0 && df1 > 0 && v > 0) {
      const t = Math.max(0, sum(fit.resid.map((t) => t * t)) - v) / df1 / (v / df2);
      S = {
        f: t,
        df1,
        df2,
        p: fTail(t, df1, df2),
      };
    }
    const w = sum(fit.resid.map((t) => t * t));
    const C = w / fit.dfE;
    const q = ssq(t);
    const F = (t) => (t.length === 1 ? 0 : t[0] === t[1] ? 1 : 2);
    const E = (t, e) => ({
      ss: t,
      df: e,
      ms: t / e,
      f: t / e / C,
      p: C > 0 ? fTail(t / e / C, e, fit.dfE) : 0,
    });
    const table = {
      model: E(q - w, names.length),
      blocks: [0, 1, 2].map((e) => {
        const n = ((e) => {
          const n = c.filter((t, n) => F(names[n]) !== e);
          const a = n.length ? regress(t, n) : null;
          if (n.length) {
            if (a) {
              return sum(a.resid.map((t) => t * t));
            } else {
              return null;
            }
          } else {
            return q;
          }
        })(e);
        const a = names.filter((t) => F(t) === e).length;
        if (n !== null && a) {
          return E(Math.max(0, n - w), a);
        } else {
          return null;
        }
      }),
      error: {
        ss: w,
        df: fit.dfE,
        ms: C,
      },
      pure:
        df2 > 0
          ? {
              ss: v,
              df: df2,
              ms: v / df2,
            }
          : null,
      lack:
        df2 > 0 && df1 > 0
          ? {
              ss: Math.max(0, w - v),
              df: df1,
            }
          : null,
      total: {
        ss: q,
        df: t.length - 1,
      },
    };
    const real = {
      c: u[0],
      t: names.map(() => 0),
    };
    const B = (t) => names.findIndex((e) => e.length === 1 && e[0] === t);
    names.forEach((t, e) => {
      const n = u[e + 1];
      if (t.length === 1) {
        real.t[e] += n / half[t[0]];
        real.c -= (n * mid[t[0]]) / half[t[0]];
        return;
      }
      const [a, o] = t;
      const r = n / (half[a] * half[o]);
      real.t[e] += r;
      real.c += r * mid[a] * mid[o];
      real.t[B(a)] -= r * mid[o];
      real.t[B(o)] -= r * mid[a];
    });
    return {
      fit,
      names,
      mid,
      half,
      point,
      eig,
      lack: S,
      at: (t) => u[0] + sum(names.map((e, n) => u[n + 1] * e.reduce((e, n) => e * t[n], 1))),
      table,
      real,
    };
  }
  function johnsonFit(t, e) {
    const [n, a, o, s] = t;
    const l = s - o;
    const r = a - n;
    const i = o - a;
    if (!(l > 0) || !(r > 0) || !(i > 0)) {
      return null;
    }
    const h = l / i;
    const c = r / i;
    const m = h * c;
    const p = (a + o) / 2;
    if (Math.abs(m - 1) < 0.000001) {
      return null;
    }
    if (m > 1) {
      const eta = (e * 2) / Math.acosh((h + c) * 0.5);
      const gamma = eta * Math.asinh((c - h) / (Math.sqrt(m - 1) * 2));
      const lambda = (i * 2 * Math.sqrt(m - 1)) / ((h + c - 2) * Math.sqrt(h + c + 2));
      const eps = p + (i * (c - h)) / ((h + c - 2) * 2);
      return {
        type: "SU",
        gamma,
        eta,
        lambda,
        eps,
        at: (e) => gamma + eta * Math.asinh((e - eps) / lambda),
      };
    }
    const u = i / l;
    const f = i / r;
    const g = (1 + u) * (1 + f);
    const d = u * f - 1;
    if (!(g > 4) || !(d > 0)) {
      return null;
    }
    const eta = e / Math.acosh(Math.sqrt(g) * 0.5);
    const gamma = eta * Math.asinh(((f - u) * Math.sqrt(g - 4)) / (d * 2));
    const lambda = (i * Math.sqrt((g - 2) * (g - 2) - 4)) / d;
    const eps = p - lambda / 2 + (i * (f - u)) / (d * 2);
    return {
      type: "SB",
      gamma,
      eta,
      lambda,
      eps,
      at: (t) =>
        t <= eps
          ? -Infinity
          : t >= eps + lambda
            ? Infinity
            : gamma + eta * Math.log((t - eps) / (lambda + eps - t)),
    };
  }
  function johnson(t) {
    const e = t.slice().sort((t, e) => t - e);
    const a = e.length;
    const o = (t) => {
      const n = a * t + 0.5;
      if (n < 1 || n > a) {
        return null;
      }
      const o = Math.floor(n);
      return e[o - 1] + (n - o) * ((e[o] === undefined ? e[o - 1] : e[o]) - e[o - 1]);
    };
    let s = null;
    for (let e = 25; e <= 125; e++) {
      const a = e / 100;
      const l = [-3, -1, 1, 3].map((t) => o(Spc.normCdf(t * a)));
      if (l.some((t) => t === null)) {
        continue;
      }
      const r = johnsonFit(l, a);
      if (!r) {
        continue;
      }
      const i = t.map(r.at);
      if (!i.every(Number.isFinite)) {
        continue;
      }
      const h = Spc.andersonDarling(i);
      if (h && (!s || h.p > s.p)) {
        s = Object.assign(r, {
          z: a,
          p: h.p,
          a2: h.a2,
          y: i,
        });
      }
    }
    return s;
  }
  Extra.stats = {
    johnson,
    johnsonFit,
    rsm,
    regress,
    mannWhitney,
    wilcoxon,
    kruskal,
    powerT,
    powerP,
    sampleSize,
    ttest1,
    ttest2,
    anova,
    levene,
    bartlett,
    chisq,
    prop1,
    prop2,
    ptukey,
    tukey,
    anova2,
    factorial,
  };
  const W = sel("alt", "Alternative", "Giả thuyết đối", [
    ["two", "Not equal ≠", "Khác ≠"],
    ["less", "Less than <", "Nhỏ hơn <"],
    ["greater", "Greater than >", "Lớn hơn >"],
  ]);
  const CONF = num("conf", "Confidence level %", "Độ tin cậy %", 95);
  const pText = (t) => (t < 0.001 ? "< 0.001" : t.toFixed(3));
  function conf(t) {
    const e = Number(String(t.v.conf).replace(",", "."));
    if (!(e > 50) || !(e < 100)) {
      t.fail("Confidence level must be between 50 and 100.", "Độ tin cậy phải trong khoảng 50 đến 100.");
    }
    return e / 100;
  }
  function number(t, e, n, a) {
    const o = String(t.v[e]).trim().replace(",", ".");
    const s = Number(o);
    if (!o || !Number.isFinite(s)) {
      t.fail(`Enter ${n} (a number).`, `Hãy nhập ${a} (một số).`);
    }
    return s;
  }
  function Y(t) {
    const e = t.num(t.v.y);
    const n = t.text(t.v.g);
    const a = new Map();
    e.forEach((t, e) => {
      if (t !== null && n[e] !== "") {
        if (!a.has(n[e])) {
          a.set(n[e], []);
        }
        a.get(n[e]).push(t);
      }
    });
    const names = [...a.keys()];
    const groups = names.map((t) => a.get(t));
    if (groups.length < 2 || groups.some((t) => t.length < 2)) {
      t.fail(
        "Needs a factor column with at least 2 groups, each with at least 2 values.",
        "Cần cột nhóm có ít nhất 2 nhóm, mỗi nhóm ít nhất 2 giá trị.",
      );
    }
    if (groups.length > 50) {
      t.fail(
        "Too many groups (max 50): is this the right factor column?",
        "Quá nhiều nhóm (tối đa 50): kiểm tra lại cột nhóm.",
      );
    }
    if (groups.every((t) => ssq(t) === 0)) {
      t.fail("No variation inside the groups.", "Trong các nhóm không có biến động.");
    }
    return {
      names,
      groups,
    };
  }
  const X = (t, e, n) =>
    t.stat(
      "Conclusion",
      "Kết luận",
      e < 1 - n
        ? t.tr(
            `p < ${+(1 - n).toFixed(3)}: significant difference`,
            `p < ${+(1 - n).toFixed(3)}: khác biệt có ý nghĩa`,
          )
        : t.tr(
            `p ≥ ${+(1 - n).toFixed(3)}: not enough evidence of a difference`,
            `p ≥ ${+(1 - n).toFixed(3)}: chưa đủ bằng chứng là khác`,
          ),
    );
  const J = (t, e, a) => {
    const o = a
      .map((t, a) => {
        const o = Spc.andersonDarling(t);
        if (o && o.p < 0.05) {
          return e[a];
        } else {
          return null;
        }
      })
      .filter((t) => t !== null);
    if (o.length) {
      t.note(
        `Not normal (Anderson-Darling p < 0.05): ${o.join(", ")}. With small samples the p-value above may mislead.`,
        `Không chuẩn (Anderson-Darling p < 0,05): ${o.join(", ")}. Mẫu nhỏ thì p ở trên có thể sai lệch.`,
      );
    }
  };
  function Q(t, e, n, array, title, yTitle) {
    t.note(
      "Boxplot quartiles use linear interpolation at position (n + 1)p; whiskers extend to the furthest value within 1.5 × IQR. Other tools may use a different quartile convention.",
      "Tứ phân vị boxplot nội suy tuyến tính tại vị trí (n + 1)p; râu kéo tới giá trị xa nhất trong 1,5 × IQR. Công cụ khác có thể dùng quy ước tứ phân vị khác.",
    );
    const l = e.map(t.safe);
    const traces = n.map((t, e) =>
      quartileBox({
        type: "box",
        y: t,
        x: t.map(() => l[e]),
        name: l[e],
        boxpoints: "all",
        jitter: 0.4,
        pointpos: -1.7,
        marker: {
          size: 4,
        },
        line: {
          width: 1,
        },
      }),
    );
    traces.push({
      type: "scatter",
      mode: "markers",
      x: l,
      y: n.map(c),
      name: t.tr("Mean, CI", "Trung bình, KTC"),
      marker: {
        color: "#1C1C1C",
        size: 9,
        symbol: "diamond",
      },
      error_y: {
        type: "data",
        array,
        color: "#129ECB",
        thickness: 2,
        width: 8,
      },
    });
    return {
      traces,
      layout: {
        xaxis: {
          type: "category",
        },
      },
      legend: false,
      title,
      yTitle,
      py: [
        "fig, ax = plt.subplots(figsize=(9, 5))",
        `ax.boxplot(${i(n)})`,
        `ax.set_xticks(range(1, ${n.length + 1}), ${i(e.map(String))})`,
        `ax.errorbar(range(1, ${n.length + 1}), ${i(n.map(c))}, yerr=${i(array)}, fmt="D", color="#1C1C1C", capsize=5)`,
        `ax.set_title(${i(title)})`,
      ],
    };
  }
  const tablePy = (t, e, n) => [
    `text = ${i(t)}`,
    "print(text)  # dán vào Excel",
    `fig, ax = plt.subplots(figsize=(9, ${Math.max(2, n.length * 0.3 + 1)}))`,
    'ax.axis("off")',
    `ax.table(cellText=${i(n.map((t) => t.map(String)))}, colLabels=${i(e)}, loc="upper center", cellLoc="center")`,
  ];
  const add = (e, n, a, o, controls, draw) =>
    Extra.add(e, {
      group: "tests",
      name: [n, a],
      fn: o,
      controls,
      draw,
    });
  const et = col("g", "Group (factor) column", "Cột nhóm (yếu tố)", {
    pick: 1,
    any: true,
  });
  const nt = col("y", "Measurement column", "Cột số đo", {
    pick: 0,
  });
  add(
    "ttest1",
    "1-sample t-test",
    "Kiểm định t một mẫu",
    "t-test",
    [
      col("c", "Measurement column", "Cột số đo"),
      text("mu", "Target mean (H0)", "Trung bình mục tiêu (H0)", ""),
      W,
      CONF,
    ],
    (t) => {
      const e = (function (t, e, n = 2) {
        const a = t.num(t.v[e]).filter((t) => t !== null);
        if (a.length < n) {
          t.fail(`At least ${n} numbers are needed.`, `Cần ít nhất ${n} số.`);
        }
        const o = t.skipped(t.v[e]);
        if (o) {
          t.note(`${o} empty or non-numeric cells skipped.`, `Bỏ qua ${o} ô trống hoặc không phải số.`);
        }
        return a;
      })(t, "c");
      const n = conf(t);
      const a = number(t, "mu", "the target mean", "trung bình mục tiêu");
      if (ssq(e) === 0) {
        t.fail("All values are equal.", "Mọi giá trị bằng nhau.");
      }
      const o = ttest1(e, a, t.v.alt, n);
      const s = t.head[t.v.c];
      t.stat(
        "N / mean / StDev / SE",
        "N / trung bình / độ lệch chuẩn / SE",
        `${o.n} / ${t.fmt(o.mean)} / ${t.fmt(o.sd)} / ${t.fmt(o.se)}`,
      );
      t.stat(n * 100 + "% CI of mean", `KTC ${n * 100}% của trung bình`, `${t.fmt(o.lo)} … ${t.fmt(o.hi)}`);
      t.stat("T / DF / p-value", "T / bậc tự do / p", `${t.fmt(o.t)} / ${o.df} / ${pText(o.p)}`);
      X(t, o.p, n);
      J(t, [s], [e]);
      const l = Q(t, [s], [e], [o.hi - o.mean], `1-sample t: ${s}`, s);
      l.layout.shapes = [
        {
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: a,
          y1: a,
          line: {
            color: "#A0745C",
            dash: "dash",
          },
        },
      ];
      l.py.push(`ax.axhline(${a}, color="red", ls="--")`);
      return l;
    },
  );
  add(
    "ttest2",
    "2-sample t-test",
    "Kiểm định t hai mẫu",
    "t-test",
    [
      nt,
      et,
      sel("shape", "How the data are laid out", "Cách xếp dữ liệu", [
        ["auto", "Detect automatically", "Tự nhận"],
        ["stacked", "Values + group column", "Cột giá trị + cột nhóm"],
        ["columns", "Two columns, one per sample", "Hai cột, mỗi cột một mẫu"],
      ]),
      sel("var", "Variances", "Phương sai", [
        ["welch", "Not assumed equal", "Không giả sử bằng nhau"],
        ["pooled", "Assume equal", "Giả sử bằng nhau"],
      ]),
      W,
      CONF,
    ],
    (t) => {
      const e = conf(t);
      const n = t.v.g >= 0 ? t.text(t.v.g).filter((t) => t !== "") : [];
      const a =
        t.v.shape === "columns" ||
        (t.v.shape !== "stacked" && t.v.y !== t.v.g && new Set(n).size > 2 && t.isNum(t.v.g));
      const { names, groups } = a
        ? {
            names: [t.head[t.v.y], t.head[t.v.g]],
            groups: [t.v.y, t.v.g].map((e) => t.num(e).filter((t) => t !== null)),
          }
        : Y(t);
      if (a && groups.some((t) => t.length < 2)) {
        t.fail("Each column needs at least 2 numbers.", "Mỗi cột cần ít nhất 2 số.");
      }
      if (a) {
        t.note(
          `Read as two separate samples: ${names[0]} and ${names[1]}.`,
          `Đang hiểu là hai mẫu riêng: ${names[0]} và ${names[1]}.`,
        );
      }
      if (groups.length !== 2) {
        t.fail(
          `The group column must have exactly 2 groups (it has ${groups.length}). For 3 or more use One-way ANOVA.`,
          `Cột nhóm phải có đúng 2 nhóm (đang có ${groups.length}). Từ 3 nhóm dùng ANOVA một yếu tố.`,
        );
      }
      const l = ttest2(groups[0], groups[1], t.v.var === "pooled", t.v.alt, e);
      groups.forEach((e, n) =>
        t.stat(
          `${names[n]}: N / mean / StDev`,
          `${names[n]}: N / trung bình / độ lệch chuẩn`,
          `${e.length} / ${t.fmt(c(e))} / ${t.fmt(Math.sqrt(variance(e)))}`,
        ),
      );
      t.stat(
        `Difference (${names[0]} − ${names[1]}), ${e * 100}% CI`,
        `Chênh lệch (${names[0]} − ${names[1]}), KTC ${e * 100}%`,
        `${t.fmt(l.diff)} (${t.fmt(l.lo)} … ${t.fmt(l.hi)})`,
      );
      t.stat("T / DF / p-value", "T / bậc tự do / p", `${t.fmt(l.t)} / ${t.fmt(l.df)} / ${pText(l.p)}`);
      X(t, l.p, e);
      J(t, names, groups);
      return Q(
        t,
        names,
        groups,
        groups.map((t) => g(1 - e, t.length - 1) * Math.sqrt(variance(t) / t.length)),
        `2-sample t: ${t.head[t.v.y]}`,
        t.head[t.v.y],
      );
    },
  );
  add(
    "paired",
    "Paired t-test",
    "Kiểm định t ghép cặp",
    "paired",
    [
      col("a", "First column (before)", "Cột thứ nhất (trước)", {
        pick: 0,
      }),
      col("b", "Second column (after)", "Cột thứ hai (sau)", {
        pick: 1,
      }),
      W,
      CONF,
    ],
    (t) => {
      const e = t.num(t.v.a);
      const n = t.num(t.v.b);
      const a = conf(t);
      const o = e.map((t, e) => (t === null || n[e] === null ? null : t - n[e])).filter((t) => t !== null);
      if (o.length < 2 || ssq(o) === 0) {
        t.fail(
          "Needs at least 2 complete pairs whose differences are not all equal.",
          "Cần ít nhất 2 cặp đủ số, chênh lệch không bằng nhau hết.",
        );
      }
      const s = ttest1(o, 0, t.v.alt, a);
      const l = `${t.head[t.v.a]} − ${t.head[t.v.b]}`;
      t.stat(
        "Pairs / mean difference / StDev",
        "Số cặp / chênh lệch trung bình / độ lệch chuẩn",
        `${s.n} / ${t.fmt(s.mean)} / ${t.fmt(s.sd)}`,
      );
      t.stat(
        a * 100 + "% CI of difference",
        `KTC ${a * 100}% của chênh lệch`,
        `${t.fmt(s.lo)} … ${t.fmt(s.hi)}`,
      );
      t.stat("T / DF / p-value", "T / bậc tự do / p", `${t.fmt(s.t)} / ${s.df} / ${pText(s.p)}`);
      X(t, s.p, a);
      J(t, [l], [o]);
      const r = Q(t, [l], [o], [s.hi - s.mean], `Paired t: ${l}`, t.tr("Difference", "Chênh lệch"));
      r.layout.shapes = [
        {
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: 0,
          y1: 0,
          line: {
            color: "#A0745C",
            dash: "dash",
          },
        },
      ];
      r.py.push('ax.axhline(0, color="red", ls="--")');
      return r;
    },
  );
  add("anova1", "One-way ANOVA", "ANOVA một yếu tố", "anova", [nt, et, CONF], (e) => {
    const { names, groups } = Y(e);
    const o = conf(e);
    const s = anova(groups);
    e.stat(
      "Factor: DF / SS / MS",
      "Yếu tố: bậc tự do / SS / MS",
      `${s.df1} / ${e.fmt(s.between)} / ${e.fmt(s.msb)}`,
    );
    e.stat(
      "Error: DF / SS / MS",
      "Sai số: bậc tự do / SS / MS",
      `${s.df2} / ${e.fmt(s.within)} / ${e.fmt(s.msw)}`,
    );
    e.stat("F / p-value", "F / p", `${e.fmt(s.f)} / ${pText(s.p)}`);
    e.stat("S pooled / R-sq", "S gộp / R²", `${e.fmt(s.sp)} / ${(s.r2 * 100).toFixed(2)}%`);
    const l = s.between + s.within;
    const r = sum(groups.map((t) => t.length));
    const i = groups.every((t) => t.length > 1)
      ? sum(groups.map((t) => ssq(t) * (t.length / (t.length - 1)) ** 2))
      : null;
    const u = (t) => `${Math.max(0, t * 100).toFixed(2)}%`;
    e.stat(
      "R-sq(adj) / R-sq(pred)",
      "R² hiệu chỉnh / R² dự báo",
      `${u(1 - s.msw / (l / (r - 1)))} / ${i === null ? "—" : u(1 - i / l)}`,
    );
    groups.forEach((t, a) =>
      e.stat(
        `${names[a]}: N / mean / StDev`,
        `${names[a]}: N / trung bình / độ lệch chuẩn`,
        `${t.length} / ${e.fmt(c(t))} / ${e.fmt(Math.sqrt(variance(t)))}`,
      ),
    );
    X(e, s.p, o);
    J(e, names, groups);
    const f = levene(groups);
    const d = Extra.stats.summary
      ? Extra.stats.summary(
          groups.map((t) => t.length),
          groups.map(c),
          groups.map((t) => Math.sqrt(variance(t))),
        )
      : null;
    if (d && d.welch) {
      e.stat(
        "Welch F / DF / p (variances may differ)",
        "Welch F / bậc tự do / p (phương sai có thể khác)",
        `${e.fmt(d.welch.f)} / ${e.fmt(d.welch.df2)} / ${pText(d.welch.p)}`,
      );
    }
    if (f.p < 0.05) {
      e.note(
        `Variances differ (Levene p = ${pText(f.p)}): use the Welch line and the Games-Howell comparisons instead of classic ANOVA and Tukey.`,
        `Phương sai khác nhau (Levene p = ${pText(f.p)}): hãy dùng dòng Welch và so cặp Games-Howell thay cho ANOVA thường và Tukey.`,
      );
      if (d && groups.length > 2 && groups.length <= 10) {
        d.pairs.forEach((t) =>
          e.stat(
            `Games-Howell: ${names[t.i]} − ${names[t.j]}`,
            `Games-Howell: ${names[t.i]} − ${names[t.j]}`,
            `${e.fmt(t.d)}, p ${t.p < 0.001 ? "< 0.001" : "= " + t.p.toFixed(3)}`,
          ),
        );
      }
    }
    if (groups.length > 2 && groups.length <= 10 && s.df2 > 1) {
      tukey(groups, o).pairs.forEach((t) =>
        e.stat(
          `Tukey: ${names[t.i]} − ${names[t.j]}`,
          `Tukey: ${names[t.i]} − ${names[t.j]}`,
          `${e.fmt(t.diff)} (${e.fmt(t.lo)} … ${e.fmt(t.hi)}), p ${t.p < 0.001 ? "< 0.001" : "= " + t.p.toFixed(3)}${t.p < 1 - o ? e.tr(" · different", " · khác nhau") : ""}`,
        ),
      );
    } else if (groups.length > 10) {
      e.note("Tukey comparisons are shown for up to 10 groups.", "So cặp Tukey chỉ hiện khi tối đa 10 nhóm.");
    }
    const $ = g(1 - o, s.df2);
    return Q(
      e,
      names,
      groups,
      groups.map((t) => ($ * s.sp) / Math.sqrt(t.length)),
      `One-way ANOVA: ${e.head[e.v.y]} / ${e.head[e.v.g]}`,
      e.head[e.v.y],
    );
  });
  add(
    "vartest",
    "Test for equal variances",
    "Kiểm định phương sai bằng nhau",
    "levene",
    [nt, et, CONF],
    (t) => {
      const { names, groups } = Y(t);
      const a = conf(t);
      const o = levene(groups);
      t.stat(
        "Levene (Brown-Forsythe): F / p",
        "Levene (Brown-Forsythe): F / p",
        `${t.fmt(o.f)} / ${pText(o.p)}`,
      );
      if (groups.every((t) => ssq(t) > 0)) {
        const e = bartlett(groups);
        t.stat(
          "Bartlett (normal data only): statistic / p",
          "Bartlett (chỉ cho dữ liệu chuẩn): thống kê / p",
          `${t.fmt(e.stat)} / ${pText(e.p)}`,
        );
      }
      groups.forEach((n, a) =>
        t.stat(
          `${names[a]}: N / StDev`,
          `${names[a]}: N / độ lệch chuẩn`,
          `${n.length} / ${t.fmt(Math.sqrt(variance(n)))}`,
        ),
      );
      X(t, o.p, a);
      J(t, names, groups);
      return Q(
        t,
        names,
        groups,
        groups.map((t) => g(1 - a, t.length - 1) * Math.sqrt(variance(t) / t.length)),
        `Equal variances: ${t.head[t.v.y]}`,
        t.head[t.v.y],
      );
    },
  );
  add(
    "chisq",
    "Chi-square test of association",
    "Kiểm định khi bình phương (mối liên hệ)",
    "chi-square / crosstable",
    [
      col("a", "Row category column", "Cột phân loại theo hàng", {
        pick: 0,
        any: true,
      }),
      col("b", "Column category column", "Cột phân loại theo cột", {
        pick: 1,
        any: true,
      }),
      col("n", "Count column (none = one row is one item)", "Cột số lượng (không = mỗi dòng là một)", {
        optional: true,
      }),
      CONF,
    ],
    (t) => {
      const e = t.text(t.v.a);
      const n = t.text(t.v.b);
      const a = t.v.n >= 0 ? t.num(t.v.n) : null;
      const o = conf(t);
      const s = e.map((t, e) => t !== "" && n[e] !== "" && (!a || a[e] !== null));
      const l = [...new Set(e.filter((t, e) => s[e]))];
      const r = [...new Set(n.filter((t, e) => s[e]))];
      if (l.length < 2 || r.length < 2 || l.length > 30 || r.length > 30) {
        t.fail(
          "Each category column needs 2 to 30 different values.",
          "Mỗi cột phân loại cần từ 2 đến 30 giá trị khác nhau.",
        );
      }
      const c = l.map(() => r.map(() => 0));
      e.forEach((t, e) => {
        if (s[e]) {
          c[l.indexOf(t)][r.indexOf(n[e])] += a ? a[e] : 1;
        }
      });
      if (
        c.flat().some((t) => t < 0) ||
        c.some((t) => sum(t) === 0) ||
        r.some((t, e) => c.every((t) => t[e] === 0))
      ) {
        t.fail(
          "Counts must be ≥ 0 and no row or column may be all zero.",
          "Số lượng phải ≥ 0 và không có hàng hay cột toàn số 0.",
        );
      }
      const m = chisq(c);
      t.stat(
        "Pearson chi-square / DF / p-value",
        "Khi bình phương Pearson / bậc tự do / p",
        `${t.fmt(m.stat)} / ${m.df} / ${pText(m.p)}`,
      );
      l.forEach((e, n) =>
        t.stat(
          `${e}: observed (expected)`,
          `${e}: quan sát (kỳ vọng)`,
          r.map((t, e) => `${t}: ${c[n][e]} (${m.expected[n][e].toFixed(1)})`).join(" · "),
        ),
      );
      X(t, m.p, o);
      if (m.small) {
        t.note(
          `${m.small} cells have expected count < 5: the p-value may be wrong; merge categories or collect more.`,
          `${m.small} ô có giá trị kỳ vọng < 5: p có thể sai; hãy gộp nhóm hoặc lấy thêm dữ liệu.`,
        );
      }
      const traces = r.map((e, n) => ({
        type: "bar",
        name: t.safe(e),
        x: l.map(t.safe),
        y: c.map((t) => t[n]),
      }));
      const title = `${t.head[t.v.a]} × ${t.head[t.v.b]}`;
      return {
        traces,
        layout: {
          barmode: "group",
          xaxis: {
            type: "category",
          },
        },
        title,
        yTitle: t.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...r.map(
            (t, e) =>
              `ax.bar(np.arange(${l.length}) + ${((e - (r.length - 1) / 2) * 0.8) / r.length}, ${i(c.map((t) => t[e]))}, ${0.8 / r.length}, label=${i(String(t))})`,
          ),
          `ax.set_xticks(range(${l.length}), ${i(l.map(String))})`,
          "ax.legend()",
          `ax.set_title(${i(title)})`,
        ],
      };
    },
  );
  add(
    "prop",
    "1 or 2 proportions test",
    "Kiểm định 1 hoặc 2 tỉ lệ",
    "proportions",
    [
      text("k1", "Events in sample 1 (e.g. defective units)", "Số sự kiện mẫu 1 (ví dụ số sản phẩm lỗi)", ""),
      text("n1", "Size of sample 1", "Cỡ mẫu 1", ""),
      text("k2", "Events in sample 2 (empty = one sample)", "Số sự kiện mẫu 2 (trống = một mẫu)", ""),
      text("n2", "Size of sample 2", "Cỡ mẫu 2", ""),
      text("p0", "Target proportion for one sample (0–1)", "Tỉ lệ mục tiêu khi một mẫu (0–1)", "0.5"),
      CONF,
    ],
    (t) => {
      const n = conf(t);
      const a = (e, n) => {
        const a = number(t, e, "the event count", "số sự kiện");
        const o = number(t, n, "the sample size", "cỡ mẫu");
        if (!Number.isInteger(a) || !Number.isInteger(o) || a < 0 || o < 1 || a > o || o > 1000000) {
          t.fail(
            "Counts must be whole numbers with 0 ≤ events ≤ size ≤ 1 000 000.",
            "Phải là số nguyên với 0 ≤ số sự kiện ≤ cỡ mẫu ≤ 1.000.000.",
          );
        }
        return [a, o];
      };
      const [o, s] = a("k1", "n1");
      let l;
      let r;
      let h;
      let c;
      let m;
      let p;
      if (String(t.v.k2).trim()) {
        const [i, u] = a("k2", "n2");
        if (o + i === 0 || o + i === s + u) {
          t.fail(
            "Both samples have no events (or only events).",
            "Cả hai mẫu không có sự kiện nào (hoặc toàn sự kiện).",
          );
        }
        const f = prop2(o, s, i, u, n);
        const g = prop1(o, s, 0.5, n);
        const d = prop1(i, u, 0.5, n);
        t.stat("Proportions 1 / 2", "Tỉ lệ 1 / 2", `${t.fmt(f.p1)} / ${t.fmt(f.p2)}`);
        t.stat(
          `Difference, ${n * 100}% CI`,
          `Chênh lệch, KTC ${n * 100}%`,
          f.z === null ? `${t.fmt(f.diff)} (—)` : `${t.fmt(f.diff)} (${t.fmt(f.lo)} … ${t.fmt(f.hi)})`,
        );
        t.stat(
          "Z / p-value (normal approximation)",
          "Z / p (xấp xỉ chuẩn)",
          f.z === null ? "—" : `${t.fmt(f.z)} / ${pText(f.p)}`,
        );
        const $ = Math.min(o, s - o, i, u - i) < 5;
        const y =
          $ || s + u <= 100000
            ? (function (t, n, a, o) {
                const s = t + a;
                const l = (t, n) => Dist.lgam(t + 1) - Dist.lgam(n + 1) - Dist.lgam(t - n + 1);
                const r = (t) => Math.exp(l(n, t) + l(o, s - t) - l(n + o, s));
                const i = r(t) * 1.0000001;
                let h = 0;
                for (let t = Math.max(0, s - o); t <= Math.min(s, n); t++) {
                  const e = r(t);
                  if (e <= i) {
                    h += e;
                  }
                }
                return Math.min(1, h);
              })(o, s, i, u)
            : null;
        if (y !== null) {
          t.stat("Fisher's exact p-value", "p chính xác Fisher", pText(y));
        }
        if ($) {
          t.note(
            "Fewer than 5 events or non-events in a sample: the normal approximation is weak, so the conclusion uses Fisher's exact p-value.",
            "Có mẫu ít hơn 5 sự kiện (hoặc không sự kiện): xấp xỉ chuẩn kém tin cậy, nên kết luận dùng p chính xác Fisher.",
          );
        }
        [l, r, h, c, m, p] = [
          ["1", "2"],
          [f.p1, f.p2],
          [f.p1 - g.lo, f.p2 - d.lo],
          [g.hi - f.p1, d.hi - f.p2],
          $ ? y : f.p,
          "2 proportions",
        ];
      } else {
        const a = number(t, "p0", "the target proportion", "tỉ lệ mục tiêu");
        if (!(a > 0) || !(a < 1)) {
          t.fail("Target proportion must be between 0 and 1.", "Tỉ lệ mục tiêu phải trong khoảng 0 đến 1.");
        }
        const i = (function (t, n, a, o = 0.95) {
          const s = (a) => {
            const o = [];
            for (let t = 0; t <= n; t++) {
              o.push(
                Math.exp(
                  Dist.lgam(n + 1) -
                    Dist.lgam(t + 1) -
                    Dist.lgam(n - t + 1) +
                    t * Math.log(a) +
                    (n - t) * Math.log(1 - a),
                ),
              );
            }
            let s = 0;
            let l = 0;
            for (let e = t; e <= n; e++) {
              s += o[e];
            }
            for (let e = 0; e <= t; e++) {
              l += o[e];
            }
            const r = Math.min(s, l) * 1.000000001;
            let i = 0;
            let h = 0;
            if (s <= l) {
              for (let t = 0; t <= n && ((h += o[t]), !(h > r)); t++) {
                i = h;
              }
            } else {
              for (let t = n; t >= 0 && ((h += o[t]), !(h > r)); t--) {
                i = h;
              }
            }
            return Math.min(1, Math.min(s, l) + i);
          };
          const l = prop1(t, n, a, o);
          const r = 1 - o;
          const i = (t, e) => {
            const n = (e - t) / 400;
            let a = t;
            for (let e = 1; e <= 400; e++) {
              const o = t + n * e;
              if (s(o) > r) {
                let t = o;
                for (let e = 0; e < 30; e++) {
                  const e = (a + t) / 2;
                  if (s(e) > r) {
                    t = e;
                  } else {
                    a = e;
                  }
                }
                return t;
              }
              a = o;
            }
            return t;
          };
          const h = n > 5000;
          return {
            phat: t / n,
            p: h ? l.p : s(a),
            lo: t === 0 || h ? l.lo : i(l.lo, t / n),
            hi: t === n || h ? l.hi : i(l.hi, t / n),
            blaker: !h,
          };
        })(o, s, a, n);
        t.stat("Sample proportion", "Tỉ lệ mẫu", t.fmt(i.phat));
        t.stat(
          `${n * 100}% CI (exact${i.blaker ? ", Blaker" : ""})`,
          `KTC ${n * 100}% (chính xác${i.blaker ? ", Blaker" : ""})`,
          `${t.fmt(i.lo)} … ${t.fmt(i.hi)}`,
        );
        t.stat("Exact p-value (two-sided)", "p chính xác (hai phía)", pText(i.p));
        let u = 0;
        let f = 0;
        let g = 0;
        for (let t = 0; t <= s; t++) {
          const n = Math.exp(
            Dist.lgam(s + 1) -
              Dist.lgam(t + 1) -
              Dist.lgam(s - t + 1) +
              t * Math.log(a) +
              (s - t) * Math.log(1 - a),
          );
          if (t < o) {
            u += n;
          } else if (t > o) {
            g += n;
          } else {
            f = n;
          }
        }
        const d = Math.min(1, (Math.min(u, g) + f / 2) * 2);
        t.stat(
          "Mid-p value (two-sided, another method)",
          "p theo cách mid-p (hai phía, cách khác)",
          pText(d),
        );
        const $ = 1 - n;
        if (i.p < $ != d < $) {
          t.note(
            "BORDERLINE: the two methods lead to opposite conclusions at this significance level. Do not average them. Use the method fixed beforehand by your rule or plan; if none, keep the larger p (more cautious) and collect more data.",
            "SÁT RANH GIỚI: hai cách tính cho hai kết luận ngược nhau ở mức ý nghĩa này. Không lấy trung bình. Dùng cách đã quy định từ trước; nếu chưa quy định, giữ p lớn hơn (thận trọng hơn) và lấy thêm dữ liệu.",
          );
        } else {
          t.note(
            "Another method or program (for example an adjusted Blaker method) may show a slightly different p-value; here both values shown lead to the same conclusion.",
            "Cách tính hoặc phần mềm khác (ví dụ Blaker hiệu chỉnh) có thể ra p hơi khác; ở đây hai số đang hiện dẫn đến cùng một kết luận.",
          );
        }
        [l, r, h, c, m, p] = [
          ["1"],
          [i.phat],
          [i.phat - i.lo],
          [i.hi - i.phat],
          i.p,
          `1 proportion (H0: ${a})`,
        ];
      }
      X(t, m, n);
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: l,
            y: r,
            marker: {
              size: 10,
              color: "#2F6CB6",
              symbol: "diamond",
            },
            error_y: {
              type: "data",
              symmetric: false,
              array: c,
              arrayminus: h,
              width: 10,
            },
          },
        ],
        layout: {
          xaxis: {
            type: "category",
          },
        },
        legend: false,
        title: p,
        xTitle: t.tr("Sample", "Mẫu"),
        yTitle: t.tr("Proportion", "Tỉ lệ"),
        py: [
          "fig, ax = plt.subplots(figsize=(7, 5))",
          `ax.errorbar(${i(l)}, ${i(r)}, yerr=[${i(h)}, ${i(c)}], fmt="D", capsize=6)`,
          `ax.set_title(${i(p)})`,
        ],
      };
    },
  );
  Extra.types.prop.noData = true;
  add(
    "anova2",
    "Two-way ANOVA (with interaction)",
    "ANOVA hai yếu tố (có tương tác)",
    "two-way",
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
    ],
    (t) => {
      const e = t.num(t.v.y);
      const n = t.text(t.v.a);
      const a = t.text(t.v.b);
      const o = e.map((t, e) => t !== null && n[e] !== "" && a[e] !== "");
      const s = (t) => t.filter((t, e) => o[e]);
      const l = s(e);
      const r = s(n);
      const h = s(a);
      const m = [...new Set(r)];
      const p = [...new Set(h)];
      if (m.length > 20 || p.length > 20) {
        t.fail("Each factor can have at most 20 levels.", "Mỗi yếu tố tối đa 20 mức.");
      }
      const u = l.length ? anova2(l, r, h) : null;
      if (!u || !!(u.E.df < 1) || !(u.E.ms > 0)) {
        t.fail(
          "Needs a balanced design: every A × B combination with the same number of rows, and some variation left for error.",
          "Cần thiết kế cân bằng: mọi tổ hợp A × B có số dòng bằng nhau, và còn biến động cho sai số.",
        );
      }
      const f = {
        A: t.head[t.v.a],
        B: t.head[t.v.b],
        AB: `${t.head[t.v.a]} × ${t.head[t.v.b]}`,
      };
      for (const e of ["A", "B", "AB"]) {
        if (u[e]) {
          t.stat(
            `${f[e]}: DF / SS / MS / F / p`,
            `${f[e]}: bậc tự do / SS / MS / F / p`,
            `${u[e].df} / ${t.fmt(u[e].ss)} / ${t.fmt(u[e].ms)} / ${t.fmt(u[e].f)} / ${pText(u[e].p)}`,
          );
        }
      }
      t.stat(
        "Error: DF / SS / MS",
        "Sai số: bậc tự do / SS / MS",
        `${u.E.df} / ${t.fmt(u.E.ss)} / ${t.fmt(u.E.ms)}`,
      );
      const g = ["A", "B", "AB", "E"].reduce((t, e) => t + (u[e] ? u[e].ss : 0), 0);
      const d = l.length / (m.length * p.length);
      const $ = (t) => `${Math.max(0, t * 100).toFixed(2)}%`;
      t.stat(
        "R-sq / R-sq(adj) / R-sq(pred)",
        "R² / R² hiệu chỉnh / R² dự báo",
        `${$(u.r2)} / ${$(1 - u.E.ms / (g / (l.length - 1)))} / ${u.AB && d > 1 ? $(1 - (u.E.ss * (d / (d - 1)) ** 2) / g) : "—"}`,
      );
      if (u.AB) {
        if (u.AB.p < 0.05) {
          t.note(
            "Significant interaction: read the lines together, not each factor alone.",
            "Có tương tác đáng kể: phải đọc các đường cùng nhau, đừng xét riêng từng yếu tố.",
          );
        }
      } else {
        t.note(
          "One row per combination: interaction cannot be separated from error.",
          "Mỗi tổ hợp chỉ một dòng: không tách được tương tác khỏi sai số.",
        );
      }
      const traces = p.map((e) => ({
        type: "scatter",
        mode: "lines+markers",
        name: t.safe(`${t.head[t.v.b]} = ${e}`),
        x: m.map(t.safe),
        y: m.map((t) => c(l.filter((n, a) => r[a] === t && h[a] === e))),
      }));
      const title = `Two-way ANOVA: ${t.head[t.v.y]}`;
      return {
        traces,
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: f.A,
        yTitle: t.tr("Mean", "Trung bình"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map((t) => `ax.plot(${i(m.map(String))}, ${i(t.y)}, "o-", label=${i(t.name)})`),
          "ax.legend()",
          `ax.set_title(${i(title)})`,
        ],
      };
    },
  );
  const at = (t, e, pick, optional) =>
    col(t, `Factor ${e}${optional ? " (optional)" : ""}`, `Yếu tố ${e}${optional ? " (tuỳ chọn)" : ""}`, {
      pick,
      optional,
      any: true,
    });
  add(
    "doe",
    "DOE: analyse 2-level factorial",
    "DOE: phân tích giai thừa 2 mức",
    "factorial",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 3,
      }),
      at("a", "A", 0),
      at("b", "B", 1),
      at("c", "C", 2, true),
      at("d", "D", 0, true),
      at("e", "E", 0, true),
      at("f", "F", 0, true),
      at("g", "G", 0, true),
    ],
    (t) => {
      const e = ["a", "b", "c", "d", "e", "f", "g"].filter((e) => t.v[e] >= 0);
      const n = t.num(t.v.y);
      const a = e.map((e) => t.text(t.v[e]));
      if (new Set(e.map((e) => t.v[e])).size !== e.length || e.some((e) => t.v[e] === t.v.y)) {
        t.fail(
          "Choose a different column for each factor and for the response.",
          "Mỗi yếu tố và đáp ứng phải là một cột khác nhau.",
        );
      }
      const o = n.map((t, e) => t !== null && a.every((t) => t[e] !== ""));
      const s = n.filter((t, e) => o[e]);
      const l = a.map((t) => t.filter((t, e) => o[e]));
      const r = (t) => Number(String(t).replace(",", "."));
      const h = l.map((t) => {
        const e = [...new Set(t.map(r))].sort((t, e) => t - e);
        if (
          e.length === 3 &&
          e.every(Number.isFinite) &&
          Math.abs(e[1] - (e[0] + e[2]) / 2) <= (e[2] - e[0]) * 0.000001
        ) {
          return e[1];
        } else {
          return null;
        }
      });
      const c = s.map((t, e) => l.filter((t, n) => h[n] !== null && r(t[e]) === h[n]).length);
      if (c.some((t) => t > 0 && t < l.length)) {
        t.fail(
          "A center point must have every factor at its middle value.",
          "Điểm tâm phải có mọi yếu tố ở đúng mức giữa.",
        );
      }
      const m = c.map((t) => t === l.length && t > 0);
      const p = s.filter((t, e) => !m[e]);
      const u = s.filter((t, e) => m[e]);
      const f = [];
      const g = [];
      l.forEach((n, a) => {
        const o = n.filter((t, e) => !m[e]);
        const s = [...new Set(o)];
        if (s.length !== 2) {
          t.fail(
            `Factor "${t.head[t.v[e[a]]]}" must have exactly 2 levels (it has ${s.length}).`,
            `Yếu tố "${t.head[t.v[e[a]]]}" phải có đúng 2 mức (đang có ${s.length}).`,
          );
        }
        s.sort((t, e) => (Number.isFinite(r(t)) && Number.isFinite(r(e)) ? r(t) - r(e) : t.localeCompare(e)));
        f.push(o.map((t) => (t === s[1] ? 1 : -1)));
        g.push(`${"ABCDEFG"[a]} = ${t.head[t.v[e[a]]]} (−1: ${s[0]}, +1: ${s[1]})`);
      });
      if (p.length && p.every((t) => t === p[0])) {
        t.fail(
          "All responses are identical, so there is no effect to estimate.",
          "Mọi kết quả đo giống hệt nhau nên không có hiệu ứng nào để tính.",
        );
      }
      const d = p.length ? factorial(p, f, u) : null;
      if (!d) {
        t.fail(
          "Needs a full or regular fractional factorial: an orthogonal set of level combinations, each repeated the same number of times.",
          "Cần giai thừa đầy đủ hoặc phân đoạn đều đặn: tập tổ hợp mức trực giao, mỗi tổ hợp lặp cùng số lần.",
        );
      }
      const $ = (t) => [..."ABCDEFG"].filter((e, n) => t & (1 << n)).join("");
      g.forEach((e, n) => t.stat(`Factor ${"ABCDEFG"[n]}`, `Yếu tố ${"ABCDEFG"[n]}`, e));
      t.stat(
        "Mean / replicates / error DF",
        "Trung bình / số lần lặp / bậc tự do sai số",
        `${t.fmt(d.mean)} / ${d.r} / ${d.dfE}`,
      );
      if (d.defining.length) {
        t.stat(
          "Fractional design: runs / resolution",
          "Thiết kế phân đoạn: số tổ hợp / độ phân giải",
          `${d.runs} / ${d.resolution}`,
        );
        t.stat(
          "Aliases (cannot be separated)",
          "Alias (không tách được)",
          d.terms
            .map(
              (t) => `${$(t.mask)} = ${t.alias.map((t) => (t.sign < 0 ? "−" : "") + $(t.mask)).join(" = ")}`,
            )
            .filter((t) => !t.endsWith("= "))
            .join(" ; "),
        );
        if (d.resolution < 4) {
          t.note(
            "Resolution III: main effects are mixed with two-factor interactions.",
            "Độ phân giải III: hiệu ứng chính bị trộn với tương tác hai yếu tố.",
          );
        }
      }
      d.terms.forEach((e) =>
        t.stat(
          `${$(e.mask)}: effect / coefficient${d.dfE ? " / p" : ""}`,
          `${$(e.mask)}: hiệu ứng / hệ số${d.dfE ? " / p" : ""}`,
          `${t.fmt(e.effect)} / ${t.fmt(e.coef)}${e.p === undefined ? "" : " / " + pText(e.p)}`,
        ),
      );
      if (d.center) {
        t.stat(
          "Constant (corner mean): coef / SE",
          "Hằng số (trung bình điểm góc): hệ số / SE",
          `${t.fmt(d.mean)}${d.se === null ? "" : " / " + t.fmt(d.se)}`,
        );
        t.stat(
          `Center points (${d.center.n}), curvature: coef / SE / p`,
          `Điểm tâm (${d.center.n}), độ cong: hệ số / SE / p`,
          `${t.fmt(d.center.coef)}${d.center.se === null ? "" : ` / ${t.fmt(d.center.se)} / ${pText(d.center.p)}`}`,
        );
        if (d.center.p < 0.05) {
          t.note(
            "Significant curvature: a straight-line model is not enough, consider a response surface design (CCD).",
            "Độ cong có ý nghĩa: mô hình bậc nhất không đủ, nên dùng thiết kế bề mặt đáp ứng (CCD).",
          );
        }
      }
      if (d.r2 !== null) {
        t.stat("R-sq", "R²", `${(d.r2 * 100).toFixed(2)}%`);
      }
      if (!d.dfE) {
        t.note(
          "No replicates: significance uses Lenth's pseudo standard error. Replicate runs for real p-values.",
          "Không lặp: mức ý nghĩa dùng sai số giả của Lenth. Muốn có p thật phải chạy lặp.",
        );
      }
      const y = d.terms.slice().sort((t, e) => Math.abs(t.effect) - Math.abs(e.effect));
      const x = y.map((t) => $(t.mask));
      const b = y.map((t) => Math.abs(t.effect));
      const title = `Pareto of effects: ${t.head[t.v.y]}`;
      const shapes =
        d.limit === null
          ? []
          : [
              {
                type: "line",
                x0: d.limit,
                x1: d.limit,
                yref: "paper",
                y0: 0,
                y1: 1,
                line: {
                  color: "#CF272D",
                  dash: "dash",
                },
              },
            ];
      return {
        traces: [
          {
            type: "bar",
            orientation: "h",
            x: b,
            y: x,
            marker: {
              color: b.map((t) => (d.limit !== null && t > d.limit ? "#2F6CB6" : "#CFCFCF")),
            },
          },
        ],
        layout: {
          yaxis: {
            type: "category",
          },
          shapes,
          annotations:
            d.limit === null
              ? []
              : [
                  {
                    x: d.limit,
                    yref: "paper",
                    y: 1.03,
                    text: `α = 0.05: ${t.fmt(d.limit)}`,
                    showarrow: false,
                  },
                ],
        },
        legend: false,
        title,
        xTitle: t.tr("Absolute effect", "Độ lớn hiệu ứng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 6))",
          `ax.barh(${i(x)}, ${i(b)})`,
          ...(d.limit === null ? [] : [`ax.axvline(${d.limit}, color="red", ls="--")`]),
          `ax.set_title(${i(title)})`,
        ],
      };
    },
  );
  add(
    "doeplan",
    "DOE: create 2-level design",
    "DOE: tạo bảng thí nghiệm 2 mức",
    "factorial",
    [
      text(
        "f",
        "Factors: name:low:high ; …",
        "Yếu tố: tên:thấp:cao ; …",
        "Temp:820:850 ; Time:30:60 ; Speed:1:2",
      ),
      num("r", "Replicates", "Số lần lặp", 2),
      sel("frac", "Design", "Thiết kế", [
        ["full", "full factorial", "đầy đủ"],
        ["half", "half fraction 2^(k−1)", "nửa phân đoạn 2^(k−1)"],
        ["quarter", "quarter 2^(k−2), 5–7 factors", "một phần tư 2^(k−2), 5–7 yếu tố"],
        ["eight", "8 runs for 5–7 factors (res III)", "8 lần chạy cho 5–7 yếu tố (độ phân giải III)"],
      ]),
      num("seed", "Random order seed (0 = standard order)", "Hạt giống xáo thứ tự (0 = thứ tự chuẩn)", 1),
    ],
    (t) => {
      const e = String(t.v.f)
        .split(";")
        .map((t) => t.split(":").map((t) => t.trim()))
        .filter((t) => t[0]);
      const n = Number(String(t.v.r).trim() || 1);
      if (!Number.isInteger(n) || n < 1) {
        t.fail(
          "Replicates must be a whole number of 1 or more.",
          "Số lần lặp phải là số nguyên từ 1 trở lên.",
        );
      }
      if (e.length < 2 || e.length > 7 || e.some((t) => t.length !== 3 || !t[1] || !t[2] || t[1] === t[2])) {
        t.fail(
          "Write 2 to 7 factors as name:low:high, separated by ;",
          "Viết 2 đến 7 yếu tố dạng tên:thấp:cao, cách nhau bằng ;",
        );
      }
      if (n < 1 || n > 10) {
        t.fail("Replicates must be 1 to 10.", "Số lần lặp từ 1 đến 10.");
      }
      const a = e.length;
      const o = t.v.frac === "half";
      if (o && a < 3) {
        t.fail("A half fraction needs at least 3 factors.", "Nửa phân đoạn cần ít nhất 3 yếu tố.");
      }
      const s = o
        ? ["ABCDEFG".slice(0, a - 1)]
        : t.v.frac === "full"
          ? []
          : {
              quarter: {
                5: ["AB", "AC"],
                6: ["ABC", "BCD"],
                7: ["ABCD", "ABDE"],
              },
              eight: {
                5: ["AB", "AC"],
                6: ["AB", "AC", "BC"],
                7: ["AB", "AC", "BC", "ABC"],
              },
            }[t.v.frac][a];
      if (!s) {
        t.fail("This fraction is available for 5 to 7 factors.", "Phân đoạn này dùng cho 5 đến 7 yếu tố.");
      }
      const l = a - s.length;
      const r = Array.from(
        {
          length: 1 << l,
        },
        (t, e) =>
          s.reduce(
            (t, n, a) =>
              [...n].reduce((t, n) => t * (e & (1 << "ABCDEFG".indexOf(n)) ? 1 : -1), 1) > 0
                ? t | (1 << (l + a))
                : t,
            e,
          ),
      );
      const i = [];
      for (let t = 0; t < n; t++) {
        for (const t of r) {
          i.push([i.length + 1, ...e.map((e, n) => (t & (1 << n) ? e[2] : e[1]))]);
        }
      }
      if (s.length) {
        t.stat("Generators", "Bộ sinh", s.map((t, e) => `${"ABCDEFG"[l + e]} = ${t}`).join(", "));
      }
      let h = Math.floor(Number(t.v.seed)) || 0;
      if (h) {
        h = (Math.abs(h) % 2147483646) + 1;
        for (let t = i.length - 1; t > 0; t--) {
          h = (h * 48271) % 2147483647;
          const e = h % (t + 1);
          [i[t], i[e]] = [i[e], i[t]];
        }
      }
      const c = [
        t.tr("Run order", "Thứ tự chạy"),
        t.tr("Std order", "Thứ tự chuẩn"),
        ...e.map((t) => t[0]),
        t.tr("Response", "Kết quả đo"),
      ].map((t) => window.VeNhanh.flat(t));
      const m = i.map((t, e) => [e + 1, ...t, ""]);
      t.stat("Runs", "Số lần chạy", String(m.length));
      t.note(
        '"Export Python" or copy the table into Excel, run in this order, fill the response, then use "DOE: analyse".',
        'Chép bảng vào Excel, chạy đúng thứ tự, điền kết quả đo, rồi dùng "DOE: phân tích".',
      );
      const p = [c, ...m].map((t) => t.join("\t")).join("\n");
      return {
        traces: [
          {
            type: "table",
            header: {
              values: c.map(t.safe),
              fill: {
                color: "#E6E6E6",
              },
              line: {
                color: "#303030",
              },
            },
            cells: {
              values: c.map((e, n) => m.map((e) => t.safe(String(e[n])))),
              line: {
                color: "#8F8F8F",
              },
            },
          },
        ],
        layout: {
          height: Math.min(900, 140 + m.length * 26),
        },
        title: `2^${s.length ? `(${a}−${s.length})` : a} × ${n}`,
        py: tablePy(p, c, m),
      };
    },
  );
  Extra.types.doeplan.noData = true;
  const ot = (t, e, pick, optional) =>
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
    "regress",
    "Multiple regression",
    "Hồi quy nhiều biến",
    "regression",
    [
      col("y", "Response Y", "Đáp ứng Y", {
        pick: 3,
      }),
      ot("a", 1, 0),
      ot("b", 2, 1, true),
      ot("c", 3, 2, true),
      ot("d", 4, 0, true),
      ot("e", 5, 0, true),
      ot("f", 6, 0, true),
    ],
    (t) => {
      const e = ["a", "b", "c", "d", "e", "f"].filter((e) => t.v[e] >= 0).map((e) => t.v[e]);
      if (new Set(e).size !== e.length || e.includes(t.v.y)) {
        t.fail("Choose a different column for Y and for each X.", "Y và mỗi X phải là một cột khác nhau.");
      }
      const a = [t.v.y, ...e].map((e) => t.num(e));
      const o = a[0].map((t, e) => a.every((t) => t[e] !== null));
      const [s, ...l] = a.map((t) => t.filter((t, e) => o[e]));
      const r = s.length > l.length + 1 ? regress(s, l) : null;
      if (!r) {
        t.fail(
          "Cannot fit: need more rows than predictors, no constant column, and no predictor that is an exact combination of others.",
          "Không khớp được: cần số dòng nhiều hơn số biến, không có cột hằng, và không có biến là tổ hợp đúng của các biến khác.",
        );
      }
      const h = ["Constant", ...e.map((e) => t.head[e])];
      t.stat(
        "Equation",
        "Phương trình",
        `${t.head[t.v.y]} = ${t.fmt(r.terms[0].coef)} ${r.terms
          .slice(1)
          .map((e, n) => `${e.coef < 0 ? "−" : "+"} ${t.fmt(Math.abs(e.coef))}·${h[n + 1]}`)
          .join(" ")}`,
      );
      r.terms.forEach((e, n) =>
        t.stat(
          `${h[n]}: coef / SE / T / p${n ? " / VIF" : ""}`,
          `${h[n]}: hệ số / SE / T / p${n ? " / VIF" : ""}`,
          `${t.fmt(e.coef)} / ${t.fmt(e.se)} / ${t.fmt(e.t)} / ${pText(e.p)}${n ? " / " + r.vif[n - 1].toFixed(2) : ""}`,
        ),
      );
      t.stat(
        "S / R-sq / R-sq(adj)",
        "S / R² / R² hiệu chỉnh",
        `${t.fmt(r.s)} / ${(r.r2 * 100).toFixed(2)}% / ${(r.adj * 100).toFixed(2)}%`,
      );
      t.stat("Model F / p", "F mô hình / p", `${t.fmt(r.f)} / ${pText(r.p)}`);
      if (s.length <= 1000) {
        const e = s.reduce((t, e, n) => {
          const a = (t) => t.filter((t, e) => e !== n);
          const o = t === null ? null : regress(a(s), l.map(a));
          if (o) {
            return t + (e - o.terms.reduce((t, e, a) => t + e.coef * (a ? l[a - 1][n] : 1), 0)) ** 2;
          } else {
            return null;
          }
        }, 0);
        const n = c(s);
        const a = s.reduce((t, e) => t + (e - n) ** 2, 0);
        if (e !== null && a > 0) {
          t.stat("R-sq(pred)", "R² dự báo", `${Math.max(0, (1 - e / a) * 100).toFixed(2)}%`);
        }
      }
      if (r.vif.some((t) => t > 5)) {
        t.note(
          "VIF > 5: predictors are correlated, so single coefficients are unstable.",
          "VIF > 5: các biến giải thích tương quan nhau nên từng hệ số không ổn định.",
        );
      }
      t.note(
        "Check the residual plots before trusting p-values: they should look random and roughly normal.",
        "Xem đồ thị phần dư trước khi tin p: phải trông ngẫu nhiên và gần chuẩn.",
      );
      const m = Spc.qq(r.resid);
      const p = Math.min(...s);
      const u = Math.max(...s);
      const f = Math.max(6, Math.min(30, Math.ceil(Math.sqrt(s.length))));
      const g = Math.min(...r.resid);
      const width = (Math.max(...r.resid) - g) / f || 1;
      const $ = Array(f).fill(0);
      r.resid.forEach((t) => $[Math.min(f - 1, Math.floor((t - g) / width))]++);
      const traces = [];
      const layout = {
        showlegend: false,
        annotations: [],
        height: 640,
        margin: {
          t: 80,
          r: 30,
          b: 50,
          l: 60,
        },
      };
      const b = (e, domain, a, o, s, l, r) => {
        const i = e ? String(e + 1) : "";
        layout["xaxis" + i] = {
          domain,
          anchor: "y" + i,
          title: {
            text: t.safe(s),
          },
        };
        layout["yaxis" + i] = {
          domain: a,
          anchor: "x" + i,
          title: {
            text: t.safe(l),
          },
        };
        layout.annotations.push({
          xref: "paper",
          yref: "paper",
          x: (domain[0] + domain[1]) / 2,
          y: a[1],
          xanchor: "center",
          yanchor: "bottom",
          text: o,
          showarrow: false,
        });
        r.forEach((t) =>
          traces.push(
            Object.assign(t, {
              xaxis: "x" + i,
              yaxis: "y" + i,
            }),
          ),
        );
      };
      const v = (t, e) => ({
        type: "scatter",
        mode: "markers",
        x: t,
        y: e,
        marker: {
          color: "#2F6CB6",
        },
      });
      const k = (t, e) => ({
        type: "scatter",
        mode: "lines",
        x: t,
        y: e,
        line: {
          color: "#CF272D",
          width: 1,
        },
      });
      const M = [0, 0.44];
      const S = [0.58, 1];
      const w = [0.6, 0.95];
      const C = [0.06, 0.4];
      b(0, M, w, "Actual vs fitted", "Fitted", t.head[t.v.y], [v(r.fitted, s), k([p, u], [p, u])]);
      b(1, S, w, "Residuals vs fitted", "Fitted", "Residual", [
        v(r.fitted, r.resid),
        k([Math.min(...r.fitted), Math.max(...r.fitted)], [0, 0]),
      ]);
      b(2, M, C, "Normal probability plot", "Residual", "z", [
        v(m.x, m.z),
        k([m.x[0], m.x[m.x.length - 1]], [(m.x[0] - m.mean) / m.sd, (m.x[m.x.length - 1] - m.mean) / m.sd]),
      ]);
      b(3, S, C, "Residual histogram", "Residual", "Count", [
        {
          type: "bar",
          x: $.map((t, e) => g + width * (e + 0.5)),
          y: $,
          width,
          marker: {
            color: "#9AC8EC",
          },
        },
      ]);
      const title = `Regression: ${t.head[t.v.y]}`;
      return {
        traces,
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(2, 2, figsize=(11, 8))",
          `axes[0, 0].plot(${i(r.fitted)}, ${i(s)}, "o")`,
          `axes[0, 1].plot(${i(r.fitted)}, ${i(r.resid)}, "o")`,
          'axes[0, 1].axhline(0, color="red")',
          `axes[0, 0].plot(${i([p, u])}, ${i([p, u])}, color="red", lw=1)`,
          `axes[1, 0].plot(${i([m.x[0], m.x[m.x.length - 1]])}, ${i([(m.x[0] - m.mean) / m.sd, (m.x[m.x.length - 1] - m.mean) / m.sd])}, color="red", lw=1)`,
          'for ax, t, xl, yl in zip(axes.flat, ["Actual vs fitted", "Residuals vs fitted", "Normal probability plot", "Residual histogram"], ["Fitted", "Fitted", "Residual", "Residual"], ["Actual", "Residual", "z", "Count"]):',
          "    ax.set(title=t, xlabel=xl, ylabel=yl)",
          `axes[1, 0].plot(${i(m.x)}, ${i(m.z)}, "o")`,
          `axes[1, 1].hist(${i(r.resid)}, bins=${f})`,
          `fig.suptitle(${i(title)})`,
        ],
      };
    },
  );
  add(
    "nonpar",
    "Nonparametric group tests (Mann-Whitney / Kruskal-Wallis)",
    "So sánh nhóm phi tham số (Mann-Whitney / Kruskal-Wallis)",
    "nonparametric",
    [nt, et, CONF],
    (t) => {
      const { names, groups } = Y(t);
      const a = conf(t);
      let o;
      t.note(
        "Boxplot quartiles use linear interpolation at position (n + 1)p; whiskers extend to the furthest value within 1.5 × IQR. Other tools may use a different quartile convention.",
        "Tứ phân vị boxplot nội suy tuyến tính tại vị trí (n + 1)p; râu kéo tới giá trị xa nhất trong 1,5 × IQR. Công cụ khác có thể dùng quy ước tứ phân vị khác.",
      );
      if (groups.length === 2) {
        const e = mannWhitney(groups[0], groups[1]);
        o = e.p;
        t.stat(
          "Mann-Whitney: W / p (normal approximation)",
          "Mann-Whitney: W / p (xấp xỉ chuẩn)",
          `${t.fmt(e.w)} / ${pText(e.p)}`,
        );
      } else {
        const e = kruskal(groups);
        o = e.p;
        t.stat(
          "Kruskal-Wallis: H / DF / p",
          "Kruskal-Wallis: H / bậc tự do / p",
          `${t.fmt(e.h)} / ${e.df} / ${pText(e.p)}`,
        );
      }
      groups.forEach((n, a) =>
        t.stat(`${names[a]}: N / median`, `${names[a]}: N / trung vị`, `${n.length} / ${t.fmt(median(n))}`),
      );
      X(t, o, a);
      if (groups.some((t) => t.length < 5)) {
        t.note(
          "Groups with fewer than 5 values: the approximate p-value is rough.",
          "Nhóm dưới 5 giá trị: p xấp xỉ khá thô.",
        );
      }
      const s = names.map(t.safe);
      const title = `${groups.length === 2 ? "Mann-Whitney" : "Kruskal-Wallis"}: ${t.head[t.v.y]}`;
      return {
        traces: groups.map((t, e) =>
          quartileBox({
            type: "box",
            y: t,
            x: t.map(() => s[e]),
            name: s[e],
            boxpoints: "all",
            jitter: 0.4,
            pointpos: -1.7,
            marker: {
              size: 4,
            },
          }),
        ),
        layout: {
          xaxis: {
            type: "category",
          },
        },
        legend: false,
        title,
        yTitle: t.head[t.v.y],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.boxplot(${i(groups)})`,
          `ax.set_xticks(range(1, ${groups.length + 1}), ${i(names.map(String))})`,
          `ax.set_title(${i(title)})`,
        ],
      };
    },
  );
  add(
    "wilcoxon",
    "Wilcoxon signed-rank (1 sample or paired)",
    "Wilcoxon hạng có dấu (một mẫu hoặc ghép cặp)",
    "wilcoxon",
    [
      col("a", "Measurement column", "Cột số đo", {
        pick: 0,
      }),
      col("b", "Paired column (none = one sample)", "Cột ghép cặp (không = một mẫu)", {
        optional: true,
      }),
      text("mu", "Target median for one sample", "Trung vị mục tiêu khi một mẫu", "0"),
      CONF,
    ],
    (t) => {
      const e = t.num(t.v.a);
      const n = t.v.b >= 0 ? t.num(t.v.b) : null;
      const a = conf(t);
      const o = n ? 0 : number(t, "mu", "the target median", "trung vị mục tiêu");
      const s = e
        .map((t, e) => (t === null || (n && n[e] === null) ? null : t - (n ? n[e] : o)))
        .filter((t) => t !== null);
      if (s.filter((t) => t !== 0).length < 5) {
        t.fail("Needs at least 5 differences that are not zero.", "Cần ít nhất 5 chênh lệch khác 0.");
      }
      const l = wilcoxon(s);
      const r = n ? `${t.head[t.v.a]} − ${t.head[t.v.b]}` : `${t.head[t.v.a]} − ${o}`;
      t.stat("N used / median difference", "N dùng / trung vị chênh lệch", `${l.n} / ${t.fmt(median(s))}`);
      t.stat(
        "Sum of positive ranks / p (normal approximation)",
        "Tổng hạng dương / p (xấp xỉ chuẩn)",
        `${t.fmt(l.plus)} / ${pText(l.p)}`,
      );
      X(t, l.p, a);
      const title = `Wilcoxon: ${r}`;
      return {
        traces: [
          {
            type: "histogram",
            x: s,
            name: r,
          },
        ],
        layout: {
          shapes: [
            {
              type: "line",
              x0: 0,
              x1: 0,
              yref: "paper",
              y0: 0,
              y1: 1,
              line: {
                color: "#CF272D",
                dash: "dash",
              },
            },
          ],
        },
        legend: false,
        title,
        xTitle: t.tr("Difference", "Chênh lệch"),
        yTitle: t.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${i(s)})`,
          'ax.axvline(0, color="red", ls="--")',
          `ax.set_title(${i(title)})`,
        ],
      };
    },
  );
  add(
    "power",
    "Power and sample size",
    "Lực kiểm định (power) và cỡ mẫu",
    "power",
    [
      sel("kind", "Test", "Kiểm định", [
        ["t2", "2-sample t", "t hai mẫu"],
        ["t1", "1-sample / paired t", "t một mẫu / ghép cặp"],
        ["p2", "2 proportions", "hai tỉ lệ"],
      ]),
      text("diff", "Difference to detect (proportions: p1)", "Chênh lệch cần phát hiện (tỉ lệ: p1)", "1"),
      text("sd", "Standard deviation (proportions: p2)", "Độ lệch chuẩn (tỉ lệ: p2)", "1"),
      text("power", "Target power", "Công suất mong muốn", "0.9"),
      text("alpha", "α (two-sided)", "α (hai phía)", "0.05"),
    ],
    (t) => {
      const e = t.v.kind;
      const n = number(t, "diff", "the difference", "chênh lệch");
      const a = number(t, "sd", "the standard deviation", "độ lệch chuẩn");
      const o = number(t, "power", "the power", "lực kiểm định");
      const s = number(t, "alpha", "alpha", "alpha");
      if (!(o > 0.05) || !(o < 0.9999) || !(s > 0) || !(s < 0.5)) {
        t.fail("Power must be 0.05–0.9999 and α 0–0.5.", "Lực kiểm định từ 0,05 đến 0,9999, α từ 0 đến 0,5.");
      }
      if (!(e === "p2" ? n > 0 && n < 1 && a > 0 && a < 1 && n !== a : n !== 0 && a > 0)) {
        t.fail(
          e === "p2"
            ? "Enter two different proportions between 0 and 1."
            : "Difference must not be 0 and standard deviation must be positive.",
          e === "p2"
            ? "Nhập hai tỉ lệ khác nhau trong khoảng 0 đến 1."
            : "Chênh lệch khác 0 và độ lệch chuẩn phải dương.",
        );
      }
      const l = (t) => (e === "p2" ? powerP(n, a, t, s) : powerT(n, a, t, e === "t2", s));
      const r = sampleSize(l, o);
      if (r === null || r > 100000) {
        t.fail(
          "The required sample is above 100 000: the difference is too small.",
          "Cỡ mẫu cần thiết trên 100.000: chênh lệch quá nhỏ.",
        );
      }
      t.stat(
        e === "t1" ? "Sample size" : "Sample size per group",
        e === "t1" ? "Cỡ mẫu" : "Cỡ mẫu mỗi nhóm",
        String(r),
      );
      t.stat("Actual power", "Lực kiểm định thực đạt", l(r).toFixed(4));
      const h = Math.max(10, Math.ceil(r * 1.8));
      const c = [
        ...new Set(
          Array.from(
            {
              length: 60,
            },
            (t, e) => Math.round(2 + ((h - 2) * e) / 59),
          ),
        ),
      ];
      const m = c.map(l);
      const title = `Power curve (n = ${r})`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x: c,
            y: m,
            line: {
              color: "#2F6CB6",
            },
          },
          {
            type: "scatter",
            mode: "markers",
            x: [r],
            y: [l(r)],
            marker: {
              color: "#CF272D",
              size: 9,
            },
          },
        ],
        layout: {
          yaxis: {
            range: [0, 1.02],
          },
        },
        legend: false,
        title,
        xTitle: t.tr("Sample size", "Cỡ mẫu"),
        yTitle: t.tr("Power", "Lực kiểm định"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${i(c)}, ${i(m)})`,
          `ax.plot([${r}], [${l(r)}], "ro")`,
          `ax.set_title(${i(title)})`,
        ],
      };
    },
  );
  Extra.types.power.noData = true;
  add(
    "rsm",
    "DOE: response surface (quadratic)",
    "DOE: mặt đáp ứng (bậc hai)",
    "rsm",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      col("a", "Factor X1", "Yếu tố X1", {
        pick: 0,
      }),
      col("b", "Factor X2", "Yếu tố X2", {
        pick: 1,
      }),
      col("c", "Factor X3 (optional)", "Yếu tố X3 (tuỳ chọn)", {
        pick: 2,
        optional: true,
      }),
      col("d", "Factor X4 (optional)", "Yếu tố X4 (tuỳ chọn)", {
        pick: 0,
        optional: true,
      }),
    ],
    (t) => {
      const e = ["a", "b", "c", "d"].map((e) => t.v[e]).filter((t) => t >= 0);
      if (new Set(e).size !== e.length || e.includes(t.v.y)) {
        t.fail(
          "Choose a different column for the response and for each factor.",
          "Đáp ứng và mỗi yếu tố phải là một cột khác nhau.",
        );
      }
      const n = [t.v.y, ...e].map((e) => t.num(e));
      const a = n[0].map((t, e) => n.every((t) => t[e] !== null));
      const [o, ...s] = n.map((t) => t.filter((t, e) => a[e]));
      const l = o.length ? rsm(o, s) : null;
      if (!l) {
        t.fail(
          "Cannot fit a quadratic surface: each factor needs at least 3 levels and there must be more runs than terms (for example a central composite design).",
          "Không khớp được mặt bậc hai: mỗi yếu tố cần ít nhất 3 mức và số lần chạy phải nhiều hơn số số hạng (ví dụ thiết kế tổ hợp trung tâm, CCD).",
        );
      }
      const r = e.map((e) => t.head[e]);
      const h = (t) => (t.length === 1 ? r[t[0]] : t[0] === t[1] ? `${r[t[0]]}²` : `${r[t[0]]} × ${r[t[1]]}`);
      t.stat(
        "Coding",
        "Mã hoá",
        r
          .map((e, n) => `${e}: −1 = ${t.fmt(l.mid[n] - l.half[n])}, +1 = ${t.fmt(l.mid[n] + l.half[n])}`)
          .join(" ; "),
      );
      l.fit.terms.forEach((e, n) =>
        t.stat(
          `${n ? h(l.names[n - 1]) : "Constant"}: coded coef / p`,
          `${n ? h(l.names[n - 1]) : "Hằng số"}: hệ số mã hoá / p`,
          `${t.fmt(e.coef)} / ${pText(e.p)}`,
        ),
      );
      t.stat(
        "S / R-sq / R-sq(adj)",
        "S / R² / R² hiệu chỉnh",
        `${t.fmt(l.fit.s)} / ${(l.fit.r2 * 100).toFixed(2)}% / ${(l.fit.adj * 100).toFixed(2)}%`,
      );
      const c = l.table;
      const m = (e) => `${e.df} / ${t.fmt(e.ss)} / ${t.fmt(e.ms)} / ${t.fmt(e.f)} / ${pText(e.p)}`;
      const p = (e) => `${e.df} / ${t.fmt(e.ss)}${e.ms === undefined ? "" : ` / ${t.fmt(e.ms)}`}`;
      t.stat(
        "Model: DF / Adj SS / MS / F / p",
        "Mô hình: bậc tự do / SS hiệu chỉnh / MS / F / p",
        m(c.model),
      );
      [
        ["Linear terms", "Các số hạng bậc một"],
        ["Square terms", "Các số hạng bình phương"],
        ["Interactions", "Các tương tác"],
      ].forEach(
        ([e, n], a) =>
          c.blocks[a] &&
          t.stat(
            `${e}: DF / Adj SS / MS / F / p`,
            `${n}: bậc tự do / SS hiệu chỉnh / MS / F / p`,
            m(c.blocks[a]),
          ),
      );
      t.stat("Residual: DF / SS / MS", "Sai số: bậc tự do / SS / MS", p(c.error));
      if (c.lack) {
        t.stat("Lack of fit: DF / SS", "Thiếu khớp: bậc tự do / SS", p(c.lack));
      }
      if (c.pure) {
        t.stat("Pure error: DF / SS / MS", "Sai số thuần: bậc tự do / SS / MS", p(c.pure));
      }
      t.stat("Total: DF / SS", "Tổng: bậc tự do / SS", p(c.total));
      t.stat(
        "Equation in real units",
        "Phương trình theo đơn vị thật",
        `${t.fmt(l.real.c)}${l.names.map((e, n) => ` ${l.real.t[n] < 0 ? "−" : "+"} ${t.fmt(Math.abs(l.real.t[n]))}·${h(e)}`).join("")}`,
      );
      if (l.lack) {
        t.stat("Lack of fit: F / p", "Thiếu khớp: F / p", `${t.fmt(l.lack.f)} / ${pText(l.lack.p)}`);
      } else {
        t.note(
          "No replicated points: lack of fit cannot be tested.",
          "Không có điểm lặp: không kiểm được thiếu khớp.",
        );
      }
      if (l.point) {
        const e = l.eig.every((t) => t < 0)
          ? ["maximum", "cực đại"]
          : l.eig.every((t) => t > 0)
            ? ["minimum", "cực tiểu"]
            : ["saddle point", "điểm yên ngựa"];
        const n = l.point.every((t) => Math.abs(t) <= 1);
        t.stat(
          "Stationary point",
          "Điểm dừng",
          `${r.map((e, n) => `${e} = ${t.fmt(l.mid[n] + l.half[n] * l.point[n])}`).join(", ")} → ${t.fmt(l.at(l.point))} (${t.tr(e[0], e[1])})`,
        );
        if (!n) {
          t.note(
            "The stationary point is outside the tested range: do not trust it, move the experiment in that direction instead.",
            "Điểm dừng nằm ngoài vùng đã thử: đừng tin, hãy dời thí nghiệm về hướng đó.",
          );
        }
      }
      const u = Array.from(
        {
          length: 41,
        },
        (t, e) => e / 20 - 1,
      );
      const f = u.map((t) => l.mid[0] + l.half[0] * t);
      const g = u.map((t) => l.mid[1] + l.half[1] * t);
      const d = u.map((t) => u.map((e) => l.at([e, t, 0, 0].slice(0, s.length))));
      const title = `Response surface: ${t.head[t.v.y]}${r.length > 2 ? ` (${r.slice(2).join(", ")} = ${t.tr("centre", "giữa")})` : ""}`;
      return {
        traces: [
          {
            type: "contour",
            x: f,
            y: g,
            z: d,
            colorscale: window.HEATSCALE || "Viridis",
            ncontours: 16,
            contours: {
              showlabels: true,
            },
          },
          {
            type: "scatter",
            mode: "markers",
            x: s[0],
            y: s[1],
            marker: {
              color: "#000",
              size: 6,
              symbol: "circle-open",
            },
            name: "runs",
          },
        ],
        layout: {},
        legend: false,
        title,
        xTitle: r[0],
        yTitle: r[1],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 6))",
          `cs = ax.contourf(${i(f)}, ${i(g)}, ${i(d)}, 16)`,
          "fig.colorbar(cs)",
          `ax.plot(${i(s[0])}, ${i(s[1])}, "ko", mfc="none")`,
          `ax.set_title(${i(title)})`,
        ],
      };
    },
  );
  add(
    "rsmplan",
    "DOE: create response surface design (CCD / Box-Behnken)",
    "DOE: tạo bảng mặt đáp ứng (CCD / Box-Behnken)",
    "ccd",
    [
      text("f", "Factors: name:low:high ; …", "Yếu tố: tên:thấp:cao ; …", "Temp:820:850 ; Time:30:60"),
      sel("alpha", "Axial points", "Điểm trục", [
        ["face", "face-centred (stay inside low–high)", "trên mặt (không vượt thấp–cao)"],
        ["rot", "rotatable (go beyond low–high)", "có tính xoay, rotatable (vượt ra ngoài thấp–cao)"],
        ["bbd", "Box-Behnken (3–5 factors, no corners)", "Box-Behnken (3–5 yếu tố, không có đỉnh)"],
      ]),
      num("c", "Centre points", "Số điểm tâm", 5),
      num("seed", "Random order seed (0 = standard order)", "Hạt giống xáo thứ tự (0 = thứ tự chuẩn)", 1),
    ],
    (t) => {
      const e = String(t.v.f)
        .split(";")
        .map((t) => t.split(":").map((t) => t.trim()))
        .filter((t) => t[0])
        .map((t) => [
          t[0],
          Number((t[1] || "").replace(",", ".")),
          Number((t[2] || "").replace(",", ".")),
          t.length,
        ]);
      const n = e.length;
      const a = Math.floor(Number(t.v.c));
      if (
        n < 2 ||
        n > (t.v.alpha === "bbd" ? 5 : 4) ||
        (t.v.alpha === "bbd" && n < 3) ||
        e.some((t) => t[3] !== 3 || !(t[2] > t[1]))
      ) {
        t.fail(
          "Write 2 to 4 numeric factors as name:low:high with low < high, separated by ;",
          "Viết 2 đến 4 yếu tố số dạng tên:thấp:cao (thấp < cao), cách nhau bằng ;",
        );
      }
      if (!(a >= 0) || !(a <= 20)) {
        t.fail("Centre points must be 0 to 20.", "Số điểm tâm từ 0 đến 20.");
      }
      const o = t.v.alpha === "rot" ? Math.pow(1 << n, 0.25) : 1;
      const s = [];
      if (t.v.alpha === "bbd") {
        for (let t = 0; t < n; t++) {
          for (let a = t + 1; a < n; a++) {
            for (const [n, o] of [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ]) {
              s.push(e.map((e, s) => (s === t ? n : s === a ? o : 0)));
            }
          }
        }
      } else {
        for (let t = 0; t < 1 << n; t++) {
          s.push(e.map((e, n) => (t & (1 << n) ? 1 : -1)));
        }
        for (let t = 0; t < n; t++) {
          for (const n of [-o, o]) {
            s.push(e.map((e, a) => (a === t ? n : 0)));
          }
        }
      }
      for (let t = 0; t < a; t++) {
        s.push(e.map(() => 0));
      }
      const l = s.map((t, n) => [
        n + 1,
        ...t.map((t, n) => +((e[n][1] + e[n][2]) / 2 + (t * (e[n][2] - e[n][1])) / 2).toFixed(4)),
      ]);
      let r = Math.floor(Number(t.v.seed)) || 0;
      if (r) {
        r = (Math.abs(r) % 2147483646) + 1;
        for (let t = l.length - 1; t > 0; t--) {
          r = (r * 48271) % 2147483647;
          const e = r % (t + 1);
          [l[t], l[e]] = [l[e], l[t]];
        }
      }
      const i = [
        t.tr("Run order", "Thứ tự chạy"),
        t.tr("Std order", "Thứ tự chuẩn"),
        ...e.map((t) => t[0]),
        t.tr("Response", "Kết quả đo"),
      ].map((t) => window.VeNhanh.flat(t));
      const h = l.map((t, e) => [e + 1, ...t, ""]);
      t.stat("Runs / alpha", "Số lần chạy / alpha", `${h.length} / ${t.fmt(o)}`);
      t.note(
        'Run in this order, fill the response, then use "DOE: response surface".',
        'Chạy đúng thứ tự, điền kết quả đo, rồi dùng "DOE: mặt đáp ứng".',
      );
      const c = [i, ...h].map((t) => t.join("\t")).join("\n");
      return {
        traces: [
          {
            type: "table",
            header: {
              values: i.map(t.safe),
              fill: {
                color: "#E6E6E6",
              },
              line: {
                color: "#303030",
              },
            },
            cells: {
              values: i.map((e, n) => h.map((e) => t.safe(String(e[n])))),
              line: {
                color: "#8F8F8F",
              },
            },
          },
        ],
        layout: {
          height: Math.min(900, 140 + h.length * 26),
        },
        title: `CCD ${n} × ${h.length}`,
        py: tablePy(c, i, h),
      };
    },
  );
  Extra.types.rsmplan.noData = true;
  add(
    "johnson",
    "Johnson transformation capability",
    "Năng lực quá trình với biến đổi Johnson",
    "johnson",
    [
      col("c", "Measurement column", "Cột số đo", {
        pick: 0,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
    ],
    (t) => {
      const e = t.num(t.v.c).filter((t) => t !== null);
      if (e.length < 25) {
        t.fail("Needs at least 25 values.", "Cần ít nhất 25 giá trị.");
      }
      const a = (e, n, a) => (String(t.v[e]).trim() === "" ? null : number(t, e, n, a));
      const o = a("lsl", "LSL", "LSL");
      const s = a("usl", "USL", "USL");
      if (o !== null && s !== null && !(s > o)) {
        t.fail("USL must be larger than LSL.", "USL phải lớn hơn LSL.");
      }
      const l = johnson(e);
      if (!l) {
        t.fail(
          "No Johnson transformation fits these data (too few distinct values, or too discrete).",
          "Không tìm được biến đổi Johnson cho dữ liệu này (quá ít giá trị khác nhau, hoặc quá rời rạc).",
        );
      }
      const r = Spc.andersonDarling(e);
      const h = c(l.y);
      const m = Math.sqrt(variance(l.y));
      t.stat(
        "Family / γ, η, ε, λ",
        "Họ / γ, η, ε, λ",
        `${l.type} / ${t.fmt(l.gamma)}, ${t.fmt(l.eta)}, ${t.fmt(l.eps)}, ${t.fmt(l.lambda)}`,
      );
      t.stat(
        "Anderson-Darling p: before → after",
        "p Anderson-Darling: trước → sau",
        `${pText(r.p)} → ${pText(l.p)}`,
      );
      const u = o === null ? null : l.at(o);
      const f = s === null ? null : l.at(s);
      const g = [];
      if (u !== null) {
        g.push((h - u) / (m * 3));
      }
      if (f !== null) {
        g.push((f - h) / (m * 3));
      }
      if (g.length) {
        const e = Math.min(...g);
        const a = (e) =>
          Number.isFinite(e)
            ? t.fmt(e)
            : t.tr(
                "not defined (limit beyond the fitted bound)",
                "không xác định (giới hạn ngoài biên đã khớp)",
              );
        if (u !== null && f !== null) {
          t.stat("Pp (overall)", "Pp (toàn bộ)", a((f - u) / (m * 6)));
        }
        t.stat("Ppk (overall)", "Ppk (toàn bộ)", a(e));
        const o =
          ((u === null ? 0 : Spc.normCdf((u - h) / m)) + (f === null ? 0 : 1 - Spc.normCdf((f - h) / m))) *
          1000000;
        t.stat("Expected PPM out of spec", "PPM ngoài giới hạn dự kiến", t.fmt(o));
        if ([u, f].some((t) => t !== null && !Number.isFinite(t))) {
          t.note(
            "A spec limit lies beyond the bounds of the fitted SB curve: that side is predicted to have no defects. Treat with caution.",
            "Một giới hạn nằm ngoài biên của đường SB đã khớp: phía đó được dự đoán không có lỗi. Nên thận trọng.",
          );
        }
      }
      if (l.p < 0.05) {
        t.note(
          "Even after transforming, the data do not look normal: do not use these indices.",
          "Biến đổi xong vẫn không chuẩn: đừng dùng các chỉ số này.",
        );
      }
      t.note(
        "Check the control chart first: capability only means something for a stable process.",
        "Kiểm biểu đồ kiểm soát trước: năng lực chỉ có nghĩa khi quá trình ổn định.",
      );
      Spc.qq(e);
      Spc.qq(l.y);
      const traces = [];
      const layout = {
        showlegend: false,
        annotations: [],
        shapes: [],
      };
      [
        [e, "Original", [0, 0.46], ""],
        [l.y, `Johnson ${l.type}`, [0.54, 1], "2"],
      ].forEach(([t, e, domain, a]) => {
        traces.push({
          type: "histogram",
          x: t,
          xaxis: "x" + a,
          yaxis: "y" + a,
          marker: {
            color: "#9AC8EC",
          },
        });
        layout["xaxis" + a] = {
          domain,
          anchor: "y" + a,
        };
        layout["yaxis" + a] = {
          anchor: "x" + a,
        };
        layout.annotations.push({
          xref: "paper",
          yref: "paper",
          x: (domain[0] + domain[1]) / 2,
          y: 1,
          xanchor: "center",
          yanchor: "bottom",
          text: e,
          showarrow: false,
        });
      });
      [
        [o, "x"],
        [s, "x"],
        [u, "x2"],
        [f, "x2"],
      ].forEach(([t, xref]) => {
        if (t !== null && Number.isFinite(t)) {
          layout.shapes.push({
            type: "line",
            xref,
            yref: "paper",
            x0: t,
            x1: t,
            y0: 0,
            y1: 1,
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          });
        }
      });
      const title = `Johnson: ${t.head[t.v.c]}`;
      return {
        traces,
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(1, 2, figsize=(11, 4.5))",
          `axes[0].hist(${i(e)})`,
          `axes[1].hist(${i(l.y)})`,
          ...[
            [0, o],
            [0, s],
            [1, u],
            [1, f],
          ]
            .filter(([, t]) => t !== null && Number.isFinite(t))
            .map(([t, e]) => `axes[${t}].axvline(${e}, color="red", ls="--")`),
          'axes[0].set_title("Original")',
          `axes[1].set_title("Johnson ${l.type}")`,
          `fig.suptitle(${i(title)})`,
        ],
      };
    },
  );
  add(
    "capsummary",
    "Process capability summary report",
    "Báo cáo tổng hợp năng lực quá trình",
    "capability summary",
    [
      col("c", "Measurement column (in time order)", "Cột đo (theo thứ tự thời gian)"),
      num("n", "Subgroup size (1 = individuals)", "Cỡ nhóm con (1 = đo đơn)", 1),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      text("target", "Target (optional, for Cpm)", "Mục tiêu (tuỳ chọn, cho Cpm)", ""),
    ],
    (t) => {
      const e = Number(String(t.v.n).trim() || 1);
      if (!Number.isInteger(e) || e < 1) {
        t.fail(
          "Subgroup size must be a whole number of 1 or more.",
          "Cỡ nhóm con phải là số nguyên từ 1 trở lên.",
        );
      }
      if (!(e >= 1) || !(e <= 25)) {
        t.fail("Subgroup size must be 1 to 25.", "Cỡ nhóm con từ 1 đến 25.");
      }
      const o = t.num(t.v.c);
      while (o.length && o[o.length - 1] === null) {
        o.pop();
      }
      const s = o.indexOf(null);
      if (e > 1 && s >= 0) {
        t.fail(
          `Data row ${s + 1} is empty or not a number; subgroups follow row order.`,
          `Dòng dữ liệu ${s + 1} trống hoặc không phải số; nhóm con chia theo thứ tự dòng.`,
        );
      }
      const l = o.filter((t) => t !== null);
      if (l.length < 8 || ssq(l) === 0) {
        t.fail(
          "Needs at least 8 values that are not all equal.",
          "Cần ít nhất 8 giá trị, không bằng nhau hết.",
        );
      }
      const r = t.skipped(t.v.c);
      if (r) {
        t.note(`${r} empty cells skipped.`, `Bỏ qua ${r} ô trống.`);
      }
      const h = (e) => {
        const n = String(t.v[e]).trim().replace(",", ".");
        if (!n) {
          return null;
        }
        const a = Number(n);
        if (!Number.isFinite(a)) {
          t.fail(`${e.toUpperCase()} is not a number.`, `${e.toUpperCase()} không phải là số.`);
        }
        return a;
      };
      const u = h("lsl");
      const f = h("usl");
      const g = h("target");
      if (u === null && f === null) {
        t.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (u !== null && f !== null && u >= f) {
        t.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      const d = c(l);
      const $ = Math.sqrt(variance(l));
      let y;
      let x;
      let b;
      if (e === 1) {
        const t = Core.imr(l);
        const e = l.slice(1).map((t, e) => Math.abs(t - l[e]));
        b = t.sigma;
        y = {
          label: "I",
          y: l,
          cl: t.center,
          ucl: t.center + t.sigma * 3,
          lcl: t.center - t.sigma * 3,
        };
        x = {
          label: "MR",
          y: e,
          cl: c(e),
          ucl: c(e) * 3.267,
          lcl: 0,
          from: 2,
        };
      } else {
        const label = e <= 8 ? "R" : "S";
        const o = Spc.xbar(l, e, label, 0);
        if (!o) {
          t.fail("Needs at least 2 full subgroups.", "Cần ít nhất 2 nhóm đủ.");
        }
        b = Spc.pooledSigma(l, e);
        y = {
          label: "Xbar",
          y: o.means,
          cl: o.center,
          ucl: o.ucl,
          lcl: o.lcl,
        };
        x = {
          label,
          y: o.spreads,
          cl: o.sBar,
          ucl: o.sUcl,
          lcl: o.sLcl,
        };
      }
      if (!(b > 0)) {
        t.fail("No variation within subgroups.", "Trong nhóm con không có biến động.");
      }
      const v = (t) => t.y.map((e, n) => (e > t.ucl || e < t.lcl ? n : -1)).filter((t) => t >= 0);
      const k = (t) => (u !== null && f !== null ? (f - u) / (t * 6) : null);
      const M = (t) =>
        Math.min(f === null ? Infinity : (f - d) / (t * 3), u === null ? Infinity : (d - u) / (t * 3));
      const S = (t) => (t === null ? "—" : t.toFixed(2));
      const w = M(b);
      const C = Spc.cpkInterval(w, l.length);
      const q = (l.filter((t) => (u !== null && t < u) || (f !== null && t > f)).length * 1000000) / l.length;
      const F = Spc.andersonDarling(l);
      t.stat("N / mean", "N / trung bình", `${l.length} / ${t.fmt(d)}`);
      t.stat("StDev within / overall", "Độ lệch chuẩn trong nhóm / toàn bộ", `${t.fmt(b)} / ${t.fmt($)}`);
      t.stat("Potential (within): Cp / Cpk", "Tiềm năng (trong nhóm): Cp / Cpk", `${S(k(b))} / ${S(w)}`);
      t.stat("Overall: Pp / Ppk", "Toàn bộ: Pp / Ppk", `${S(k($))} / ${S(M($))}`);
      if (u !== null && f !== null) {
        t.stat(
          "Ca, centring (0% = centred, 100% = on the limit)",
          "Ca, độ lệch tâm (0% = đúng tâm, 100% = chạm giới hạn)",
          `${(((d - (u + f) / 2) * 100) / ((f - u) / 2)).toFixed(1)}%`,
        );
      }
      if (g !== null && u !== null && f !== null) {
        t.stat(
          "Cpm",
          "Cpm",
          S((f - u) / (Math.sqrt((variance(l) * (l.length - 1)) / l.length + (d - g) ** 2) * 6)),
        );
      }
      t.stat("Cpk 95% interval", "Khoảng tin cậy 95% của Cpk", `${S(C[0])} … ${S(C[1])}`);
      t.stat(
        "Sigma level Z = 3 × Cpk (within, short term)",
        "Mức sigma Z = 3 × Cpk (trong nhóm, ngắn hạn)",
        S(w * 3),
      );
      t.stat(
        "PPM observed / within / overall",
        "PPM quan sát / trong nhóm / toàn bộ",
        `${q.toFixed(0)} / ${Spc.ppm(d, b, u, f).toFixed(0)} / ${Spc.ppm(d, $, u, f).toFixed(0)}`,
      );
      t.stat(
        "Anderson-Darling p",
        "Giá trị p Anderson-Darling",
        F ? (F.p < 0.005 ? "< 0.005" : F.p.toFixed(3)) : "—",
      );
      const E = [y, x].map(
        (t) =>
          `${t.label}: ${
            v(t)
              .map((e) => e + (t.from || 1))
              .slice(0, 20)
              .join(", ") || "—"
          }`,
      );
      t.stat("Points outside limits", "Điểm ngoài giới hạn", E.join(" · "));
      if (v(y).length || v(x).length) {
        t.note(
          "The process is not in control: capability indices are not trustworthy until the causes are removed.",
          "Quá trình chưa ổn định: chỉ số năng lực chưa đáng tin cho đến khi loại được nguyên nhân.",
        );
      }
      const A = Spc.coarse(l, u, f);
      if (A) {
        t.note(...A);
      }
      if (F && F.p < 0.05) {
        t.note(
          "Data do not look normal: consider the Box-Cox capability type.",
          "Dữ liệu không chuẩn: cân nhắc loại năng lực Box-Cox.",
        );
      }
      const traces = [];
      const layout = {
        showlegend: false,
        annotations: [],
        shapes: [],
        margin: {
          t: 90,
          r: 30,
          b: 50,
          l: 60,
        },
        height: 820,
      };
      const N = (t, domain, n, a) => {
        const o = t ? String(t + 1) : "";
        layout["xaxis" + o] = {
          domain,
          anchor: "y" + o,
        };
        layout["yaxis" + o] = {
          domain: n,
          anchor: "x" + o,
        };
        layout.annotations.push({
          xref: "paper",
          yref: "paper",
          x: (domain[0] + domain[1]) / 2,
          y: n[1],
          xanchor: "center",
          yanchor: "bottom",
          text: a,
          showarrow: false,
          font: {
            size: 13,
          },
        });
        return {
          xaxis: "x" + o,
          yaxis: "y" + o,
        };
      };
      const B = [0, 0.56];
      const R = [0.72, 1];
      const L = [
        [0.73, 0.96],
        [0.38, 0.62],
        [0.02, 0.27],
      ];
      const z = (t, e, n, a, o) => {
        const s = N(t, B, n, a);
        const l = o || e.from || 1;
        const r = e.y.map((t, e) => l + e);
        const i = v(e);
        traces.push(
          Object.assign(
            {
              type: "scatter",
              mode: "lines+markers",
              x: r,
              y: e.y,
              line: {
                color: "#2F6CB6",
              },
              marker: {
                size: 5,
                color: e.y.map((t, e) => (i.includes(e) ? "#CF272D" : "#2F6CB6")),
              },
            },
            s,
          ),
        );
        for (const [t, dash] of [
          [e.cl, "solid"],
          [e.ucl, "dash"],
          [e.lcl, "dash"],
        ]) {
          traces.push(
            Object.assign(
              {
                type: "scatter",
                mode: "lines",
                x: [r[0], r[r.length - 1]],
                y: [t, t],
                line: {
                  color: "#404040",
                  dash,
                  width: 1,
                },
                hoverinfo: "y",
              },
              s,
            ),
          );
        }
      };
      z(0, y, L[1], t.tr(`${y.label} chart`, `Biểu đồ ${y.label}`));
      z(1, x, L[2], t.tr(`${x.label} chart`, `Biểu đồ ${x.label}`));
      const O = Math.max(0, l.length - e * 25);
      const j = N(2, R, L[2], t.tr("Values in each subgroup", "Số đo từng nhóm"));
      traces.push(
        Object.assign(
          {
            type: "scatter",
            mode: "markers",
            x: l.slice(O).map((t, n) => Math.floor((O + n) / e) + 1),
            y: l.slice(O),
            marker: {
              size: 5,
              color: "#2F6CB6",
            },
          },
          j,
        ),
      );
      const P = N(3, B, L[0], t.tr("Capability histogram", "Phân bố và giới hạn"));
      const I = Math.min(...l, u ?? Infinity);
      const K = Math.max(...l, f ?? -Infinity);
      const V = Math.max(8, Math.min(30, Math.ceil(Math.sqrt(l.length))));
      const width = (Math.max(...l) - Math.min(...l)) / V;
      const H = Math.min(...l);
      const G = Array(V).fill(0);
      l.forEach((t) => G[Math.min(V - 1, Math.floor((t - H) / width))]++);
      traces.push(
        Object.assign(
          {
            type: "bar",
            x: G.map((t, e) => H + width * (e + 0.5)),
            y: G,
            width,
            marker: {
              color: "#9AC8EC",
            },
          },
          P,
        ),
      );
      const _ = Array.from(
        {
          length: 121,
        },
        (t, e) => I - (K - I) * 0.08 + ((K - I) * 1.16 * e) / 120,
      );
      const U = (t) =>
        _.map(
          (e) => (l.length * width * Math.exp(-((e - d) ** 2) / (t * 2 * t))) / (t * Math.sqrt(Math.PI * 2)),
        );
      traces.push(
        Object.assign(
          {
            type: "scatter",
            mode: "lines",
            x: _,
            y: U(b),
            line: {
              color: "#CF272D",
            },
          },
          P,
        ),
        Object.assign(
          {
            type: "scatter",
            mode: "lines",
            x: _,
            y: U($),
            line: {
              color: "#1C1C1C",
              dash: "dash",
            },
          },
          P,
        ),
      );
      const Y = Math.max(...G, ...U(Math.min(b, $)));
      for (const [t, e] of [
        ["LSL", u],
        ["USL", f],
        ["Target", g],
      ]) {
        if (e !== null) {
          traces.push(
            Object.assign(
              {
                type: "scatter",
                mode: "lines+text",
                x: [e, e],
                y: [0, Y * 1.05],
                text: ["", t],
                textposition: "top center",
                line: {
                  color: t === "Target" ? "#15803D" : "#CF272D",
                  dash: "dash",
                  width: 1.5,
                },
              },
              P,
            ),
          );
        }
      }
      layout.yaxis4.range = [0, Y * 1.3];
      const X = Spc.qq(l);
      const J = N(4, R, L[1], t.tr("Normal probability plot", "Đồ thị xác suất chuẩn"));
      traces.push(
        Object.assign(
          {
            type: "scatter",
            mode: "markers",
            x: X.x,
            y: X.z,
            marker: {
              size: 5,
              color: "#2F6CB6",
            },
          },
          J,
        ),
        Object.assign(
          {
            type: "scatter",
            mode: "lines",
            x: [X.x[0], X.x[X.x.length - 1]],
            y: [(X.x[0] - X.mean) / X.sd, (X.x[X.x.length - 1] - X.mean) / X.sd],
            line: {
              color: "#CF272D",
            },
          },
          J,
        ),
      );
      const Q = N(5, R, L[0], t.tr("Spread against limits", "Độ rộng so với dung sai"));
      const Z = [
        [t.tr("Specs", "Dung sai"), u ?? I, f ?? K, "#CF272D"],
        [t.tr("Overall", "Toàn bộ"), d - $ * 3, d + $ * 3, "#1C1C1C"],
        [t.tr("Within", "Trong nhóm"), d - b * 3, d + b * 3, "#2F6CB6"],
      ];
      Z.forEach(([t, e, n, color]) =>
        traces.push(
          Object.assign(
            {
              type: "scatter",
              mode: "lines+markers",
              x: [e, n],
              y: [t, t],
              line: {
                color,
                width: 2,
              },
              marker: {
                symbol: "line-ns-open",
                size: 12,
                color,
              },
            },
            Q,
          ),
        ),
      );
      layout.yaxis6.type = "category";
      const title = `${t.tr("Process capability summary", "Báo cáo tổng hợp năng lực quá trình")}: ${t.head[t.v.c]}`;
      const et = (t, e) => [
        `${t}.plot(range(${e.from || 1}, ${(e.from || 1) + e.y.length}), ${i(e.y)}, "o-", ms=3)`,
        ...[
          [e.cl, "#404040"],
          [e.ucl, "#404040"],
          [e.lcl, "#404040"],
        ].map(([e, n]) => `${t}.axhline(${e}, color="${n}", lw=1)`),
        `${t}.set_title(${i(e.label + " chart")})`,
      ];
      return {
        traces,
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(3, 2, figsize=(12, 11))",
          ...et("axes[0, 0]", y),
          ...et("axes[1, 0]", x),
          `axes[2, 0].plot(range(${O + 1}, ${l.length + 1}), ${i(l.slice(O))}, "o")`,
          'axes[2, 1].set_title("Capability plot")',
          ...Z.map(
            ([t, e, n, a]) => `axes[2, 1].plot(${i([e, n])}, ${i([t, t])}, "|-", color="${a}", ms=12)`,
          ),
          `axes[0, 1].plot(${i(_)}, ${i(U($))}, color="black", ls="--")`,
          `axes[0, 1].bar(${i(traces.find((t) => t.type === "bar").x)}, ${i(G)}, width=${width}, color="#9AC8EC")`,
          `axes[0, 1].plot(${i(_)}, ${i(U(b))}, color="red")`,
          ...[
            ["LSL", u, "red"],
            ["USL", f, "red"],
            ["Target", g, "green"],
          ]
            .filter((t) => t[1] !== null)
            .flatMap(([t, e, n]) => [
              `axes[0, 1].axvline(${e}, color="${n}", ls="--")`,
              `axes[0, 1].text(${e}, axes[0, 1].get_ylim()[1], "${t}", ha="center", va="bottom", color="${n}")`,
            ]),
          `axes[1, 1].plot(${i(X.x)}, ${i(X.z)}, "o", ms=3)`,
          `axes[1, 1].plot(${i([X.x[0], X.x[X.x.length - 1]])}, ${i([(X.x[0] - X.mean) / X.sd, (X.x[X.x.length - 1] - X.mean) / X.sd])}, color="red", lw=1)`,
          'for ax, t in zip([axes[2, 0], axes[0, 1], axes[1, 1], axes[2, 1]], ["Last observations", "Capability histogram", "Normal probability plot", "Capability plot"]):',
          "    ax.set_title(t)",
          ...Z.map(
            ([t, e, n, a]) =>
              `axes[2, 1].plot([${e}, ${n}], [${i(t)}, ${i(t)}], color="${a}", marker="|", ms=12)`,
          ),
          `fig.suptitle(${i(title)})`,
        ],
      };
    },
  );
  Extra.stats.util = {
    sum,
    mean: c,
    ssq,
    variance,
    median,
    invert,
    fTail,
    tail,
    tCdf,
    pText,
    number,
    conf,
    CONF,
    tablePy,
    add,
  };
})();
