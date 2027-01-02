/* Probability distributions, quantiles, fitting. Exposes Dist. No DOM access. */
(function (self) {
  "use strict";

  const { PI: pi, exp, log, sqrt, abs, min, max, pow, floor } = Math;
  const sumOf = (values) => values.reduce((total, value) => total + value, 0);
  const meanOf = (values) => Linear.moments(values).mean;
  const varianceOf = (values) => {
    const average = meanOf(values);
    return sumOf(values.map((value) => (value - average) ** 2)) / (values.length - 1);
  };
  const deviationOf = (values) => sqrt(varianceOf(values));
  function lgam(x) {
    if (x < 0.5) {
      return log(pi / Math.sin(pi * x)) - lgam(1 - x);
    }
    x -= 1;
    let total = 0.9999999999998099;
    [
      676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905,
      -0.13857109526572012, 0.000009984369578019572, 1.5056327351493116e-7,
    ].forEach((item, index) => (total += item / (x + index + 1)));
    const xTotal = x + 7.5;
    return log(pi * 2) * 0.5 + (x + 0.5) * log(xTotal) - xTotal + log(total);
  }
  function gammaP(shape, x) {
    if (x <= 0) {
      return 0;
    }
    if (shape > 100000) {
      return Phi((Math.cbrt(x / shape) - 1 + 1 / (shape * 9)) * 3 * sqrt(shape));
    }
    const exponential = exp(-x + shape * log(x) - lgam(shape));
    if (x < shape + 1) {
      let ratio = 1 / shape;
      let ratio2 = ratio;
      for (
        let step = 1;
        step < 5000 &&
        ((ratio *= x / (shape + step)), (ratio2 += ratio), !(abs(ratio) < abs(ratio2) * 1e-16));
        step++
      );
      return ratio2 * exponential;
    }
    let difference = x + 1 - shape;
    let value = 1e300;
    let ratio = 1 / difference;
    let ratio2 = ratio;
    for (let step = 1; step < 5000; step++) {
      const product = -step * (step - shape);
      difference += 2;
      ratio = product * ratio + difference;
      if (abs(ratio) < 1e-300) {
        ratio = 1e-300;
      }
      value = difference + product / value;
      if (abs(value) < 1e-300) {
        value = 1e-300;
      }
      ratio = 1 / ratio;
      const product2 = ratio * value;
      ratio2 *= product2;
      if (abs(product2 - 1) < 1e-16) {
        break;
      }
    }
    return 1 - exponential * ratio2;
  }
  function betaI(alpha, beta, x) {
    if (x <= 0) {
      return 0;
    }
    if (x >= 1) {
      return 1;
    }
    if (x > (alpha + 1) / (alpha + beta + 2)) {
      return 1 - betaI(beta, alpha, 1 - x);
    }
    let value = 1;
    let difference = 1 - ((alpha + beta) * x) / (alpha + 1);
    if (abs(difference) < 1e-300) {
      difference = 1e-300;
    }
    difference = 1 / difference;
    let difference2 = difference;
    for (let step = 1; step < 1000; step++) {
      let product;
      for (const item of [
        (step * (beta - step) * x) / ((alpha + step * 2 - 1) * (alpha + step * 2)),
        (-(alpha + step) * (alpha + beta + step) * x) / ((alpha + step * 2) * (alpha + step * 2 + 1)),
      ]) {
        difference = 1 + item * difference;
        if (abs(difference) < 1e-300) {
          difference = 1e-300;
        }
        value = 1 + item / value;
        if (abs(value) < 1e-300) {
          value = 1e-300;
        }
        difference = 1 / difference;
        product = difference * value;
        difference2 *= product;
      }
      if (abs(product - 1) < 1e-16) {
        break;
      }
    }
    return (
      (difference2 *
        exp(lgam(alpha + beta) - lgam(alpha) - lgam(beta) + alpha * log(x) + beta * log(1 - x))) /
      alpha
    );
  }
  const Phi = (z) =>
    z === 0 ? 0.5 : z > 0 ? 0.5 + gammaP(0.5, (z * z) / 2) * 0.5 : 0.5 - gammaP(0.5, (z * z) / 2) * 0.5;
  const normalDensity = (z) => exp((-z * z) / 2) / sqrt(pi * 2);
  const logCombination = (total, chosen) => lgam(total + 1) - lgam(chosen + 1) - lgam(total - chosen + 1);
  function minimize(objective, start) {
    const startCount = start.length;
    let records = [
      start,
      ...start.map((item, index) =>
        start.map((value, position) =>
          index === position ? value + (abs(value) > 0.1 ? value * 0.2 : 0.3) : value,
        ),
      ),
    ].map((item) => ({
      x: item,
      f: objective(item),
    }));
    for (
      let step = 0;
      step < 3000 &&
      (records.sort((first, second) => first.f - second.f),
      !(abs(records[startCount].f - records[0].f) < (1 + abs(records[0].f)) * 1e-12) ||
        !(max(...records[startCount].x.map((value, index) => abs(value - records[0].x[index]))) < 1e-7));
      step++
    ) {
      const ratios = start.map(
        (item, index) => sumOf(records.slice(0, startCount).map((item) => item.x[index])) / startCount,
      );
      const movePoint = (value) => {
        const totals = ratios.map((ratio, index) => ratio + value * (ratio - records[startCount].x[index]));
        return {
          x: totals,
          f: objective(totals),
        };
      };
      const movePointResult = movePoint(1);
      if (movePointResult.f < records[0].f) {
        const movePointResult2 = movePoint(2);
        records[startCount] = movePointResult2.f < movePointResult.f ? movePointResult2 : movePointResult;
      } else if (movePointResult.f < records[startCount - 1].f) {
        records[startCount] = movePointResult;
      } else {
        const movePointResult2 = movePointResult.f < records[startCount].f ? movePoint(0.5) : movePoint(-0.5);
        if (movePointResult2.f < min(movePointResult.f, records[startCount].f)) {
          records[startCount] = movePointResult2;
        } else {
          records = records.map((record, index) => {
            if (!index) {
              return record;
            }
            const totals = record.x.map(
              (value, index) => records[0].x[index] + (value - records[0].x[index]) * 0.5,
            );
            return {
              x: totals,
              f: objective(totals),
            };
          });
        }
      }
    }
    records.sort((first, second) => first.f - second.f);
    return records[0];
  }
  const DISTRIBUTIONS = {};
  function defineDistribution(id, name, keywords, params, kinds, options) {
    DISTRIBUTIONS[id] = Object.assign(
      {
        id,
        name,
        fn: keywords,
        params,
        kinds: kinds.split(" "),
        group: "data",
      },
      options,
    );
  }
  const allPositive = (values) => values.every((value) => value > 0);
  const allNonNegative = (values) => values.every((value) => value >= 0);
  const allCounts = (values) => values.every((value) => value >= 0 && Number.isInteger(value));
  const logValues = (values) => values.map(log);
  defineDistribution("normal", "Normal (Gaussian) / Chuẩn", "Normal", ["mu", "sigma"], "r +", {
    d: [0, 1],
    pdf: (x, mu, sigma) => normalDensity((x - mu) / sigma) / sigma,
    cdf: (x, mu, sigma) => Phi((x - mu) / sigma),
    fit: (values) => [meanOf(values), deviationOf(values)],
  });
  defineDistribution("lognormal", "Lognormal / Lô-ga chuẩn", "Lognormal", ["mu", "sigma"], "r +", {
    d: [0, 1],
    lo: 0,
    ok: allPositive,
    pdf: (x, mu, sigma) => (x > 0 ? normalDensity((log(x) - mu) / sigma) / (sigma * x) : 0),
    cdf: (x, mu, sigma) => (x > 0 ? Phi((log(x) - mu) / sigma) : 0),
    fit: (values) => [meanOf(logValues(values)), deviationOf(logValues(values))],
  });
  defineDistribution("exponential", "Exponential / Mũ", "Exponential", ["mu"], "+", {
    d: [1],
    lo: 0,
    ok: allNonNegative,
    pdf: (x, mu) => (x >= 0 ? exp(-x / mu) / mu : 0),
    cdf: (x, mu) => (x > 0 ? 1 - exp(-x / mu) : 0),
    fit: (values) => [meanOf(values)],
  });
  defineDistribution("weibull", "Weibull", "Weibull", ["a", "b"], "+ +", {
    d: [1, 2],
    lo: 0,
    ok: allPositive,
    pdf: (x, scale, shape) =>
      x > 0 ? (shape / scale) * pow(x / scale, shape - 1) * exp(-pow(x / scale, shape)) : 0,
    cdf: (x, scale, shape) => (x > 0 ? 1 - exp(-pow(x / scale, shape)) : 0),
    start: (values) => {
      const deviation = deviationOf(logValues(values)) || 1;
      return [exp(meanOf(logValues(values)) + 0.572 / (1.2825 / deviation)), 1.2825 / deviation];
    },
  });
  defineDistribution("gamma", "Gamma", "Gamma", ["a", "b"], "+ +", {
    d: [2, 1],
    lo: 0,
    ok: allPositive,
    pdf: (x, shape, scale) =>
      x > 0 ? exp((shape - 1) * log(x / scale) - x / scale - lgam(shape)) / scale : 0,
    cdf: (x, shape, scale) => gammaP(shape, x / scale),
    start: (values) => [meanOf(values) ** 2 / varianceOf(values), varianceOf(values) / meanOf(values)],
  });
  defineDistribution("beta", "Beta", "Beta", ["a", "b"], "+ +", {
    d: [2, 3],
    lo: 0,
    hi: 1,
    ok: (values) => values.every((value) => value > 0 && value < 1),
    pdf: (x, alpha, beta) =>
      x > 0 && x < 1
        ? exp((alpha - 1) * log(x) + (beta - 1) * log(1 - x) + lgam(alpha + beta) - lgam(alpha) - lgam(beta))
        : 0,
    cdf: (x, alpha, beta) => betaI(alpha, beta, x),
    start: (values) => {
      const average = meanOf(values);
      const difference = (average * (1 - average)) / varianceOf(values) - 1;
      return [average * difference, (1 - average) * difference];
    },
  });
  defineDistribution("uniform", "Uniform (continuous) / Đều liên tục", "Uniform", ["lower", "upper"], "r r", {
    d: [0, 1],
    valid: (lower, upper) => upper > lower,
    pdf: (x, lower, upper) => (x >= lower && x <= upper ? 1 / (upper - lower) : 0),
    cdf: (x, lower, upper) => min(1, max(0, (x - lower) / (upper - lower))),
    fit: (values) => [min(...values), max(...values)],
  });
  defineDistribution("loguniform", "Loguniform", "Loguniform", ["a", "b"], "+ +", {
    d: [1, 10],
    lo: 0,
    ok: allPositive,
    valid: (lower, upper) => upper > lower,
    pdf: (x, lower, upper) => (x >= lower && x <= upper ? 1 / (x * log(upper / lower)) : 0),
    cdf: (x, lower, upper) => (x <= lower ? 0 : x >= upper ? 1 : log(x / lower) / log(upper / lower)),
    fit: (values) => [min(...values), max(...values)],
  });
  defineDistribution("rayleigh", "Rayleigh", "Rayleigh", ["b"], "+", {
    d: [1],
    lo: 0,
    ok: allNonNegative,
    pdf: (x, scale) => (x >= 0 ? (x / (scale * scale)) * exp((-x * x) / (scale * 2 * scale)) : 0),
    cdf: (x, scale) => (x > 0 ? 1 - exp((-x * x) / (scale * 2 * scale)) : 0),
    fit: (values) => [sqrt(sumOf(values.map((value) => value * value)) / (values.length * 2))],
  });
  defineDistribution("logistic", "Logistic", "Logistic", ["mu", "sigma"], "r +", {
    d: [0, 1],
    pdf: (x, mu, sigma) => {
      const exponential = exp(-abs(x - mu) / sigma);
      return exponential / (sigma * (1 + exponential) ** 2);
    },
    cdf: (x, mu, sigma) => 1 / (1 + exp(-(x - mu) / sigma)),
    start: (values) => [meanOf(values), (deviationOf(values) * sqrt(3)) / pi],
  });
  defineDistribution("loglogistic", "Loglogistic", "Loglogistic", ["mu", "sigma"], "r +", {
    d: [0, 0.5],
    lo: 0,
    ok: allPositive,
    pdf: (x, mu, sigma) => (x > 0 ? DISTRIBUTIONS.logistic.pdf(log(x), mu, sigma) / x : 0),
    cdf: (x, mu, sigma) => (x > 0 ? DISTRIBUTIONS.logistic.cdf(log(x), mu, sigma) : 0),
    start: (values) => [meanOf(logValues(values)), (deviationOf(logValues(values)) * sqrt(3)) / pi],
  });
  defineDistribution("ev", "Extreme value (min) / Cực trị", "Extreme Value", ["mu", "sigma"], "r +", {
    d: [0, 1],
    pdf: (x, mu, sigma) => {
      const ratio = (x - mu) / sigma;
      return exp(ratio - exp(ratio)) / sigma;
    },
    cdf: (x, mu, sigma) => 1 - exp(-exp((x - mu) / sigma)),
    start: (values) => {
      const ratio = (deviationOf(values) * sqrt(6)) / pi;
      return [meanOf(values) + ratio * 0.5772, ratio];
    },
  });
  defineDistribution(
    "gev",
    "Generalized extreme value",
    "Generalized Extreme Value",
    ["k", "sigma", "mu"],
    "r + r",
    {
      d: [0.1, 1, 0],
      pdf: (x, shape, sigma, mu) => {
        const ratio = (x - mu) / sigma;
        if (abs(shape) < 1e-9) {
          return exp(-ratio - exp(-ratio)) / sigma;
        }
        const total = 1 + shape * ratio;
        if (total > 0) {
          return (exp(-pow(total, -1 / shape)) * pow(total, -1 - 1 / shape)) / sigma;
        } else {
          return 0;
        }
      },
      cdf: (x, shape, sigma, mu) => {
        const ratio = (x - mu) / sigma;
        if (abs(shape) < 1e-9) {
          return exp(-exp(-ratio));
        }
        const total = 1 + shape * ratio;
        if (total > 0) {
          return exp(-pow(total, -1 / shape));
        } else if (shape > 0) {
          return 0;
        } else {
          return 1;
        }
      },
      start: (values) => {
        const ratio = (deviationOf(values) * sqrt(6)) / pi;
        return [0.05, ratio, meanOf(values) - ratio * 0.5772];
      },
    },
  );
  defineDistribution("gp", "Generalized Pareto", "Generalized Pareto", ["k", "sigma", "theta"], "r + r", {
    free: 2,
    d: [0.2, 1, 0],
    pdf: (x, shape, sigma, theta) => {
      const ratio = (x - theta) / sigma;
      if (ratio < 0) {
        return 0;
      }
      if (abs(shape) < 1e-9) {
        return exp(-ratio) / sigma;
      }
      const total = 1 + shape * ratio;
      if (total > 0) {
        return pow(total, -1 - 1 / shape) / sigma;
      } else {
        return 0;
      }
    },
    cdf: (x, shape, sigma, theta) => {
      const ratio = (x - theta) / sigma;
      if (ratio <= 0) {
        return 0;
      }
      if (abs(shape) < 1e-9) {
        return 1 - exp(-ratio);
      }
      const total = 1 + shape * ratio;
      if (total > 0) {
        return 1 - pow(total, -1 / shape);
      } else {
        return 1;
      }
    },
    fit: (values) => {
      if (!values.every((value) => value > 0)) {
        return null;
      }
      const minimizeResult = minimize(
        (values2) =>
          -sumOf(
            values.map((value) => log(DISTRIBUTIONS.gp.pdf(value, values2[0], exp(values2[1]), 0) || 1e-300)),
          ),
        [0.1, log(meanOf(values))],
      );
      return [minimizeResult.x[0], exp(minimizeResult.x[1]), 0];
    },
    ok: allPositive,
  });
  defineDistribution("halfnormal", "Half-normal / Nửa chuẩn", "Half Normal", ["mu", "sigma"], "r +", {
    free: 1,
    d: [0, 1],
    ok: allNonNegative,
    pdf: (x, mu, sigma) => (x >= mu ? (normalDensity((x - mu) / sigma) * 2) / sigma : 0),
    cdf: (x, mu, sigma) => (x > mu ? Phi((x - mu) / sigma) * 2 - 1 : 0),
    fit: (values) => [0, sqrt(sumOf(values.map((value) => value * value)) / values.length)],
  });
  defineDistribution("invgauss", "Inverse Gaussian", "Inverse Gaussian", ["mu", "lambda"], "+ +", {
    d: [1, 2],
    lo: 0,
    ok: allPositive,
    pdf: (x, mu, lambda) =>
      x > 0 ? sqrt(lambda / (pi * 2 * x ** 3)) * exp((-lambda * (x - mu) ** 2) / (mu * 2 * mu * x)) : 0,
    cdf: (x, mu, lambda) =>
      x > 0
        ? Phi(sqrt(lambda / x) * (x / mu - 1)) +
          exp((lambda * 2) / mu) * Phi(-sqrt(lambda / x) * (x / mu + 1))
        : 0,
    fit: (values) => {
      const average = meanOf(values);
      return [average, values.length / sumOf(values.map((value) => 1 / value - 1 / average))];
    },
  });
  defineDistribution("bs", "Birnbaum-Saunders", "Birnbaum-Saunders", ["beta", "gamma"], "+ +", {
    d: [1, 0.5],
    lo: 0,
    ok: allPositive,
    pdf: (x, beta, gamma) =>
      x > 0
        ? (normalDensity((sqrt(x / beta) - sqrt(beta / x)) / gamma) * (sqrt(x / beta) + sqrt(beta / x))) /
          (gamma * 2 * x)
        : 0,
    cdf: (x, beta, gamma) => (x > 0 ? Phi((sqrt(x / beta) - sqrt(beta / x)) / gamma) : 0),
    start: (values) => [
      sqrt(meanOf(values) / meanOf(values.map((value) => 1 / value))),
      sqrt((sqrt(meanOf(values) * meanOf(values.map((value) => 1 / value))) - 1) * 2) || 0.5,
    ],
  });
  defineDistribution("burr", "Burr Type XII", "Burr", ["alpha", "c", "k"], "+ + +", {
    d: [1, 2, 1],
    lo: 0,
    ok: allPositive,
    pdf: (x, scale, shape1, shape2) =>
      x > 0
        ? ((shape2 * shape1) / scale) *
          pow(x / scale, shape1 - 1) *
          pow(1 + pow(x / scale, shape1), -shape2 - 1)
        : 0,
    cdf: (x, scale, shape1, shape2) => (x > 0 ? 1 - pow(1 + pow(x / scale, shape1), -shape2) : 0),
    start: (values) => [
      values.slice().sort((first, second) => first - second)[floor(values.length / 2)],
      2,
      1,
    ],
  });
  defineDistribution("nakagami", "Nakagami", "Nakagami", ["mu", "omega"], "+ +", {
    d: [1, 1],
    lo: 0,
    ok: allPositive,
    pdf: (x, mu, omega) =>
      x > 0 ? exp(mu * log(mu / omega) - lgam(mu) + (mu * 2 - 1) * log(x) - (mu * x * x) / omega) * 2 : 0,
    cdf: (x, mu, omega) => (x > 0 ? gammaP(mu, (mu * x * x) / omega) : 0),
    start: (values) => {
      const products = values.map((value) => value * value);
      return [meanOf(products) ** 2 / varianceOf(products), meanOf(products)];
    },
  });
  /* the sum behind ncx2 gets too long for a strong signal; the density is smooth there, so Simpson's rule gives
     10 digits */
  const strongSignalCdf = (x, noncentrality, scale) => {
    const from = noncentrality - scale * 12;
    const until = Math.min(x, noncentrality + scale * 12);
    if (until <= from) {
      return 0;
    }
    const steps = 2400;
    const width = (until - from) / steps;
    let total = 0;
    for (let step = 0; step <= steps; step++) {
      const weight = step === 0 || step === steps ? 1 : step % 2 ? 4 : 2;
      total += weight * DISTRIBUTIONS.rician.pdf(from + step * width, noncentrality, scale);
    }
    return Math.min(1, (total * width) / 3);
  };
  defineDistribution("rician", "Rician", "Rician", ["s", "sigma"], "+ +", {
    d: [1, 1],
    lo: 0,
    ok: allPositive,
    pdf: (x, noncentrality, scale) =>
      x > 0
        ? (x / (scale * scale)) *
          exp(
            -(x * x + noncentrality * noncentrality) / (scale * 2 * scale) +
              (function (ratio) {
                if (ratio > 30) {
                  return (
                    ratio -
                    log(pi * 2 * ratio) * 0.5 +
                    log(1 + 1 / (ratio * 8) + 9 / (ratio * 128 * ratio) + 225 / (ratio ** 3 * 3072))
                  );
                }
                let total = 1;
                let total2 = 1;
                for (
                  let step = 1;
                  step < 200 &&
                  ((total *= (ratio / (step * 2)) ** 2), (total2 += total), !(total < total2 * 1e-17));
                  step++
                );
                return log(total2);
              })((x * noncentrality) / (scale * scale)),
          )
        : 0,
    cdf: (x, noncentrality, scale) =>
      noncentrality / scale > 30
        ? strongSignalCdf(x, noncentrality, scale)
        : x > 0
          ? DISTRIBUTIONS.ncx2.cdf((x / scale) ** 2, 2, (noncentrality / scale) ** 2)
          : 0,
    start: (values) => [meanOf(values), deviationOf(values)],
  });
  defineDistribution("triangular", "Triangular / Tam giác", "Triangular", ["a", "b", "c"], "r r r", {
    d: [0, 1, 3],
    valid: (lower, upper, mode) => lower <= upper && upper <= mode && lower < mode,
    pdf: (x, lower, upper, mode) =>
      x < lower || x > mode
        ? 0
        : x < upper
          ? ((x - lower) * 2) / ((mode - lower) * (upper - lower))
          : x > upper
            ? ((mode - x) * 2) / ((mode - lower) * (mode - upper))
            : 2 / (mode - lower),
    cdf: (x, lower, upper, mode) =>
      x <= lower
        ? 0
        : x >= mode
          ? 1
          : x <= upper
            ? (x - lower) ** 2 / ((mode - lower) * (upper - lower))
            : 1 - (mode - x) ** 2 / ((mode - lower) * (mode - upper)),
    fit: (values) => {
      const minimum = min(...values);
      const maximum = max(...values);
      const product = (maximum - minimum) * 0.001;
      return [
        minimum - product,
        min(maximum, max(minimum, meanOf(values) * 3 - minimum - maximum)),
        maximum + product,
      ];
    },
  });
  defineDistribution(
    "exp2",
    "Shifted exponential (2 tham số)",
    "Exponential (shifted)",
    ["mu", "theta"],
    "+ r",
    {
      d: [1, 0],
      pdf: (x, mu, theta) => DISTRIBUTIONS.exponential.pdf(x - theta, mu),
      cdf: (x, mu, theta) => DISTRIBUTIONS.exponential.cdf(x - theta, mu),
      fit: (values) => [meanOf(values) - min(...values), min(...values)],
    },
  );
  const startWithThreshold = (index) => (values) => {
    const minimum = min(...values);
    const difference = max(...values) - minimum || 1;
    const differences = values.map((value) => value - (minimum - difference * 0.1));
    const startResult = DISTRIBUTIONS[index].start(differences);
    const minimizeResult = minimize(
      (values2) => {
        const difference = minimum - exp(values2[2]);
        return -sumOf(
          values.map((value) =>
            log(DISTRIBUTIONS[index].pdf(value - difference, exp(values2[0]), exp(values2[1])) || 1e-300),
          ),
        );
      },
      [log(startResult[0]), log(startResult[1]), log(difference * 0.1)],
    );
    return [exp(minimizeResult.x[0]), exp(minimizeResult.x[1]), minimum - exp(minimizeResult.x[2])];
  };
  defineDistribution(
    "gamma3",
    "Shifted gamma (3 tham số)",
    "Gamma (3-parameter)",
    ["a", "b", "theta"],
    "+ + r",
    {
      d: [2, 1, 0],
      pdf: (x, shape, scale, threshold) => DISTRIBUTIONS.gamma.pdf(x - threshold, shape, scale),
      cdf: (x, shape, scale, threshold) => DISTRIBUTIONS.gamma.cdf(x - threshold, shape, scale),
      fit: startWithThreshold("gamma"),
    },
  );
  defineDistribution(
    "weibull3",
    "Shifted Weibull (3 tham số)",
    "Weibull (3-parameter)",
    ["a", "b", "theta"],
    "+ + r",
    {
      d: [1, 2, 0],
      pdf: (x, scale, shape, threshold) => DISTRIBUTIONS.weibull.pdf(x - threshold, scale, shape),
      cdf: (x, scale, shape, threshold) => DISTRIBUTIONS.weibull.cdf(x - threshold, scale, shape),
      fit: startWithThreshold("weibull"),
    },
  );
  defineDistribution("tls", "t location-scale", "t Location-Scale", ["mu", "sigma", "nu"], "r + +", {
    d: [0, 1, 5],
    pdf: (x, mu, sigma, nu) => DISTRIBUTIONS.t.pdf((x - mu) / sigma, nu) / sigma,
    cdf: (x, mu, sigma, nu) => DISTRIBUTIONS.t.cdf((x - mu) / sigma, nu),
    start: (values) => [meanOf(values), deviationOf(values) * 0.8, 5],
  });
  const asStatistic = (settings) =>
    Object.assign(
      {
        group: "stat",
      },
      settings,
    );
  defineDistribution(
    "chi2",
    "Chi-square / Khi bình phương",
    "Chi-square",
    ["nu"],
    "+",
    asStatistic({
      d: [4],
      lo: 0,
      pdf: (value, amount) => DISTRIBUTIONS.gamma.pdf(value, amount / 2, 2),
      cdf: (value, amount) => gammaP(amount / 2, value / 2),
    }),
  );
  defineDistribution(
    "t",
    "Student's t",
    "Student's t",
    ["nu"],
    "+",
    asStatistic({
      d: [5],
      pdf: (amount, value) =>
        exp(
          lgam((value + 1) / 2) -
            lgam(value / 2) -
            log(value * pi) * 0.5 -
            ((value + 1) / 2) * log(1 + (amount * amount) / value),
        ),
      cdf: (value, amount) => {
        const square = value * value;
        if (square < amount) {
          const half = betaI(0.5, amount / 2, square / (amount + square)) * 0.5;
          return value > 0 ? 0.5 + half : 0.5 - half;
        }
        const product = betaI(amount / 2, 0.5, amount / (amount + square)) * 0.5;
        if (value > 0) {
          return 1 - product;
        } else {
          return product;
        }
      },
    }),
  );
  defineDistribution(
    "f",
    "F",
    "F",
    ["d1", "d2"],
    "+ +",
    asStatistic({
      d: [5, 10],
      lo: 0,
      pdf: (value2, value, amount) =>
        value2 > 0
          ? exp(
              (value * log(value * value2) +
                amount * log(amount) -
                (value + amount) * log(value * value2 + amount)) *
                0.5 -
                log(value2) -
                (lgam(value / 2) + lgam(amount / 2) - lgam((value + amount) / 2)),
            )
          : 0,
      cdf: (value, amount, value2) =>
        value > 0 ? betaI(amount / 2, value2 / 2, (amount * value) / (amount * value + value2)) : 0,
    }),
  );
  const poissonMixture = (rate, term) => {
    const upper = Math.ceil(rate + sqrt(rate) * 12 + 30);
    let total = 0;
    for (let step = max(0, floor(rate - sqrt(rate) * 12 - 30)); step <= upper; step++) {
      total += exp(-rate + (step ? step * log(rate) : 0) - lgam(step + 1)) * term(step);
    }
    return total;
  };
  defineDistribution(
    "ncx2",
    "Noncentral chi-square",
    "Noncentral Chi-square",
    ["nu", "delta"],
    "+ +",
    asStatistic({
      d: [4, 2],
      lo: 0,
      pdf: (value, amount, value2) =>
        value > 0
          ? poissonMixture(value2 / 2, (value2) => DISTRIBUTIONS.chi2.pdf(value, amount + value2 * 2))
          : 0,
      cdf: (value, amount, value2) =>
        value > 0
          ? poissonMixture(value2 / 2, (value2) => DISTRIBUTIONS.chi2.cdf(value, amount + value2 * 2))
          : 0,
    }),
  );
  defineDistribution(
    "ncf",
    "Noncentral F",
    "Noncentral F",
    ["d1", "d2", "delta"],
    "+ + +",
    asStatistic({
      d: [5, 10, 2],
      lo: 0,
      pdf: (amount, value, value2, value3) =>
        amount > 0
          ? poissonMixture(
              value3 / 2,
              (value3) =>
                (DISTRIBUTIONS.f.pdf((amount * value) / (value + value3 * 2), value + value3 * 2, value2) *
                  value) /
                (value + value3 * 2),
            )
          : 0,
      cdf: (value, amount, value2, value3) =>
        value > 0
          ? poissonMixture(value3 / 2, (value3) =>
              betaI(amount / 2 + value3, value2 / 2, (amount * value) / (amount * value + value2)),
            )
          : 0,
    }),
  );
  const chiMixture = (degrees, term) => {
    const maximum = max(0, 1 - 9 / sqrt(degrees * 2));
    const ratio = (1 + 9 / sqrt(degrees * 2) + (degrees < 5 ? 3 : 0) - maximum) / 800;
    let total = 0;
    for (let step = 0; step <= 800; step++) {
      const maximumTotal = maximum + step * ratio;
      total +=
        (step === 0 || step === 800 ? 1 : step % 2 ? 4 : 2) *
        (maximumTotal > 0
          ? exp(
              log(2) +
                (degrees / 2) * log(degrees / 2) -
                lgam(degrees / 2) +
                (degrees - 1) * log(maximumTotal) -
                (degrees * maximumTotal * maximumTotal) / 2,
            )
          : 0) *
        term(maximumTotal);
    }
    return (total * ratio) / 3;
  };
  defineDistribution(
    "nct",
    "Noncentral t",
    "Noncentral t",
    ["nu", "delta"],
    "+ r",
    asStatistic({
      d: [8, 1],
      pdf: (value, amount, value2) =>
        chiMixture(amount, (amount) => amount * normalDensity(value * amount - value2)),
      cdf: (value, amount, value2) => chiMixture(amount, (amount) => Phi(value * amount - value2)),
    }),
  );
  const isCount = (value) => value >= 0 && Number.isInteger(value);
  const defineDiscrete = (id, name, keywords, params, kinds, options) => {
    var pdf;
    defineDistribution(
      id,
      name,
      keywords,
      params,
      kinds,
      ((options) =>
        Object.assign(
          {
            group: "discrete",
            discrete: true,
            lo: 0,
          },
          options,
        ))(options),
    );
    DISTRIBUTIONS[id].cdf =
      options.cdf ||
      ((pdf = DISTRIBUTIONS[id].pdf),
      (value, ...values) => {
        let total = 0;
        for (let step = 0; step <= floor(value); step++) {
          total += pdf(step, ...values);
        }
        return min(1, total);
      });
  };
  defineDiscrete("binomial", "Binomial / Nhị thức", "Binomial", ["n", "p"], "+ 01", {
    free: 1,
    d: [10, 0.3],
    ok: allCounts,
    pdf: (x, size, probability) =>
      isCount(x) && x <= size
        ? exp(logCombination(size, x) + x * log(probability) + (size - x) * log(1 - probability))
        : 0,
    fit: (values, fixed) => {
      const maximum = max(...values, 1);
      const fixed2 = Number.isInteger(fixed) && fixed >= maximum ? fixed : maximum;
      return [fixed2, meanOf(values) / fixed2];
    },
  });
  defineDiscrete("bernoulli", "Bernoulli", "Bernoulli", ["p"], "01", {
    d: [0.3],
    ok: (values) => values.every((value) => value === 0 || value === 1),
    pdf: (x, probability) => (x === 0 ? 1 - probability : x === 1 ? probability : 0),
    fit: (values) => [meanOf(values)],
  });
  defineDiscrete("geometric", "Geometric / Hình học", "Geometric", ["p"], "01", {
    d: [0.3],
    ok: allCounts,
    pdf: (x, probability) => (isCount(x) ? probability * pow(1 - probability, x) : 0),
    fit: (values) => [1 / (1 + meanOf(values))],
  });
  defineDiscrete("poisson", "Poisson", "Poisson", ["lambda"], "+", {
    d: [4],
    ok: allCounts,
    pdf: (x, lambda) => (isCount(x) ? exp(x * log(lambda) - lambda - lgam(x + 1)) : 0),
    fit: (values) => [meanOf(values)],
  });
  defineDiscrete("nbin", "Negative binomial / Nhị thức âm", "Negative Binomial", ["R", "p"], "+ 01", {
    d: [3, 0.5],
    ok: allCounts,
    pdf: (x, r, probability) =>
      isCount(x)
        ? exp(lgam(r + x) - lgam(r) - lgam(x + 1) + r * log(probability) + x * log(1 - probability))
        : 0,
    fit: (values) => {
      const average = meanOf(values);
      if (varianceOf(values) <= average) {
        return null;
      }
      const minimizeResult = minimize(
        (values2) => {
          const exponential = exp(values2[0]);
          return -sumOf(
            values.map((value) =>
              log(
                DISTRIBUTIONS.nbin.pdf(value, exponential, exponential / (exponential + average)) || 1e-300,
              ),
            ),
          );
        },
        [log((average * average) / (varianceOf(values) - average))],
      );
      const exponential = exp(minimizeResult.x[0]);
      return [exponential, exponential / (exponential + average)];
    },
  });
  defineDiscrete("hyge", "Hypergeometric / Siêu bội", "Hypergeometric", ["M", "K", "n"], "+ + +", {
    d: [50, 10, 12],
    valid: (population, successes, size) => successes <= population && size <= population,
    pdf: (x, population, successes, size) =>
      isCount(x) && x <= successes && x <= size && size - x <= population - successes
        ? exp(
            logCombination(successes, x) +
              logCombination(population - successes, size - x) -
              logCombination(population, size),
          )
        : 0,
  });
  defineDiscrete("unid", "Uniform (discrete) / Đều rời rạc", "Discrete Uniform", ["N"], "+", {
    d: [6],
    ok: (values) => values.every((value) => value >= 1 && Number.isInteger(value)),
    pdf: (x, highest) => (isCount(x) && x >= 1 && x <= highest ? 1 / highest : 0),
    fit: (values) => [max(...values)],
  });
  const valid = (item, values) =>
    values.length === item.params.length &&
    values.every(
      (value, index) =>
        Number.isFinite(value) &&
        (item.kinds[index] === "r" || (value > 0 && (item.kinds[index] !== "01" || value < 1))),
    ) &&
    (!item.valid || item.valid(...values));
  function bvn(x, y, meanX, meanY, deviationX, deviationY, correlation, isCumulative) {
    const ratio = (x - meanX) / deviationX;
    const ratio2 = (y - meanY) / deviationY;
    const ratio3 =
      (ratio * ratio - correlation * 2 * ratio * ratio2 + ratio2 * ratio2) / (1 - correlation * correlation);
    const product = pi * 2 * deviationX * deviationY * sqrt(1 - correlation * correlation);
    if (isCumulative) {
      return pow(1 + ratio3 / isCumulative, -(isCumulative + 2) / 2) / product;
    } else {
      return exp(-ratio3 / 2) / product;
    }
  }
  const distributionTools = {
    D: DISTRIBUTIONS,
    cumulative: function (id, parameters, highest) {
      const list = [];
      let total = 0;
      for (let step = 0; step <= highest; step++) {
        total += DISTRIBUTIONS[id].pdf(step, ...parameters);
        list.push(min(1, total));
      }
      return list;
    },
    fit: function (values, fixed, value) {
      const distribution = DISTRIBUTIONS[values];
      if (
        !distribution ||
        fixed.length < 3 ||
        (distribution.ok && !distribution.ok(fixed)) ||
        new Set(fixed).size < 2
      ) {
        return null;
      }
      let params = null;
      if (distribution.fit) {
        params = distribution.fit(fixed, value);
      } else if (distribution.start) {
        const startResult = distribution.start(fixed);
        const toNaturalScale = (values) =>
          values.map((value, index) => (distribution.kinds[index] === "+" ? exp(value) : value));
        const minimizeResult = minimize(
          (amount) => {
            const naturalScale = toNaturalScale(amount);
            let value = 0;
            for (const item of fixed) {
              value -= log(distribution.pdf(item, ...naturalScale) || 1e-300);
            }
            if (Number.isFinite(value)) {
              return value;
            } else {
              return 1e300;
            }
          },
          startResult.map((item, index) =>
            distribution.kinds[index] === "+" ? log(max(item, 0.000001)) : item,
          ),
        );
        params = toNaturalScale(minimizeResult.x);
      }
      if (!params || !valid(distribution, params)) {
        return null;
      }
      if (
        ((values === "gev" || values === "gp") && params[0] <= -1) ||
        (values === "gamma3" && params[0] < 1) ||
        (values === "weibull3" && params[1] < 1)
      ) {
        return null;
      }
      const logLik = sumOf(fixed.map((item) => log(distribution.pdf(item, ...params) || 1e-300)));
      const free = distribution.free || params.length;
      return {
        params,
        logLik,
        aic: free * 2 - logLik * 2,
        bic: free * log(fixed.length) - logLik * 2,
      };
    },
    quantile: function (id, probability, parameters) {
      const distribution = DISTRIBUTIONS[id];
      let lo = distribution.lo ?? -1;
      let hi = distribution.hi ?? 1;
      for (
        let step = 0;
        step < 80 && distribution.lo === undefined && distribution.cdf(lo, ...parameters) > probability;
        step++
      ) {
        lo *= 2;
      }
      for (
        let step = 0;
        step < 80 && distribution.hi === undefined && distribution.cdf(hi, ...parameters) < probability;
        step++
      ) {
        hi = hi > 0 ? hi * 2 : 1;
      }
      for (let step = 0; step < 100; step++) {
        const ratio = (lo + hi) / 2;
        if (distribution.cdf(ratio, ...parameters) < probability) {
          lo = ratio;
        } else {
          hi = ratio;
        }
      }
      return (lo + hi) / 2;
    },
    valid,
    ecdf: function (values) {
      const sorted = values.slice().sort((first, second) => first - second);
      return {
        x: sorted,
        F: sorted.map((item, index) => (index + 1) / sorted.length),
      };
    },
    kde: function (values, points = 200) {
      const sorted = values.slice().sort((first, second) => first - second);
      const sortedCount = sorted.length;
      const medianOf = (values) =>
        values.length % 2
          ? values[(values.length - 1) / 2]
          : (values[values.length / 2 - 1] + values[values.length / 2]) / 2;
      const median = medianOf(sorted);
      const statistic =
        (medianOf(sorted.map((value) => abs(value - median)).sort((first, second) => first - second)) /
          0.6745 ||
          deviationOf(sorted) ||
          1) * pow(4 / (sortedCount * 3), 0.2);
      const difference = sorted[0] - statistic * 3;
      const total = sorted[sortedCount - 1] + statistic * 3;
      const x = Array.from(
        {
          length: points,
        },
        (item, index) => difference + ((total - difference) * index) / (points - 1),
      );
      return {
        x,
        y: x.map(
          (value) =>
            sumOf(sorted.map((amount) => normalDensity((value - amount) / statistic))) /
            (sortedCount * statistic),
        ),
        h: statistic,
      };
    },
    gmm: function (values, componentCount) {
      const sorted = values.slice().sort((first, second) => first - second);
      const valueCount = values.length;
      if (valueCount < componentCount * 3) {
        return null;
      }
      let list = Array.from(
        {
          length: componentCount,
        },
        (item, index) => ({
          w: 1 / componentCount,
          mu: sorted[floor(((index + 0.5) * valueCount) / componentCount)],
          sigma: deviationOf(values) / componentCount,
        }),
      );
      const product = deviationOf(values) * 0.01;
      for (let step = 0; step < 500; step++) {
        const mapped = values.map((value) => {
          const ratios = list.map(
            (item) => (item.w * normalDensity((value - item.mu) / item.sigma)) / item.sigma,
          );
          const total = sumOf(ratios) || 1e-300;
          return ratios.map((ratio) => ratio / total);
        });
        list = list.map((item, index) => {
          const total = sumOf(mapped.map((row) => row[index])) || 1e-12;
          const ratio = sumOf(values.map((value, position) => mapped[position][index] * value)) / total;
          return {
            w: total / valueCount,
            mu: ratio,
            sigma: max(
              product,
              sqrt(
                sumOf(values.map((value, position) => mapped[position][index] * (value - ratio) ** 2)) /
                  total,
              ),
            ),
          };
        });
      }
      return list.sort((first, second) => first.mu - second.mu);
    },
    bvn,
    copula: function (family, u, v, correlation, degrees = 4) {
      if (family === "gaussian" || family === "t") {
        const standardQuantile = (amount) => {
          const standardCdf = (value) => (family === "t" ? DISTRIBUTIONS.t.cdf(value, degrees) : Phi(value));
          let number = -50;
          let value = 50;
          for (let step = 0; step < 70; step++) {
            const ratio = (number + value) / 2;
            if (standardCdf(ratio) < amount) {
              number = ratio;
            } else {
              value = ratio;
            }
          }
          return (number + value) / 2;
        };
        const standardQuantileResult = standardQuantile(u);
        const standardQuantileResult2 = standardQuantile(v);
        if (family === "t") {
          return (
            bvn(standardQuantileResult, standardQuantileResult2, 0, 0, 1, 1, correlation, degrees) /
            (DISTRIBUTIONS.t.pdf(standardQuantileResult, degrees) *
              DISTRIBUTIONS.t.pdf(standardQuantileResult2, degrees))
          );
        } else {
          return (
            bvn(standardQuantileResult, standardQuantileResult2, 0, 0, 1, 1, correlation) /
            (normalDensity(standardQuantileResult) * normalDensity(standardQuantileResult2))
          );
        }
      }
      if (family === "clayton") {
        return (
          (1 + correlation) *
          pow(u * v, -correlation - 1) *
          pow(pow(u, -correlation) + pow(v, -correlation) - 1, -2 - 1 / correlation)
        );
      }
      if (family === "frank") {
        const exponentialTerm = (exponentialTerm) => exp(-correlation * exponentialTerm) - 1;
        return (
          (-correlation * exponentialTerm(1) * (1 + exponentialTerm(u + v))) /
          (exponentialTerm(u) * exponentialTerm(v) + exponentialTerm(1)) ** 2
        );
      }
      const logarithm = -log(u);
      const logarithm2 = -log(v);
      const total = pow(logarithm, correlation) + pow(logarithm2, correlation);
      return (
        ((exp(-pow(total, 1 / correlation)) * pow(logarithm * logarithm2, correlation - 1)) / (u * v)) *
        pow(total, 2 / correlation - 2) *
        (1 + (correlation - 1) * pow(total, -1 / correlation))
      );
    },
    lgam,
    gammaP,
    betaI,
    Phi,
  };
  if (typeof module != "undefined" && module.exports) {
    module.exports = distributionTools;
  } else {
    self.Dist = distributionTools;
  }
})(typeof self != "undefined" ? self : this);
