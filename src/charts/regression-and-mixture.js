/* Logistic regression, general ANOVA, nested gauge study, mixture designs. */
(function () {
  "use strict";

  const Extra = window.Extra;
  window.Dist;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, sel, text, py: callback } = Extra;
  const statsUtil = Extra.stats.util;
  const { sum, mean, ssq, variance, invert, fTail, tail, tCdf, pText, number, conf, CONF, tablePy, add } =
    statsUtil;
  const dotProduct = (left, right) => sum(left.map((value, index) => value * right[index]));
  function lsq(columns, response) {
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
      beta,
      inv,
      fitted,
      sse: sum(response.map((value, index) => (value - fitted[index]) ** 2)),
    };
  }
  function logistic(outcomes, columns) {
    const outcomeCount = outcomes.length;
    const meanMapped = columns.map(mean);
    const deviations = columns.map((column) => Math.sqrt(variance(column)));
    if (deviations.some((deviation) => !(deviation > 0))) {
      return null;
    }
    const items = [
      outcomes.map(() => 1),
      ...columns.map((column, index) =>
        column.map((value) => (value - meanMapped[index]) / deviations[index]),
      ),
    ];
    let mapped = items.map(() => 0);
    let values = null;
    let fitted = [];
    for (let step = 0; step < 60; step++) {
      fitted = outcomes.map(
        (outcome, index) =>
          1 / (1 + Math.exp(-sum(mapped.map((value, position) => value * items[position][index])))),
      );
      const products2 = fitted.map((value) => value * (1 - value));
      values = invert(
        items.map((item) =>
          items.map((entry) => sum(item.map((value, index) => value * products2[index] * entry[index]))),
        ),
      );
      if (!values) {
        return null;
      }
      const totals = items.map((item) =>
        sum(item.map((value, index) => value * (outcomes[index] - fitted[index]))),
      );
      const products = values.map((value) => dotProduct(value, totals));
      mapped = mapped.map((value, index) => value + products[index]);
      if (mapped.some((item) => Math.abs(item) > 30)) {
        return {
          separated: true,
        };
      }
      if (Math.max(...products.map(Math.abs)) < 1e-10) {
        break;
      }
    }
    fitted = outcomes.map(
      (outcome, index) =>
        1 /
        (1 +
          Math.exp(
            -((index) => sum(mapped.map((value, position) => value * items[position][index])))(index),
          )),
    );
    const total = sum(
      outcomes.map((outcome, index) =>
        Math.log(Math.max(1e-300, outcome ? fitted[index] : 1 - fitted[index])),
      ),
    );
    const outcomesTotal = sum(outcomes);
    const total2 =
      outcomesTotal * Math.log(outcomesTotal / outcomeCount) +
      (outcomeCount - outcomesTotal) * Math.log(1 - outcomesTotal / outcomeCount);
    const ratios = mapped.map((item, index) =>
      mapped.map((item, position) =>
        index === 0
          ? position === 0
            ? 1
            : -meanMapped[position - 1] / deviations[position - 1]
          : index === position
            ? 1 / deviations[index - 1]
            : 0,
      ),
    );
    const coef = ratios.map((ratio) => dotProduct(ratio, mapped));
    const roots = ratios.map((ratio) =>
      Math.sqrt(
        dotProduct(
          ratio,
          values.map((value) => dotProduct(value, ratio)),
        ),
      ),
    );
    return {
      coef,
      se: roots,
      z: coef.map((value, index) => value / roots[index]),
      p: coef.map((value, index) => (1 - Spc.normCdf(Math.abs(value / roots[index]))) * 2),
      fitted,
      ll: total,
      r2: 1 - total / total2,
      aic: total * -2 + mapped.length * 2,
      g: (total - total2) * 2,
    };
  }
  function glm(response, factors, covariates) {
    const mapped = factors.map((factor) => {
      const items = [...new Set(factor)];
      return items
        .slice(0, -1)
        .map((value) =>
          factor.map((amount) => (amount === value ? 1 : amount === items[items.length - 1] ? -1 : 0)),
        );
    });
    if (mapped.some((row) => !row.length)) {
      return null;
    }
    const records = mapped.map((cols, index) => ({
      set: [index],
      cols,
    }));
    if (covariates) {
      for (let index = 0; index < factors.length; index++) {
        for (let index2 = index + 1; index2 < factors.length; index2++) {
          records.push({
            set: [index, index2],
            cols: mapped[index].flatMap((row) =>
              mapped[index2].map((row2) => row.map((value, index) => value * row2[index])),
            ),
          });
        }
      }
    }
    const mapped2 = response.map(() => 1);
    const items = [mapped2, ...records.flatMap((record) => record.cols)];
    if (response.length - items.length < 1) {
      return null;
    }
    const lsqResult = lsq(items, response);
    if (!lsqResult) {
      return null;
    }
    const dfE = response.length - items.length;
    const mse = lsqResult.sse / dfE;
    return {
      dfE,
      sse: lsqResult.sse,
      mse,
      total: ssq(response),
      r2: 1 - lsqResult.sse / ssq(response),
      terms: records.map((record) => {
        const sumOfSquares =
          lsq(
            [
              mapped2,
              ...records.filter((record2) => record2 !== record).flatMap((validRecord) => validRecord.cols),
            ],
            response,
          ).sse - lsqResult.sse;
        const colCount = record.cols.length;
        const fRatio = sumOfSquares / colCount / mse;
        return {
          set: record.set,
          df: colCount,
          ss: sumOfSquares,
          ms: sumOfSquares / colCount,
          f: fRatio,
          p: fTail(fRatio, colCount, dfE),
        };
      }),
      resid: response.map((value, index) => value - lsqResult.fitted[index]),
      fitted: lsqResult.fitted,
    };
  }
  function gageNested(values, operators, parts) {
    const map = new Map();
    values.forEach((value, index) => {
      if (!map.has(operators[index])) {
        map.set(operators[index], new Map());
      }
      const entry = map.get(operators[index]);
      if (!entry.has(parts[index])) {
        entry.set(parts[index], []);
      }
      entry.get(parts[index]).push(value);
    });
    const size = map.size;
    const sizes = [...map.values()].map((item) => item.size);
    const firstSize = sizes[0];
    const lines = [...map.values()].flatMap((item) => [...item.values()]);
    const firstFlattenedCount = lines[0].length;
    if (
      size < 2 ||
      firstSize < 2 ||
      firstFlattenedCount < 2 ||
      sizes.some((size) => size !== firstSize) ||
      lines.some((row) => row.length !== firstFlattenedCount)
    ) {
      return null;
    }
    const average = mean(values);
    const ssO = sum(
      [...map.values()].map(
        (item) => firstSize * firstFlattenedCount * (mean([...item.values()].flat()) - average) ** 2,
      ),
    );
    const ssP = sum(
      [...map.values()].map((item) => {
        const average = mean([...item.values()].flat());
        return sum([...item.values()].map((item) => firstFlattenedCount * (mean(item) - average) ** 2));
      }),
    );
    const ssE = sum(lines.map(ssq));
    const dfO = size - 1;
    const dfP = size * (firstSize - 1);
    const dfE = size * firstSize * (firstFlattenedCount - 1);
    const msO = ssO / dfO;
    const msP = ssP / dfP;
    const msE = ssE / dfE;
    const repeat = msE;
    const partVar = Math.max(0, (msP - msE) / firstFlattenedCount);
    const reprod = Math.max(0, (msO - msP) / (firstSize * firstFlattenedCount));
    const grr = repeat + reprod;
    return {
      o: size,
      p: firstSize,
      r: firstFlattenedCount,
      ssO,
      ssP,
      ssE,
      dfO,
      dfP,
      dfE,
      msO,
      msP,
      msE,
      repeat,
      reprod,
      partVar,
      grr,
      total: grr + partVar,
      ndc: grr > 0 ? Math.max(1, Math.floor(Math.sqrt(partVar / grr) * 1.41)) : null,
    };
  }
  function fleiss(counts) {
    const rowCount = counts.length;
    const total = sum(counts[0]);
    const categoryCount = counts[0].length;
    const list = Array.from(
      {
        length: categoryCount,
      },
      (item, index) => sum(counts.map((count) => count[index])) / (rowCount * total),
    );
    const average = mean(
      counts.map((count) => (sum(count.map((value) => value * value)) - total) / (total * (total - 1))),
    );
    const total2 = sum(list.map((value) => value * value));
    if (total2 < 1) {
      return (average - total2) / (1 - total2);
    } else {
      return 1;
    }
  }
  function cohen(first, second) {
    const items = [...new Set([...first, ...second])];
    const firstCount = first.length;
    const ratio = first.filter((value, index) => value === second[index]).length / firstCount;
    const total = sum(
      items.map(
        (item) =>
          (first.filter((value) => value === item).length / firstCount) *
          (second.filter((value) => value === item).length / firstCount),
      ),
    );
    if (total < 1) {
      return (ratio - total) / (1 - total);
    } else {
      return 1;
    }
  }
  function gpdPwm(excesses) {
    const sorted = excesses.slice().sort((first, second) => first - second);
    const sortedCount = sorted.length;
    const average = mean(sorted);
    const average2 = mean(sorted.map((value, index) => value * (1 - (index + 0.65) / sortedCount)));
    return {
      shape: -(average / (average - average2 * 2) - 2),
      scale: (average * 2 * average2) / (average - average2 * 2),
    };
  }
  Extra.kappa = {
    fleiss,
    cohen,
  };
  const paretoTail = (value, gpdPwmResult) =>
    Math.abs(gpdPwmResult.shape) < 1e-9
      ? 1 - Math.exp(-value / gpdPwmResult.scale)
      : 1 -
        Math.pow(Math.max(0, 1 + (gpdPwmResult.shape * value) / gpdPwmResult.scale), -1 / gpdPwmResult.shape);
  function simplex(componentCount, degree) {
    const list = [];
    const addBlends = (value, values) => {
      if (values.length !== componentCount - 1) {
        for (let step = value; step >= 0; step--) {
          addBlends(value - step, [...values, step]);
        }
      } else {
        list.push([...values, value].map((item) => item / degree));
      }
    };
    addBlends(degree, []);
    if (!list.some((row) => row.every((value) => Math.abs(value - 1 / componentCount) < 1e-9))) {
      list.push(Array(componentCount).fill(1 / componentCount));
    }
    return list;
  }
  function scheffe(response, components) {
    const componentCount = components.length;
    const names = components.map((component, index) => [index]);
    for (let step = 0; step < componentCount; step++) {
      for (let step2 = step + 1; step2 < componentCount; step2++) {
        names.push([step, step2]);
      }
    }
    const totals = names.map((name) =>
      response.map((item, index) => name.reduce((total, item) => total * components[item][index], 1)),
    );
    if (response.length <= names.length) {
      return null;
    }
    const lsqResult = lsq(totals, response);
    if (!lsqResult) {
      return null;
    }
    if (!(ssq(response) > 0)) {
      return null;
    }
    const ratio = lsqResult.sse / (response.length - names.length);
    const roots = lsqResult.inv.map((row, index) => Math.sqrt(ratio * row[index]));
    return {
      names,
      coef: lsqResult.beta,
      se: roots,
      s: Math.sqrt(ratio),
      r2: 1 - lsqResult.sse / ssq(response),
      at: (values) =>
        sum(
          names.map(
            (name, index) => lsqResult.beta[index] * name.reduce((total, item) => total * values[item], 1),
          ),
        ),
    };
  }
  const desire = (value, goal) => {
    const clampShare = (value) => Math.max(0, Math.min(1, value));
    if (goal.goal === "max") {
      return clampShare((value - goal.lo) / (goal.hi - goal.lo));
    } else if (goal.goal === "min") {
      return clampShare((goal.hi - value) / (goal.hi - goal.lo));
    } else if (value <= goal.target) {
      return clampShare((value - goal.lo) / (goal.target - goal.lo));
    } else {
      return clampShare((goal.hi - value) / (goal.hi - goal.target));
    }
  };
  Object.assign(Extra.stats, {
    lsq,
    logistic,
    glm,
    gageNested,
    fleiss,
    cohen,
    gpdPwm,
    simplex,
    scheffe,
    desire,
  });
  const completeColumns = (context, numberKeys, labelKeys = []) => {
    const numbers = numberKeys.map((numberKey) => context.num(numberKey));
    const labels = labelKeys.map((labelKey) => context.text(labelKey));
    const firstNumberCount = (numbers[0] || labels[0]).length;
    const list = Array.from(
      {
        length: firstNumberCount,
      },
      (item, index) =>
        numbers.every((number) => number[index] !== null) && labels.every((label) => label[index] !== ""),
    );
    return {
      nums: numbers.map((number) => number.filter((item, index) => list[index])),
      texts: labels.map((label) => label.filter((item, index) => list[index])),
    };
  };
  const requireDistinct = (context, columns) => {
    if (new Set(columns).size !== columns.length) {
      context.fail("Each role must be a different column.", "Mỗi vai trò phải là một cột khác nhau.");
    }
  };
  const optionalColumn = (value, amount, value2, pick) =>
    col(value, `${amount} (optional)`, `${value2} (tuỳ chọn)`, {
      pick,
      optional: true,
      any: true,
    });
  const addPanel = (layout, text, domain, domain2, text2) => {
    layout["xaxis" + text] = {
      domain,
      anchor: "y" + text,
    };
    layout["yaxis" + text] = {
      domain: domain2,
      anchor: "x" + text,
    };
    layout.annotations.push({
      xref: "paper",
      yref: "paper",
      x: (domain[0] + domain[1]) / 2,
      y: domain2[1],
      xanchor: "center",
      yanchor: "bottom",
      showarrow: false,
      text: text2,
    });
  };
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
    "logistic",
    "Binary logistic regression",
    "Hồi quy logistic nhị phân",
    "logistic",
    [
      col("y", "Response (2 values, e.g. OK/NG)", "Đáp ứng (2 giá trị, ví dụ OK/NG)", {
        pick: 1,
        any: true,
      }),
      predictorColumn("a", 1, 0),
      predictorColumn("b", 2, 1, true),
      predictorColumn("c", 3, 2, true),
      predictorColumn("d", 4, 0, true),
      text(
        "event",
        "Value counted as the event (empty = the larger)",
        "Giá trị tính là sự kiện (trống = giá trị lớn hơn)",
        "",
      ),
    ],
    (context) => {
      const validInputs = ["a", "b", "c", "d"].map((item) => context.v[item]).filter((input) => input >= 0);
      requireDistinct(context, [context.v.y, ...validInputs]);
      const columns = completeColumns(context, validInputs, [context.v.y]);
      const firstText = columns.texts[0];
      const sortedItems = [...new Set(firstText)].sort(
        (first, second) => Number(first) - Number(second) || first.localeCompare(second),
      );
      if (sortedItems.length !== 2) {
        context.fail(
          `The response must have exactly 2 values (it has ${sortedItems.length}).`,
          `Đáp ứng phải có đúng 2 giá trị (đang có ${sortedItems.length}).`,
        );
      }
      const event = String(context.v.event).trim() || sortedItems[1];
      if (!sortedItems.includes(event)) {
        context.fail(`"${event}" is not in the response column.`, `Cột đáp ứng không có "${event}".`);
      }
      const y = firstText.map((value) => (value === event ? 1 : 0));
      const logisticResult = y.length > validInputs.length + 2 ? logistic(y, columns.nums) : null;
      if (logisticResult && logisticResult.separated) {
        context.fail(
          "The predictors separate the two outcomes perfectly, so no finite estimate exists. More data near the boundary is needed.",
          "Các biến giải thích tách hai kết quả hoàn toàn nên không có ước lượng hữu hạn. Cần thêm dữ liệu quanh ranh giới.",
        );
      }
      if (!logisticResult) {
        context.fail(
          "Cannot fit: need more rows, and predictors that are not constant or duplicates.",
          "Không khớp được: cần thêm dòng, và biến giải thích không hằng, không trùng nhau.",
        );
      }
      const items = ["Constant", ...validInputs.map((validInput) => context.head[validInput])];
      context.stat(
        "Event / events / rows",
        "Sự kiện / số sự kiện / số dòng",
        `${event} / ${sum(y)} / ${y.length}`,
      );
      logisticResult.coef.forEach((value, index) =>
        context.stat(
          `${items[index]}: coef / SE / z / p${index ? " / odds ratio (95% CI)" : ""}`,
          `${items[index]}: hệ số / SE / z / p${index ? " / tỉ số odds (KTC 95%)" : ""}`,
          `${context.fmt(value)} / ${context.fmt(logisticResult.se[index])} / ${context.fmt(logisticResult.z[index])} / ${pText(logisticResult.p[index])}${index ? ` / ${context.fmt(Math.exp(value))} (${context.fmt(Math.exp(value - logisticResult.se[index] * 1.96))} … ${context.fmt(Math.exp(value + logisticResult.se[index] * 1.96))})` : ""}`,
        ),
      );
      context.stat(
        "Deviance R-sq / AIC",
        "R² theo deviance / AIC",
        `${(logisticResult.r2 * 100).toFixed(2)}% / ${context.fmt(logisticResult.aic)}`,
      );
      const confusionCount = (value, amount) =>
        y.filter(
          (value2, index) => value2 === value && (logisticResult.fitted[index] >= 0.5 ? 1 : 0) === amount,
        ).length;
      context.stat(
        "Cut 0.5: true+, false+, true−, false−",
        "Ngưỡng 0,5: đúng+, sai+, đúng−, sai−",
        `${confusionCount(1, 1)}, ${confusionCount(0, 1)}, ${confusionCount(0, 0)}, ${confusionCount(1, 0)}`,
      );
      const title = `Logistic regression: P(${context.head[context.v.y]} = ${event})`;
      if (validInputs.length === 1) {
        const minimum = Math.min(...columns.nums[0]);
        const maximum = Math.max(...columns.nums[0]);
        const x = Array.from(
          {
            length: 101,
          },
          (item, index) => minimum + ((maximum - minimum) * index) / 100,
        );
        const ratios = x.map(
          (value) => 1 / (1 + Math.exp(-(logisticResult.coef[0] + logisticResult.coef[1] * value))),
        );
        return {
          traces: [
            {
              type: "scatter",
              mode: "markers",
              x: columns.nums[0],
              y,
              name: "data",
            },
            {
              type: "scatter",
              mode: "lines",
              x,
              y: ratios,
              name: "P",
              line: {
                color: "#CF272D",
              },
            },
          ],
          layout: {},
          legend: false,
          title,
          xTitle: context.head[validInputs[0]],
          yTitle: "P",
          py: [
            "fig, ax = plt.subplots(figsize=(9, 5))",
            `ax.plot(${callback(columns.nums[0])}, ${callback(y)}, "o")`,
            `ax.plot(${callback(x)}, ${callback(ratios)}, color="red")`,
            `ax.set_title(${callback(title)})`,
          ],
        };
      }
      const validFitteds = [0, 1].map((item) =>
        logisticResult.fitted.filter((entry, index) => y[index] === item),
      );
      return {
        traces: validFitteds.map((validFitted, index) => ({
          type: "box",
          y: validFitted,
          name: context.safe(index ? event : sortedItems.find((sortedItem) => sortedItem !== event)),
          boxpoints: "all",
        })),
        layout: {
          yaxis: {
            range: [-0.03, 1.03],
          },
        },
        legend: false,
        title,
        yTitle: context.tr("Predicted probability", "Xác suất dự đoán"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.boxplot(${callback(validFitteds)})`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "glm",
    "General ANOVA (unbalanced allowed)",
    "ANOVA tổng quát (cho phép không cân bằng)",
    "glm",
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
      optionalColumn("c", "Factor C", "Yếu tố C", 0),
      sel("i", "Two-factor interactions", "Tương tác hai yếu tố", [
        ["yes", "include", "có tính"],
        ["no", "main effects only", "chỉ hiệu ứng chính"],
      ]),
    ],
    (context) => {
      const validInputs = ["a", "b", "c"].map((item) => context.v[item]).filter((input) => input >= 0);
      requireDistinct(context, [context.v.y, ...validInputs]);
      const columns = completeColumns(context, [context.v.y], validInputs);
      const firstNum = columns.nums[0];
      if (columns.texts.some((text) => new Set(text).size > 15)) {
        context.fail("Each factor can have at most 15 levels.", "Mỗi yếu tố tối đa 15 mức.");
      }
      const glmResult = firstNum.length > 3 ? glm(firstNum, columns.texts, context.v.i === "yes") : null;
      if (!glmResult || !(glmResult.mse > 0)) {
        context.fail(
          "Cannot fit: empty level combinations or too few rows for these terms. Try main effects only.",
          'Không khớp được: có tổ hợp mức bị trống hoặc quá ít dòng cho các số hạng này. Thử "chỉ hiệu ứng chính".',
        );
      }
      context.note(
        "Every row is treated as a separate, fully randomised run. For hard-to-change factors use Split-plot ANOVA; for the same subjects measured several times use Repeated measures ANOVA. Otherwise the p-values here can be too small.",
        "Mỗi dòng được coi là một lần thử riêng, bố trí ngẫu nhiên hoàn toàn. Nếu có yếu tố khó thay đổi, hãy dùng mục Split-plot; nếu đo cùng đối tượng nhiều lần, hãy dùng mục Đo lặp. Nếu không, p ở đây có thể nhỏ hơn thực tế.",
      );
      const termName = (set) => set.map((item) => context.head[validInputs[item]]).join(" × ");
      glmResult.terms.forEach((term) =>
        context.stat(
          `${termName(term.set)}: DF / Adj SS / Adj MS / F / p`,
          `${termName(term.set)}: bậc tự do / SS hiệu chỉnh / MS / F / p`,
          `${term.df} / ${context.fmt(term.ss)} / ${context.fmt(term.ms)} / ${context.fmt(term.f)} / ${pText(term.p)}`,
        ),
      );
      context.stat(
        "Error: DF / SS / MS",
        "Sai số: bậc tự do / SS / MS",
        `${glmResult.dfE} / ${context.fmt(glmResult.sse)} / ${context.fmt(glmResult.mse)}`,
      );
      context.stat("R-sq", "R²", `${(glmResult.r2 * 100).toFixed(2)}%`);
      context.note(
        "Adjusted (Type III) sums of squares: with unbalanced data they need not add up to the total.",
        "Tổng bình phương hiệu chỉnh (Type III): dữ liệu không cân bằng thì các SS không nhất thiết cộng đủ tổng.",
      );
      const item = Spc.qq(glmResult.resid);
      const title = `ANOVA: ${context.head[context.v.y]}`;
      const layout = {
        annotations: [],
      };
      addPanel(layout, "", [0, 0.45], [0, 0.92], "Residuals vs fitted");
      addPanel(layout, "2", [0.55, 1], [0, 0.92], "Normal probability plot");
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: glmResult.fitted,
            y: glmResult.resid,
          },
          {
            type: "scatter",
            mode: "markers",
            x: item.x,
            y: item.z,
            xaxis: "x2",
            yaxis: "y2",
          },
        ],
        layout,
        legend: false,
        title,
        py: [
          "fig, axes = plt.subplots(1, 2, figsize=(11, 4.5))",
          `axes[0].plot(${callback(glmResult.fitted)}, ${callback(glmResult.resid)}, "o")`,
          'axes[0].axhline(0, color="red")',
          `axes[1].plot(${callback(item.x)}, ${callback(item.z)}, "o")`,
          'axes[0].set_title("Residuals vs fitted")',
          'axes[1].set_title("Normal probability plot")',
          `fig.suptitle(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "gagenested",
    "Gage R&R nested (destructive)",
    "Gage R&R lồng (đo phá huỷ)",
    "gage",
    [
      col("y", "Measurement column", "Cột số đo", {
        pick: 2,
      }),
      col("o", "Operator column", "Cột người đo", {
        pick: 0,
        any: true,
      }),
      col("p", "Part column", "Cột chi tiết", {
        pick: 1,
        any: true,
      }),
      text("tol", "Tolerance width USL − LSL (optional)", "Độ rộng dung sai USL − LSL (tuỳ chọn)", ""),
    ],
    (context) => {
      requireDistinct(context, [context.v.y, context.v.o, context.v.p]);
      const columns = completeColumns(context, [context.v.y], [context.v.o, context.v.p]);
      const gageNestedResult = columns.nums[0].length
        ? gageNested(columns.nums[0], columns.texts[0], columns.texts[1])
        : null;
      if (!gageNestedResult || !(gageNestedResult.total > 0)) {
        context.fail(
          "Needs a balanced nested study: at least 2 operators, the same number of parts (2+) per operator and repeats (2+) per part.",
          "Cần nghiên cứu lồng cân bằng: ít nhất 2 người đo, mỗi người cùng số chi tiết (từ 2), mỗi chi tiết cùng số lần đo (từ 2).",
        );
      }
      for (const [value, value2, value3, part, part2] of [
        ["Operator", "Người đo", gageNestedResult.dfO, gageNestedResult.ssO, gageNestedResult.msO],
        [
          "Part (operator)",
          "Chi tiết (người đo)",
          gageNestedResult.dfP,
          gageNestedResult.ssP,
          gageNestedResult.msP,
        ],
        ["Repeatability", "Độ lặp lại", gageNestedResult.dfE, gageNestedResult.ssE, gageNestedResult.msE],
      ]) {
        context.stat(
          `${value}: DF / SS / MS`,
          `${value2}: bậc tự do / SS / MS`,
          `${value3} / ${context.fmt(part)} / ${context.fmt(part2)}`,
        );
      }
      const items = [
        ["Total Gage R&R", gageNestedResult.grr, "Gage R&R tổng"],
        ["Repeatability", gageNestedResult.repeat, "Độ lặp lại"],
        ["Reproducibility", gageNestedResult.reprod, "Độ tái lập"],
        ["Part-to-part", gageNestedResult.partVar, "Giữa các chi tiết"],
      ];
      items.forEach(([amount, value, value2]) =>
        context.stat(
          `${amount}: variance / %contribution / %study var`,
          `${value2}: phương sai / %đóng góp / %biến động`,
          `${context.fmt(value)} / ${((value * 100) / gageNestedResult.total).toFixed(2)}% / ${(Math.sqrt(value / gageNestedResult.total) * 100).toFixed(2)}%`,
        ),
      );
      context.stat(
        "Distinct categories (ndc)",
        "Số nhóm phân biệt được (ndc)",
        String(gageNestedResult.ndc ?? "—"),
      );
      if (String(context.v.tol ?? "").trim()) {
        const number = Number(String(context.v.tol).trim().replace(",", "."));
        if (!(number > 0)) {
          context.fail("Tolerance width must be a positive number.", "Độ rộng dung sai phải là số dương.");
        }
        context.stat(
          "Gage R&R %tolerance (6σ / tolerance)",
          "Gage R&R %dung sai (6σ / dung sai)",
          `${((Math.sqrt(gageNestedResult.grr) * 600) / number).toFixed(2)}%`,
        );
      }
      context.note(
        "In a destructive study, pieces called one part must be nearly identical (same bar, batch or melt). Any difference between them is counted as repeatability error.",
        "Khi đo phá huỷ, các mẩu coi là một chi tiết phải gần như giống hệt nhau (cùng thanh, cùng mẻ). Khác biệt giữa chúng sẽ bị tính vào sai số lặp lại.",
      );
      const firstItems = items.map((item) => item[0]);
      const title = `Gage R&R (nested): ${context.head[context.v.y]}`;
      const ratios = items.map((item) => (item[1] * 100) / gageNestedResult.total);
      const products = items.map((item) => Math.sqrt(item[1] / gageNestedResult.total) * 100);
      return {
        traces: [
          {
            type: "bar",
            x: firstItems,
            y: ratios,
            name: "%Contribution",
          },
          {
            type: "bar",
            x: firstItems,
            y: products,
            name: "%Study var",
          },
        ],
        layout: {
          barmode: "group",
          showlegend: true,
        },
        title,
        yTitle: "%",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          "i = np.arange(4)",
          `ax.bar(i - 0.2, ${callback(ratios)}, 0.4, label="%Contribution")`,
          `ax.bar(i + 0.2, ${callback(products)}, 0.4, label="%Study var")`,
          `ax.set_xticks(i, ${callback(firstItems)})`,
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "linearity",
    "Gage linearity and bias",
    "Độ tuyến tính và độ chệch của thiết bị đo",
    "linearity / bias",
    [
      col("r", "Reference (true) value column", "Cột giá trị chuẩn", {
        pick: 0,
      }),
      col("y", "Measurement column", "Cột số đo", {
        pick: 1,
      }),
      text("pv", "Process variation (optional, e.g. 6σ)", "Biến động quá trình (tuỳ chọn, ví dụ 6σ)", ""),
    ],
    (context) => {
      requireDistinct(context, [context.v.r, context.v.y]);
      const [x, values] = completeColumns(context, [context.v.r, context.v.y]).nums;
      const differences = values.map((value, index) => value - x[index]);
      if (values.length < 5 || new Set(x).size < 2 || ssq(differences) === 0) {
        context.fail(
          "Needs at least 5 rows, 2 different reference values and some variation.",
          "Cần ít nhất 5 dòng, 2 giá trị chuẩn khác nhau và có biến động.",
        );
      }
      const regressResult = Extra.stats.regress(differences, [x]);
      const ttest1Result = Extra.stats.ttest1(differences, 0);
      const [item2, item] = regressResult.terms;
      context.stat(
        "Average bias / p",
        "Độ chệch trung bình / p",
        `${context.fmt(ttest1Result.mean)} / ${pText(ttest1Result.p)}`,
      );
      for (const value of [...new Set(x)].sort((first, second) => first - second).slice(0, 12)) {
        const validDifferences = differences.filter((difference, index) => x[index] === value);
        context.stat(
          `Bias at ${context.fmt(value)} / p`,
          `Độ chệch tại ${context.fmt(value)} / p`,
          validDifferences.length > 1 && ssq(validDifferences) > 0
            ? `${context.fmt(mean(validDifferences))} / ${pText(Extra.stats.ttest1(validDifferences, 0).p)}`
            : context.fmt(mean(validDifferences)),
        );
      }
      context.stat("Slope: coef / p", "Độ dốc: hệ số / p", `${context.fmt(item.coef)} / ${pText(item.p)}`);
      context.stat("Intercept: coef / p", "Hệ số chặn / p", `${context.fmt(item2.coef)} / ${pText(item2.p)}`);
      context.stat(
        "%Linearity (|slope| × 100)",
        "%Tuyến tính (|độ dốc| × 100)",
        `${(Math.abs(item.coef) * 100).toFixed(2)}%`,
      );
      if (String(context.v.pv).trim()) {
        const contextNumber = number(context, "pv", "the process variation", "biến động quá trình");
        if (!(contextNumber > 0)) {
          context.fail("Process variation must be positive.", "Biến động quá trình phải dương.");
        }
        context.stat(
          "%Bias of process variation",
          "Độ chệch tính theo % biến động quá trình",
          `${((Math.abs(ttest1Result.mean) * 100) / contextNumber).toFixed(2)}%`,
        );
      }
      const minimum = Math.min(...x);
      const maximum = Math.max(...x);
      const y = [item2.coef + item.coef * minimum, item2.coef + item.coef * maximum];
      const title = `Gage linearity and bias: ${context.head[context.v.y]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x,
            y: differences,
          },
          {
            type: "scatter",
            mode: "lines",
            x: [minimum, maximum],
            y,
            line: {
              color: "#CF272D",
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: [minimum, maximum],
            y: [0, 0],
            line: {
              color: "#404040",
              dash: "dash",
            },
          },
        ],
        layout: {},
        legend: false,
        title,
        xTitle: context.head[context.v.r],
        yTitle: context.tr("Bias", "Độ chệch"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x)}, ${callback(differences)}, "o")`,
          `ax.plot(${callback([minimum, maximum])}, ${callback(y)}, color="red")`,
          'ax.axhline(0, color="gray", ls="--")',
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "agreement",
    "Attribute agreement analysis",
    "Phân tích đồng thuận đánh giá thuộc tính",
    "kappa",
    [
      col("a", "Appraiser column", "Cột người đánh giá", {
        pick: 0,
        any: true,
      }),
      col("s", "Sample column", "Cột mẫu", {
        pick: 1,
        any: true,
      }),
      col("r", "Rating column", "Cột kết quả đánh giá", {
        pick: 2,
        any: true,
      }),
      optionalColumn("k", "Known standard column", "Cột đáp án chuẩn", 3),
    ],
    (context) => {
      const condition = context.v.k >= 0;
      const items5 = [context.v.a, context.v.s, context.v.r, ...(condition ? [context.v.k] : [])];
      requireDistinct(context, items5);
      const [values4, values, values2, values3] = completeColumns(context, [], items5).texts;
      const items = [...new Set(values4)];
      const items2 = [...new Set(values)];
      const items3 = [...new Set([...values2, ...(values3 || [])])];
      if (items.length < 1 || items2.length < 2 || items3.length < 2 || items3.length > 10) {
        context.fail(
          "Needs at least 2 samples and 2 to 10 rating categories.",
          "Cần ít nhất 2 mẫu và 2 đến 10 loại kết quả.",
        );
      }
      const validValues = items.map((item) =>
        items2.map((entry) =>
          values2.filter((value, index) => values4[index] === item && values[index] === entry),
        ),
      );
      const rowCount = validValues[0][0].length;
      if (!rowCount || !!validValues.flat().some((row) => row.length !== rowCount)) {
        context.fail(
          "Every appraiser must rate every sample the same number of times.",
          "Mỗi người phải đánh giá mọi mẫu với số lần bằng nhau.",
        );
      }
      if (
        condition &&
        items2.some((item) => new Set(values3.filter((value, index) => values[index] === item)).size > 1)
      ) {
        context.fail(
          "The known standard differs between rows of the same sample.",
          "Đáp án chuẩn của cùng một mẫu không giống nhau giữa các dòng.",
        );
      }
      const mapped = condition ? items2.map((item) => values3[values.indexOf(item)]) : null;
      const agreementText = (keptCount) => {
        const prop1Result = Extra.stats.prop1(keptCount, items2.length, 0.5);
        return `${keptCount}/${items2.length} = ${(prop1Result.phat * 100).toFixed(1)}% (${(prop1Result.lo * 100).toFixed(1)} … ${(prop1Result.hi * 100).toFixed(1)})`;
      };
      const y = [];
      const y2 = [];
      items.forEach((item, index) => {
        const keptCount = validValues[index].filter((row) => row.every((value) => value === row[0])).length;
        y.push((keptCount * 100) / items2.length);
        if (rowCount > 1) {
          context.stat(
            `${item}: agrees with self (95% CI)`,
            `${item}: tự nhất quán (KTC 95%)`,
            agreementText(keptCount),
          );
        }
        if (mapped) {
          const keptCount = validValues[index].filter((row, index) =>
            row.every((value) => value === mapped[index]),
          ).length;
          y2.push((keptCount * 100) / items2.length);
          context.stat(
            `${item}: matches standard / kappa`,
            `${item}: khớp chuẩn / kappa`,
            `${agreementText(keptCount)} / ${cohen(
              validValues[index].flat(),
              validValues[index].flatMap((row, index) => row.map(() => mapped[index])),
            ).toFixed(3)}`,
          );
        }
      });
      if (items.length > 1 || rowCount > 1) {
        const flatteneds = items2.map((item, index) =>
          validValues.flatMap((validValue) => validValue[index]),
        );
        context.stat(
          "All appraisers agree with each other",
          "Mọi người đồng thuận với nhau",
          agreementText(flatteneds.filter((lines) => lines.every((value) => value === lines[0])).length),
        );
        context.stat(
          "Fleiss' kappa (all ratings)",
          "Fleiss kappa (mọi lượt đánh giá)",
          fleiss(
            flatteneds.map((lines) => items3.map((item) => lines.filter((value) => value === item).length)),
          ).toFixed(3),
        );
        if (mapped) {
          context.stat(
            "All appraisers match the standard",
            "Mọi người đều khớp chuẩn",
            agreementText(
              flatteneds.filter((lines, index) => lines.every((value) => value === mapped[index])).length,
            ),
          );
        }
      }
      if (items.length > 1 && items.length <= 6) {
        items.forEach((item, index) =>
          items
            .slice(index + 1)
            .forEach((value, position) =>
              context.stat(
                `${item} vs ${value}: kappa`,
                `${item} so với ${value}: kappa`,
                cohen(validValues[index].flat(), validValues[index + 1 + position].flat()).toFixed(3),
              ),
            ),
        );
      }
      if (mapped) {
        items3
          .filter((item) => mapped.includes(item))
          .forEach((validItem) =>
            items.forEach((item, index) => {
              const lines = validValues[index].flatMap((item, index) =>
                mapped[index] === validItem ? item : [],
              );
              const validFlattenedCount = lines.filter((value) => value !== validItem).length;
              context.stat(
                `${item}: standard = ${validItem}, rated wrong`,
                `${item}: chuẩn = ${validItem}, chấm sai`,
                `${validFlattenedCount}/${lines.length} = ${((validFlattenedCount * 100) / lines.length).toFixed(1)}%`,
              );
            }),
          );
      }
      const mapped2 = mapped || values2;
      const ratio =
        Math.max(...items3.map((item) => mapped2.filter((value) => value === item).length)) / mapped2.length;
      if (ratio > 0.8) {
        context.note(
          `${(ratio * 100).toFixed(0)}% of the samples fall in one category: agreement looks high by chance and kappa becomes unstable. A common mix is about 1/3 clearly good, 1/3 clearly bad and 1/3 borderline.`,
          `${(ratio * 100).toFixed(0)}% mẫu thuộc cùng một loại: tỉ lệ đồng ý cao phần nào do ngẫu nhiên và kappa kém ổn định. Cách chọn thường dùng: khoảng 1/3 đạt rõ, 1/3 lỗi rõ, 1/3 ở ranh giới.`,
        );
      }
      context.note(
        "Common guide: kappa above 0.9 is excellent, below 0.7 the measurement system needs work.",
        "Mức tham khảo: kappa trên 0,9 là tốt, dưới 0,7 hệ đo cần cải thiện.",
      );
      const x = items.map(context.safe);
      const traces = [];
      const items4 = ["fig, ax = plt.subplots(figsize=(9, 5))", `i = np.arange(${items.length})`];
      if (rowCount > 1) {
        traces.push({
          type: "bar",
          x,
          y,
          name: context.tr("Within appraiser", "Tự nhất quán"),
        });
        items4.push(`ax.bar(i - 0.2, ${callback(y)}, 0.4, label="Within")`);
      }
      if (mapped) {
        traces.push({
          type: "bar",
          x,
          y: y2,
          name: context.tr("vs standard", "So với chuẩn"),
        });
        items4.push(`ax.bar(i + 0.2, ${callback(y2)}, 0.4, label="vs standard")`);
      }
      if (!traces.length) {
        context.fail(
          "With one trial and no standard there is nothing to compare per appraiser.",
          "Một lần đánh giá và không có chuẩn thì không có gì để so từng người.",
        );
      }
      const title = "Attribute agreement (%)";
      return {
        traces,
        layout: {
          barmode: "group",
          showlegend: true,
          yaxis: {
            range: [0, 105],
          },
          xaxis: {
            type: "category",
          },
        },
        title,
        yTitle: "%",
        py: [
          ...items4,
          `ax.set_xticks(i, ${callback(items)})`,
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  const goalInput = (value) =>
    sel("g" + value, `Goal for Y${value}`, `Mục tiêu cho Y${value}`, [
      ["max", "maximise", "càng lớn càng tốt"],
      ["min", "minimise", "càng nhỏ càng tốt"],
      ["target", "hit a target", "đạt giá trị đích"],
    ]);
  const limitInput = (value) =>
    text("l" + value, `Y${value} limits: low ; high ; target`, `Giới hạn Y${value}: thấp ; cao ; đích`, "");
  add(
    "optimizer",
    "DOE: multi-response optimiser",
    "DOE: tối ưu nhiều đáp ứng",
    "desirability",
    [
      col("a", "Factor X1", "Yếu tố X1", {
        pick: 0,
      }),
      col("b", "Factor X2", "Yếu tố X2", {
        pick: 1,
      }),
      col("c", "Factor X3 (optional)", "Yếu tố X3 (tuỳ chọn)", {
        pick: 0,
        optional: true,
      }),
      col("y1", "Response Y1", "Đáp ứng Y1", {
        pick: 2,
      }),
      goalInput(1),
      limitInput(1),
      col("y2", "Response Y2 (optional)", "Đáp ứng Y2 (tuỳ chọn)", {
        pick: 3,
        optional: true,
      }),
      goalInput(2),
      limitInput(2),
      col("y3", "Response Y3 (optional)", "Đáp ứng Y3 (tuỳ chọn)", {
        pick: 0,
        optional: true,
      }),
      goalInput(3),
      limitInput(3),
    ],
    (context) => {
      const validInputs = ["a", "b", "c"].map((item) => context.v[item]).filter((input) => input >= 0);
      const validItems = [1, 2, 3].filter((item) => context.v["y" + item] >= 0);
      const inputs = validItems.map((validItem) => context.v["y" + validItem]);
      requireDistinct(context, [...validInputs, ...inputs]);
      const nums = completeColumns(context, [...validInputs, ...inputs]).nums;
      const part2 = nums.slice(0, validInputs.length);
      const part = nums.slice(validInputs.length);
      const mapped = validItems.map((validItem, index) => {
        const numbers = String(context.v["l" + validItem])
          .split(";")
          .map((part) => part.trim())
          .filter(Boolean)
          .map((text) => Number(text.replace(",", ".")));
        const goal = context.v["g" + validItem];
        if (numbers.some((number) => !Number.isFinite(number))) {
          context.fail(
            `Y${validItem} limits must be numbers separated by ;`,
            `Giới hạn Y${validItem} phải là các số cách nhau bằng ;`,
          );
        }
        const settings = {
          goal,
          lo: numbers[0] ?? Math.min(...part[index]),
          hi: numbers[1] ?? Math.max(...part[index]),
          target: numbers[2],
        };
        if (
          !(settings.hi > settings.lo) ||
          (goal === "target" && (!(settings.target > settings.lo) || !(settings.target < settings.hi)))
        ) {
          context.fail(
            `Y${validItem}: need low < high${goal === "target" ? " and a target between them" : ""}.`,
            `Y${validItem}: cần thấp < cao${goal === "target" ? " và đích nằm giữa" : ""}.`,
          );
        }
        return settings;
      });
      const rsmResults = part.map((item) => Extra.stats.rsm(item, part2));
      if (rsmResults.some((rsmResult) => !rsmResult)) {
        context.fail(
          "Cannot fit a quadratic model: each factor needs 3 levels and enough runs (use CCD or Box-Behnken).",
          "Không khớp được mô hình bậc hai: mỗi yếu tố cần 3 mức và đủ số lần chạy (dùng CCD hoặc Box-Behnken).",
        );
      }
      const overallDesirability = (value) =>
        Math.pow(
          rsmResults.reduce(
            (total, rsmResult, index) => total * desire(rsmResult.at(value), mapped[index]),
            1,
          ),
          1 / rsmResults.length,
        );
      const list = Array.from(
        {
          length: 41,
        },
        (item, index) => (index * 2) / 40 - 1,
      );
      let overallDesirabilityD = {
        d: -1,
        c: null,
      };
      const searchGrid = (values) => {
        if (values.length === part2.length) {
          const overallDesirabilityResult = overallDesirability(values);
          if (overallDesirabilityResult > overallDesirabilityD.d) {
            overallDesirabilityD = {
              d: overallDesirabilityResult,
              c: values,
            };
          }
          return;
        }
        list.forEach((item) => searchGrid([...values, item]));
      };
      searchGrid([]);
      const firstRsmResult = rsmResults[0];
      context.stat(
        "Best settings",
        "Điều kiện tốt nhất",
        validInputs
          .map(
            (validInput, index) =>
              `${context.head[validInput]} = ${context.fmt(firstRsmResult.mid[index] + firstRsmResult.half[index] * overallDesirabilityD.c[index])}`,
          )
          .join(", "),
      );
      rsmResults.forEach((rsmResult, index) =>
        context.stat(
          `${context.head[inputs[index]]}: predicted / desirability / R-sq`,
          `${context.head[inputs[index]]}: dự đoán / độ mong muốn / R²`,
          `${context.fmt(rsmResult.at(overallDesirabilityD.c))} / ${desire(rsmResult.at(overallDesirabilityD.c), mapped[index]).toFixed(3)} / ${(rsmResult.fit.r2 * 100).toFixed(1)}%`,
        ),
      );
      context.stat("Overall desirability D", "Độ mong muốn chung D", overallDesirabilityD.d.toFixed(3));
      if (overallDesirabilityD.d === 0) {
        context.note(
          "No setting in the tested range satisfies all limits at once.",
          "Không điều kiện nào trong vùng thử thoả mọi giới hạn cùng lúc.",
        );
      }
      context.note(
        "Search stays inside the tested range. Confirm with verification runs.",
        "Chỉ tìm trong vùng đã thử. Phải chạy xác nhận lại.",
      );
      const totals = list.map((value) => firstRsmResult.mid[0] + firstRsmResult.half[0] * value);
      const totals2 = list.map((value) => firstRsmResult.mid[1] + firstRsmResult.half[1] * value);
      const overallDesirabilityResults = list.map((item) =>
        list.map((entry) => overallDesirability([entry, item, ...overallDesirabilityD.c.slice(2)])),
      );
      const total = firstRsmResult.mid[0] + firstRsmResult.half[0] * overallDesirabilityD.c[0];
      const midEntryTotal = firstRsmResult.mid[1] + firstRsmResult.half[1] * overallDesirabilityD.c[1];
      const title = `Desirability D = ${overallDesirabilityD.d.toFixed(3)}`;
      return {
        traces: [
          {
            type: "contour",
            x: totals,
            y: totals2,
            z: overallDesirabilityResults,
            colorscale: window.HEATSCALE || "Viridis",
            zmin: 0,
            zmax: 1,
          },
          {
            type: "scatter",
            mode: "markers",
            x: [total],
            y: [midEntryTotal],
            marker: {
              color: "#CF272D",
              size: 14,
              symbol: "star",
            },
          },
        ],
        layout: {},
        legend: false,
        title,
        xTitle: context.head[validInputs[0]],
        yTitle: context.head[validInputs[1]],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 6))",
          `cs = ax.contourf(${callback(totals)}, ${callback(totals2)}, ${callback(overallDesirabilityResults)}, 16)`,
          "fig.colorbar(cs)",
          `ax.plot([${total}], [${midEntryTotal}], "r*", ms=14)`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "mixplan",
    "Mixture: create simplex lattice design",
    "Hỗn hợp: tạo bảng thiết kế mạng simplex (simplex lattice)",
    "simplex lattice",
    [
      text("n", "Components, separated by ;", "Thành phần, cách nhau bằng ;", "A ; B ; C"),
      num("m", "Lattice degree (2–4)", "Bậc mạng (2–4)", 2),
    ],
    (context) => {
      const kept = String(context.v.n)
        .split(";")
        .map((part) => part.trim())
        .filter(Boolean);
      const lower = Math.floor(Number(context.v.m));
      if (kept.length < 3 || kept.length > 5 || !(lower >= 2) || !(lower <= 4)) {
        context.fail("Use 3 to 5 components and degree 2 to 4.", "Dùng 3 đến 5 thành phần và bậc 2 đến 4.");
      }
      const items = [context.tr("Run", "Lần chạy"), ...kept, context.tr("Response", "Kết quả đo")];
      const runs = simplex(kept.length, lower).map((row, index) => [
        index + 1,
        ...row.map((value) => +value.toFixed(4)),
        "",
      ]);
      context.stat("Runs", "Số lần chạy", String(runs.length));
      context.note(
        'Proportions add to 1. Randomise the order, then use "Mixture: analyse".',
        'Tỉ lệ cộng bằng 1. Xáo thứ tự khi chạy, rồi dùng "Hỗn hợp: phân tích".',
      );
      const text = [items, ...runs].map((item) => item.join("\t")).join("\n");
      return {
        traces: [
          {
            type: "table",
            header: {
              values: items.map(context.safe),
            },
            cells: {
              values: items.map((item, index) => runs.map((run) => context.safe(String(run[index])))),
            },
          },
        ],
        layout: {
          height: Math.min(900, 140 + runs.length * 26),
        },
        title: `Simplex lattice {${kept.length}, ${lower}}`,
        py: tablePy(text, items, runs),
      };
    },
  );
  Extra.types.mixplan.noData = true;
  add(
    "mixture",
    "Mixture: analyse (Scheffé quadratic)",
    "Hỗn hợp: phân tích (Scheffé bậc hai)",
    "mixture",
    [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 3,
      }),
      col("a", "Component 1", "Thành phần 1", {
        pick: 0,
      }),
      col("b", "Component 2", "Thành phần 2", {
        pick: 1,
      }),
      col("c", "Component 3", "Thành phần 3", {
        pick: 2,
      }),
    ],
    (context) => {
      const items = [context.v.a, context.v.b, context.v.c];
      requireDistinct(context, [context.v.y, ...items]);
      const nums = completeColumns(context, [context.v.y, ...items]).nums;
      const firstNum = nums[0];
      const part = nums.slice(1);
      const totals = firstNum.map((item, index) => sum(part.map((row) => row[index])));
      const firstTotal = totals[0] > 1.5 ? totals[0] : 1;
      if (
        !firstNum.length ||
        totals.some((total) => Math.abs(total - firstTotal) > firstTotal * 0.01) ||
        part.flat().some((value) => value < 0)
      ) {
        context.fail(
          "The three components must be non-negative and add to the same total (1 or 100) on every row.",
          "Ba thành phần phải không âm và cộng bằng cùng một tổng (1 hoặc 100) ở mọi dòng.",
        );
      }
      const scheffeResult = scheffe(
        firstNum,
        part.map((row) => row.map((value, index) => value / totals[index])),
      );
      if (!scheffeResult) {
        context.fail(
          "Needs more than 6 runs covering the triangle (use a simplex lattice design).",
          "Cần hơn 6 lần chạy phủ tam giác (dùng thiết kế simplex).",
        );
      }
      const headEntries = items.map((item) => context.head[item]);
      scheffeResult.names.forEach((name, index) =>
        context.stat(
          `${name.map((item) => headEntries[item]).join(" × ")}: coef / SE`,
          `${name.map((item) => headEntries[item]).join(" × ")}: hệ số / SE`,
          `${context.fmt(scheffeResult.coef[index])} / ${context.fmt(scheffeResult.se[index])}`,
        ),
      );
      context.stat(
        "S / R-sq",
        "S / R²",
        `${context.fmt(scheffeResult.s)} / ${(scheffeResult.r2 * 100).toFixed(2)}%`,
      );
      const simplexResult = simplex(3, 40);
      const color = simplexResult.map((item) => scheffeResult.at(item));
      const position = color.indexOf(Math.max(...color));
      const minimumPosition = color.indexOf(Math.min(...color));
      for (const [part, part2, index] of [
        ["Highest predicted", "Dự đoán cao nhất", position],
        ["Lowest predicted", "Dự đoán thấp nhất", minimumPosition],
      ]) {
        context.stat(
          part,
          part2,
          `${headEntries.map((headEntry, position) => `${headEntry} = ${context.fmt(simplexResult[index][position] * firstTotal)}`).join(", ")} → ${context.fmt(color[index])}`,
        );
      }
      const title = `Mixture surface: ${context.head[context.v.y]}`;
      const totals2 = simplexResult.map((row) => row[1] + row[2] / 2);
      const ratios = simplexResult.map((row) => (row[2] * Math.sqrt(3)) / 2);
      return {
        traces: [
          {
            type: "scatterternary",
            mode: "markers",
            a: simplexResult.map((row) => row[0]),
            b: simplexResult.map((row) => row[1]),
            c: simplexResult.map((row) => row[2]),
            marker: {
              size: 9,
              symbol: "hexagon",
              color,
              colorscale: window.HEATSCALE || "Viridis",
              showscale: true,
            },
          },
        ],
        layout: {
          ternary: {
            sum: 1,
            aaxis: {
              title: {
                text: context.safe(headEntries[0]),
              },
            },
            baxis: {
              title: {
                text: context.safe(headEntries[1]),
              },
            },
            caxis: {
              title: {
                text: context.safe(headEntries[2]),
              },
            },
          },
        },
        legend: false,
        title,
        py: [
          "fig, ax = plt.subplots(figsize=(8, 7))",
          `cs = ax.tricontourf(${callback(totals2)}, ${callback(ratios)}, ${callback(color)}, 16)`,
          "fig.colorbar(cs)",
          `for x, y, t in [(0, 0, ${callback(headEntries[0])}), (1, 0, ${callback(headEntries[1])}), (0.5, 0.87, ${callback(headEntries[2])})]:`,
          '    ax.text(x, y, t, ha="center", weight="bold")',
          'ax.axis("off")',
          'ax.set_aspect("equal")',
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "multivari",
    "Multi-vari chart",
    "Biểu đồ multi-vari",
    "multi-vari",
    [
      col("y", "Measurement column", "Cột số đo", {
        pick: 2,
      }),
      col("a", "Factor 1 (x axis)", "Yếu tố 1 (trục x)", {
        pick: 0,
        any: true,
      }),
      col("b", "Factor 2 (lines)", "Yếu tố 2 (đường)", {
        pick: 1,
        any: true,
      }),
      optionalColumn("c", "Factor 3 (panels)", "Yếu tố 3 (ô)", 0),
    ],
    (context) => {
      const items5 = [context.v.a, context.v.b, ...(context.v.c >= 0 ? [context.v.c] : [])];
      requireDistinct(context, [context.v.y, ...items5]);
      const columns = completeColumns(context, [context.v.y], items5);
      const firstNum = columns.nums[0];
      const [values2, values3, values] = columns.texts;
      const items = [...new Set(values2)];
      const items6 = [...new Set(values3)];
      const items2 = values ? [...new Set(values)] : [""];
      if (!firstNum.length || items.length > 20 || items6.length > 10 || items2.length > 4) {
        context.fail(
          "Limits: 20 levels for factor 1, 10 for factor 2, 4 panels.",
          "Giới hạn: yếu tố 1 tối đa 20 mức, yếu tố 2 tối đa 10, tối đa 4 ô.",
        );
      }
      const traces = [];
      const layout = {
        annotations: [],
        showlegend: true,
      };
      const items4 = [
        `fig, axes = plt.subplots(1, ${items2.length}, figsize=(11, 4.5), sharey=True, squeeze=False)`,
      ];
      const items3 = [
        "#2F6CB6",
        "#129ECB",
        "#464B7E",
        "#AC6D9A",
        "#54954F",
        "#12687A",
        "#A0745C",
        "#000000",
        "#8F8F8F",
        "#E3769B",
      ];
      items2.forEach((item, index) => {
        const text = index ? String(index + 1) : "";
        const ratio = 1 / items2.length;
        layout["xaxis" + text] = {
          domain: [index * ratio + 0.02, (index + 1) * ratio - 0.02],
          anchor: "y" + text,
          type: "category",
          categoryorder: "array",
          categoryarray: items.map(context.safe),
        };
        layout["yaxis" + text] = {
          anchor: "x" + text,
          matches: index ? "y" : undefined,
        };
        if (values) {
          layout.annotations.push({
            xref: "paper",
            yref: "paper",
            x: (index + 0.5) * ratio,
            y: 1,
            xanchor: "center",
            yanchor: "bottom",
            showarrow: false,
            text: context.safe(`${context.head[context.v.c]} = ${item}`),
          });
        }
        items6.forEach((entry, position) => {
          const inCell = (index) => values3[index] === entry && (!values || values[index] === item);
          const y = items.map((item) => {
            const validRows = firstNum.filter((entry, index) => inCell(index) && values2[index] === item);
            if (validRows.length) {
              return mean(validRows);
            } else {
              return null;
            }
          });
          traces.push({
            type: "scatter",
            mode: "lines+markers",
            x: items.map(context.safe),
            y,
            name: context.safe(entry),
            legendgroup: "b" + position,
            showlegend: index === 0,
            line: {
              color: items3[position],
            },
            marker: {
              color: items3[position],
              size: 9,
            },
            xaxis: "x" + text,
            yaxis: "y" + text,
          });
          const validIndexes = firstNum.map((item, index) => index).filter(inCell);
          traces.push({
            type: "scatter",
            mode: "markers",
            x: validIndexes.map((validIndex) => context.safe(values2[validIndex])),
            y: validIndexes.map((validIndex) => firstNum[validIndex]),
            legendgroup: "b" + position,
            showlegend: false,
            marker: {
              color: items3[position],
              size: 4,
              symbol: "circle-open",
            },
            xaxis: "x" + text,
            yaxis: "y" + text,
          });
          items4.push(
            `axes[0, ${index}].plot(${callback(items)}, ${callback(y)}, "o-", color="${items3[position]}", label=${callback(entry)})`,
          );
        });
        if (values) {
          items4.push(`axes[0, ${index}].set_title(${callback(`${context.head[context.v.c]} = ${item}`)})`);
        }
      });
      const title = `Multi-vari: ${context.head[context.v.y]}`;
      return {
        traces,
        layout,
        title,
        yTitle: context.head[context.v.y],
        py: [...items4, "axes[0, 0].legend()", `fig.suptitle(${callback(title)})`],
      };
    },
  );
  add(
    "refcurve",
    "Data with a user-defined curve",
    "Dữ liệu và đường cong tự nhập",
    "reference",
    [
      col("x", "X column", "Cột X", {
        pick: 0,
      }),
      col("y", "Y column", "Cột Y", {
        pick: 1,
      }),
      text("f", "Curve y = f(x)", "Đường y = f(x)", "x"),
    ],
    (context) => {
      const [x, y] = completeColumns(context, [context.v.x, context.v.y]).nums;
      const compileExprResult = Core.compileExpr(String(context.v.f));
      if (!x.length) {
        context.fail("No numeric rows.", "Không có dòng số.");
      }
      if (!compileExprResult) {
        context.fail(
          "Cannot read the formula. Example: 2*x^2 + 3*x - 1",
          "Không đọc được công thức. Ví dụ: 2*x^2 + 3*x - 1",
        );
      }
      const minimum = Math.min(...x);
      const maximum = Math.max(...x);
      const settingsX = Array.from(
        {
          length: 201,
        },
        (item, index) => minimum + ((maximum - minimum) * index) / 200,
      );
      const y2 = settingsX.map((item) => {
        const value = compileExprResult.f(item);
        if (Number.isFinite(value)) {
          return value;
        } else {
          return null;
        }
      });
      const validDifferences = x
        .map((item, index) => y[index] - compileExprResult.f(item))
        .filter(Number.isFinite);
      if (validDifferences.length) {
        context.stat(
          "Root mean square error against the curve",
          "Sai lệch bình phương trung bình so với đường",
          context.fmt(
            Math.sqrt(mean(validDifferences.map((validDifference) => validDifference * validDifference))),
          ),
        );
      }
      const title = `${context.head[context.v.y]} vs ${context.head[context.v.x]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x,
            y,
            name: "data",
          },
          {
            type: "scatter",
            mode: "lines",
            x: settingsX,
            y: y2,
            name: context.safe(`y = ${context.v.f}`),
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {},
        title,
        xTitle: context.head[context.v.x],
        yTitle: context.head[context.v.y],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x)}, ${callback(y)}, "o")`,
          `ax.plot(${callback(settingsX)}, ${callback(y2)}, color="red")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
  add(
    "paretotails",
    "Distribution with Pareto tails",
    "Phân bố có đuôi Pareto",
    "tails",
    [
      col("c", "Measurement column", "Cột số đo", {
        pick: 0,
      }),
      num("t", "Fraction in each tail (%)", "Tỉ lệ mỗi đuôi (%)", 10),
    ],
    (context) => {
      const sorted = context
        .num(context.v.c)
        .filter((measurementValue) => measurementValue !== null)
        .sort((first, second) => first - second);
      const ratio = Number(context.v.t) / 100;
      const sortedCount = sorted.length;
      if (!(ratio >= 0.02) || !(ratio <= 0.3)) {
        context.fail("Tail fraction must be 2 to 30%.", "Tỉ lệ đuôi từ 2 đến 30%.");
      }
      const lower = Math.floor(sortedCount * ratio);
      if (lower < 5 || new Set(sorted).size < 20) {
        context.fail(
          "Each tail needs at least 5 points and the data at least 20 distinct values.",
          "Mỗi đuôi cần ít nhất 5 điểm và dữ liệu cần ít nhất 20 giá trị khác nhau.",
        );
      }
      const sortedEntry = sorted[lower];
      const sortedEntry2 = sorted[sortedCount - 1 - lower];
      const gpdPwmResult = gpdPwm(sorted.slice(0, lower).map((value) => sortedEntry - value));
      const gpdPwmResult2 = gpdPwm(sorted.slice(sortedCount - lower).map((value) => value - sortedEntry2));
      if (![gpdPwmResult.scale, gpdPwmResult2.scale].every((item) => item > 0 && Number.isFinite(item))) {
        context.fail(
          "A tail cannot be fitted (too many identical values).",
          "Không khớp được một đuôi (quá nhiều giá trị trùng).",
        );
      }
      const lowerRatio = lower / sortedCount;
      const difference = 1 - lower / sortedCount;
      const sortedEntryDifference = sorted[sortedCount - 1] - sorted[0];
      const x = Array.from(
        {
          length: 300,
        },
        (item, index) =>
          sorted[0] - sortedEntryDifference * 0.1 + (sortedEntryDifference * 1.2 * index) / 299,
      );
      const products = x.map((value) =>
        value < sortedEntry
          ? lowerRatio * (1 - paretoTail(sortedEntry - value, gpdPwmResult))
          : value > sortedEntry2
            ? difference + (1 - difference) * paretoTail(value - sortedEntry2, gpdPwmResult2)
            : Math.min(
                difference,
                Math.max(
                  lowerRatio,
                  ((value) => {
                    let counter = 0;
                    while (counter < sortedCount - 1 && sorted[counter + 1] <= value) {
                      counter++;
                    }
                    const sortedEntry = sorted[counter];
                    const sortedEntry2 = sorted[Math.min(sortedCount - 1, counter + 1)];
                    return (
                      (counter +
                        0.5 +
                        (sortedEntry2 > sortedEntry
                          ? (value - sortedEntry) / (sortedEntry2 - sortedEntry)
                          : 0)) /
                      sortedCount
                    );
                  })(value),
                ),
              ),
      );
      context.stat(
        "Lower tail: threshold / shape / scale",
        "Đuôi dưới: ngưỡng / hệ số hình dạng / hệ số tỉ lệ",
        `${context.fmt(sortedEntry)} / ${context.fmt(gpdPwmResult.shape)} / ${context.fmt(gpdPwmResult.scale)}`,
      );
      context.stat(
        "Upper tail: threshold / shape / scale",
        "Đuôi trên: ngưỡng / hệ số hình dạng / hệ số tỉ lệ",
        `${context.fmt(sortedEntry2)} / ${context.fmt(gpdPwmResult2.shape)} / ${context.fmt(gpdPwmResult2.scale)}`,
      );
      context.note(
        "Tails fitted by probability-weighted moments; software using maximum likelihood gives slightly different values.",
        "Đuôi khớp bằng mô-men trọng số xác suất; phần mềm dùng hợp lý cực đại sẽ ra số hơi khác.",
      );
      const ratios = sorted.map((item, index) => (index + 0.5) / sortedCount);
      const title = `Pareto tails: ${context.head[context.v.c]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: sorted,
            y: ratios,
            name: "data",
          },
          {
            type: "scatter",
            mode: "lines",
            x,
            y: products,
            name: "CDF",
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {},
        title,
        xTitle: context.head[context.v.c],
        yTitle: "CDF",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(sorted)}, ${callback(ratios)}, "o", ms=3)`,
          `ax.plot(${callback(x)}, ${callback(products)}, color="red")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  );
})();
(function () {
  "use strict";

  const Extra = window.Extra;
  const MENU_GROUPS = [
    [
      "st_rep",
      "One-page reports",
      "Báo cáo một trang",
      [
        "procreport",
        "relreport",
        "charreport",
        "shiftreport",
        "gaugesheet",
        "gaugestable",
        "grrsheet",
        "agreesheet",
        "lifesheet",
        "trainsheet",
        "guardband",
        "tolstack",
        "acceptchart",
        "threeway",
        "oee",
      ],
    ],
    [
      "st_new",
      "New machine project (idea → SOP)",
      "Dự án máy mới (ý tưởng → SOP)",
      [
        "machneed",
        "vendorscore",
        "tco",
        "fmeasheet",
        "linesim",
        "runtest",
        "gatereport",
        "punchlist",
        "pminterval",
      ],
    ],
    [
      "st_spc",
      "Control charts (SPC)",
      "Biểu đồ kiểm soát (SPC)",
      ["xbar", "ma", "attr", "ewma", "cusum", "shortrun", "runchart", "fishbone", "aql"],
    ],
    [
      "st_cap",
      "Process capability (Cp/Cpk, Pp/Ppk)",
      "Năng lực quá trình (Cp/Cpk, Pp/Ppk)",
      [
        "capreport",
        "capsummary",
        "capsigma",
        "cpkmonth",
        "capbatch",
        "concession",
        "cmk",
        "boxcox",
        "johnson",
        "qq",
      ],
    ],
    [
      "st_msa",
      "Measurement systems (MSA, Gage R&R)",
      "Phân tích hệ thống đo (MSA, Gage R&R)",
      ["gagetype1", "gage", "gagetype3", "gagenested", "linearity", "agreement", "multivari"],
    ],
    [
      "st_metro",
      "Metrology & calibration",
      "Đo lường & hiệu chuẩn",
      ["uncert", "gumbudget", "enscore", "zscore", "calib"],
    ],
    ["st_test", "Hypothesis tests, ANOVA & regression", "Kiểm định giả thuyết, ANOVA & hồi quy", []],
    [
      "st_doe",
      "Design of experiments (DOE)",
      "Thiết kế thực nghiệm / thí nghiệm (DOE)",
      [
        "doe",
        "splitplot",
        "doeplan",
        "rsm",
        "rsmplan",
        "optimizer",
        "mixplan",
        "mixture",
        "maineffects",
        "interaction",
      ],
    ],
    [
      "st_life",
      "Reliability & life (Weibull)",
      "Độ tin cậy & tuổi thọ (Weibull)",
      ["weibullan", "weibayes", "demoplan", "altplan", "accfactor", "sprtplan"],
    ],
  ];
  MENU_GROUPS.forEach(([part, part2, part3]) => Extra.group(part, part2, part3));
  Object.entries(Extra.types).forEach(([key, entry]) => {
    if (entry.group === "spc" || entry.group === "tests") {
      entry.group = (MENU_GROUPS.find((menuGroup) => menuGroup[3].includes(key)) ||
        MENU_GROUPS.find((menuGroup) => menuGroup[0] === "st_test"))[0];
    }
  });
  delete Extra.GROUPS.spc;
  delete Extra.GROUPS.tests;
  Object.keys(Extra.GROUPS)
    .filter((key) => !key.startsWith("st_"))
    .forEach((validKey) => {
      const groupsEntry = Extra.GROUPS[validKey];
      delete Extra.GROUPS[validKey];
      Extra.GROUPS[validKey] = groupsEntry;
    });
})();
