/* Process capability report (Cp, Cpk, Pp, Ppk, PPM). */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text, sel } = Extra;
  const sumOf = (values) => values.reduce((total, value) => total + value, 0);
  const meanOf = (values) => sumOf(values) / values.length;
  const D2_FACTORS = [0, 0, 1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078];
  function within(values, size, method) {
    if (size === 1) {
      return Core.imr(values).sigma;
    }
    if (method !== "rbar") {
      return Spc.pooledSigma(values, size);
    }
    const lower = Math.floor(values.length / size);
    const list = Array.from(
      {
        length: lower,
      },
      (item, index) => values.slice(index * size, (index + 1) * size),
    );
    return meanOf(list.map((row) => Math.max(...row) - Math.min(...row))) / D2_FACTORS[size];
  }
  function indices(mean, sigma, lsl, usl) {
    const lower = lsl === null ? null : (mean - lsl) / (sigma * 3);
    const upper = usl === null ? null : (usl - mean) / (sigma * 3);
    const validItems = [lower, upper].filter((item) => item !== null);
    return {
      both: lsl !== null && usl !== null ? (usl - lsl) / (sigma * 6) : null,
      lower,
      upper,
      k: validItems.length ? Math.min(...validItems) : null,
    };
  }
  Extra.cap = {
    within,
    indices,
  };
  Extra.add("capreport", {
    group: "spc",
    name: [
      "Process capability report (Cp, Cpk, Pp, Ppk, PPM)",
      "Báo cáo năng lực quá trình (Cp, Cpk, Pp, Ppk, PPM)",
    ],
    fn: "capability cpk ppk monthly report normal",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thứ tự thời gian)"),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      text("target", "Target (may be empty)", "Đích, target (có thể trống)", ""),
      num("n", "Subgroup size (1 = individuals)", "Cỡ nhóm con (1 = đo đơn)", 1),
      sel("how", "Within-subgroup σ (size 2 or more)", "σ trong nhóm (cỡ nhóm từ 2)", [
        ["pooled", "Pooled standard deviation", "Độ lệch chuẩn gộp"],
        ["rbar", "R-bar / d2", "R trung bình / d2"],
      ]),
      num("need", "Required Cpk", "Cpk yêu cầu", 1.33),
    ],
    draw(context) {
      const fmt = context.fmt;
      const readLimit = (index, value) => {
        const text = String(context.v[index]).trim().replace(",", ".");
        if (!text) {
          return null;
        }
        const number = Number(text);
        if (!Number.isFinite(number)) {
          context.fail(`${value} is not a number.`, `${value} không phải là số.`);
        }
        return number;
      };
      const limit = readLimit("lsl", "LSL");
      const limit2 = readLimit("usl", "USL");
      const limit3 = readLimit("target", "Target");
      const number = Number(String(context.v.n).trim() || 1);
      const withinSubgroup = context.v.how;
      const requiredCpk = context.n("need");
      if (limit !== null && limit2 !== null && limit >= limit2) {
        context.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      if (!Number.isInteger(number) || !(number >= 1) || !(number <= 50)) {
        context.fail(
          "Subgroup size must be a whole number from 1 to 50.",
          "Cỡ nhóm con phải là số nguyên từ 1 đến 50.",
        );
      }
      if (withinSubgroup === "rbar" && number > 10) {
        context.fail(
          "R-bar / d2 is for subgroups of 2 to 10; choose the pooled standard deviation.",
          "R trung bình / d2 chỉ dùng cho nhóm 2 đến 10; hãy chọn độ lệch chuẩn gộp.",
        );
      }
      if (!(requiredCpk > 0)) {
        context.fail("Required Cpk must be positive.", "Cpk yêu cầu phải là số dương.");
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
      const kept = measurementValues.filter((measurementValue) => measurementValue !== null);
      const keptCount = kept.length;
      if (keptCount < 8 || keptCount < number * 2 || new Set(kept).size < 2) {
        context.fail(
          "Needs at least 8 values that are not all equal, and 2 full subgroups.",
          "Cần ít nhất 8 giá trị không bằng nhau hết, và đủ 2 nhóm con.",
        );
      }
      if (measurementValues.length > keptCount) {
        context.note(
          measurementValues.length - keptCount + " empty cells skipped.",
          `Bỏ qua ${measurementValues.length - keptCount} ô trống.`,
        );
      }
      if (keptCount % number) {
        context.note(
          `The last ${keptCount % number} values do not fill a subgroup: used for the mean and overall σ, not for the within σ.`,
          (keptCount % number) +
            " số cuối không đủ một nhóm: vẫn tính vào trung bình và σ toàn bộ, không tính vào σ trong nhóm.",
        );
      }
      const average = meanOf(kept);
      const keptWithin = ((kept) => {
        const average = meanOf(kept);
        return Math.sqrt(sumOf(kept.map((value) => (value - average) ** 2)) / (kept.length - 1));
      })(kept);
      const withinResult = within(kept, number, withinSubgroup);
      if (!(withinResult > 0)) {
        context.fail("No variation within subgroups.", "Trong nhóm con không có biến động.");
      }
      const condition = limit !== null || limit2 !== null;
      const indicesResult = indices(average, withinResult, limit, limit2);
      const averageIndices = indices(average, keptWithin, limit, limit2);
      const formatIndex = (value) => (value === null ? "—" : value.toFixed(2));
      const formatPpm = (value) =>
        value === null
          ? "—"
          : value >= 100
            ? Math.round(value).toLocaleString("en-US").replace(/,/g, " ")
            : value.toFixed(2);
      const cpm =
        limit3 !== null && limit !== null && limit2 !== null
          ? (limit2 - limit) / (Math.sqrt(sumOf(kept.map((value) => (value - limit3) ** 2)) / keptCount) * 6)
          : null;
      const observedPpm = (value) => (kept.filter(value).length * 1000000) / keptCount;
      const items = [
        [
          "< LSL",
          limit === null ? null : observedPpm((value) => value < limit),
          limit === null ? null : Spc.ppm(average, withinResult, limit, null),
          limit === null ? null : Spc.ppm(average, keptWithin, limit, null),
        ],
        [
          "> USL",
          limit2 === null ? null : observedPpm((value) => value > limit2),
          limit2 === null ? null : Spc.ppm(average, withinResult, null, limit2),
          limit2 === null ? null : Spc.ppm(average, keptWithin, null, limit2),
        ],
      ];
      items.push([
        context.tr("Total", "Tổng"),
        ...[1, 2, 3].map((item) => (condition ? (items[0][item] ?? 0) + (items[1][item] ?? 0) : null)),
      ]);
      const normality = Spc.andersonDarling(kept);
      const andersonDarlingP = normality ? (normality.p < 0.005 ? "< 0.005" : normality.p.toFixed(3)) : "—";
      const chartLimits = Core.imr(kept);
      const size = number === 1 ? new Set(chartLimits.out.concat(chartLimits.mrOut)).size : 0;
      const cpkIntervalResult = indicesResult.k === null ? null : Spc.cpkInterval(indicesResult.k, keptCount);
      const conclusion = condition && indicesResult.k >= requiredCpk;
      context.stat("N / mean", "N / trung bình", `${keptCount} / ${fmt(average)}`);
      context.stat(
        "σ within / σ overall",
        "σ trong nhóm / σ toàn bộ",
        `${fmt(withinResult)} / ${fmt(keptWithin)}`,
      );
      if (condition) {
        context.stat(
          "Cp / Cpk (within)",
          "Cp / Cpk (trong nhóm)",
          `${formatIndex(indicesResult.both)} / ${formatIndex(indicesResult.k)}`,
        );
        context.stat(
          "Pp / Ppk (overall)",
          "Pp / Ppk (toàn bộ)",
          `${formatIndex(averageIndices.both)} / ${formatIndex(averageIndices.k)}`,
        );
        context.stat(
          "Cpk 95% interval",
          "Khoảng tin cậy 95% của Cpk",
          `${formatIndex(cpkIntervalResult[0])} … ${formatIndex(cpkIntervalResult[1])}`,
        );
        if (cpm !== null) {
          context.stat("Cpm", "Cpm", formatIndex(cpm));
        }
        context.stat(
          "PPM observed / within / overall",
          "PPM quan sát / trong nhóm / toàn bộ",
          items[2].slice(1).map(formatPpm).join(" / "),
        );
        context.stat(
          "Conclusion",
          "Kết luận",
          conclusion
            ? context.tr(`Cpk ≥ ${requiredCpk}: capable`, `Cpk ≥ ${requiredCpk}: đạt`)
            : context.tr(`Cpk < ${requiredCpk}: not capable`, `Cpk < ${requiredCpk}: chưa đạt`),
        );
      } else {
        context.note(
          "Enter LSL and/or USL on the left to get Cp, Cpk, Pp, Ppk and PPM.",
          "Hãy nhập LSL và/hoặc USL ở khung bên trái để có Cp, Cpk, Pp, Ppk và PPM.",
        );
      }
      context.stat("Anderson-Darling p", "Giá trị p Anderson-Darling", andersonDarlingP);
      if (size) {
        context.note(
          `${size} of ${keptCount} points are outside the I-MR control limits (data in time order): find the cause before using Cp/Cpk.`,
          `${size} trên ${keptCount} điểm nằm ngoài giới hạn kiểm soát I-MR (dữ liệu theo thời gian): tìm nguyên nhân trước khi dùng Cp/Cpk.`,
        );
      }
      if (normality && normality.p < 0.05) {
        context.note(
          "Data do not look normal: Cp/Cpk and PPM may mislead. Consider the Box-Cox or Johnson type.",
          "Dữ liệu không giống phân bố chuẩn: Cp/Cpk và PPM có thể sai lệch. Cân nhắc loại Box-Cox hoặc Johnson.",
        );
      }
      if (keptCount < 100) {
        context.note(
          "Fewer than 100 values: the indices are uncertain, see the 95% interval.",
          "Dưới 100 dữ liệu: chỉ số còn dao động nhiều, hãy xem khoảng tin cậy 95%.",
        );
      }
      const condition2 = condition && Spc.coarse(kept, limit, limit2);
      if (condition2) {
        context.note(...condition2);
      }
      const minimum = Math.min(...kept);
      const keptMaximum = Math.max(...kept);
      const maximum = Math.max(8, Math.min(30, Math.ceil(Math.sqrt(keptCount)) + 2));
      const width = (keptMaximum - minimum) / maximum;
      const fillResult = Array(maximum).fill(0);
      kept.forEach((value) => fillResult[Math.min(maximum - 1, Math.floor((value - minimum) / width))]++);
      const minimum2 = Math.min(minimum, average - keptWithin * 3.6, limit ?? Infinity, limit3 ?? Infinity);
      const maximum2 = Math.max(
        keptMaximum,
        average + keptWithin * 3.6,
        limit2 ?? -Infinity,
        limit3 ?? -Infinity,
      );
      const product = (maximum2 - minimum2) * 0.08;
      const x = Array.from(
        {
          length: 161,
        },
        (item, index) => minimum2 - product + ((maximum2 - minimum2 + product * 2) * index) / 160,
      );
      const normalCurve = (deviation) =>
        x.map(
          (value) =>
            (keptCount * width * Math.exp(-((value - average) ** 2) / (deviation * 2 * deviation))) /
            (deviation * Math.sqrt(Math.PI * 2)),
        );
      const _ = Math.max(...fillResult, ...normalCurve(Math.min(withinResult, keptWithin)));
      const x1 = 0.655;
      const value2 = condition ? 0.33 : 0.08;
      const traces = [
        {
          type: "bar",
          x: fillResult.map((item, index) => minimum + width * (index + 0.5)),
          y: fillResult,
          width,
          marker: {
            color: "#C2E6FF",
            line: {
              color: "#464B7E",
              width: 1,
            },
          },
          name: context.tr("Data", "Dữ liệu"),
        },
        {
          type: "scatter",
          mode: "lines",
          x,
          y: normalCurve(withinResult),
          line: {
            color: "#2F6CB6",
            width: 2.5,
          },
          name: context.tr("Within", "Trong nhóm"),
        },
        {
          type: "scatter",
          mode: "lines",
          x,
          y: normalCurve(keptWithin),
          line: {
            color: "#1C1C1C",
            width: 2,
            dash: "dash",
          },
          name: context.tr("Overall", "Toàn bộ"),
        },
      ];
      const validItems = [
        ["LSL", limit, "#404040"],
        [context.tr("Target", "Đích"), limit3, "#404040"],
        ["USL", limit2, "#404040"],
      ].filter((item) => item[1] !== null);
      const shapes = validItems.map(([, part, color]) => ({
        type: "line",
        x0: part,
        x1: part,
        yref: "y",
        y0: 0,
        y1: _ * 1.12,
        line: {
          color,
          width: 2,
          dash: "dashdot",
        },
      }));
      const annotations = validItems.map(([value, x, color]) => ({
        x,
        y: _ * 1.12,
        yanchor: "bottom",
        showarrow: false,
        text: `${value} ${fmt(x)}`,
        font: {
          size: 12,
          color,
          weight: 700,
        },
      }));
      const toPaperHeight = (value) => value / 560;
      const addTable = (x0, x1, value, message, values, amount) => {
        const total = 30 + values.length * 21 + 6;
        shapes.push(
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0,
            x1,
            y0: value - toPaperHeight(total),
            y1: value,
            fillcolor: "#F5F5F5",
            line: {
              color: "#CFCFCF",
              width: 1,
            },
            layer: "below",
          },
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0,
            x1,
            y0: value - toPaperHeight(26),
            y1: value,
            fillcolor: amount || "#E6E6E6",
            line: {
              width: 0,
            },
            layer: "below",
          },
        );
        const addText = (x, y, part, xanchor, settings) =>
          annotations.push(
            Object.assign(
              {
                xref: "paper",
                yref: "paper",
                x,
                y,
                xanchor,
                yanchor: "middle",
                showarrow: false,
                text: part,
                font: {
                  size: 13,
                  color: "#1C1C1C",
                },
              },
              settings,
            ),
          );
        addText(x0 + 0.008, value - toPaperHeight(13), message, "left", {
          font: {
            size: amount ? 12 : 13,
            color: amount ? "#fff" : "#1C1C1C",
            weight: 700,
          },
        });
        values.forEach(([part, part2, part3], index) => {
          const difference = value - toPaperHeight(39 + index * 21);
          addText(x0 + 0.008, difference, part, "left");
          addText(
            x1 - 0.008,
            difference,
            part2,
            "right",
            part3
              ? {
                  font: {
                    size: 15,
                    color: "#1C1C1C",
                    weight: 700,
                  },
                }
              : {},
          );
        });
        return value - toPaperHeight(total + 8);
      };
      const plainText = (message) =>
        String(message)
          .replace(/\u2063/g, " · ")
          .replace(/\u2064/g, "");
      let value = 1;
      value = addTable(
        0.675,
        1,
        value,
        condition
          ? `Cpk ${conclusion ? "≥" : "<"} ${requiredCpk}: ${plainText(conclusion ? context.tr("CAPABLE", "ĐẠT") : context.tr("NOT CAPABLE", "CHƯA ĐẠT"))}`
          : plainText(context.tr("Enter LSL / USL", "Nhập LSL / USL")),
        [
          [context.tr("Values N", "Số giá trị"), String(keptCount)],
          [context.tr("Mean", "Trung bình"), fmt(average)],
          [context.tr("σ within", "σ trong nhóm"), fmt(withinResult)],
          [context.tr("σ overall", "σ toàn bộ"), fmt(keptWithin)],
          [context.tr("Subgroup size", "Cỡ nhóm"), String(number)],
          ["Anderson-Darling p", andersonDarlingP],
        ],
        condition ? (conclusion ? "#15803D" : "#CF272D") : "#545454",
      );
      if (condition) {
        value = addTable(0.675, 1, value, context.tr("Within (short term)", "Trong nhóm"), [
          ["Cp", formatIndex(indicesResult.both), true],
          ["Cpk", formatIndex(indicesResult.k), true],
          ["CPL / CPU", `${formatIndex(indicesResult.lower)} / ${formatIndex(indicesResult.upper)}`],
          [
            context.tr("Cpk 95% CI", "Cpk, KTC 95%"),
            `${formatIndex(cpkIntervalResult[0])} … ${formatIndex(cpkIntervalResult[1])}`,
          ],
        ]);
        addTable(0.675, 1, value, context.tr("Overall (long term)", "Toàn bộ"), [
          ["Pp", formatIndex(averageIndices.both), true],
          ["Ppk", formatIndex(averageIndices.k), true],
          ["PPL / PPU", `${formatIndex(averageIndices.lower)} / ${formatIndex(averageIndices.upper)}`],
          ["Cpm", formatIndex(cpm)],
        ]);
        const y1 = 0.19;
        const products = [0.012, 0.5, 0.75, 0.985].map((item) => item * x1);
        const addTableRow = (y, values, addTableRow) =>
          values.forEach((value, index) =>
            annotations.push({
              xref: "paper",
              yref: "paper",
              x: products[index],
              y,
              xanchor: index ? "right" : "left",
              yanchor: "middle",
              showarrow: false,
              text: value,
              font: {
                size: 13,
                color: "#1C1C1C",
                weight: addTableRow ? 700 : 400,
              },
            }),
          );
        shapes.push(
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0: 0,
            x1,
            y0: y1 - toPaperHeight(95),
            y1,
            fillcolor: "#F5F5F5",
            line: {
              color: "#CFCFCF",
              width: 1,
            },
            layer: "below",
          },
          {
            type: "rect",
            xref: "paper",
            yref: "paper",
            x0: 0,
            x1,
            y0: y1 - toPaperHeight(26),
            y1,
            fillcolor: "#E6E6E6",
            line: {
              width: 0,
            },
            layer: "below",
          },
        );
        addTableRow(
          y1 - toPaperHeight(13),
          [
            "PPM",
            context.tr("Observed", "Quan sát"),
            context.tr("Within", "Trong nhóm"),
            context.tr("Overall", "Toàn bộ"),
          ],
          true,
        );
        items.forEach((item, index) =>
          addTableRow(
            y1 - toPaperHeight(39 + index * 21),
            [item[0], ...item.slice(1).map(formatPpm)],
            index === 2,
          ),
        );
      }
      const stringify = JSON.stringify;
      return {
        traces,
        title: `${context.tr("Process capability", "Năng lực quá trình")}: ${context.head[context.v.c]}`,
        legend: true,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Frequency", "Số lần"),
        layout: {
          height: 690,
          meta: "report",
          margin: {
            t: 90,
            r: 20,
            b: 40,
            l: 60,
          },
          bargap: 0,
          showlegend: true,
          legend: {
            orientation: "h",
            x: 0,
            y: 1.005,
            xanchor: "left",
            yanchor: "bottom",
            font: {
              size: 12,
            },
          },
          xaxis: {
            domain: [0, x1],
            range: [x[0], x[160]],
            zeroline: false,
          },
          yaxis: {
            domain: [value2, 1],
            range: [0, _ * 1.32],
            zeroline: false,
          },
          shapes,
          annotations,
        },
        py: [
          `x = np.array(${stringify(kept)})`,
          `lsl, usl, mean, within, overall = ${limit ?? "None"}, ${limit2 ?? "None"}, ${average}, ${withinResult}, ${keptWithin}`,
          "fig, ax = plt.subplots(figsize=(10, 5.5))",
          `count, edges, _ = ax.hist(x, bins=${maximum}, color="#C2E6FF", edgecolor="#7784B1")`,
          `grid = np.linspace(${x[0]}, ${x[160]}, 300)`,
          'for s, c, ls, name in [(within, "red", "-", "Within"), (overall, "black", "--", "Overall")]:',
          "    ax.plot(grid, len(x) * (edges[1] - edges[0]) * np.exp(-(grid - mean) ** 2 / (2 * s * s)) / (s * np.sqrt(2 * np.pi)), color=c, ls=ls, label=name)",
          ...validItems.map((validItem) => `ax.axvline(${validItem[1]}, color="${validItem[2]}", ls="-.")`),
          ...(condition
            ? [
                "k = lambda s: min(q for q in [(usl - mean) / (3 * s) if usl is not None else None, (mean - lsl) / (3 * s) if lsl is not None else None] if q is not None)",
                'ax.text(0.98, 0.97, f"Cpk = {k(within):.2f}\\nPpk = {k(overall):.2f}", transform=ax.transAxes, ha="right", va="top")',
              ]
            : []),
          "ax.legend()",
          `ax.set_title(${stringify(`Process capability: ${context.head[context.v.c]}`)})`,
        ],
      };
    },
  });
})();
