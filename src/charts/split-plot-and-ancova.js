/* Split-plot ANOVA and ANCOVA. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const { col, sel, text, py: callback } = Extra;
  const { sum, mean, ssq, invert, fTail, tCdf, pText, conf, CONF, add } = Extra.stats.util;
  const dotProduct = (left, right) => sum(left.map((value, index) => value * right[index]));
  const unique = (values) => [...new Set(values)];
  const tQuantile = (alpha, degrees) => Dist.quantile("t", 1 - alpha / 2, [degrees]);
  const anovaRow = (name, sumOfSquares, degrees, errorRow) => ({
    name,
    ss: sumOfSquares,
    df: degrees,
    ms: sumOfSquares / degrees,
    f: errorRow ? sumOfSquares / degrees / errorRow.ms : null,
    p: errorRow ? fTail(sumOfSquares / degrees / errorRow.ms, degrees, errorRow.df) : null,
  });
  function leastSquares(columns, response) {
    const inv = invert(columns.map((column) => columns.map((column2) => dotProduct(column, column2))));
    if (!inv) {
      return null;
    }
    const products = columns.map((column) => dotProduct(column, response));
    const beta = inv.map((item) => dotProduct(item, products));
    const fitted = response.map((item, index) =>
      sum(beta.map((value, position) => value * columns[position][index])),
    );
    return {
      inv,
      beta,
      fitted,
      sse: sum(response.map((value, index) => (value - fitted[index]) ** 2)),
    };
  }
  const effectColumns = (lines, values) =>
    values
      .slice(0, -1)
      .map((value) =>
        lines.map((amount) => (amount === value ? 1 : amount === values[values.length - 1] ? -1 : 0)),
      );
  function splitplot(response, blocks, wholeFactor, subFactor, options) {
    const uniqueBlocks = unique(blocks);
    const uniqueWholeFactor = unique(wholeFactor);
    const uniqueSubFactor = unique(subFactor);
    const uniqueBlockCount = uniqueBlocks.length;
    const uniqueWholeFactorCount = uniqueWholeFactor.length;
    const uniqueSubFactorCount = uniqueSubFactor.length;
    if (uniqueBlockCount < 2 || uniqueWholeFactorCount < 2 || uniqueSubFactorCount < 2) {
      return {
        bad: "few",
      };
    }
    if (
      response.length !== uniqueBlockCount * uniqueWholeFactorCount * uniqueSubFactorCount ||
      new Set(
        response.map((item, index) => JSON.stringify([blocks[index], wholeFactor[index], subFactor[index]])),
      ).size !== response.length
    ) {
      return {
        bad: "cells",
      };
    }
    const average = mean(response);
    const meanWhere = (callback) => mean(response.filter((item, index) => callback(index)));
    const squaredDeviations = (values) => sum(values.map((value) => (value - average) ** 2));
    const meanWhereResults3 = uniqueBlocks.map((uniqueBlock) =>
      meanWhere((index) => blocks[index] === uniqueBlock),
    );
    const meanWhereResults = uniqueWholeFactor.map((value) =>
      meanWhere((index) => wholeFactor[index] === value),
    );
    const meanWhereResults2 = uniqueSubFactor.map((value) =>
      meanWhere((index) => subFactor[index] === value),
    );
    const lines = uniqueBlocks.flatMap((uniqueBlock) =>
      uniqueWholeFactor.map((value) =>
        meanWhere((index) => blocks[index] === uniqueBlock && wholeFactor[index] === value),
      ),
    );
    const cell = uniqueWholeFactor.map((value) =>
      uniqueSubFactor.map((amount) =>
        meanWhere((index) => wholeFactor[index] === value && subFactor[index] === amount),
      ),
    );
    const product4 = uniqueWholeFactorCount * uniqueSubFactorCount * squaredDeviations(meanWhereResults3);
    const product = uniqueBlockCount * uniqueSubFactorCount * squaredDeviations(meanWhereResults);
    const product2 = uniqueSubFactorCount * squaredDeviations(lines);
    const product3 = uniqueBlockCount * uniqueWholeFactorCount * squaredDeviations(meanWhereResults2);
    const difference = uniqueBlockCount * squaredDeviations(cell.flat()) - product - product3;
    const total = ssq(response);
    const errA = options
      ? anovaRow("Error a (plots)", product2 - product, uniqueWholeFactorCount * (uniqueBlockCount - 1))
      : anovaRow(
          "Error a (block × A)",
          product2 - product4 - product,
          (uniqueBlockCount - 1) * (uniqueWholeFactorCount - 1),
        );
    const errB = anovaRow(
      "Error b",
      total - product2 - product3 - difference,
      uniqueWholeFactorCount * (uniqueBlockCount - 1) * (uniqueSubFactorCount - 1),
    );
    if (!(errB.ss > total * 1e-12) || !(errA.ss > total * 1e-12)) {
      return {
        bad: "noerror",
      };
    }
    const sed = {
      A: Math.sqrt((errA.ms * 2) / (uniqueBlockCount * uniqueSubFactorCount)),
      B: Math.sqrt((errB.ms * 2) / (uniqueBlockCount * uniqueWholeFactorCount)),
      BinA: Math.sqrt((errB.ms * 2) / uniqueBlockCount),
      AinB: Math.sqrt(
        (((uniqueSubFactorCount - 1) * errB.ms + errA.ms) * 2) / (uniqueBlockCount * uniqueSubFactorCount),
      ),
    };
    return {
      a: uniqueWholeFactor,
      b: uniqueSubFactor,
      r: uniqueBlockCount,
      g: average,
      mA: meanWhereResults,
      mB: meanWhereResults2,
      cell,
      total,
      block: options ? null : anovaRow("Block", product4, uniqueBlockCount - 1, errA),
      A: anovaRow("A", product, uniqueWholeFactorCount - 1, errA),
      errA,
      B: anovaRow("B", product3, uniqueSubFactorCount - 1, errB),
      AB: anovaRow("AB", difference, (uniqueWholeFactorCount - 1) * (uniqueSubFactorCount - 1), errB),
      errB,
      sed,
      cvA: (Math.sqrt(errA.ms) * 100) / Math.abs(average),
      cvB: (Math.sqrt(errB.ms) * 100) / Math.abs(average),
    };
  }
  function repeated(columns, groups) {
    const firstColumnCount = columns[0].length;
    const columnCount = columns.length;
    const uniqueGroups = unique(groups);
    const uniqueGroupCount = uniqueGroups.length;
    const difference = columnCount - uniqueGroupCount;
    if (
      firstColumnCount < 2 ||
      difference < 1 ||
      uniqueGroups.some((uniqueGroup) => groups.filter((group) => group === uniqueGroup).length < 2)
    ) {
      return null;
    }
    const mapped = columns.map(mean);
    const flatteneds = uniqueGroups.map((uniqueGroup) =>
      groups.flatMap((group, index) => (group === uniqueGroup ? [index] : [])),
    );
    const cell = flatteneds.map((lines5) =>
      columns[0].map((item, index) => mean(lines5.map((item) => columns[item][index]))),
    );
    const product =
      firstColumnCount * sum(flatteneds.map((lines5) => ssq(lines5.map((item) => mapped[item]))));
    const difference3 = firstColumnCount * ssq(mapped) - product;
    const lines = columns.flatMap((column, index) => column.map((value) => value - mapped[index]));
    const lines3 = columns.flatMap((column) => column.map((item, index) => index));
    const lines4 = columns.flatMap((column, index) => column.map(() => groups[index]));
    const effectColumnsResult = effectColumns(
      lines3,
      columns[0].map((item, index) => index),
    );
    const lines2 = (uniqueGroupCount > 1 ? effectColumns(lines4, uniqueGroups) : []).flatMap((row) =>
      effectColumnsResult.map((row2) => row.map((value, index) => value * row2[index])),
    );
    const leastSquaresResult = leastSquares([...effectColumnsResult, ...lines2], lines);
    if (!leastSquaresResult) {
      return null;
    }
    const product2 = difference * (firstColumnCount - 1);
    const sumOfSquares = ssq(columns.flat());
    if (!(leastSquaresResult.sse > sumOfSquares * 1e-12) || !(product > sumOfSquares * 1e-12)) {
      return {
        bad: true,
      };
    }
    const err = anovaRow("Error", leastSquaresResult.sse, product2);
    const subj = anovaRow("Subject", product, difference, err);
    const ratios = columns[0].map((item, index) =>
      columns[0].map(
        (item, position) =>
          sum(
            flatteneds.map((lines5, index2) =>
              sum(
                lines5.map(
                  (item) =>
                    (columns[item][index] - cell[index2][index]) *
                    (columns[item][position] - cell[index2][position]),
                ),
              ),
            ),
          ) / difference,
      ),
    );
    const meanMapped = ratios.map(mean);
    const average = mean(meanMapped);
    const totals = ratios.map((ratio, index) =>
      ratio.map((value, position) => value - meanMapped[index] - meanMapped[position] + average),
    );
    const minimum = Math.min(
      1,
      sum(totals.map((total, index) => total[index])) ** 2 /
        ((firstColumnCount - 1) * sum(totals.flat().map((value) => value * value))),
    );
    const difference2 = firstColumnCount - 1;
    const product3 = difference2 * (difference - difference2 * minimum);
    const maximum =
      product3 > 0
        ? Math.max(minimum, Math.min(1, ((difference + 1) * difference2 * minimum - 2) / product3))
        : 1;
    const testEffect = (value, values2, values) => {
      const anovaRowResult = anovaRow(
        value,
        (values.length ? leastSquares(values, lines).sse : sum(lines.map((value) => value * value))) -
          leastSquaresResult.sse,
        values2.length,
        err,
      );
      anovaRowResult.pGG = fTail(anovaRowResult.f, anovaRowResult.df * minimum, product2 * minimum);
      anovaRowResult.pHF = fTail(anovaRowResult.f, anovaRowResult.df * maximum, product2 * maximum);
      return anovaRowResult;
    };
    const time = testEffect("Time", effectColumnsResult, lines2);
    const inter = uniqueGroupCount > 1 ? testEffect("Group × time", lines2, effectColumnsResult) : null;
    const pairs = [];
    const ratio = (firstColumnCount * (firstColumnCount - 1)) / 2;
    const _ = sum(flatteneds.map((lines5) => 1 / lines5.length)) / (uniqueGroupCount * uniqueGroupCount);
    for (let index = 0; index < firstColumnCount; index++) {
      for (let index2 = index + 1; index2 < firstColumnCount; index2++) {
        const average = mean(cell.map((row) => row[index2] - row[index]));
        const difference2 = ratios[index][index] + ratios[index2][index2] - ratios[index][index2] * 2;
        const root = Math.sqrt(Math.max(0, difference2) * _);
        pairs.push({
          s: index,
          t: index2,
          d: average,
          p:
            root > Math.sqrt(sumOfSquares) * 1e-12
              ? Math.min(1, ratio * 2 * tCdf(-Math.abs(average / root), difference))
              : average
                ? 0
                : 1,
        });
      }
    }
    return {
      G: uniqueGroups,
      T: firstColumnCount,
      N: columnCount,
      cell,
      sizes: flatteneds.map((lines5) => lines5.length),
      sd: flatteneds.map((lines5, index) =>
        cell[index].map((value, index) =>
          Math.sqrt(sum(lines5.map((item) => (columns[item][index] - value) ** 2)) / (lines5.length - 1)),
        ),
      ),
      group: uniqueGroupCount > 1 ? anovaRow("Group", difference3, uniqueGroupCount - 1, subj) : null,
      subj,
      time,
      inter,
      err,
      gg: minimum,
      hf: maximum,
      pairs,
    };
  }
  function ancova(response, covariate, groups) {
    const uniqueGroups = unique(groups);
    const uniqueGroupCount = uniqueGroups.length;
    const responseCount = response.length;
    const difference = responseCount - uniqueGroupCount - 1;
    const average = mean(covariate);
    const root = Math.sqrt(ssq(covariate) / (responseCount - 1));
    if (uniqueGroupCount < 2 || difference < 1 || !(root > 0)) {
      return null;
    }
    const ratios = covariate.map((value) => (value - average) / root);
    const mapped = response.map(() => 1);
    const effectColumnsResult = effectColumns(groups, uniqueGroups);
    const leastSquaresResult = leastSquares([mapped, ratios, ...effectColumnsResult], response);
    if (!leastSquaresResult || !(leastSquaresResult.sse > ssq(response) * 1e-12)) {
      return null;
    }
    const err = anovaRow("Error", leastSquaresResult.sse, difference);
    const sse = leastSquares([mapped, ratios], response).sse;
    const sse2 = leastSquares([mapped, ...effectColumnsResult], response).sse;
    const leastSquaresResult2 = leastSquares(
      [
        mapped,
        ratios,
        ...effectColumnsResult,
        ...effectColumnsResult.map((row) => row.map((value, index) => value * ratios[index])),
      ],
      response,
    );
    const df = responseCount - uniqueGroupCount * 2;
    const allMatch = uniqueGroups.every(
      (uniqueGroup) => new Set(covariate.filter((item, index) => groups[index] === uniqueGroup)).size > 1,
    );
    const slopes =
      leastSquaresResult2 && df > 0 && allMatch && leastSquaresResult2.sse > ssq(response) * 1e-12
        ? anovaRow("Slopes", leastSquaresResult.sse - leastSquaresResult2.sse, uniqueGroupCount - 1, {
            ms: leastSquaresResult2.sse / df,
            df,
          })
        : null;
    const groupContrast = (value) => [
      1,
      0,
      ...uniqueGroups
        .slice(0, -1)
        .map((item, index) => (value === uniqueGroupCount - 1 ? -1 : index === value ? 1 : 0)),
    ];
    const standardError = (value) =>
      Math.sqrt(
        err.ms *
          dotProduct(
            value,
            leastSquaresResult.inv.map((item) => dotProduct(item, value)),
          ),
      );
    const adj = uniqueGroups.map((uniqueGroup, index) => ({
      name: uniqueGroup,
      n: groups.filter((group) => group === uniqueGroup).length,
      raw: mean(response.filter((item, index) => groups[index] === uniqueGroup)),
      x: mean(covariate.filter((item, index) => groups[index] === uniqueGroup)),
      mean: dotProduct(groupContrast(index), leastSquaresResult.beta),
      se: standardError(groupContrast(index)),
    }));
    const pairs = [];
    const ratio = (uniqueGroupCount * (uniqueGroupCount - 1)) / 2;
    for (let step = 0; step < uniqueGroupCount; step++) {
      for (let step2 = step + 1; step2 < uniqueGroupCount; step2++) {
        const differences = groupContrast(step).map((value, index) => value - groupContrast(step2)[index]);
        const product = dotProduct(differences, leastSquaresResult.beta);
        const standardErrorResult = standardError(differences);
        pairs.push({
          i: step,
          j: step2,
          d: product,
          se: standardErrorResult,
          p: Math.min(1, ratio * 2 * tCdf(-Math.abs(product / standardErrorResult), difference)),
        });
      }
    }
    const total = sum(
      uniqueGroups.map((uniqueGroup) =>
        ssq(covariate.filter((item, index) => groups[index] === uniqueGroup)),
      ),
    );
    const balance =
      total > 0
        ? fTail(
            (ssq(covariate) - total) / (uniqueGroupCount - 1) / (total / (responseCount - uniqueGroupCount)),
            uniqueGroupCount - 1,
            responseCount - uniqueGroupCount,
          )
        : 0;
    return {
      G: uniqueGroups,
      n: responseCount,
      xm: average,
      slope: leastSquaresResult.beta[1] / root,
      group: anovaRow("Group", sse - leastSquaresResult.sse, uniqueGroupCount - 1, err),
      cov: anovaRow("Covariate", sse2 - leastSquaresResult.sse, 1, err),
      covFirst: ssq(response) - sse,
      err,
      r2: 1 - leastSquaresResult.sse / ssq(response),
      slopes,
      adj,
      pairs,
      balance,
      line: (group) => (value) => adj[group].mean + (leastSquaresResult.beta[1] / root) * (value - average),
    };
  }
  Object.assign(Extra.stats, {
    splitplot,
    repeated,
    ancova,
  });
  const ANOVA_HEADINGS = ["DF / SS / MS / F / p", "bậc tự do / SS / MS / F / p"];
  const showAnovaRow = (context, value, amount, item) =>
    context.stat(
      `${value}: ${item.f === null ? "DF / SS / MS" : ANOVA_HEADINGS[0]}`,
      `${amount}: ${item.f === null ? "bậc tự do / SS / MS" : ANOVA_HEADINGS[1]}`,
      `${item.df} / ${context.fmt(item.ss)} / ${context.fmt(item.ms)}${item.f === null ? "" : ` / ${context.fmt(item.f)} / ${pText(item.p)}`}`,
    );
  const requireDistinct = (context, columns) => {
    if (new Set(columns.map(Number)).size !== columns.length) {
      context.fail("Each role must be a different column.", "Mỗi vai trò phải là một cột khác nhau.");
    }
  };
  const completeColumns = (context, numberKeys, labelKeys) => {
    const numbers = numberKeys.map((numberKey) => context.num(numberKey));
    const mapped = labelKeys.map((labelKey) => context.text(labelKey).map((label) => String(label).trim()));
    const firstNumberCount = numbers[0].length;
    const list = Array.from(
      {
        length: firstNumberCount,
      },
      (item, index) =>
        numbers.every((number) => number[index] !== null) && mapped.every((row) => row[index] !== ""),
    );
    const validListCount = list.filter(
      (item, index) =>
        !item &&
        ((index) =>
          numbers.some((number) => number[index] !== null) || mapped.some((row) => row[index] !== ""))(index),
    ).length;
    if (validListCount) {
      context.note(
        `${validListCount} rows with an empty or non-numeric cell skipped.`,
        `Bỏ qua ${validListCount} dòng có ô trống hoặc không phải số.`,
      );
    }
    return {
      nums: numbers.map((number) => number.filter((item, index) => list[index])),
      texts: mapped.map((row) => row.filter((item, index) => list[index])),
    };
  };
  const interactionTraces = (context, values2, values3, values4, values) =>
    values4.map((value, index) =>
      Object.assign(
        {
          type: "scatter",
          mode: "lines+markers",
          x: values3.map(context.safe),
          y: value,
          name: context.safe(values2[index]),
        },
        values
          ? {
              error_y: {
                type: "data",
                array: values[index],
                width: 4,
                thickness: 1,
              },
            }
          : {},
      ),
    );
  const interactionPython = (values, value, values2, title) => [
    "fig, ax = plt.subplots(figsize=(9, 5))",
    ...values2.map(
      (amount, index) =>
        `ax.plot(${callback(value)}, ${callback(amount)}, "o-", label=${callback(values[index])})`,
    ),
    "ax.legend()",
    `ax.set_title(${callback(title)})`,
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
    (context) => {
      requireDistinct(context, [context.v.y, context.v.k, context.v.a, context.v.b]);
      const confResult = conf(context);
      const columns = completeColumns(context, [context.v.y], [context.v.k, context.v.a, context.v.b]);
      const firstNum = columns.nums[0];
      const [part, part2, part3] = columns.texts;
      const condition = context.v.plan === "crd";
      if ([part, part2, part3].some((item) => new Set(item).size > 30)) {
        context.fail(
          "More than 30 levels: check the chosen columns.",
          "Hơn 30 mức: kiểm tra lại cột đã chọn.",
        );
      }
      const splitplotResult = splitplot(firstNum, part, part2, part3, condition);
      if (splitplotResult.bad === "few") {
        context.fail(
          "Needs at least 2 blocks (or replicates), 2 levels of A and 2 levels of B.",
          "Cần ít nhất 2 khối (hoặc lần lặp), 2 mức A và 2 mức B.",
        );
      }
      if (splitplotResult.bad === "cells") {
        context.fail(
          "Every block × A × B combination must appear exactly once (balanced design, no missing cells).",
          "Mỗi tổ hợp khối × A × B phải có đúng một số đo (thiết kế cân bằng, không thiếu ô).",
        );
      }
      if (splitplotResult.bad) {
        context.fail(
          "No variation left for one of the error terms.",
          "Không còn biến động để ước lượng một trong hai sai số.",
        );
      }
      const xTitle = context.head[context.v.a];
      const headEntry = context.head[context.v.b];
      const fmt = context.fmt;
      if (splitplotResult.block) {
        showAnovaRow(
          context,
          `Block (${context.head[context.v.k]})`,
          `Khối (${context.head[context.v.k]})`,
          splitplotResult.block,
        );
      }
      showAnovaRow(context, `${xTitle} (whole plot)`, `${xTitle} (ô chính)`, splitplotResult.A);
      showAnovaRow(
        context,
        "Error a (tests the whole-plot factor)",
        "Sai số a (dùng cho yếu tố ô chính)",
        splitplotResult.errA,
      );
      showAnovaRow(context, `${headEntry} (subplot)`, `${headEntry} (ô phụ)`, splitplotResult.B);
      showAnovaRow(context, `${xTitle} × ${headEntry}`, `${xTitle} × ${headEntry}`, splitplotResult.AB);
      showAnovaRow(
        context,
        "Error b (tests the subplot factor and interaction)",
        "Sai số b (dùng cho yếu tố ô phụ và tương tác)",
        splitplotResult.errB,
      );
      context.stat(
        "CV: whole plot / subplot",
        "CV: ô chính / ô phụ",
        `${splitplotResult.cvA.toFixed(2)}% / ${splitplotResult.cvB.toFixed(2)}%`,
      );
      const tValue2 = tQuantile(1 - confResult, splitplotResult.errA.df);
      const tValue = tQuantile(1 - confResult, splitplotResult.errB.df);
      [
        [`${xTitle}`, splitplotResult.sed.A, tValue2],
        [`${headEntry}`, splitplotResult.sed.B, tValue],
      ].forEach(([value, amount, value2]) =>
        context.stat(
          `${value}: SE of difference / LSD`,
          `${value}: sai số chuẩn của hiệu / LSD`,
          `${fmt(amount)} / ${fmt(value2 * amount)}`,
        ),
      );
      context.stat(
        `${headEntry} at the same ${xTitle}: SE of difference / LSD`,
        `${headEntry} trong cùng ${xTitle}: sai số chuẩn của hiệu / LSD`,
        `${fmt(splitplotResult.sed.BinA)} / ${fmt(tValue * splitplotResult.sed.BinA)}`,
      );
      splitplotResult.a.forEach(
        (value, index) =>
          index < 15 &&
          context.stat(
            `${xTitle} = ${value}: mean`,
            `${xTitle} = ${value}: trung bình`,
            fmt(splitplotResult.mA[index]),
          ),
      );
      splitplotResult.b.forEach(
        (value, index) =>
          index < 15 &&
          context.stat(
            `${headEntry} = ${value}: mean`,
            `${headEntry} = ${value}: trung bình`,
            fmt(splitplotResult.mB[index]),
          ),
      );
      context.note(
        "LSD does not correct for many comparisons: use it only when the F test is significant and for a few planned comparisons.",
        "LSD không hiệu chỉnh khi so nhiều cặp: chỉ dùng khi kiểm định F có ý nghĩa và cho vài cặp đã định trước.",
      );
      if (splitplotResult.AB.p < 1 - confResult) {
        context.note(
          "The interaction is significant: compare levels of one factor within each level of the other, not the overall means.",
          "Tương tác có ý nghĩa: hãy so các mức của yếu tố này trong từng mức của yếu tố kia, không so trung bình chung.",
        );
      }
      if (splitplotResult.errA.df < 5) {
        context.note(
          `Only ${splitplotResult.errA.df} degrees of freedom for error a: the test of the whole-plot factor is weak.`,
          `Sai số a chỉ có ${splitplotResult.errA.df} bậc tự do: kiểm định yếu tố ô chính yếu, dễ bỏ sót khác biệt.`,
        );
      }
      const title = `Split-plot: ${context.head[context.v.y]}`;
      return {
        traces: interactionTraces(
          context,
          splitplotResult.b.map((value) => `${headEntry} = ${value}`),
          splitplotResult.a,
          splitplotResult.b.map((item, index) => splitplotResult.cell.map((row) => row[index])),
        ),
        layout: {
          xaxis: {
            type: "category",
          },
          showlegend: true,
        },
        title,
        xTitle,
        yTitle: context.head[context.v.y],
        py: interactionPython(
          splitplotResult.b.map((value) => `${headEntry} = ${value}`),
          splitplotResult.a,
          splitplotResult.b.map((item, index) => splitplotResult.cell.map((row) => row[index])),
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
    (context) => {
      const confResult = conf(context);
      const showlegend = Number(context.v.g) >= 0;
      const condition = context.v.shape === "wide";
      const number = Number(context.v.t);
      const number2 = Number(context.v.y);
      const subjectColumnNumber = Number(context.v.s);
      const groupColumnNumber = Number(context.v.g);
      requireDistinct(context, [context.v.s, context.v.t, context.v.y, ...(showlegend ? [context.v.g] : [])]);
      let headEntries;
      let list = [];
      let list2 = [];
      let counter = 0;
      let counter2 = 0;
      if (condition) {
        if (number2 <= number) {
          context.fail(
            "The last reading column must be to the right of the first one.",
            "Cột đo cuối phải nằm bên phải cột đo đầu.",
          );
        }
        const settingsList = Array.from(
          {
            length: number2 - number + 1,
          },
          (item, index) => number + index,
        );
        if (
          settingsList.includes(subjectColumnNumber) ||
          (showlegend && settingsList.includes(groupColumnNumber))
        ) {
          context.fail(
            "The subject and group columns must be outside the reading columns.",
            "Cột đối tượng và cột nhóm phải nằm ngoài các cột đo.",
          );
        }
        headEntries = settingsList.map((item) => context.head[item]);
        const numbers = settingsList.map((item) => context.num(item));
        const mapped = showlegend
          ? context.text(groupColumnNumber).map((label) => String(label).trim())
          : null;
        const mapped2 = context.text(subjectColumnNumber).map((label) => String(label).trim());
        const set = new Set();
        numbers[0].forEach((item, index) => {
          const numberEntries = numbers.map((number) => number[index]);
          if (numberEntries.every((numberEntry) => numberEntry === null)) {
            return;
          }
          if (
            numberEntries.some((numberEntry) => numberEntry === null) ||
            (mapped && !mapped[index]) ||
            !mapped2[index]
          ) {
            counter++;
            return;
          }
          const json = JSON.stringify([mapped ? mapped[index] : "", mapped2[index]]);
          if (set.has(json)) {
            context.fail(
              "A subject appears on more than one row. Use one row per subject.",
              "Có đối tượng nằm ở nhiều dòng. Bảng ngang cần mỗi đối tượng một dòng.",
            );
          }
          set.add(json);
          list.push(numberEntries);
          list2.push(mapped ? mapped[index] : "");
        });
      } else {
        const columns = completeColumns(
          context,
          [context.v.y],
          [context.v.s, context.v.t, ...(showlegend ? [context.v.g] : [])],
        );
        const [values3, values2, values] = columns.texts;
        const map = new Map();
        headEntries = unique(values2);
        if (headEntries.length > 30) {
          context.fail(
            "More than 30 times: check the chosen columns.",
            "Hơn 30 thời điểm: kiểm tra lại cột đã chọn.",
          );
        }
        if (headEntries.every((headEntry) => Number.isFinite(Number(headEntry)))) {
          headEntries.sort((first, second) => first - second);
        }
        columns.nums[0].forEach((item, index) => {
          const json = JSON.stringify([values ? values[index] : "", values3[index]]);
          if (!map.has(json)) {
            map.set(json, {
              g: values ? values[index] : "",
              r: headEntries.map(() => []),
            });
          }
          map.get(json).r[headEntries.indexOf(values2[index])].push(item);
        });
        for (const value of map.values()) {
          if (value.r.some((row) => !row.length)) {
            counter++;
          } else {
            if (value.r.some((row) => row.length > 1)) {
              counter2++;
            }
            list.push(value.r.map(mean));
            list2.push(value.g);
          }
        }
      }
      if (counter) {
        context.note(
          `${counter} subjects without a reading at every time were left out.`,
          `Đã bỏ ${counter} đối tượng không đủ số đo ở mọi thời điểm.`,
        );
      }
      if (counter2) {
        context.note(
          `${counter2} subjects have several readings at one time; their average is used.`,
          `${counter2} đối tượng có nhiều số đo ở một thời điểm; app dùng trung bình của chúng.`,
        );
      }
      const repeatedResult = list.length > 1 ? repeated(list, list2) : null;
      if (!repeatedResult) {
        context.fail(
          "Needs at least 2 times and at least 2 complete subjects in every group. Each subject must be measured at every time.",
          "Cần ít nhất 2 thời điểm và mỗi nhóm ít nhất 2 đối tượng đủ số đo. Mỗi đối tượng phải được đo ở mọi thời điểm.",
        );
      }
      if (repeatedResult.bad) {
        context.fail("No variation left to estimate the error.", "Không còn biến động để ước lượng sai số.");
      }
      const xTitle = condition ? context.tr("Time", "Thời điểm") : context.head[number];
      const text = condition ? "Time" : context.head[number];
      const text2 = condition ? "Thời điểm" : context.head[number];
      const headEntry = showlegend ? context.head[groupColumnNumber] : "";
      const fmt = context.fmt;
      const conclusion = 1 - confResult;
      context.stat(
        "Subjects / times",
        "Số đối tượng / số thời điểm",
        `${repeatedResult.N} / ${repeatedResult.T}`,
      );
      if (repeatedResult.group) {
        showAnovaRow(
          context,
          `${headEntry} (between subjects)`,
          `${headEntry} (giữa các đối tượng)`,
          repeatedResult.group,
        );
      }
      showAnovaRow(context, "Subjects", "Đối tượng", repeatedResult.subj);
      showAnovaRow(context, `${text} (within subjects)`, `${text2} (trong đối tượng)`, repeatedResult.time);
      if (repeatedResult.inter) {
        showAnovaRow(context, `${headEntry} × ${text}`, `${headEntry} × ${text2}`, repeatedResult.inter);
      }
      showAnovaRow(context, "Error (within subjects)", "Sai số (trong đối tượng)", repeatedResult.err);
      if (repeatedResult.T > 2) {
        context.stat(
          "ε Greenhouse-Geisser / Huynh-Feldt",
          "ε Greenhouse-Geisser / Huynh-Feldt",
          `${repeatedResult.gg.toFixed(3)} / ${repeatedResult.hf.toFixed(3)}`,
        );
        for (const [value, value2, item] of [
          [text, text2, repeatedResult.time],
          ...(repeatedResult.inter
            ? [[`${headEntry} × ${text}`, `${headEntry} × ${text2}`, repeatedResult.inter]]
            : []),
        ]) {
          context.stat(
            `${value}: corrected p, GG / HF`,
            `${value2}: p đã hiệu chỉnh, GG / HF`,
            `${pText(item.pGG)} / ${pText(item.pHF)}`,
          );
        }
        if (repeatedResult.gg < 0.75) {
          context.note(
            "ε is below 0.75: readings close in time are more alike than distant ones. Report the Greenhouse-Geisser p-value.",
            "ε dưới 0,75: các lần đo gần nhau giống nhau hơn các lần đo xa nhau. Hãy báo cáo p theo Greenhouse-Geisser.",
          );
        } else if (repeatedResult.gg < 0.999) {
          context.note(
            "Report a corrected p-value (Huynh-Feldt is usual when ε is 0.75 or more).",
            "Nên báo cáo p đã hiệu chỉnh (ε từ 0,75 trở lên thường dùng Huynh-Feldt).",
          );
        }
      }
      context.stat(
        "Conclusion",
        "Kết luận",
        repeatedResult.time.pGG < conclusion
          ? context.tr(
              "The mean changes over time (corrected p)",
              "Trung bình thay đổi theo thời điểm (p đã hiệu chỉnh)",
            )
          : context.tr(
              "Not enough evidence of a change over time",
              "Chưa đủ bằng chứng là có thay đổi theo thời điểm",
            ),
      );
      if (repeatedResult.inter && repeatedResult.inter.pGG < conclusion) {
        context.note(
          "The group × time interaction is significant: groups change differently, so compare them at each time.",
          "Tương tác nhóm × thời điểm có ý nghĩa: các nhóm thay đổi khác nhau, hãy so nhóm tại từng thời điểm.",
        );
      }
      if (repeatedResult.T <= 6) {
        repeatedResult.pairs.forEach((pair) =>
          context.stat(
            `${headEntries[pair.t]} − ${headEntries[pair.s]}`,
            `${headEntries[pair.t]} − ${headEntries[pair.s]}`,
            `${fmt(pair.d)}, p (Bonferroni) ${pair.p < 0.001 ? "< 0.001" : "= " + pair.p.toFixed(3)}`,
          ),
        );
      } else {
        context.note(
          "Pairwise comparisons are shown for up to 6 times.",
          "So từng cặp chỉ hiện khi tối đa 6 thời điểm.",
        );
      }
      context.note(
        "Error bars are 95% intervals of each mean. They show spread between subjects and are not a test of the change over time.",
        "Vạch sai số là khoảng tin cậy 95% của từng trung bình. Chúng cho thấy khác biệt giữa các đối tượng, không dùng để kiểm định thay đổi theo thời điểm.",
      );
      const mapped = showlegend
        ? repeatedResult.G.map((value) => `${headEntry} = ${value}`)
        : [context.tr("Mean", "Trung bình")];
      const ratios = repeatedResult.sd.map((row, index) =>
        row.map(
          (value) =>
            (tQuantile(0.05, repeatedResult.sizes[index] - 1) * value) /
            Math.sqrt(repeatedResult.sizes[index]),
        ),
      );
      const yTitle = condition ? context.tr("Reading", "Số đo") : context.head[number2];
      const title = condition
        ? context.tr("Repeated measures", "Đo lặp")
        : `Repeated measures: ${context.head[number2]}`;
      return {
        traces: interactionTraces(context, mapped, headEntries, repeatedResult.cell, ratios),
        layout: {
          xaxis: {
            type: "category",
          },
          showlegend,
        },
        title,
        xTitle,
        yTitle,
        py: interactionPython(mapped, headEntries, repeatedResult.cell, title),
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
    (context) => {
      requireDistinct(context, [context.v.y, context.v.g, context.v.x]);
      const confResult = conf(context);
      const columns = completeColumns(context, [context.v.y, context.v.x], [context.v.g]);
      const [values, values2] = columns.nums;
      const firstText = columns.texts[0];
      if (new Set(firstText).size > 15) {
        context.fail("At most 15 groups: check the group column.", "Tối đa 15 nhóm: kiểm tra lại cột nhóm.");
      }
      const ancovaResult = values.length > 3 ? ancova(values, values2, firstText) : null;
      if (!ancovaResult) {
        context.fail(
          "Cannot fit: needs 2 or more groups, more rows than groups + 1, a covariate that varies inside the groups and some scatter in the response.",
          "Không khớp được: cần từ 2 nhóm, số dòng nhiều hơn số nhóm + 1, hiệp biến phải thay đổi trong nhóm và đáp ứng phải có biến động.",
        );
      }
      const headEntry = context.head[context.v.g];
      const xTitle = context.head[context.v.x];
      const fmt = context.fmt;
      const tValue = tQuantile(1 - confResult, ancovaResult.err.df);
      showAnovaRow(context, `${headEntry} (adjusted)`, `${headEntry} (đã hiệu chỉnh)`, ancovaResult.group);
      showAnovaRow(
        context,
        `${xTitle} (covariate, adjusted)`,
        `${xTitle} (hiệp biến, đã hiệu chỉnh)`,
        ancovaResult.cov,
      );
      showAnovaRow(context, "Error", "Sai số", ancovaResult.err);
      context.stat(
        "Common slope / R-sq",
        "Độ dốc chung / R²",
        `${fmt(ancovaResult.slope)} / ${(ancovaResult.r2 * 100).toFixed(2)}%`,
      );
      if (ancovaResult.slopes) {
        context.stat(
          "Equal slopes test: F / p",
          "Kiểm định các độ dốc bằng nhau: F / p",
          `${fmt(ancovaResult.slopes.f)} / ${pText(ancovaResult.slopes.p)}`,
        );
      }
      context.stat(
        "Conclusion",
        "Kết luận",
        ancovaResult.group.p < 1 - confResult
          ? context.tr("Adjusted group means differ", "Trung bình hiệu chỉnh của các nhóm khác nhau")
          : context.tr(
              "Not enough evidence that adjusted means differ",
              "Chưa đủ bằng chứng là trung bình hiệu chỉnh khác nhau",
            ),
      );
      ancovaResult.adj.forEach((item) =>
        context.stat(
          `${item.name}: N / raw mean / adjusted mean (${confResult * 100}% CI)`,
          `${item.name}: N / trung bình gốc / trung bình hiệu chỉnh (KTC ${confResult * 100}%)`,
          `${item.n} / ${fmt(item.raw)} / ${fmt(item.mean)} (${fmt(item.mean - tValue * item.se)} … ${fmt(item.mean + tValue * item.se)})`,
        ),
      );
      if (ancovaResult.G.length <= 6) {
        ancovaResult.pairs.forEach((pair) =>
          context.stat(
            `${ancovaResult.G[pair.i]} − ${ancovaResult.G[pair.j]} (adjusted)`,
            `${ancovaResult.G[pair.i]} − ${ancovaResult.G[pair.j]} (đã hiệu chỉnh)`,
            `${fmt(pair.d)}, p (Bonferroni) ${pair.p < 0.001 ? "< 0.001" : "= " + pair.p.toFixed(3)}`,
          ),
        );
      }
      context.note(
        `Adjusted means are read at ${xTitle} = ${fmt(ancovaResult.xm)}, the overall mean.`,
        `Trung bình hiệu chỉnh lấy tại ${xTitle} = ${fmt(ancovaResult.xm)}, là trung bình chung.`,
      );
      if (ancovaResult.slopes && ancovaResult.slopes.p < 0.05) {
        context.note(
          "The slopes differ between groups (p < 0.05): one adjusted difference does not describe all values of the covariate. Do not rely on the comparison above.",
          "Độ dốc khác nhau giữa các nhóm (p < 0,05): một con số chênh lệch không đúng cho mọi giá trị hiệp biến. Không nên dựa vào phép so ở trên.",
        );
      }
      if (!ancovaResult.slopes) {
        context.note(
          "Too few rows per group to test whether the slopes are equal.",
          "Mỗi nhóm quá ít dòng để kiểm tra các độ dốc có bằng nhau không.",
        );
      }
      if (ancovaResult.balance < 0.05) {
        context.note(
          "The covariate itself differs between groups. If the treatment could have changed it, or groups were not randomised, the adjustment can mislead.",
          "Bản thân hiệp biến đã khác nhau giữa các nhóm. Nếu xử lý có thể làm thay đổi nó, hoặc nhóm không được chia ngẫu nhiên, phép hiệu chỉnh có thể gây hiểu sai.",
        );
      }
      const items = ["#2F6CB6", "#129ECB", "#AC6D9A", "#54954F", "#12687A", "#A0745C", "#796640"];
      const title = `ANCOVA: ${context.head[context.v.y]}`;
      const traces = [];
      const items2 = ["fig, ax = plt.subplots(figsize=(9, 5))"];
      ancovaResult.G.forEach((value, index) => {
        const validValues = values2.filter((amount, index) => firstText[index] === value);
        const validValues2 = values.filter((amount, index) => firstText[index] === value);
        const x = [Math.min(...validValues), Math.max(...validValues)];
        const y = x.map(ancovaResult.line(index));
        const color = items[index % items.length];
        traces.push(
          {
            type: "scatter",
            mode: "markers",
            x: validValues,
            y: validValues2,
            name: context.safe(value),
            marker: {
              color,
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x,
            y,
            line: {
              color,
            },
            showlegend: false,
            hoverinfo: "skip",
          },
        );
        items2.push(
          `ax.plot(${callback(validValues)}, ${callback(validValues2)}, "o", color="${color}", label=${callback(value)})`,
          `ax.plot(${callback(x)}, ${callback(y)}, color="${color}")`,
        );
      });
      return {
        traces,
        layout: {
          showlegend: true,
        },
        title,
        xTitle,
        yTitle: context.head[context.v.y],
        py: [...items2, "ax.legend()", `ax.set_title(${callback(title)})`],
      };
    },
  );
})();
