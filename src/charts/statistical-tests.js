/* Hypothesis tests, ANOVA, regression, DOE, Gage R&R. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, sel, text, py: callback } = Extra;
  Extra.group(
    "tests",
    "Hypothesis tests, ANOVA, capability",
    "Kiểm định giả thuyết, ANOVA, năng lực quá trình",
  );
  const sum = (values) => values.reduce((total, value) => total + value, 0);
  const meanOf = (values) => Linear.moments(values).mean;
  const ssq = (values) => Linear.moments(values).squares;
  const variance = (values) => ssq(values) / (values.length - 1);
  const median = (values) => {
    const sorted = values.slice().sort((first, second) => first - second);
    const middle = sorted.length >> 1;
    if (sorted.length % 2) {
      return sorted[middle];
    } else {
      return (sorted[middle - 1] + sorted[middle]) / 2;
    }
  };
  const tCdf = (statistic, degrees) => Dist.D.t.cdf(statistic, degrees);
  const tQuantile = (alpha, degrees) => Dist.quantile("t", 1 - alpha / 2, [degrees]);
  const fTail = (statistic, degrees1, degrees2) =>
    Math.max(0, 1 - Dist.D.f.cdf(statistic, degrees1, degrees2));
  const chiSquareTail = (statistic, degrees) => Math.max(0, 1 - Dist.gammaP(degrees / 2, statistic / 2));
  const tail = (statistic, cdf, alternative) =>
    alternative === "less"
      ? cdf(statistic)
      : alternative === "greater"
        ? cdf(-statistic)
        : cdf(-Math.abs(statistic)) * 2;
  function ttest1(values, target, alternative = "two", confidence = 0.95) {
    const valueCount = values.length;
    const mean = meanOf(values);
    const deviation = Math.sqrt(variance(values));
    const standardError = deviation / Math.sqrt(valueCount);
    const degrees = valueCount - 1;
    const statistic = (mean - target) / standardError;
    const product = tQuantile(1 - confidence, degrees) * standardError;
    return {
      n: valueCount,
      mean,
      sd: deviation,
      se: standardError,
      df: degrees,
      t: statistic,
      p: tail(statistic, (value) => tCdf(value, degrees), alternative),
      lo: mean - product,
      hi: mean + product,
    };
  }
  function ttest2(first, second, isPooled, alternative = "two", confidence = 0.95) {
    const firstCount = first.length;
    const secondCount = second.length;
    const firstVariance = variance(first);
    const secondVariance = variance(second);
    const diff = meanOf(first) - meanOf(second);
    let root;
    let difference;
    if (isPooled) {
      difference = firstCount + secondCount - 2;
      root = Math.sqrt(((ssq(first) + ssq(second)) / difference) * (1 / firstCount + 1 / secondCount));
    } else {
      const ratio = firstVariance / firstCount;
      const varianceRatio = secondVariance / secondCount;
      root = Math.sqrt(ratio + varianceRatio);
      difference =
        (ratio + varianceRatio) ** 2 /
        ((ratio * ratio) / (firstCount - 1) + (varianceRatio * varianceRatio) / (secondCount - 1));
    }
    const statistic = diff / root;
    const product = tQuantile(1 - confidence, difference) * root;
    return {
      diff,
      se: root,
      df: difference,
      t: statistic,
      p: tail(statistic, (value) => tCdf(value, difference), alternative),
      lo: diff - product,
      hi: diff + product,
    };
  }
  function anova(groups) {
    const plainText = groups.flat();
    const grand = meanOf(plainText);
    const groupCount = groups.length;
    const plainTextCount = plainText.length;
    // measured from one common value, so that a large mean does not use up the digits of the differences
    const centers = groups.map((group) => meanOf(group.map((value) => value - plainText[0])));
    const common = sum(centers.map((center, index) => center * groups[index].length)) / plainTextCount;
    const between = sum(groups.map((group, index) => group.length * (centers[index] - common) ** 2));
    const within = sum(groups.map(ssq));
    const df1 = groupCount - 1;
    const df2 = plainTextCount - groupCount;
    const msb = between / df1;
    const msw = within / df2;
    const ratio = msb / msw;
    return {
      grand,
      between,
      within,
      df1,
      df2,
      msb,
      msw,
      f: ratio,
      p: fTail(ratio, df1, df2),
      r2: between / (between + within),
      sp: Math.sqrt(msw),
    };
  }
  const levene = (groups) =>
    anova(
      groups.map((group) => {
        const medianResult = median(group);
        return group.map((value) => Math.abs(value - medianResult));
      }),
    );
  function bartlett(groups) {
    const groupCount = groups.length;
    const total = sum(groups.map((group) => group.length - 1));
    const ratio = sum(groups.map(ssq)) / total;
    const difference =
      total * Math.log(ratio) - sum(groups.map((group) => (group.length - 1) * Math.log(variance(group))));
    const total2 =
      1 + (sum(groups.map((group) => 1 / (group.length - 1))) - 1 / total) / ((groupCount - 1) * 3);
    return {
      stat: difference / total2,
      p: chiSquareTail(difference / total2, groupCount - 1),
    };
  }
  function chisq(table) {
    const mapped = table.map(sum);
    const totals = table[0].map((item, index) => sum(table.map((row) => row[index])));
    const total = sum(mapped);
    const expected = mapped.map((value) => totals.map((total2) => (value * total2) / total));
    const stat = sum(
      table.map((row, index) =>
        sum(
          row.map((value, position) => (value - expected[index][position]) ** 2 / expected[index][position]),
        ),
      ),
    );
    const degrees = (mapped.length - 1) * (totals.length - 1);
    return {
      stat,
      df: degrees,
      p: chiSquareTail(stat, degrees),
      expected,
      small: expected.flat().filter((value) => value < 5).length,
    };
  }
  function prop1(events, size, target, confidence = 0.95) {
    const binomialProbability = (value) =>
      Math.exp(
        Dist.lgam(size + 1) -
          Dist.lgam(value + 1) -
          Dist.lgam(size - value + 1) +
          value * Math.log(target) +
          (size - value) * Math.log(1 - target),
      );
    const binomialProbabilityResult = binomialProbability(events);
    let total = 0;
    for (let step = 0; step <= size; step++) {
      const binomialProbabilityResult2 = binomialProbability(step);
      if (binomialProbabilityResult2 <= binomialProbabilityResult * 1.0000001) {
        total += binomialProbabilityResult2;
      }
    }
    const bisect = (isLow) => {
      let value = 0;
      let value2 = 1;
      for (let step = 0; step < 60; step++) {
        const ratio = (value + value2) / 2;
        if (isLow(ratio)) {
          value2 = ratio;
        } else {
          value = ratio;
        }
      }
      return (value + value2) / 2;
    };
    const ratio = (1 - confidence) / 2;
    const bisectResult =
      events === 0 ? 0 : bisect((value) => Dist.betaI(events, size - events + 1, value) > ratio);
    const bisectResult2 =
      events === size ? 1 : bisect((value) => Dist.betaI(events + 1, size - events, value) > 1 - ratio);
    return {
      phat: events / size,
      p: Math.min(1, total),
      lo: bisectResult,
      hi: bisectResult2,
    };
  }
  /* Newcombe (1998), method 10: two Wilson intervals put together, without continuity correction. The simple
     interval p ± z·s has no width where a sample has no events, and then says "different" too early. */
  function wilson(events, size, z) {
    const share = events / size;
    const scale = 1 + (z * z) / size;
    const middle = (share + (z * z) / (2 * size)) / scale;
    const half = (z * Math.sqrt((share * (1 - share)) / size + (z * z) / (4 * size * size))) / scale;
    return [middle - half, middle + half];
  }
  function prop2(events1, size1, events2, size2, confidence = 0.95) {
    const ratio = events1 / size1;
    const events2Ratio = events2 / size2;
    const root = Math.sqrt((ratio * (1 - ratio)) / size1 + (events2Ratio * (1 - events2Ratio)) / size2);
    const z = root > 0 ? (ratio - events2Ratio) / root : null;
    const quantile = Spc.normInv(1 - (1 - confidence) / 2);
    const [low1, high1] = wilson(events1, size1, quantile);
    const [low2, high2] = wilson(events2, size2, quantile);
    return {
      p1: ratio,
      p2: events2Ratio,
      diff: ratio - events2Ratio,
      z,
      p: z === null ? null : (1 - Spc.normCdf(Math.abs(z))) * 2,
      lo: ratio - events2Ratio - Math.hypot(ratio - low1, high2 - events2Ratio),
      hi: ratio - events2Ratio + Math.hypot(high1 - ratio, events2Ratio - low2),
    };
  }
  /* Simpson nodes of the inner integral of the studentized range: position, weight × density, normal CDF */
  const RANGE_STEP = 0.08;
  let rangeNodes = null;
  const readRangeNodes = () =>
    Array.from({ length: 201 }, (_, step) => {
      const position = step * RANGE_STEP - 8;
      const weight = step === 0 || step === 200 ? 1 : step % 2 ? 4 : 2;
      const density = Math.exp((-position * position) / 2) / Math.sqrt(Math.PI * 2);
      return [position, weight * density, Spc.normCdf(position)];
    });
  function ptukey(range, groupCount, degrees) {
    if (!(range > 0)) {
      return 0;
    }
    rangeNodes ??= readRangeNodes();
    const rangeCdf = (value) => {
      let total = 0;
      for (const [position, weight, cdf] of rangeNodes) {
        // below −9 the normal CDF is under 1e-18 and changes no digit
        const below = position - value < -9 ? 0 : Spc.normCdf(position - value);
        total += weight * Math.pow(Math.max(0, cdf - below), groupCount - 1);
      }
      return Math.min(1, (groupCount * total * RANGE_STEP) / 3);
    };
    if (degrees > 5000) {
      return rangeCdf(range);
    }
    const ratio = 1 / Math.sqrt(degrees * 2);
    const maximum = Math.max(0.000001, 1 - ratio * 8);
    const ratio2 = (1 + ratio * 8 + (degrees < 10 ? 2 : 0) - maximum) / 160;
    const logConstant = Math.log(2) + (degrees / 2) * Math.log(degrees / 2) - Dist.lgam(degrees / 2);
    let total = 0;
    for (let step = 0; step <= 160; step++) {
      const maximumTotal = maximum + step * ratio2;
      const weight =
        (step === 0 || step === 160 ? 1 : step % 2 ? 4 : 2) *
        Math.exp(
          logConstant + (degrees - 1) * Math.log(maximumTotal) - (degrees * maximumTotal * maximumTotal) / 2,
        );
      // rangeCdf is at most 1, so a node of this weight cannot change the result
      if (weight > 1e-17) total += weight * rangeCdf(range * maximumTotal);
    }
    return Math.min(1, (total * ratio2) / 3);
  }
  /* The range that ptukey reaches with this probability: false position (Illinois), a few steps instead of the
     thirty of a bisection. */
  function qtukey(probability, groupCount, degrees) {
    const miss = (range) => ptukey(range, groupCount, degrees) - probability;
    let low = 0;
    let missLow = -probability;
    let high = 4;
    let missHigh = miss(high);
    while (missHigh < 0 && high < 1000) {
      [low, missLow] = [high, missHigh];
      high *= 2;
      missHigh = miss(high);
    }
    let side = 0;
    for (let step = 0; step < 60 && high - low > 1e-10 * high; step++) {
      const middle = (low * missHigh - high * missLow) / (missHigh - missLow);
      const missMiddle = miss(middle);
      if (Math.abs(missMiddle) < 1e-13) return middle;
      if (missMiddle < 0) {
        [low, missLow] = [middle, missMiddle];
        if (side < 0) missHigh /= 2;
        side = -1;
      } else {
        [high, missHigh] = [middle, missMiddle];
        if (side > 0) missLow /= 2;
        side = 1;
      }
    }
    return (low + high) / 2;
  }
  function tukey(groups, confidence = 0.95) {
    const anovaResult = anova(groups);
    const groupCount = groups.length;
    const crit = qtukey(confidence, groupCount, anovaResult.df2);
    const pairs = [];
    for (let index = 0; index < groupCount; index++) {
      for (let index2 = index + 1; index2 < groupCount; index2++) {
        const diff = meanOf(groups[index]) - meanOf(groups[index2]);
        const root = Math.sqrt(
          (anovaResult.msw / 2) * (1 / groups[index].length + 1 / groups[index2].length),
        );
        pairs.push({
          i: index,
          j: index2,
          diff,
          lo: diff - crit * root,
          hi: diff + crit * root,
          p: Math.max(0, 1 - ptukey(Math.abs(diff) / root, groupCount, anovaResult.df2)),
        });
      }
    }
    return {
      crit,
      pairs,
    };
  }
  function anova2(response, factorA, factorB) {
    const items2 = [...new Set(factorA)];
    const items = [...new Set(factorB)];
    const lists = items2.map(() => items.map(() => []));
    response.forEach((item, index) =>
      lists[items2.indexOf(factorA[index])][items.indexOf(factorB[index])].push(item),
    );
    const levelCount = lists[0][0].length;
    if (
      items2.length < 2 ||
      items.length < 2 ||
      levelCount < 1 ||
      lists.flat().some((row) => row.length !== levelCount)
    ) {
      return null;
    }
    const average = meanOf(response);
    const averages = lists.map((list) => meanOf(list.flat()));
    const averages2 = items.map((item, index) => meanOf(lists.map((list) => list[index]).flat()));
    const product = items.length * levelCount * sum(averages.map((average2) => (average2 - average) ** 2));
    const product2 = items2.length * levelCount * sum(averages2.map((average2) => (average2 - average) ** 2));
    const total = ssq(response);
    let ss = 0;
    if (levelCount > 1) {
      lists.flat().forEach((item) => {
        ss += ssq(item);
      });
    }
    const maximum = levelCount > 1 ? Math.max(0, total - product - product2 - ss) : 0;
    const difference = items2.length - 1;
    const difference2 = items.length - 1;
    const product3 = levelCount > 1 ? difference * difference2 : 0;
    const df = response.length - 1 - difference - difference2 - product3;
    if (levelCount === 1) {
      ss = Math.max(0, total - product - product2);
    }
    const ms = ss / df;
    const anovaRow = (name, sumOfSquares) => ({
      ss: name,
      df: sumOfSquares,
      ms: name / sumOfSquares,
      f: name / sumOfSquares / ms,
      p: fTail(name / sumOfSquares / ms, sumOfSquares, df),
    });
    return {
      A: anovaRow(product, difference),
      B: anovaRow(product2, difference2),
      AB: levelCount > 1 ? anovaRow(maximum, product3) : null,
      E: {
        ss,
        df,
        ms,
      },
      total,
      r2: 1 - ss / total,
    };
  }
  function factorial(response, factors, names = []) {
    const factorCount = factors.length;
    const responseCount = response.length;
    const condition = 1 << factorCount;
    const fillResult = Array(condition).fill(0);
    const fillResult2 = Array(condition).fill(0);
    const totals = response.map((item, index) =>
      factors.reduce((total, factor, position) => total | (factor[index] > 0 ? 1 << position : 0), 0),
    );
    totals.forEach((total, index) => {
      fillResult[total]++;
      fillResult2[total] += response[index];
    });
    const validItems = [...fillResult.keys()].filter((item) => fillResult[item]);
    const runs = validItems.length;
    const fillEntry = fillResult[validItems[0]];
    if (
      runs < 2 ||
      runs & (runs - 1) ||
      validItems.some((validItem) => fillResult[validItem] !== fillEntry)
    ) {
      return null;
    }
    const list = [];
    const defining = [];
    for (let step = 1; step < condition; step++) {
      const column = validItems.map((validItem) => (bitCount(step & ~validItem) % 2 ? -1 : 1));
      if (column.every((value) => value === column[0])) {
        defining.push({
          mask: step,
          sign: column[0],
        });
        continue;
      }
      const match = list.find(
        (item) =>
          item.column.every((value, index) => value === column[index]) ||
          item.column.every((value, index) => value === -column[index]),
      );
      if (match) {
        match.masks.push({
          mask: step,
          sign: match.column[0] === column[0] ? 1 : -1,
        });
      } else {
        list.push({
          column,
          masks: [
            {
              mask: step,
              sign: 1,
            },
          ],
        });
      }
    }
    if (
      list.length !== runs - 1 ||
      list.some(
        (item, index) =>
          sum(item.column) !== 0 ||
          list.slice(index + 1).some((entry) => {
            var column;
            var column2;
            return (
              ((column = item.column),
              (column2 = entry.column),
              sum(column.map((value, index) => value * column2[index]))) !== 0
            );
          }),
      )
    ) {
      return null;
    }
    const powers = response.map((value, index) => (value - fillResult2[totals[index]] / fillEntry) ** 2);
    const nameCount = names.length;
    const average = nameCount ? meanOf(names) : 0;
    const ssE = sum(powers) + sum(names.map((name) => (name - average) ** 2));
    const dfE = responseCount - runs + Math.max(0, nameCount - 1);
    const mse = dfE ? ssE / dfE : null;
    const compareTerms = (item, entry) =>
      bitCount(item.mask) - bitCount(entry.mask) || item.mask - entry.mask;
    const terms = list
      .map((item) => {
        const sorted = item.masks.slice().sort(compareTerms);
        const first = sorted[0];
        const sign = first.sign;
        const product = sign * sum(item.column.map((value, index) => value * fillResult2[validItems[index]]));
        const effect = product / (responseCount / 2);
        return {
          mask: first.mask,
          effect,
          coef: effect / 2,
          ss: (product * product) / responseCount,
          alias: sorted.slice(1).map((item) => ({
            mask: item.mask,
            sign: item.sign * sign,
          })),
        };
      })
      .sort(compareTerms);
    let product;
    let pse = null;
    if (dfE > 0 && mse > 0) {
      const root = Math.sqrt((mse * 4) / responseCount);
      terms.forEach((term) => {
        term.t = term.effect / root;
        term.p = tail(term.t, (value) => tCdf(value, dfE), "two");
      });
      product = tQuantile(0.05, dfE) * root;
    } else if (dfE) {
      product = null;
    } else {
      const magnitudes = terms.map((term) => Math.abs(term.effect));
      const medianResultProduct = median(magnitudes) * 1.5;
      pse = median(magnitudes.filter((magnitude) => magnitude < medianResultProduct * 2.5)) * 1.5;
      product = pse > 0 ? tQuantile(0.05, terms.length / 3) * pse : null;
    }
    let center = null;
    if (nameCount) {
      const coef = average - meanOf(response);
      const root = dfE && mse > 0 ? Math.sqrt(mse * (1 / responseCount + 1 / nameCount)) : null;
      const ratio = root ? coef / root : null;
      center = {
        n: nameCount,
        coef,
        se: root,
        t: ratio,
        p: ratio === null ? undefined : tail(ratio, (value) => tCdf(value, dfE), "two"),
      };
    }
    const combined = response.concat(names);
    return {
      center,
      se: dfE && mse > 0 ? Math.sqrt(mse / responseCount) : null,
      mean: meanOf(response),
      terms,
      r: fillEntry,
      runs,
      defining,
      resolution: defining.length ? Math.min(...defining.map((item) => bitCount(item.mask))) : null,
      dfE,
      ssE,
      mse,
      limit: product,
      pse,
      r2: dfE ? 1 - ssE / ssq(combined) : null,
    };
  }
  const bitCount = (mask) => {
    let total = 0;
    for (; mask; mask >>= 1) {
      total += mask & 1;
    }
    return total;
  };
  function invert(matrix) {
    const matrixCount = matrix.length;
    const items = matrix.map((row, index) => [
      ...row,
      ...matrix.map((item, position) => (index === position ? 1 : 0)),
    ]);
    for (let index = 0; index < matrixCount; index++) {
      let index2 = index;
      for (let index3 = index + 1; index3 < matrixCount; index3++) {
        if (Math.abs(items[index3][index]) > Math.abs(items[index2][index])) {
          index2 = index3;
        }
      }
      if (!(Math.abs(items[index2][index]) > 1e-10)) {
        return null;
      }
      [items[index], items[index2]] = [items[index2], items[index]];
      const itemEntry = items[index][index];
      items[index] = items[index].map((value) => value / itemEntry);
      for (let index2 = 0; index2 < matrixCount; index2++) {
        if (index2 !== index) {
          const itemEntry = items[index2][index];
          if (itemEntry) {
            items[index2] = items[index2].map(
              (value, position) => value - itemEntry * items[index][position],
            );
          }
        }
      }
    }
    return items.map((item) => item.slice(matrixCount));
  }
  function regress(response, columns) {
    const responseCount = response.length;
    const columnCount = columns.length;
    const dfE = responseCount - columnCount - 1;
    if (dfE < 1) {
      return null;
    }
    const squares = columns.map(ssq);
    const sumOfSquares = ssq(response);
    if (squares.some((value) => !(value > 0)) || !(sumOfSquares > 0)) {
      return null;
    }
    const fit = Linear.solve([response.map(() => 1), ...columns], response);
    if (!fit) {
      return null;
    }
    const { beta, inv, fitted, resid, sse } = fit;
    const meanSquare = sse / dfE;
    const coefficientTest = (coef, value) => ({
      coef,
      se: value,
      t: coef / value,
      p: value > 0 ? tail(coef / value, (value) => tCdf(value, dfE), "two") : 0,
    });
    const fRatio = (sumOfSquares - sse) / columnCount / meanSquare;
    return {
      terms: beta.map((coef, index) => coefficientTest(coef, Math.sqrt(meanSquare * inv[index][index]))),
      vif: squares.map((value, index) => inv[index + 1][index + 1] * value),
      fitted,
      resid,
      s: Math.sqrt(meanSquare),
      r2: 1 - sse / sumOfSquares,
      adj: 1 - meanSquare / (sumOfSquares / (responseCount - 1)),
      f: fRatio,
      p: fTail(fRatio, columnCount, dfE),
      dfE,
      k: columnCount,
    };
  }
  function rankWithTies(values) {
    const sortedIndexes = values
      .map((value, index) => index)
      .sort((first, second) => values[first] - values[second]);
    const arrayResult = Array(values.length);
    let ties = 0;
    for (let index = 0; index < sortedIndexes.length;) {
      let index2 = index;
      while (
        index2 + 1 < sortedIndexes.length &&
        values[sortedIndexes[index2 + 1]] === values[sortedIndexes[index]]
      ) {
        index2++;
      }
      for (let index3 = index; index3 <= index2; index3++) {
        arrayResult[sortedIndexes[index3]] = (index + index2) / 2 + 1;
      }
      const total = index2 - index + 1;
      ties += total * total * total - total;
      index = index2 + 1;
    }
    return {
      r: arrayResult,
      ties,
    };
  }
  /* The exact two-sided p of a rank sum: twice the share of the smaller tail. ways[u] counts the equally likely
     orders that give the statistic u; it is symmetric around the middle. */
  function exactRankP(ways, statistic) {
    const total = sum(ways);
    const smaller = Math.min(statistic, ways.length - 1 - statistic);
    return Math.min(1, (2 * sum(ways.slice(0, smaller + 1))) / total);
  }
  /* signed ranks: how many subsets of 1…n have the sum u */
  function signedRankWays(count) {
    const ways = Array((count * (count + 1)) / 2 + 1).fill(0);
    ways[0] = 1;
    for (let rank = 1; rank <= count; rank++) {
      for (let total = ways.length - 1; total >= rank; total--) ways[total] += ways[total - rank];
    }
    return ways;
  }
  /* two samples: how many of the orders have u pairs with the first value larger (Mann and Whitney 1947) */
  function rankSumWays(firstCount, secondCount) {
    const ways = Array(firstCount * secondCount + 1).fill(0);
    ways[0] = 1;
    for (let step = 1; step <= firstCount; step++) {
      for (let total = ways.length - 1; total >= secondCount + step; total--) {
        ways[total] -= ways[total - secondCount - step];
      }
      for (let total = step; total < ways.length; total++) ways[total] += ways[total - step];
    }
    return ways;
  }
  /* above this size the normal approximation is as good; equal values have no fixed set of ranks */
  const EXACT_RANKS = 50;
  /* Hodges and Lehmann: the median of the means of all pairs, each value with itself as well */
  function pseudoMedian(values) {
    if (values.length > 1000) return null;
    return median(
      values.flatMap((first, index) => values.slice(index).map((second) => (first + second) / 2)),
    );
  }
  function mannWhitney(first, second) {
    const firstCount = first.length;
    const secondCount = second.length;
    const total = firstCount + secondCount;
    const { r, ties } = rankWithTies([...first, ...second]);
    const partStatistic = sum(r.slice(0, firstCount));
    const statistic = partStatistic - (firstCount * (firstCount + 1)) / 2;
    const ratio = (firstCount * secondCount) / 2;
    const root = Math.sqrt(((firstCount * secondCount) / 12) * (total + 1 - ties / (total * (total - 1))));
    const z =
      root > 0 ? (Math.sign(statistic - ratio) * Math.max(0, Math.abs(statistic - ratio) - 0.5)) / root : 0;
    const exact = !ties && Math.max(firstCount, secondCount) <= EXACT_RANKS;
    return {
      u: statistic,
      w: partStatistic,
      z,
      exact,
      p: exact
        ? exactRankP(rankSumWays(firstCount, secondCount), statistic)
        : Math.min(1, (1 - Spc.normCdf(Math.abs(z))) * 2),
    };
  }
  /* 1.02 − 0.75 and 0.77 − 0.5 are both 0.27, but not in binary; ranks need them to be equal */
  function decimalDifference(first, second) {
    const places = (value) => {
      const [, decimals = "", power = 0] = String(value).match(/^-?\d*\.?(\d*)(?:e(.+))?$/) || [];
      return Math.max(0, decimals.length - Number(power));
    };
    const needed = Math.max(places(first), places(second));
    return needed > 15 ? first - second : Number((first - second).toFixed(needed));
  }
  function wilcoxon(differences) {
    const validDifferences = differences.filter((difference) => difference !== 0);
    const validDifferenceCount = validDifferences.length;
    const { r, ties } = rankWithTies(validDifferences.map(Math.abs));
    const plus = sum(r.filter((item, index) => validDifferences[index] > 0));
    const ratio = (validDifferenceCount * (validDifferenceCount + 1)) / 4;
    const root = Math.sqrt(
      (validDifferenceCount * (validDifferenceCount + 1) * (validDifferenceCount * 2 + 1)) / 24 - ties / 48,
    );
    const z = (Math.sign(plus - ratio) * Math.max(0, Math.abs(plus - ratio) - 0.5)) / root;
    const exact = !ties && validDifferenceCount <= EXACT_RANKS;
    return {
      n: validDifferenceCount,
      plus,
      z,
      exact,
      center: pseudoMedian(validDifferences),
      p: exact
        ? exactRankP(signedRankWays(validDifferenceCount), plus)
        : Math.min(1, (1 - Spc.normCdf(Math.abs(z))) * 2),
    };
  }
  function kruskal(groups) {
    const plainText = groups.flat();
    const plainTextCount = plainText.length;
    const { r, ties } = rankWithTies(plainText);
    let total = 0;
    let statistic = 0;
    for (const group of groups) {
      statistic += sum(r.slice(total, total + group.length)) ** 2 / group.length;
      total += group.length;
    }
    statistic =
      ((12 / (plainTextCount * (plainTextCount + 1))) * statistic - (plainTextCount + 1) * 3) /
      (1 - ties / (plainTextCount * plainTextCount * plainTextCount - plainTextCount));
    return {
      h: statistic,
      df: groups.length - 1,
      p: chiSquareTail(statistic, groups.length - 1),
    };
  }
  function powerT(difference2, sigma, size, isTwoSample, alpha = 0.05) {
    const difference = isTwoSample ? size * 2 - 2 : size - 1;
    const product = (Math.abs(difference2) / sigma) * Math.sqrt(isTwoSample ? size / 2 : size);
    const tValue = tQuantile(alpha, difference);
    if (product > 12 || difference > 2000) {
      return Spc.normCdf(product - tValue) + Spc.normCdf(-product - tValue);
    } else {
      return Math.min(
        1,
        1 - Dist.D.nct.cdf(tValue, difference, product) + Dist.D.nct.cdf(-tValue, difference, product),
      );
    }
  }
  function powerP(share1, share2, size, alpha = 0.05) {
    const quantile = Spc.normInv(1 - alpha / 2);
    const ratio = (share1 + share2) / 2;
    const root = Math.sqrt((ratio * 2 * (1 - ratio)) / size);
    const root2 = Math.sqrt((share1 * (1 - share1) + share2 * (1 - share2)) / size);
    const difference = share1 - share2;
    return (
      Spc.normCdf((difference - quantile * root) / root2) +
      Spc.normCdf((-difference - quantile * root) / root2)
    );
  }
  function sampleSize(powerOf, target) {
    let value2 = 2;
    let value = 4;
    while (powerOf(value) < target && value < 1000000) {
      value2 = value;
      value *= 2;
    }
    if (powerOf(value) < target) {
      return null;
    }
    while (value - value2 > 1) {
      const middle = (value2 + value) >> 1;
      if (powerOf(middle) >= target) {
        value = middle;
      } else {
        value2 = middle;
      }
    }
    if (powerOf(value2) >= target) {
      return value2;
    } else {
      return value;
    }
  }
  function rsm(response, factors) {
    const factorCount = factors.length;
    const minimums = factors.map((factor) => Math.min(...factor));
    const maximums = factors.map((factor) => Math.max(...factor));
    if (minimums.some((minimum, index) => !(maximums[index] > minimum))) {
      return null;
    }
    const mid = minimums.map((minimum, index) => (minimum + maximums[index]) / 2);
    const half = minimums.map((minimum, index) => (maximums[index] - minimum) / 2);
    const ratios = factors.map((factor, index) => factor.map((value) => (value - mid[index]) / half[index]));
    const names = [];
    const list = [];
    for (let index = 0; index < factorCount; index++) {
      names.push([index]);
      list.push(ratios[index]);
    }
    for (let index = 0; index < factorCount; index++) {
      names.push([index, index]);
      list.push(ratios[index].map((value) => value * value));
    }
    for (let index = 0; index < factorCount; index++) {
      for (let index2 = index + 1; index2 < factorCount; index2++) {
        names.push([index, index2]);
        list.push(ratios[index].map((value, index) => value * ratios[index2][index]));
      }
    }
    const fit = regress(response, list);
    if (!fit) {
      return null;
    }
    const coefs = fit.terms.map((term) => term.coef);
    const fillResults = factors.map(() => Array(factorCount).fill(0));
    names.forEach((name, index) => {
      if (name.length === 2) {
        const coef = coefs[index + 1];
        if (name[0] === name[1]) {
          fillResults[name[0]][name[0]] = coef;
        } else {
          fillResults[name[0]][name[1]] = fillResults[name[1]][name[0]] = coef / 2;
        }
      }
    });
    const inverse = invert(fillResults);
    const point = inverse
      ? inverse.map((row) => sum(row.map((value, index) => value * coefs[index + 1])) * -0.5)
      : null;
    const parts = fillResults.map((fillResult) => fillResult.slice());
    for (let step = 0; step < 60; step++) {
      for (let index = 0; index < factorCount; index++) {
        for (let index2 = index + 1; index2 < factorCount; index2++) {
          if (Math.abs(parts[index][index2]) < 1e-14) {
            continue;
          }
          const product =
            Math.atan2(parts[index][index2] * 2, parts[index2][index2] - parts[index][index]) * 0.5;
          const cosine = Math.cos(product);
          const sine = Math.sin(product);
          for (let index3 = 0; index3 < factorCount; index3++) {
            const partEntry = parts[index3][index];
            const partEntry2 = parts[index3][index2];
            parts[index3][index] = cosine * partEntry - sine * partEntry2;
            parts[index3][index2] = sine * partEntry + cosine * partEntry2;
          }
          for (let index3 = 0; index3 < factorCount; index3++) {
            const partEntry = parts[index][index3];
            const partEntry2 = parts[index2][index3];
            parts[index][index3] = cosine * partEntry - sine * partEntry2;
            parts[index2][index3] = sine * partEntry + cosine * partEntry2;
          }
        }
      }
    }
    const eig = parts.map((part, index) => part[index]);
    const map = new Map();
    response.forEach((item, index) => {
      const text = factors.map((factor) => factor[index]).join("|");
      (map.get(text) || map.set(text, []).get(text)).push(item);
    });
    const ss = sum([...map.values()].map((item) => (item.length > 1 ? ssq(item) : 0)));
    const df2 = response.length - map.size;
    const df1 = fit.dfE - df2;
    let lack = null;
    if (df2 > 0 && df1 > 0 && ss > 0) {
      const ratio = Math.max(0, sum(fit.resid.map((value) => value * value)) - ss) / df1 / (ss / df2);
      lack = {
        f: ratio,
        df1,
        df2,
        p: fTail(ratio, df1, df2),
      };
    }
    const ss2 = sum(fit.resid.map((value) => value * value));
    const ms = ss2 / fit.dfE;
    const sumOfSquares = ssq(response);
    const termOrder = (name) => (name.length === 1 ? 0 : name[0] === name[1] ? 1 : 2);
    const anovaRow = (name, sumOfSquares) => ({
      ss: name,
      df: sumOfSquares,
      ms: name / sumOfSquares,
      f: name / sumOfSquares / ms,
      p: ms > 0 ? fTail(name / sumOfSquares / ms, sumOfSquares, fit.dfE) : 0,
    });
    const table = {
      model: anovaRow(sumOfSquares - ss2, names.length),
      blocks: [0, 1, 2].map((item) => {
        const value = ((item) => {
          const validList = list.filter((entry, index) => termOrder(names[index]) !== item);
          const regressResult = validList.length ? regress(response, validList) : null;
          if (validList.length) {
            if (regressResult) {
              return sum(regressResult.resid.map((value) => value * value));
            } else {
              return null;
            }
          } else {
            return sumOfSquares;
          }
        })(item);
        const validNameCount = names.filter((name) => termOrder(name) === item).length;
        if (value !== null && validNameCount) {
          return anovaRow(Math.max(0, value - ss2), validNameCount);
        } else {
          return null;
        }
      }),
      error: {
        ss: ss2,
        df: fit.dfE,
        ms,
      },
      pure:
        df2 > 0
          ? {
              ss,
              df: df2,
              ms: ss / df2,
            }
          : null,
      lack:
        df2 > 0 && df1 > 0
          ? {
              ss: Math.max(0, ss2 - ss),
              df: df1,
            }
          : null,
      total: {
        ss: sumOfSquares,
        df: response.length - 1,
      },
    };
    const real = {
      c: coefs[0],
      t: names.map(() => 0),
    };
    const mainTermIndex = (index) => names.findIndex((name) => name.length === 1 && name[0] === index);
    names.forEach((name, position) => {
      const coef = coefs[position + 1];
      if (name.length === 1) {
        real.t[position] += coef / half[name[0]];
        real.c -= (coef * mid[name[0]]) / half[name[0]];
        return;
      }
      const [index, index2] = name;
      const ratio = coef / (half[index] * half[index2]);
      real.t[position] += ratio;
      real.c += ratio * mid[index] * mid[index2];
      real.t[mainTermIndex(index)] -= ratio * mid[index2];
      real.t[mainTermIndex(index2)] -= ratio * mid[index];
    });
    return {
      fit,
      names,
      mid,
      half,
      point,
      eig,
      lack,
      at: (values) =>
        coefs[0] +
        sum(
          names.map(
            (name, index) => coefs[index + 1] * name.reduce((total, item) => total * values[item], 1),
          ),
        ),
      table,
      real,
    };
  }
  function johnsonFit(quantiles, z) {
    const [value3, value, value2, value4] = quantiles;
    const difference3 = value4 - value2;
    const difference4 = value - value3;
    const difference = value2 - value;
    if (!(difference3 > 0) || !(difference4 > 0) || !(difference > 0)) {
      return null;
    }
    const ratio = difference3 / difference;
    const ratio2 = difference4 / difference;
    const product2 = ratio * ratio2;
    const ratio5 = (value + value2) / 2;
    if (Math.abs(product2 - 1) < 0.000001) {
      return null;
    }
    if (product2 > 1) {
      const eta = (z * 2) / Math.acosh((ratio + ratio2) * 0.5);
      const gamma = eta * Math.asinh((ratio2 - ratio) / (Math.sqrt(product2 - 1) * 2));
      const lambda =
        (difference * 2 * Math.sqrt(product2 - 1)) / ((ratio + ratio2 - 2) * Math.sqrt(ratio + ratio2 + 2));
      const eps = ratio5 + (difference * (ratio2 - ratio)) / ((ratio + ratio2 - 2) * 2);
      return {
        type: "SU",
        gamma,
        eta,
        lambda,
        eps,
        at: (value) => gamma + eta * Math.asinh((value - eps) / lambda),
      };
    }
    const ratio3 = difference / difference3;
    const ratio4 = difference / difference4;
    const product = (1 + ratio3) * (1 + ratio4);
    const difference2 = ratio3 * ratio4 - 1;
    if (!(product > 4) || !(difference2 > 0)) {
      return null;
    }
    const eta = z / Math.acosh(Math.sqrt(product) * 0.5);
    const gamma = eta * Math.asinh(((ratio4 - ratio3) * Math.sqrt(product - 4)) / (difference2 * 2));
    const lambda = (difference * Math.sqrt((product - 2) * (product - 2) - 4)) / difference2;
    const eps = ratio5 - lambda / 2 + (difference * (ratio4 - ratio3)) / (difference2 * 2);
    return {
      type: "SB",
      gamma,
      eta,
      lambda,
      eps,
      at: (value) =>
        value <= eps
          ? -Infinity
          : value >= eps + lambda
            ? Infinity
            : gamma + eta * Math.log((value - eps) / (lambda + eps - value)),
    };
  }
  function johnson(values) {
    const sorted = values.slice().sort((first, second) => first - second);
    const sortedCount = sorted.length;
    const quantileAt = (share) => {
      const total = sortedCount * share + 0.5;
      if (total < 1 || total > sortedCount) {
        return null;
      }
      const lower = Math.floor(total);
      return (
        sorted[lower - 1] +
        (total - lower) *
          ((sorted[lower] === undefined ? sorted[lower - 1] : sorted[lower]) - sorted[lower - 1])
      );
    };
    let item = null;
    for (let step = 25; step <= 125; step++) {
      const z = step / 100;
      const quantileAtResults = [-3, -1, 1, 3].map((item) => quantileAt(Spc.normCdf(item * z)));
      if (quantileAtResults.some((quantileAtResult) => quantileAtResult === null)) {
        continue;
      }
      const johnsonFitResult = johnsonFit(quantileAtResults, z);
      if (!johnsonFitResult) {
        continue;
      }
      const y = values.map(johnsonFitResult.at);
      if (!y.every(Number.isFinite)) {
        continue;
      }
      const normality = Spc.andersonDarling(y);
      if (normality && (!item || normality.p > item.p)) {
        item = Object.assign(johnsonFitResult, {
          z,
          p: normality.p,
          a2: normality.a2,
          y,
        });
      }
    }
    return item;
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
    qtukey,
    tukey,
    anova2,
    factorial,
  };
  const alternativeInput = sel("alt", "Alternative", "Giả thuyết đối", [
    ["two", "Not equal ≠", "Khác ≠"],
    ["less", "Less than <", "Nhỏ hơn <"],
    ["greater", "Greater than >", "Lớn hơn >"],
  ]);
  const CONF = num("conf", "Confidence level %", "Độ tin cậy %", 95);
  const pText = Spc.pText;
  function conf(context) {
    const number = Number(String(context.v.conf).replace(",", "."));
    if (!(number > 50) || !(number < 100)) {
      context.fail(
        "Confidence level must be between 50 and 100.",
        "Độ tin cậy phải trong khoảng 50 đến 100.",
      );
    }
    return number / 100;
  }
  function number(context, key, nameEn, nameVi) {
    const text = String(context.v[key]).trim().replace(",", ".");
    const number = Number(text);
    if (!text || !Number.isFinite(number)) {
      context.fail(`Enter ${nameEn} (a number).`, `Hãy nhập ${nameVi} (một số).`);
    }
    return number;
  }
  function readGroups(context) {
    const numbers = context.num(context.v.y);
    const labels = context.text(context.v.g);
    const map = new Map();
    numbers.forEach((number, index) => {
      if (number !== null && labels[index] !== "") {
        if (!map.has(labels[index])) {
          map.set(labels[index], []);
        }
        map.get(labels[index]).push(number);
      }
    });
    const names = [...map.keys()];
    const groups = names.map((name) => map.get(name));
    if (groups.length < 2 || groups.some((group) => group.length < 2)) {
      context.fail(
        "Needs a factor column with at least 2 groups, each with at least 2 values.",
        "Cần cột nhóm có ít nhất 2 nhóm, mỗi nhóm ít nhất 2 giá trị.",
      );
    }
    if (groups.length > 50) {
      context.fail(
        "Too many groups (max 50): is this the right factor column?",
        "Quá nhiều nhóm (tối đa 50): kiểm tra lại cột nhóm.",
      );
    }
    if (groups.every((group) => ssq(group) === 0)) {
      context.fail("No variation inside the groups.", "Trong các nhóm không có biến động.");
    }
    return {
      names,
      groups,
    };
  }
  const showConclusion = (context, pValue, confidence) =>
    context.stat(
      "Conclusion",
      "Kết luận",
      pValue < 1 - confidence
        ? context.tr(
            `p < ${+(1 - confidence).toFixed(3)}: significant difference`,
            `p < ${+(1 - confidence).toFixed(3)}: khác biệt có ý nghĩa`,
          )
        : context.tr(
            `p ≥ ${+(1 - confidence).toFixed(3)}: not enough evidence of a difference`,
            `p ≥ ${+(1 - confidence).toFixed(3)}: chưa đủ bằng chứng là khác`,
          ),
    );
  const noteNonNormal = (context, names, groups) => {
    const kept = groups
      .map((group, index) => {
        const normality = Spc.andersonDarling(group);
        if (normality && normality.p < 0.05) {
          return names[index];
        } else {
          return null;
        }
      })
      .filter((value) => value !== null);
    if (kept.length) {
      context.note(
        `Not normal (Anderson-Darling p < 0.05): ${kept.join(", ")}. With small samples the p-value above may mislead.`,
        `Không chuẩn (Anderson-Darling p < 0,05): ${kept.join(", ")}. Mẫu nhỏ thì p ở trên có thể sai lệch.`,
      );
    }
  };
  function boxplotFigure(context, names, groups, array, title, yTitle) {
    context.note(
      "Boxplot quartiles use linear interpolation at position (n + 1)p; whiskers extend to the furthest value within 1.5 × IQR. Other tools may use a different quartile convention.",
      "Tứ phân vị boxplot nội suy tuyến tính tại vị trí (n + 1)p; râu kéo tới giá trị xa nhất trong 1,5 × IQR. Công cụ khác có thể dùng quy ước tứ phân vị khác.",
    );
    const x = names.map(context.safe);
    const traces = groups.map((group, index) =>
      quartileBox({
        type: "box",
        y: group,
        x: group.map(() => x[index]),
        name: x[index],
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
      x,
      y: groups.map(meanOf),
      name: context.tr("Mean, CI", "Trung bình, KTC"),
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
        `ax.boxplot(${callback(groups)})`,
        `ax.set_xticks(range(1, ${groups.length + 1}), ${callback(names.map(String))})`,
        `ax.errorbar(range(1, ${groups.length + 1}), ${callback(groups.map(meanOf))}, yerr=${callback(array)}, fmt="D", color="#1C1C1C", capsize=5)`,
        `ax.set_title(${callback(title)})`,
      ],
    };
  }
  const tablePy = (text, title, rows) => [
    `text = ${callback(text)}`,
    "print(text)  # dán vào Excel",
    `fig, ax = plt.subplots(figsize=(9, ${Math.max(2, rows.length * 0.3 + 1)}))`,
    'ax.axis("off")',
    `ax.table(cellText=${callback(rows.map((row) => row.map(String)))}, colLabels=${callback(title)}, loc="upper center", cellLoc="center")`,
  ];
  const add = (value, amount, value2, value3, controls, draw) =>
    Extra.add(value, {
      group: "tests",
      name: [amount, value2],
      fn: value3,
      controls,
      draw,
    });
  const groupInput = col("g", "Group (factor) column", "Cột nhóm (yếu tố)", {
    pick: 1,
    any: true,
  });
  const measurementInput = col("y", "Measurement column", "Cột số đo", {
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
      alternativeInput,
      CONF,
    ],
    (context) => {
      const value = (function (context, text, value = 2) {
        const validNumbers = context.num(context.v[text]).filter((number) => number !== null);
        if (validNumbers.length < value) {
          context.fail(`At least ${value} numbers are needed.`, `Cần ít nhất ${value} số.`);
        }
        const skippedResult = context.skipped(context.v[text]);
        if (skippedResult) {
          context.note(
            `${skippedResult} empty or non-numeric cells skipped.`,
            `Bỏ qua ${skippedResult} ô trống hoặc không phải số.`,
          );
        }
        return validNumbers;
      })(context, "c");
      const confResult = conf(context);
      const contextNumber = number(context, "mu", "the target mean", "trung bình mục tiêu");
      if (ssq(value) === 0) {
        context.fail("All values are equal.", "Mọi giá trị bằng nhau.");
      }
      const ttest1Result = ttest1(value, contextNumber, context.v.alt, confResult);
      const headEntry = context.head[context.v.c];
      context.stat(
        "N / mean / StDev / SE",
        "N / trung bình / độ lệch chuẩn / SE",
        `${ttest1Result.n} / ${context.fmt(ttest1Result.mean)} / ${context.fmt(ttest1Result.sd)} / ${context.fmt(ttest1Result.se)}`,
      );
      context.stat(
        confResult * 100 + "% CI of mean",
        `KTC ${confResult * 100}% của trung bình`,
        `${context.fmt(ttest1Result.lo)} … ${context.fmt(ttest1Result.hi)}`,
      );
      context.stat(
        "T / DF / p-value",
        "T / bậc tự do / p",
        `${context.fmt(ttest1Result.t)} / ${ttest1Result.df} / ${pText(ttest1Result.p)}`,
      );
      showConclusion(context, ttest1Result.p, confResult);
      noteNonNormal(context, [headEntry], [value]);
      const boxplotFigureResult = boxplotFigure(
        context,
        [headEntry],
        [value],
        [ttest1Result.hi - ttest1Result.mean],
        `1-sample t: ${headEntry}`,
        headEntry,
      );
      boxplotFigureResult.layout.shapes = [
        {
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: contextNumber,
          y1: contextNumber,
          line: {
            color: "#A0745C",
            dash: "dash",
          },
        },
      ];
      boxplotFigureResult.py.push(`ax.axhline(${contextNumber}, color="red", ls="--")`);
      return boxplotFigureResult;
    },
  );
  add(
    "ttest2",
    "2-sample t-test",
    "Kiểm định t hai mẫu",
    "t-test",
    [
      measurementInput,
      groupInput,
      sel("shape", "How the data are laid out", "Cách xếp dữ liệu", [
        ["auto", "Detect automatically", "Tự nhận"],
        ["stacked", "Values + group column", "Cột giá trị + cột nhóm"],
        ["columns", "Two columns, one per sample", "Hai cột, mỗi cột một mẫu"],
      ]),
      sel("var", "Variances", "Phương sai", [
        ["welch", "Not assumed equal", "Không giả sử bằng nhau"],
        ["pooled", "Assume equal", "Giả sử bằng nhau"],
      ]),
      alternativeInput,
      CONF,
    ],
    (context) => {
      const confResult = conf(context);
      const validGroupLabels =
        context.v.g >= 0 ? context.text(context.v.g).filter((groupLabel) => groupLabel !== "") : [];
      const condition =
        context.v.shape === "columns" ||
        (context.v.shape !== "stacked" &&
          context.v.y !== context.v.g &&
          new Set(validGroupLabels).size > 2 &&
          context.isNum(context.v.g));
      const { names, groups } = condition
        ? {
            names: [context.head[context.v.y], context.head[context.v.g]],
            groups: [context.v.y, context.v.g].map((item) =>
              context.num(item).filter((number) => number !== null),
            ),
          }
        : readGroups(context);
      if (condition && groups.some((group) => group.length < 2)) {
        context.fail("Each column needs at least 2 numbers.", "Mỗi cột cần ít nhất 2 số.");
      }
      if (condition) {
        context.note(
          `Read as two separate samples: ${names[0]} and ${names[1]}.`,
          `Đang hiểu là hai mẫu riêng: ${names[0]} và ${names[1]}.`,
        );
      }
      if (groups.length !== 2) {
        context.fail(
          `The group column must have exactly 2 groups (it has ${groups.length}). For 3 or more use One-way ANOVA.`,
          `Cột nhóm phải có đúng 2 nhóm (đang có ${groups.length}). Từ 3 nhóm dùng ANOVA một yếu tố.`,
        );
      }
      const ttest2Result = ttest2(
        groups[0],
        groups[1],
        context.v.var === "pooled",
        context.v.alt,
        confResult,
      );
      groups.forEach((group, index) =>
        context.stat(
          `${names[index]}: N / mean / StDev`,
          `${names[index]}: N / trung bình / độ lệch chuẩn`,
          `${group.length} / ${context.fmt(meanOf(group))} / ${context.fmt(Math.sqrt(variance(group)))}`,
        ),
      );
      context.stat(
        `Difference (${names[0]} − ${names[1]}), ${confResult * 100}% CI`,
        `Chênh lệch (${names[0]} − ${names[1]}), KTC ${confResult * 100}%`,
        `${context.fmt(ttest2Result.diff)} (${context.fmt(ttest2Result.lo)} … ${context.fmt(ttest2Result.hi)})`,
      );
      context.stat(
        "T / DF / p-value",
        "T / bậc tự do / p",
        `${context.fmt(ttest2Result.t)} / ${context.fmt(ttest2Result.df)} / ${pText(ttest2Result.p)}`,
      );
      showConclusion(context, ttest2Result.p, confResult);
      noteNonNormal(context, names, groups);
      return boxplotFigure(
        context,
        names,
        groups,
        groups.map(
          (group) => tQuantile(1 - confResult, group.length - 1) * Math.sqrt(variance(group) / group.length),
        ),
        `2-sample t: ${context.head[context.v.y]}`,
        context.head[context.v.y],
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
      alternativeInput,
      CONF,
    ],
    (context) => {
      const firstValues = context.num(context.v.a);
      const secondValues = context.num(context.v.b);
      const confResult = conf(context);
      const validDifferences = firstValues
        .map((firstValue, index) =>
          firstValue === null || secondValues[index] === null ? null : firstValue - secondValues[index],
        )
        .filter((difference) => difference !== null);
      if (validDifferences.length < 2 || ssq(validDifferences) === 0) {
        context.fail(
          "Needs at least 2 complete pairs whose differences are not all equal.",
          "Cần ít nhất 2 cặp đủ số, chênh lệch không bằng nhau hết.",
        );
      }
      const ttest1Result = ttest1(validDifferences, 0, context.v.alt, confResult);
      const text = `${context.head[context.v.a]} − ${context.head[context.v.b]}`;
      context.stat(
        "Pairs / mean difference / StDev",
        "Số cặp / chênh lệch trung bình / độ lệch chuẩn",
        `${ttest1Result.n} / ${context.fmt(ttest1Result.mean)} / ${context.fmt(ttest1Result.sd)}`,
      );
      context.stat(
        confResult * 100 + "% CI of difference",
        `KTC ${confResult * 100}% của chênh lệch`,
        `${context.fmt(ttest1Result.lo)} … ${context.fmt(ttest1Result.hi)}`,
      );
      context.stat(
        "T / DF / p-value",
        "T / bậc tự do / p",
        `${context.fmt(ttest1Result.t)} / ${ttest1Result.df} / ${pText(ttest1Result.p)}`,
      );
      showConclusion(context, ttest1Result.p, confResult);
      noteNonNormal(context, [text], [validDifferences]);
      const boxplotFigureResult = boxplotFigure(
        context,
        [text],
        [validDifferences],
        [ttest1Result.hi - ttest1Result.mean],
        `Paired t: ${text}`,
        context.tr("Difference", "Chênh lệch"),
      );
      boxplotFigureResult.layout.shapes = [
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
      boxplotFigureResult.py.push('ax.axhline(0, color="red", ls="--")');
      return boxplotFigureResult;
    },
  );
  add(
    "anova1",
    "One-way ANOVA",
    "ANOVA một yếu tố",
    "anova",
    [measurementInput, groupInput, CONF],
    (context) => {
      const { names, groups } = readGroups(context);
      const confResult = conf(context);
      const anovaResult = anova(groups);
      context.stat(
        "Factor: DF / SS / MS",
        "Yếu tố: bậc tự do / SS / MS",
        `${anovaResult.df1} / ${context.fmt(anovaResult.between)} / ${context.fmt(anovaResult.msb)}`,
      );
      context.stat(
        "Error: DF / SS / MS",
        "Sai số: bậc tự do / SS / MS",
        `${anovaResult.df2} / ${context.fmt(anovaResult.within)} / ${context.fmt(anovaResult.msw)}`,
      );
      context.stat("F / p-value", "F / p", `${context.fmt(anovaResult.f)} / ${pText(anovaResult.p)}`);
      context.stat(
        "S pooled / R-sq",
        "S gộp / R²",
        `${context.fmt(anovaResult.sp)} / ${(anovaResult.r2 * 100).toFixed(2)}%`,
      );
      const total = anovaResult.between + anovaResult.within;
      const groupCountsTotal = sum(groups.map((group) => group.length));
      const rSq = groups.every((group) => group.length > 1)
        ? sum(groups.map((group) => ssq(group) * (group.length / (group.length - 1)) ** 2))
        : null;
      const formatPercent = (value) => `${Math.max(0, value * 100).toFixed(2)}%`;
      context.stat(
        "R-sq(adj) / R-sq(pred)",
        "R² hiệu chỉnh / R² dự báo",
        `${formatPercent(1 - anovaResult.msw / (total / (groupCountsTotal - 1)))} / ${rSq === null ? "—" : formatPercent(1 - rSq / total)}`,
      );
      groups.forEach((group, index) =>
        context.stat(
          `${names[index]}: N / mean / StDev`,
          `${names[index]}: N / trung bình / độ lệch chuẩn`,
          `${group.length} / ${context.fmt(meanOf(group))} / ${context.fmt(Math.sqrt(variance(group)))}`,
        ),
      );
      showConclusion(context, anovaResult.p, confResult);
      noteNonNormal(context, names, groups);
      const leveneResult = levene(groups);
      const summaryResult = Extra.stats.summary
        ? Extra.stats.summary(
            groups.map((group) => group.length),
            groups.map(meanOf),
            groups.map((group) => Math.sqrt(variance(group))),
          )
        : null;
      if (summaryResult && summaryResult.welch) {
        context.stat(
          "Welch F / DF / p (variances may differ)",
          "Welch F / bậc tự do / p (phương sai có thể khác)",
          `${context.fmt(summaryResult.welch.f)} / ${context.fmt(summaryResult.welch.df2)} / ${pText(summaryResult.welch.p)}`,
        );
      }
      if (leveneResult.p < 0.05) {
        context.note(
          `Variances differ (Levene p = ${pText(leveneResult.p)}): use the Welch line and the Games-Howell comparisons instead of classic ANOVA and Tukey.`,
          `Phương sai khác nhau (Levene p = ${pText(leveneResult.p)}): hãy dùng dòng Welch và so cặp Games-Howell thay cho ANOVA thường và Tukey.`,
        );
        if (summaryResult && groups.length > 2 && groups.length <= 10) {
          summaryResult.pairs.forEach((pair) =>
            context.stat(
              `Games-Howell: ${names[pair.i]} − ${names[pair.j]}`,
              `Games-Howell: ${names[pair.i]} − ${names[pair.j]}`,
              `${context.fmt(pair.d)}, p ${Spc.pEquals(pair.p)}`,
            ),
          );
        }
      }
      if (groups.length > 2 && groups.length <= 10 && anovaResult.df2 > 1) {
        tukey(groups, confResult).pairs.forEach((pair) =>
          context.stat(
            `Tukey: ${names[pair.i]} − ${names[pair.j]}`,
            `Tukey: ${names[pair.i]} − ${names[pair.j]}`,
            `${context.fmt(pair.diff)} (${context.fmt(pair.lo)} … ${context.fmt(pair.hi)}), p ${Spc.pEquals(pair.p)}${pair.p < 1 - confResult ? context.tr(" · different", " · khác nhau") : ""}`,
          ),
        );
      } else if (groups.length > 10) {
        context.note(
          "Tukey comparisons are shown for up to 10 groups.",
          "So cặp Tukey chỉ hiện khi tối đa 10 nhóm.",
        );
      }
      const tValue = tQuantile(1 - confResult, anovaResult.df2);
      return boxplotFigure(
        context,
        names,
        groups,
        groups.map((group) => (tValue * anovaResult.sp) / Math.sqrt(group.length)),
        `One-way ANOVA: ${context.head[context.v.y]} / ${context.head[context.v.g]}`,
        context.head[context.v.y],
      );
    },
  );
  add(
    "vartest",
    "Test for equal variances",
    "Kiểm định phương sai bằng nhau",
    "levene",
    [measurementInput, groupInput, CONF],
    (context) => {
      const { names, groups } = readGroups(context);
      const confResult = conf(context);
      const leveneResult = levene(groups);
      context.stat(
        "Levene (Brown-Forsythe): F / p",
        "Levene (Brown-Forsythe): F / p",
        `${context.fmt(leveneResult.f)} / ${pText(leveneResult.p)}`,
      );
      if (groups.every((group) => ssq(group) > 0)) {
        const bartlettResult = bartlett(groups);
        context.stat(
          "Bartlett (normal data only): statistic / p",
          "Bartlett (chỉ cho dữ liệu chuẩn): thống kê / p",
          `${context.fmt(bartlettResult.stat)} / ${pText(bartlettResult.p)}`,
        );
      }
      groups.forEach((group, index) =>
        context.stat(
          `${names[index]}: N / StDev`,
          `${names[index]}: N / độ lệch chuẩn`,
          `${group.length} / ${context.fmt(Math.sqrt(variance(group)))}`,
        ),
      );
      showConclusion(context, leveneResult.p, confResult);
      noteNonNormal(context, names, groups);
      return boxplotFigure(
        context,
        names,
        groups,
        groups.map(
          (group) => tQuantile(1 - confResult, group.length - 1) * Math.sqrt(variance(group) / group.length),
        ),
        `Equal variances: ${context.head[context.v.y]}`,
        context.head[context.v.y],
      );
    },
  );
  add(
    "chisq",
    "Chi-square test of association",
    "Kiểm định khi bình phương",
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
    (context) => {
      const rowCategoryLabels = context.text(context.v.a);
      const columnCategoryLabels = context.text(context.v.b);
      const countValues = context.v.n >= 0 ? context.num(context.v.n) : null;
      const confResult = conf(context);
      const conditions = rowCategoryLabels.map(
        (rowCategoryLabel, index) =>
          rowCategoryLabel !== "" &&
          columnCategoryLabels[index] !== "" &&
          (!countValues || countValues[index] !== null),
      );
      const items2 = [...new Set(rowCategoryLabels.filter((rowCategoryLabel, index) => conditions[index]))];
      const items = [...new Set(columnCategoryLabels.filter((item, index) => conditions[index]))];
      if (items2.length < 2 || items.length < 2 || items2.length > 30 || items.length > 30) {
        context.fail(
          "Each category column needs 2 to 30 different values.",
          "Mỗi cột phân loại cần từ 2 đến 30 giá trị khác nhau.",
        );
      }
      const mapped = items2.map(() => items.map(() => 0));
      rowCategoryLabels.forEach((rowCategoryLabel, index) => {
        if (conditions[index]) {
          mapped[items2.indexOf(rowCategoryLabel)][items.indexOf(columnCategoryLabels[index])] += countValues
            ? countValues[index]
            : 1;
        }
      });
      if (
        mapped.flat().some((value) => value < 0) ||
        mapped.some((item) => sum(item) === 0) ||
        items.some((item, index) => mapped.every((row) => row[index] === 0))
      ) {
        context.fail(
          "Counts must be ≥ 0 and no row or column may be all zero.",
          "Số lượng phải ≥ 0 và không có hàng hay cột toàn số 0.",
        );
      }
      const chisqResult = chisq(mapped);
      context.stat(
        "Pearson chi-square / DF / p-value",
        "Khi bình phương Pearson / bậc tự do / p",
        `${context.fmt(chisqResult.stat)} / ${chisqResult.df} / ${pText(chisqResult.p)}`,
      );
      items2.forEach((item, index) =>
        context.stat(
          `${item}: observed (expected)`,
          `${item}: quan sát (kỳ vọng)`,
          items
            .map(
              (item, position) =>
                `${item}: ${mapped[index][position]} (${chisqResult.expected[index][position].toFixed(1)})`,
            )
            .join(" · "),
        ),
      );
      showConclusion(context, chisqResult.p, confResult);
      if (chisqResult.small) {
        context.note(
          `${chisqResult.small} cells have expected count < 5: the p-value may be wrong; merge categories or collect more.`,
          `${chisqResult.small} ô có giá trị kỳ vọng < 5: p có thể sai; hãy gộp nhóm hoặc lấy thêm dữ liệu.`,
        );
      }
      const traces = items.map((item, index) => ({
        type: "bar",
        name: context.safe(item),
        x: items2.map(context.safe),
        y: mapped.map((row) => row[index]),
      }));
      const title = `${context.head[context.v.a]} × ${context.head[context.v.b]}`;
      return {
        traces,
        layout: {
          barmode: "group",
          xaxis: {
            type: "category",
          },
        },
        title,
        yTitle: context.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...items.map(
            (item, index) =>
              `ax.bar(np.arange(${items2.length}) + ${((index - (items.length - 1) / 2) * 0.8) / items.length}, ${callback(mapped.map((row) => row[index]))}, ${0.8 / items.length}, label=${callback(String(item))})`,
          ),
          `ax.set_xticks(range(${items2.length}), ${callback(items2.map(String))})`,
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "prop",
    "Proportion test",
    "Kiểm định tỉ lệ",
    "proportions",
    [
      text("k1", "Events in sample 1 (e.g. defective units)", "Số sự kiện mẫu 1 (ví dụ số sản phẩm lỗi)", ""),
      text("n1", "Size of sample 1", "Cỡ mẫu 1", ""),
      text("k2", "Events in sample 2 (empty = one sample)", "Số sự kiện mẫu 2 (trống = một mẫu)", ""),
      text("n2", "Size of sample 2", "Cỡ mẫu 2", ""),
      text("p0", "Target proportion for one sample (0–1)", "Tỉ lệ mục tiêu khi một mẫu (0–1)", "0.5"),
      CONF,
    ],
    (context) => {
      const confResult = conf(context);
      const readCount = (value, amount) => {
        const number2 = number(context, value, "the event count", "số sự kiện");
        const contextNumber = number(context, amount, "the sample size", "cỡ mẫu");
        if (
          !Number.isInteger(number2) ||
          !Number.isInteger(contextNumber) ||
          number2 < 0 ||
          contextNumber < 1 ||
          number2 > contextNumber ||
          contextNumber > 1000000
        ) {
          context.fail(
            "Counts must be whole numbers with 0 ≤ events ≤ size ≤ 1 000 000.",
            "Phải là số nguyên với 0 ≤ số sự kiện ≤ cỡ mẫu ≤ 1.000.000.",
          );
        }
        return [number2, contextNumber];
      };
      const [value2, value] = readCount("k1", "n1");
      let x;
      let y;
      let arrayminus;
      let array;
      let value3;
      let title;
      if (String(context.v.k2).trim()) {
        const [value4, value5] = readCount("k2", "n2");
        if (value2 + value4 === 0 || value2 + value4 === value + value5) {
          context.fail(
            "Both samples have no events (or only events).",
            "Cả hai mẫu không có sự kiện nào (hoặc toàn sự kiện).",
          );
        }
        const prop2Result = prop2(value2, value, value4, value5, confResult);
        const prop1Result = prop1(value2, value, 0.5, confResult);
        const prop1Result2 = prop1(value4, value5, 0.5, confResult);
        context.stat(
          "Proportions 1 / 2",
          "Tỉ lệ 1 / 2",
          `${context.fmt(prop2Result.p1)} / ${context.fmt(prop2Result.p2)}`,
        );
        context.stat(
          `Difference, ${confResult * 100}% CI (Newcombe)`,
          `Chênh lệch, KTC ${confResult * 100}% (Newcombe)`,
          `${context.fmt(prop2Result.diff)} (${context.fmt(prop2Result.lo)} … ${context.fmt(prop2Result.hi)})`,
        );
        context.stat(
          "Z / p-value (normal approximation)",
          "Z / p (xấp xỉ chuẩn)",
          prop2Result.z === null ? "—" : `${context.fmt(prop2Result.z)} / ${pText(prop2Result.p)}`,
        );
        const condition = Math.min(value2, value - value2, value4, value5 - value4) < 5;
        const fisherPValue =
          condition || value + value5 <= 100000
            ? (function (value2, value, value3, amount) {
                const total = value2 + value3;
                const logCombination = (total, chosen) =>
                  Dist.lgam(total + 1) - Dist.lgam(chosen + 1) - Dist.lgam(total - chosen + 1);
                const tableProbability = (value2) =>
                  Math.exp(
                    logCombination(value, value2) +
                      logCombination(amount, total - value2) -
                      logCombination(value + amount, total),
                  );
                const product = tableProbability(value2) * 1.0000001;
                let total2 = 0;
                for (let step = Math.max(0, total - amount); step <= Math.min(total, value); step++) {
                  const tableProbabilityResult = tableProbability(step);
                  if (tableProbabilityResult <= product) {
                    total2 += tableProbabilityResult;
                  }
                }
                return Math.min(1, total2);
              })(value2, value, value4, value5)
            : null;
        if (fisherPValue !== null) {
          context.stat("Fisher's exact p-value", "p chính xác Fisher", pText(fisherPValue));
        }
        if (condition) {
          context.note(
            "Fewer than 5 events or non-events in a sample: the normal approximation is weak, so the conclusion uses Fisher's exact p-value.",
            "Có mẫu ít hơn 5 sự kiện (hoặc không sự kiện): xấp xỉ chuẩn kém tin cậy, nên kết luận dùng p chính xác Fisher.",
          );
        }
        [x, y, arrayminus, array, value3, title] = [
          ["1", "2"],
          [prop2Result.p1, prop2Result.p2],
          [prop2Result.p1 - prop1Result.lo, prop2Result.p2 - prop1Result2.lo],
          [prop1Result.hi - prop2Result.p1, prop1Result2.hi - prop2Result.p2],
          condition ? fisherPValue : prop2Result.p,
          "2 proportions",
        ];
      } else {
        const contextNumber = number(context, "p0", "the target proportion", "tỉ lệ mục tiêu");
        if (!(contextNumber > 0) || !(contextNumber < 1)) {
          context.fail(
            "Target proportion must be between 0 and 1.",
            "Tỉ lệ mục tiêu phải trong khoảng 0 đến 1.",
          );
        }
        const sampleProportion = (function (amount, value, number, confResult = 0.95) {
          const twoSidedP = (value3) => {
            const list = [];
            for (let step = 0; step <= value; step++) {
              list.push(
                Math.exp(
                  Dist.lgam(value + 1) -
                    Dist.lgam(step + 1) -
                    Dist.lgam(value - step + 1) +
                    step * Math.log(value3) +
                    (value - step) * Math.log(1 - value3),
                ),
              );
            }
            let total2 = 0;
            let total3 = 0;
            for (let index = amount; index <= value; index++) {
              total2 += list[index];
            }
            for (let index = 0; index <= amount; index++) {
              total3 += list[index];
            }
            const product = Math.min(total2, total3) * 1.000000001;
            let value2 = 0;
            let total = 0;
            if (total2 <= total3) {
              for (let index = 0; index <= value && ((total += list[index]), !(total > product)); index++) {
                value2 = total;
              }
            } else {
              for (let index = value; index >= 0 && ((total += list[index]), !(total > product)); index--) {
                value2 = total;
              }
            }
            return Math.min(1, Math.min(total2, total3) + value2);
          };
          const prop1Result = prop1(amount, value, number, confResult);
          const difference = 1 - confResult;
          const findBound = (value, amount) => {
            const ratio = (amount - value) / 400;
            let value2 = value;
            for (let step = 1; step <= 400; step++) {
              const total = value + ratio * step;
              if (twoSidedP(total) > difference) {
                let total2 = total;
                for (let step = 0; step < 30; step++) {
                  const ratio = (value2 + total2) / 2;
                  if (twoSidedP(ratio) > difference) {
                    total2 = ratio;
                  } else {
                    value2 = ratio;
                  }
                }
                return total2;
              }
              value2 = total;
            }
            return value;
          };
          const condition = value > 5000;
          return {
            phat: amount / value,
            p: condition ? prop1Result.p : twoSidedP(number),
            lo: amount === 0 || condition ? prop1Result.lo : findBound(prop1Result.lo, amount / value),
            hi: amount === value || condition ? prop1Result.hi : findBound(prop1Result.hi, amount / value),
            blaker: !condition,
          };
        })(value2, value, contextNumber, confResult);
        context.stat("Sample proportion", "Tỉ lệ mẫu", context.fmt(sampleProportion.phat));
        context.stat(
          `${confResult * 100}% CI (exact${sampleProportion.blaker ? ", Blaker" : ""})`,
          `KTC ${confResult * 100}% (chính xác${sampleProportion.blaker ? ", Blaker" : ""})`,
          `${context.fmt(sampleProportion.lo)} … ${context.fmt(sampleProportion.hi)}`,
        );
        context.stat("Exact p-value (two-sided)", "p chính xác (hai phía)", pText(sampleProportion.p));
        let total = 0;
        let value4 = 0;
        let total2 = 0;
        for (let step = 0; step <= value; step++) {
          const exponential = Math.exp(
            Dist.lgam(value + 1) -
              Dist.lgam(step + 1) -
              Dist.lgam(value - step + 1) +
              step * Math.log(contextNumber) +
              (value - step) * Math.log(1 - contextNumber),
          );
          if (step < value2) {
            total += exponential;
          } else if (step > value2) {
            total2 += exponential;
          } else {
            value4 = exponential;
          }
        }
        const minimum = Math.min(1, (Math.min(total, total2) + value4 / 2) * 2);
        context.stat(
          "Mid-p value (two-sided, another method)",
          "p theo cách mid-p (hai phía, cách khác)",
          pText(minimum),
        );
        const difference = 1 - confResult;
        if (sampleProportion.p < difference != minimum < difference) {
          context.note(
            "BORDERLINE: the two methods lead to opposite conclusions at this significance level. Do not average them. Use the method fixed beforehand by your rule or plan; if none, keep the larger p (more cautious) and collect more data.",
            "SÁT RANH GIỚI: hai cách tính cho hai kết luận ngược nhau ở mức ý nghĩa này. Không lấy trung bình. Dùng cách đã quy định từ trước; nếu chưa quy định, giữ p lớn hơn (thận trọng hơn) và lấy thêm dữ liệu.",
          );
        } else {
          context.note(
            "Another method or program (for example an adjusted Blaker method) may show a slightly different p-value; here both values shown lead to the same conclusion.",
            "Cách tính hoặc phần mềm khác (ví dụ Blaker hiệu chỉnh) có thể ra p hơi khác; ở đây hai số đang hiện dẫn đến cùng một kết luận.",
          );
        }
        [x, y, arrayminus, array, value3, title] = [
          ["1"],
          [sampleProportion.phat],
          [sampleProportion.phat - sampleProportion.lo],
          [sampleProportion.hi - sampleProportion.phat],
          sampleProportion.p,
          `1 proportion (H0: ${contextNumber})`,
        ];
      }
      showConclusion(context, value3, confResult);
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x,
            y,
            marker: {
              size: 10,
              color: "#2F6CB6",
              symbol: "diamond",
            },
            error_y: {
              type: "data",
              symmetric: false,
              array,
              arrayminus,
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
        title,
        xTitle: context.tr("Sample", "Mẫu"),
        yTitle: context.tr("Proportion", "Tỉ lệ"),
        py: [
          "fig, ax = plt.subplots(figsize=(7, 5))",
          `ax.errorbar(${callback(x)}, ${callback(y)}, yerr=[${callback(arrayminus)}, ${callback(array)}], fmt="D", capsize=6)`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  Extra.types.prop.noData = true;
  add(
    "anova2",
    "Two-way ANOVA",
    "ANOVA hai yếu tố",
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
    (context) => {
      const responseValues = context.num(context.v.y);
      const factorLabels = context.text(context.v.a);
      const factorBLabels = context.text(context.v.b);
      const conditions = responseValues.map(
        (responseValue, index) =>
          responseValue !== null && factorLabels[index] !== "" && factorBLabels[index] !== "",
      );
      const keepRows = (values) => values.filter((value, index) => conditions[index]);
      const keepRowsResult = keepRows(responseValues);
      const factorLabelsKeepRows = keepRows(factorLabels);
      const keptFactorB = keepRows(factorBLabels);
      const items = [...new Set(factorLabelsKeepRows)];
      const items2 = [...new Set(keptFactorB)];
      if (items.length > 20 || items2.length > 20) {
        context.fail("Each factor can have at most 20 levels.", "Mỗi yếu tố tối đa 20 mức.");
      }
      const anova2Result = keepRowsResult.length
        ? anova2(keepRowsResult, factorLabelsKeepRows, keptFactorB)
        : null;
      if (!anova2Result || !!(anova2Result.E.df < 1) || !(anova2Result.E.ms > 0)) {
        context.fail(
          "Needs a balanced design: every A × B combination with the same number of rows, and some variation left for error.",
          "Cần thiết kế cân bằng: mọi tổ hợp A × B có số dòng bằng nhau, và còn biến động cho sai số.",
        );
      }
      const settings = {
        A: context.head[context.v.a],
        B: context.head[context.v.b],
        AB: `${context.head[context.v.a]} × ${context.head[context.v.b]}`,
      };
      for (const item of ["A", "B", "AB"]) {
        if (anova2Result[item]) {
          context.stat(
            `${settings[item]}: DF / SS / MS / F / p`,
            `${settings[item]}: bậc tự do / SS / MS / F / p`,
            `${anova2Result[item].df} / ${context.fmt(anova2Result[item].ss)} / ${context.fmt(anova2Result[item].ms)} / ${context.fmt(anova2Result[item].f)} / ${pText(anova2Result[item].p)}`,
          );
        }
      }
      context.stat(
        "Error: DF / SS / MS",
        "Sai số: bậc tự do / SS / MS",
        `${anova2Result.E.df} / ${context.fmt(anova2Result.E.ss)} / ${context.fmt(anova2Result.E.ms)}`,
      );
      const total = ["A", "B", "AB", "E"].reduce(
        (total, item) => total + (anova2Result[item] ? anova2Result[item].ss : 0),
        0,
      );
      const ratio = keepRowsResult.length / (items.length * items2.length);
      const formatPercent = (value) => `${Math.max(0, value * 100).toFixed(2)}%`;
      context.stat(
        "R-sq / R-sq(adj) / R-sq(pred)",
        "R² / R² hiệu chỉnh / R² dự báo",
        `${formatPercent(anova2Result.r2)} / ${formatPercent(1 - anova2Result.E.ms / (total / (keepRowsResult.length - 1)))} / ${anova2Result.AB && ratio > 1 ? formatPercent(1 - (anova2Result.E.ss * (ratio / (ratio - 1)) ** 2) / total) : "—"}`,
      );
      if (anova2Result.AB) {
        if (anova2Result.AB.p < 0.05) {
          context.note(
            "Significant interaction: read the lines together, not each factor alone.",
            "Có tương tác đáng kể: phải đọc các đường cùng nhau, đừng xét riêng từng yếu tố.",
          );
        }
      } else {
        context.note(
          "One row per combination: interaction cannot be separated from error.",
          "Mỗi tổ hợp chỉ một dòng: không tách được tương tác khỏi sai số.",
        );
      }
      const traces = items2.map((item) => ({
        type: "scatter",
        mode: "lines+markers",
        name: context.safe(`${context.head[context.v.b]} = ${item}`),
        x: items.map(context.safe),
        y: items.map((entry) =>
          meanOf(
            keepRowsResult.filter(
              (item2, index) => factorLabelsKeepRows[index] === entry && keptFactorB[index] === item,
            ),
          ),
        ),
      }));
      const title = `Two-way ANOVA: ${context.head[context.v.y]}`;
      return {
        traces,
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: settings.A,
        yTitle: context.tr("Mean", "Trung bình"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map(
            (trace) =>
              `ax.plot(${callback(items.map(String))}, ${callback(trace.y)}, "o-", label=${callback(trace.name)})`,
          ),
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  const factorColumn = (key, letter, pick, optional) =>
    col(
      key,
      `Factor ${letter}${optional ? " (optional)" : ""}`,
      `Yếu tố ${letter}${optional ? " (tuỳ chọn)" : ""}`,
      {
        pick,
        optional,
        any: true,
      },
    );
  add(
    "doe",
    "Two-level factorial analysis",
    "Phân tích giai thừa hai mức",
    "factorial",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 3,
      }),
      factorColumn("a", "A", 0),
      factorColumn("b", "B", 1),
      factorColumn("c", "C", 2, true),
      factorColumn("d", "D", 0, true),
      factorColumn("e", "E", 0, true),
      factorColumn("f", "F", 0, true),
      factorColumn("g", "G", 0, true),
    ],
    (context) => {
      const validItems = ["a", "b", "c", "d", "e", "f", "g"].filter((item) => context.v[item] >= 0);
      const responseValues = context.num(context.v.y);
      const labels = validItems.map((validItem) => context.text(context.v[validItem]));
      if (
        new Set(validItems.map((validItem) => context.v[validItem])).size !== validItems.length ||
        validItems.some((validItem) => context.v[validItem] === context.v.y)
      ) {
        context.fail(
          "Choose a different column for each factor and for the response.",
          "Mỗi yếu tố và đáp ứng phải là một cột khác nhau.",
        );
      }
      const conditions2 = responseValues.map(
        (responseValue, index) => responseValue !== null && labels.every((label) => label[index] !== ""),
      );
      const kept2 = responseValues.filter((responseValue, index) => conditions2[index]);
      const validLabels = labels.map((label) => label.filter((item, index) => conditions2[index]));
      const parseNumber = (cell) => Number(String(cell).replace(",", "."));
      const mapped = validLabels.map((validLabel) => {
        const sortedItems = [...new Set(validLabel.map(parseNumber))].sort((first, second) => first - second);
        if (
          sortedItems.length === 3 &&
          sortedItems.every(Number.isFinite) &&
          Math.abs(sortedItems[1] - (sortedItems[0] + sortedItems[2]) / 2) <=
            (sortedItems[2] - sortedItems[0]) * 0.000001
        ) {
          return sortedItems[1];
        } else {
          return null;
        }
      });
      const keptCounts = kept2.map(
        (item, index) =>
          validLabels.filter(
            (validLabel, position) =>
              mapped[position] !== null && parseNumber(validLabel[index]) === mapped[position],
          ).length,
      );
      if (keptCounts.some((keptCount) => keptCount > 0 && keptCount < validLabels.length)) {
        context.fail(
          "A center point must have every factor at its middle value.",
          "Điểm tâm phải có mọi yếu tố ở đúng mức giữa.",
        );
      }
      const conditions = keptCounts.map((keptCount) => keptCount === validLabels.length && keptCount > 0);
      const kept = kept2.filter((item, index) => !conditions[index]);
      const kept3 = kept2.filter((item, index) => conditions[index]);
      const list = [];
      const list2 = [];
      validLabels.forEach((validLabel, index) => {
        const kept = validLabel.filter((item, index) => !conditions[index]);
        const items = [...new Set(kept)];
        if (items.length !== 2) {
          context.fail(
            `Factor "${context.head[context.v[validItems[index]]]}" must have exactly 2 levels (it has ${items.length}).`,
            `Yếu tố "${context.head[context.v[validItems[index]]]}" phải có đúng 2 mức (đang có ${items.length}).`,
          );
        }
        items.sort((first, second) =>
          Number.isFinite(parseNumber(first)) && Number.isFinite(parseNumber(second))
            ? parseNumber(first) - parseNumber(second)
            : first.localeCompare(second),
        );
        list.push(kept.map((value) => (value === items[1] ? 1 : -1)));
        list2.push(
          `${"ABCDEFG"[index]} = ${context.head[context.v[validItems[index]]]} (−1: ${items[0]}, +1: ${items[1]})`,
        );
      });
      if (kept.length && kept.every((value) => value === kept[0])) {
        context.fail(
          "All responses are identical, so there is no effect to estimate.",
          "Mọi kết quả đo giống hệt nhau nên không có hiệu ứng nào để tính.",
        );
      }
      const factorialResult = kept.length ? factorial(kept, list, kept3) : null;
      if (!factorialResult) {
        context.fail(
          "Needs a full or regular fractional factorial: an orthogonal set of level combinations, each repeated the same number of times.",
          "Cần giai thừa đầy đủ hoặc phân đoạn đều đặn: tập tổ hợp mức trực giao, mỗi tổ hợp lặp cùng số lần.",
        );
      }
      const generatorWord = (mask) => [..."ABCDEFG"].filter((item, index) => mask & (1 << index)).join("");
      list2.forEach((item, index) =>
        context.stat(`Factor ${"ABCDEFG"[index]}`, `Yếu tố ${"ABCDEFG"[index]}`, item),
      );
      context.stat(
        "Mean / replicates / error DF",
        "Trung bình / số lần lặp / bậc tự do sai số",
        `${context.fmt(factorialResult.mean)} / ${factorialResult.r} / ${factorialResult.dfE}`,
      );
      if (factorialResult.defining.length) {
        context.stat(
          "Fractional design: runs / resolution",
          "Thiết kế phân đoạn: số tổ hợp / độ phân giải",
          `${factorialResult.runs} / ${factorialResult.resolution}`,
        );
        context.stat(
          "Aliases (cannot be separated)",
          "Alias (không tách được)",
          factorialResult.terms
            .map(
              (term) =>
                `${generatorWord(term.mask)} = ${term.alias.map((alia) => (alia.sign < 0 ? "−" : "") + generatorWord(alia.mask)).join(" = ")}`,
            )
            .filter((item) => !item.endsWith("= "))
            .join(" ; "),
        );
        if (factorialResult.resolution < 4) {
          context.note(
            "Resolution III: main effects are mixed with two-factor interactions.",
            "Độ phân giải III: hiệu ứng chính bị trộn với tương tác hai yếu tố.",
          );
        }
      }
      factorialResult.terms.forEach((term) =>
        context.stat(
          `${generatorWord(term.mask)}: effect / coefficient${factorialResult.dfE ? " / p" : ""}`,
          `${generatorWord(term.mask)}: hiệu ứng / hệ số${factorialResult.dfE ? " / p" : ""}`,
          `${context.fmt(term.effect)} / ${context.fmt(term.coef)}${term.p === undefined ? "" : " / " + pText(term.p)}`,
        ),
      );
      if (factorialResult.center) {
        context.stat(
          "Constant (corner mean): coef / SE",
          "Hằng số (trung bình điểm góc): hệ số / SE",
          `${context.fmt(factorialResult.mean)}${factorialResult.se === null ? "" : " / " + context.fmt(factorialResult.se)}`,
        );
        context.stat(
          `Center points (${factorialResult.center.n}), curvature: coef / SE / p`,
          `Điểm tâm (${factorialResult.center.n}), độ cong: hệ số / SE / p`,
          `${context.fmt(factorialResult.center.coef)}${factorialResult.center.se === null ? "" : ` / ${context.fmt(factorialResult.center.se)} / ${pText(factorialResult.center.p)}`}`,
        );
        if (factorialResult.center.p < 0.05) {
          context.note(
            "Significant curvature: a straight-line model is not enough, consider a response surface design (CCD).",
            "Độ cong có ý nghĩa: mô hình bậc nhất không đủ, nên dùng thiết kế bề mặt đáp ứng (CCD).",
          );
        }
      }
      if (factorialResult.r2 !== null) {
        context.stat("R-sq", "R²", `${(factorialResult.r2 * 100).toFixed(2)}%`);
      }
      if (!factorialResult.dfE) {
        context.note(
          "No replicates: significance uses Lenth's pseudo standard error. Replicate runs for real p-values.",
          "Không lặp: mức ý nghĩa dùng sai số giả của Lenth. Muốn có p thật phải chạy lặp.",
        );
      }
      const sorted = factorialResult.terms
        .slice()
        .sort((first, second) => Math.abs(first.effect) - Math.abs(second.effect));
      const generatorWordResults = sorted.map((item) => generatorWord(item.mask));
      const magnitudes = sorted.map((item) => Math.abs(item.effect));
      const title = `Pareto of effects: ${context.head[context.v.y]}`;
      const shapes =
        factorialResult.limit === null
          ? []
          : [
              {
                type: "line",
                x0: factorialResult.limit,
                x1: factorialResult.limit,
                yref: "paper",
                y0: 0,
                y1: 1,
                line: {
                  color: "#404040",
                  dash: "dash",
                },
              },
            ];
      return {
        traces: [
          {
            type: "bar",
            orientation: "h",
            x: magnitudes,
            y: generatorWordResults,
            marker: {
              color: magnitudes.map((magnitude) =>
                factorialResult.limit !== null && magnitude > factorialResult.limit ? "#2F6CB6" : "#CFCFCF",
              ),
            },
          },
        ],
        layout: {
          yaxis: {
            type: "category",
          },
          shapes,
          annotations:
            factorialResult.limit === null
              ? []
              : [
                  {
                    x: factorialResult.limit,
                    yref: "paper",
                    y: 1,
                    yanchor: "bottom",
                    text: `α = 0.05: ${context.fmt(factorialResult.limit)}`,
                    showarrow: false,
                  },
                ],
        },
        legend: false,
        title,
        xTitle: context.tr("Absolute effect", "Độ lớn hiệu ứng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 6))",
          `ax.barh(${callback(generatorWordResults)}, ${callback(magnitudes)})`,
          ...(factorialResult.limit === null
            ? []
            : [`ax.axvline(${factorialResult.limit}, color="red", ls="--")`]),
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "doeplan",
    "Two-level factorial design",
    "Thiết kế giai thừa hai mức",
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
    (context) => {
      const kept = String(context.v.f)
        .split(";")
        .map((part) => part.split(":").map((part) => part.trim()))
        .filter((row) => row[0]);
      const number = Number(String(context.v.r).trim() || 1);
      if (!Number.isInteger(number) || number < 1) {
        context.fail(
          "Replicates must be a whole number of 1 or more.",
          "Số lần lặp phải là số nguyên từ 1 trở lên.",
        );
      }
      if (
        kept.length < 2 ||
        kept.length > 7 ||
        kept.some((row) => row.length !== 3 || !row[1] || !row[2] || row[1] === row[2])
      ) {
        context.fail(
          "Write 2 to 7 factors as name:low:high, separated by ;",
          "Viết 2 đến 7 yếu tố dạng tên:thấp:cao, cách nhau bằng ;",
        );
      }
      if (number < 1 || number > 10) {
        context.fail("Replicates must be 1 to 10.", "Số lần lặp từ 1 đến 10.");
      }
      const keptCount = kept.length;
      const condition = context.v.frac === "half";
      if (condition && keptCount < 3) {
        context.fail("A half fraction needs at least 3 factors.", "Nửa phân đoạn cần ít nhất 3 yếu tố.");
      }
      const items = condition
        ? ["ABCDEFG".slice(0, keptCount - 1)]
        : context.v.frac === "full"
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
            }[context.v.frac][keptCount];
      if (!items) {
        context.fail(
          "This fraction is available for 5 to 7 factors.",
          "Phân đoạn này dùng cho 5 đến 7 yếu tố.",
        );
      }
      const difference = keptCount - items.length;
      const settingsList = Array.from(
        {
          length: 1 << difference,
        },
        (item, index) =>
          items.reduce(
            (total, item, position) =>
              [...item].reduce(
                (total, item) => total * (index & (1 << "ABCDEFG".indexOf(item)) ? 1 : -1),
                1,
              ) > 0
                ? total | (1 << (difference + position))
                : total,
            index,
          ),
      );
      const list = [];
      for (let step = 0; step < number; step++) {
        for (const value of settingsList) {
          list.push([list.length + 1, ...kept.map((row, index) => (value & (1 << index) ? row[2] : row[1]))]);
        }
      }
      if (items.length) {
        context.stat(
          "Generators",
          "Bộ sinh",
          items.map((item, index) => `${"ABCDEFG"[difference + index]} = ${item}`).join(", "),
        );
      }
      let lower = Math.floor(Number(context.v.seed)) || 0;
      if (lower) {
        lower = (Math.abs(lower) % 2147483646) + 1;
        for (let index = list.length - 1; index > 0; index--) {
          lower = (lower * 48271) % 2147483647;
          const remainder = lower % (index + 1);
          [list[index], list[remainder]] = [list[remainder], list[index]];
        }
      }
      const plainTexts = [
        context.tr("Run order", "Thứ tự chạy"),
        context.tr("Std order", "Thứ tự chuẩn"),
        ...kept.map((row) => row[0]),
        context.tr("Response", "Kết quả đo"),
      ].map((item) => window.SPCApp.flat(item));
      const runs = list.map((row, index) => [index + 1, ...row, ""]);
      context.stat("Runs", "Số lần chạy", String(runs.length));
      context.note(
        '"Export Python" or copy the table into Excel, run in this order, fill the response, then use "DOE: analyse".',
        'Chép bảng vào Excel, chạy đúng thứ tự, điền kết quả đo, rồi dùng "DOE: phân tích".',
      );
      const text = [plainTexts, ...runs].map((item) => item.join("\t")).join("\n");
      return {
        traces: [
          {
            type: "table",
            header: {
              values: plainTexts.map(context.safe),
              fill: {
                color: "#E6E6E6",
              },
              line: {
                color: "#404040",
              },
            },
            cells: {
              values: plainTexts.map((plainText, index) =>
                runs.map((run) => context.safe(String(run[index]))),
              ),
              line: {
                color: "#8F8F8F",
              },
            },
          },
        ],
        layout: {
          height: Math.min(900, 140 + runs.length * 26),
        },
        title: `2^${items.length ? `(${keptCount}−${items.length})` : keptCount} × ${number}`,
        py: tablePy(text, plainTexts, runs),
      };
    },
  );
  Extra.types.doeplan.noData = true;
  const predictorColumn = (key, number, pick, optional) =>
    col(
      key,
      `Predictor X${number}${optional ? " (optional)" : ""}`,
      `Biến giải thích X${number}${optional ? " (tuỳ chọn)" : ""}`,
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
      predictorColumn("a", 1, 0),
      predictorColumn("b", 2, 1, true),
      predictorColumn("c", 3, 2, true),
      predictorColumn("d", 4, 0, true),
      predictorColumn("e", 5, 0, true),
      predictorColumn("f", 6, 0, true),
    ],
    (context) => {
      const inputs = ["a", "b", "c", "d", "e", "f"]
        .filter((item) => context.v[item] >= 0)
        .map((validItem) => context.v[validItem]);
      if (new Set(inputs).size !== inputs.length || inputs.includes(context.v.y)) {
        context.fail(
          "Choose a different column for Y and for each X.",
          "Y và mỗi X phải là một cột khác nhau.",
        );
      }
      const numbers = [context.v.y, ...inputs].map((item) => context.num(item));
      const allMatches = numbers[0].map((item, index) => numbers.every((number) => number[index] !== null));
      const [values, ...validNumbers] = numbers.map((number) =>
        number.filter((item, index) => allMatches[index]),
      );
      const regressResult = values.length > validNumbers.length + 1 ? regress(values, validNumbers) : null;
      if (!regressResult) {
        context.fail(
          "Cannot fit: need more rows than predictors, no constant column, and no predictor that is an exact combination of others.",
          "Không khớp được: cần số dòng nhiều hơn số biến, không có cột hằng, và không có biến là tổ hợp đúng của các biến khác.",
        );
      }
      const items = ["Constant", ...inputs.map((input) => context.head[input])];
      context.stat(
        "Equation",
        "Phương trình",
        `${context.head[context.v.y]} = ${context.fmt(regressResult.terms[0].coef)} ${regressResult.terms
          .slice(1)
          .map(
            (item, index) =>
              `${item.coef < 0 ? "−" : "+"} ${context.fmt(Math.abs(item.coef))}·${items[index + 1]}`,
          )
          .join(" ")}`,
      );
      regressResult.terms.forEach((term, index) =>
        context.stat(
          `${items[index]}: coef / SE / T / p${index ? " / VIF" : ""}`,
          `${items[index]}: hệ số / SE / T / p${index ? " / VIF" : ""}`,
          `${context.fmt(term.coef)} / ${context.fmt(term.se)} / ${context.fmt(term.t)} / ${pText(term.p)}${index ? " / " + regressResult.vif[index - 1].toFixed(2) : ""}`,
        ),
      );
      context.stat(
        "S / R-sq / R-sq(adj)",
        "S / R² / R² hiệu chỉnh",
        `${context.fmt(regressResult.s)} / ${(regressResult.r2 * 100).toFixed(2)}% / ${(regressResult.adj * 100).toFixed(2)}%`,
      );
      context.stat(
        "Model F / p",
        "F mô hình / p",
        `${context.fmt(regressResult.f)} / ${pText(regressResult.p)}`,
      );
      if (values.length <= 1000) {
        const total = values.reduce((total, value, index) => {
          const withoutRow = (values) => values.filter((value, position) => position !== index);
          const regressResult =
            total === null ? null : regress(withoutRow(values), validNumbers.map(withoutRow));
          if (regressResult) {
            return (
              total +
              (value -
                regressResult.terms.reduce(
                  (total, term, position) =>
                    total + term.coef * (position ? validNumbers[position - 1][index] : 1),
                  0,
                )) **
                2
            );
          } else {
            return null;
          }
        }, 0);
        const average = meanOf(values);
        const total2 = values.reduce((total, value) => total + (value - average) ** 2, 0);
        if (total !== null && total2 > 0) {
          context.stat("R-sq(pred)", "R² dự báo", `${Math.max(0, (1 - total / total2) * 100).toFixed(2)}%`);
        }
      }
      if (regressResult.vif.some((value) => value > 5)) {
        context.note(
          "VIF > 5: predictors are correlated, so single coefficients are unstable.",
          "VIF > 5: các biến giải thích tương quan nhau nên từng hệ số không ổn định.",
        );
      }
      context.note(
        "Check the residual plots before trusting p-values: they should look random and roughly normal.",
        "Xem đồ thị phần dư trước khi tin p: phải trông ngẫu nhiên và gần chuẩn.",
      );
      const item = Spc.qq(regressResult.resid);
      const minimum = Math.min(...values);
      const maximum = Math.max(...values);
      const maximum2 = Math.max(6, Math.min(30, Math.ceil(Math.sqrt(values.length))));
      const residMinimum = Math.min(...regressResult.resid);
      const width = (Math.max(...regressResult.resid) - residMinimum) / maximum2 || 1;
      const fillResult = Array(maximum2).fill(0);
      regressResult.resid.forEach(
        (value) => fillResult[Math.min(maximum2 - 1, Math.floor((value - residMinimum) / width))]++,
      );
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
      const addPanel = (value, domain, domain2, text2, amount, value2, values) => {
        const text = value ? String(value + 1) : "";
        layout["xaxis" + text] = {
          domain,
          anchor: "y" + text,
          title: {
            text: context.safe(amount),
          },
        };
        layout["yaxis" + text] = {
          domain: domain2,
          anchor: "x" + text,
          title: {
            text: context.safe(value2),
          },
        };
        layout.annotations.push({
          xref: "paper",
          yref: "paper",
          x: (domain[0] + domain[1]) / 2,
          y: domain2[1],
          xanchor: "center",
          yanchor: "bottom",
          text: text2,
          showarrow: false,
        });
        values.forEach((value) =>
          traces.push(
            Object.assign(value, {
              xaxis: "x" + text,
              yaxis: "y" + text,
            }),
          ),
        );
      };
      const pointTrace = (x, y) => ({
        type: "scatter",
        mode: "markers",
        x,
        y,
        marker: {
          color: "#2F6CB6",
        },
      });
      const lineTrace = (x, y) => ({
        type: "scatter",
        mode: "lines",
        x,
        y,
        line: {
          color: "#1C1C1C",
          width: 1,
        },
      });
      const items2 = [0, 0.44];
      const items3 = [0.58, 1];
      const items4 = [0.6, 0.95];
      const items5 = [0.06, 0.4];
      addPanel(0, items2, items4, "Actual vs fitted", "Fitted", context.head[context.v.y], [
        pointTrace(regressResult.fitted, values),
        lineTrace([minimum, maximum], [minimum, maximum]),
      ]);
      addPanel(1, items3, items4, "Residuals vs fitted", "Fitted", "Residual", [
        pointTrace(regressResult.fitted, regressResult.resid),
        lineTrace([Math.min(...regressResult.fitted), Math.max(...regressResult.fitted)], [0, 0]),
      ]);
      addPanel(2, items2, items5, "Normal probability plot", "Residual", "z", [
        pointTrace(item.x, item.z),
        lineTrace(
          [item.x[0], item.x[item.x.length - 1]],
          [(item.x[0] - item.mean) / item.sd, (item.x[item.x.length - 1] - item.mean) / item.sd],
        ),
      ]);
      addPanel(3, items3, items5, "Residual histogram", "Residual", "Count", [
        {
          type: "bar",
          x: fillResult.map((item, index) => residMinimum + width * (index + 0.5)),
          y: fillResult,
          width,
          marker: {
            color: "#9AC8EC",
          },
        },
      ]);
      const title = `Regression: ${context.head[context.v.y]}`;
      return {
        traces,
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(2, 2, figsize=(11, 8))",
          `axes[0, 0].plot(${callback(regressResult.fitted)}, ${callback(values)}, "o")`,
          `axes[0, 1].plot(${callback(regressResult.fitted)}, ${callback(regressResult.resid)}, "o")`,
          'axes[0, 1].axhline(0, color="red")',
          `axes[0, 0].plot(${callback([minimum, maximum])}, ${callback([minimum, maximum])}, color="red", lw=1)`,
          `axes[1, 0].plot(${callback([item.x[0], item.x[item.x.length - 1]])}, ${callback([(item.x[0] - item.mean) / item.sd, (item.x[item.x.length - 1] - item.mean) / item.sd])}, color="red", lw=1)`,
          'for ax, t, xl, yl in zip(axes.flat, ["Actual vs fitted", "Residuals vs fitted", "Normal probability plot", "Residual histogram"], ["Fitted", "Fitted", "Residual", "Residual"], ["Actual", "Residual", "z", "Count"]):',
          "    ax.set(title=t, xlabel=xl, ylabel=yl)",
          `axes[1, 0].plot(${callback(item.x)}, ${callback(item.z)}, "o")`,
          `axes[1, 1].hist(${callback(regressResult.resid)}, bins=${maximum2})`,
          `fig.suptitle(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "nonpar",
    "Nonparametric group comparison",
    "So sánh nhóm phi tham số",
    "nonparametric",
    [measurementInput, groupInput, CONF],
    (context) => {
      const { names, groups } = readGroups(context);
      const confResult = conf(context);
      let pValue;
      context.note(
        "Boxplot quartiles use linear interpolation at position (n + 1)p; whiskers extend to the furthest value within 1.5 × IQR. Other tools may use a different quartile convention.",
        "Tứ phân vị boxplot nội suy tuyến tính tại vị trí (n + 1)p; râu kéo tới giá trị xa nhất trong 1,5 × IQR. Công cụ khác có thể dùng quy ước tứ phân vị khác.",
      );
      if (groups.length === 2) {
        const mannWhitneyResult = mannWhitney(groups[0], groups[1]);
        pValue = mannWhitneyResult.p;
        context.stat(
          ...(mannWhitneyResult.exact
            ? ["Mann-Whitney: W / p (exact)", "Mann-Whitney: W / p (chính xác)"]
            : ["Mann-Whitney: W / p (normal approximation)", "Mann-Whitney: W / p (xấp xỉ chuẩn)"]),
          `${context.fmt(mannWhitneyResult.w)} / ${pText(mannWhitneyResult.p)}`,
        );
      } else {
        const kruskalResult = kruskal(groups);
        pValue = kruskalResult.p;
        context.stat(
          "Kruskal-Wallis: H / DF / p",
          "Kruskal-Wallis: H / bậc tự do / p",
          `${context.fmt(kruskalResult.h)} / ${kruskalResult.df} / ${pText(kruskalResult.p)}`,
        );
      }
      groups.forEach((group, index) =>
        context.stat(
          `${names[index]}: N / median`,
          `${names[index]}: N / trung vị`,
          `${group.length} / ${context.fmt(median(group))}`,
        ),
      );
      showConclusion(context, pValue, confResult);
      if (groups.some((group) => group.length < 5)) {
        context.note(
          "Groups with fewer than 5 values: the approximate p-value is rough.",
          "Nhóm dưới 5 giá trị: p xấp xỉ khá thô.",
        );
      }
      const mapped = names.map(context.safe);
      const title = `${groups.length === 2 ? "Mann-Whitney" : "Kruskal-Wallis"}: ${context.head[context.v.y]}`;
      return {
        traces: groups.map((group, index) =>
          quartileBox({
            type: "box",
            y: group,
            x: group.map(() => mapped[index]),
            name: mapped[index],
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
        yTitle: context.head[context.v.y],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.boxplot(${callback(groups)})`,
          `ax.set_xticks(range(1, ${groups.length + 1}), ${callback(names.map(String))})`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "wilcoxon",
    "Wilcoxon signed-rank test",
    "Kiểm định Wilcoxon",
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
    (context) => {
      const measurementValues = context.num(context.v.a);
      const pairedValues = context.v.b >= 0 ? context.num(context.v.b) : null;
      const confResult = conf(context);
      const number2 = pairedValues ? 0 : number(context, "mu", "the target median", "trung vị mục tiêu");
      const validDifferences = measurementValues
        .map((measurementValue, index) =>
          measurementValue === null || (pairedValues && pairedValues[index] === null)
            ? null
            : decimalDifference(measurementValue, pairedValues ? pairedValues[index] : number2),
        )
        .filter((difference) => difference !== null);
      if (validDifferences.filter((validDifference) => validDifference !== 0).length < 5) {
        context.fail("Needs at least 5 differences that are not zero.", "Cần ít nhất 5 chênh lệch khác 0.");
      }
      const wilcoxonResult = wilcoxon(validDifferences);
      const text = pairedValues
        ? `${context.head[context.v.a]} − ${context.head[context.v.b]}`
        : `${context.head[context.v.a]} − ${number2}`;
      context.stat(
        "N used / median difference",
        "N dùng / trung vị chênh lệch",
        `${wilcoxonResult.n} / ${context.fmt(median(validDifferences))}`,
      );
      if (wilcoxonResult.center !== null) {
        context.stat(
          "Centre of the differences (Hodges-Lehmann)",
          "Tâm của chênh lệch (Hodges-Lehmann)",
          context.fmt(wilcoxonResult.center),
        );
      }
      context.stat(
        ...(wilcoxonResult.exact
          ? ["Sum of positive ranks / p (exact)", "Tổng hạng dương / p (chính xác)"]
          : ["Sum of positive ranks / p (normal approximation)", "Tổng hạng dương / p (xấp xỉ chuẩn)"]),
        `${context.fmt(wilcoxonResult.plus)} / ${pText(wilcoxonResult.p)}`,
      );
      showConclusion(context, wilcoxonResult.p, confResult);
      const title = `Wilcoxon: ${text}`;
      return {
        traces: [
          {
            type: "histogram",
            x: validDifferences,
            name: text,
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
                color: "#404040",
                dash: "dash",
              },
            },
          ],
        },
        legend: false,
        title,
        xTitle: context.tr("Difference", "Chênh lệch"),
        yTitle: context.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${callback(validDifferences)})`,
          'ax.axvline(0, color="red", ls="--")',
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "power",
    "Power and sample size",
    "Lực kiểm định và cỡ mẫu",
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
    (context) => {
      const test = context.v.kind;
      const contextNumber = number(context, "diff", "the difference", "chênh lệch");
      const number2 = number(context, "sd", "the standard deviation", "độ lệch chuẩn");
      const number4 = number(context, "power", "the power", "lực kiểm định");
      const number3 = number(context, "alpha", "alpha", "alpha");
      if (!(number4 > 0.05) || !(number4 < 0.9999) || !(number3 > 0) || !(number3 < 0.5)) {
        context.fail(
          "Power must be 0.05–0.9999 and α 0–0.5.",
          "Lực kiểm định từ 0,05 đến 0,9999, α từ 0 đến 0,5.",
        );
      }
      if (
        !(test === "p2"
          ? contextNumber > 0 && contextNumber < 1 && number2 > 0 && number2 < 1 && contextNumber !== number2
          : contextNumber !== 0 && number2 > 0)
      ) {
        context.fail(
          test === "p2"
            ? "Enter two different proportions between 0 and 1."
            : "Difference must not be 0 and standard deviation must be positive.",
          test === "p2"
            ? "Nhập hai tỉ lệ khác nhau trong khoảng 0 đến 1."
            : "Chênh lệch khác 0 và độ lệch chuẩn phải dương.",
        );
      }
      const powerAt = (value) =>
        test === "p2"
          ? powerP(contextNumber, number2, value, number3)
          : powerT(contextNumber, number2, value, test === "t2", number3);
      const sampleSizeResult = sampleSize(powerAt, number4);
      if (sampleSizeResult === null || sampleSizeResult > 100000) {
        context.fail(
          "The required sample is above 100 000: the difference is too small.",
          "Cỡ mẫu cần thiết trên 100.000: chênh lệch quá nhỏ.",
        );
      }
      context.stat(
        test === "t1" ? "Sample size" : "Sample size per group",
        test === "t1" ? "Cỡ mẫu" : "Cỡ mẫu mỗi nhóm",
        String(sampleSizeResult),
      );
      context.stat("Actual power", "Lực kiểm định thực đạt", powerAt(sampleSizeResult).toFixed(4));
      const maximum = Math.max(10, Math.ceil(sampleSizeResult * 1.8));
      const x = [
        ...new Set(
          Array.from(
            {
              length: 60,
            },
            (item, index) => Math.round(2 + ((maximum - 2) * index) / 59),
          ),
        ),
      ];
      const y = x.map(powerAt);
      const title = `Power curve (n = ${sampleSizeResult})`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x,
            y,
            line: {
              color: "#2F6CB6",
            },
          },
          {
            type: "scatter",
            mode: "markers",
            x: [sampleSizeResult],
            y: [powerAt(sampleSizeResult)],
            marker: {
              color: "#1C1C1C",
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
        xTitle: context.tr("Sample size", "Cỡ mẫu"),
        yTitle: context.tr("Power", "Lực kiểm định"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x)}, ${callback(y)})`,
          `ax.plot([${sampleSizeResult}], [${powerAt(sampleSizeResult)}], "ro")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  Extra.types.power.noData = true;
  add(
    "rsm",
    "Response surface analysis",
    "Phân tích mặt đáp ứng",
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
    (context) => {
      const validInputs = ["a", "b", "c", "d"].map((item) => context.v[item]).filter((input) => input >= 0);
      if (new Set(validInputs).size !== validInputs.length || validInputs.includes(context.v.y)) {
        context.fail(
          "Choose a different column for the response and for each factor.",
          "Đáp ứng và mỗi yếu tố phải là một cột khác nhau.",
        );
      }
      const numbers = [context.v.y, ...validInputs].map((item) => context.num(item));
      const allMatches = numbers[0].map((item, index) => numbers.every((number) => number[index] !== null));
      const [values, ...validNumbers] = numbers.map((number) =>
        number.filter((item, index) => allMatches[index]),
      );
      const rsmResult = values.length ? rsm(values, validNumbers) : null;
      if (!rsmResult) {
        context.fail(
          "Cannot fit a quadratic surface: each factor needs at least 3 levels and there must be more runs than terms (for example a central composite design).",
          "Không khớp được mặt bậc hai: mỗi yếu tố cần ít nhất 3 mức và số lần chạy phải nhiều hơn số số hạng (ví dụ thiết kế tổ hợp trung tâm, CCD).",
        );
      }
      const headEntries = validInputs.map((validInput) => context.head[validInput]);
      const termName = (name) =>
        name.length === 1
          ? headEntries[name[0]]
          : name[0] === name[1]
            ? `${headEntries[name[0]]}²`
            : `${headEntries[name[0]]} × ${headEntries[name[1]]}`;
      context.stat(
        "Coding",
        "Mã hoá",
        headEntries
          .map(
            (headEntry, index) =>
              `${headEntry}: −1 = ${context.fmt(rsmResult.mid[index] - rsmResult.half[index])}, +1 = ${context.fmt(rsmResult.mid[index] + rsmResult.half[index])}`,
          )
          .join(" ; "),
      );
      rsmResult.fit.terms.forEach((term, index) =>
        context.stat(
          `${index ? termName(rsmResult.names[index - 1]) : "Constant"}: coded coef / p`,
          `${index ? termName(rsmResult.names[index - 1]) : "Hằng số"}: hệ số mã hoá / p`,
          `${context.fmt(term.coef)} / ${pText(term.p)}`,
        ),
      );
      context.stat(
        "S / R-sq / R-sq(adj)",
        "S / R² / R² hiệu chỉnh",
        `${context.fmt(rsmResult.fit.s)} / ${(rsmResult.fit.r2 * 100).toFixed(2)}% / ${(rsmResult.fit.adj * 100).toFixed(2)}%`,
      );
      const table = rsmResult.table;
      const testRowText = (item) =>
        `${item.df} / ${context.fmt(item.ss)} / ${context.fmt(item.ms)} / ${context.fmt(item.f)} / ${pText(item.p)}`;
      const sourceRowText = (item) =>
        `${item.df} / ${context.fmt(item.ss)}${item.ms === undefined ? "" : ` / ${context.fmt(item.ms)}`}`;
      context.stat(
        "Model: DF / Adj SS / MS / F / p",
        "Mô hình: bậc tự do / SS hiệu chỉnh / MS / F / p",
        testRowText(table.model),
      );
      [
        ["Linear terms", "Các số hạng bậc một"],
        ["Square terms", "Các số hạng bình phương"],
        ["Interactions", "Các tương tác"],
      ].forEach(
        ([value, amount], index) =>
          table.blocks[index] &&
          context.stat(
            `${value}: DF / Adj SS / MS / F / p`,
            `${amount}: bậc tự do / SS hiệu chỉnh / MS / F / p`,
            testRowText(table.blocks[index]),
          ),
      );
      context.stat("Residual: DF / SS / MS", "Sai số: bậc tự do / SS / MS", sourceRowText(table.error));
      if (table.lack) {
        context.stat("Lack of fit: DF / SS", "Thiếu khớp: bậc tự do / SS", sourceRowText(table.lack));
      }
      if (table.pure) {
        context.stat(
          "Pure error: DF / SS / MS",
          "Sai số thuần: bậc tự do / SS / MS",
          sourceRowText(table.pure),
        );
      }
      context.stat("Total: DF / SS", "Tổng: bậc tự do / SS", sourceRowText(table.total));
      context.stat(
        "Equation in real units",
        "Phương trình theo đơn vị thật",
        `${context.fmt(rsmResult.real.c)}${rsmResult.names.map((name, index) => ` ${rsmResult.real.t[index] < 0 ? "−" : "+"} ${context.fmt(Math.abs(rsmResult.real.t[index]))}·${termName(name)}`).join("")}`,
      );
      if (rsmResult.lack) {
        context.stat(
          "Lack of fit: F / p",
          "Thiếu khớp: F / p",
          `${context.fmt(rsmResult.lack.f)} / ${pText(rsmResult.lack.p)}`,
        );
      } else {
        context.note(
          "No replicated points: lack of fit cannot be tested.",
          "Không có điểm lặp: không kiểm được thiếu khớp.",
        );
      }
      if (rsmResult.point) {
        const stationaryPoint = rsmResult.eig.every((value) => value < 0)
          ? ["maximum", "cực đại"]
          : rsmResult.eig.every((value) => value > 0)
            ? ["minimum", "cực tiểu"]
            : ["saddle point", "điểm yên ngựa"];
        const allMatch = rsmResult.point.every((item) => Math.abs(item) <= 1);
        context.stat(
          "Stationary point",
          "Điểm dừng",
          `${headEntries.map((headEntry, index) => `${headEntry} = ${context.fmt(rsmResult.mid[index] + rsmResult.half[index] * rsmResult.point[index])}`).join(", ")} → ${context.fmt(rsmResult.at(rsmResult.point))} (${context.tr(stationaryPoint[0], stationaryPoint[1])})`,
        );
        if (!allMatch) {
          context.note(
            "The stationary point is outside the tested range: do not trust it, move the experiment in that direction instead.",
            "Điểm dừng nằm ngoài vùng đã thử: đừng tin, hãy dời thí nghiệm về hướng đó.",
          );
        }
      }
      const list = Array.from(
        {
          length: 41,
        },
        (item, index) => index / 20 - 1,
      );
      const totals = list.map((value) => rsmResult.mid[0] + rsmResult.half[0] * value);
      const totals2 = list.map((value) => rsmResult.mid[1] + rsmResult.half[1] * value);
      const entries = list.map((item) =>
        list.map((entry) => rsmResult.at([entry, item, 0, 0].slice(0, validNumbers.length))),
      );
      const title = `Response surface: ${context.head[context.v.y]}${headEntries.length > 2 ? ` (${headEntries.slice(2).join(", ")} = ${context.tr("centre", "giữa")})` : ""}`;
      return {
        traces: [
          {
            type: "contour",
            x: totals,
            y: totals2,
            z: entries,
            colorscale: window.HEATSCALE || "Viridis",
            ncontours: 16,
            contours: {
              showlabels: true,
            },
          },
          {
            type: "scatter",
            mode: "markers",
            x: validNumbers[0],
            y: validNumbers[1],
            marker: {
              color: "#1C1C1C",
              size: 6,
              symbol: "circle-open",
            },
            name: "runs",
          },
        ],
        layout: {},
        legend: false,
        title,
        xTitle: headEntries[0],
        yTitle: headEntries[1],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 6))",
          `cs = ax.contourf(${callback(totals)}, ${callback(totals2)}, ${callback(entries)}, 16)`,
          "fig.colorbar(cs)",
          `ax.plot(${callback(validNumbers[0])}, ${callback(validNumbers[1])}, "ko", mfc="none")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "rsmplan",
    "Response surface design",
    "Thiết kế mặt đáp ứng",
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
    (context) => {
      const items = String(context.v.f)
        .split(";")
        .map((part) => part.split(":").map((part) => part.trim()))
        .filter((row) => row[0])
        .map((row) => [
          row[0],
          Number((row[1] || "").replace(",", ".")),
          Number((row[2] || "").replace(",", ".")),
          row.length,
        ]);
      const itemCount = items.length;
      const numberLower = Math.floor(Number(context.v.c));
      if (
        itemCount < 2 ||
        itemCount > (context.v.alpha === "bbd" ? 5 : 4) ||
        (context.v.alpha === "bbd" && itemCount < 3) ||
        items.some((item) => item[3] !== 3 || !(item[2] > item[1]))
      ) {
        context.fail(
          "Write 2 to 4 numeric factors as name:low:high with low < high, separated by ;",
          "Viết 2 đến 4 yếu tố số dạng tên:thấp:cao (thấp < cao), cách nhau bằng ;",
        );
      }
      if (!(numberLower >= 0) || !(numberLower <= 20)) {
        context.fail("Centre points must be 0 to 20.", "Số điểm tâm từ 0 đến 20.");
      }
      const runs2 = context.v.alpha === "rot" ? Math.pow(1 << itemCount, 0.25) : 1;
      const list = [];
      if (context.v.alpha === "bbd") {
        for (let step = 0; step < itemCount; step++) {
          for (let step2 = step + 1; step2 < itemCount; step2++) {
            for (const [part, part2] of [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ]) {
              list.push(items.map((item, index) => (index === step ? part : index === step2 ? part2 : 0)));
            }
          }
        }
      } else {
        for (let step = 0; step < 1 << itemCount; step++) {
          list.push(items.map((item, index) => (step & (1 << index) ? 1 : -1)));
        }
        for (let step = 0; step < itemCount; step++) {
          for (const item of [-runs2, runs2]) {
            list.push(items.map((entry, index) => (index === step ? item : 0)));
          }
        }
      }
      for (let step = 0; step < numberLower; step++) {
        list.push(items.map(() => 0));
      }
      const items2 = list.map((row, index) => [
        index + 1,
        ...row.map(
          (value, index) =>
            +(
              (items[index][1] + items[index][2]) / 2 +
              (value * (items[index][2] - items[index][1])) / 2
            ).toFixed(4),
        ),
      ]);
      let lower = Math.floor(Number(context.v.seed)) || 0;
      if (lower) {
        lower = (Math.abs(lower) % 2147483646) + 1;
        for (let index = items2.length - 1; index > 0; index--) {
          lower = (lower * 48271) % 2147483647;
          const remainder = lower % (index + 1);
          [items2[index], items2[remainder]] = [items2[remainder], items2[index]];
        }
      }
      const plainTexts = [
        context.tr("Run order", "Thứ tự chạy"),
        context.tr("Std order", "Thứ tự chuẩn"),
        ...items.map((item) => item[0]),
        context.tr("Response", "Kết quả đo"),
      ].map((item) => window.SPCApp.flat(item));
      const runs = items2.map((item, index) => [index + 1, ...item, ""]);
      context.stat("Runs / alpha", "Số lần chạy / alpha", `${runs.length} / ${context.fmt(runs2)}`);
      context.note(
        'Run in this order, fill the response, then use "DOE: response surface".',
        'Chạy đúng thứ tự, điền kết quả đo, rồi dùng "DOE: mặt đáp ứng".',
      );
      const text = [plainTexts, ...runs].map((item) => item.join("\t")).join("\n");
      return {
        traces: [
          {
            type: "table",
            header: {
              values: plainTexts.map(context.safe),
              fill: {
                color: "#E6E6E6",
              },
              line: {
                color: "#404040",
              },
            },
            cells: {
              values: plainTexts.map((plainText, index) =>
                runs.map((run) => context.safe(String(run[index]))),
              ),
              line: {
                color: "#8F8F8F",
              },
            },
          },
        ],
        layout: {
          height: Math.min(900, 140 + runs.length * 26),
        },
        title: `CCD ${itemCount} × ${runs.length}`,
        py: tablePy(text, plainTexts, runs),
      };
    },
  );
  Extra.types.rsmplan.noData = true;
  add(
    "johnson",
    "Johnson capability",
    "Năng lực quá trình Johnson",
    "johnson",
    [
      col("c", "Measurement column", "Cột số đo", {
        pick: 0,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
    ],
    (context) => {
      const kept = context.num(context.v.c).filter((measurementValue) => measurementValue !== null);
      if (kept.length < 25) {
        context.fail("Needs at least 25 values.", "Cần ít nhất 25 giá trị.");
      }
      const optionalNumber = (index, value, optionalNumber) =>
        String(context.v[index]).trim() === "" ? null : number(context, index, value, optionalNumber);
      const optionalNumberResult = optionalNumber("lsl", "LSL", "LSL");
      const optionalNumberResult2 = optionalNumber("usl", "USL", "USL");
      if (
        optionalNumberResult !== null &&
        optionalNumberResult2 !== null &&
        !(optionalNumberResult2 > optionalNumberResult)
      ) {
        context.fail("USL must be larger than LSL.", "USL phải lớn hơn LSL.");
      }
      const johnsonResult = johnson(kept);
      if (!johnsonResult) {
        context.fail(
          "No Johnson transformation fits these data (too few distinct values, or too discrete).",
          "Không tìm được biến đổi Johnson cho dữ liệu này (quá ít giá trị khác nhau, hoặc quá rời rạc).",
        );
      }
      const normality = Spc.andersonDarling(kept);
      const average = meanOf(johnsonResult.y);
      const deviation = Math.sqrt(variance(johnsonResult.y));
      context.stat(
        "Family / γ, η, ε, λ",
        "Họ / γ, η, ε, λ",
        `${johnsonResult.type} / ${context.fmt(johnsonResult.gamma)}, ${context.fmt(johnsonResult.eta)}, ${context.fmt(johnsonResult.eps)}, ${context.fmt(johnsonResult.lambda)}`,
      );
      context.stat(
        "Anderson-Darling p: before → after",
        "p Anderson-Darling: trước → sau",
        `${pText(normality.p)} → ${pText(johnsonResult.p)}`,
      );
      const entry = optionalNumberResult === null ? null : johnsonResult.at(optionalNumberResult);
      const entry2 = optionalNumberResult2 === null ? null : johnsonResult.at(optionalNumberResult2);
      const list = [];
      if (entry !== null) {
        list.push((average - entry) / (deviation * 3));
      }
      if (entry2 !== null) {
        list.push((entry2 - average) / (deviation * 3));
      }
      if (list.length) {
        const minimum = Math.min(...list);
        const formatLimit = (value) =>
          Number.isFinite(value)
            ? context.fmt(value)
            : context.tr(
                "not defined (limit beyond the fitted bound)",
                "không xác định (giới hạn ngoài biên đã khớp)",
              );
        if (entry !== null && entry2 !== null) {
          context.stat("Pp (overall)", "Pp (toàn bộ)", formatLimit((entry2 - entry) / (deviation * 6)));
        }
        context.stat("Ppk (overall)", "Ppk (toàn bộ)", formatLimit(minimum));
        const expectedPPMOutOfSpec =
          ((entry === null ? 0 : Spc.normCdf((entry - average) / deviation)) +
            (entry2 === null ? 0 : 1 - Spc.normCdf((entry2 - average) / deviation))) *
          1000000;
        context.stat(
          "Expected PPM out of spec",
          "PPM ngoài giới hạn dự kiến",
          context.fmt(expectedPPMOutOfSpec),
        );
        if ([entry, entry2].some((item) => item !== null && !Number.isFinite(item))) {
          context.note(
            "A spec limit lies beyond the bounds of the fitted SB curve: that side is predicted to have no defects. Treat with caution.",
            "Một giới hạn nằm ngoài biên của đường SB đã khớp: phía đó được dự đoán không có lỗi. Nên thận trọng.",
          );
        }
      }
      if (johnsonResult.p < 0.05) {
        context.note(
          "Even after transforming, the data do not look normal: do not use these indices.",
          "Biến đổi xong vẫn không chuẩn: đừng dùng các chỉ số này.",
        );
      }
      context.note(
        "Check the control chart first: capability only means something for a stable process.",
        "Kiểm biểu đồ kiểm soát trước: năng lực chỉ có nghĩa khi quá trình ổn định.",
      );
      Spc.qq(kept);
      Spc.qq(johnsonResult.y);
      const traces = [];
      const layout = {
        showlegend: false,
        annotations: [],
        shapes: [],
      };
      [
        [kept, "Original", [0, 0.46], ""],
        [johnsonResult.y, `Johnson ${johnsonResult.type}`, [0.54, 1], "2"],
      ].forEach(([x, text2, domain, text]) => {
        traces.push({
          type: "histogram",
          x,
          xaxis: "x" + text,
          yaxis: "y" + text,
          marker: {
            color: "#9AC8EC",
          },
        });
        layout["xaxis" + text] = {
          domain,
          anchor: "y" + text,
        };
        layout["yaxis" + text] = {
          anchor: "x" + text,
        };
        layout.annotations.push({
          xref: "paper",
          yref: "paper",
          x: (domain[0] + domain[1]) / 2,
          y: 1,
          xanchor: "center",
          yanchor: "bottom",
          text: text2,
          showarrow: false,
        });
      });
      [
        [optionalNumberResult, "x"],
        [optionalNumberResult2, "x"],
        [entry, "x2"],
        [entry2, "x2"],
      ].forEach(([value, xref]) => {
        if (value !== null && Number.isFinite(value)) {
          layout.shapes.push({
            type: "line",
            xref,
            yref: "paper",
            x0: value,
            x1: value,
            y0: 0,
            y1: 1,
            line: {
              color: "#404040",
              dash: "dash",
            },
          });
        }
      });
      const title = `Johnson: ${context.head[context.v.c]}`;
      return {
        traces,
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(1, 2, figsize=(11, 4.5))",
          `axes[0].hist(${callback(kept)})`,
          `axes[1].hist(${callback(johnsonResult.y)})`,
          ...[
            [0, optionalNumberResult],
            [0, optionalNumberResult2],
            [1, entry],
            [1, entry2],
          ]
            .filter(([, value]) => value !== null && Number.isFinite(value))
            .map(([value, amount]) => `axes[${value}].axvline(${amount}, color="red", ls="--")`),
          'axes[0].set_title("Original")',
          `axes[1].set_title("Johnson ${johnsonResult.type}")`,
          `fig.suptitle(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "capsummary",
    "Process capability summary",
    "Tổng hợp năng lực quá trình",
    "capability summary",
    [
      col("c", "Measurement column (in time order)", "Cột đo (theo thứ tự thời gian)"),
      num("n", "Subgroup size (1 = individuals)", "Cỡ nhóm con (1 = đo đơn)", 1),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      text("target", "Target (optional, for Cpm)", "Mục tiêu (tuỳ chọn, cho Cpm)", ""),
    ],
    (context) => {
      const number = Number(String(context.v.n).trim() || 1);
      if (!Number.isInteger(number) || number < 1) {
        context.fail(
          "Subgroup size must be a whole number of 1 or more.",
          "Cỡ nhóm con phải là số nguyên từ 1 trở lên.",
        );
      }
      if (!(number >= 1) || !(number <= 25)) {
        context.fail("Subgroup size must be 1 to 25.", "Cỡ nhóm con từ 1 đến 25.");
      }
      const measurementValues = context.num(context.v.c);
      while (measurementValues.length && measurementValues[measurementValues.length - 1] === null) {
        measurementValues.pop();
      }
      const position = measurementValues.indexOf(null);
      if (number > 1 && position >= 0) {
        context.fail(
          `Data row ${position + 1} is empty or not a number; subgroups follow row order.`,
          `Dòng dữ liệu ${position + 1} trống hoặc không phải số; nhóm con chia theo thứ tự dòng.`,
        );
      }
      const y = measurementValues.filter((measurementValue) => measurementValue !== null);
      if (y.length < 8 || ssq(y) === 0) {
        context.fail(
          "Needs at least 8 values that are not all equal.",
          "Cần ít nhất 8 giá trị, không bằng nhau hết.",
        );
      }
      const skippedResult = context.skipped(context.v.c);
      if (skippedResult) {
        context.note(`${skippedResult} empty cells skipped.`, `Bỏ qua ${skippedResult} ô trống.`);
      }
      const readLimit = (text) => {
        const text2 = String(context.v[text]).trim().replace(",", ".");
        if (!text2) {
          return null;
        }
        const number = Number(text2);
        if (!Number.isFinite(number)) {
          context.fail(`${text.toUpperCase()} is not a number.`, `${text.toUpperCase()} không phải là số.`);
        }
        return number;
      };
      const limit = readLimit("lsl");
      const limit2 = readLimit("usl");
      const limit3 = readLimit("target");
      if (limit === null && limit2 === null) {
        context.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (limit !== null && limit2 !== null && limit >= limit2) {
        context.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      const average = meanOf(y);
      const deviation = Math.sqrt(variance(y));
      let settings;
      let settings2;
      let sigma;
      if (number === 1) {
        const chartLimits = Core.imr(y);
        const magnitudes = y.slice(1).map((value, index) => Math.abs(value - y[index]));
        sigma = chartLimits.sigma;
        settings = {
          label: "I",
          y,
          cl: chartLimits.center,
          ucl: chartLimits.center + chartLimits.sigma * 3,
          lcl: chartLimits.center - chartLimits.sigma * 3,
        };
        settings2 = {
          label: "MR",
          y: magnitudes,
          cl: meanOf(magnitudes),
          ucl: meanOf(magnitudes) * 3.267,
          lcl: 0,
          from: 2,
        };
      } else {
        const label = number <= 8 ? "R" : "S";
        const xbarResult = Spc.xbar(y, number, label, 0);
        if (!xbarResult) {
          context.fail("Needs at least 2 full subgroups.", "Cần ít nhất 2 nhóm đủ.");
        }
        sigma = Spc.pooledSigma(y, number);
        settings = {
          label: "Xbar",
          y: xbarResult.means,
          cl: xbarResult.center,
          ucl: xbarResult.ucl,
          lcl: xbarResult.lcl,
        };
        settings2 = {
          label,
          y: xbarResult.spreads,
          cl: xbarResult.sBar,
          ucl: xbarResult.sUcl,
          lcl: xbarResult.sLcl,
        };
      }
      if (!(sigma > 0)) {
        context.fail("No variation within subgroups.", "Trong nhóm con không có biến động.");
      }
      const outsideLimits = (settings) =>
        settings.y
          .map((value, index) => (value > settings.ucl || value < settings.lcl ? index : -1))
          .filter((index) => index >= 0);
      const cpFor = (deviation) =>
        limit !== null && limit2 !== null ? (limit2 - limit) / (deviation * 6) : null;
      const cpkFor = (deviation) =>
        Math.min(
          limit2 === null ? Infinity : (limit2 - average) / (deviation * 3),
          limit === null ? Infinity : (average - limit) / (deviation * 3),
        );
      const formatIndex = (value) => (value === null ? "—" : value.toFixed(2));
      const cpkForResult = cpkFor(sigma);
      const cpkIntervalResult = Spc.cpkInterval(cpkForResult, y.length, Spc.withinDf(y.length, number));
      const observedPpm =
        (y.filter((value) => (limit !== null && value < limit) || (limit2 !== null && value > limit2))
          .length *
          1000000) /
        y.length;
      const normality = Spc.andersonDarling(y);
      context.stat("N / mean", "N / trung bình", `${y.length} / ${context.fmt(average)}`);
      context.stat(
        "StDev within / overall",
        "Độ lệch chuẩn trong nhóm / toàn bộ",
        `${context.fmt(sigma)} / ${context.fmt(deviation)}`,
      );
      context.stat(
        "Potential (within): Cp / Cpk",
        "Tiềm năng (trong nhóm): Cp / Cpk",
        `${formatIndex(cpFor(sigma))} / ${formatIndex(cpkForResult)}`,
      );
      context.stat(
        "Overall: Pp / Ppk",
        "Toàn bộ: Pp / Ppk",
        `${formatIndex(cpFor(deviation))} / ${formatIndex(cpkFor(deviation))}`,
      );
      if (limit !== null && limit2 !== null) {
        context.stat(
          "Ca, centring (0% = centred, 100% = on the limit)",
          "Ca, độ lệch tâm (0% = đúng tâm, 100% = chạm giới hạn)",
          `${(((average - (limit + limit2) / 2) * 100) / ((limit2 - limit) / 2)).toFixed(1)}%`,
        );
      }
      if (limit3 !== null && limit !== null && limit2 !== null) {
        context.stat(
          "Cpm",
          "Cpm",
          formatIndex(
            (limit2 - limit) /
              (Math.sqrt((variance(y) * (y.length - 1)) / y.length + (average - limit3) ** 2) * 6),
          ),
        );
      }
      context.stat(
        "Cpk 95% interval",
        "Khoảng tin cậy 95% của Cpk",
        `${formatIndex(cpkIntervalResult[0])} … ${formatIndex(cpkIntervalResult[1])}`,
      );
      context.stat(
        "Sigma level Z = 3 × Cpk (within, short term)",
        "Mức sigma Z = 3 × Cpk (trong nhóm, ngắn hạn)",
        formatIndex(cpkForResult * 3),
      );
      context.stat(
        "PPM observed / within / overall",
        "PPM quan sát / trong nhóm / toàn bộ",
        `${observedPpm.toFixed(0)} / ${Spc.ppm(average, sigma, limit, limit2).toFixed(0)} / ${Spc.ppm(average, deviation, limit, limit2).toFixed(0)}`,
      );
      context.stat(
        "Anderson-Darling p",
        "Giá trị p Anderson-Darling",
        normality ? (normality.p < 0.005 ? "< 0.005" : normality.p.toFixed(3)) : "—",
      );
      const pointsOutsideLimits = [settings, settings2].map(
        (item) =>
          `${item.label}: ${
            outsideLimits(item)
              .map((value) => value + (item.from || 1))
              .slice(0, 20)
              .join(", ") || "—"
          }`,
      );
      context.stat("Points outside limits", "Điểm ngoài giới hạn", pointsOutsideLimits.join(" · "));
      if (outsideLimits(settings).length || outsideLimits(settings2).length) {
        context.note(
          "The process is not in control: capability indices are not trustworthy until the causes are removed.",
          "Quá trình chưa ổn định: chỉ số năng lực chưa đáng tin cho đến khi loại được nguyên nhân.",
        );
      }
      const coarseResult = Spc.coarse(y, limit, limit2);
      if (coarseResult) {
        context.note(...coarseResult);
      }
      if (normality && normality.p < 0.05) {
        context.note(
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
      const addPanel = (value, domain, item, message) => {
        const text = value ? String(value + 1) : "";
        layout["xaxis" + text] = {
          domain,
          anchor: "y" + text,
        };
        layout["yaxis" + text] = {
          domain: item,
          anchor: "x" + text,
        };
        layout.annotations.push({
          xref: "paper",
          yref: "paper",
          x: (domain[0] + domain[1]) / 2,
          y: item[1],
          xanchor: "center",
          yanchor: "bottom",
          text: message,
          showarrow: false,
          font: {
            size: 13,
          },
        });
        return {
          xaxis: "x" + text,
          yaxis: "y" + text,
        };
      };
      const items4 = [0, 0.56];
      const items2 = [0.72, 1];
      const items = [
        [0.73, 0.96],
        [0.38, 0.62],
        [0.02, 0.27],
      ];
      const addControlChart = (amount, settings, item, message, value2) => {
        const addPanelResult = addPanel(amount, items4, item, message);
        const value = value2 || settings.from || 1;
        const totals = settings.y.map((item, index) => value + index);
        const outsideLimitsResult = outsideLimits(settings);
        traces.push(
          Object.assign(
            {
              type: "scatter",
              mode: "lines+markers",
              x: totals,
              y: settings.y,
              line: {
                color: "#2F6CB6",
              },
              marker: {
                size: 5,
                color: settings.y.map((item, index) =>
                  outsideLimitsResult.includes(index) ? "#CF272D" : "#2F6CB6",
                ),
              },
            },
            addPanelResult,
          ),
        );
        for (const [part, dash] of [
          [settings.cl, "solid"],
          [settings.ucl, "dash"],
          [settings.lcl, "dash"],
        ]) {
          traces.push(
            Object.assign(
              {
                type: "scatter",
                mode: "lines",
                x: [totals[0], totals[totals.length - 1]],
                y: [part, part],
                line: {
                  color: "#404040",
                  dash,
                  width: 1,
                },
                hoverinfo: "y",
              },
              addPanelResult,
            ),
          );
        }
      };
      addControlChart(
        0,
        settings,
        items[1],
        context.tr(`${settings.label} chart`, `Biểu đồ ${settings.label}`),
      );
      addControlChart(
        1,
        settings2,
        items[2],
        context.tr(`${settings2.label} chart`, `Biểu đồ ${settings2.label}`),
      );
      const maximum = Math.max(0, y.length - number * 25);
      const addPanelResult3 = addPanel(
        2,
        items2,
        items[2],
        context.tr("Values in each subgroup", "Số đo từng nhóm"),
      );
      traces.push(
        Object.assign(
          {
            type: "scatter",
            mode: "markers",
            x: y.slice(maximum).map((item, index) => Math.floor((maximum + index) / number) + 1),
            y: y.slice(maximum),
            marker: {
              size: 5,
              color: "#2F6CB6",
            },
          },
          addPanelResult3,
        ),
      );
      const addPanelResult = addPanel(
        3,
        items4,
        items[0],
        context.tr("Capability histogram", "Phân bố và giới hạn"),
      );
      const minimum = Math.min(...y, limit ?? Infinity);
      const yMaximum = Math.max(...y, limit2 ?? -Infinity);
      const maximum2 = Math.max(8, Math.min(30, Math.ceil(Math.sqrt(y.length))));
      const width = (Math.max(...y) - Math.min(...y)) / maximum2;
      const yMinimum = Math.min(...y);
      const fillResult = Array(maximum2).fill(0);
      y.forEach((value) => fillResult[Math.min(maximum2 - 1, Math.floor((value - yMinimum) / width))]++);
      traces.push(
        Object.assign(
          {
            type: "bar",
            x: fillResult.map((item, index) => yMinimum + width * (index + 0.5)),
            y: fillResult,
            width,
            marker: {
              color: "#9AC8EC",
            },
          },
          addPanelResult,
        ),
      );
      const _ = Array.from(
        {
          length: 121,
        },
        (item, index) => minimum - (yMaximum - minimum) * 0.08 + ((yMaximum - minimum) * 1.16 * index) / 120,
      );
      const normalCurve = (deviation) =>
        _.map(
          (value) =>
            (y.length * width * Math.exp(-((value - average) ** 2) / (deviation * 2 * deviation))) /
            (deviation * Math.sqrt(Math.PI * 2)),
        );
      traces.push(
        Object.assign(
          {
            type: "scatter",
            mode: "lines",
            x: _,
            y: normalCurve(sigma),
            line: {
              color: "#1C1C1C",
            },
          },
          addPanelResult,
        ),
        Object.assign(
          {
            type: "scatter",
            mode: "lines",
            x: _,
            y: normalCurve(deviation),
            line: {
              color: "#1C1C1C",
              dash: "dash",
            },
          },
          addPanelResult,
        ),
      );
      const fillResultMaximum = Math.max(...fillResult, ...normalCurve(Math.min(sigma, deviation)));
      for (const [value2, value] of [
        ["LSL", limit],
        ["USL", limit2],
        ["Target", limit3],
      ]) {
        if (value !== null) {
          traces.push(
            Object.assign(
              {
                type: "scatter",
                mode: "lines+text",
                x: [value, value],
                y: [0, fillResultMaximum * 1.05],
                text: ["", value2],
                textposition: "top center",
                line: {
                  color: "#404040",
                  dash: "dash",
                  width: 1.5,
                },
              },
              addPanelResult,
            ),
          );
        }
      }
      layout.yaxis4.range = [0, fillResultMaximum * 1.3];
      const item = Spc.qq(y);
      const addPanelResult2 = addPanel(
        4,
        items2,
        items[1],
        context.tr("Normal probability plot", "Đồ thị xác suất chuẩn"),
      );
      traces.push(
        Object.assign(
          {
            type: "scatter",
            mode: "markers",
            x: item.x,
            y: item.z,
            marker: {
              size: 5,
              color: "#2F6CB6",
            },
          },
          addPanelResult2,
        ),
        Object.assign(
          {
            type: "scatter",
            mode: "lines",
            x: [item.x[0], item.x[item.x.length - 1]],
            y: [(item.x[0] - item.mean) / item.sd, (item.x[item.x.length - 1] - item.mean) / item.sd],
            line: {
              color: "#1C1C1C",
            },
          },
          addPanelResult2,
        ),
      );
      const addPanelResult4 = addPanel(
        5,
        items2,
        items[0],
        context.tr("Spread against limits", "Độ rộng so với dung sai"),
      );
      const items3 = [
        [context.tr("Specs", "Dung sai"), limit ?? minimum, limit2 ?? yMaximum, "#404040"],
        [context.tr("Overall", "Toàn bộ"), average - deviation * 3, average + deviation * 3, "#1C1C1C"],
        [context.tr("Within", "Trong nhóm"), average - sigma * 3, average + sigma * 3, "#2F6CB6"],
      ];
      items3.forEach(([part, part2, part3, color]) =>
        traces.push(
          Object.assign(
            {
              type: "scatter",
              mode: "lines+markers",
              x: [part2, part3],
              y: [part, part],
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
            addPanelResult4,
          ),
        ),
      );
      layout.yaxis6.type = "category";
      const title = `${context.tr("Capability summary", "Tổng hợp năng lực")}: ${context.head[context.v.c]}`;
      const controlChartPython = (value, settings) => [
        `${value}.plot(range(${settings.from || 1}, ${(settings.from || 1) + settings.y.length}), ${callback(settings.y)}, "o-", ms=3)`,
        ...[
          [settings.cl, "#404040"],
          [settings.ucl, "#404040"],
          [settings.lcl, "#404040"],
        ].map(([amount, value2]) => `${value}.axhline(${amount}, color="${value2}", lw=1)`),
        `${value}.set_title(${callback(settings.label + " chart")})`,
      ];
      return {
        traces,
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(3, 2, figsize=(12, 11))",
          ...controlChartPython("axes[0, 0]", settings),
          ...controlChartPython("axes[1, 0]", settings2),
          `axes[2, 0].plot(range(${maximum + 1}, ${y.length + 1}), ${callback(y.slice(maximum))}, "o")`,
          'axes[2, 1].set_title("Capability plot")',
          ...items3.map(
            ([part, part2, part3, value]) =>
              `axes[2, 1].plot(${callback([part2, part3])}, ${callback([part, part])}, "|-", color="${value}", ms=12)`,
          ),
          `axes[0, 1].plot(${callback(_)}, ${callback(normalCurve(deviation))}, color="black", ls="--")`,
          `axes[0, 1].bar(${callback(traces.find((trace) => trace.type === "bar").x)}, ${callback(fillResult)}, width=${width}, color="#9AC8EC")`,
          `axes[0, 1].plot(${callback(_)}, ${callback(normalCurve(sigma))}, color="red")`,
          ...[
            ["LSL", limit, "red"],
            ["USL", limit2, "red"],
            ["Target", limit3, "green"],
          ]
            .filter((item) => item[1] !== null)
            .flatMap(([value2, value, amount]) => [
              `axes[0, 1].axvline(${value}, color="${amount}", ls="--")`,
              `axes[0, 1].text(${value}, axes[0, 1].get_ylim()[1], "${value2}", ha="center", va="bottom", color="${amount}")`,
            ]),
          `axes[1, 1].plot(${callback(item.x)}, ${callback(item.z)}, "o", ms=3)`,
          `axes[1, 1].plot(${callback([item.x[0], item.x[item.x.length - 1]])}, ${callback([(item.x[0] - item.mean) / item.sd, (item.x[item.x.length - 1] - item.mean) / item.sd])}, color="red", lw=1)`,
          'for ax, t in zip([axes[2, 0], axes[0, 1], axes[1, 1], axes[2, 1]], ["Last observations", "Capability histogram", "Normal probability plot", "Capability plot"]):',
          "    ax.set_title(t)",
          ...items3.map(
            ([part, value, amount, value2]) =>
              `axes[2, 1].plot([${value}, ${amount}], [${callback(part)}, ${callback(part)}], color="${value2}", marker="|", ms=12)`,
          ),
          `fig.suptitle(${callback(title)})`,
        ],
      };
    },
  );
  Extra.stats.util = {
    sum,
    mean: meanOf,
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
