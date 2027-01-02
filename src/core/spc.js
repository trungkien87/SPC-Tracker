/* SPC formulas: control limits, run rules, capability, reliability, sampling plans. Exposes Spc. No DOM access. */
(function (self) {
  "use strict";

  const sumOf = (values) => values.reduce((total, sumOf) => total + sumOf, 0);
  const meanOf = (values) => Linear.moments(values).mean;
  const deviationOf = (values) => {
    const average = meanOf(values);
    return Math.sqrt(sumOf(values.map((value) => (value - average) ** 2)) / (values.length - 1));
  };
  /* Mean and standard deviation of the range of n standard normal values. d2 has the 3 decimals of the printed
     tables, as σ = R̄/d2 is checked by hand with them. d3 is not printed beside it, so it has 5: D3 = 1 − 3·d3/d2
     and D4 = 1 + 3·d3/d2 then round to the printed values for every size (with 3 decimals D4 of 2 was 3.269). */
  const D2_FACTORS = [0, 0, 1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078];
  const D3_FACTORS = [0, 0, 0.8525, 0.88837, 0.87981, 0.86408, 0.84804, 0.83321, 0.81983, 0.80783, 0.79705];
  function logGamma(x) {
    x -= 1;
    let total = 0.9999999999998099;
    [
      676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905,
      -0.13857109526572012, 0.000009984369578019572, 1.5056327351493116e-7,
    ].forEach((item, index) => (total += item / (x + index + 1)));
    const xTotal = x + 7.5;
    return Math.log(Math.PI * 2) * 0.5 + (x + 0.5) * Math.log(xTotal) - xTotal + Math.log(total);
  }
  const c4Factor = (size) =>
    Math.sqrt(2 / (size - 1)) * Math.exp(logGamma(size / 2) - logGamma((size - 1) / 2));
  const pointsBeyond = (scores, limit, needed, span) => (value) =>
    [1, -1].some(
      (item) =>
        item * scores[value] > limit &&
        scores.slice(Math.max(0, value + 1 - span), value + 1).filter((value) => item * value > limit)
          .length >= needed,
    );
  const RUN_RULES = {
    beyond: (scores) => (index) => Math.abs(scores[index]) > 3,
    nine: (scores) => pointsBeyond(scores, 0, 9, 9),
    eight: (scores) => pointsBeyond(scores, 0, 8, 8),
    trend: (scores, values) => (value) =>
      value >= 5 &&
      [1, -1].some((item) =>
        [0, 1, 2, 3, 4].every((entry) => item * (values[value - entry] - values[value - entry - 1]) > 0),
      ),
    seven: (scores) => pointsBeyond(scores, 0, 7, 7),
    trend7: (scores, values) => (value) =>
      value >= 6 &&
      [1, -1].some((item) =>
        [0, 1, 2, 3, 4, 5].every((entry) => item * (values[value - entry] - values[value - entry - 1]) > 0),
      ),
    alternate: (scores, values) => (value) =>
      value >= 13 &&
      Array.from(
        {
          length: 12,
        },
        (item, index) =>
          (values[value - index] - values[value - index - 1]) *
          (values[value - index - 1] - values[value - index - 2]),
      ).every((value) => value < 0),
    twoOfThree: (scores) => pointsBeyond(scores, 2, 2, 3),
    fourOfFive: (scores) => pointsBeyond(scores, 1, 4, 5),
    within: (values) => (value) =>
      value >= 14 && values.slice(value - 14, value + 1).every((item) => Math.abs(item) < 1),
    outside: (scores) => (value) =>
      value >= 7 && scores.slice(value - 7, value + 1).every((item) => Math.abs(item) > 1),
  };
  const SETS = {
    basic: ["beyond", "eight"],
    seven: ["beyond", "seven", "trend7"],
    we: ["beyond", "twoOfThree", "fourOfFive", "eight"],
    nelson: ["beyond", "nine", "trend", "alternate", "twoOfThree", "fourOfFive", "within", "outside"],
  };
  /* normal distribution to full double precision: a series in the middle, a continued fraction in the tails */
  function normCdf(z) {
    if (Number.isNaN(z)) {
      return NaN;
    }
    const distance = Math.abs(z);
    const density = Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
    if (distance < 3) {
      let term = z;
      let total = z;
      for (let step = 3; Math.abs(term) > 1e-17 * Math.abs(total); step += 2) {
        term *= (z * z) / step;
        total += term;
      }
      return 0.5 + density * total;
    }
    let fraction = distance;
    for (let step = 120; step > 0; step--) {
      fraction = distance + step / fraction;
    }
    return z > 0 ? 1 - density / fraction : density / fraction;
  }
  function normInvStart(probability) {
    const items = [
      -39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716,
      2.506628277459239,
    ];
    const items3 = [
      -54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572,
    ];
    const items2 = [
      -0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968,
      2.938163982698783,
    ];
    const items4 = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const rationalApproximation = (probability) =>
      (((((items2[0] * probability + items2[1]) * probability + items2[2]) * probability + items2[3]) *
        probability +
        items2[4]) *
        probability +
        items2[5]) /
      ((((items4[0] * probability + items4[1]) * probability + items4[2]) * probability + items4[3]) *
        probability +
        1);
    if (probability < 0.02425) {
      return rationalApproximation(Math.sqrt(Math.log(probability) * -2));
    }
    if (probability > 0.97575) {
      return -rationalApproximation(Math.sqrt(Math.log(1 - probability) * -2));
    }
    const difference = probability - 0.5;
    const product = difference * difference;
    return (
      ((((((items[0] * product + items[1]) * product + items[2]) * product + items[3]) * product + items[4]) *
        product +
        items[5]) *
        difference) /
      (((((items3[0] * product + items3[1]) * product + items3[2]) * product + items3[3]) * product +
        items3[4]) *
        product +
        1)
    );
  }
  /* the rational start is good to 9 digits; one step of Halley on the exact distribution gives the rest */
  function normInv(probability) {
    if (!(probability > 0 && probability < 1)) {
      return normInvStart(probability);
    }
    if (probability > 0.5) {
      return -normInv(1 - probability);
    }
    const start = normInvStart(probability);
    const error = (normCdf(start) - probability) * Math.sqrt(2 * Math.PI) * Math.exp((start * start) / 2);
    return start - error / (1 + (start * error) / 2);
  }
  const boxCoxValue = (value, lambda) =>
    Math.abs(lambda) < 1e-9 ? Math.log(value) : (Math.pow(value, lambda) - 1) / lambda;
  const spcTools = {
    boxcox: function (values) {
      const valueCount = values.length;
      if (valueCount < 8 || values.some((value) => !(value > 0)) || !(deviationOf(values) > 0)) {
        return null;
      }
      const total = sumOf(values.map(Math.log));
      const boxCoxLikelihood = (value) => {
        const boxCoxValueResults = values.map((amount) => boxCoxValue(amount, value));
        const average = meanOf(boxCoxValueResults);
        return (
          (-valueCount / 2) *
            Math.log(
              sumOf(boxCoxValueResults.map((boxCoxValueResult) => (boxCoxValueResult - average) ** 2)) /
                valueCount,
            ) +
          (value - 1) * total
        );
      };
      let number = -5;
      let value = 5;
      for (let step = 0; step < 100; step++) {
        const total = number + (value - number) / 3;
        const difference = value - (value - number) / 3;
        if (boxCoxLikelihood(total) < boxCoxLikelihood(difference)) {
          number = total;
        } else {
          value = difference;
        }
      }
      const lambda = (number + value) / 2;
      return {
        lambda,
        y: values.map((value) => boxCoxValue(value, lambda)),
        at: (value) => boxCoxValue(value, lambda),
        atLimit: Math.abs(lambda) > 4.99,
      };
    },
    c4: c4Factor,
    d2: (size) => D2_FACTORS[size],
    d3: (size) => D3_FACTORS[size],
    SETS,
    checkRules: function (values, center, sigma, ruleSet) {
      if (!(sigma > 0)) {
        return [];
      }
      const ratios = values.map((value) => (value - center) / sigma);
      /* "custom:1,3" picks single Nelson rules and keeps their usual numbers */
      const picked = /^custom:/.test(ruleSet) ? ruleSet.slice(7).split(",").map(Number) : null;
      const mapped = SETS[picked ? "nelson" : ruleSet].map((item, index) =>
        picked && !picked.includes(index + 1) ? () => false : RUN_RULES[item](ratios, values),
      );
      return values
        .map((value, index) => ({
          i: index,
          rules: mapped.map((callback, position) => (callback(index) ? position + 1 : 0)).filter(Boolean),
        }))
        .filter((record) => record.rules.length);
    },
    xbar: function (values, size, method, baseCount) {
      if (!Number.isInteger(size) || size < 2 || (method === "R" && size > 10) || size > 100) {
        return null;
      }
      const count = Math.floor(values.length / size);
      if (count < 2) {
        return null;
      }
      const list = Array.from(
        {
          length: count,
        },
        (item, index) => values.slice(index * size, (index + 1) * size),
      );
      const means = list.map(meanOf);
      const spreads = list.map((row) =>
        method === "R" ? Math.max(...row) - Math.min(...row) : deviationOf(row),
      );
      const base = baseCount >= 2 && baseCount < count ? baseCount : count;
      const center = meanOf(means.slice(0, base));
      const sBar = meanOf(spreads.slice(0, base));
      const d2Factor = method === "R" ? D2_FACTORS[size] : c4Factor(size);
      const sigma = sBar / d2Factor;
      const ratio =
        method === "R"
          ? (D3_FACTORS[size] * 3) / D2_FACTORS[size]
          : (Math.sqrt(1 - d2Factor * d2Factor) * 3) / d2Factor;
      return {
        n: size,
        count,
        used: count * size,
        means,
        spreads,
        center,
        sigma,
        se: sigma / Math.sqrt(size),
        ucl: center + (sigma * 3) / Math.sqrt(size),
        lcl: center - (sigma * 3) / Math.sqrt(size),
        sBar,
        sUcl: (1 + ratio) * sBar,
        sLcl: Math.max(0, 1 - ratio) * sBar,
        base,
      };
    },
    attribute: function (type, counts, sizes, baseCount) {
      const condition = type !== "c";
      if (counts.length < 2 || counts.some((count) => !(count >= 0))) {
        return null;
      }
      if (condition && (!sizes || sizes.some((size) => !(size > 0)))) {
        return null;
      }
      if ((type === "p" || type === "np") && counts.some((count, index) => count > sizes[index])) {
        return null;
      }
      if (type === "np" && sizes.some((size) => size !== sizes[0])) {
        return null;
      }
      const total = sumOf(counts);
      const ratio = type === "c" ? total / counts.length : total / sumOf(sizes);
      let sigmaZ = null;
      if ((type === "p" || type === "u") && ratio > 0 && (type !== "p" || !(ratio >= 1))) {
        const ratios = counts.map(
          (count, index) =>
            (count / sizes[index] - ratio) /
            Math.sqrt((type === "p" ? ratio * (1 - ratio) : ratio) / sizes[index]),
        );
        sigmaZ =
          sumOf(ratios.slice(1).map((value, index) => Math.abs(value - ratios[index]))) /
          (ratios.length - 1) /
          1.128;
      }
      const sigmaZ2 = baseCount && sigmaZ > 0 ? sigmaZ : 1;
      const points = counts.map((count, index) => {
        const size = condition ? sizes[index] : 1;
        const value = type === "p" || type === "u" ? count / size : count;
        const product = type === "np" ? size * ratio : ratio;
        const product2 =
          type === "p"
            ? sigmaZ2 * Math.sqrt((ratio * (1 - ratio)) / size)
            : type === "u"
              ? sigmaZ2 * Math.sqrt(ratio / size)
              : type === "np"
                ? Math.sqrt(size * ratio * (1 - ratio))
                : Math.sqrt(ratio);
        return {
          value,
          cl: product,
          ucl:
            type === "p"
              ? Math.min(1, product + product2 * 3)
              : type === "np"
                ? Math.min(size, product + product2 * 3)
                : product + product2 * 3,
          lcl: Math.max(0, product - product2 * 3),
        };
      });
      return {
        points,
        sigmaZ,
        center: points[0].cl,
        out: points
          .map((point, index) => (point.value > point.ucl || point.value < point.lcl ? index : -1))
          .filter((index) => index >= 0),
      };
    },
    accel: function (model, useStress, testStress, constants) {
      const arrheniusFactor = (useStress, testStress) =>
        Math.exp(constants.ea * 11604.518 * (1 / (useStress + 273.15) - 1 / (testStress + 273.15)));
      if (model === "arr") {
        return arrheniusFactor(useStress, testStress);
      } else if (model === "peck") {
        return arrheniusFactor(useStress, testStress) * (constants.rhTest / constants.rhUse) ** constants.n;
      } else {
        return (testStress / useStress) ** constants.n;
      }
    },
    ewma: function (values, center, sigma, lambda, limitWidth) {
      let center2 = center;
      return values.map((value, index) => {
        center2 = lambda * value + (1 - lambda) * center2;
        const product =
          limitWidth * sigma * Math.sqrt((lambda / (2 - lambda)) * (1 - (1 - lambda) ** ((index + 1) * 2)));
        return {
          value: center2,
          cl: center,
          ucl: center + product,
          lcl: center - product,
        };
      });
    },
    movingAverage: function (values, center, sigma, window) {
      return values.map((value, index) => {
        const part = values.slice(Math.max(0, index - window + 1), index + 1);
        const ratio = (sigma * 3) / Math.sqrt(part.length);
        return {
          value: meanOf(part),
          cl: center,
          ucl: center + ratio,
          lcl: center - ratio,
        };
      });
    },
    cusum: function (values, target, sigma, limitWidth, slack) {
      let upper = 0;
      let lower = 0;
      const slackProduct = slack * sigma;
      const product = limitWidth * sigma;
      return values.map((value) => {
        upper = Math.max(0, upper + value - target - product);
        lower = Math.max(0, lower + target - product - value);
        return {
          hi: upper,
          lo: lower,
          H: slackProduct,
        };
      });
    },
    normCdf,
    normInv,
    andersonDarling: function (values) {
      const valueCount = values.length;
      const deviation = valueCount > 1 ? deviationOf(values) : 0;
      if (valueCount < 8 || !(deviation > 0)) {
        return null;
      }
      const average = meanOf(values);
      const minimums = values
        .slice()
        .sort((first, second) => first - second)
        .map((value) => Math.min(0.999999999999999, Math.max(1e-15, normCdf((value - average) / deviation))));
      const difference =
        -valueCount -
        sumOf(
          minimums.map(
            (minimum, index) =>
              (index * 2 + 1) * (Math.log(minimum) + Math.log(1 - minimums[valueCount - 1 - index])),
          ),
        ) /
          valueCount;
      const product = difference * (1 + 0.75 / valueCount + 2.25 / (valueCount * valueCount));
      const exponential =
        product >= 13
          ? 0
          : product >= 0.6
            ? Math.exp(1.2937 - product * 5.709 + product * 0.0186 * product)
            : product > 0.34
              ? Math.exp(0.9177 - product * 4.279 - product * 1.38 * product)
              : product > 0.2
                ? 1 - Math.exp(product * 42.796 - 8.318 - product * 59.938 * product)
                : 1 - Math.exp(product * 101.14 - 13.436 - product * 223.73 * product);
      return {
        a2: difference,
        p: Math.min(1, Math.max(0, exponential)),
      };
    },
    qq: function (values) {
      const sorted = values.slice().sort((first, second) => first - second);
      const sortedCount = sorted.length;
      return {
        x: sorted,
        z: sorted.map((item, index) => normInv((index + 0.625) / (sortedCount + 0.25))),
        mean: meanOf(sorted),
        sd: deviationOf(sorted),
      };
    },
    ppm: (mean, sigma, lsl, usl) =>
      sigma > 0
        ? ((lsl === null ? 0 : normCdf((lsl - mean) / sigma)) +
            (usl === null ? 0 : normCdf((mean - usl) / sigma))) *
          1000000
        : null,
    /* a p-value as it is shown, and after the letter p */
    pText: (p) => (p < 0.001 ? "< 0.001" : p.toFixed(3)),
    pEquals: (p) => (p < 0.001 ? "< 0.001" : "= " + p.toFixed(3)),
    /* Bissell: the mean has all values, the deviation only its own degrees of freedom. They are count − 1 for the
       overall deviation and fewer for σ within subgroups, see withinDf. */
    cpkInterval: (cpk, count, degrees = count - 1) => {
      const product = Math.sqrt(1 / (count * 9) + (cpk * cpk) / (degrees * 2)) * 1.959963984540054;
      return [cpk - product, cpk + product];
    },
    /* Degrees of freedom of σ within subgroups. Pooled: n − 1 for each subgroup. R̄/d2: those of a χ² variable with
       the same relative variance. Moving range: neighbours share a value, so 0.605 for each step (large samples). */
    withinDf: (count, size, method) => {
      if (size < 2) return (count - 1) * 0.605;
      const groups = Math.floor(count / size);
      return method === "rbar"
        ? (groups * D2_FACTORS[size] ** 2) / (2 * D3_FACTORS[size] ** 2)
        : groups * (size - 1);
    },
    coarse: (values, lsl, usl) => {
      if (values.length < 20 || lsl === null || usl === null) {
        return null;
      }
      const sortedItems = [...new Set(values)].sort((first, second) => first - second);
      const minimum = Math.min(...sortedItems.slice(1).map((value, index) => value - sortedItems[index]));
      const ratio = minimum / (usl - lsl);
      if (!(ratio > 0.1001) || !Number.isFinite(ratio)) {
        return null;
      }
      const text = String(Number(minimum.toPrecision(3)));
      return [
        `Readings move in steps of ${text}, coarser than 1/10 of the tolerance: spread is hidden and Cp/Cpk can look better or worse than reality. Use a finer gage and check Gage R&R first.`,
        `Số đo nhảy theo bước ${text}, thô hơn 1/10 dung sai: độ phân tán bị che nên Cp/Cpk có thể đẹp hoặc xấu hơn thực tế. Nên dùng thiết bị đo mịn hơn và kiểm Gage R&R trước.`,
      ];
    },
    pooledSigma: function (values, size) {
      const lower = Math.floor(values.length / size);
      if (size < 2 || lower < 2) {
        return null;
      }
      let total = 0;
      for (let step = 0; step < lower; step++) {
        const part = values.slice(step * size, (step + 1) * size);
        const average = meanOf(part);
        total += sumOf(part.map((value) => (value - average) ** 2));
      }
      const product = lower * (size - 1);
      return Math.sqrt(total / product) / c4Factor(product + 1);
    },
    shortrun: function (parts2, targets, sigmas) {
      const map = new Map();
      const run = [];
      parts2.forEach((part, index) => {
        run.push(index && parts2[index - 1].part === part.part ? run[index - 1] : index);
        if (!map.has(part.part)) {
          map.set(part.part, {
            part: part.part,
            x: [],
            mr: [],
            target: part.target ?? null,
          });
        }
        const entry = map.get(part.part);
        entry.x.push(part.x);
        if (run[index] !== index) {
          entry.mr.push(Math.abs(part.x - parts2[index - 1].x));
        }
      });
      const parts = [...map.values()];
      const lines = parts.flatMap((part) => part.mr);
      parts.forEach((part) => {
        part.n = part.x.length;
        part.center = part.target ?? meanOf(part.x);
        part.own = part.mr.length ? meanOf(part.mr) / 1.128 : null;
      });
      const text = targets === "dnom" ? "pooled" : sigmas;
      const ratio = lines.length ? meanOf(lines) / 1.128 : null;
      const lines2 = parts
        .filter((part) => part.center !== 0)
        .flatMap((validPart) => validPart.mr.map((value) => value / Math.abs(validPart.center)));
      parts.forEach((part) => {
        part.sigma =
          text === "part"
            ? part.own
            : text === "relative"
              ? lines2.length
                ? (meanOf(lines2) / 1.128) * Math.abs(part.center)
                : null
              : ratio;
      });
      const bad = parts
        .filter((part) => !(part.sigma > 0) || !Number.isFinite(part.sigma))
        .map((validPart) => validPart.part);
      if (bad.length) {
        return {
          bad,
        };
      }
      const differences = parts2.map((part) => part.x - map.get(part.part).center);
      const condition = targets === "zmr";
      const value = condition
        ? parts2.map((part, index) => differences[index] / map.get(part.part).sigma)
        : differences;
      const magnitudes = value.map((amount, index) =>
        run[index] === index ? null : Math.abs(amount - value[index - 1]),
      );
      const sigma = condition ? 1 : ratio;
      const average = condition ? 0 : meanOf(differences);
      const center = Math.abs(average) < sigma * 1e-9 ? 0 : average;
      return {
        value,
        mr: magnitudes,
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
    weibull: function (times, failed) {
      const timeCount = times.length;
      const validFailedCount = failed.filter(Boolean).length;
      if (
        validFailedCount < 2 ||
        times.some((time) => !(time > 0)) ||
        new Set(times.filter((time, index) => failed[index])).size < 2
      ) {
        return null;
      }
      const maximum = Math.max(...times);
      const logarithms = times.map((time) => Math.log(time / maximum));
      const ratio3 =
        logarithms.reduce((total, logarithm, index) => total + (failed[index] ? logarithm : 0), 0) /
        validFailedCount;
      const shapeEquation = (value) => {
        let total = 0;
        let total2 = 0;
        for (const logarithm of logarithms) {
          const exponential = Math.exp(value * logarithm);
          total += exponential;
          total2 += exponential * logarithm;
        }
        return total2 / total - 1 / value - ratio3;
      };
      let value2 = 0.001;
      let value = 1;
      while (shapeEquation(value) < 0 && value < 1000000) {
        value *= 2;
      }
      for (let step = 0; step < 200; step++) {
        const ratio = (value2 + value) / 2;
        if (shapeEquation(ratio) < 0) {
          value2 = ratio;
        } else {
          value = ratio;
        }
      }
      const beta = (value2 + value) / 2;
      const eta =
        maximum *
        Math.pow(
          logarithms.reduce((total, logarithm) => total + Math.exp(beta * logarithm), 0) / validFailedCount,
          1 / beta,
        );
      let total = 0;
      let total2 = 0;
      let total4 = 0;
      for (const time of times) {
        const product = beta * Math.log(time / eta);
        const exponential = Math.exp(product);
        total += exponential;
        total2 += exponential * product;
        total4 += exponential * product * product;
      }
      let total5 = 0;
      times.forEach((time, index) => {
        if (failed[index]) {
          total5 += beta * Math.log(time / eta);
        }
      });
      const product2 = beta * beta * total;
      const product = beta * (validFailedCount - total - total2);
      const total6 = total2 - total5 + total4;
      const difference = product2 * total6 - product * product;
      const ratio = total6 / difference;
      const ratio2 = product2 / difference;
      const ratio4 = -product / difference;
      const value3 = 1.959963984540054;
      const lifeInterval = (value, amount) => [
        value * Math.exp(-value3 * Math.sqrt(amount)),
        value * Math.exp(value3 * Math.sqrt(amount)),
      ];
      const life = (share) => eta * Math.pow(-Math.log(1 - share), 1 / beta);
      const sortedItems = times
        .map((time, index) => [time, failed[index]])
        .sort((first, second) => first[0] - second[0] || second[1] - first[1]);
      const points = [];
      let total3 = 0;
      sortedItems.forEach(([part, part2], index) => {
        if (part2) {
          total3 += (timeCount + 1 - total3) / (1 + timeCount - index);
          points.push({
            t: part,
            F: (total3 - 0.3) / (timeCount + 0.4),
          });
        }
      });
      return {
        n: timeCount,
        r: validFailedCount,
        beta,
        eta,
        betaRange: lifeInterval(beta, ratio2),
        etaRange: lifeInterval(eta, ratio),
        life,
        lifeRange: (share) => {
          const logarithmRatio = -Math.log(-Math.log(1 - share)) / beta;
          return lifeInterval(
            life(share),
            ratio + logarithmRatio * logarithmRatio * ratio2 + logarithmRatio * 2 * ratio4,
          );
        },
        mttf: eta * Math.exp(logGamma(1 + 1 / beta)),
        points,
      };
    },
    weibullExtra: function (times, failed, fit) {
      const items = fit.points.map((point) => [Math.log(-Math.log(1 - point.F)), Math.log(point.t)]);
      const ratio = sumOf(items.map((item) => item[0])) / items.length;
      const ratio2 = sumOf(items.map((item) => item[1])) / items.length;
      const total = sumOf(items.map((item) => (item[0] - ratio) ** 2));
      const ratio3 = sumOf(items.map((item) => (item[0] - ratio) * (item[1] - ratio2))) / total;
      const logLik = sumOf(
        times.map((time, index) => {
          const product = fit.beta * Math.log(time / fit.eta);
          return (failed[index] ? Math.log(fit.beta / time) + product : 0) - Math.exp(product);
        }),
      );
      return {
        rr: {
          beta: 1 / ratio3,
          eta: Math.exp(ratio2 - ratio3 * ratio),
        },
        logLik,
        aic: 4 - logLik * 2,
      };
    },
    lognormal: function (times, failed, confidence) {
      const timeCount = times.length;
      const validFailedCount = failed.filter(Boolean).length;
      const mapped = times.map(Math.log);
      const kept = mapped.filter((item, index) => failed[index]);
      if (
        validFailedCount < 2 ||
        times.some((time) => !(time > 0)) ||
        new Set(kept).size < 2 ||
        (confidence &&
          (validFailedCount < 3 || new Set(confidence.filter((item, index) => failed[index])).size < 2))
      ) {
        return null;
      }
      const ratio3 = confidence ? sumOf(confidence) / timeCount : 0;
      const root = confidence
        ? Math.sqrt(sumOf(confidence.map((value) => (value - ratio3) ** 2)) / timeCount)
        : 1;
      const ratios = confidence ? confidence.map((value) => (value - ratio3) / root) : mapped.map(() => 0);
      const normalSurvival = (value) => normCdf(-value);
      const normalHazard = (value) =>
        value > 25
          ? value + 1 / value
          : ((value) => Math.exp((-value * value) / 2) / Math.sqrt(Math.PI * 2))(value) /
            normalSurvival(value);
      /** @param {number[]} estimates */
      const logLikelihood = ([amount, value2, value]) => {
        const exponential = Math.exp(value);
        return sumOf(
          mapped.map((value3, index) => {
            const ratio = (value3 - amount - value2 * ratios[index]) / exponential;
            if (failed[index]) {
              return (-ratio * ratio) / 2 - value - 0.9189385332046727 - value3;
            } else {
              return ((ratio) =>
                ratio > 25
                  ? (-ratio * ratio) / 2 - Math.log(ratio * Math.sqrt(Math.PI * 2))
                  : Math.log(normalSurvival(ratio)))(ratio);
            }
          }),
        );
      };
      let ratio2 = sumOf(mapped) / timeCount;
      let ratio = confidence ? sumOf(mapped.map((value, index) => value * ratios[index])) / timeCount : 0;
      let maximum = Math.max(
        0.000001,
        Math.sqrt(
          sumOf(mapped.map((value, index) => (value - ratio2 - ratio * ratios[index]) ** 2)) / timeCount,
        ),
      );
      for (let step = 0; step < 50000; step++) {
        const list = [];
        const list2 = [];
        mapped.forEach((value, index) => {
          if (failed[index]) {
            list.push(value);
            list2.push(0);
            return;
          }
          const total = ratio2 + ratio * ratios[index];
          const ratio3 = (value - total) / maximum;
          const normalHazardResult = normalHazard(ratio3);
          list.push(total + maximum * normalHazardResult);
          list2.push(
            Math.max(
              0,
              maximum * maximum * (1 + ratio3 * normalHazardResult - normalHazardResult * normalHazardResult),
            ),
          );
        });
        const ratio3 = sumOf(list) / timeCount;
        const ratio4 = confidence ? sumOf(list.map((value, index) => value * ratios[index])) / timeCount : 0;
        const root = Math.sqrt(
          sumOf(list.map((value, index) => (value - ratio3 - ratio4 * ratios[index]) ** 2 + list2[index])) /
            timeCount,
        );
        if (!(root > 1e-9)) {
          return null;
        }
        const total = Math.abs(ratio3 - ratio2) + Math.abs(ratio4 - ratio) + Math.abs(root - maximum);
        ratio2 = ratio3;
        ratio = ratio4;
        maximum = root;
        if (total < (1 + Math.abs(ratio2)) * 1e-13) {
          break;
        }
      }
      const items3 = [ratio2, ratio, Math.log(maximum)];
      const items2 = confidence ? [0, 1, 2] : [0, 2];
      const product = Math.max(0.001, Math.min(1, maximum)) * 0.001;
      const items = [product, product, 0.001];
      const shiftedLikelihood = (item, entry, item2, item3) => {
        const part = items3.slice();
        part[item] += entry;
        part[item2] += item3;
        return logLikelihood(part);
      };
      const values = (function (ratios) {
        const ratioCount = ratios.length;
        const items = ratios.map((ratio, index) => [
          ...ratio,
          ...ratio.map((item, position) => (index === position ? 1 : 0)),
        ]);
        for (let index = 0; index < ratioCount; index++) {
          let index2 = index;
          for (let index3 = index + 1; index3 < ratioCount; index3++) {
            if (Math.abs(items[index3][index]) > Math.abs(items[index2][index])) {
              index2 = index3;
            }
          }
          if (!(Math.abs(items[index2][index]) > 1e-12)) {
            return null;
          }
          [items[index], items[index2]] = [items[index2], items[index]];
          const itemEntry = items[index][index];
          items[index] = items[index].map((value) => value / itemEntry);
          for (let index2 = 0; index2 < ratioCount; index2++) {
            if (index2 !== index) {
              const itemEntry = items[index2][index];
              items[index2] = items[index2].map(
                (value, position) => value - itemEntry * items[index][position],
              );
            }
          }
        }
        return items.map((item) => item.slice(ratioCount));
      })(
        items2.map((item) =>
          items2.map(
            (entry) =>
              -(
                shiftedLikelihood(item, items[item], entry, items[entry]) -
                shiftedLikelihood(item, items[item], entry, -items[entry]) -
                shiftedLikelihood(item, -items[item], entry, items[entry]) +
                shiftedLikelihood(item, -items[item], entry, -items[entry])
              ) /
              (items[item] * 4 * items[entry]),
          ),
        ),
      );
      const logLik = logLikelihood(items3);
      const value = 1.959963984540054;
      const root2 = values ? Math.sqrt(values[items2.length - 1][items2.length - 1]) : NaN;
      const root3 = confidence && values ? Math.sqrt(values[1][1]) : NaN;
      return {
        n: timeCount,
        r: validFailedCount,
        mu: ratio2,
        sigma: maximum,
        sigmaRange: [maximum * Math.exp(-value * root2), maximum * Math.exp(value * root2)],
        slope: ratio / root,
        slopeRange: [(ratio - value * root3) / root, (ratio + value * root3) / root],
        logLik,
        aic: items2.length * 2 - logLik * 2,
        lifeAt: (stress, share) => {
          const quantile = normInv(share);
          const items = confidence
            ? [1, (stress - ratio3) / root, quantile * maximum]
            : [1, quantile * maximum];
          const root2 = values
            ? Math.sqrt(
                Math.max(
                  0,
                  sumOf(
                    items.map(
                      (item, index) =>
                        item * sumOf(items.map((item, position) => item * values[index][position])),
                    ),
                  ),
                ),
              )
            : NaN;
          const total = ratio2 + ratio * (confidence ? (stress - ratio3) / root : 0) + quantile * maximum;
          return {
            life: Math.exp(total),
            range: [Math.exp(total - value * root2), Math.exp(total + value * root2)],
          };
        },
      };
    },
  };
  const binomialCdf = (accepted, size, probability) => {
    if (probability >= 1) {
      return 1;
    }
    if (probability <= 0) {
      if (size >= accepted) {
        return 1;
      } else {
        return 0;
      }
    }
    let product = accepted * Math.log(probability);
    let total = 0;
    for (let step = 0; step <= size && step <= accepted; step++) {
      total += Math.exp(product);
      product += Math.log((accepted - step) / (step + 1)) + Math.log((1 - probability) / probability);
    }
    return Math.min(1, total);
  };
  spcTools.demoSize = function (reliability, confidence, allowedFailures2, lifeRatio, shape) {
    const power = Math.pow(reliability, Math.pow(lifeRatio, shape));
    const acceptsGoodLots = (value) => binomialCdf(value, allowedFailures2, power) <= 1 - confidence + 1e-12;
    let total = allowedFailures2 + 1;
    while (!acceptsGoodLots(total)) {
      total *= 2;
      if (total > 10000000) {
        return null;
      }
    }
    let allowedFailures = allowedFailures2;
    while (total - allowedFailures > 1) {
      const middle = (allowedFailures + total) >> 1;
      if (acceptsGoodLots(middle)) {
        total = middle;
      } else {
        allowedFailures = middle;
      }
    }
    return total;
  };
  spcTools.demoBound = function (size, failures, confidence, lifeRatio, shape) {
    if (failures >= size) {
      return 0;
    }
    let value = 0;
    let value2 = 1;
    for (let step = 0; step < 100; step++) {
      const ratio = (value + value2) / 2;
      if (binomialCdf(size, failures, ratio) > 1 - confidence) {
        value2 = ratio;
      } else {
        value = ratio;
      }
    }
    return Math.pow(value, 1 / Math.pow(lifeRatio, shape));
  };
  spcTools.chiSqTail = function (statistic, degrees) {
    if (!(statistic > 0)) {
      return 1;
    }
    const ratio = degrees / 2;
    const statisticRatio = statistic / 2;
    const exponential = Math.exp(
      -statisticRatio +
        ratio * Math.log(statisticRatio) -
        ((ratio) => {
          const items = [
            76.18009172947146, -86.50532032941678, 24.01409824083091, -1.231739572450155,
            0.001208650973866179, -0.000005395239384953,
          ];
          let total = ratio + 5.5;
          total -= (ratio + 0.5) * Math.log(total);
          let total2 = 1.000000000190015;
          let ratio2 = ratio;
          for (const item of items) {
            total2 += item / ++ratio2;
          }
          return -total + Math.log((total2 * 2.5066282746310007) / ratio);
        })(ratio),
    );
    if (statisticRatio < ratio + 1) {
      let ratio2 = 1 / ratio;
      let ratio3 = ratio2;
      for (let step = 1; step < 500; step++) {
        ratio2 *= statisticRatio / (ratio + step);
        ratio3 += ratio2;
      }
      return 1 - exponential * ratio3;
    }
    let difference = statisticRatio + 1 - ratio;
    let value = 1e300;
    let ratio2 = 1 / difference;
    let ratio3 = ratio2;
    for (let step = 1; step < 500; step++) {
      const product = -step * (step - ratio);
      difference += 2;
      ratio2 = 1 / (product * ratio2 + difference || 1e-300);
      value = difference + product / value || 1e-300;
      ratio3 *= ratio2 * value;
    }
    return exponential * ratio3;
  };
  spcTools.alt = function (times, stresses, failed) {
    const timeCount = times.length;
    const validFailedCount = failed.filter(Boolean).length;
    if (
      validFailedCount < 3 ||
      times.some((time) => !(time > 0)) ||
      stresses.some((stress) => !Number.isFinite(stress))
    ) {
      return null;
    }
    if (
      new Set(stresses.filter((stress, index) => failed[index])).size < 2 ||
      new Set(times.filter((time, index) => failed[index])).size < 2
    ) {
      return null;
    }
    const mapped = times.map(Math.log);
    const ratio2 = sumOf(mapped) / timeCount;
    const ratio = sumOf(stresses) / timeCount;
    const root = Math.sqrt(sumOf(stresses.map((stress) => (stress - ratio) ** 2)) / timeCount);
    const ratios = stresses.map((stress) => (stress - ratio) / root);
    const differences = mapped.map((value) => value - ratio2);
    /** @param {number[]} estimates */
    const stressLikelihood = ([value, amount, value2]) => {
      if (!(value > 0)) {
        return -Infinity;
      }
      let product = validFailedCount * Math.log(value);
      for (let index = 0; index < timeCount; index++) {
        const difference = value * differences[index] - amount - value2 * ratios[index];
        if (failed[index]) {
          product += difference - mapped[index];
        }
        product -= Math.exp(difference);
      }
      return product;
    };
    const invert3 = (matrix) => {
      const items = matrix.map((row, index) => [...row, ...[0, 1, 2].map((item) => +(index === item))]);
      for (let index = 0; index < 3; index++) {
        let index2 = index;
        for (let index3 = index + 1; index3 < 3; index3++) {
          if (Math.abs(items[index3][index]) > Math.abs(items[index2][index])) {
            index2 = index3;
          }
        }
        [items[index], items[index2]] = [items[index2], items[index]];
        if (!(Math.abs(items[index][index]) > 1e-12)) {
          return null;
        }
        const itemEntry = items[index][index];
        items[index] = items[index].map((value) => value / itemEntry);
        for (let index2 = 0; index2 < 3; index2++) {
          if (index2 !== index) {
            const itemEntry = items[index2][index];
            items[index2] = items[index2].map(
              (value, position) => value - itemEntry * items[index][position],
            );
          }
        }
      }
      return items.map((item) => item.slice(3));
    };
    const gradientAndInformation = (values) => {
      const grad = [validFailedCount / values[0], 0, 0];
      const info = [
        [validFailedCount / (values[0] * values[0]), 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (let index = 0; index < timeCount; index++) {
        const exponential = Math.exp(values[0] * differences[index] - values[1] - values[2] * ratios[index]);
        const items = [differences[index], -1, -ratios[index]];
        for (let index2 = 0; index2 < 3; index2++) {
          grad[index2] += (failed[index] ? items[index2] : 0) - exponential * items[index2];
          for (let index = 0; index < 3; index++) {
            info[index2][index] += exponential * items[index2] * items[index];
          }
        }
      }
      return {
        grad,
        info,
      };
    };
    let items = [1, Math.log(timeCount / validFailedCount), 0];
    let stressLikelihoodResult = stressLikelihood(items);
    let flag = false;
    for (let step = 0; step < 300 && !flag; step++) {
      const { grad, info } = gradientAndInformation(items);
      const invert3Result = invert3(info);
      if (!invert3Result) {
        return null;
      }
      const totals = invert3Result.map((row) =>
        row.reduce((total, value, index) => total + value * grad[index], 0),
      );
      let value = 1;
      let flag2 = false;
      for (; value > 1e-12; value /= 2) {
        const totals2 = items.map((item, index) => item + value * totals[index]);
        const stressLikelihoodResult2 = stressLikelihood(totals2);
        if (stressLikelihoodResult2 >= stressLikelihoodResult - 1e-12) {
          items = totals2;
          stressLikelihoodResult = stressLikelihoodResult2;
          flag2 = true;
          break;
        }
      }
      flag = !flag2 || Math.max(...totals.map(Math.abs)) * value < 1e-10;
    }
    const derivatives = gradientAndInformation(items);
    const invert3Result = invert3(derivatives.info);
    if (!invert3Result || Math.max(...derivatives.grad.map(Math.abs)) > 0.0001 || items[0] > 1000) {
      return null;
    }
    const [beta, value3, value2] = items;
    const value = 1.959963984540054;
    const quadraticForm = (values) =>
      values.reduce(
        (total, value, index) =>
          total +
          value *
            values.reduce((total, value, position) => total + value * invert3Result[index][position], 0),
        0,
      );
    const slope = value2 / beta / root;
    const ratio3 = Math.sqrt(quadraticForm([-value2 / (beta * beta), 0, 1 / beta])) / root;
    const ratio4 = Math.sqrt(invert3Result[0][0]) / beta;
    return {
      n: timeCount,
      r: validFailedCount,
      beta,
      betaRange: [beta * Math.exp(-value * ratio4), beta * Math.exp(value * ratio4)],
      slope,
      slopeRange: [slope - value * ratio3, slope + value * ratio3],
      intercept: ratio2 + value3 / beta - slope * ratio,
      logLik: stressLikelihoodResult,
      lifeAt: (stress, share) => {
        const ratio3 = (stress - ratio) / root;
        const logarithm = Math.log(-Math.log(1 - share));
        const total = ratio2 + (value3 + value2 * ratio3 + logarithm) / beta;
        const root2 = Math.sqrt(
          quadraticForm([-(value3 + value2 * ratio3 + logarithm) / (beta * beta), 1 / beta, ratio3 / beta]),
        );
        return {
          life: Math.exp(total),
          range: [Math.exp(total - value * root2), Math.exp(total + value * root2)],
        };
      },
    };
  };
  spcTools.sprt = function (goodRate, badRate, alpha, beta) {
    if (
      !(goodRate > 0) ||
      !(badRate > goodRate) ||
      !(badRate < 1) ||
      !(alpha > 0) ||
      !(alpha < 0.5) ||
      !(beta > 0) ||
      !(beta < 0.5)
    ) {
      return null;
    }
    const logarithm2 = Math.log(badRate / goodRate);
    const logarithm = Math.log((1 - goodRate) / (1 - badRate));
    const logarithm3 = Math.log((1 - beta) / alpha);
    const logarithm4 = Math.log(beta / (1 - alpha));
    const hRej = logarithm3 / (logarithm2 + logarithm);
    const hAcc = logarithm4 / (logarithm2 + logarithm);
    const deviation = logarithm / (logarithm2 + logarithm);
    return {
      exact: (defectRate) => {
        let map = new Map([[0, 1]]);
        let value = 1;
        let accept = 0;
        let asn = 0;
        for (let step = 1; value > 1e-9 && step <= 300000; step++) {
          const map2 = new Map();
          const difference = hRej + deviation * step - 1e-9;
          const total = hAcc + deviation * step + 1e-9;
          for (const [value2, value3] of map) {
            for (const [value5, value4] of [
              [value2, value3 * (1 - defectRate)],
              [value2 + 1, value3 * defectRate],
            ]) {
              if (value5 >= difference) {
                asn += step * value4;
                value -= value4;
              } else if (value5 <= total) {
                accept += value4;
                asn += step * value4;
                value -= value4;
              } else {
                map2.set(value5, (map2.get(value5) || 0) + value4);
              }
            }
          }
          map = map2;
        }
        if (value > 0.000001) {
          return null;
        } else {
          return {
            accept,
            asn,
          };
        }
      },
      hRej,
      hAcc,
      s: deviation,
      firstAccept: Math.ceil(-hAcc / deviation - 1e-9),
      run(outcomes) {
        let total = 0;
        const path = [];
        for (let index = 0; index < outcomes.length; index++) {
          total += outcomes[index];
          path.push(total);
          if (total >= hRej + deviation * (index + 1) - 1e-9) {
            return {
              path,
              n: index + 1,
              d: total,
              verdict: "reject",
            };
          }
          if (total <= hAcc + deviation * (index + 1) + 1e-9) {
            return {
              path,
              n: index + 1,
              d: total,
              verdict: "accept",
            };
          }
        }
        return {
          path,
          n: outcomes.length,
          d: total,
          verdict: "continue",
        };
      },
    };
  };
  if (typeof module != "undefined" && module.exports) {
    module.exports = spcTools;
  } else {
    self.Spc = spcTools;
  }
})(typeof self != "undefined" ? self : this);
