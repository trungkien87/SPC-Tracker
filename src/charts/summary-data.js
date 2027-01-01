/* Analyses from summary data: means, nested ANOVA, uncertainty budget, Weibayes. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const Spc = window.Spc;
  const { col, num, sel, text, py: callback } = Extra;
  const statsTools = Extra.stats;
  const { sum, fTail, tCdf, pText, conf, CONF, add } = statsTools.util;
  const tQuantile = (alpha, degrees) => Dist.quantile("t", 1 - alpha / 2, [degrees]);
  const parseNumber = (cell) => {
    const text = String(cell ?? "")
      .trim()
      .replace(",", ".");
    if (text === "") {
      return null;
    } else {
      return Number(text);
    }
  };
  const requireDistinct = (context, columns) => {
    if (new Set(columns.map(Number)).size !== columns.length) {
      context.fail("Each role must be a different column.", "Mỗi vai trò phải là một cột khác nhau.");
    }
  };
  const isChosen = (context, index) => Number(context.v[index]) >= 0;
  function summary(values, sizes, variances) {
    const valueCount = values.length;
    const total = sum(values);
    const ratio2 = sum(values.map((value, index) => value * sizes[index])) / total;
    const ssb = sum(values.map((value, index) => value * (sizes[index] - ratio2) ** 2));
    const ssw = sum(values.map((value, index) => (value - 1) * variances[index] ** 2));
    const df1 = valueCount - 1;
    const df2 = total - valueCount;
    const ratio = ssb / df1 / (ssw / df2);
    const settings = {
      N: total,
      ssb,
      ssw,
      df1,
      df2,
      f: ratio,
      p: ssw > 0 ? fTail(ratio, df1, df2) : null,
      sp: Math.sqrt(ssw / df2),
      welch: null,
      pairs: [],
    };
    if (variances.every((variance) => variance > 0)) {
      const ratios = values.map((value, index) => value / variances[index] ** 2);
      const total = sum(ratios);
      const ratio2 = sum(ratios.map((ratio, index) => ratio * sizes[index])) / total;
      const total2 = sum(ratios.map((ratio, index) => (1 - ratio / total) ** 2 / (values[index] - 1)));
      const ratio =
        sum(ratios.map((ratio, index) => ratio * (sizes[index] - ratio2) ** 2)) /
        df1 /
        (1 + (((valueCount - 2) * 2) / (valueCount * valueCount - 1)) * total2);
      const df2 = (valueCount * valueCount - 1) / (total2 * 3);
      settings.welch = {
        f: ratio,
        df1,
        df2,
        p: fTail(ratio, df1, df2),
      };
      for (let index = 0; index < valueCount; index++) {
        for (let index2 = index + 1; index2 < valueCount; index2++) {
          const ratio = variances[index] ** 2 / values[index];
          const powerRatio = variances[index2] ** 2 / values[index2];
          const root = Math.sqrt(ratio + powerRatio);
          const df =
            (ratio + powerRatio) ** 2 /
            ((ratio * ratio) / (values[index] - 1) + (powerRatio * powerRatio) / (values[index2] - 1));
          const difference = sizes[index] - sizes[index2];
          settings.pairs.push({
            i: index,
            j: index2,
            d: difference,
            se: root,
            df,
            p:
              valueCount === 2
                ? tCdf(-Math.abs(difference / root), df) * 2
                : Math.min(
                    1,
                    Math.max(
                      0,
                      1 - statsTools.ptukey((Math.abs(difference) / root) * Math.SQRT2, valueCount, df),
                    ),
                  ),
          });
        }
      }
    }
    return settings;
  }
  function weibayes(times, counts, shape, failures, confidence) {
    const maximum = Math.max(...times);
    const total = sum(times.map((time, index) => counts[index] * (time / maximum) ** shape));
    const chi = Dist.quantile("chi2", confidence, [failures * 2 + 2]);
    const eta = maximum * (total / (chi / 2)) ** (1 / shape);
    return {
      eta,
      chi,
      at: (value) => Math.exp(-((value / eta) ** shape)),
      life: (share) => eta * (-Math.log(1 - share)) ** (1 / shape),
    };
  }
  function budget(components) {
    const part = components.map((component) => Math.abs(component.c) * component.u);
    const root = Math.sqrt(sum(part.map((value) => value * value)));
    const total = sum(
      components.map((component, index) =>
        Number.isFinite(component.df) ? part[index] ** 4 / component.df : 0,
      ),
    );
    return {
      part,
      uc: root,
      veff: total > 0 ? root ** 4 / total : Infinity,
    };
  }
  Object.assign(statsTools, {
    summary,
    weibayes,
    budget,
  });
  const DISTRIBUTION_DIVISORS = [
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
    draw(context) {
      const validItems = ["d", "c", "df"].filter((item) => isChosen(context, item));
      requireDistinct(context, [
        context.v.name,
        context.v.u,
        ...validItems.map((validItem) => context.v[validItem]),
      ]);
      const valueValues = context.num(context.v.u);
      const componentNameLabels = context.text(context.v.name);
      const divisorLabels = isChosen(context, "d") ? context.text(context.v.d) : null;
      const numbers = isChosen(context, "c") ? context.num(context.v.c) : null;
      const degreesFreedomValues = isChosen(context, "df") ? context.num(context.v.df) : null;
      const result = parseNumber(context.v.y);
      const condition = context.v.mode !== "abs";
      const fmt = context.fmt;
      const list = [];
      if (result !== null && !Number.isFinite(result)) {
        context.fail("Check the measurement result.", "Kiểm tra lại kết quả đo.");
      }
      if (condition && !result) {
        context.fail(
          "Relative values need the measurement result (not zero).",
          "Giá trị tương đối cần có kết quả đo (khác 0).",
        );
      }
      valueValues.forEach((quantity, index) => {
        if (quantity === null && !String(componentNameLabels[index]).trim()) {
          return;
        }
        const total = index + 1;
        const value = divisorLabels
          ? ((divisorLabel) => {
              const text = String(divisorLabel ?? "").trim();
              const match = DISTRIBUTION_DIVISORS.find((row) => row[0].test(text));
              if (match) {
                return match[1];
              }
              const number = parseNumber(text.replace(/^k\s*=\s*/i, ""));
              if (number > 0) {
                return number;
              } else {
                return null;
              }
            })(divisorLabels[index])
          : 1;
        if (quantity === null || quantity < 0) {
          context.fail(
            `Row ${total}: the value must be a number, 0 or more.`,
            `Dòng ${total}: giá trị phải là số không âm.`,
          );
        }
        if (value === null) {
          context.fail(
            `Row ${total}: divisor "${divisorLabels[index]}" is not understood. Use a number, normal, rect, tri or u.`,
            `Dòng ${total}: không hiểu số chia "${divisorLabels[index]}". Hãy dùng số, chuẩn, chữ nhật, tam giác hoặc u.`,
          );
        }
        if (
          !!degreesFreedomValues &&
          degreesFreedomValues[index] !== null &&
          !(degreesFreedomValues[index] > 0)
        ) {
          context.fail(
            `Row ${total}: degrees of freedom must be positive.`,
            `Dòng ${total}: bậc tự do phải là số dương.`,
          );
        }
        list.push({
          name: String(componentNameLabels[index]).trim() || `#${total}`,
          u: (quantity / value) * (context.v.mode === "pct" ? 0.01 : 1),
          c: numbers && numbers[index] !== null ? numbers[index] : 1,
          df:
            degreesFreedomValues && degreesFreedomValues[index] !== null
              ? degreesFreedomValues[index]
              : Infinity,
        });
      });
      if (!list.length || list.length > 60) {
        context.fail("Needs 1 to 60 components.", "Cần từ 1 đến 60 thành phần.");
      }
      const budgetResult = budget(list);
      if (!(budgetResult.uc > 0)) {
        context.fail("All components are zero.", "Mọi thành phần đều bằng 0.");
      }
      const value = context.v.k === "t95" ? 0.05 : 0.0455;
      const quantile =
        context.v.k === "two"
          ? 2
          : budgetResult.veff > 1000000
            ? -Spc.normInv(value / 2)
            : tQuantile(value, Math.max(1, budgetResult.veff));
      const magnitude = condition ? Math.abs(result) : 1;
      const product = budgetResult.uc * magnitude;
      const quantileResult = quantile * product;
      const ratios = budgetResult.part.map(
        (value) => (value * 100 * value) / (budgetResult.uc * budgetResult.uc),
      );
      if (result !== null) {
        context.stat("Result", "Kết quả", `${Extra.pair(result, quantileResult)}  (k = ${fmt(quantile)})`);
      }
      context.stat("Expanded uncertainty U", "Độ không đảm bảo mở rộng U", fmt(quantileResult));
      context.stat("Combined standard uncertainty u_c", "Độ không đảm bảo chuẩn tổng hợp u_c", fmt(product));
      if (condition) {
        context.stat(
          "Relative u_c / U",
          "u_c / U tương đối",
          `${fmt(budgetResult.uc * 100)}% / ${fmt(quantile * 100 * budgetResult.uc)}%`,
        );
      }
      context.stat(
        "Effective degrees of freedom",
        "Bậc tự do hiệu dụng",
        budgetResult.veff > 1000000 ? "∞" : fmt(budgetResult.veff),
      );
      list.forEach((item, index) =>
        context.stat(
          `${item.name}: u / |c|·u / share`,
          `${item.name}: u / |c|·u / tỉ phần`,
          `${fmt(item.u)} / ${fmt(budgetResult.part[index])} / ${ratios[index].toFixed(2)}%`,
        ),
      );
      if (context.v.k === "two" && budgetResult.veff < 30) {
        context.note(
          "Fewer than 30 effective degrees of freedom: k = 2 gives less than 95% coverage. Choose the t option.",
          "Bậc tự do hiệu dụng dưới 30: k = 2 không đủ độ phủ 95%. Hãy chọn hệ số t.",
        );
      }
      context.note(
        "Components are assumed independent. For the mean of n repeats enter s/√n; for a single reading enter s.",
        "Giả định các thành phần độc lập. Với trung bình n lần lặp, nhập s/√n; với một lần đo đơn, nhập s.",
      );
      const sortedIndexes = ratios
        .map((ratio, index) => index)
        .sort((first, second) => ratios[first] - ratios[second]);
      const names = sortedIndexes.map((sortedIndex) => list[sortedIndex].name);
      const ratios2 = sortedIndexes.map((sortedIndex) => ratios[sortedIndex]);
      const title = `U = ${fmt(quantileResult)} (k = ${fmt(quantile)})`;
      return {
        traces: [
          {
            type: "bar",
            orientation: "h",
            x: ratios2,
            y: names.map(context.safe),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#404040",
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
        xTitle: context.tr("Share of u_c² (%)", "Tỉ phần trong u_c² (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.barh(${callback(names)}, ${callback(ratios2)})`,
          `ax.set_title(${callback(title)})`,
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
    draw(context) {
      const testTimeValues = context.num(context.v.t);
      const isChosenResult = isChosen(context, "n");
      const sampleCounts = isChosenResult ? context.num(context.v.n) : null;
      if (isChosenResult) {
        requireDistinct(context, [context.v.t, context.v.n]);
      }
      const conditions = testTimeValues.map(
        (testTimeValue, index) => testTimeValue !== null && (!isChosenResult || sampleCounts[index] !== null),
      );
      const kept = testTimeValues.filter((testTimeValue, index) => conditions[index]);
      const kept2 = isChosenResult
        ? sampleCounts.filter((item, index) => conditions[index])
        : kept.map(() => 1);
      const weibull = context.n("beta");
      const numberFailures = context.n("r");
      const ratio = context.n("cl") / 100;
      const number = parseNumber(context.v.at);
      const fmt = context.fmt;
      const samples = sum(kept2);
      if (
        !kept.length ||
        kept.some((value) => !(value > 0)) ||
        kept2.some((value) => !Number.isInteger(value) || !(value > 0))
      ) {
        context.fail(
          "Needs positive test times and whole sample counts.",
          "Cần thời gian thử dương và số mẫu là số nguyên dương.",
        );
      }
      if (
        !(weibull > 0) ||
        !(weibull <= 50) ||
        !(ratio > 0) ||
        !(ratio < 1) ||
        !Number.isInteger(numberFailures) ||
        !(numberFailures >= 0) ||
        !(numberFailures <= samples)
      ) {
        context.fail(
          "Check β (0–50), confidence (0–100) and failures (whole number, not above the sample count).",
          "Kiểm tra β (0–50), mức tin cậy (0–100) và số mẫu hỏng (số nguyên, không quá số mẫu).",
        );
      }
      if (number !== null && !(number > 0)) {
        context.fail("The required life must be positive.", "Tuổi thọ yêu cầu phải là số dương.");
      }
      const weibayesResult = weibayes(kept, kept2, weibull, numberFailures, ratio);
      const formatPercent = (value) => `${(value * 100).toFixed(3)}%`;
      context.stat("Samples / failures", "Số mẫu / số hỏng", `${samples} / ${numberFailures}`);
      context.stat(
        "Characteristic life η, lower bound",
        "Tuổi thọ đặc trưng η, cận dưới",
        fmt(weibayesResult.eta),
      );
      context.stat("B10 life, lower bound", "Tuổi thọ B10, cận dưới", fmt(weibayesResult.life(0.1)));
      if (number !== null) {
        context.stat(
          `Reliability at ${fmt(number)}, lower bound`,
          `Độ tin cậy tại ${fmt(number)}, cận dưới`,
          formatPercent(weibayesResult.at(number)),
        );
        context.stat(
          "Same, if β is 20% lower / higher",
          "Như trên, nếu β thấp hơn / cao hơn 20%",
          [0.8, 1.2]
            .map((item) =>
              formatPercent(weibayes(kept, kept2, weibull * item, numberFailures, ratio).at(number)),
            )
            .join(" / "),
        );
      } else {
        context.note(
          "Enter the required life to get the reliability at that time.",
          "Nhập tuổi thọ yêu cầu để có độ tin cậy tại thời điểm đó.",
        );
      }
      context.note(
        "β must come from earlier failures of the same mechanism. If β is guessed, the result is only as good as the guess.",
        "β phải lấy từ các mẫu hỏng trước đây có cùng cơ chế. Nếu β chỉ là phỏng đoán thì kết quả cũng chỉ là phỏng đoán.",
      );
      const product = Math.max(...kept, number || 0) * 1.5;
      const x = Array.from(
        {
          length: 80,
        },
        (item, index) => (product * index) / 79,
      );
      const products = x.map((item) => weibayesResult.at(item) * 100);
      const title = `Weibayes: β = ${fmt(weibull)}, ${ratio * 100}%`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x,
            y: products,
            name: context.tr("Reliability, lower bound", "Độ tin cậy, cận dưới"),
          },
          ...(number
            ? [
                {
                  type: "scatter",
                  mode: "markers",
                  x: [number],
                  y: [weibayesResult.at(number) * 100],
                  name: context.tr("Required life", "Tuổi thọ yêu cầu"),
                  marker: {
                    size: 10,
                    color: "#1C1C1C",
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
        xTitle: context.head[context.v.t],
        yTitle: context.tr("Reliability (%)", "Độ tin cậy (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x)}, ${callback(products)})`,
          ...(number
            ? [`ax.plot(${callback([number])}, ${callback([weibayesResult.at(number) * 100])}, "ro")`]
            : []),
          `ax.set_title(${callback(title)})`,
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
    (context) => {
      requireDistinct(
        context,
        ["g", "n", "m", "s"].map((item) => context.v[item]),
      );
      const confResult = conf(context);
      const groupNameLabels = context.text(context.v.g);
      const numbers = ["n", "m", "s"].map((item) => context.num(context.v[item]));
      const allMatches = numbers[0].map((item, index) => numbers.every((number) => number[index] !== null));
      const [values, y, values2] = numbers.map((number) => number.filter((item, index) => allMatches[index]));
      const mapped = groupNameLabels
        .filter((groupNameLabel, index) => allMatches[index])
        .map((item, index) => String(item).trim() || `#${index + 1}`);
      const fmt = context.fmt;
      const valueCount = values.length;
      if (
        !valueCount ||
        valueCount > 30 ||
        values.some((value) => !Number.isInteger(value) || !(value >= 2)) ||
        values2.some((value) => value < 0)
      ) {
        context.fail(
          "Needs 1 to 30 rows: n a whole number of 2 or more, SD not negative.",
          "Cần 1 đến 30 dòng: n là số nguyên từ 2, SD không âm.",
        );
      }
      const validAllMatchCount = allMatches.filter(
        (allMatch, index) =>
          !allMatch &&
          (numbers.some((number) => number[index] !== null) || String(groupNameLabels[index]).trim()),
      ).length;
      if (validAllMatchCount) {
        context.note(
          `${validAllMatchCount} incomplete rows skipped.`,
          `Bỏ qua ${validAllMatchCount} dòng thiếu số.`,
        );
      }
      const showConclusion = (context2) =>
        context.stat(
          "Conclusion",
          "Kết luận",
          context2 < 1 - confResult
            ? context.tr("Significant difference", "Khác biệt có ý nghĩa")
            : context.tr("Not enough evidence of a difference", "Chưa đủ bằng chứng là khác"),
        );
      if (valueCount === 1) {
        const number = parseNumber(context.v.mu);
        if (number === null || !Number.isFinite(number)) {
          context.fail(
            "One row: enter the target mean to compare with.",
            "Chỉ có một dòng: hãy nhập trung bình mục tiêu để so.",
          );
        }
        if (!(values2[0] > 0)) {
          context.fail("The standard deviation must be above 0.", "Độ lệch chuẩn phải lớn hơn 0.");
        }
        const ratio = values2[0] / Math.sqrt(values[0]);
        const ratio2 = (y[0] - number) / ratio;
        const product = tCdf(-Math.abs(ratio2), values[0] - 1) * 2;
        const tValueProduct = tQuantile(1 - confResult, values[0] - 1) * ratio;
        context.stat(
          "t / DF / p",
          "t / bậc tự do / p",
          `${fmt(ratio2)} / ${values[0] - 1} / ${pText(product)}`,
        );
        context.stat(
          `Mean (${confResult * 100}% CI)`,
          `Trung bình (KTC ${confResult * 100}%)`,
          `${fmt(y[0])} (${fmt(y[0] - tValueProduct)} … ${fmt(y[0] + tValueProduct)})`,
        );
        showConclusion(product);
      } else {
        const summaryResult = summary(values, y, values2);
        if (!(summaryResult.ssw > 0)) {
          context.fail("All standard deviations are zero.", "Mọi độ lệch chuẩn đều bằng 0.");
        }
        if (valueCount === 2) {
          const welchT = y[0] - y[1];
          const pooledT = summaryResult.sp * Math.sqrt(1 / values[0] + 1 / values[1]);
          const product = tQuantile(1 - confResult, summaryResult.df2) * pooledT;
          if (summaryResult.welch) {
            const firstPair = summaryResult.pairs[0];
            const product = tQuantile(1 - confResult, firstPair.df) * firstPair.se;
            context.stat(
              "Welch t / DF / p (variances may differ)",
              "t Welch / bậc tự do / p (phương sai có thể khác)",
              `${fmt(welchT / firstPair.se)} / ${fmt(firstPair.df)} / ${pText(firstPair.p)}`,
            );
            context.stat(
              `Difference (${confResult * 100}% CI, Welch)`,
              `Hiệu (KTC ${confResult * 100}%, Welch)`,
              `${fmt(welchT)} (${fmt(welchT - product)} … ${fmt(welchT + product)})`,
            );
          }
          context.stat(
            "Pooled t / DF / p (equal variances)",
            "t gộp / bậc tự do / p (phương sai bằng nhau)",
            `${fmt(welchT / pooledT)} / ${summaryResult.df2} / ${pText(summaryResult.p)}`,
          );
          if (!summaryResult.welch) {
            context.stat(
              `Difference (${confResult * 100}% CI)`,
              `Hiệu (KTC ${confResult * 100}%)`,
              `${fmt(welchT)} (${fmt(welchT - product)} … ${fmt(welchT + product)})`,
            );
          }
          showConclusion(summaryResult.welch ? summaryResult.pairs[0].p : summaryResult.p);
        } else {
          context.stat(
            "Factor: DF / SS / MS",
            "Yếu tố: bậc tự do / SS / MS",
            `${summaryResult.df1} / ${fmt(summaryResult.ssb)} / ${fmt(summaryResult.ssb / summaryResult.df1)}`,
          );
          context.stat(
            "Error: DF / SS / MS",
            "Sai số: bậc tự do / SS / MS",
            `${summaryResult.df2} / ${fmt(summaryResult.ssw)} / ${fmt(summaryResult.ssw / summaryResult.df2)}`,
          );
          context.stat(
            "ANOVA F / p (equal variances)",
            "ANOVA F / p (phương sai bằng nhau)",
            `${fmt(summaryResult.f)} / ${pText(summaryResult.p)}`,
          );
          if (summaryResult.welch) {
            context.stat(
              "Welch F / DF / p (variances may differ)",
              "Welch F / bậc tự do / p (phương sai có thể khác)",
              `${fmt(summaryResult.welch.f)} / ${fmt(summaryResult.welch.df2)} / ${pText(summaryResult.welch.p)}`,
            );
          }
          showConclusion(summaryResult.welch ? summaryResult.welch.p : summaryResult.p);
          if (valueCount <= 8) {
            summaryResult.pairs.forEach((pair) =>
              context.stat(
                `Games-Howell: ${mapped[pair.i]} − ${mapped[pair.j]}`,
                `Games-Howell: ${mapped[pair.i]} − ${mapped[pair.j]}`,
                `${fmt(pair.d)}, p ${pair.p < 0.001 ? "< 0.001" : "= " + pair.p.toFixed(3)}`,
              ),
            );
          } else {
            context.note(
              "Pairwise comparisons are shown for up to 8 groups.",
              "So từng cặp chỉ hiện khi tối đa 8 nhóm.",
            );
          }
        }
        if (summaryResult.welch) {
          if (Math.max(...values2) > Math.min(...values2) * 2) {
            context.note(
              "Standard deviations differ by more than 2 times: rely on the Welch result.",
              "Độ lệch chuẩn chênh nhau hơn 2 lần: hãy dùng kết quả Welch.",
            );
          }
        } else {
          context.note(
            "A group has SD = 0, so the Welch test is not available; only the equal-variance result is shown.",
            "Có nhóm SD = 0 nên không tính được Welch; chỉ có kết quả giả định phương sai bằng nhau.",
          );
        }
      }
      context.note(
        "Make sure the column is SD, not standard error. If the source gives SE, use SD = SE × √n. Outliers and shape cannot be checked from summary data.",
        "Hãy chắc cột này là SD, không phải sai số chuẩn SE. Nếu tài liệu cho SE thì SD = SE × √n. Dữ liệu tóm tắt không cho phép kiểm ngoại lai và dạng phân bố.",
      );
      const array = values.map(
        (value, index) => (tQuantile(1 - confResult, value - 1) * values2[index]) / Math.sqrt(value),
      );
      const title = context.tr("Means from summary data", "Trung bình từ dữ liệu tóm tắt");
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: mapped.map(context.safe),
            y,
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
        yTitle: context.head[context.v.m],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.errorbar(${callback(mapped)}, ${callback(y)}, yerr=${callback(array)}, fmt="D", capsize=5)`,
          `ax.set_title(${callback(context.head[context.v.m])})`,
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
    (context) => {
      requireDistinct(context, [context.v.y, context.v.a, context.v.b]);
      const responseValues = context.num(context.v.y);
      const upperFactorLabels = context.text(context.v.a);
      const factorBInsideLabels = context.text(context.v.b);
      const conditions = responseValues.map(
        (responseValue, index) =>
          responseValue !== null && upperFactorLabels[index] !== "" && factorBInsideLabels[index] !== "",
      );
      const [values, part, part2] = [responseValues, upperFactorLabels, factorBInsideLabels].map((item) =>
        item.filter((item, index) => conditions[index]),
      );
      const gageNestedResult = values.length ? statsTools.gageNested(values, part, part2) : null;
      const fmt = context.fmt;
      if (!gageNestedResult || !(gageNestedResult.msE > 0)) {
        context.fail(
          "Needs a balanced design with some variation: 2 or more levels of A, the same number of B levels (2+) in each A and the same number of readings (2+) in each B.",
          "Cần thiết kế cân bằng và có biến động: A từ 2 mức, mỗi mức A có cùng số mức B (từ 2), mỗi B có cùng số lần đo (từ 2).",
        );
      }
      const headEntry = context.head[context.v.a];
      const headEntry2 = context.head[context.v.b];
      const ratio = gageNestedResult.msO / gageNestedResult.msP;
      const msPRatio = gageNestedResult.msP / gageNestedResult.msE;
      context.stat(
        `${headEntry}: DF / SS / MS / F / p`,
        `${headEntry}: bậc tự do / SS / MS / F / p`,
        `${gageNestedResult.dfO} / ${fmt(gageNestedResult.ssO)} / ${fmt(gageNestedResult.msO)} / ${fmt(ratio)} / ${gageNestedResult.msP > 0 ? pText(fTail(ratio, gageNestedResult.dfO, gageNestedResult.dfP)) : "—"}`,
      );
      context.stat(
        `${headEntry2} (${headEntry}): DF / SS / MS / F / p`,
        `${headEntry2} (${headEntry}): bậc tự do / SS / MS / F / p`,
        `${gageNestedResult.dfP} / ${fmt(gageNestedResult.ssP)} / ${fmt(gageNestedResult.msP)} / ${fmt(msPRatio)} / ${pText(fTail(msPRatio, gageNestedResult.dfP, gageNestedResult.dfE))}`,
      );
      context.stat(
        "Error: DF / SS / MS",
        "Sai số: bậc tự do / SS / MS",
        `${gageNestedResult.dfE} / ${fmt(gageNestedResult.ssE)} / ${fmt(gageNestedResult.msE)}`,
      );
      const items = [
        [headEntry, gageNestedResult.reprod],
        [`${headEntry2} (${headEntry})`, gageNestedResult.partVar],
        ["Error", gageNestedResult.repeat, "Sai số"],
      ];
      items.forEach(([value, amount, part]) =>
        context.stat(
          `${value}: variance component / share`,
          `${part || value}: thành phần phương sai / tỉ phần`,
          `${fmt(amount)} / ${((amount * 100) / gageNestedResult.total).toFixed(2)}%`,
        ),
      );
      context.note(
        `${headEntry} is tested against ${headEntry2}, not against the error. Variance components assume both factors are random; negative estimates are set to 0.`,
        `${headEntry} được kiểm định so với ${headEntry2}, không so với sai số. Thành phần phương sai giả định cả hai yếu tố là ngẫu nhiên; ước lượng âm được đặt bằng 0.`,
      );
      const title = `Nested ANOVA: ${context.head[context.v.y]}`;
      const ratios = items.map((item) => (item[1] * 100) / gageNestedResult.total);
      return {
        traces: [
          {
            type: "bar",
            x: items.map((item) => context.safe(item[0])),
            y: ratios,
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#404040",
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
        yTitle: context.tr("Share of total variance (%)", "Tỉ phần trong tổng phương sai (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${callback(items.map((item) => item[0]))}, ${callback(ratios)})`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
})();
