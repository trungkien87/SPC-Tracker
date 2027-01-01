/* Calibration, laboratory comparison, acceptance sampling, concession form. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const { col, num, sel, text, py: callback } = Extra;
  const sumOf = (values) => values.reduce((total, value) => total + value, 0);
  const meanOf = (values) => sumOf(values) / values.length;
  const deviationOf = (values) => {
    const average = meanOf(values);
    return Math.sqrt(sumOf(values.map((value) => (value - average) ** 2)) / (values.length - 1));
  };
  const quantileOf = (values, share) => {
    const sortedItems = [...values].sort((first, second) => first - second);
    const product = (sortedItems.length - 1) * share;
    const lower = Math.floor(product);
    return (
      sortedItems[lower] +
      (product - lower) * ((sortedItems[lower + 1] ?? sortedItems[lower]) - sortedItems[lower])
    );
  };
  const medianOf = (values) => quantileOf(values, 0.5);
  const normalCdf = (z) => Dist.D.normal.cdf(z, 0, 1);
  const formatP = (pValue) => (pValue < 0.001 ? "< 0.001" : pValue.toFixed(3));
  const readColumn = (context, key, minimum) => {
    const validNumbers = context.num(context.v[key]).filter((number) => number !== null);
    if (validNumbers.length < minimum) {
      context.fail(`Needs at least ${minimum} values.`, `Cần ít nhất ${minimum} dữ liệu.`);
    }
    return validNumbers;
  };
  const readInput = (context, key, nameEn, nameVi, isValid) => {
    const value = ((input) => {
      const text = String(input ?? "")
        .trim()
        .replace(",", ".");
      if (text === "") {
        return null;
      } else {
        return Number(text);
      }
    })(context.v[key]);
    if (value !== null && (!Number.isFinite(value) || (isValid !== undefined && value < isValid))) {
      context.fail(`Check "${nameEn}".`, `Kiểm tra lại "${nameVi}".`);
    }
    return value;
  };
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
  const lineTrace = (x, y, name, color, dash) => ({
    type: "scatter",
    mode: "lines",
    x,
    y,
    name,
    line: {
      color,
      dash,
    },
  });
  const completeRows = (context, keys) => {
    const numbers = keys.map((key) => context.num(context.v[key]));
    return numbers[0]
      .map((item, index) => numbers.map((number) => number[index]))
      .filter((numberEntry) => numberEntry.every((value) => value !== null));
  };
  const requireDistinct = (context, columns) => {
    if (new Set(columns.map((column) => context.v[column])).size !== columns.length) {
      context.fail("Pick a different column for each input.", "Mỗi ô phải chọn một cột khác nhau.");
    }
  };
  Extra.add("uncert", {
    group: "spc",
    name: ["Measurement uncertainty budget (GUM)", "Ngân sách độ không đảm bảo đo (GUM)"],
    fn: "uncertainty gum type a type b",
    controls: [
      col("c", "Repeated readings", "Các lần đo lặp"),
      text(
        "ucert",
        "Reference certificate U (may be empty)",
        "U trên giấy chứng nhận hiệu chuẩn của chuẩn (có thể để trống)",
        "",
      ),
      num("kcert", "k of the certificate", "Hệ số k trên giấy", 2),
      text("res", "Resolution (may be empty)", "Độ phân giải (có thể để trống)", ""),
      text("mpe", "Max permissible error ± (may be empty)", "Sai số cho phép ± (có thể để trống)", ""),
      text(
        "other",
        "Other standard uncertainty (may be empty)",
        "Độ không đảm bảo chuẩn khác (có thể để trống)",
        "",
      ),
    ],
    draw(context) {
      const values = readColumn(context, "c", 2);
      const valueCount = values.length;
      const fmt = context.fmt;
      const kCertificate = String(context.v.kcert).trim() === "" ? 2 : context.n("kcert");
      const input = readInput(context, "ucert", "Certificate U", "U trên giấy", 0);
      const contextInput = readInput(context, "res", "Resolution", "Độ phân giải", 0);
      const input2 = readInput(context, "mpe", "Max error", "Sai số cho phép", 0);
      const input3 = readInput(context, "other", "Other", "Khác", 0);
      if (!(kCertificate > 0)) {
        context.fail("k must be positive.", "k phải là số dương.");
      }
      const deviationRatio = deviationOf(values) / Math.sqrt(valueCount);
      const validItems = [
        [context.tr("Repeatability (type A)", "Lặp lại (loại A)"), deviationRatio],
        [
          context.tr("Reference certificate", "Giấy hiệu chuẩn"),
          input === null ? null : input / kCertificate,
        ],
        [
          context.tr("Resolution", "Độ phân giải"),
          contextInput === null ? null : contextInput / Math.sqrt(12),
        ],
        [
          context.tr("Max permissible error", "Sai số cho phép"),
          input2 === null ? null : input2 / Math.sqrt(3),
        ],
        [context.tr("Other", "Khác"), input3],
      ].filter((item) => item[1] !== null);
      const root = Math.sqrt(sumOf(validItems.map((validItem) => validItem[1] ** 2)));
      if (!(root > 0)) {
        context.fail("All components are zero.", "Mọi thành phần đều bằng 0.");
      }
      const ratio = deviationRatio > 0 ? root ** 4 / (deviationRatio ** 4 / (valueCount - 1)) : Infinity;
      const quantile = ratio > 1000000 ? 2 : Dist.quantile("t", 0.97725, [ratio]);
      context.stat("Mean of readings", "Trung bình các lần đo", fmt(meanOf(values)));
      validItems.forEach(([part, value]) =>
        context.stat(part, part, `u = ${fmt(value)} ; ${fmt((value * 100 * value) / (root * root))}%`),
      );
      context.stat("Combined standard uncertainty u_c", "Độ không đảm bảo chuẩn tổng hợp u_c", fmt(root));
      context.stat(
        "Effective degrees of freedom",
        "Bậc tự do hiệu dụng",
        ratio > 1000000 ? "> 1000000" : fmt(ratio),
      );
      context.stat("Coverage factor k (95.45%)", "Hệ số phủ k (95,45%)", fmt(quantile));
      context.stat("Expanded uncertainty U", "Độ không đảm bảo mở rộng U", fmt(quantile * root));
      context.stat("Result", "Kết quả", Extra.pair(meanOf(values), quantile * root));
      context.note(
        "All sensitivity coefficients are 1 and components are independent. Resolution and maximum error are treated as rectangular.",
        "Các hệ số nhạy đều bằng 1, các thành phần độc lập. Độ phân giải và sai số cho phép coi là phân bố chữ nhật.",
      );
      const firstItems = validItems.map((validItem) => validItem[0]);
      const ratios = validItems.map((validItem) => (validItem[1] * 100 * validItem[1]) / (root * root));
      const title = `U = ${fmt(quantile * root)} (k = ${fmt(quantile)})`;
      return {
        traces: [histogramBars(firstItems, ratios, "%")],
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: context.tr("Component", "Thành phần"),
        yTitle: context.tr("Share of u_c² (%)", "Tỉ phần trong u_c² (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${callback(firstItems.map((firstItem) => firstItem.replace(/[\u2063\u2064]/g, " ")))}, ${callback(ratios)})`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("enscore", {
    group: "spc",
    name: ["En score (laboratory against reference)", "Số En (phòng đo so với chuẩn)"],
    fn: "en number interlaboratory",
    controls: [
      col("x", "Lab value", "Giá trị phòng đo"),
      col("ux", "Lab U (k = 2)", "U của phòng đo (k = 2)", {
        pick: 1,
      }),
      col("r", "Reference value", "Giá trị chuẩn", {
        pick: 2,
      }),
      col("ur", "Reference U (k = 2)", "U của chuẩn (k = 2)", {
        pick: 3,
      }),
    ],
    draw(context) {
      requireDistinct(context, ["x", "ux", "r", "ur"]);
      const completeRowsResult = completeRows(context, ["x", "ux", "r", "ur"]);
      const fmt = context.fmt;
      if (
        !completeRowsResult.length ||
        completeRowsResult.length > 200 ||
        completeRowsResult.some((row) => !(Math.hypot(row[1], row[3]) > 0) || row[1] < 0 || row[3] < 0)
      ) {
        context.fail(
          "Needs 1 to 200 rows with non-negative U (not both zero).",
          "Cần 1 đến 200 dòng, U không âm và không cùng bằng 0.",
        );
      }
      const ratios = completeRowsResult.map((row) => (row[0] - row[2]) / Math.hypot(row[1], row[3]));
      const validRatioCount = ratios.filter((ratio) => Math.abs(ratio) <= 1).length;
      const totals = completeRowsResult.map((item, index) => index + 1);
      ratios
        .slice(0, 40)
        .forEach((item, index) =>
          context.stat(
            `#${index + 1}`,
            `#${index + 1}`,
            `En = ${fmt(item)} ; ${Math.abs(item) <= 1 ? context.tr("Satisfactory", "Đạt") : context.tr("Unsatisfactory", "Không đạt")}`,
          ),
        );
      context.stat("Points with |En| ≤ 1", "Số điểm |En| ≤ 1", `${validRatioCount} / ${ratios.length}`);
      const title = `En: ${validRatioCount} / ${ratios.length}`;
      return {
        traces: [
          histogramBars(totals, ratios, "En"),
          lineTrace([0.5, ratios.length + 0.5], [1, 1], "+1", "#404040", "dash"),
          lineTrace([0.5, ratios.length + 0.5], [-1, -1], "−1", "#404040", "dash"),
        ],
        layout: {},
        title,
        xTitle: context.tr("Point", "Điểm đo"),
        yTitle: "En",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${callback(totals)}, ${callback(ratios)})`,
          'ax.axhline(1, color="red", ls="--")',
          'ax.axhline(-1, color="red", ls="--")',
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("zscore", {
    group: "spc",
    name: ["z-score (proficiency testing)", "Điểm z (thử nghiệm liên phòng)"],
    fn: "z score proficiency",
    controls: [
      col("c", "Results column", "Cột kết quả"),
      col("g", "Lab name column (optional)", "Cột tên phòng (tuỳ chọn)", {
        optional: true,
        any: true,
      }),
      text("xa", "Assigned value (empty: median)", "Giá trị ấn định (trống: trung vị)", ""),
      text("sp", "Standard deviation σpt (empty: robust)", "Độ lệch chuẩn σpt (trống: ước lượng bền)", ""),
    ],
    draw(context) {
      const resultsValues = context.num(context.v.c);
      const labNameLabels = context.v.g >= 0 ? context.text(context.v.g) : null;
      const fmt = context.fmt;
      const validItems = resultsValues
        .map((resultsValue, index) => [
          resultsValue,
          labNameLabels && labNameLabels[index] !== "" ? context.safe(labNameLabels[index]) : `#${index + 1}`,
        ])
        .filter((item) => item[0] !== null);
      if (validItems.length < 3 || validItems.length > 500) {
        context.fail("Needs 3 to 500 results.", "Cần 3 đến 500 kết quả.");
      }
      const firstItems = validItems.map((validItem) => validItem[0]);
      const input2 = readInput(context, "xa", "Assigned value", "Giá trị ấn định") ?? medianOf(firstItems);
      const input =
        readInput(context, "sp", "σpt", "σpt", 0) ??
        (quantileOf(firstItems, 0.75) - quantileOf(firstItems, 0.25)) * 0.7413;
      if (!(input > 0)) {
        context.fail("The standard deviation is zero: type σpt.", "Độ lệch chuẩn bằng 0: hãy nhập σpt.");
      }
      const ratios = firstItems.map((firstItem) => (firstItem - input2) / input);
      context.stat("Assigned value / σpt", "Giá trị ấn định / σpt", `${fmt(input2)} / ${fmt(input)}`);
      context.stat(
        "|z| ≤ 2 / 2–3 / ≥ 3",
        "|z| ≤ 2 / 2–3 / ≥ 3",
        `${ratios.filter((ratio) => Math.abs(ratio) <= 2).length} / ${ratios.filter((ratio) => Math.abs(ratio) > 2 && Math.abs(ratio) < 3).length} / ${ratios.filter((ratio) => Math.abs(ratio) >= 3).length}`,
      );
      ratios
        .slice(0, 40)
        .forEach((item, index) =>
          context.stat(
            validItems[index][1],
            validItems[index][1],
            `z = ${fmt(item)} ; ${((item) => (Math.abs(item) <= 2 ? context.tr("Satisfactory", "Đạt") : Math.abs(item) < 3 ? context.tr("Questionable", "Cảnh báo") : context.tr("Unsatisfactory", "Không đạt")))(item)}`,
          ),
        );
      context.note(
        "Empty fields use the median and 0.7413 × interquartile range. Your scheme may prescribe another method (ISO 13528).",
        "Ô trống thì dùng trung vị và 0,7413 × khoảng tứ phân vị. Chương trình thử nghiệm của bạn có thể quy định cách khác (ISO 13528).",
      );
      const validItemEntries = validItems.map((validItem) => validItem[1]);
      const items = [validItemEntries[0], validItemEntries[validItemEntries.length - 1]];
      const title = "z-score";
      return {
        traces: [
          histogramBars(validItemEntries, ratios, "z"),
          ...[
            [2, "#8F8F8F"],
            [-2, "#8F8F8F"],
            [3, "#404040"],
            [-3, "#404040"],
          ].map(([part, part2]) => lineTrace(items, [part, part], String(part), part2, "dash")),
        ],
        layout: {
          xaxis: {
            type: "category",
          },
          showlegend: false,
        },
        title,
        xTitle: context.tr("Laboratory", "Phòng thí nghiệm"),
        yTitle: "z",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${callback(validItemEntries)}, ${callback(ratios)})`,
          'for h in (-3, -2, 2, 3): ax.axhline(h, ls="--", color="red" if abs(h) == 3 else "orange")',
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("calib", {
    group: "spc",
    name: ["Calibration curve and inverse prediction", "Đường cong hiệu chuẩn và suy ngược giá trị đo"],
    fn: "calibration curve lod loq",
    controls: [
      col("x", "Standard (known) values", "Giá trị chuẩn đã biết"),
      col("y", "Instrument response", "Tín hiệu / số đọc của thiết bị", {
        pick: 1,
      }),
      text("y0", "Response of the unknown (may be empty)", "Số đọc của mẫu chưa biết (có thể để trống)", ""),
      num("m", "Readings averaged for the unknown", "Số lần đo mẫu chưa biết", 1),
    ],
    draw(context) {
      requireDistinct(context, ["x", "y"]);
      const completeRowsResult = completeRows(context, ["x", "y"]);
      const completeRowsResultCount = completeRowsResult.length;
      const fmt = context.fmt;
      const readingsAveragedUnknown = String(context.v.m).trim() === "" ? 1 : context.n("m");
      if (!Number.isInteger(readingsAveragedUnknown) || readingsAveragedUnknown < 1) {
        context.fail(
          "Readings of the unknown must be a whole number of 1 or more.",
          "Số lần đo mẫu chưa biết phải là số nguyên từ 1 trở lên.",
        );
      }
      if (completeRowsResultCount < 3) {
        context.fail(
          "Needs at least 3 pairs (5 or more levels is better).",
          "Cần ít nhất 3 cặp số (nên từ 5 mức).",
        );
      }
      const firstRows = completeRowsResult.map((row) => row[0]);
      const rowEntries = completeRowsResult.map((row) => row[1]);
      const firstRowsAverage = meanOf(firstRows);
      const average = meanOf(rowEntries);
      const total = sumOf(firstRows.map((firstRow) => (firstRow - firstRowsAverage) ** 2));
      if (!(total > 0)) {
        context.fail("The standard values do not vary.", "Giá trị chuẩn không thay đổi.");
      }
      const equation =
        sumOf(
          firstRows.map((firstRow, index) => (firstRow - firstRowsAverage) * (rowEntries[index] - average)),
        ) / total;
      const averageEquation = average - equation * firstRowsAverage;
      if (equation === 0) {
        context.fail("The slope is zero.", "Độ dốc bằng 0.");
      }
      const differences = rowEntries.map(
        (rowEntry, index) => rowEntry - averageEquation - equation * firstRows[index],
      );
      const root = Math.sqrt(
        sumOf(differences.map((difference) => difference * difference)) / (completeRowsResultCount - 2),
      );
      const powersTotal = sumOf(rowEntries.map((rowEntry) => (rowEntry - average) ** 2));
      context.stat("Equation", "Phương trình", `y = ${fmt(averageEquation)} + ${fmt(equation)} · x`);
      context.stat(
        "R² / residual standard deviation",
        "R² / độ lệch chuẩn phần dư",
        `${fmt(1 - sumOf(differences.map((difference) => difference * difference)) / powersTotal)} / ${fmt(root)}`,
      );
      context.stat(
        "Detection limit 3.3 s/b ; quantitation 10 s/b",
        "Giới hạn phát hiện 3,3 s/b ; định lượng 10 s/b",
        `${fmt((root * 3.3) / Math.abs(equation))} ; ${fmt((root * 10) / Math.abs(equation))}`,
      );
      const input = readInput(context, "y0", "Response", "Số đọc");
      const traces = [
        {
          type: "scatter",
          mode: "markers",
          x: firstRows,
          y: rowEntries,
          name: context.tr("Standards", "Điểm chuẩn"),
        },
      ];
      const items = [Math.min(...firstRows), Math.max(...firstRows)];
      traces.push(
        lineTrace(
          items,
          items.map((item) => averageEquation + equation * item),
          context.tr("Fitted line", "Đường chuẩn"),
          "#1C1C1C",
        ),
      );
      if (input !== null) {
        const unknown = (input - averageEquation) / equation;
        const product =
          (root / Math.abs(equation)) *
          Math.sqrt(
            1 / readingsAveragedUnknown +
              1 / completeRowsResultCount +
              (input - average) ** 2 / (equation * equation * total),
          );
        const quantileUnknown = Dist.quantile("t", 0.975, [completeRowsResultCount - 2]) * product;
        context.stat(
          "Unknown: value ± 95% half-width",
          "Mẫu chưa biết: giá trị ± nửa khoảng 95%",
          `${fmt(unknown)} ± ${fmt(quantileUnknown)}`,
        );
        context.stat("Standard error of that value", "Sai số chuẩn của giá trị đó", fmt(product));
        traces.push({
          type: "scatter",
          mode: "markers",
          x: [unknown],
          y: [input],
          name: context.tr("Unknown", "Mẫu chưa biết"),
          marker: {
            size: 12,
            symbol: "diamond",
            color: "#15803D",
          },
        });
        if (unknown < items[0] || unknown > items[1]) {
          context.note(
            "The unknown is outside the calibrated range.",
            "Mẫu chưa biết nằm ngoài khoảng đã hiệu chuẩn.",
          );
        }
      }
      context.note(
        "Straight line with equal scatter at every level. Check the residuals if the range is wide.",
        "Đường thẳng, độ tản đều ở mọi mức. Khoảng đo rộng thì nên xem lại phần dư.",
      );
      const title = `y = ${fmt(averageEquation)} + ${fmt(equation)} x`;
      return {
        traces,
        layout: {},
        title,
        xTitle: context.head[context.v.x],
        yTitle: context.head[context.v.y],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(firstRows)}, ${callback(rowEntries)}, "o")`,
          `ax.plot(${callback(items)}, ${callback(items.map((item) => averageEquation + equation * item))}, color="red")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("aql", {
    group: "spc",
    name: [
      "Acceptance sampling plan (AQL / RQL, OC curve)",
      "Phương án lấy mẫu chấp nhận (AQL / RQL, đường OC)",
    ],
    fn: "aql acceptance sampling oc",
    noData: true,
    controls: [
      num("aql", "AQL: good quality, % defective", "AQL: mức tốt, % lỗi", 1),
      num("rql", "RQL (LQ, LTPD): bad quality, % defective", "RQL (LQ, LTPD): mức xấu, % lỗi", 6.5),
      num("alpha", "Producer risk α %", "Rủi ro người sản xuất α %", 5),
      num("beta", "Consumer risk β %", "Rủi ro người tiêu dùng β %", 10),
      text("lot", "Lot size (empty: large)", "Cỡ lô (trống: rất lớn)", ""),
    ],
    draw(context) {
      const aqlRatio = context.n("aql") / 100;
      const ratio = context.n("rql") / 100;
      const producerRiskRatio = context.n("alpha") / 100;
      const consumerRiskRatio = context.n("beta") / 100;
      const input = readInput(context, "lot", "Lot size", "Cỡ lô", 2);
      const fmt = context.fmt;
      if (!(aqlRatio > 0) || !(ratio > aqlRatio) || !(ratio < 1)) {
        context.fail("Needs 0 < AQL < RQL < 100.", "Cần 0 < AQL < RQL < 100.");
      }
      if (
        !(producerRiskRatio > 0) ||
        !(producerRiskRatio < 0.5) ||
        !(consumerRiskRatio > 0) ||
        !(consumerRiskRatio < 0.5)
      ) {
        context.fail("Risks must be between 0 and 50%.", "Rủi ro phải trong khoảng 0 đến 50%.");
      }
      if (input !== null && !Number.isInteger(input)) {
        context.fail("Lot size must be a whole number.", "Cỡ lô phải là số nguyên.");
      }
      const logCombination = (total, chosen) =>
        Dist.lgam(total + 1) - Dist.lgam(chosen + 1) - Dist.lgam(total - chosen + 1);
      const acceptProbability = (count, column, value) => {
        const rounded = input === null ? 0 : Math.round(value * input);
        let total = 0;
        for (let step = 0; step <= column && step <= count; step++) {
          if (input === null) {
            total +=
              value <= 0
                ? step === 0
                  ? 1
                  : 0
                : Math.exp(
                    logCombination(count, step) +
                      step * Math.log(value) +
                      (count - step) * Math.log1p(-value),
                  );
          } else if (step <= rounded && count - step <= input - rounded) {
            total += Math.exp(
              logCombination(rounded, step) +
                logCombination(input - rounded, count - step) -
                logCombination(input, count),
            );
          }
        }
        return Math.min(1, total);
      };
      const inputMinimum = Math.min(input ?? 6000, 6000);
      let sampleSizeN = null;
      for (let step = 0; step <= 150 && !sampleSizeN; step++) {
        let total = step + 1;
        let minimum = inputMinimum;
        if (!(total > minimum) && !(acceptProbability(minimum, step, ratio) > consumerRiskRatio)) {
          while (total < minimum) {
            const middle = (total + minimum) >> 1;
            if (acceptProbability(middle, step, ratio) <= consumerRiskRatio) {
              minimum = middle;
            } else {
              total = middle + 1;
            }
          }
          if (acceptProbability(total, step, aqlRatio) >= 1 - producerRiskRatio) {
            sampleSizeN = {
              n: total,
              c: step,
            };
          }
        }
      }
      if (!sampleSizeN) {
        context.fail(
          "No plan within 6000 samples (or the lot): move AQL and RQL further apart or accept more risk.",
          "Không có phương án trong 6000 mẫu (hoặc cỡ lô): tách AQL và RQL xa hơn hoặc chấp nhận rủi ro cao hơn.",
        );
      }
      if (input !== null) {
        context.stat(
          "Defective parts in the lot used for AQL / RQL",
          "Số sản phẩm lỗi trong lô dùng cho AQL / RQL",
          `${Math.round(aqlRatio * input)} / ${Math.round(ratio * input)} (${fmt((Math.round(aqlRatio * input) * 100) / input)}% / ${fmt((Math.round(ratio * input) * 100) / input)}%)`,
        );
      }
      context.stat("Sample size n", "Cỡ mẫu n", String(sampleSizeN.n));
      context.stat(
        "Acceptance number c (reject at c + 1)",
        "Số chấp nhận c (loại lô khi c + 1)",
        String(sampleSizeN.c),
      );
      context.stat(
        "Probability of accepting at AQL",
        "Xác suất nhận lô ở mức AQL",
        `${fmt(acceptProbability(sampleSizeN.n, sampleSizeN.c, aqlRatio) * 100)}%`,
      );
      context.stat(
        "Probability of accepting at RQL",
        "Xác suất nhận lô ở mức RQL",
        `${fmt(acceptProbability(sampleSizeN.n, sampleSizeN.c, ratio) * 100)}%`,
      );
      context.note(
        "This plan is computed from the risks you typed. It is not the ISO 2859-1 code-letter table; use that table if your contract names it.",
        "Phương án được tính từ rủi ro bạn nhập. Đây không phải bảng mã chữ của ISO 2859-1; hợp đồng ghi bảng đó thì phải dùng bảng đó.",
      );
      const list = Array.from(
        {
          length: 121,
        },
        (item, index) => (index * Math.min(0.999, ratio * 2)) / 120,
      );
      const acceptProbabilityResults = list.map((item) =>
        acceptProbability(sampleSizeN.n, sampleSizeN.c, item),
      );
      const products = list.map((value) => value * 100);
      const title = `OC: n = ${sampleSizeN.n}, c = ${sampleSizeN.c}`;
      const ratio2 = input === null ? 1 : (input - sampleSizeN.n) / input;
      const averageOutgoing = (aoql2) => {
        const aoql = input === null ? aoql2 : Math.round(aoql2 * input) / input;
        return aoql * acceptProbability(sampleSizeN.n, sampleSizeN.c, aoql) * ratio2;
      };
      let aoql = 0;
      const minimum = Math.min(1, ratio * 3);
      for (let step = 1; step <= 600; step++) {
        if (averageOutgoing((minimum * step) / 600) > averageOutgoing(aoql)) {
          aoql = (minimum * step) / 600;
        }
      }
      if (input === null) {
        let maximum = Math.max(0, aoql - minimum / 600);
        let minimum2 = Math.min(1, aoql + minimum / 600);
        for (let step = 0; step < 60; step++) {
          const total = maximum + (minimum2 - maximum) / 3;
          const difference = minimum2 - (minimum2 - maximum) / 3;
          if (averageOutgoing(total) < averageOutgoing(difference)) {
            maximum = total;
          } else {
            minimum2 = difference;
          }
        }
        aoql = (maximum + minimum2) / 2;
      } else {
        const rounded = Math.round(aoql * input);
        const total = Math.ceil((minimum * input) / 600) + 1;
        let rounded2 = rounded;
        for (
          let step = Math.max(0, rounded - total), step2 = Math.max(1, Math.floor(total / 2000));
          step <= Math.min(input, rounded + total);
          step += step2
        ) {
          if (averageOutgoing(step / input) > averageOutgoing(rounded2 / input)) {
            rounded2 = step;
          }
        }
        aoql = rounded2 / input;
      }
      context.stat(
        "AOQL: worst average outgoing quality",
        "AOQL: chất lượng đầu ra trung bình xấu nhất",
        `${fmt(averageOutgoing(aoql) * 100)}% (${context.tr("at", "khi lô có")} ${fmt(aoql * 100)}% ${context.tr("defective", "lỗi")})`,
      );
      context.note(
        "AOQ and AOQL hold only when every rejected lot is inspected 100% and its defective parts are replaced by good ones. AOQL is an average over many lots, not a promise for one lot.",
        "AOQ và AOQL chỉ đúng khi mọi lô bị loại đều được kiểm 100% và thay hết hàng lỗi bằng hàng đạt. AOQL là trung bình của nhiều lô, không phải cam kết cho từng lô.",
      );
      const products2 = list.map((item) => averageOutgoing(item) * 100);
      return {
        traces: [
          lineTrace(products, acceptProbabilityResults, "OC", "#2F6CB6"),
          {
            type: "scatter",
            mode: "markers",
            x: [aqlRatio * 100, ratio * 100],
            y: [
              acceptProbability(sampleSizeN.n, sampleSizeN.c, aqlRatio),
              acceptProbability(sampleSizeN.n, sampleSizeN.c, ratio),
            ],
            name: "AQL, RQL",
            marker: {
              size: 10,
              color: "#1C1C1C",
            },
          },
          Object.assign(lineTrace(products, products2, "AOQ", "#12687A"), {
            yaxis: "y2",
          }),
          Object.assign(
            lineTrace(
              [0, products[products.length - 1]],
              [averageOutgoing(aoql) * 100, averageOutgoing(aoql) * 100],
              "AOQL",
              "#A84100",
              "dash",
            ),
            {
              yaxis: "y2",
            },
          ),
        ],
        layout: {
          height: 620,
          yaxis: {
            domain: [0.44, 1],
          },
          yaxis2: {
            domain: [0, 0.34],
            rangemode: "tozero",
            automargin: true,
            title: {
              text: "AOQ, %",
            },
          },
          xaxis: {
            anchor: "y2",
          },
        },
        title,
        xTitle: context.tr("Lot % defective", "% lỗi của lô"),
        yTitle: context.tr("P(accept)", "Xác suất nhận"),
        py: [
          "fig, (ax, bx) = plt.subplots(2, 1, figsize=(9, 7), sharex=True)",
          `ax.plot(${callback(products)}, ${callback(acceptProbabilityResults)})`,
          `bx.plot(${callback(products)}, ${callback(products2)}, color="teal"); bx.axhline(${averageOutgoing(aoql) * 100}, color="orange", ls="--"); bx.set_ylabel("AOQ %")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("runchart", {
    group: "spc",
    name: ["Run chart (randomness tests)", "Run chart (kiểm tra tính ngẫu nhiên)"],
    fn: "run chart",
    controls: [col("c", "Data column (in time order)", "Cột dữ liệu (theo thứ tự thời gian)")],
    draw(context) {
      const values = readColumn(context, "c", 10);
      const valueCount = values.length;
      const median = medianOf(values);
      const fmt = context.fmt;
      const conditions = values.map((value) => value > median);
      const validConditionCount = conditions.filter(Boolean).length;
      const difference = valueCount - validConditionCount;
      if (!validConditionCount || !difference) {
        context.fail(
          "Too many equal values for a run chart.",
          "Quá nhiều giá trị bằng nhau, không vẽ run chart được.",
        );
      }
      const runsAboutTheMedian =
        1 + conditions.slice(1).filter((value, index) => value !== conditions[index]).length;
      const runsAboutTheMedian2 = 1 + (validConditionCount * 2 * difference) / valueCount;
      const ratio2 =
        (validConditionCount * 2 * difference * (validConditionCount * 2 * difference - valueCount)) /
        (valueCount * valueCount * (valueCount - 1));
      const validSignResults = values
        .slice(1)
        .map((value, index) => Math.sign(value - values[index]))
        .filter((signResult) => signResult !== 0);
      const runsUpOrDown2 = validSignResults.length
        ? 1 + validSignResults.slice(1).filter((value, index) => value !== validSignResults[index]).length
        : 0;
      const anyMatch = values.some((value, index) => index && value === values[index - 1]);
      let runsUpOrDown = (valueCount * 2 - 1) / 3;
      let ratio = (valueCount * 16 - 29) / 90;
      if (anyMatch) {
        const part = values.slice();
        const maximum = Math.max(300, Math.min(4000, Math.round(4000000 / valueCount)));
        const list = [];
        let value = 20261228;
        const nextRandom = () => {
          value = (value + 1831565813) | 0;
          let hash = Math.imul(value ^ (value >>> 15), value | 1);
          hash = (hash + Math.imul(hash ^ (hash >>> 7), hash | 61)) ^ hash;
          return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
        };
        for (let step = 0; step < maximum; step++) {
          for (let index = valueCount - 1; index > 0; index--) {
            const lower = Math.floor(nextRandom() * (index + 1));
            const partEntry = part[index];
            part[index] = part[lower];
            part[lower] = partEntry;
          }
          let counter = 0;
          let value = 0;
          for (let index = 1; index < valueCount; index++) {
            const signResult = Math.sign(part[index] - part[index - 1]);
            if (signResult && signResult !== value) {
              counter++;
              value = signResult;
            }
          }
          list.push(counter);
        }
        runsUpOrDown = meanOf(list);
        ratio = sumOf(list.map((value) => (value - runsUpOrDown) ** 2)) / (maximum - 1) || 1;
        context.note(
          "Neighbouring values are equal (rounded data): the expected number of runs up or down comes from shuffling the data.",
          "Có số liền nhau bằng nhau (số đo làm tròn): số chuỗi lên xuống kỳ vọng được tính bằng cách xáo thứ tự dữ liệu.",
        );
      }
      const pForClustering = (runsAboutTheMedian - runsAboutTheMedian2) / Math.sqrt(ratio2);
      const pForTrends = (runsUpOrDown2 - runsUpOrDown) / Math.sqrt(ratio);
      context.stat(
        "Runs about the median: seen / expected",
        "Số chuỗi quanh trung vị: thực tế / kỳ vọng",
        `${runsAboutTheMedian} / ${fmt(runsAboutTheMedian2)}`,
      );
      context.stat("p for clustering", "p gom cụm (clustering)", formatP(normalCdf(pForClustering)));
      context.stat("p for mixtures", "p trộn lẫn (mixtures)", formatP(1 - normalCdf(pForClustering)));
      context.stat(
        "Runs up or down: seen / expected",
        "Số chuỗi lên xuống: thực tế / kỳ vọng",
        `${runsUpOrDown2} / ${fmt(runsUpOrDown)}`,
      );
      context.stat("p for trends", "p xu hướng (trends)", formatP(normalCdf(pForTrends)));
      context.stat("p for oscillation", "p dao động (oscillation)", formatP(1 - normalCdf(pForTrends)));
      context.note(
        "A p-value below 0.05 points to that non-random pattern.",
        "p dưới 0,05 cho thấy có kiểu không ngẫu nhiên đó.",
      );
      const totals = values.map((value, index) => index + 1);
      const title = `Run chart: ${context.head[context.v.c]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines+markers",
            x: totals,
            y: values,
            name: context.head[context.v.c],
          },
          lineTrace([1, valueCount], [median, median], context.tr("Median", "Trung vị"), "#15803D"),
        ],
        layout: {},
        title,
        xTitle: context.tr("Order", "Thứ tự"),
        yTitle: context.head[context.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(totals)}, ${callback(values)}, "o-")`,
          `ax.axhline(${median}, color="green")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("tolint", {
    group: "tests",
    name: ["Statistical tolerance interval (normal data)", "Khoảng dung sai thống kê (phân bố chuẩn)"],
    fn: "tolerance interval",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      num("cover", "Share of population to cover %", "Phần tổng thể cần phủ %", 99),
      num("conf", "Confidence %", "Độ tin cậy %", 95),
    ],
    draw(context) {
      const values = readColumn(context, "c", 3);
      const valueCount = values.length;
      const ratio = context.n("cover") / 100;
      const confidenceRatio = context.n("conf") / 100;
      const fmt = context.fmt;
      const average = meanOf(values);
      const deviation = deviationOf(values);
      if (!(ratio >= 0.5) || !(ratio < 1) || !(confidenceRatio >= 0.5) || !(confidenceRatio < 1)) {
        context.fail(
          "Coverage and confidence must be between 50 and below 100.",
          "Phần phủ và độ tin cậy phải từ 50 đến dưới 100.",
        );
      }
      if (valueCount > 5000) {
        context.fail("At most 5000 values.", "Tối đa 5000 dữ liệu.");
      }
      if (!(deviation > 0)) {
        context.fail("All values are equal.", "Mọi dữ liệu bằng nhau.");
      }
      const coverageFactor = (amount) => {
        let value = 0;
        let value2 = 40;
        for (let step = 0; step < 45; step++) {
          const ratio2 = (value + value2) / 2;
          if (normalCdf(amount + ratio2) - normalCdf(amount - ratio2) < ratio) {
            value = ratio2;
          } else {
            value2 = ratio2;
          }
        }
        return (value + value2) / 2;
      };
      const ratio2 = 7 / Math.sqrt(valueCount) / 80;
      const list = Array.from(
        {
          length: 81,
        },
        (item, index) => ({
          r2: coverageFactor(index * ratio2) ** 2,
          w:
            (index === 0 || index === 80 ? 1 : index % 2 ? 4 : 2) *
            Math.exp((-valueCount * (index * ratio2) ** 2) / 2),
        }),
      );
      const expectedCoverage = (value) =>
        ((Math.sqrt((valueCount * 2) / Math.PI) * ratio2) / 3) *
        sumOf(
          list.map(
            (item) =>
              item.w *
              (1 - Dist.gammaP((valueCount - 1) / 2, ((valueCount - 1) * item.r2) / (value * 2 * value))),
          ),
        );
      let value = 0.1;
      let value2 = 200;
      for (let step = 0; step < 45; step++) {
        const ratio = (value + value2) / 2;
        if (expectedCoverage(ratio) < confidenceRatio) {
          value = ratio;
        } else {
          value2 = ratio;
        }
      }
      const kFactor = (value + value2) / 2;
      context.stat(
        "N / mean / standard deviation",
        "N / trung bình / độ lệch chuẩn",
        `${valueCount} / ${fmt(average)} / ${fmt(deviation)}`,
      );
      context.stat("k factor (two-sided)", "Hệ số k (hai phía)", fmt(kFactor));
      context.stat(
        "Tolerance interval",
        "Khoảng dung sai",
        `${fmt(average - kFactor * deviation)} … ${fmt(average + kFactor * deviation)}`,
      );
      context.note(
        "Assumes normal data. It is where parts fall, not the confidence interval of the mean.",
        "Giả định phân bố chuẩn. Đây là khoảng chứa sản phẩm, không phải khoảng tin cậy của trung bình.",
      );
      const title = `${fmt(ratio * 100)}% / ${fmt(confidenceRatio * 100)}%: ${fmt(average - kFactor * deviation)} … ${fmt(average + kFactor * deviation)}`;
      return {
        traces: [
          {
            type: "histogram",
            x: values,
            name: context.tr("Data", "Dữ liệu"),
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
          shapes: [average - kFactor * deviation, average + kFactor * deviation].map((item) => ({
            type: "line",
            x0: item,
            x1: item,
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color: "#404040",
              dash: "dash",
            },
          })),
        },
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${callback(values)}, bins="auto")`,
          `ax.axvline(${average - kFactor * deviation}, color="red", ls="--")`,
          `ax.axvline(${average + kFactor * deviation}, color="red", ls="--")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("grubbs", {
    group: "tests",
    name: ["Outlier test (Grubbs)", "Kiểm định ngoại lai (Grubbs)"],
    fn: "grubbs outlier",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      num("alpha", "Significance level %", "Mức ý nghĩa %", 5),
    ],
    draw(context) {
      const values = readColumn(context, "c", 3);
      const valueCount = values.length;
      const average = meanOf(values);
      const deviation = deviationOf(values);
      const ratio = context.n("alpha") / 100;
      const fmt = context.fmt;
      if (!(deviation > 0)) {
        context.fail("All values are equal.", "Mọi dữ liệu bằng nhau.");
      }
      if (!(ratio > 0) || !(ratio < 0.5)) {
        context.fail("The level must be between 0 and 50%.", "Mức ý nghĩa phải trong khoảng 0 đến 50%.");
      }
      let mostExtremeValue = 0;
      values.forEach((value, index) => {
        if (Math.abs(value - average) > Math.abs(values[mostExtremeValue] - average)) {
          mostExtremeValue = index;
        }
      });
      const conclusion = Math.abs(values[mostExtremeValue] - average) / deviation;
      const quantile = Dist.quantile("t", 1 - ratio / (valueCount * 2), [valueCount - 2]);
      const conclusion2 =
        ((valueCount - 1) / Math.sqrt(valueCount)) *
        Math.sqrt((quantile * quantile) / (valueCount - 2 + quantile * quantile));
      const difference = (valueCount - 1) ** 2 - valueCount * conclusion * conclusion;
      const root =
        difference > 0
          ? Math.sqrt((valueCount * (valueCount - 2) * conclusion * conclusion) / difference)
          : Infinity;
      const minimum = Math.min(1, valueCount * 2 * Dist.D.t.cdf(-root, valueCount - 2));
      context.stat(
        "Most extreme value (row)",
        "Giá trị xa nhất (dòng)",
        `${fmt(values[mostExtremeValue])} (${mostExtremeValue + 1})`,
      );
      context.stat("G / critical G", "G / G tới hạn", `${fmt(conclusion)} / ${fmt(conclusion2)}`);
      context.stat("p-value (upper bound)", "Giá trị p (chặn trên)", formatP(minimum));
      context.stat(
        "Conclusion",
        "Kết luận",
        conclusion > conclusion2
          ? context.tr("It is an outlier", "Là điểm ngoại lai")
          : context.tr("No outlier shown", "Chưa đủ bằng chứng là ngoại lai"),
      );
      context.note(
        "Tests one point, assuming the rest are normal. Find the cause before removing data.",
        "Chỉ xét một điểm, giả định phần còn lại phân bố chuẩn. Tìm nguyên nhân trước khi loại dữ liệu.",
      );
      const totals = values.map((value, index) => index + 1);
      const title = `Grubbs: G = ${fmt(conclusion)}, p = ${formatP(minimum)}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: totals,
            y: values,
            name: context.head[context.v.c],
            marker: {
              size: totals.map((total, index) => (index === mostExtremeValue ? 13 : 7)),
              color: totals.map((total, index) => (index === mostExtremeValue ? "#CF272D" : "#2F6CB6")),
            },
          },
        ],
        layout: {},
        title,
        xTitle: context.tr("Row", "Dòng"),
        yTitle: context.head[context.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(totals)}, ${callback(values)}, "o")`,
          `ax.plot([${mostExtremeValue + 1}], [${values[mostExtremeValue]}], "ro", ms=12)`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("fishbone", {
    group: "spc",
    name: ["Fishbone (cause and effect) diagram", "Biểu đồ xương cá (nhân quả)"],
    fn: "ishikawa fishbone",
    controls: [
      col("g", "Category column (Man, Machine…)", "Cột nhóm (Người, Máy…)", {
        any: true,
      }),
      col("c", "Cause column", "Cột nguyên nhân", {
        pick: 1,
        any: true,
      }),
      text("effect", "Effect (problem)", "Vấn đề (hệ quả)", ""),
    ],
    draw(context) {
      requireDistinct(context, ["g", "c"]);
      const categoryLabels = context.text(context.v.g);
      const causeLabels = context.text(context.v.c);
      const map = new Map();
      categoryLabels.forEach((categoryLabel, index) => {
        const text = String(categoryLabel).trim();
        const text2 = String(causeLabels[index]).trim();
        if (text && text2) {
          if (!map.has(text)) {
            map.set(text, []);
          }
          map.get(text).push(text2);
        }
      });
      if (!map.size || map.size > 8) {
        context.fail("Needs 1 to 8 categories with causes.", "Cần từ 1 đến 8 nhóm có nguyên nhân.");
      }
      const items = [...map];
      const upper = Math.ceil(items.length / 2);
      const shapes = [];
      const annotations = [];
      const shortText = (text) => context.safe(text.length > 34 ? text.slice(0, 33) + "…" : text);
      const addLine = (x0, y0, x1, y1, width) =>
        shapes.push({
          type: "line",
          x0,
          y0,
          x1,
          y1,
          line: {
            color: "#404040",
            width,
          },
        });
      addLine(0, 0, upper * 10 + 2, 0, 3);
      items.forEach(([part, values], index) => {
        const total = Math.floor(index / 2) * 10 + 9;
        const number = index % 2 ? -1 : 1;
        addLine(total - 3.5, number * 8, total, 0, 2);
        annotations.push({
          x: total - 3.5,
          y: number * 8.8,
          text: `<b>${shortText(part)}</b>`,
          showarrow: false,
          bgcolor: "#E6F5FF",
          bordercolor: "#404040",
        });
        values.slice(0, 7).forEach((item, index) => {
          const difference = 7 - index;
          const difference2 = total - (difference * 3.5) / 8;
          addLine(difference2 - 1.2, difference * number, difference2, difference * number, 1);
          annotations.push({
            x: difference2 - 1.3,
            y: difference * number,
            text: shortText(item),
            showarrow: false,
            xanchor: "right",
            font: {
              size: 11,
            },
          });
        });
        if (values.length > 7) {
          context.note(
            `${context.safe(part)}: only the first 7 causes are drawn.`,
            `${context.safe(part)}: chỉ vẽ 7 nguyên nhân đầu.`,
          );
        }
      });
      const text = String(context.v.effect || "").trim() || context.tr("Problem", "Vấn đề");
      annotations.push({
        x: upper * 10 + 2,
        y: 0,
        text: shortText(text),
        showarrow: false,
        xanchor: "left",
        bgcolor: "#F5F5F5",
        bordercolor: "#404040",
      });
      items.forEach(([value, values]) =>
        context.stat(`${value}: number of causes`, `${value}: số nguyên nhân`, String(values.length)),
      );
      const title = `${context.tr("Cause and effect", "Nhân quả")}: ${context.safe(text)}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: [-6, upper * 10 + 9],
            y: [-10, 10],
            marker: {
              opacity: 0,
            },
            hoverinfo: "skip",
            showlegend: false,
          },
        ],
        layout: {
          shapes,
          annotations,
          height: 620,
          xaxis: {
            visible: false,
            range: [-6, upper * 10 + 9],
          },
          yaxis: {
            visible: false,
            range: [-10, 10],
          },
        },
        title,
        xTitle: "",
        yTitle: "",
        py: [
          "fig, ax = plt.subplots(figsize=(12, 7))",
          ...shapes.map(
            (shape) => `ax.plot([${shape.x0}, ${shape.x1}], [${shape.y0}, ${shape.y1}], color="#404040")`,
          ),
          ...annotations.map(
            (annotation) =>
              `ax.text(${annotation.x}, ${annotation.y}, ${callback(annotation.text.replace(/<\/?b>/g, ""))}, ha="${annotation.xanchor || "center"}", va="center")`,
          ),
          'ax.axis("off")',
        ],
      };
    },
  });
  Extra.add("concession", {
    group: "spc",
    name: ["Cpk concession request form", "Phiếu đề nghị nhân nhượng (concession) khi Cpk chưa đạt"],
    fn: "concession deviation waiver",
    controls: [
      col("c", "Measurement column", "Cột số đo"),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      num("need", "Required Cpk", "Cpk yêu cầu", 1.33),
      num("ask", "Cpk requested for this period", "Mức Cpk xin áp dụng cho kỳ này", 1),
      text("period", "Period / lot", "Kỳ / lô", ""),
      text("id", "Request number / date / requester", "Số phiếu / ngày lập / người đề nghị", ""),
      text("part", "Part number, drawing, characteristic", "Mã chi tiết, bản vẽ, đặc tính", ""),
      sel("class", "Characteristic class", "Phân loại đặc tính", [
        ["", "Not stated", "Chưa ghi"],
        ["normal", "Normal", "Thường"],
        ["sc", "Significant (SC)", "Quan trọng (SC)"],
        ["cc", "Critical / safety / legal (CC)", "Tới hạn / an toàn / pháp lý (CC)"],
      ]),
      sel("customer", "Customer approval needed?", "Có cần khách hàng chấp thuận?", [
        ["", "Not decided", "Chưa xác định"],
        ["yes", "Yes", "Có"],
        ["no", "No", "Không"],
      ]),
      text("qty", "Maximum quantity, machine / line", "Số lượng tối đa, máy / chuyền", ""),
      text("msa", "Gauge study (MSA) still valid?", "MSA thiết bị đo còn hiệu lực?", ""),
      text("reason", "Cause of the shortfall", "Nguyên nhân không đạt", ""),
      text("action", "Corrective action and containment", "Hành động khắc phục và ngăn chặn", ""),
      text("contain", "Containment for the next period", "Biện pháp chặn (containment) cho kỳ tới", ""),
      text("project", "Prevention project / proposal", "Dự án / đề xuất phòng tái diễn", ""),
      text("owner", "Owner and due date", "Người chịu trách nhiệm và hạn", ""),
      text("until", "Valid until", "Hiệu lực đến", ""),
    ],
    draw(context) {
      const values = readColumn(context, "c", 10);
      const fmt = context.fmt;
      const input = readInput(context, "lsl", "LSL", "LSL");
      const contextInput = readInput(context, "usl", "USL", "USL");
      const requiredCpk = context.n("need");
      const cpkRequestedThisPeriod = context.n("ask");
      if (input === null && contextInput === null) {
        context.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (input !== null && contextInput !== null && input >= contextInput) {
        context.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      if (!(cpkRequestedThisPeriod > 0) || !(cpkRequestedThisPeriod < requiredCpk)) {
        context.fail(
          "The requested Cpk must be above 0 and below the required value.",
          "Mức xin phải lớn hơn 0 và thấp hơn mức yêu cầu.",
        );
      }
      const average = meanOf(values);
      const deviation = deviationOf(values);
      const ratio =
        sumOf(values.slice(1).map((value, index) => Math.abs(value - values[index]))) /
        (values.length - 1) /
        1.128;
      if (!(deviation > 0) || !(ratio > 0)) {
        context.fail("The data do not vary.", "Dữ liệu không thay đổi.");
      }
      const cpkFor = (deviation) =>
        Math.min(
          contextInput === null ? Infinity : (contextInput - average) / (deviation * 3),
          input === null ? Infinity : (average - input) / (deviation * 3),
        );
      const cpkForResult = cpkFor(ratio);
      const deviationCpkFor = cpkFor(deviation);
      const expectedOutOfLimits =
        ((input === null ? 0 : normalCdf((input - average) / deviation)) +
          (contextInput === null ? 0 : 1 - normalCdf((contextInput - average) / deviation))) *
        1000000;
      const fieldText = (index) => context.safe(String(context.v[index] || "").trim()) || "……………………";
      context.stat(
        "Status",
        "Trạng thái",
        cpkForResult >= requiredCpk
          ? context.tr(
              "Meets the requirement: no concession needed",
              "Đạt yêu cầu: không cần xin nhân nhượng",
            )
          : cpkForResult >= cpkRequestedThisPeriod
            ? context.tr("DRAFT: pending review and approval", "BẢN NHÁP: chờ xét và duyệt")
            : context.tr("Below even the requested level", "Thấp hơn cả mức xin"),
      );
      context.stat("Period / lot", "Kỳ / lô", fieldText("period"));
      context.stat(
        "Request number / date / requester",
        "Số phiếu / ngày lập / người đề nghị",
        fieldText("id"),
      );
      context.stat("Part / drawing / characteristic", "Mã chi tiết / bản vẽ / đặc tính", fieldText("part"));
      const characteristicClass = {
        normal: context.tr("Normal", "Thường"),
        sc: context.tr("Significant (SC)", "Quan trọng (SC)"),
        cc: context.tr("Critical (CC)", "Tới hạn (CC)"),
      };
      const customerApprovalNeeded = {
        yes: context.tr("Yes", "Có"),
        no: context.tr("No", "Không"),
      };
      context.stat(
        "Characteristic class",
        "Phân loại đặc tính",
        characteristicClass[context.v.class] || "……………………",
      );
      context.stat(
        "Customer approval needed",
        "Cần khách hàng chấp thuận",
        customerApprovalNeeded[context.v.customer] || "……………………",
      );
      context.stat("Maximum quantity / machine", "Số lượng tối đa / máy", fieldText("qty"));
      context.stat("Gauge study (MSA)", "Tình trạng MSA", fieldText("msa"));
      if (context.v.class === "cc") {
        context.note(
          "Critical, safety or legal characteristic: an internal concession is normally not allowed. Ask the customer and your quality system first.",
          "Đặc tính tới hạn, an toàn hoặc pháp lý: thường không được tự nới nội bộ. Hỏi khách hàng và quy định hệ thống chất lượng trước.",
        );
      }
      context.stat(
        "LSL / USL",
        "LSL / USL",
        `${input === null ? "—" : fmt(input)} / ${contextInput === null ? "—" : fmt(contextInput)}`,
      );
      context.stat(
        "Min / max / out of limits (measured)",
        "Nhỏ nhất / lớn nhất / số đo ngoài giới hạn",
        `${fmt(Math.min(...values))} / ${fmt(Math.max(...values))} / ${values.filter((value) => (input !== null && value < input) || (contextInput !== null && value > contextInput)).length}`,
      );
      context.stat("N / mean", "N / trung bình", `${values.length} / ${fmt(average)}`);
      context.stat("Cpk / Ppk", "Cpk / Ppk", `${fmt(cpkForResult)} / ${fmt(deviationCpkFor)}`);
      context.stat(
        "Required / requested Cpk",
        "Cpk yêu cầu / xin áp dụng",
        `${fmt(requiredCpk)} / ${fmt(cpkRequestedThisPeriod)}`,
      );
      context.stat(
        "Expected out of limits (ppm, normal)",
        "Ngoài giới hạn dự kiến (ppm, phân bố chuẩn)",
        fmt(expectedOutOfLimits),
      );
      context.stat("Cause", "Nguyên nhân", fieldText("reason"));
      context.stat("Corrective action", "Hành động khắc phục", fieldText("action"));
      context.stat("Containment for the next period", "Biện pháp chặn cho kỳ tới", fieldText("contain"));
      context.stat("Prevention project / proposal", "Dự án phòng tái diễn", fieldText("project"));
      context.stat("Owner and due date", "Người chịu trách nhiệm, hạn", fieldText("owner"));
      context.stat("Valid until", "Hiệu lực đến", fieldText("until"));
      const validItems = [
        ["reason", "cause", "nguyên nhân"],
        ["action", "corrective action", "khắc phục"],
        ["contain", "containment", "biện pháp chặn"],
        ["project", "prevention project", "dự án phòng tái diễn"],
        ["owner", "owner", "người phụ trách"],
        ["until", "valid-until date", "hạn hiệu lực"],
      ].filter((item) => !String(context.v[item[0]] || "").trim());
      if (validItems.length) {
        context.note(
          `Not ready to submit. Missing: ${validItems.map((validItem) => validItem[1]).join(", ")}.`,
          `Chưa đủ để trình. Còn thiếu: ${validItems.map((validItem) => validItem[2]).join(", ")}.`,
        );
      }
      const message = context.tr(
        "Name ……… ; date ……… ; agree / disagree",
        "Họ tên ……… ; ngày ……… ; đồng ý / không",
      );
      for (const [part, part2] of [
        ["Review: process engineer", "Xét: kỹ sư quy trình"],
        ["Review: quality engineer", "Xét: kỹ sư chất lượng"],
        ["Review: R&D", "Xét: R&D"],
        ["Review: product testing", "Xét: thử nghiệm sản phẩm"],
        ["Review: SPC expert", "Xét: chuyên gia SPC nhà máy"],
        ["Approval: production manager", "Duyệt: trưởng sản xuất"],
        ["Approval: quality manager", "Duyệt: trưởng chất lượng"],
        ["Approval: R&D manager", "Duyệt: trưởng R&D"],
      ]) {
        context.stat(part, part2, message);
      }
      context.stat(
        "Approval: decision",
        "Duyệt: quyết định",
        context.tr(
          "☐ Approve   ☐ Approve with conditions ……………   ☐ Reject",
          "☐ Đồng ý   ☐ Đồng ý có điều kiện ……………   ☐ Từ chối",
        ),
      );
      context.stat(
        "Approval: close-out check",
        "Duyệt: xác nhận đóng phiếu",
        context.tr("Name ……… ; date ………", "Họ tên ……… ; ngày ………"),
      );
      context.note(
        "This sheet does not approve anything: signatures are collected outside the app. A concession does not change the specification limits.",
        "Phiếu này không tự duyệt gì: chữ ký lấy ngoài app. Nhân nhượng không làm thay đổi giới hạn kỹ thuật.",
      );
      const validItems2 = [
        ["LSL", input],
        ["USL", contextInput],
      ].filter((item) => item[1] !== null);
      const title = context.tr(
        `Cpk = ${fmt(cpkForResult)} (required ${fmt(requiredCpk)}, requested ${fmt(cpkRequestedThisPeriod)})`,
        `yêu cầu ${fmt(requiredCpk)}, xin áp dụng ${fmt(cpkRequestedThisPeriod)}`,
      );
      return {
        traces: [
          {
            type: "histogram",
            x: values,
            name: context.tr("Data", "Dữ liệu"),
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
          shapes: validItems2.map((validItem) => ({
            type: "line",
            x0: validItem[1],
            x1: validItem[1],
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color: "#404040",
              dash: "dash",
            },
          })),
          annotations: validItems2.map((validItem) => ({
            x: validItem[1],
            yref: "paper",
            y: 1,
            yanchor: "bottom",
            showarrow: false,
            text: validItem[0],
          })),
        },
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${callback(values)}, bins="auto")`,
          ...validItems2.map((validItem) => `ax.axvline(${validItem[1]}, color="red", ls="--")`),
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
})();
