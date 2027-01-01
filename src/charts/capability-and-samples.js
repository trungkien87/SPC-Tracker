/* Capability variants, sample statistics, gauge study Type 3. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const Spc = window.Spc;
  const { col, num, sel, text, py: callback } = Extra;
  const sumOf = (values) => values.reduce((total, value) => total + value, 0);
  const meanOf = (values) => sumOf(values) / values.length;
  const deviationOf = (values) =>
    Math.sqrt(
      ((values) => {
        const average = meanOf(values);
        return sumOf(values.map((value) => (value - average) ** 2)) / (values.length - 1);
      })(values),
    );
  const parseNumber = (cell) => {
    const text = String(cell).trim().replace(",", ".");
    if (text === "") {
      return null;
    } else {
      return Number(text);
    }
  };
  const formatP = (pValue) => (pValue < 0.001 ? "< 0.001" : pValue.toFixed(3));
  const readColumn = (context, key, minimum) => {
    const validNumbers = context.num(context.v[key]).filter((number) => number !== null);
    if (validNumbers.length < minimum) {
      context.fail(`Needs at least ${minimum} values.`, `Cần ít nhất ${minimum} dữ liệu.`);
    }
    return validNumbers;
  };
  const chiSquareCdf = (statistic, degrees) => Dist.gammaP(degrees / 2, statistic / 2);
  const histogramBars = (centres, counts, name) => ({
    type: "bar",
    x: centres,
    y: counts,
    name,
    marker: {
      color: "#9AC8EC",
      line: {
        color: "#404040",
        width: 1,
      },
    },
  });
  Extra.add("gagetype3", {
    group: "spc",
    name: ["Gage study Type 3 (no operator)", "Nghiên cứu thiết bị đo Type 3 (không có người đo)"],
    fn: "gage type 3",
    controls: [
      col("a", "1st reading (one row per part)", "Lần đo 1 (mỗi dòng một mẫu)"),
      col("b", "2nd reading", "Lần đo 2", {
        pick: 1,
      }),
      col("c", "3rd reading (optional)", "Lần đo 3 (tuỳ chọn)", {
        optional: true,
      }),
      text("tol", "Tolerance USL − LSL (optional)", "Dung sai USL − LSL (tuỳ chọn)", ""),
      sel("layout", "Table layout", "Dạng bảng", [
        ["wide", "One column per reading", "Mỗi cột một lần đo"],
        ["stacked", "Column 1 = part number, column 2 = readings", "Cột 1 là mã mẫu, cột 2 là số đo"],
      ]),
    ],
    draw(context) {
      const validItems = ["a", "b", "c"].filter((item) => Number(context.v[item]) >= 0);
      if (new Set(validItems.map((validItem) => context.v[validItem])).size !== validItems.length) {
        context.fail("Pick a different column for each reading.", "Mỗi lần đo phải là một cột khác nhau.");
      }
      const numbers = validItems.map((validItem) => context.num(context.v[validItem]));
      let validNumberEntries = numbers[0]
        .map((item, index) => numbers.map((number) => number[index]))
        .filter((numberEntry) => numberEntry.every((value) => value !== null));
      if (context.v.layout === "stacked" && validItems.length !== 2) {
        context.fail("Stacked data needs exactly two columns.", "Dữ liệu xếp chồng cần đúng hai cột.");
      }
      if (validItems.length === 2) {
        const map = new Map();
        validNumberEntries.forEach(([part, part2]) => {
          if (!map.has(part)) {
            map.set(part, []);
          }
          map.get(part).push(part2);
        });
        const items = [...new Set([...map.values()].map((item) => item.length))];
        const condition = [...map.keys()].every(Number.isInteger) && items.length === 1 && items[0] >= 2;
        if (context.v.layout === "stacked") {
          if (!condition) {
            context.fail(
              "Column 1 must be part numbers, each repeated the same number of times.",
              "Cột 1 phải là mã mẫu, mỗi mã lặp đúng số lần như nhau.",
            );
          }
          validNumberEntries = [...map.values()];
          context.note(
            "Column 1 read as the part number, column 2 as the readings (stacked data).",
            "Đã hiểu cột 1 là mã mẫu, cột 2 là số đo (dữ liệu xếp chồng).",
          );
        } else if (condition) {
          context.note(
            "Column 1 looks like a part number: if so, set Table layout to stacked.",
            "Cột 1 giống mã mẫu: nếu đúng vậy hãy chọn Dạng bảng là xếp chồng.",
          );
        }
      }
      const validNumberEntryCount = validNumberEntries.length;
      const valueCount = validNumberEntries.length ? validNumberEntries[0].length : validItems.length;
      const number = parseNumber(context.v.tol);
      if (validNumberEntryCount < 5) {
        context.fail("Needs at least 5 parts (25 is usual).", "Cần ít nhất 5 mẫu (thường 25).");
      }
      if (number !== null && !(number > 0)) {
        context.fail("Tolerance must be a positive number.", "Dung sai phải là số dương.");
      }
      const mapped = validNumberEntries.map(meanOf);
      const average = meanOf(mapped);
      const ratio2 =
        (valueCount * sumOf(mapped.map((value) => (value - average) ** 2))) / (validNumberEntryCount - 1);
      const ratio =
        sumOf(
          validNumberEntries.map((validNumberEntry, index) =>
            sumOf(validNumberEntry.map((value) => (value - mapped[index]) ** 2)),
          ),
        ) /
        (validNumberEntryCount * (valueCount - 1));
      const root = Math.sqrt(ratio);
      const maximumRoot = Math.sqrt(Math.max(0, (ratio2 - ratio) / valueCount));
      const hypotResult = Math.hypot(root, maximumRoot);
      const fmt = context.fmt;
      if (!(hypotResult > 0)) {
        context.fail("All readings are equal.", "Mọi số đo bằng nhau.");
      }
      const grrOfStudyVariation2 = (root * 100) / hypotResult;
      const grrOfTolerance = number === null ? null : (root * 600) / number;
      const grrOfStudyVariation = grrOfTolerance === null ? grrOfStudyVariation2 : grrOfTolerance;
      const maximum = root > 0 ? Math.max(1, Math.floor((maximumRoot * 1.41) / root)) : null;
      context.stat("Repeatability standard deviation", "Độ lệch chuẩn lặp lại", fmt(root));
      context.stat("Part-to-part standard deviation", "Độ lệch chuẩn giữa các mẫu", fmt(maximumRoot));
      context.stat(
        "%GRR of study variation",
        "%GRR theo biến động nghiên cứu",
        `${fmt(grrOfStudyVariation2)}%`,
      );
      if (grrOfTolerance !== null) {
        context.stat("%GRR of tolerance (6 × s)", "%GRR theo dung sai (6 × s)", `${fmt(grrOfTolerance)}%`);
      }
      context.stat(
        "Number of distinct categories",
        "Số nhóm phân biệt được (ndc)",
        maximum === null ? "—" : String(maximum),
      );
      context.stat(
        "Parts / readings per part",
        "Số mẫu / số lần đo mỗi mẫu",
        `${validNumberEntryCount} / ${valueCount}`,
      );
      context.stat(
        "Conclusion (10% / 30% rule)",
        "Kết luận (mức 10% / 30%)",
        grrOfStudyVariation <= 10
          ? validNumberEntryCount < 25
            ? context.tr(
                "Preliminary: within 10%, but too few parts",
                "Sơ bộ: trong mức 10% nhưng còn ít mẫu",
              )
            : context.tr("Acceptable", "Đạt")
          : grrOfStudyVariation <= 30
            ? context.tr("Marginal", "Chấp nhận có điều kiện")
            : context.tr("Not acceptable", "Không đạt"),
      );
      if (validNumberEntryCount < 25) {
        context.note(
          "Fewer than 25 parts: the estimate is rough. The usual Type 3 study has 25 parts measured twice.",
          "Dưới 25 mẫu: ước lượng còn thô. Type 3 thường dùng 25 mẫu, mỗi mẫu đo 2 lần.",
        );
      }
      const totals = validNumberEntries.map((validNumberEntry, index) => index + 1);
      const title = `Type 3: %GRR = ${fmt(grrOfStudyVariation)}%`;
      return {
        traces: validItems.map((validItem, index) => ({
          type: "scatter",
          mode: "markers",
          x: totals,
          y: validNumberEntries.map((validNumberEntry) => validNumberEntry[index]),
          name: context.safe(context.head[context.v[validItem]]),
        })),
        title,
        xTitle: context.tr("Part", "Mẫu"),
        yTitle: context.tr("Reading", "Số đo"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...validItems.map(
            (validItem, index) =>
              `ax.plot(${callback(totals)}, ${callback(validNumberEntries.map((validNumberEntry) => validNumberEntry[index]))}, "o")`,
          ),
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("describe", {
    group: "tests",
    name: ["Descriptive statistics", "Thống kê mô tả"],
    fn: "mean std skewness kurtosis",
    controls: [col("c", "Data column", "Cột dữ liệu")],
    draw(context) {
      const values = readColumn(context, "c", 3);
      const valueCount = values.length;
      const deviation = deviationOf(values);
      const average = meanOf(values);
      const sorted = values.slice().sort((first, second) => first - second);
      const fmt = context.fmt;
      if (!(deviation > 0)) {
        context.fail("All values are equal.", "Mọi dữ liệu bằng nhau.");
      }
      const quantileAt = (share) => {
        const minimum = Math.min(valueCount, Math.max(1, (valueCount + 1) * share));
        const lower = Math.floor(minimum);
        return (
          sorted[lower - 1] + (minimum - lower) * ((sorted[lower] ?? sorted[lower - 1]) - sorted[lower - 1])
        );
      };
      const total = sumOf(values.map((value) => ((value - average) / deviation) ** 3));
      const powersTotal = sumOf(values.map((value) => ((value - average) / deviation) ** 4));
      const skewness = valueCount > 2 ? (total * valueCount) / ((valueCount - 1) * (valueCount - 2)) : null;
      const excessKurtosis =
        valueCount > 3
          ? (powersTotal * valueCount * (valueCount + 1)) /
              ((valueCount - 1) * (valueCount - 2) * (valueCount - 3)) -
            ((valueCount - 1) ** 2 * 3) / ((valueCount - 2) * (valueCount - 3))
          : null;
      const ttest1Result = Extra.stats.ttest1(values, 0, "two", 0.95);
      const items = [
        Math.sqrt(
          ((valueCount - 1) * deviation * deviation) / Dist.quantile("chi2", 0.975, [valueCount - 1]),
        ),
        Math.sqrt(
          ((valueCount - 1) * deviation * deviation) / Dist.quantile("chi2", 0.025, [valueCount - 1]),
        ),
      ];
      context.stat("N", "N", String(valueCount));
      context.stat("Mean", "Trung bình", fmt(average));
      context.stat(
        "Standard error of mean",
        "Sai số chuẩn của trung bình",
        fmt(deviation / Math.sqrt(valueCount)),
      );
      context.stat("Standard deviation", "Độ lệch chuẩn", fmt(deviation));
      context.stat("Variance", "Phương sai", fmt(deviation * deviation));
      context.stat(
        "Coefficient of variation",
        "Hệ số biến thiên",
        average === 0 ? "—" : `${fmt((deviation * 100) / Math.abs(average))}%`,
      );
      context.stat(
        "Minimum / Q1 / median",
        "Nhỏ nhất / Q1 / trung vị",
        `${fmt(sorted[0])} / ${fmt(quantileAt(0.25))} / ${fmt(quantileAt(0.5))}`,
      );
      context.stat(
        "Q3 / maximum / range",
        "Q3 / lớn nhất / khoảng biến thiên",
        `${fmt(quantileAt(0.75))} / ${fmt(sorted[valueCount - 1])} / ${fmt(sorted[valueCount - 1] - sorted[0])}`,
      );
      if (skewness !== null) {
        context.stat("Skewness", "Hệ số bất đối xứng (skewness)", fmt(skewness));
      }
      if (excessKurtosis !== null) {
        context.stat(
          "Excess kurtosis",
          "Hệ số nhọn dư (excess kurtosis = kurtosis − 3)",
          fmt(excessKurtosis),
        );
      }
      context.stat(
        "95% interval for the mean",
        "Khoảng tin cậy 95% của trung bình",
        `${fmt(ttest1Result.lo)} … ${fmt(ttest1Result.hi)}`,
      );
      context.stat(
        "95% interval for the standard deviation",
        "Khoảng tin cậy 95% của độ lệch chuẩn",
        `${fmt(items[0])} … ${fmt(items[1])}`,
      );
      const normality = Spc.andersonDarling(values);
      if (normality) {
        context.stat(
          "Normality, Anderson-Darling p",
          "Phân bố chuẩn, Anderson-Darling p",
          formatP(normality.p),
        );
      }
      const title = `${context.tr("Histogram", "Biểu đồ tần số")}: ${context.head[context.v.c]}`;
      return {
        traces: [
          {
            type: "histogram",
            x: values,
            name: context.safe(context.head[context.v.c]),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#404040",
                width: 1,
              },
            },
          },
        ],
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${callback(values)}, bins="auto")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("var1", {
    group: "tests",
    name: ["One-sample variance test (chi-square)", "Kiểm định phương sai một mẫu (khi bình phương)"],
    fn: "variance",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      text("s0", "Claimed standard deviation σ0", "Độ lệch chuẩn cần so σ0", ""),
      sel("alt", "Alternative", "Giả thuyết đối", [
        ["two", "Not equal ≠", "Khác ≠"],
        ["less", "Less than <", "Nhỏ hơn <"],
        ["greater", "Greater than >", "Lớn hơn >"],
      ]),
    ],
    draw(context) {
      const values = readColumn(context, "c", 3);
      const valueCount = values.length;
      const deviation = deviationOf(values);
      const number = parseNumber(context.v.s0);
      const fmt = context.fmt;
      if (number === null || !(number > 0)) {
        context.fail("Enter σ0 (a positive number).", "Hãy nhập σ0 (số dương).");
      }
      const chiSquare = ((valueCount - 1) * deviation * deviation) / (number * number);
      const chiSquareCdfResult = chiSquareCdf(chiSquare, valueCount - 1);
      const chiSquareCdfResult2 =
        context.v.alt === "less"
          ? chiSquareCdfResult
          : context.v.alt === "greater"
            ? 1 - chiSquareCdfResult
            : Math.min(1, Math.min(chiSquareCdfResult, 1 - chiSquareCdfResult) * 2);
      context.stat("N / standard deviation", "N / độ lệch chuẩn", `${valueCount} / ${fmt(deviation)}`);
      context.stat(
        "Chi-square / degrees of freedom",
        "Khi bình phương / bậc tự do",
        `${fmt(chiSquare)} / ${valueCount - 1}`,
      );
      context.stat("p-value", "Giá trị p", formatP(chiSquareCdfResult2));
      context.stat(
        "95% interval for σ",
        "Khoảng tin cậy 95% của σ",
        `${fmt(Math.sqrt(((valueCount - 1) * deviation * deviation) / Dist.quantile("chi2", 0.975, [valueCount - 1])))} … ${fmt(Math.sqrt(((valueCount - 1) * deviation * deviation) / Dist.quantile("chi2", 0.025, [valueCount - 1])))}`,
      );
      context.stat(
        "Conclusion",
        "Kết luận",
        chiSquareCdfResult2 < 0.05
          ? context.tr("p < 0.05: reject H0", "p < 0,05: bác bỏ H0")
          : context.tr("p ≥ 0.05: not enough evidence", "p ≥ 0,05: chưa đủ bằng chứng"),
      );
      context.note("This test assumes normal data.", "Kiểm định này giả định dữ liệu theo phân bố chuẩn.");
      const title = `σ0 = ${fmt(number)}, s = ${fmt(deviation)}`;
      return {
        traces: [
          {
            type: "histogram",
            x: values,
            name: context.safe(context.head[context.v.c]),
            marker: {
              color: "#9AC8EC",
            },
          },
        ],
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${callback(values)}, bins="auto")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("gof", {
    group: "tests",
    name: ["Chi-square goodness-of-fit", "Kiểm định khi bình phương độ phù hợp"],
    fn: "goodness",
    controls: [
      col("o", "Observed counts column", "Cột số đếm quan sát"),
      col("e", "Expected ratios column (empty = all equal)", "Cột tỉ lệ kỳ vọng (trống = bằng nhau)", {
        optional: true,
      }),
    ],
    draw(context) {
      const condition = Number(context.v.e) >= 0;
      const observedCountsValues = context.num(context.v.o);
      const expectedRatiosValues = condition ? context.num(context.v.e) : null;
      const conditions = observedCountsValues.map(
        (value, index) => value !== null && (!condition || expectedRatiosValues[index] !== null),
      );
      const kept = observedCountsValues.filter((item, index) => conditions[index]);
      const kept2 = condition
        ? expectedRatiosValues.filter((item, index) => conditions[index])
        : kept.map(() => 1);
      const keptCount = kept.length;
      const categories = sumOf(kept);
      const fmt = context.fmt;
      if (
        keptCount < 2 ||
        kept.some((value) => value < 0 || !Number.isInteger(value)) ||
        !(categories > 0) ||
        kept2.some((value) => !(value > 0))
      ) {
        context.fail(
          "Needs at least 2 categories, whole non-negative counts and positive expected ratios.",
          "Cần ít nhất 2 nhóm, số đếm nguyên không âm và tỉ lệ kỳ vọng dương.",
        );
      }
      const ratios = kept2.map((value) => (categories * value) / sumOf(kept2));
      const chiSquare = sumOf(kept.map((value, index) => (value - ratios[index]) ** 2 / ratios[index]));
      const pValue = 1 - chiSquareCdf(chiSquare, keptCount - 1);
      context.stat("Categories / total count", "Số nhóm / tổng số đếm", `${keptCount} / ${categories}`);
      context.stat(
        "Chi-square / degrees of freedom",
        "Khi bình phương / bậc tự do",
        `${fmt(chiSquare)} / ${keptCount - 1}`,
      );
      context.stat("p-value", "Giá trị p", formatP(pValue));
      context.stat(
        "Conclusion",
        "Kết luận",
        pValue < 0.05
          ? context.tr("p < 0.05: does not fit the expected ratios", "p < 0,05: không khớp tỉ lệ kỳ vọng")
          : context.tr(
              "p ≥ 0.05: no evidence against the expected ratios",
              "p ≥ 0,05: chưa có bằng chứng là không khớp",
            ),
      );
      if (ratios.some((ratio) => ratio < 5)) {
        context.note(
          "Some expected counts are below 5; combine categories if possible.",
          "Có số đếm kỳ vọng dưới 5; nên gộp nhóm nếu được.",
        );
      }
      const x = kept.map((item, index) => String(index + 1));
      const title = `χ² = ${fmt(chiSquare)}, p = ${formatP(pValue)}`;
      return {
        traces: [
          histogramBars(x, kept, context.tr("Observed", "Quan sát")),
          {
            type: "scatter",
            mode: "lines+markers",
            x,
            y: ratios,
            name: context.tr("Expected", "Kỳ vọng"),
            line: {
              color: "#1C1C1C",
            },
          },
        ],
        title,
        xTitle: context.tr("Category (row number)", "Nhóm (số thứ tự dòng)"),
        yTitle: context.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${callback(x)}, ${callback(kept)})`,
          `ax.plot(${callback(x)}, ${callback(ratios)}, "o-r")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  const rankWithTies = (values) => {
    const sortedItems = values
      .map((value, index) => [value, index])
      .sort((first, second) => first[0] - second[0]);
    const list = new Array(values.length);
    for (let index = 0; index < sortedItems.length;) {
      let index2 = index;
      while (index2 < sortedItems.length && sortedItems[index2][0] === sortedItems[index][0]) {
        index2++;
      }
      for (let index3 = index; index3 < index2; index3++) {
        list[sortedItems[index3][1]] = (index + index2 + 1) / 2;
      }
      index = index2;
    }
    return list;
  };
  const extraColumn = (context, number) =>
    col(context, `Column ${number} (optional)`, `Cột ${number} (tuỳ chọn)`, {
      optional: true,
    });
  Extra.add("corr", {
    group: "tests",
    name: ["Correlation matrix (Pearson / Spearman)", "Ma trận tương quan (Pearson / Spearman)"],
    fn: "correlation",
    controls: [
      col("a", "Column 1", "Cột 1"),
      col("b", "Column 2", "Cột 2", {
        pick: 1,
      }),
      extraColumn("c", 3),
      extraColumn("d", 4),
      extraColumn("e", 5),
      sel("method", "Method", "Phương pháp", [
        ["pearson", "Pearson", "Pearson"],
        ["spearman", "Spearman (ranks)", "Spearman (theo hạng)"],
      ]),
    ],
    draw(context) {
      const items = [
        ...new Set(
          ["a", "b", "c", "d", "e"].map((item) => Number(context.v[item])).filter((number) => number >= 0),
        ),
      ];
      if (items.length < 2) {
        context.fail("Pick at least 2 different columns.", "Chọn ít nhất 2 cột khác nhau.");
      }
      const numbers = items.map((item) => context.num(item));
      const allMatches = numbers[0].map((item, index) => numbers.every((number) => number[index] !== null));
      let validNumbers = numbers.map((number) => number.filter((item, index) => allMatches[index]));
      const firstNumberCount = validNumbers[0].length;
      const fmt = context.fmt;
      if (firstNumberCount < 3) {
        context.fail("Needs at least 3 complete rows.", "Cần ít nhất 3 dòng đủ dữ liệu.");
      }
      if (context.v.method === "spearman") {
        validNumbers = validNumbers.map(rankWithTies);
      }
      const safeResults = items.map((item) => context.safe(context.head[item]));
      const z = validNumbers.map((validNumber) =>
        validNumbers.map((validNumber2) =>
          ((validNumber2, validNumber) => {
            const average = meanOf(validNumber2);
            const validNumberAverage = meanOf(validNumber);
            let total3 = 0;
            let total = 0;
            let total2 = 0;
            validNumber2.forEach((value, index) => {
              total3 += (value - average) * (validNumber[index] - validNumberAverage);
              total += (value - average) ** 2;
              total2 += (validNumber[index] - validNumberAverage) ** 2;
            });
            if (total > 0 && total2 > 0) {
              return total3 / Math.sqrt(total * total2);
            } else {
              return null;
            }
          })(validNumber, validNumber2),
        ),
      );
      if (z.some((row) => row.some((value) => value === null))) {
        context.fail("A column has no variation.", "Có cột không thay đổi giá trị.");
      }
      const correlationP = (value) =>
        Math.abs(value) >= 0.999999999999999
          ? 0
          : Dist.D.t.cdf(
              -Math.abs(value) * Math.sqrt((firstNumberCount - 2) / (1 - value * value)),
              firstNumberCount - 2,
            ) * 2;
      for (let index = 0; index < items.length; index++) {
        for (let index2 = index + 1; index2 < items.length; index2++) {
          context.stat(
            `r, p: ${context.head[items[index]]} × ${context.head[items[index2]]}`,
            `r, p: ${context.head[items[index]]} × ${context.head[items[index2]]}`,
            `${fmt(z[index][index2])} ; p ${formatP(correlationP(z[index][index2]))}`,
          );
        }
      }
      context.stat("N", "N", String(firstNumberCount));
      context.note("Correlation does not prove cause.", "Tương quan không chứng minh quan hệ nhân quả.");
      const title = context.tr("Correlation matrix", "Ma trận tương quan");
      return {
        traces: [
          {
            type: "heatmap",
            x: safeResults,
            y: safeResults,
            z,
            zmin: -1,
            zmax: 1,
            colorscale: "RdBu",
            reversescale: false,
            text: z.map((row) => row.map((value) => value.toFixed(2))),
            texttemplate: "%{text}",
          },
        ],
        layout: {
          yaxis: {
            autorange: "reversed",
          },
        },
        title,
        py: [
          "fig, ax = plt.subplots(figsize=(7, 6))",
          `im = ax.imshow(${callback(z)}, vmin=-1, vmax=1, cmap="RdBu_r")`,
          "fig.colorbar(im)",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("probcalc", {
    group: "tests",
    name: ["Probability calculator", "Máy tính xác suất"],
    fn: "quantile",
    noData: true,
    controls: [
      sel("dist", "Distribution", "Phân bố", [
        ["normal", "Normal (μ, σ)", "Chuẩn (μ, σ)"],
        ["binomial", "Binomial (n, p)", "Nhị thức (n, p)"],
        ["poisson", "Poisson (λ)", "Poisson (λ)"],
        ["exponential", "Exponential (mean)", "Mũ (trung bình)"],
      ]),
      num("a", "1st parameter (μ, n, λ or mean)", "Tham số 1 (μ, n, λ hoặc trung bình)", 0),
      num("b", "2nd parameter (σ or p)", "Tham số 2 (σ hoặc p)", 1),
      text("x", "Value x → probability", "Giá trị x → xác suất", "1.96"),
      text("q", "Probability → value (0 to 1, optional)", "Xác suất → giá trị (0 đến 1, tuỳ chọn)", ""),
    ],
    draw(context) {
      const distribution = context.v.dist;
      const stParameter = context.n("a");
      const ndParameter = context.n("b");
      const number = parseNumber(context.v.x);
      const number2 = parseNumber(context.v.q);
      const fmt = context.fmt;
      const condition = distribution === "binomial" || distribution === "poisson";
      if (distribution === "normal" && !(ndParameter > 0)) {
        context.fail("σ must be positive.", "σ phải dương.");
      }
      if (
        distribution === "binomial" &&
        (!Number.isInteger(stParameter) ||
          !(stParameter >= 1) ||
          !(stParameter <= 1000) ||
          !(ndParameter >= 0) ||
          !(ndParameter <= 1))
      ) {
        context.fail("n: whole number 1–1000; p: 0 to 1.", "n: số nguyên 1–1000; p: từ 0 đến 1.");
      }
      if (
        (distribution === "poisson" || distribution === "exponential") &&
        (!(stParameter > 0) || (distribution === "poisson" && !(stParameter <= 500)))
      ) {
        context.fail(
          "The first parameter must be positive (λ at most 500).",
          "Tham số 1 phải dương (λ tối đa 500).",
        );
      }
      if (number === null || !Number.isFinite(number)) {
        context.fail("Enter x.", "Hãy nhập x.");
      }
      if (number2 !== null && (!(number2 > 0) || !(number2 < 1))) {
        context.fail("The probability must be between 0 and 1.", "Xác suất phải trong khoảng 0 đến 1.");
      }
      let list;
      let mapped;
      let total;
      let maximum;
      let value2 = null;
      let value = null;
      if (condition) {
        const discreteProbability = (discreteProbability) =>
          distribution === "binomial"
            ? ((discreteProbability, stParameter, ndParameter) =>
                discreteProbability < 0 || discreteProbability > stParameter
                  ? 0
                  : ndParameter <= 0
                    ? +(discreteProbability === 0)
                    : ndParameter >= 1
                      ? +(discreteProbability === stParameter)
                      : Math.exp(
                          Dist.lgam(stParameter + 1) -
                            Dist.lgam(discreteProbability + 1) -
                            Dist.lgam(stParameter - discreteProbability + 1) +
                            discreteProbability * Math.log(ndParameter) +
                            (stParameter - discreteProbability) * Math.log(1 - ndParameter),
                        ))(discreteProbability, stParameter, ndParameter)
            : ((discreteProbability, stParameter) =>
                discreteProbability < 0
                  ? 0
                  : Math.exp(
                      discreteProbability * Math.log(stParameter) -
                        stParameter -
                        Dist.lgam(discreteProbability + 1),
                    ))(discreteProbability, stParameter);
        const stParameter2 =
          distribution === "binomial"
            ? stParameter
            : Math.ceil(stParameter + Math.sqrt(stParameter) * 8 + 10);
        list = Array.from(
          {
            length: stParameter2 + 1,
          },
          (item, index) => index,
        );
        mapped = list.map(discreteProbability);
        total = sumOf(mapped.filter((item, index) => index <= number));
        maximum = Math.max(0, 1 - sumOf(mapped.filter((item, index) => index < number)));
        value2 = Number.isInteger(number) ? discreteProbability(number) : 0;
        if (number2 !== null) {
          let total = 0;
          value = list.find((item) => (total += mapped[item]) >= number2 - 1e-12) ?? stParameter2;
        }
      } else {
        const items = distribution === "normal" ? [stParameter, ndParameter] : [stParameter];
        const item = Dist.D[distribution];
        total = item.cdf(number, ...items);
        maximum = 1 - total;
        if (number2 !== null) {
          value = Dist.quantile(distribution, number2, items);
        }
        const difference = distribution === "normal" ? stParameter - ndParameter * 4 : 0;
        const total2 = distribution === "normal" ? stParameter + ndParameter * 4 : stParameter * 7;
        list = Array.from(
          {
            length: 201,
          },
          (item, index) => difference + (index * (total2 - difference)) / 200,
        );
        mapped = list.map((entry) => item.pdf(entry, ...items));
      }
      context.stat(`P(X ≤ ${fmt(number)})`, `P(X ≤ ${fmt(number)})`, total.toFixed(6));
      context.stat(
        condition ? `P(X ≥ ${fmt(number)})` : `P(X > ${fmt(number)})`,
        condition ? `P(X ≥ ${fmt(number)})` : `P(X > ${fmt(number)})`,
        maximum.toFixed(6),
      );
      if (value2 !== null) {
        context.stat(`P(X = ${fmt(number)})`, `P(X = ${fmt(number)})`, value2.toFixed(6));
      }
      if (value !== null) {
        context.stat(
          `Smallest x with P(X ≤ x) ≥ ${number2}`,
          `x nhỏ nhất có P(X ≤ x) ≥ ${number2}`,
          fmt(value),
        );
      }
      const title = `${distribution} (${fmt(stParameter)}${distribution === "normal" || distribution === "binomial" ? `, ${fmt(ndParameter)}` : ""})`;
      return {
        traces: [
          condition
            ? {
                type: "bar",
                x: list,
                y: mapped,
                marker: {
                  color: list.map((value) => (value <= number ? "#2F6CB6" : "#CFCFCF")),
                },
                name: "P(X = k)",
              }
            : {
                type: "scatter",
                mode: "lines",
                x: list,
                y: mapped,
                name: "f(x)",
              },
          ...(condition
            ? []
            : [
                {
                  type: "scatter",
                  mode: "lines",
                  x: list.filter((value) => value <= number),
                  y: mapped.filter((item, index) => list[index] <= number),
                  fill: "tozeroy",
                  name: "P(X ≤ x)",
                  line: {
                    width: 0,
                  },
                  fillcolor: "rgba(47,108,182,0.3)",
                },
              ]),
        ],
        title,
        xTitle: "x",
        yTitle: condition ? context.tr("Probability", "Xác suất") : context.tr("Density", "Mật độ"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          condition
            ? `ax.bar(${callback(list)}, ${callback(mapped)})`
            : `ax.plot(${callback(list)}, ${callback(mapped)})`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  const TOLERANCE_MODELS = [
    ["auto", "Best fit (lowest AIC)", "Tự chọn (AIC nhỏ nhất)"],
    ["normal", "Normal", "Chuẩn"],
    ["lognormal", "Lognormal", "Lô-ga chuẩn"],
    ["weibull", "Weibull", "Weibull"],
    ["gamma", "Gamma", "Gamma"],
    ["exponential", "Exponential", "Mũ"],
    ["logistic", "Logistic", "Logistic"],
    ["loglogistic", "Log-logistic", "Log-logistic"],
  ];
  const SUBGROUP_SIZES = [3, 4, 5, 6];
  const gradeOf = (value) =>
    value >= 2
      ? "A++"
      : value >= 1.67
        ? "A+"
        : value >= 1.33
          ? "A"
          : value >= 1
            ? "B"
            : value >= 0.67
              ? "C"
              : "D";
  Extra.add("capsigma", {
    group: "spc",
    name: [
      "Capability by sigma level (3σ–6σ), choose distribution",
      "Năng lực theo mức sigma (3σ–6σ), chọn phân bố",
    ],
    fn: "sigma level percentile capability",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      sel("level", "Required level", "Mức yêu cầu", [
        ["4", "4σ (Ppk ≥ 1.33), usual", "4σ (Ppk ≥ 1,33), thông dụng"],
        ["3", "3σ (Ppk ≥ 1.00)", "3σ (Ppk ≥ 1,00)"],
        ["5", "5σ (Ppk ≥ 1.67)", "5σ (Ppk ≥ 1,67)"],
        ["6", "6σ (Ppk ≥ 2.00)", "6σ (Ppk ≥ 2,00)"],
      ]),
      sel("model", "Distribution model", "Mô hình phân bố", TOLERANCE_MODELS),
    ],
    draw(context) {
      const values = readColumn(context, "c", 10);
      const number = parseNumber(context.v.lsl);
      const uslNumber = parseNumber(context.v.usl);
      const number2 = Number(context.v.level) || 4;
      const fmt = context.fmt;
      if (number === null && uslNumber === null) {
        context.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (number !== null && !Number.isFinite(number)) ||
        (uslNumber !== null && !Number.isFinite(uslNumber)) ||
        (number !== null && uslNumber !== null && number >= uslNumber)
      ) {
        context.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      const sortedRecords = TOLERANCE_MODELS.slice(1)
        .map((row) => row[0])
        .filter((firstRow) => Dist.D[firstRow])
        .map((validFirstRow) => ({
          id: validFirstRow,
          fit: Dist.fit(validFirstRow, values),
        }))
        .filter((record) => record.fit && Number.isFinite(record.fit.aic))
        .sort((first, second) => first.fit.aic - second.fit.aic);
      const match =
        context.v.model && context.v.model !== "auto"
          ? sortedRecords.find((sortedRecord) => sortedRecord.id === context.v.model)
          : sortedRecords[0];
      if (!match) {
        context.fail(
          "This distribution cannot be fitted to these data (for example zero or negative values).",
          "Không khớp được phân bố này với dữ liệu (ví dụ có số 0 hoặc số âm).",
        );
      }
      const item = Dist.D[match.id];
      const params = match.fit.params;
      const quantileFromZ = (subgroupSize) =>
        Dist.quantile(match.id, Dist.D.normal.cdf(subgroupSize, 0, 1), params);
      const quantileFromZResult = quantileFromZ(0);
      const numberQuantileFromZ = quantileFromZ(-3);
      const quantileFromZResult2 = quantileFromZ(3);
      const minimum = Math.min(
        uslNumber === null
          ? Infinity
          : (uslNumber - quantileFromZResult) / (quantileFromZResult2 - quantileFromZResult),
        number === null
          ? Infinity
          : (quantileFromZResult - number) / (quantileFromZResult - numberQuantileFromZ),
      );
      const expectedOutOfLimits =
        ((number === null ? 0 : item.cdf(number, ...params)) +
          (uslNumber === null ? 0 : 1 - item.cdf(uslNumber, ...params))) *
        1000000;
      const match2 = TOLERANCE_MODELS.find((toleranceModel) => toleranceModel[0] === match.id);
      context.stat("Distribution used", "Phân bố đang dùng", context.tr(match2[1], match2[2]));
      context.stat("Ppk (percentile method, overall)", "Ppk (phương pháp phân vị, toàn bộ)", fmt(minimum));
      context.stat("Expected out of limits (ppm)", "Ngoài giới hạn dự kiến (ppm)", fmt(expectedOutOfLimits));
      const quantileMinimum = Math.min(
        uslNumber === null
          ? Infinity
          : -Dist.quantile(
              "normal",
              Math.min(0.5, Math.max(1e-16, 1 - item.cdf(uslNumber, ...params))),
              [0, 1],
            ),
        number === null
          ? Infinity
          : -Dist.quantile("normal", Math.min(0.5, Math.max(1e-16, item.cdf(number, ...params))), [0, 1]),
      );
      context.stat(
        "Ppk (Z-score method, for comparison)",
        "Ppk (cách Z-score, để đối chiếu)",
        fmt(quantileMinimum / 3),
      );
      context.stat("Grade", "Xếp hạng", gradeOf(minimum));
      for (const subgroupSize of SUBGROUP_SIZES) {
        const quantileFromZResult = quantileFromZ(-subgroupSize);
        const quantileFromZResult2 = quantileFromZ(subgroupSize);
        const condition = minimum >= subgroupSize / 3 - 1e-9;
        context.stat(
          `${subgroupSize}σ: Ppk ≥ ${(subgroupSize / 3).toFixed(2)}`,
          `${subgroupSize}σ: Ppk ≥ ${(subgroupSize / 3).toFixed(2)}`,
          `${condition ? context.tr("PASS", "ĐẠT") : context.tr("FAIL", "KHÔNG ĐẠT")} ; ${context.tr(`±${subgroupSize}σ spread`, `dải ±${subgroupSize}σ`)} ${fmt(quantileFromZResult)} … ${fmt(quantileFromZResult2)}`,
        );
      }
      if (sortedRecords.length > 1) {
        context.stat(
          "Models by AIC (smaller is better)",
          "Xếp mô hình theo AIC (nhỏ hơn là khớp hơn)",
          sortedRecords
            .slice(0, 4)
            .map(
              (item) =>
                `${TOLERANCE_MODELS.find((toleranceModel) => toleranceModel[0] === item.id)[1]} ${item.fit.aic.toFixed(1)}`,
            )
            .join(", "),
        );
      }
      context.note(
        "Levels are read as Ppk ≥ level ÷ 3 with no 1.5σ shift. Check how your company or customer defines them.",
        "Mức được hiểu là Ppk ≥ mức ÷ 3, không cộng dịch chuyển 1,5σ. Hãy đối chiếu định nghĩa của công ty hoặc khách hàng.",
      );
      if (values.length < 100) {
        context.note(
          "Fewer than 100 values: the tails of the fitted model are uncertain.",
          "Dưới 100 dữ liệu: phần đuôi của mô hình chưa chắc chắn.",
        );
      }
      const minimum2 = Math.min(
        quantileFromZ(-number2),
        ...values,
        number === null ? quantileFromZResult : number,
      );
      const maximum = Math.max(
        quantileFromZ(number2),
        ...values,
        uslNumber === null ? quantileFromZResult : uslNumber,
      );
      const x = Array.from(
        {
          length: 200,
        },
        (item, index) => minimum2 + (index * (maximum - minimum2)) / 199,
      );
      const densities = x.map((entry) => item.pdf(entry, ...params));
      const validItems = [
        ["LSL", number, "#404040"],
        ["USL", uslNumber, "#404040"],
        [`−${number2}σ`, quantileFromZ(-number2), "#AC6D9A"],
        [`+${number2}σ`, quantileFromZ(number2), "#AC6D9A"],
      ].filter((item) => item[1] !== null);
      const title = `${context.head[context.v.c]}: Ppk = ${fmt(minimum)} (${match2[1]})`;
      return {
        traces: [
          {
            type: "histogram",
            x: values,
            histnorm: "probability density",
            name: context.tr("Data", "Dữ liệu"),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#404040",
                width: 1,
              },
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x,
            y: densities,
            name: context.tr("Fitted model", "Mô hình khớp"),
            line: {
              color: "#1C1C1C",
            },
          },
        ],
        layout: {
          shapes: validItems.map((validItem) => ({
            type: "line",
            x0: validItem[1],
            x1: validItem[1],
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color: validItem[2],
              dash: "dash",
            },
          })),
          annotations: validItems.map((validItem) => ({
            x: validItem[1],
            yref: "paper",
            y: 1,
            yanchor: "bottom",
            showarrow: false,
            text: validItem[0],
            font: {
              color: validItem[2],
            },
          })),
        },
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Density", "Mật độ"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${callback(values)}, bins="auto", density=True)`,
          `ax.plot(${callback(x)}, ${callback(densities)}, color="red")`,
          ...validItems.map((validItem) => `ax.axvline(${validItem[1]}, ls="--")`),
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("cpkmonth", {
    group: "spc",
    name: ["Capability by month / period (Cpk, Ppk, Cmk)", "Năng lực theo tháng / kỳ (Cpk, Ppk, Cmk)"],
    fn: "capability by group",
    controls: [
      col("c", "Measurement column", "Cột số đo"),
      col("g", "Month / period column", "Cột tháng / kỳ", {
        pick: 1,
        any: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      sel("index", "Index judged", "Chỉ số dùng để kết luận", [
        ["cpk", "Cpk (short-term spread)", "Cpk (biến động ngắn hạn)"],
        ["ppk", "Ppk (overall spread)", "Ppk (biến động toàn bộ)"],
        ["cmk", "Cmk (machine run)", "Cmk (chạy máy)"],
      ]),
      text(
        "need",
        "Required value (empty: Cmk 1.67, else 1.33)",
        "Giá trị yêu cầu (trống: Cmk 1,67; còn lại 1,33)",
        "",
      ),
    ],
    draw(context) {
      const measurementValues = context.num(context.v.c);
      const monthLabels = context.text(context.v.g);
      const number = parseNumber(context.v.lsl);
      const uslNumber = parseNumber(context.v.usl);
      const indexJudged = context.v.index || "cpk";
      const number2 = parseNumber(context.v.need) ?? (indexJudged === "cmk" ? 1.67 : 1.33);
      const fmt = context.fmt;
      if (context.v.c === context.v.g) {
        context.fail(
          "Measurement and period must be different columns.",
          "Cột số đo và cột kỳ phải khác nhau.",
        );
      }
      if (number === null && uslNumber === null) {
        context.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (number !== null && !Number.isFinite(number)) ||
        (uslNumber !== null && !Number.isFinite(uslNumber)) ||
        (number !== null && uslNumber !== null && number >= uslNumber)
      ) {
        context.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      const map = new Map();
      measurementValues.forEach((measurementValue, index) => {
        if (measurementValue !== null && monthLabels[index] !== "") {
          if (!map.has(monthLabels[index])) {
            map.set(monthLabels[index], []);
          }
          map.get(monthLabels[index]).push(measurementValue);
        }
      });
      if (!map.size || map.size > 60) {
        context.fail("Needs 1 to 60 periods.", "Cần từ 1 đến 60 kỳ.");
      }
      const ppkFor = (deviation, value) =>
        Math.min(
          uslNumber === null ? Infinity : (uslNumber - deviation) / (value * 3),
          number === null ? Infinity : (deviation - number) / (value * 3),
        );
      const periodsCapable = [...map].map(([name, values]) => {
        if (values.length < 2) {
          return {
            name,
            n: values.length,
          };
        }
        const average = meanOf(values);
        const deviation = deviationOf(values);
        const ratio =
          sumOf(values.slice(1).map((value, index) => Math.abs(value - values[index]))) /
          (values.length - 1) /
          1.128;
        const cpk = ratio > 0 ? ppkFor(average, ratio) : null;
        const ppk = deviation > 0 ? ppkFor(average, deviation) : null;
        return {
          name,
          n: values.length,
          m: average,
          cpk,
          ppk,
          judged: indexJudged === "cpk" ? cpk : ppk,
        };
      });
      const verdictOf = (item) =>
        item.judged === null || item.judged === undefined
          ? context.tr("Not enough data", "Chưa đủ dữ liệu")
          : item.judged >= number2
            ? "Capable"
            : "Not capable";
      const yTitle = indexJudged === "cpk" ? "Cpk" : indexJudged === "ppk" ? "Ppk" : "Cmk";
      for (const item of periodsCapable) {
        context.stat(
          item.name,
          item.name,
          item.judged === null || item.judged === undefined
            ? `n = ${item.n} ; ${verdictOf(item)}`
            : `n = ${item.n} ; ${indexJudged === "cmk" ? `Cmk ${fmt(item.ppk)}` : `Cpk ${item.cpk === null ? "—" : fmt(item.cpk)} ; Ppk ${fmt(item.ppk)}`} ; ${gradeOf(item.judged)} ; ${verdictOf(item)}`,
        );
      }
      const keptCount = periodsCapable.filter((item) => item.judged >= number2).length;
      context.stat("Periods capable", "Số kỳ đạt (capable)", `${keptCount} / ${periodsCapable.length}`);
      if (periodsCapable.some((item) => item.n < (indexJudged === "cmk" ? 50 : 30))) {
        context.note(
          "Some periods have few values; their index is uncertain.",
          "Có kỳ ít dữ liệu; chỉ số của kỳ đó chưa chắc chắn.",
        );
      }
      if (indexJudged === "cpk") {
        context.note(
          "Cpk uses the average moving range of consecutive values (subgroup size 1).",
          "Cpk dùng độ rộng trượt trung bình của các số đo liên tiếp (cỡ nhóm 1).",
        );
      }
      const safeResults = periodsCapable.map((item) => context.safe(item.name));
      const judgeds = periodsCapable.map((item) => item.judged ?? null);
      const title = `${yTitle}: ${context.head[context.v.c]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines+markers+text",
            x: safeResults,
            y: judgeds,
            name: yTitle,
            text: judgeds.map((judged) => (judged === null ? "" : judged.toFixed(2))),
            textposition: "top center",
            marker: {
              size: 9,
              color: periodsCapable.map((item) => (item.judged >= number2 ? "#15803D" : "#CF272D")),
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: safeResults,
            y: safeResults.map(() => number2),
            name: context.tr("Required", "Yêu cầu"),
            line: {
              color: "#404040",
              dash: "dash",
            },
          },
        ],
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: context.head[context.v.g],
        yTitle,
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(periodsCapable.map((item) => item.name))}, ${callback(judgeds)}, "o-")`,
          `ax.axhline(${number2}, color="red", ls="--")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("capbatch", {
    group: "spc",
    name: ["Capability across batches (between / within)", "Năng lực nhiều lô (giữa lô / trong lô)"],
    fn: "between within capability batch",
    controls: [
      col("c", "Measurement column", "Cột số đo"),
      col("g", "Batch / lot column", "Cột lô / mẻ (lot, batch)", {
        pick: 1,
        any: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      num("need", "Required value", "Giá trị yêu cầu", 1.33),
      sel("judge", "Judge by", "Đánh giá theo", [
        ["lot", "Each lot separately", "Từng lô riêng"],
        ["all", "All lots together", "Gộp mọi lô"],
      ]),
      sel("small", "Small lots (below 125 values)", "Lô ít mẫu (dưới 125)", [
        ["same", "Same required value", "Giữ nguyên ngưỡng"],
        ["step", "Raise the limit in steps of 0.33", "Nâng ngưỡng theo bậc 0,33"],
        ["table", "My own table (below)", "Bảng ngưỡng của tôi (ô bên dưới)"],
      ]),
      text(
        "table",
        "My limit table: count:limit ; …",
        "Bảng ngưỡng: số mẫu:ngưỡng ; … (vd 25:2.28; 75:1.78; 125:1.33)",
        "",
      ),
    ],
    draw(context) {
      const measurementValues = context.num(context.v.c);
      const batchLabels = context.text(context.v.g);
      const number = parseNumber(context.v.lsl);
      const uslNumber = parseNumber(context.v.usl);
      const requiredValue = context.n("need");
      const fmt = context.fmt;
      if (context.v.c === context.v.g) {
        context.fail(
          "Measurement and batch must be different columns.",
          "Cột số đo và cột lô phải khác nhau.",
        );
      }
      if (number === null && uslNumber === null) {
        context.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (number !== null && !Number.isFinite(number)) ||
        (uslNumber !== null && !Number.isFinite(uslNumber)) ||
        (number !== null && uslNumber !== null && number >= uslNumber)
      ) {
        context.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      const map = new Map();
      measurementValues.forEach((measurementValue, index) => {
        if (measurementValue !== null && batchLabels[index] !== "") {
          if (!map.has(batchLabels[index])) {
            map.set(batchLabels[index], []);
          }
          map.get(batchLabels[index]).push(measurementValue);
        }
      });
      const records = [...map].map(([name, values]) => ({
        name,
        v: values,
        n: values.length,
        m: meanOf(values),
      }));
      if (records.length < 2 || records.length > 100 || records.some((record) => record.n < 2)) {
        context.fail(
          "Needs 2 to 100 batches with at least 2 values each.",
          "Cần từ 2 đến 100 lô, mỗi lô ít nhất 2 số đo.",
        );
      }
      const lines = records.flatMap((record) => record.v);
      const flattenedCount = lines.length;
      const recordCount = records.length;
      const average = meanOf(lines);
      const ratio =
        sumOf(records.map((record) => sumOf(record.v.map((input) => (input - record.m) ** 2)))) /
        (flattenedCount - recordCount);
      const ratio2 = sumOf(records.map((record) => record.n * (record.m - average) ** 2)) / (recordCount - 1);
      const total = flattenedCount - recordCount + 1;
      const product =
        Math.sqrt(2 / (total - 1)) * Math.exp(Dist.lgam(total / 2) - Dist.lgam((total - 1) / 2));
      const standardDeviationWithin = Math.sqrt(ratio) / product;
      const ratio3 =
        sumOf(records.slice(1).map((item, index) => Math.abs(item.m - records[index].m))) / (recordCount - 1);
      const root = Math.sqrt(
        Math.max(
          0,
          (ratio3 / 1.128) ** 2 -
            (standardDeviationWithin *
              standardDeviationWithin *
              sumOf(records.map((record) => 1 / record.n))) /
              recordCount,
        ),
      );
      const hypotResult = Math.hypot(standardDeviationWithin, root);
      const deviation = deviationOf(lines);
      if (!(standardDeviationWithin > 0)) {
        context.fail("No variation inside the batches.", "Trong mỗi lô các số đo giống hệt nhau.");
      }
      const cpkFor = (deviation, value) =>
        Math.min(
          uslNumber === null ? Infinity : (uslNumber - deviation) / (value * 3),
          number === null ? Infinity : (deviation - number) / (value * 3),
        );
      const batchMeansDiffer =
        ratio2 / ratio > 0
          ? 1 - Dist.D.f.cdf(ratio2 / ratio, recordCount - 1, flattenedCount - recordCount)
          : 1;
      const averageCpkFor = cpkFor(average, standardDeviationWithin);
      const cpkForResult = cpkFor(average, deviation);
      const cpkForResults = records.map((record) =>
        cpkFor(record.m, deviationOf(record.v) || standardDeviationWithin),
      );
      let values = null;
      if (context.v.small === "table") {
        values = String(context.v.table)
          .split(";")
          .map((part) => part.trim())
          .filter(Boolean)
          .map((text) => text.split(":").map((part) => Number(part.trim().replace(",", "."))))
          .sort((first, second) => first[0] - second[0]);
        if (
          !values.length ||
          !!values.some((value) => value.length !== 2 || !(value[0] > 0) || !(value[1] > 0))
        ) {
          context.fail(
            "Type your table as count:limit ; count:limit, e.g. 25:2.28; 75:1.78; 125:1.33",
            "Nhập bảng dạng số mẫu:ngưỡng ; số mẫu:ngưỡng, ví dụ 25:2.28; 75:1.78; 125:1.33",
          );
        }
        if (records.some((record) => record.n < values[0][0])) {
          context.fail(
            `Your table starts at ${values[0][0]} values: a lot has fewer.`,
            `Bảng của bạn bắt đầu từ ${values[0][0]} số đo: có lô ít hơn thế.`,
          );
        }
        context.note(
          "A lot between two rows takes the row below (the stricter one).",
          "Lô nằm giữa hai dòng thì lấy dòng dưới (ngưỡng chặt hơn).",
        );
      }
      context.note(
        "Each lot is judged by Ppk (overall spread of that lot): one lot alone does not prove stability, so Cpk is shown for information only.",
        "Từng lô được xét theo Ppk (độ phân tán toàn bộ của lô): một lô riêng chưa chứng minh được quá trình ổn định, nên Cpk chỉ để tham khảo.",
      );
      const requiredFor = (count) =>
        values
          ? ([...values].reverse().find((row) => row[0] <= count)?.[1] ?? values[0][1])
          : context.v.small !== "step" || count >= 125
            ? requiredValue
            : Math.round((requiredValue + (count >= 100 ? 1 : count >= 50 ? 2 : 3) / 3 + 0.004) * 100) / 100;
      const judgedCount = cpkForResults.filter(
        (cpkForResult, index) => cpkForResult >= requiredFor(records[index].n),
      ).length;
      const capabilityVerdict = (cpkForResult, value = flattenedCount) =>
        cpkForResult >= requiredFor(value) ? "Capable" : "Not capable";
      if (context.v.judge !== "all") {
        context.stat(
          "Conclusion (each lot judged on its own)",
          "Kết luận (đánh giá từng lô)",
          `${judgedCount === recordCount ? "Capable" : "Not capable"} ; ${judgedCount} / ${recordCount}`,
        );
      } else {
        context.stat(
          "Conclusion (all lots together)",
          "Kết luận (gộp mọi lô)",
          capabilityVerdict(cpkForResult),
        );
      }
      context.stat(
        "All batches together: Ppk (what the customer receives)",
        "Gộp mọi lô: Ppk (đúng với hàng giao đi)",
        `${fmt(cpkForResult)} ; ${capabilityVerdict(cpkForResult)}`,
      );
      context.stat(
        "Between / within: Cpk",
        "Giữa và trong lô (between/within): Cpk",
        `${fmt(cpkFor(average, hypotResult))} ; ${capabilityVerdict(cpkFor(average, hypotResult))}`,
      );
      context.stat(
        "Within batch only: Cpk at the overall mean",
        "Chỉ trong lô: Cpk tại trung bình chung",
        `${fmt(averageCpkFor)} ; ${capabilityVerdict(averageCpkFor)}`,
      );
      context.stat(
        "Standard deviation within / between",
        "Độ lệch chuẩn trong lô / giữa lô",
        `${fmt(standardDeviationWithin)} / ${fmt(root)}`,
      );
      context.stat(
        "Share of variation from batch shifts",
        "Phần biến động do lệch giữa các lô",
        `${fmt((root * 100 * root) / (hypotResult * hypotResult))}%`,
      );
      context.stat(
        "Batch means differ? (ANOVA p)",
        "Trung bình các lô có khác nhau? (ANOVA p)",
        batchMeansDiffer < 0.001 ? "p < 0.001" : fmt(batchMeansDiffer),
      );
      context.stat("Batches capable on their own", "Số lô tự đạt", `${judgedCount} / ${recordCount}`);
      records
        .slice(0, 40)
        .forEach((item, index) =>
          context.stat(
            item.name,
            item.name,
            `n = ${item.n} ; X̄ ${fmt(item.m)} ; Ppk ${fmt(cpkForResults[index])} ; Cpk (MR) ${fmt(((item) => (item.v.length > 1 ? cpkFor(item.m, sumOf(item.v.slice(1).map((value, index) => Math.abs(value - item.v[index]))) / (item.v.length - 1) / 1.128) : NaN))(item))} ; ${context.tr("required", "yêu cầu")} ${fmt(requiredFor(item.n))} ; ${capabilityVerdict(cpkForResults[index], item.n)}`,
          ),
        );
      if (records.some((record) => record.n < 25)) {
        context.note(
          "Some lots have fewer than 25 values: avoid this, their Cpk is very uncertain.",
          "Có lô dưới 25 số đo: nên tránh, Cpk của lô đó rất kém chắc chắn.",
        );
      }
      if (cpkForResult < requiredValue && judgedCount === recordCount) {
        context.note(
          "Every batch passes alone but the total fails: the problem is the shift between batches (material, setup, mould), not the spread inside a batch.",
          "Từng lô đều đạt nhưng gộp lại thì không: vấn đề là lệch giữa các lô (vật liệu, chỉnh máy, khuôn), không phải biến động trong lô.",
        );
      }
      context.note(
        "Between-batch spread is estimated from the moving range of the batch means, so keep the batches in production order.",
        "Độ lệch giữa lô ước lượng từ độ rộng trượt của trung bình các lô, nên dữ liệu phải xếp đúng thứ tự sản xuất.",
      );
      context.note(
        "Judging lot by lot should be agreed in writing with the customer or quality department.",
        "Đánh giá riêng từng lô cần được khách hàng hoặc bộ phận chất lượng chấp thuận bằng văn bản.",
      );
      const items = ["#2F6CB6", "#129ECB", "#54954F", "#AC6D9A", "#A0745C", "#12687A"];
      let counter = 0;
      const traces = [];
      records.forEach((record, index) => {
        const x = record.v.map(() => ++counter);
        const color = items[index % items.length];
        traces.push({
          type: "scatter",
          mode: "markers",
          x,
          y: record.v,
          name: context.safe(record.name),
          marker: {
            color,
            size: 6,
          },
          showlegend: false,
        });
        traces.push({
          type: "scatter",
          mode: "lines",
          x: [x[0] - 0.4, x[x.length - 1] + 0.4],
          y: [record.m, record.m],
          line: {
            color,
            width: 3,
          },
          showlegend: false,
          hoverinfo: "skip",
        });
      });
      let total2 = 0;
      const shapes = [
        ["LSL", number],
        ["USL", uslNumber],
      ]
        .filter((item) => item[1] !== null)
        .map((validItem) => ({
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: validItem[1],
          y1: validItem[1],
          line: {
            color: "#404040",
            dash: "dash",
          },
        }));
      records.slice(0, -1).forEach((item) => {
        total2 += item.n;
        shapes.push({
          type: "line",
          x0: total2 + 0.5,
          x1: total2 + 0.5,
          yref: "paper",
          y0: 0,
          y1: 1,
          line: {
            color: "#8F8F8F",
            dash: "dot",
          },
        });
      });
      let total3 = 0;
      const annotations = records
        .map((record) => {
          const settings = {
            x: total3 + (record.n + 1) / 2,
            yref: "paper",
            y: 1,
            yanchor: "bottom",
            showarrow: false,
            text: context.safe(record.name),
          };
          total3 += record.n;
          return settings;
        })
        .slice(0, 25);
      const title = `${context.head[context.v.c]}: ${context.tr("steps by batch", "bậc thang theo lô")}`;
      return {
        traces,
        layout: {
          shapes,
          annotations,
        },
        title,
        xTitle: context.tr("Order", "Thứ tự"),
        yTitle: context.head[context.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(10, 5))",
          `ax.plot(range(1, ${flattenedCount + 1}), ${callback(lines)}, ".")`,
          ...[number, uslNumber]
            .filter((item) => item !== null)
            .map((validItem) => `ax.axhline(${validItem}, color="red", ls="--")`),
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
})();
