/* SPC formulas: control limits, run rules, capability, reliability, sampling plans. Exposes Spc. No DOM access. */
(function (t) {
  "use strict";

  const e = (t) => t.reduce((t, e) => t + e, 0);
  const n = (t) => e(t) / t.length;
  const a = (t) => {
    const a = n(t);
    return Math.sqrt(e(t.map((t) => (t - a) ** 2)) / (t.length - 1));
  };
  const r = [0, 0, 1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078];
  const o = [0, 0, 0.853, 0.888, 0.88, 0.864, 0.848, 0.833, 0.82, 0.808, 0.797];
  function l(t) {
    t -= 1;
    let e = 0.9999999999998099;
    [
      676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905,
      -0.13857109526572012, 0.000009984369578019572, 1.5056327351493116e-7,
    ].forEach((n, a) => (e += n / (t + a + 1)));
    const n = t + 7.5;
    return Math.log(Math.PI * 2) * 0.5 + (t + 0.5) * Math.log(n) - n + Math.log(e);
  }
  const s = (t) => Math.sqrt(2 / (t - 1)) * Math.exp(l(t / 2) - l((t - 1) / 2));
  const h = (t, e, n, a) => (r) =>
    [1, -1].some(
      (o) => o * t[r] > e && t.slice(Math.max(0, r + 1 - a), r + 1).filter((t) => o * t > e).length >= n,
    );
  const c = {
    beyond: (t) => (e) => Math.abs(t[e]) > 3,
    nine: (t) => h(t, 0, 9, 9),
    eight: (t) => h(t, 0, 8, 8),
    trend: (t, e) => (t) =>
      t >= 5 && [1, -1].some((n) => [0, 1, 2, 3, 4].every((a) => n * (e[t - a] - e[t - a - 1]) > 0)),
    seven: (t) => h(t, 0, 7, 7),
    trend7: (t, e) => (t) =>
      t >= 6 && [1, -1].some((n) => [0, 1, 2, 3, 4, 5].every((a) => n * (e[t - a] - e[t - a - 1]) > 0)),
    alternate: (t, e) => (t) =>
      t >= 13 &&
      Array.from(
        {
          length: 12,
        },
        (n, a) => (e[t - a] - e[t - a - 1]) * (e[t - a - 1] - e[t - a - 2]),
      ).every((t) => t < 0),
    twoOfThree: (t) => h(t, 2, 2, 3),
    fourOfFive: (t) => h(t, 1, 4, 5),
    within: (t) => (e) => e >= 14 && t.slice(e - 14, e + 1).every((t) => Math.abs(t) < 1),
    outside: (t) => (e) => e >= 7 && t.slice(e - 7, e + 1).every((t) => Math.abs(t) > 1),
  };
  const SETS = {
    basic: ["beyond", "eight"],
    seven: ["beyond", "seven", "trend7"],
    we: ["beyond", "twoOfThree", "fourOfFive", "eight"],
    nelson: ["beyond", "nine", "trend", "alternate", "twoOfThree", "fourOfFive", "within", "outside"],
  };
  function normCdf(t) {
    const e = Math.abs(t) / Math.SQRT2;
    const n = 1 / (1 + e * 0.5);
    const a =
      n *
      Math.exp(
        -e * e -
          1.26551223 +
          n *
            (1.00002368 +
              n *
                (0.37409196 +
                  n *
                    (0.09678418 +
                      n *
                        (n *
                          (0.27886807 +
                            n * (n * (1.48851587 + n * (n * 0.17087277 - 0.82215223)) - 1.13520398)) -
                          0.18628806)))),
      );
    if (t >= 0) {
      return 1 - a / 2;
    } else {
      return a / 2;
    }
  }
  function normInv(t) {
    const e = [
      -39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716,
      2.506628277459239,
    ];
    const n = [
      -54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572,
    ];
    const a = [
      -0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968,
      2.938163982698783,
    ];
    const r = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const o = (t) =>
      (((((a[0] * t + a[1]) * t + a[2]) * t + a[3]) * t + a[4]) * t + a[5]) /
      ((((r[0] * t + r[1]) * t + r[2]) * t + r[3]) * t + 1);
    if (t < 0.02425) {
      return o(Math.sqrt(Math.log(t) * -2));
    }
    if (t > 0.97575) {
      return -o(Math.sqrt(Math.log(1 - t) * -2));
    }
    const l = t - 0.5;
    const s = l * l;
    return (
      ((((((e[0] * s + e[1]) * s + e[2]) * s + e[3]) * s + e[4]) * s + e[5]) * l) /
      (((((n[0] * s + n[1]) * s + n[2]) * s + n[3]) * s + n[4]) * s + 1)
    );
  }
  const M = (t, e) => (Math.abs(e) < 1e-9 ? Math.log(t) : (Math.pow(t, e) - 1) / e);
  const f = {
    boxcox: function (t) {
      const r = t.length;
      if (r < 8 || t.some((t) => !(t > 0)) || !(a(t) > 0)) {
        return null;
      }
      const o = e(t.map(Math.log));
      const l = (a) => {
        const l = t.map((t) => M(t, a));
        const s = n(l);
        return (-r / 2) * Math.log(e(l.map((t) => (t - s) ** 2)) / r) + (a - 1) * o;
      };
      let s = -5;
      let h = 5;
      for (let t = 0; t < 100; t++) {
        const t = s + (h - s) / 3;
        const e = h - (h - s) / 3;
        if (l(t) < l(e)) {
          s = t;
        } else {
          h = e;
        }
      }
      const lambda = (s + h) / 2;
      return {
        lambda,
        y: t.map((t) => M(t, lambda)),
        at: (t) => M(t, lambda),
        atLimit: Math.abs(lambda) > 4.99,
      };
    },
    c4: s,
    SETS,
    checkRules: function (t, e, n, a) {
      if (!(n > 0)) {
        return [];
      }
      const r = t.map((t) => (t - e) / n);
      const o = SETS[a].map((e) => c[e](r, t));
      return t
        .map((t, e) => ({
          i: e,
          rules: o.map((t, n) => (t(e) ? n + 1 : 0)).filter(Boolean),
        }))
        .filter((t) => t.rules.length);
    },
    xbar: function (t, e, l, h) {
      if (!Number.isInteger(e) || e < 2 || (l === "R" && e > 10) || e > 100) {
        return null;
      }
      const count = Math.floor(t.length / e);
      if (count < 2) {
        return null;
      }
      const u = Array.from(
        {
          length: count,
        },
        (n, a) => t.slice(a * e, (a + 1) * e),
      );
      const means = u.map(n);
      const spreads = u.map((t) => (l === "R" ? Math.max(...t) - Math.min(...t) : a(t)));
      const base = h >= 2 && h < count ? h : count;
      const center = n(means.slice(0, base));
      const sBar = n(spreads.slice(0, base));
      const g = l === "R" ? r[e] : s(e);
      const sigma = sBar / g;
      const b = l === "R" ? (o[e] * 3) / r[e] : (Math.sqrt(1 - g * g) * 3) / g;
      return {
        n: e,
        count,
        used: count * e,
        means,
        spreads,
        center,
        sigma,
        se: sigma / Math.sqrt(e),
        ucl: center + (sigma * 3) / Math.sqrt(e),
        lcl: center - (sigma * 3) / Math.sqrt(e),
        sBar,
        sUcl: (1 + b) * sBar,
        sLcl: Math.max(0, 1 - b) * sBar,
        base,
      };
    },
    attribute: function (t, n, a, r) {
      const o = t !== "c";
      if (n.length < 2 || n.some((t) => !(t >= 0))) {
        return null;
      }
      if (o && (!a || a.some((t) => !(t > 0)))) {
        return null;
      }
      if ((t === "p" || t === "np") && n.some((t, e) => t > a[e])) {
        return null;
      }
      if (t === "np" && a.some((t) => t !== a[0])) {
        return null;
      }
      const l = e(n);
      const s = t === "c" ? l / n.length : l / e(a);
      let h = null;
      if ((t === "p" || t === "u") && s > 0 && (t !== "p" || !(s >= 1))) {
        const r = n.map((e, n) => (e / a[n] - s) / Math.sqrt((t === "p" ? s * (1 - s) : s) / a[n]));
        h = e(r.slice(1).map((t, e) => Math.abs(t - r[e]))) / (r.length - 1) / 1.128;
      }
      const c = r && h > 0 ? h : 1;
      const points = n.map((e, n) => {
        const r = o ? a[n] : 1;
        const value = t === "p" || t === "u" ? e / r : e;
        const h = t === "np" ? r * s : s;
        const u =
          t === "p"
            ? c * Math.sqrt((s * (1 - s)) / r)
            : t === "u"
              ? c * Math.sqrt(s / r)
              : t === "np"
                ? Math.sqrt(r * s * (1 - s))
                : Math.sqrt(s);
        return {
          value,
          cl: h,
          ucl: t === "p" ? Math.min(1, h + u * 3) : t === "np" ? Math.min(r, h + u * 3) : h + u * 3,
          lcl: Math.max(0, h - u * 3),
        };
      });
      return {
        points,
        sigmaZ: h,
        center: points[0].cl,
        out: points.map((t, e) => (t.value > t.ucl || t.value < t.lcl ? e : -1)).filter((t) => t >= 0),
      };
    },
    accel: function (t, e, n, a) {
      const r = (t, e) => Math.exp(a.ea * 11604.518 * (1 / (t + 273.15) - 1 / (e + 273.15)));
      if (t === "arr") {
        return r(e, n);
      } else if (t === "peck") {
        return r(e, n) * (a.rhTest / a.rhUse) ** a.n;
      } else {
        return (n / e) ** a.n;
      }
    },
    ewma: function (t, e, n, a, r) {
      let o = e;
      return t.map((t, l) => {
        o = a * t + (1 - a) * o;
        const s = r * n * Math.sqrt((a / (2 - a)) * (1 - (1 - a) ** ((l + 1) * 2)));
        return {
          value: o,
          cl: e,
          ucl: e + s,
          lcl: e - s,
        };
      });
    },
    movingAverage: function (t, e, a, r) {
      return t.map((o, l) => {
        const s = t.slice(Math.max(0, l - r + 1), l + 1);
        const h = (a * 3) / Math.sqrt(s.length);
        return {
          value: n(s),
          cl: e,
          ucl: e + h,
          lcl: e - h,
        };
      });
    },
    cusum: function (t, e, n, a, r) {
      let o = 0;
      let l = 0;
      const s = r * n;
      const h = a * n;
      return t.map((t) => {
        o = Math.max(0, o + t - e - h);
        l = Math.max(0, l + e - h - t);
        return {
          hi: o,
          lo: l,
          H: s,
        };
      });
    },
    normCdf,
    normInv,
    andersonDarling: function (t) {
      const r = t.length;
      const o = r > 1 ? a(t) : 0;
      if (r < 8 || !(o > 0)) {
        return null;
      }
      const l = n(t);
      const s = t
        .slice()
        .sort((t, e) => t - e)
        .map((t) => Math.min(0.999999999999999, Math.max(1e-15, normCdf((t - l) / o))));
      const h = -r - e(s.map((t, e) => (e * 2 + 1) * (Math.log(t) + Math.log(1 - s[r - 1 - e])))) / r;
      const c = h * (1 + 0.75 / r + 2.25 / (r * r));
      const u =
        c >= 13
          ? 0
          : c >= 0.6
            ? Math.exp(1.2937 - c * 5.709 + c * 0.0186 * c)
            : c > 0.34
              ? Math.exp(0.9177 - c * 4.279 - c * 1.38 * c)
              : c > 0.2
                ? 1 - Math.exp(c * 42.796 - 8.318 - c * 59.938 * c)
                : 1 - Math.exp(c * 101.14 - 13.436 - c * 223.73 * c);
      return {
        a2: h,
        p: Math.min(1, Math.max(0, u)),
      };
    },
    qq: function (t) {
      const e = t.slice().sort((t, e) => t - e);
      const r = e.length;
      return {
        x: e,
        z: e.map((t, e) => normInv((e + 0.625) / (r + 0.25))),
        mean: n(e),
        sd: a(e),
      };
    },
    ppm: (t, e, n, a) =>
      e > 0
        ? ((n === null ? 0 : normCdf((n - t) / e)) + (a === null ? 0 : normCdf((t - a) / e))) * 1000000
        : null,
    cpkInterval: (t, e) => {
      const n = Math.sqrt(1 / (e * 9) + (t * t) / ((e - 1) * 2)) * 1.96;
      return [t - n, t + n];
    },
    coarse: (t, e, n) => {
      if (t.length < 20 || e === null || n === null) {
        return null;
      }
      const a = [...new Set(t)].sort((t, e) => t - e);
      const r = Math.min(...a.slice(1).map((t, e) => t - a[e]));
      const o = r / (n - e);
      if (!(o > 0.1001) || !Number.isFinite(o)) {
        return null;
      }
      const l = String(Number(r.toPrecision(3)));
      return [
        `Readings move in steps of ${l}, coarser than 1/10 of the tolerance: spread is hidden and Cp/Cpk can look better or worse than reality. Use a finer gage and check Gage R&R first.`,
        `Số đo nhảy theo bước ${l}, thô hơn 1/10 dung sai: độ phân tán bị che nên Cp/Cpk có thể đẹp hoặc xấu hơn thực tế. Nên dùng thiết bị đo mịn hơn và kiểm Gage R&R trước.`,
      ];
    },
    pooledSigma: function (t, a) {
      const r = Math.floor(t.length / a);
      if (a < 2 || r < 2) {
        return null;
      }
      let o = 0;
      for (let l = 0; l < r; l++) {
        const r = t.slice(l * a, (l + 1) * a);
        const s = n(r);
        o += e(r.map((t) => (t - s) ** 2));
      }
      const l = r * (a - 1);
      return Math.sqrt(o / l) / s(l + 1);
    },
    shortrun: function (t, e, a) {
      const r = new Map();
      const run = [];
      t.forEach((e, n) => {
        run.push(n && t[n - 1].part === e.part ? run[n - 1] : n);
        if (!r.has(e.part)) {
          r.set(e.part, {
            part: e.part,
            x: [],
            mr: [],
            target: e.target ?? null,
          });
        }
        const a = r.get(e.part);
        a.x.push(e.x);
        if (run[n] !== n) {
          a.mr.push(Math.abs(e.x - t[n - 1].x));
        }
      });
      const parts = [...r.values()];
      const s = parts.flatMap((t) => t.mr);
      parts.forEach((t) => {
        t.n = t.x.length;
        t.center = t.target ?? n(t.x);
        t.own = t.mr.length ? n(t.mr) / 1.128 : null;
      });
      const h = e === "dnom" ? "pooled" : a;
      const c = s.length ? n(s) / 1.128 : null;
      const u = parts.filter((t) => t.center !== 0).flatMap((t) => t.mr.map((e) => e / Math.abs(t.center)));
      parts.forEach((t) => {
        t.sigma =
          h === "part"
            ? t.own
            : h === "relative"
              ? u.length
                ? (n(u) / 1.128) * Math.abs(t.center)
                : null
              : c;
      });
      const bad = parts.filter((t) => !(t.sigma > 0) || !Number.isFinite(t.sigma)).map((t) => t.part);
      if (bad.length) {
        return {
          bad,
        };
      }
      const p = t.map((t) => t.x - r.get(t.part).center);
      const M = e === "zmr";
      const value = M ? t.map((t, e) => p[e] / r.get(t.part).sigma) : p;
      const m = value.map((t, e) => (run[e] === e ? null : Math.abs(t - value[e - 1])));
      const sigma = M ? 1 : c;
      const x = M ? 0 : n(p);
      const center = Math.abs(x) < sigma * 1e-9 ? 0 : x;
      return {
        value,
        mr: m,
        run,
        parts,
        center,
        ucl: center + sigma * 3,
        lcl: center - sigma * 3,
        mrCenter: sigma * 1.128,
        mrUcl: sigma * 3.686,
        sigma,
      };
    },
    weibull: function (t, e) {
      const n = t.length;
      const a = e.filter(Boolean).length;
      if (a < 2 || t.some((t) => !(t > 0)) || new Set(t.filter((t, n) => e[n])).size < 2) {
        return null;
      }
      const r = Math.max(...t);
      const o = t.map((t) => Math.log(t / r));
      const s = o.reduce((t, n, a) => t + (e[a] ? n : 0), 0) / a;
      const h = (t) => {
        let e = 0;
        let n = 0;
        for (const a of o) {
          const r = Math.exp(t * a);
          e += r;
          n += r * a;
        }
        return n / e - 1 / t - s;
      };
      let c = 0.001;
      let u = 1;
      while (h(u) < 0 && u < 1000000) {
        u *= 2;
      }
      for (let t = 0; t < 200; t++) {
        const t = (c + u) / 2;
        if (h(t) < 0) {
          c = t;
        } else {
          u = t;
        }
      }
      const beta = (c + u) / 2;
      const eta = r * Math.pow(o.reduce((t, e) => t + Math.exp(beta * e), 0) / a, 1 / beta);
      let M = 0;
      let f = 0;
      let m = 0;
      for (const e of t) {
        const t = beta * Math.log(e / eta);
        const n = Math.exp(t);
        M += n;
        f += n * t;
        m += n * t * t;
      }
      let g = 0;
      t.forEach((t, n) => {
        if (e[n]) {
          g += beta * Math.log(t / eta);
        }
      });
      const x = beta * beta * M;
      const b = beta * (a - M - f);
      const d = f - g + m;
      const q = x * d - b * b;
      const v = d / q;
      const w = x / q;
      const R = -b / q;
      const y = 1.959963984540054;
      const S = (t, e) => [t * Math.exp(-y * Math.sqrt(e)), t * Math.exp(y * Math.sqrt(e))];
      const life = (t) => eta * Math.pow(-Math.log(1 - t), 1 / beta);
      const N = t.map((t, n) => [t, e[n]]).sort((t, e) => t[0] - e[0] || e[1] - t[1]);
      const points = [];
      let z = 0;
      N.forEach(([t, e], a) => {
        if (e) {
          z += (n + 1 - z) / (1 + n - a);
          points.push({
            t,
            F: (z - 0.3) / (n + 0.4),
          });
        }
      });
      return {
        n,
        r: a,
        beta,
        eta,
        betaRange: S(beta, w),
        etaRange: S(eta, v),
        life,
        lifeRange: (t) => {
          const e = -Math.log(-Math.log(1 - t)) / beta;
          return S(life(t), v + e * e * w + e * 2 * R);
        },
        mttf: eta * Math.exp(l(1 + 1 / beta)),
        points,
      };
    },
    weibullExtra: function (t, n, a) {
      const r = a.points.map((t) => [Math.log(-Math.log(1 - t.F)), Math.log(t.t)]);
      const o = e(r.map((t) => t[0])) / r.length;
      const l = e(r.map((t) => t[1])) / r.length;
      const s = e(r.map((t) => (t[0] - o) ** 2));
      const h = e(r.map((t) => (t[0] - o) * (t[1] - l))) / s;
      const logLik = e(
        t.map((t, e) => {
          const r = a.beta * Math.log(t / a.eta);
          return (n[e] ? Math.log(a.beta / t) + r : 0) - Math.exp(r);
        }),
      );
      return {
        rr: {
          beta: 1 / h,
          eta: Math.exp(l - h * o),
        },
        logLik,
        aic: 4 - logLik * 2,
      };
    },
    lognormal: function (t, n, a) {
      const r = t.length;
      const o = n.filter(Boolean).length;
      const l = t.map(Math.log);
      const s = l.filter((t, e) => n[e]);
      if (
        o < 2 ||
        t.some((t) => !(t > 0)) ||
        new Set(s).size < 2 ||
        (a && (o < 3 || new Set(a.filter((t, e) => n[e])).size < 2))
      ) {
        return null;
      }
      const h = a ? e(a) / r : 0;
      const c = a ? Math.sqrt(e(a.map((t) => (t - h) ** 2)) / r) : 1;
      const u = a ? a.map((t) => (t - h) / c) : l.map(() => 0);
      const M = (t) => normCdf(-t);
      const f = (t) =>
        t > 25 ? t + 1 / t : ((t) => Math.exp((-t * t) / 2) / Math.sqrt(Math.PI * 2))(t) / M(t);
      const m = ([t, a, r]) => {
        const o = Math.exp(r);
        return e(
          l.map((e, l) => {
            const s = (e - t - a * u[l]) / o;
            if (n[l]) {
              return (-s * s) / 2 - r - 0.9189385332046727 - e;
            } else {
              return ((t) => (t > 25 ? (-t * t) / 2 - Math.log(t * Math.sqrt(Math.PI * 2)) : Math.log(M(t))))(
                s,
              );
            }
          }),
        );
      };
      let g = e(l) / r;
      let x = a ? e(l.map((t, e) => t * u[e])) / r : 0;
      let b = Math.max(0.000001, Math.sqrt(e(l.map((t, e) => (t - g - x * u[e]) ** 2)) / r));
      for (let t = 0; t < 50000; t++) {
        const t = [];
        const o = [];
        l.forEach((e, a) => {
          if (n[a]) {
            t.push(e);
            o.push(0);
            return;
          }
          const r = g + x * u[a];
          const l = (e - r) / b;
          const s = f(l);
          t.push(r + b * s);
          o.push(Math.max(0, b * b * (1 + l * s - s * s)));
        });
        const s = e(t) / r;
        const h = a ? e(t.map((t, e) => t * u[e])) / r : 0;
        const c = Math.sqrt(e(t.map((t, e) => (t - s - h * u[e]) ** 2 + o[e])) / r);
        if (!(c > 1e-9)) {
          return null;
        }
        const i = Math.abs(s - g) + Math.abs(h - x) + Math.abs(c - b);
        g = s;
        x = h;
        b = c;
        if (i < (1 + Math.abs(g)) * 1e-13) {
          break;
        }
      }
      const d = [g, x, Math.log(b)];
      const q = a ? [0, 1, 2] : [0, 2];
      const v = Math.max(0.001, Math.min(1, b)) * 0.001;
      const w = [v, v, 0.001];
      const R = (t, e, n, a) => {
        const r = d.slice();
        r[t] += e;
        r[n] += a;
        return m(r);
      };
      const y = (function (t) {
        const e = t.length;
        const n = t.map((t, e) => [...t, ...t.map((t, n) => (e === n ? 1 : 0))]);
        for (let t = 0; t < e; t++) {
          let a = t;
          for (let r = t + 1; r < e; r++) {
            if (Math.abs(n[r][t]) > Math.abs(n[a][t])) {
              a = r;
            }
          }
          if (!(Math.abs(n[a][t]) > 1e-12)) {
            return null;
          }
          [n[t], n[a]] = [n[a], n[t]];
          const r = n[t][t];
          n[t] = n[t].map((t) => t / r);
          for (let a = 0; a < e; a++) {
            if (a !== t) {
              const e = n[a][t];
              n[a] = n[a].map((a, r) => a - e * n[t][r]);
            }
          }
        }
        return n.map((t) => t.slice(e));
      })(
        q.map((t) =>
          q.map(
            (e) =>
              -(R(t, w[t], e, w[e]) - R(t, w[t], e, -w[e]) - R(t, -w[t], e, w[e]) + R(t, -w[t], e, -w[e])) /
              (w[t] * 4 * w[e]),
          ),
        ),
      );
      const logLik = m(d);
      const k = 1.959963984540054;
      const N = y ? Math.sqrt(y[q.length - 1][q.length - 1]) : NaN;
      const E = a && y ? Math.sqrt(y[1][1]) : NaN;
      return {
        n: r,
        r: o,
        mu: g,
        sigma: b,
        sigmaRange: [b * Math.exp(-k * N), b * Math.exp(k * N)],
        slope: x / c,
        slopeRange: [(x - k * E) / c, (x + k * E) / c],
        logLik,
        aic: q.length * 2 - logLik * 2,
        lifeAt: (t, n) => {
          const r = normInv(n);
          const o = a ? [1, (t - h) / c, r * b] : [1, r * b];
          const l = y ? Math.sqrt(Math.max(0, e(o.map((t, n) => t * e(o.map((t, e) => t * y[n][e])))))) : NaN;
          const s = g + x * (a ? (t - h) / c : 0) + r * b;
          return {
            life: Math.exp(s),
            range: [Math.exp(s - k * l), Math.exp(s + k * l)],
          };
        },
      };
    },
  };
  const m = (t, e, n) => {
    if (n >= 1) {
      return 1;
    }
    if (n <= 0) {
      if (e >= t) {
        return 1;
      } else {
        return 0;
      }
    }
    let a = t * Math.log(n);
    let r = 0;
    for (let o = 0; o <= e && o <= t; o++) {
      r += Math.exp(a);
      a += Math.log((t - o) / (o + 1)) + Math.log((1 - n) / n);
    }
    return Math.min(1, r);
  };
  f.demoSize = function (t, e, n, a, r) {
    const o = Math.pow(t, Math.pow(a, r));
    const l = (t) => m(t, n, o) <= 1 - e + 1e-12;
    let s = n + 1;
    while (!l(s)) {
      s *= 2;
      if (s > 10000000) {
        return null;
      }
    }
    let h = n;
    while (s - h > 1) {
      const t = (h + s) >> 1;
      if (l(t)) {
        s = t;
      } else {
        h = t;
      }
    }
    return s;
  };
  f.demoBound = function (t, e, n, a, r) {
    if (e >= t) {
      return 0;
    }
    let o = 0;
    let l = 1;
    for (let a = 0; a < 100; a++) {
      const a = (o + l) / 2;
      if (m(t, e, a) > 1 - n) {
        l = a;
      } else {
        o = a;
      }
    }
    return Math.pow(o, 1 / Math.pow(a, r));
  };
  f.chiSqTail = function (t, e) {
    if (!(t > 0)) {
      return 1;
    }
    const n = e / 2;
    const a = t / 2;
    const r = Math.exp(
      -a +
        n * Math.log(a) -
        ((t) => {
          const e = [
            76.18009172947146, -86.50532032941678, 24.01409824083091, -1.231739572450155,
            0.001208650973866179, -0.000005395239384953,
          ];
          let n = t + 5.5;
          n -= (t + 0.5) * Math.log(n);
          let a = 1.000000000190015;
          let r = t;
          for (const t of e) {
            a += t / ++r;
          }
          return -n + Math.log((a * 2.5066282746310007) / t);
        })(n),
    );
    if (a < n + 1) {
      let t = 1 / n;
      let e = t;
      for (let r = 1; r < 500; r++) {
        t *= a / (n + r);
        e += t;
      }
      return 1 - r * e;
    }
    let o = a + 1 - n;
    let l = 1e300;
    let s = 1 / o;
    let h = s;
    for (let t = 1; t < 500; t++) {
      const e = -t * (t - n);
      o += 2;
      s = 1 / (e * s + o || 1e-300);
      l = o + e / l || 1e-300;
      h *= s * l;
    }
    return r * h;
  };
  f.alt = function (t, n, a) {
    const r = t.length;
    const o = a.filter(Boolean).length;
    if (o < 3 || t.some((t) => !(t > 0)) || n.some((t) => !Number.isFinite(t))) {
      return null;
    }
    if (new Set(n.filter((t, e) => a[e])).size < 2 || new Set(t.filter((t, e) => a[e])).size < 2) {
      return null;
    }
    const l = t.map(Math.log);
    const s = e(l) / r;
    const h = e(n) / r;
    const c = Math.sqrt(e(n.map((t) => (t - h) ** 2)) / r);
    const u = n.map((t) => (t - h) / c);
    const i = l.map((t) => t - s);
    const p = ([t, e, n]) => {
      if (!(t > 0)) {
        return -Infinity;
      }
      let s = o * Math.log(t);
      for (let o = 0; o < r; o++) {
        const r = t * i[o] - e - n * u[o];
        if (a[o]) {
          s += r - l[o];
        }
        s -= Math.exp(r);
      }
      return s;
    };
    const M = (t) => {
      const e = t.map((t, e) => [...t, ...[0, 1, 2].map((t) => +(e === t))]);
      for (let t = 0; t < 3; t++) {
        let n = t;
        for (let a = t + 1; a < 3; a++) {
          if (Math.abs(e[a][t]) > Math.abs(e[n][t])) {
            n = a;
          }
        }
        [e[t], e[n]] = [e[n], e[t]];
        if (!(Math.abs(e[t][t]) > 1e-12)) {
          return null;
        }
        const a = e[t][t];
        e[t] = e[t].map((t) => t / a);
        for (let n = 0; n < 3; n++) {
          if (n !== t) {
            const a = e[n][t];
            e[n] = e[n].map((n, r) => n - a * e[t][r]);
          }
        }
      }
      return e.map((t) => t.slice(3));
    };
    const f = (t) => {
      const grad = [o / t[0], 0, 0];
      const info = [
        [o / (t[0] * t[0]), 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (let o = 0; o < r; o++) {
        const r = Math.exp(t[0] * i[o] - t[1] - t[2] * u[o]);
        const l = [i[o], -1, -u[o]];
        for (let t = 0; t < 3; t++) {
          grad[t] += (a[o] ? l[t] : 0) - r * l[t];
          for (let e = 0; e < 3; e++) {
            info[t][e] += r * l[t] * l[e];
          }
        }
      }
      return {
        grad,
        info,
      };
    };
    let m = [1, Math.log(r / o), 0];
    let g = p(m);
    let x = false;
    for (let t = 0; t < 300 && !x; t++) {
      const { grad, info } = f(m);
      const n = M(info);
      if (!n) {
        return null;
      }
      const a = n.map((e) => e.reduce((e, n, a) => e + n * grad[a], 0));
      let r = 1;
      let o = false;
      for (; r > 1e-12; r /= 2) {
        const t = m.map((t, e) => t + r * a[e]);
        const e = p(t);
        if (e >= g - 1e-12) {
          m = t;
          g = e;
          o = true;
          break;
        }
      }
      x = !o || Math.max(...a.map(Math.abs)) * r < 1e-10;
    }
    const b = f(m);
    const d = M(b.info);
    if (!d || Math.max(...b.grad.map(Math.abs)) > 0.0001 || m[0] > 1000) {
      return null;
    }
    const [beta, v, w] = m;
    const R = 1.959963984540054;
    const y = (t) => t.reduce((e, n, a) => e + n * t.reduce((t, e, n) => t + e * d[a][n], 0), 0);
    const slope = w / beta / c;
    const k = Math.sqrt(y([-w / (beta * beta), 0, 1 / beta])) / c;
    const N = Math.sqrt(d[0][0]) / beta;
    return {
      n: r,
      r: o,
      beta,
      betaRange: [beta * Math.exp(-R * N), beta * Math.exp(R * N)],
      slope,
      slopeRange: [slope - R * k, slope + R * k],
      intercept: s + v / beta - slope * h,
      logLik: g,
      lifeAt: (t, e) => {
        const n = (t - h) / c;
        const a = Math.log(-Math.log(1 - e));
        const r = s + (v + w * n + a) / beta;
        const o = Math.sqrt(y([-(v + w * n + a) / (beta * beta), 1 / beta, n / beta]));
        return {
          life: Math.exp(r),
          range: [Math.exp(r - R * o), Math.exp(r + R * o)],
        };
      },
    };
  };
  f.sprt = function (t, e, n, a) {
    if (!(t > 0) || !(e > t) || !(e < 1) || !(n > 0) || !(n < 0.5) || !(a > 0) || !(a < 0.5)) {
      return null;
    }
    const r = Math.log(e / t);
    const o = Math.log((1 - t) / (1 - e));
    const l = Math.log((1 - a) / n);
    const s = Math.log(a / (1 - n));
    const hRej = l / (r + o);
    const hAcc = s / (r + o);
    const u = o / (r + o);
    return {
      exact: (t) => {
        let e = new Map([[0, 1]]);
        let n = 1;
        let a = 0;
        let r = 0;
        for (let o = 1; n > 1e-9 && o <= 300000; o++) {
          const l = new Map();
          const s = hRej + u * o - 1e-9;
          const i = hAcc + u * o + 1e-9;
          for (const [h, c] of e) {
            for (const [e, u] of [
              [h, c * (1 - t)],
              [h + 1, c * t],
            ]) {
              if (e >= s) {
                r += o * u;
                n -= u;
              } else if (e <= i) {
                a += u;
                r += o * u;
                n -= u;
              } else {
                l.set(e, (l.get(e) || 0) + u);
              }
            }
          }
          e = l;
        }
        if (n > 0.000001) {
          return null;
        } else {
          return {
            accept: a,
            asn: r,
          };
        }
      },
      hRej,
      hAcc,
      s: u,
      firstAccept: Math.ceil(-hAcc / u - 1e-9),
      run(t) {
        let e = 0;
        const path = [];
        for (let a = 0; a < t.length; a++) {
          e += t[a];
          path.push(e);
          if (e >= hRej + u * (a + 1) - 1e-9) {
            return {
              path,
              n: a + 1,
              d: e,
              verdict: "reject",
            };
          }
          if (e <= hAcc + u * (a + 1) + 1e-9) {
            return {
              path,
              n: a + 1,
              d: e,
              verdict: "accept",
            };
          }
        }
        return {
          path,
          n: t.length,
          d: e,
          verdict: "continue",
        };
      },
    };
  };
  if (typeof module != "undefined" && module.exports) {
    module.exports = f;
  } else {
    t.Spc = f;
  }
})(typeof self != "undefined" ? self : this);
