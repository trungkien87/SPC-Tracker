/* Probability distributions, quantiles, fitting. Exposes Dist. No DOM access. */
(function (t) {
  "use strict";

  const { PI: e, exp, log, sqrt, abs, min, max, pow, floor } = Math;
  const s = (t) => t.reduce((t, e) => t + e, 0);
  const d = (t) => s(t) / t.length;
  const u = (t) => {
    const e = d(t);
    return s(t.map((t) => (t - e) ** 2)) / (t.length - 1);
  };
  const m = (t) => sqrt(u(t));
  function lgam(t) {
    if (t < 0.5) {
      return log(e / Math.sin(e * t)) - lgam(1 - t);
    }
    t -= 1;
    let n = 0.9999999999998099;
    [
      676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905,
      -0.13857109526572012, 0.000009984369578019572, 1.5056327351493116e-7,
    ].forEach((e, r) => (n += e / (t + r + 1)));
    const o = t + 7.5;
    return log(e * 2) * 0.5 + (t + 0.5) * log(o) - o + log(n);
  }
  function gammaP(t, e) {
    if (e <= 0) {
      return 0;
    }
    if (t > 10000) {
      return Phi((Math.cbrt(e / t) - 1 + 1 / (t * 9)) * 3 * sqrt(t));
    }
    const a = exp(-e + t * log(e) - lgam(t));
    if (e < t + 1) {
      let n = 1 / t;
      let r = n;
      for (let o = 1; o < 2000 && ((n *= e / (t + o)), (r += n), !(abs(n) < abs(r) * 1e-16)); o++);
      return r * a;
    }
    let f = e + 1 - t;
    let l = 1e300;
    let c = 1 / f;
    let s = c;
    for (let e = 1; e < 2000; e++) {
      const n = -e * (e - t);
      f += 2;
      c = n * c + f;
      if (abs(c) < 1e-300) {
        c = 1e-300;
      }
      l = f + n / l;
      if (abs(l) < 1e-300) {
        l = 1e-300;
      }
      c = 1 / c;
      const r = c * l;
      s *= r;
      if (abs(r - 1) < 1e-16) {
        break;
      }
    }
    return 1 - a * s;
  }
  function betaI(t, e, o) {
    if (o <= 0) {
      return 0;
    }
    if (o >= 1) {
      return 1;
    }
    if (o > (t + 1) / (t + e + 2)) {
      return 1 - betaI(e, t, 1 - o);
    }
    let a = 1;
    let f = 1 - ((t + e) * o) / (t + 1);
    if (abs(f) < 1e-300) {
      f = 1e-300;
    }
    f = 1 / f;
    let l = f;
    for (let n = 1; n < 1000; n++) {
      let r;
      for (const c of [
        (n * (e - n) * o) / ((t + n * 2 - 1) * (t + n * 2)),
        (-(t + n) * (t + e + n) * o) / ((t + n * 2) * (t + n * 2 + 1)),
      ]) {
        f = 1 + c * f;
        if (abs(f) < 1e-300) {
          f = 1e-300;
        }
        a = 1 + c / a;
        if (abs(a) < 1e-300) {
          a = 1e-300;
        }
        f = 1 / f;
        r = f * a;
        l *= r;
      }
      if (abs(r - 1) < 1e-16) {
        break;
      }
    }
    return (l * exp(lgam(t + e) - lgam(t) - lgam(e) + t * log(o) + e * log(1 - o))) / t;
  }
  const Phi = (t) =>
    t === 0 ? 0.5 : t > 0 ? 0.5 + gammaP(0.5, (t * t) / 2) * 0.5 : 0.5 - gammaP(0.5, (t * t) / 2) * 0.5;
  const k = (t) => exp((-t * t) / 2) / sqrt(e * 2);
  const x = (t, e) => lgam(t + 1) - lgam(e + 1) - lgam(t - e + 1);
  function v(t, e) {
    const n = e.length;
    let r = [e, ...e.map((t, n) => e.map((t, e) => (n === e ? t + (abs(t) > 0.1 ? t * 0.2 : 0.3) : t)))].map(
      (e) => ({
        x: e,
        f: t(e),
      }),
    );
    for (
      let o = 0;
      o < 3000 &&
      (r.sort((t, e) => t.f - e.f),
      !(abs(r[n].f - r[0].f) < (1 + abs(r[0].f)) * 1e-12) ||
        !(max(...r[n].x.map((t, e) => abs(t - r[0].x[e]))) < 1e-7));
      o++
    ) {
      const o = e.map((t, e) => s(r.slice(0, n).map((t) => t.x[e])) / n);
      const i = (e) => {
        const i = o.map((t, o) => t + e * (t - r[n].x[o]));
        return {
          x: i,
          f: t(i),
        };
      };
      const f = i(1);
      if (f.f < r[0].f) {
        const t = i(2);
        r[n] = t.f < f.f ? t : f;
      } else if (f.f < r[n - 1].f) {
        r[n] = f;
      } else {
        const e = f.f < r[n].f ? i(0.5) : i(-0.5);
        if (e.f < min(f.f, r[n].f)) {
          r[n] = e;
        } else {
          r = r.map((e, n) => {
            if (!n) {
              return e;
            }
            const o = e.x.map((t, e) => r[0].x[e] + (t - r[0].x[e]) * 0.5);
            return {
              x: o,
              f: t(o),
            };
          });
        }
      }
    }
    r.sort((t, e) => t.f - e.f);
    return r[0];
  }
  const N = {};
  function y(t, e, n, params, o, i) {
    N[t] = Object.assign(
      {
        id: t,
        name: e,
        fn: n,
        params,
        kinds: o.split(" "),
        group: "data",
      },
      i,
    );
  }
  const w = (t) => t.every((t) => t > 0);
  const G = (t) => t.every((t) => t >= 0);
  const B = (t) => t.every((t) => t >= 0 && Number.isInteger(t));
  const L = (t) => t.map(log);
  y("normal", "Normal (Gaussian) / Chuẩn", "Normal", ["mu", "sigma"], "r +", {
    d: [0, 1],
    pdf: (t, e, n) => k((t - e) / n) / n,
    cdf: (t, e, n) => Phi((t - e) / n),
    fit: (t) => [d(t), m(t)],
  });
  y("lognormal", "Lognormal / Lô-ga chuẩn", "Lognormal", ["mu", "sigma"], "r +", {
    d: [0, 1],
    lo: 0,
    ok: w,
    pdf: (t, e, n) => (t > 0 ? k((log(t) - e) / n) / (n * t) : 0),
    cdf: (t, e, n) => (t > 0 ? Phi((log(t) - e) / n) : 0),
    fit: (t) => [d(L(t)), m(L(t))],
  });
  y("exponential", "Exponential / Mũ", "Exponential", ["mu"], "+", {
    d: [1],
    lo: 0,
    ok: G,
    pdf: (t, e) => (t >= 0 ? exp(-t / e) / e : 0),
    cdf: (t, e) => (t > 0 ? 1 - exp(-t / e) : 0),
    fit: (t) => [d(t)],
  });
  y("weibull", "Weibull", "Weibull", ["a", "b"], "+ +", {
    d: [1, 2],
    lo: 0,
    ok: w,
    pdf: (t, e, r) => (t > 0 ? (r / e) * pow(t / e, r - 1) * exp(-pow(t / e, r)) : 0),
    cdf: (t, e, r) => (t > 0 ? 1 - exp(-pow(t / e, r)) : 0),
    start: (t) => {
      const e = m(L(t)) || 1;
      return [exp(d(L(t)) + 0.572 / (1.2825 / e)), 1.2825 / e];
    },
  });
  y("gamma", "Gamma", "Gamma", ["a", "b"], "+ +", {
    d: [2, 1],
    lo: 0,
    ok: w,
    pdf: (t, e, o) => (t > 0 ? exp((e - 1) * log(t / o) - t / o - lgam(e)) / o : 0),
    cdf: (t, e, n) => gammaP(e, t / n),
    start: (t) => [d(t) ** 2 / u(t), u(t) / d(t)],
  });
  y("beta", "Beta", "Beta", ["a", "b"], "+ +", {
    d: [2, 3],
    lo: 0,
    hi: 1,
    ok: (t) => t.every((t) => t > 0 && t < 1),
    pdf: (t, e, o) =>
      t > 0 && t < 1 ? exp((e - 1) * log(t) + (o - 1) * log(1 - t) + lgam(e + o) - lgam(e) - lgam(o)) : 0,
    cdf: (t, e, n) => betaI(e, n, t),
    start: (t) => {
      const e = d(t);
      const n = (e * (1 - e)) / u(t) - 1;
      return [e * n, (1 - e) * n];
    },
  });
  y("uniform", "Uniform (continuous) / Đều liên tục", "Uniform", ["lower", "upper"], "r r", {
    d: [0, 1],
    valid: (t, e) => e > t,
    pdf: (t, e, n) => (t >= e && t <= n ? 1 / (n - e) : 0),
    cdf: (t, e, n) => min(1, max(0, (t - e) / (n - e))),
    fit: (t) => [min(...t), max(...t)],
  });
  y("loguniform", "Loguniform", "Loguniform", ["a", "b"], "+ +", {
    d: [1, 10],
    lo: 0,
    ok: w,
    valid: (t, e) => e > t,
    pdf: (t, e, n) => (t >= e && t <= n ? 1 / (t * log(n / e)) : 0),
    cdf: (t, e, n) => (t <= e ? 0 : t >= n ? 1 : log(t / e) / log(n / e)),
    fit: (t) => [min(...t), max(...t)],
  });
  y("rayleigh", "Rayleigh", "Rayleigh", ["b"], "+", {
    d: [1],
    lo: 0,
    ok: G,
    pdf: (t, e) => (t >= 0 ? (t / (e * e)) * exp((-t * t) / (e * 2 * e)) : 0),
    cdf: (t, e) => (t > 0 ? 1 - exp((-t * t) / (e * 2 * e)) : 0),
    fit: (t) => [sqrt(s(t.map((t) => t * t)) / (t.length * 2))],
  });
  y("logistic", "Logistic", "Logistic", ["mu", "sigma"], "r +", {
    d: [0, 1],
    pdf: (t, e, r) => {
      const o = exp(-abs(t - e) / r);
      return o / (r * (1 + o) ** 2);
    },
    cdf: (t, e, r) => 1 / (1 + exp(-(t - e) / r)),
    start: (t) => [d(t), (m(t) * sqrt(3)) / e],
  });
  y("loglogistic", "Loglogistic", "Loglogistic", ["mu", "sigma"], "r +", {
    d: [0, 0.5],
    lo: 0,
    ok: w,
    pdf: (t, e, n) => (t > 0 ? N.logistic.pdf(log(t), e, n) / t : 0),
    cdf: (t, e, n) => (t > 0 ? N.logistic.cdf(log(t), e, n) : 0),
    start: (t) => [d(L(t)), (m(L(t)) * sqrt(3)) / e],
  });
  y("ev", "Extreme value (min) / Cực trị", "Extreme Value", ["mu", "sigma"], "r +", {
    d: [0, 1],
    pdf: (t, e, r) => {
      const o = (t - e) / r;
      return exp(o - exp(o)) / r;
    },
    cdf: (t, e, r) => 1 - exp(-exp((t - e) / r)),
    start: (t) => {
      const n = (m(t) * sqrt(6)) / e;
      return [d(t) + n * 0.5772, n];
    },
  });
  y("gev", "Generalized extreme value", "Generalized Extreme Value", ["k", "sigma", "mu"], "r + r", {
    d: [0.1, 1, 0],
    pdf: (t, e, r, o) => {
      const a = (t - o) / r;
      if (abs(e) < 1e-9) {
        return exp(-a - exp(-a)) / r;
      }
      const f = 1 + e * a;
      if (f > 0) {
        return (exp(-pow(f, -1 / e)) * pow(f, -1 - 1 / e)) / r;
      } else {
        return 0;
      }
    },
    cdf: (t, e, r, o) => {
      const a = (t - o) / r;
      if (abs(e) < 1e-9) {
        return exp(-exp(-a));
      }
      const f = 1 + e * a;
      if (f > 0) {
        return exp(-pow(f, -1 / e));
      } else if (e > 0) {
        return 0;
      } else {
        return 1;
      }
    },
    start: (t) => {
      const n = (m(t) * sqrt(6)) / e;
      return [0.05, n, d(t) - n * 0.5772];
    },
  });
  y("gp", "Generalized Pareto", "Generalized Pareto", ["k", "sigma", "theta"], "r + r", {
    free: 2,
    d: [0.2, 1, 0],
    pdf: (t, e, r, o) => {
      const a = (t - o) / r;
      if (a < 0) {
        return 0;
      }
      if (abs(e) < 1e-9) {
        return exp(-a) / r;
      }
      const f = 1 + e * a;
      if (f > 0) {
        return pow(f, -1 - 1 / e) / r;
      } else {
        return 0;
      }
    },
    cdf: (t, e, r, o) => {
      const a = (t - o) / r;
      if (a <= 0) {
        return 0;
      }
      if (abs(e) < 1e-9) {
        return 1 - exp(-a);
      }
      const f = 1 + e * a;
      if (f > 0) {
        return 1 - pow(f, -1 / e);
      } else {
        return 1;
      }
    },
    fit: (t) => {
      if (!t.every((t) => t > 0)) {
        return null;
      }
      const e = v((e) => -s(t.map((t) => log(N.gp.pdf(t, e[0], exp(e[1]), 0) || 1e-300))), [0.1, log(d(t))]);
      return [e.x[0], exp(e.x[1]), 0];
    },
    ok: w,
  });
  y("halfnormal", "Half-normal / Nửa chuẩn", "Half Normal", ["mu", "sigma"], "r +", {
    free: 1,
    d: [0, 1],
    ok: G,
    pdf: (t, e, n) => (t >= e ? (k((t - e) / n) * 2) / n : 0),
    cdf: (t, e, n) => (t > e ? Phi((t - e) / n) * 2 - 1 : 0),
    fit: (t) => [0, sqrt(s(t.map((t) => t * t)) / t.length)],
  });
  y("invgauss", "Inverse Gaussian", "Inverse Gaussian", ["mu", "lambda"], "+ +", {
    d: [1, 2],
    lo: 0,
    ok: w,
    pdf: (t, r, i) => (t > 0 ? sqrt(i / (e * 2 * t ** 3)) * exp((-i * (t - r) ** 2) / (r * 2 * r * t)) : 0),
    cdf: (t, e, r) =>
      t > 0 ? Phi(sqrt(r / t) * (t / e - 1)) + exp((r * 2) / e) * Phi(-sqrt(r / t) * (t / e + 1)) : 0,
    fit: (t) => {
      const e = d(t);
      return [e, t.length / s(t.map((t) => 1 / t - 1 / e))];
    },
  });
  y("bs", "Birnbaum-Saunders", "Birnbaum-Saunders", ["beta", "gamma"], "+ +", {
    d: [1, 0.5],
    lo: 0,
    ok: w,
    pdf: (t, e, n) =>
      t > 0 ? (k((sqrt(t / e) - sqrt(e / t)) / n) * (sqrt(t / e) + sqrt(e / t))) / (n * 2 * t) : 0,
    cdf: (t, e, n) => (t > 0 ? Phi((sqrt(t / e) - sqrt(e / t)) / n) : 0),
    start: (t) => [
      sqrt(d(t) / d(t.map((t) => 1 / t))),
      sqrt((sqrt(d(t) * d(t.map((t) => 1 / t))) - 1) * 2) || 0.5,
    ],
  });
  y("burr", "Burr Type XII", "Burr", ["alpha", "c", "k"], "+ + +", {
    d: [1, 2, 1],
    lo: 0,
    ok: w,
    pdf: (t, e, n, r) => (t > 0 ? ((r * n) / e) * pow(t / e, n - 1) * pow(1 + pow(t / e, n), -r - 1) : 0),
    cdf: (t, e, n, r) => (t > 0 ? 1 - pow(1 + pow(t / e, n), -r) : 0),
    start: (t) => [t.slice().sort((t, e) => t - e)[floor(t.length / 2)], 2, 1],
  });
  y("nakagami", "Nakagami", "Nakagami", ["mu", "omega"], "+ +", {
    d: [1, 1],
    lo: 0,
    ok: w,
    pdf: (t, e, o) =>
      t > 0 ? exp(e * log(e / o) - lgam(e) + (e * 2 - 1) * log(t) - (e * t * t) / o) * 2 : 0,
    cdf: (t, e, n) => (t > 0 ? gammaP(e, (e * t * t) / n) : 0),
    start: (t) => {
      const e = t.map((t) => t * t);
      return [d(e) ** 2 / u(e), d(e)];
    },
  });
  y("rician", "Rician", "Rician", ["s", "sigma"], "+ +", {
    d: [1, 1],
    lo: 0,
    ok: w,
    pdf: (t, o, i) =>
      t > 0
        ? (t / (i * i)) *
          exp(
            -(t * t + o * o) / (i * 2 * i) +
              (function (t) {
                if (t > 30) {
                  return (
                    t -
                    log(e * 2 * t) * 0.5 +
                    log(1 + 1 / (t * 8) + 9 / (t * 128 * t) + 225 / (t ** 3 * 3072))
                  );
                }
                let n = 1;
                let o = 1;
                for (let e = 1; e < 200 && ((n *= (t / (e * 2)) ** 2), (o += n), !(n < o * 1e-17)); e++);
                return log(o);
              })((t * o) / (i * i)),
          )
        : 0,
    cdf: (t, e, n) =>
      e / n > 30 ? Phi((t - sqrt(e * e + n * n)) / n) : t > 0 ? N.ncx2.cdf((t / n) ** 2, 2, (e / n) ** 2) : 0,
    start: (t) => [d(t), m(t)],
  });
  y("triangular", "Triangular / Tam giác", "Triangular", ["a", "b", "c"], "r r r", {
    d: [0, 1, 3],
    valid: (t, e, n) => t <= e && e <= n && t < n,
    pdf: (t, e, n, r) =>
      t < e || t > r
        ? 0
        : t < n
          ? ((t - e) * 2) / ((r - e) * (n - e))
          : t > n
            ? ((r - t) * 2) / ((r - e) * (r - n))
            : 2 / (r - e),
    cdf: (t, e, n, r) =>
      t <= e
        ? 0
        : t >= r
          ? 1
          : t <= n
            ? (t - e) ** 2 / ((r - e) * (n - e))
            : 1 - (r - t) ** 2 / ((r - e) * (r - n)),
    fit: (t) => {
      const e = min(...t);
      const n = max(...t);
      const r = (n - e) * 0.001;
      return [e - r, min(n, max(e, d(t) * 3 - e - n)), n + r];
    },
  });
  y("exp2", "Shifted exponential (2 tham số)", "Exponential (shifted)", ["mu", "theta"], "+ r", {
    d: [1, 0],
    pdf: (t, e, n) => N.exponential.pdf(t - n, e),
    cdf: (t, e, n) => N.exponential.cdf(t - n, e),
    fit: (t) => [d(t) - min(...t), min(...t)],
  });
  const I = (t) => (e) => {
    const o = min(...e);
    const i = max(...e) - o || 1;
    const l = e.map((t) => t - (o - i * 0.1));
    const c = N[t].start(l);
    const d = v(
      (i) => {
        const a = o - exp(i[2]);
        return -s(e.map((e) => log(N[t].pdf(e - a, exp(i[0]), exp(i[1])) || 1e-300)));
      },
      [log(c[0]), log(c[1]), log(i * 0.1)],
    );
    return [exp(d.x[0]), exp(d.x[1]), o - exp(d.x[2])];
  };
  y("gamma3", "Shifted gamma (3 tham số)", "Gamma (3-parameter)", ["a", "b", "theta"], "+ + r", {
    d: [2, 1, 0],
    pdf: (t, e, n, r) => N.gamma.pdf(t - r, e, n),
    cdf: (t, e, n, r) => N.gamma.cdf(t - r, e, n),
    fit: I("gamma"),
  });
  y("weibull3", "Shifted Weibull (3 tham số)", "Weibull (3-parameter)", ["a", "b", "theta"], "+ + r", {
    d: [1, 2, 0],
    pdf: (t, e, n, r) => N.weibull.pdf(t - r, e, n),
    cdf: (t, e, n, r) => N.weibull.cdf(t - r, e, n),
    fit: I("weibull"),
  });
  y("tls", "t location-scale", "t Location-Scale", ["mu", "sigma", "nu"], "r + +", {
    d: [0, 1, 5],
    pdf: (t, e, n, r) => N.t.pdf((t - e) / n, r) / n,
    cdf: (t, e, n, r) => N.t.cdf((t - e) / n, r),
    start: (t) => [d(t), m(t) * 0.8, 5],
  });
  const S = (t) =>
    Object.assign(
      {
        group: "stat",
      },
      t,
    );
  y(
    "chi2",
    "Chi-square / Khi bình phương",
    "Chi-square",
    ["nu"],
    "+",
    S({
      d: [4],
      lo: 0,
      pdf: (t, e) => N.gamma.pdf(t, e / 2, 2),
      cdf: (t, e) => gammaP(e / 2, t / 2),
    }),
  );
  y(
    "t",
    "Student's t",
    "Student's t",
    ["nu"],
    "+",
    S({
      d: [5],
      pdf: (t, o) =>
        exp(lgam((o + 1) / 2) - lgam(o / 2) - log(o * e) * 0.5 - ((o + 1) / 2) * log(1 + (t * t) / o)),
      cdf: (t, e) => {
        const n = betaI(e / 2, 0.5, e / (e + t * t)) * 0.5;
        if (t > 0) {
          return 1 - n;
        } else {
          return n;
        }
      },
    }),
  );
  y(
    "f",
    "F",
    "F",
    ["d1", "d2"],
    "+ +",
    S({
      d: [5, 10],
      lo: 0,
      pdf: (t, e, o) =>
        t > 0
          ? exp(
              (e * log(e * t) + o * log(o) - (e + o) * log(e * t + o)) * 0.5 -
                log(t) -
                (lgam(e / 2) + lgam(o / 2) - lgam((e + o) / 2)),
            )
          : 0,
      cdf: (t, e, n) => (t > 0 ? betaI(e / 2, n / 2, (e * t) / (e * t + n)) : 0),
    }),
  );
  const E = (t, e) => {
    const i = Math.ceil(t + sqrt(t) * 12 + 30);
    let a = 0;
    for (let l = max(0, floor(t - sqrt(t) * 12 - 30)); l <= i; l++) {
      a += exp(-t + (l ? l * log(t) : 0) - lgam(l + 1)) * e(l);
    }
    return a;
  };
  y(
    "ncx2",
    "Noncentral chi-square",
    "Noncentral Chi-square",
    ["nu", "delta"],
    "+ +",
    S({
      d: [4, 2],
      lo: 0,
      pdf: (t, e, n) => (t > 0 ? E(n / 2, (n) => N.chi2.pdf(t, e + n * 2)) : 0),
      cdf: (t, e, n) => (t > 0 ? E(n / 2, (n) => N.chi2.cdf(t, e + n * 2)) : 0),
    }),
  );
  y(
    "ncf",
    "Noncentral F",
    "Noncentral F",
    ["d1", "d2", "delta"],
    "+ + +",
    S({
      d: [5, 10, 2],
      lo: 0,
      pdf: (t, e, n, r) =>
        t > 0 ? E(r / 2, (r) => (N.f.pdf((t * e) / (e + r * 2), e + r * 2, n) * e) / (e + r * 2)) : 0,
      cdf: (t, e, n, r) => (t > 0 ? E(r / 2, (r) => betaI(e / 2 + r, n / 2, (e * t) / (e * t + n))) : 0),
    }),
  );
  const F = (t, e) => {
    const i = max(0, 1 - 9 / sqrt(t * 2));
    const a = (1 + 9 / sqrt(t * 2) + (t < 5 ? 3 : 0) - i) / 800;
    let l = 0;
    for (let o = 0; o <= 800; o++) {
      const f = i + o * a;
      l +=
        (o === 0 || o === 800 ? 1 : o % 2 ? 4 : 2) *
        (f > 0 ? exp(log(2) + (t / 2) * log(t / 2) - lgam(t / 2) + (t - 1) * log(f) - (t * f * f) / 2) : 0) *
        e(f);
    }
    return (l * a) / 3;
  };
  y(
    "nct",
    "Noncentral t",
    "Noncentral t",
    ["nu", "delta"],
    "+ r",
    S({
      d: [8, 1],
      pdf: (t, e, n) => F(e, (e) => e * k(t * e - n)),
      cdf: (t, e, n) => F(e, (e) => Phi(t * e - n)),
    }),
  );
  const P = (t) => t >= 0 && Number.isInteger(t);
  const q = (t, e, n, r, o, i) => {
    var f;
    y(
      t,
      e,
      n,
      r,
      o,
      ((t) =>
        Object.assign(
          {
            group: "discrete",
            discrete: true,
            lo: 0,
          },
          t,
        ))(i),
    );
    N[t].cdf =
      i.cdf ||
      ((f = N[t].pdf),
      (t, ...e) => {
        let n = 0;
        for (let r = 0; r <= floor(t); r++) {
          n += f(r, ...e);
        }
        return min(1, n);
      });
  };
  q("binomial", "Binomial / Nhị thức", "Binomial", ["n", "p"], "+ 01", {
    free: 1,
    d: [10, 0.3],
    ok: B,
    pdf: (t, e, o) => (P(t) && t <= e ? exp(x(e, t) + t * log(o) + (e - t) * log(1 - o)) : 0),
    fit: (t, e) => {
      const n = max(...t, 1);
      const r = Number.isInteger(e) && e >= n ? e : n;
      return [r, d(t) / r];
    },
  });
  q("bernoulli", "Bernoulli", "Bernoulli", ["p"], "01", {
    d: [0.3],
    ok: (t) => t.every((t) => t === 0 || t === 1),
    pdf: (t, e) => (t === 0 ? 1 - e : t === 1 ? e : 0),
    fit: (t) => [d(t)],
  });
  q("geometric", "Geometric / Hình học", "Geometric", ["p"], "01", {
    d: [0.3],
    ok: B,
    pdf: (t, e) => (P(t) ? e * pow(1 - e, t) : 0),
    fit: (t) => [1 / (1 + d(t))],
  });
  q("poisson", "Poisson", "Poisson", ["lambda"], "+", {
    d: [4],
    ok: B,
    pdf: (t, e) => (P(t) ? exp(t * log(e) - e - lgam(t + 1)) : 0),
    fit: (t) => [d(t)],
  });
  q("nbin", "Negative binomial / Nhị thức âm", "Negative Binomial", ["R", "p"], "+ 01", {
    d: [3, 0.5],
    ok: B,
    pdf: (t, e, o) => (P(t) ? exp(lgam(e + t) - lgam(e) - lgam(t + 1) + e * log(o) + t * log(1 - o)) : 0),
    fit: (t) => {
      const e = d(t);
      if (u(t) <= e) {
        return null;
      }
      const o = v(
        (o) => {
          const i = exp(o[0]);
          return -s(t.map((t) => log(N.nbin.pdf(t, i, i / (i + e)) || 1e-300)));
        },
        [log((e * e) / (u(t) - e))],
      );
      const i = exp(o.x[0]);
      return [i, i / (i + e)];
    },
  });
  q("hyge", "Hypergeometric / Siêu bội", "Hypergeometric", ["M", "K", "n"], "+ + +", {
    d: [50, 10, 12],
    valid: (t, e, n) => e <= t && n <= t,
    pdf: (t, e, r, o) =>
      P(t) && t <= r && t <= o && o - t <= e - r ? exp(x(r, t) + x(e - r, o - t) - x(e, o)) : 0,
  });
  q("unid", "Uniform (discrete) / Đều rời rạc", "Discrete Uniform", ["N"], "+", {
    d: [6],
    ok: (t) => t.every((t) => t >= 1 && Number.isInteger(t)),
    pdf: (t, e) => (P(t) && t >= 1 && t <= e ? 1 / e : 0),
    fit: (t) => [max(...t)],
  });
  const valid = (t, e) =>
    e.length === t.params.length &&
    e.every(
      (e, n) => Number.isFinite(e) && (t.kinds[n] === "r" || (e > 0 && (t.kinds[n] !== "01" || e < 1))),
    ) &&
    (!t.valid || t.valid(...e));
  function bvn(t, r, i, a, f, c, s, d) {
    const u = (t - i) / f;
    const m = (r - a) / c;
    const p = (u * u - s * 2 * u * m + m * m) / (1 - s * s);
    const g = e * 2 * f * c * sqrt(1 - s * s);
    if (d) {
      return pow(1 + p / d, -(d + 2) / 2) / g;
    } else {
      return exp(-p / 2) / g;
    }
  }
  const C = {
    D: N,
    cumulative: function (t, e, n) {
      const r = [];
      let o = 0;
      for (let i = 0; i <= n; i++) {
        o += N[t].pdf(i, ...e);
        r.push(min(1, o));
      }
      return r;
    },
    fit: function (t, e, o) {
      const i = N[t];
      if (!i || e.length < 3 || (i.ok && !i.ok(e)) || new Set(e).size < 2) {
        return null;
      }
      let a = null;
      if (i.fit) {
        a = i.fit(e, o);
      } else if (i.start) {
        const t = i.start(e);
        const o = (t) => t.map((t, e) => (i.kinds[e] === "+" ? exp(t) : t));
        const l = v(
          (t) => {
            const n = o(t);
            let a = 0;
            for (const t of e) {
              a -= log(i.pdf(t, ...n) || 1e-300);
            }
            if (Number.isFinite(a)) {
              return a;
            } else {
              return 1e300;
            }
          },
          t.map((t, e) => (i.kinds[e] === "+" ? log(max(t, 0.000001)) : t)),
        );
        a = o(l.x);
      }
      if (!a || !valid(i, a)) {
        return null;
      }
      if (
        ((t === "gev" || t === "gp") && a[0] <= -1) ||
        (t === "gamma3" && a[0] < 1) ||
        (t === "weibull3" && a[1] < 1)
      ) {
        return null;
      }
      const logLik = s(e.map((t) => log(i.pdf(t, ...a) || 1e-300)));
      const c = i.free || a.length;
      return {
        params: a,
        logLik,
        aic: c * 2 - logLik * 2,
        bic: c * log(e.length) - logLik * 2,
      };
    },
    quantile: function (t, e, n) {
      const r = N[t];
      let o = r.lo ?? -1;
      let i = r.hi ?? 1;
      for (let t = 0; t < 80 && r.lo === undefined && r.cdf(o, ...n) > e; t++) {
        o *= 2;
      }
      for (let t = 0; t < 80 && r.hi === undefined && r.cdf(i, ...n) < e; t++) {
        i = i > 0 ? i * 2 : 1;
      }
      for (let t = 0; t < 100; t++) {
        const t = (o + i) / 2;
        if (r.cdf(t, ...n) < e) {
          o = t;
        } else {
          i = t;
        }
      }
      return (o + i) / 2;
    },
    valid,
    ecdf: function (t) {
      const e = t.slice().sort((t, e) => t - e);
      return {
        x: e,
        F: e.map((t, n) => (n + 1) / e.length),
      };
    },
    kde: function (t, e = 200) {
      const n = t.slice().sort((t, e) => t - e);
      const r = n.length;
      const o = (t) => (t.length % 2 ? t[(t.length - 1) / 2] : (t[t.length / 2 - 1] + t[t.length / 2]) / 2);
      const a = o(n);
      const f =
        (o(n.map((t) => abs(t - a)).sort((t, e) => t - e)) / 0.6745 || m(n) || 1) * pow(4 / (r * 3), 0.2);
      const c = n[0] - f * 3;
      const d = n[r - 1] + f * 3;
      const u = Array.from(
        {
          length: e,
        },
        (t, n) => c + ((d - c) * n) / (e - 1),
      );
      return {
        x: u,
        y: u.map((t) => s(n.map((e) => k((t - e) / f))) / (r * f)),
        h: f,
      };
    },
    gmm: function (t, e) {
      const n = t.slice().sort((t, e) => t - e);
      const r = t.length;
      if (r < e * 3) {
        return null;
      }
      let i = Array.from(
        {
          length: e,
        },
        (o, i) => ({
          w: 1 / e,
          mu: n[floor(((i + 0.5) * r) / e)],
          sigma: m(t) / e,
        }),
      );
      const a = m(t) * 0.01;
      for (let e = 0; e < 500; e++) {
        const e = t.map((t) => {
          const e = i.map((e) => (e.w * k((t - e.mu) / e.sigma)) / e.sigma);
          const n = s(e) || 1e-300;
          return e.map((t) => t / n);
        });
        i = i.map((n, i) => {
          const l = s(e.map((t) => t[i])) || 1e-12;
          const c = s(t.map((t, n) => e[n][i] * t)) / l;
          return {
            w: l / r,
            mu: c,
            sigma: max(a, sqrt(s(t.map((t, n) => e[n][i] * (t - c) ** 2)) / l)),
          };
        });
      }
      return i.sort((t, e) => t.mu - e.mu);
    },
    bvn,
    copula: function (t, e, o, i, a = 4) {
      if (t === "gaussian" || t === "t") {
        const n = (e) => {
          const n = (e) => (t === "t" ? N.t.cdf(e, a) : Phi(e));
          let r = -50;
          let o = 50;
          for (let t = 0; t < 70; t++) {
            const t = (r + o) / 2;
            if (n(t) < e) {
              r = t;
            } else {
              o = t;
            }
          }
          return (r + o) / 2;
        };
        const r = n(e);
        const f = n(o);
        if (t === "t") {
          return bvn(r, f, 0, 0, 1, 1, i, a) / (N.t.pdf(r, a) * N.t.pdf(f, a));
        } else {
          return bvn(r, f, 0, 0, 1, 1, i) / (k(r) * k(f));
        }
      }
      if (t === "clayton") {
        return (1 + i) * pow(e * o, -i - 1) * pow(pow(e, -i) + pow(o, -i) - 1, -2 - 1 / i);
      }
      if (t === "frank") {
        const t = (t) => exp(-i * t) - 1;
        return (-i * t(1) * (1 + t(e + o))) / (t(e) * t(o) + t(1)) ** 2;
      }
      const f = -log(e);
      const c = -log(o);
      const s = pow(f, i) + pow(c, i);
      return (
        ((exp(-pow(s, 1 / i)) * pow(f * c, i - 1)) / (e * o)) *
        pow(s, 2 / i - 2) *
        (1 + (i - 1) * pow(s, -1 / i))
      );
    },
    lgam,
    gammaP,
    betaI,
    Phi,
  };
  if (typeof module != "undefined" && module.exports) {
    module.exports = C;
  } else {
    t.Dist = C;
  }
})(typeof self != "undefined" ? self : this);
