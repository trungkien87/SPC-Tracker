/* Control charts and reliability analyses. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, sel, text, py: callback } = Extra;
  Extra.group("spc", "SPC & measurement", "SPC và đo lường");
  const runRulesInput = sel("rules", "Run rules", "Quy tắc bất thường", [
    ["basic", "Basic: 3σ + 8 on one side", "Cơ bản: 3σ + 8 điểm một phía"],
    ["seven", "7 points: 3σ + run of 7 + trend of 7", "7 điểm: 3σ + 7 cùng phía + 7 tăng/giảm"],
    ["we", "Western Electric (4)", "Western Electric (4)"],
    ["nelson", "Nelson (8)", "Nelson (8)"],
  ]);
  const baselineInput = num(
    "base",
    "Limits from first N points (0 = all)",
    "Giới hạn từ N điểm đầu (0 = tất cả)",
    0,
  );
  const panelColor = (index) => ["#2F6CB6", "#666666"][index] || "#12687A";
  function controlPanels(panels) {
    const traces = [];
    const layout = {};
    const panelCount = panels.length;
    panels.forEach((panel, index) => {
      const yaxis = index ? `y${index + 1}` : "y";
      const x = panel.x || panel.values.map((value, index) => index + 1 + (panel.offset || 0));
      const set = new Set(panel.flagged || []);
      traces.push({
        type: "scatter",
        mode: "lines+markers",
        x,
        y: panel.values,
        yaxis,
        name: panel.label,
        line: {
          color: panel.color || panelColor(index),
        },
        marker: {
          size: 6,
          color: panel.values.map((value, position) =>
            set.has(position) ? "#CF272D" : panel.color || panelColor(index),
          ),
        },
      });
      for (const [index, color, dash] of [
        ["cl", "#404040", "solid"],
        ["ucl", "#404040", "dash"],
        ["lcl", "#404040", "dash"],
      ]) {
        if (panel[index]) {
          traces.push({
            type: "scatter",
            mode: "lines",
            x,
            y: panel[index],
            yaxis,
            line: {
              color,
              dash,
              width: 1,
              shape: "hvh",
            },
            showlegend: false,
            hoverinfo: "y",
            name: index.toUpperCase(),
          });
        }
      }
      const value = panelCount === 1 ? 1 : index === 0 ? 0.6 : 0.32;
      layout[index ? `yaxis${index + 1}` : "yaxis"] = {
        domain: panelCount === 1 ? [0, 1] : index === 0 ? [0.4, 1] : [0, value],
        title: {
          text: panel.label,
        },
        automargin: true,
      };
    });
    layout.xaxis = {
      anchor: panelCount > 1 ? `y${panelCount}` : "y",
    };
    return {
      traces,
      layout,
    };
  }
  function controlPanelsPython(panels, title) {
    const items = [
      `fig, axes = plt.subplots(${panels.length}, 1, figsize=(9, ${panels.length > 1 ? 7 : 5}), sharex=${panels.length > 1 ? "True" : "False"}, squeeze=False)`,
    ];
    panels.forEach((panel, index) => {
      const x = panel.x || panel.values.map((value, index) => index + 1 + (panel.offset || 0));
      items.push(
        `ax = axes[${index}][0]`,
        `x = ${callback(x)}`,
        `ax.plot(x, ${callback(panel.values)}, "o-", color=${callback(panel.color || panelColor(index))})`,
      );
      for (const [index, value, value2] of [
        ["cl", "#404040", "-"],
        ["ucl", "#404040", "--"],
        ["lcl", "#404040", "--"],
      ]) {
        if (panel[index]) {
          items.push(
            `ax.step(x, ${callback(panel[index])}, where="mid", color="${value}", ls="${value2}", lw=1)`,
          );
        }
      }
      if ((panel.flagged || []).length) {
        items.push(
          `ax.plot(${callback(panel.flagged.map((item) => x[item]))}, ${callback(panel.flagged.map((item) => panel.values[item]))}, "o", color="red")`,
        );
      }
      items.push(`ax.set_ylabel(${callback(panel.label)})`);
    });
    items.push(`axes[0][0].set_title(${callback(title)})`);
    return items;
  }
  const repeatValue = (value, count) => Array(count).fill(value);
  function readSeries(context, key) {
    const validNumbers = context.num(context.v[key]).filter((number) => number !== null);
    if (validNumbers.length < 2) {
      context.fail("At least 2 numbers are needed.", "Cần ít nhất 2 số.");
    }
    const skippedResult = context.skipped(context.v[key]);
    if (skippedResult) {
      context.note(
        `${skippedResult} empty or non-numeric cells skipped.`,
        `Bỏ qua ${skippedResult} ô trống hoặc không phải số.`,
      );
    }
    return validNumbers;
  }
  function logTicks(lowest, highest) {
    const list = [];
    for (let step = Math.floor(Math.log10(lowest)); step <= Math.ceil(Math.log10(highest)); step++) {
      for (const item of [1, 2, 3, 5, 7]) {
        list.push(+(item * Math.pow(10, step)).toPrecision(1));
      }
    }
    const validList = list.filter((value) => value >= lowest && value <= highest);
    const tickvals =
      validList.length > 9 ? validList.filter((item) => /^0*\.?0*[125]/.test(String(item))) : validList;
    return {
      tickvals,
      ticktext: tickvals.map(String),
    };
  }
  Extra.add("xbar", {
    group: "spc",
    name: ["Xbar-R / Xbar-S chart", "Biểu đồ Xbar-R / Xbar-S"],
    fn: "xbar",
    controls: [
      col("c", "Measurement column (in time order)", "Cột đo (theo thứ tự thời gian)"),
      num("n", "Subgroup size", "Cỡ nhóm con", 5),
      sel("spread", "Spread chart", "Biểu đồ độ phân tán", [
        ["R", "R (n ≤ 10)", "R (n ≤ 10)"],
        ["S", "S", "S"],
      ]),
      runRulesInput,
      num("base", "Limits from first N subgroups (0 = all)", "Giới hạn từ N nhóm đầu (0 = tất cả)", 0),
      text("lsl", "LSL, to check single values (may be empty)", "LSL, để kiểm từng số đo (có thể trống)", ""),
      text("usl", "USL, to check single values (may be empty)", "USL, để kiểm từng số đo (có thể trống)", ""),
    ],
    draw(context) {
      const singleValuesOutOfSpec = (function (context) {
        const measurementValues = context.num(context.v.c);
        while (measurementValues.length && measurementValues[measurementValues.length - 1] === null) {
          measurementValues.pop();
        }
        const position = measurementValues.indexOf(null);
        if (position >= 0) {
          context.fail(
            `Data row ${position + 1} is empty or not a number. Subgroups follow row order, so fill it or delete that whole subgroup.`,
            `Dòng dữ liệu ${position + 1} trống hoặc không phải số. Nhóm con chia theo thứ tự dòng: hãy điền vào hoặc xoá cả nhóm đó.`,
          );
        }
        if (measurementValues.length < 2) {
          context.fail("At least 2 numbers are needed.", "Cần ít nhất 2 số.");
        }
        return measurementValues;
      })(context);
      const subgroupSizeNumber = Number(context.v.n);
      const label = context.v.spread;
      const xbarResult = Spc.xbar(singleValuesOutOfSpec, subgroupSizeNumber, label, Number(context.v.base));
      if (!xbarResult) {
        context.fail(
          "Subgroup size must be 2–10 for R (2–100 for S), with at least 2 full subgroups.",
          "Cỡ nhóm phải từ 2–10 với R (2–100 với S) và có ít nhất 2 nhóm đủ.",
        );
      }
      if (xbarResult.used < singleValuesOutOfSpec.length) {
        context.note(
          `Last ${singleValuesOutOfSpec.length - xbarResult.used} values do not fill a subgroup and are not used.`,
          singleValuesOutOfSpec.length - xbarResult.used + " giá trị cuối không đủ một nhóm nên không dùng.",
        );
      }
      const number = Number(context.v.base);
      if (number) {
        context.note(
          xbarResult.base === number
            ? `Limits computed from the first ${number} subgroups (${number * subgroupSizeNumber} values).`
            : `Baseline "${number}" not applied (use 2 to ${xbarResult.count - 1} subgroups): limits use all ${xbarResult.count} subgroups.`,
          xbarResult.base === number
            ? `Giới hạn tính từ ${number} nhóm đầu (${number * subgroupSizeNumber} giá trị).`
            : `Không dùng mốc "${number}" (chọn từ 2 đến ${xbarResult.count - 1} nhóm): giới hạn tính từ cả ${xbarResult.count} nhóm.`,
        );
      }
      const violations = Spc.checkRules(xbarResult.means, xbarResult.center, xbarResult.se, context.v.rules);
      const setting = {
        basic: "Basic rules flag points beyond 3σ and the end of any 8 consecutive points on one side.",
        seven:
          "7-point rules: 1 = beyond 3σ, 2 = 7 consecutive points on one side, 3 = 7 consecutive points all rising or all falling.",
        we: "WE rules flag beyond 3σ, 2 of 3 beyond 2σ, 4 of 5 beyond 1σ, and 8 consecutive points on one side.",
        nelson:
          "Nelson rules flag beyond 3σ, 9 on one side, 6-point trend, 14-point alternation, 2 of 3 beyond 2σ, 4 of 5 beyond 1σ, 15 within 1σ, and 8 beyond 1σ.",
      }[context.v.rules];
      context.note(
        `${setting} Other rule sets can flag different points.`,
        (context.v.rules === "basic"
          ? "Bộ cơ bản báo điểm vượt 3σ và điểm cuối của chuỗi 8 điểm liên tiếp cùng phía."
          : context.v.rules === "seven"
            ? "Bộ 7 điểm: 1 = vượt 3σ, 2 = 7 điểm liên tiếp cùng phía, 3 = 7 điểm liên tiếp cùng tăng hoặc cùng giảm."
            : context.v.rules === "we"
              ? "Bộ WE báo điểm vượt 3σ, 2/3 điểm vượt 2σ, 4/5 điểm vượt 1σ và 8 điểm liên tiếp cùng phía."
              : "Nelson báo điểm vượt 3σ, 9 điểm cùng phía, xu hướng 6 điểm, luân phiên 14 điểm, 2/3 điểm vượt 2σ, 4/5 điểm vượt 1σ, 15 điểm trong 1σ và 8 điểm ngoài 1σ.") +
          " Bộ quy tắc khác có thể đánh dấu điểm khác nhau.",
      );
      if (context.v.rules === "seven") {
        context.note(
          "Do not use rule 3 where the mean drifts by nature (tool wear), nor rule 2 where batches shift the mean or the data are strongly skewed: use the acceptance or three-way chart there.",
          "Không dùng quy tắc 3 khi trung bình vốn trôi dần (dao mòn), không dùng quy tắc 2 khi đổi lô làm dời trung bình hoặc dữ liệu lệch hẳn một phía: khi đó dùng biểu đồ chấp nhận hoặc three-way.",
        );
      }
      const flagged = xbarResult.spreads
        .map((spread, index) => (spread > xbarResult.sUcl || spread < xbarResult.sLcl ? index : -1))
        .filter((index) => index >= 0);
      const items = [
        {
          label: "Xbar",
          values: xbarResult.means,
          cl: repeatValue(xbarResult.center, xbarResult.count),
          ucl: repeatValue(xbarResult.ucl, xbarResult.count),
          lcl: repeatValue(xbarResult.lcl, xbarResult.count),
          flagged: violations.map((violation) => violation.i),
        },
        {
          label,
          values: xbarResult.spreads,
          cl: repeatValue(xbarResult.sBar, xbarResult.count),
          ucl: repeatValue(xbarResult.sUcl, xbarResult.count),
          lcl: repeatValue(xbarResult.sLcl, xbarResult.count),
          flagged,
        },
      ];
      context.stat(
        "Xbar: CL / UCL / LCL",
        "Xbar: CL / UCL / LCL",
        `${context.fmt(xbarResult.center)} / ${context.fmt(xbarResult.ucl)} / ${context.fmt(xbarResult.lcl)}`,
      );
      context.stat(
        `${label}: CL / UCL / LCL`,
        `${label}: CL / UCL / LCL`,
        `${context.fmt(xbarResult.sBar)} / ${context.fmt(xbarResult.sUcl)} / ${context.fmt(xbarResult.sLcl)}`,
      );
      context.stat("σ within", "σ trong nhóm", context.fmt(xbarResult.sigma));
      ((context, violations) => {
        context.stat(
          "Signals (point: rule no.)",
          "Tín hiệu (điểm: quy tắc số)",
          violations
            .map((violation) => `${violation.i + 1}: ${violation.rules.join(",")}`)
            .slice(0, 30)
            .join(" · ") || "—",
        );
      })(context, violations);
      const validViolationCount = violations.filter((violation) => violation.rules.includes(1)).length;
      if (xbarResult.count >= 10 && validViolationCount >= xbarResult.count * 0.25) {
        context.note(
          `${validViolationCount} of ${xbarResult.count} means are beyond the limits. If each subgroup holds several cavities or positions, use the three-way chart: these limits ignore the normal difference between samples.`,
          `${validViolationCount} / ${xbarResult.count} trung bình vượt giới hạn. Nếu mỗi nhóm gồm nhiều khoang hay nhiều vị trí, hãy dùng biểu đồ three-way: giới hạn ở đây bỏ qua chênh lệch bình thường giữa các lần lấy mẫu.`,
        );
      }
      if (flagged.length) {
        context.note(
          `${label} chart is out of control: fix spread before reading Xbar limits.`,
          `Biểu đồ ${label} ngoài kiểm soát: xử lý độ phân tán trước khi đọc giới hạn Xbar.`,
        );
      }
      const lslNumber = parseNumber(context.v.lsl);
      const uslNumber = parseNumber(context.v.usl);
      if (
        (lslNumber !== null && !Number.isFinite(lslNumber)) ||
        (uslNumber !== null && !Number.isFinite(uslNumber)) ||
        (lslNumber !== null && uslNumber !== null && lslNumber >= uslNumber)
      ) {
        context.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      if (lslNumber !== null || uslNumber !== null) {
        const validIndexes = singleValuesOutOfSpec
          .map((value, index) =>
            (lslNumber !== null && value < lslNumber) || (uslNumber !== null && value > uslNumber)
              ? index
              : -1,
          )
          .filter((index) => index >= 0);
        const items = [
          ...new Set(validIndexes.map((validIndex) => Math.floor(validIndex / subgroupSizeNumber))),
        ];
        const set = new Set([...violations.map((violation) => violation.i), ...flagged]);
        const validItems = items.filter((item) => !set.has(item));
        const pointList = (values) =>
          values
            .slice(0, 10)
            .map((value) =>
              value < xbarResult.count ? value + 1 : context.tr("leftover values", "phần dư cuối"),
            )
            .join(", ") + (values.length > 10 ? "…" : "");
        context.stat(
          "Single values out of spec",
          "Số đo lẻ ngoài dung sai",
          `${validIndexes.length} / ${singleValuesOutOfSpec.length}${validIndexes.length ? ` (${context.tr("subgroup", "nhóm")} ${pointList(items)})` : ""}`,
        );
        if (validItems.length) {
          context.note(
            `Subgroup ${pointList(validItems)}: single values are out of spec although the chart gives no signal there. Control limits judge the mean and the spread, not each part: hold and check these parts.`,
            `Nhóm ${pointList(validItems)}: có số đo ngoài dung sai dù biểu đồ không báo gì ở đó. Giới hạn kiểm soát chỉ xét trung bình và độ phân tán, không xét từng chi tiết: hãy giữ lại và kiểm các chi tiết này.`,
          );
        } else if (validIndexes.length) {
          context.note(
            "Parts out of spec were measured: hold and sort them, whatever the control chart says.",
            "Có chi tiết ngoài dung sai: giữ lại và lọc, dù biểu đồ kiểm soát báo thế nào.",
          );
        }
      }
      const title = `Xbar-${label}: ${context.head[context.v.c]} (n = ${subgroupSizeNumber})`;
      return Object.assign(controlPanels(items), {
        title,
        xTitle: context.tr("Subgroup", "Nhóm"),
        py: controlPanelsPython(items, title),
      });
    },
  });
  Extra.add("ma", {
    group: "spc",
    name: ["Moving average chart (MA)", "Biểu đồ trung bình trượt (MA)"],
    fn: "moving average",
    controls: [
      col("c", "Measurement column", "Cột đo"),
      num("w", "Window (points)", "Cửa sổ (số điểm)", 3),
      baselineInput,
    ],
    draw(context) {
      const values = readSeries(context, "c");
      const windowNumber = Number(context.v.w);
      const number = Number(context.v.base);
      if (!Number.isInteger(windowNumber) || !(windowNumber >= 2) || !(windowNumber <= values.length)) {
        context.fail(
          "Window must be a whole number from 2 to the number of points.",
          "Cửa sổ phải là số nguyên từ 2 đến số điểm.",
        );
      }
      const number2 = number >= 2 && number < values.length ? number : values.length;
      const chartLimits = Core.imr(values.slice(0, number2));
      if (number) {
        context.note(
          number2 === number
            ? `Limits computed from the first ${number} points.`
            : `Baseline "${number}" not applied: all points used.`,
          number2 === number
            ? `Giới hạn tính từ ${number} điểm đầu.`
            : `Không dùng mốc "${number}": tính từ mọi điểm.`,
        );
      }
      const movingAverageResult = Spc.movingAverage(
        values,
        chartLimits.center,
        chartLimits.sigma,
        windowNumber,
      );
      const rowColumn = (index) => movingAverageResult.map((row) => row[index]);
      const flagged = movingAverageResult
        .map((item, index) => (item.value > item.ucl || item.value < item.lcl ? index : -1))
        .filter((index) => index >= 0);
      const items = [
        {
          label: "MA",
          values: rowColumn("value"),
          cl: rowColumn("cl"),
          ucl: rowColumn("ucl"),
          lcl: rowColumn("lcl"),
          flagged,
        },
      ];
      context.stat(
        "Centre line / σ (moving range)",
        "Đường giữa / σ (độ rộng trượt)",
        `${context.fmt(chartLimits.center)} / ${context.fmt(chartLimits.sigma)}`,
      );
      context.stat(
        "Points out of limits",
        "Điểm ngoài giới hạn",
        flagged.map((value) => value + 1).join(", ") || "—",
      );
      const title = `MA (${windowNumber}): ${context.head[context.v.c]}`;
      return Object.assign(controlPanels(items), {
        title,
        xTitle: context.tr("Observation", "Thứ tự quan sát"),
        py: controlPanelsPython(items, title),
      });
    },
  });
  Extra.add("boxcox", {
    group: "spc",
    name: [
      "Capability for non-normal data (Box-Cox)",
      "Năng lực quá trình cho dữ liệu không chuẩn (Box-Cox)",
    ],
    fn: "boxcox",
    controls: [
      col("c", "Measurement column (positive values)", "Cột đo (giá trị dương)"),
      text("lsl", "LSL (original units, may be empty)", "LSL (đơn vị gốc, có thể để trống)", ""),
      text("usl", "USL (original units, may be empty)", "USL (đơn vị gốc, có thể để trống)", ""),
    ],
    draw(context) {
      const values = readSeries(context, "c");
      const boxcoxResult = Spc.boxcox(values);
      if (!boxcoxResult) {
        context.fail(
          "Box-Cox needs at least 8 positive values that are not all equal.",
          "Box-Cox cần ít nhất 8 giá trị dương, không bằng nhau hết.",
        );
      }
      const lambda = Math.round(boxcoxResult.lambda * 2) / 2 || 0;
      const boxCoxTransform = (value) =>
        lambda === 0 ? Math.log(value) : (Math.pow(value, lambda) - 1) / lambda;
      const used = {
        lambda,
        at: boxCoxTransform,
        y: values.map(boxCoxTransform),
        atLimit: boxcoxResult.atLimit,
      };
      const readPositiveLimit = (text) => {
        const text2 = String(context.v[text]).trim();
        if (!text2) {
          return null;
        }
        const number = Number(text2.replace(",", "."));
        if (!(number > 0)) {
          context.fail(
            `${text.toUpperCase()} must be a positive number (no thousands separator).`,
            `${text.toUpperCase()} phải là số dương (không dùng dấu hàng nghìn).`,
          );
        }
        return number;
      };
      const positiveLimit = readPositiveLimit("lsl");
      const positiveLimit2 = readPositiveLimit("usl");
      if (positiveLimit !== null && positiveLimit2 !== null && positiveLimit >= positiveLimit2) {
        context.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      const normality2 = Spc.andersonDarling(values);
      const normality = Spc.andersonDarling(used.y);
      const formatAdP = (normality) =>
        normality ? (normality.p < 0.005 ? "< 0.005" : normality.p.toFixed(3)) : "—";
      context.stat(
        "λ used (rounded) / best estimate",
        "λ dùng (làm tròn) / ước lượng tốt nhất",
        `${used.lambda} / ${boxcoxResult.lambda.toFixed(3)}`,
      );
      context.stat(
        "Anderson-Darling p: before / after",
        "Giá trị p Anderson-Darling: trước / sau",
        `${formatAdP(normality2)} / ${formatAdP(normality)}`,
      );
      const average = meanOf(used.y);
      const stdevResult = Core.stdev(used.y);
      const sigma = Core.imr(used.y).sigma;
      const expectedPPM = positiveLimit === null ? null : used.at(positiveLimit);
      const expectedPPM2 = positiveLimit2 === null ? null : used.at(positiveLimit2);
      if (expectedPPM !== null || expectedPPM2 !== null) {
        const ppkFor = (deviation) =>
          Math.min(
            expectedPPM2 === null ? Infinity : (expectedPPM2 - average) / (deviation * 3),
            expectedPPM === null ? Infinity : (average - expectedPPM) / (deviation * 3),
          );
        const ppFor = (deviation) =>
          expectedPPM !== null && expectedPPM2 !== null
            ? context.fmt((expectedPPM2 - expectedPPM) / (deviation * 6))
            : "—";
        context.stat(
          "Cp / Cpk (transformed, moving range)",
          "Cp / Cpk (sau biến đổi, độ rộng trượt)",
          sigma > 0 ? `${ppFor(sigma)} / ${context.fmt(ppkFor(sigma))}` : "—",
        );
        context.stat(
          "Pp / Ppk (transformed)",
          "Pp / Ppk (sau biến đổi)",
          `${ppFor(stdevResult)} / ${context.fmt(ppkFor(stdevResult))}`,
        );
        context.stat(
          "Expected PPM (overall)",
          "PPM dự kiến (toàn bộ)",
          context.fmt(Spc.ppm(average, stdevResult, expectedPPM, expectedPPM2)),
        );
      }
      if (normality && normality.p < 0.05) {
        context.note(
          "Still not normal after transforming: do not trust these indices (try fitting a distribution).",
          "Biến đổi rồi vẫn không chuẩn: đừng tin các chỉ số này (hãy thử khớp một phân bố).",
        );
      }
      if (used.atLimit) {
        context.note(
          "λ reached the search limit (±5): the data barely react to this transform.",
          "λ chạm mép khoảng tìm (±5): phép biến đổi này gần như không giúp được.",
        );
      }
      const maximum = Math.max(5, Math.min(40, Math.ceil(Math.sqrt(values.length))));
      const minimum = Math.min(...used.y);
      const width = (Math.max(...used.y) - minimum) / maximum || 1;
      const fillResult = Array(maximum).fill(0);
      used.y.forEach((value) => fillResult[Math.min(maximum - 1, Math.floor((value - minimum) / width))]++);
      const totals = fillResult.map((item, index) => minimum + width * (index + 0.5));
      const validItems = [
        ["LSL", expectedPPM, "#CF272D"],
        ["USL", expectedPPM2, "#CF272D"],
        [context.tr("Mean", "Trung bình"), average, "#1C1C1C"],
      ].filter((item) => item[1] !== null);
      const title = `Box-Cox (λ = ${used.lambda.toFixed(2)}): ${context.head[context.v.c]}`;
      return {
        title,
        xTitle: context.tr("Transformed value", "Giá trị sau biến đổi"),
        yTitle: context.tr("Count", "Số lượng"),
        legend: false,
        traces: [
          {
            type: "bar",
            x: totals,
            y: fillResult,
            width,
            marker: {
              color: "#7B9FC3",
              line: {
                color: "#fff",
                width: 1,
              },
            },
          },
        ],
        layout: {
          xaxis:
            Math.max(...used.y) - minimum < Math.abs(average) * 0.0001
              ? {
                  tickformat: ".11~f",
                  nticks: 5,
                }
              : {},
          shapes: validItems.map(([, part, color]) => ({
            type: "line",
            x0: part,
            x1: part,
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color,
              dash: "dash",
            },
          })),
          annotations: validItems.map(([part, x]) => ({
            x,
            yref: "paper",
            y: 1.04,
            text: context.safe(part),
            showarrow: false,
          })),
        },
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${callback(totals)}, ${callback(fillResult)}, width=${width}, color="#7B9FC3")`,
          ...validItems.map(([, value, amount]) => `ax.axvline(${value}, color="${amount}", ls="--")`),
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("attr", {
    group: "spc",
    name: ["Attribute control charts p / np / c / u", "Biểu đồ kiểm soát thuộc tính p / np / c / u"],
    fn: "attribute",
    controls: [
      sel("kind", "Which chart (p, np, c, u)", "Chọn biểu đồ p, np, c hay u", [
        ["p", "p: fraction defective", "p: tỉ lệ phế phẩm"],
        ["np", "np: number defective", "np: số phế phẩm"],
        ["c", "c: number of defects, constant sample size", "c: số lỗi, cỡ mẫu không đổi"],
        ["u", "u: defects per inspected unit", "u: lỗi trên đơn vị kiểm"],
      ]),
      col("d", "Count column (defects)", "Cột số lỗi"),
      col("s", "Sample size column (not used for c)", "Cột cỡ mẫu (c không dùng)", {
        pick: 1,
      }),
      sel("wide", "Limits (p and u only)", "Giới hạn (chỉ cho p và u)", [
        ["std", "Standard", "Thông thường"],
        ["laney", "Laney P′ / U′ (very large samples)", "Laney P′ / U′ (cỡ mẫu rất lớn)"],
      ]),
    ],
    draw(context) {
      const countValues = context.num(context.v.d);
      const sampleSizeValues = context.num(context.v.s);
      const label = context.v.kind;
      if (label !== "c" && context.v.d === context.v.s) {
        context.fail(
          "The count column and the sample size column must be different.",
          "Cột số lỗi và cột cỡ mẫu phải khác nhau.",
        );
      }
      if (countValues.some((countValue) => countValue !== null && !Number.isInteger(countValue))) {
        context.fail(
          `"${context.head[context.v.d]}" has decimals. This chart needs whole counts (0, 1, 2…); for measurements use I-MR or X-bar.`,
          `Cột "${context.head[context.v.d]}" có số lẻ. Biểu đồ này cần số đếm nguyên (0, 1, 2…); số đo thì dùng I-MR hoặc X-bar.`,
        );
      }
      const conditions = countValues.map(
        (countValue, index) => countValue !== null && (label === "c" || sampleSizeValues[index] !== null),
      );
      const validTotals = conditions.map((condition, index) => (condition ? index + 1 : 0)).filter(Boolean);
      const minimum = Math.min(context.skipped(context.v.d), countValues.length - validTotals.length);
      if (minimum) {
        context.note(
          `${minimum} rows with empty cells skipped; sample numbers are row numbers.`,
          `Bỏ qua ${minimum} dòng có ô trống; số mẫu là số dòng.`,
        );
      }
      const condition = context.v.wide === "laney" && (label === "p" || label === "u");
      const attributeResult = Spc.attribute(
        label,
        countValues.filter((countValue, index) => conditions[index]),
        sampleSizeValues.filter((sampleSizeValue, index) => conditions[index]),
        condition,
      );
      if (!attributeResult) {
        context.fail(
          "Check the data: counts ≥ 0, sample sizes > 0, defectives ≤ sample size; np needs a constant sample size.",
          "Kiểm tra dữ liệu: số lỗi ≥ 0, cỡ mẫu > 0, phế phẩm ≤ cỡ mẫu; np cần cỡ mẫu không đổi.",
        );
      }
      const pointField = (index) => attributeResult.points.map((point) => point[index]);
      const items = [
        {
          label,
          x: validTotals,
          values: pointField("value"),
          cl: pointField("cl"),
          ucl: pointField("ucl"),
          lcl: pointField("lcl"),
          flagged: attributeResult.out,
        },
      ];
      context.stat("Centre line", "Đường giữa", context.fmt(attributeResult.center));
      context.stat(
        "Points out of limits",
        "Điểm ngoài giới hạn",
        attributeResult.out.map((item) => validTotals[item]).join(", ") || "—",
      );
      if (attributeResult.sigmaZ !== null) {
        context.stat(
          "σZ (1 = only sampling variation)",
          "σZ (1 = chỉ có dao động lấy mẫu)",
          context.fmt(attributeResult.sigmaZ),
        );
        if (!condition && attributeResult.sigmaZ > 1.5 && attributeResult.points.length >= 10) {
          context.note(
            "σZ is well above 1: samples vary more than pure sampling allows, so standard limits may raise false alarms. Look for a cause first; if this is normal batch-to-batch variation, try the Laney limits.",
            "σZ lớn hơn 1 nhiều: các mẫu dao động hơn mức do lấy mẫu, nên giới hạn thông thường dễ báo oan. Hãy tìm nguyên nhân trước; nếu đó là dao động bình thường giữa các lô, thử giới hạn Laney.",
          );
        }
      }
      if (context.v.wide === "laney" && !condition) {
        context.note(
          "Laney limits apply to p and u charts only; standard limits are shown.",
          "Giới hạn Laney chỉ dùng cho biểu đồ p và u; đang hiện giới hạn thông thường.",
        );
      }
      const title = `${label}${condition ? "′" : ""}: ${context.head[context.v.d]}`;
      return Object.assign(controlPanels(items), {
        title,
        xTitle: context.tr("Sample", "Mẫu"),
        py: controlPanelsPython(items, title),
      });
    },
  });
  Extra.add("ewma", {
    group: "spc",
    name: ["EWMA chart", "Biểu đồ EWMA"],
    fn: "ewma",
    controls: [
      col("c", "Measurement column", "Cột đo"),
      num("lambda", "λ (0–1)", "λ (0–1)", 0.2),
      num("L", "Limit width L (σ)", "Độ rộng giới hạn L (σ)", 3),
      text(
        "target",
        "Target / starting value (empty = mean)",
        "Giá trị đích / giá trị đầu (trống = trung bình)",
        "",
      ),
      text("sg", "Known σ (empty = from data)", "σ cho trước (trống = tính từ dữ liệu)", ""),
      baselineInput,
    ],
    draw(context) {
      const values = readSeries(context, "c");
      const lambda = context.n("lambda");
      const limitWidthL = context.n("L");
      const baseNumber = Number(context.v.base);
      if (!(lambda > 0) || !(lambda <= 1) || !(limitWidthL > 0)) {
        context.fail("λ must be in (0, 1] and L > 0.", "λ phải trong (0, 1] và L > 0.");
      }
      const chartLimits = Core.imr(
        baseNumber >= 2 && baseNumber < values.length ? values.slice(0, baseNumber) : values,
      );
      const text = String(context.v.sg ?? "").trim();
      const number = text ? Number(text.replace(",", ".")) : null;
      if (!!text && !(number > 0)) {
        context.fail("Known σ must be a positive number.", "σ cho trước phải là số dương.");
      }
      const target = String(context.v.target ?? "").trim() ? context.n("target") : chartLimits.center;
      const number2 = number ?? chartLimits.sigma;
      if (target === null) {
        context.fail("Check the target.", "Kiểm tra giá trị đích.");
      }
      const chartLimits2 = Core.imr(values);
      if (chartLimits2.mr.some((value) => value > chartLimits2.mrUcl)) {
        context.note(
          "Some moving ranges are out of limits: the spread is not stable, check the I-MR chart before reading this one.",
          "Có độ rộng trượt vượt giới hạn: độ phân tán chưa ổn định, hãy xem biểu đồ I-MR trước khi đọc biểu đồ này.",
        );
      }
      const ewmaResult = Spc.ewma(values, target, number2, lambda, limitWidthL);
      const resultField = (index) => ewmaResult.map((row) => row[index]);
      const flagged = ewmaResult
        .map((item, index) => (item.value > item.ucl || item.value < item.lcl ? index : -1))
        .filter((index) => index >= 0);
      const items = [
        {
          label: "EWMA",
          values: resultField("value"),
          cl: resultField("cl"),
          ucl: resultField("ucl"),
          lcl: resultField("lcl"),
          flagged,
        },
      ];
      context.stat(
        number ? "Centre / σ (given)" : "Centre / σ (MR/1.128)",
        number ? "Tâm / σ (cho trước)" : "Tâm / σ (MR/1,128)",
        `${context.fmt(target)} / ${context.fmt(number2)}`,
      );
      context.stat(
        "Points out of limits",
        "Điểm ngoài giới hạn",
        flagged.map((value) => value + 1).join(", ") || "—",
      );
      const title = `EWMA: ${context.head[context.v.c]}`;
      return Object.assign(controlPanels(items), {
        title,
        xTitle: context.tr("Observation", "Thứ tự quan sát"),
        py: controlPanelsPython(items, title),
      });
    },
  });
  Extra.add("shortrun", {
    group: "spc",
    name: ["Short-run control chart (Z-MR / DNOM)", "Biểu đồ kiểm soát loạt ngắn (Z-MR / DNOM)"],
    fn: "short-run SPC",
    controls: [
      col("part", "Part number column", "Cột mã hàng", {
        any: true,
        pick: 0,
      }),
      col("x", "Measurement column", "Cột giá trị đo", {
        pick: 0,
      }),
      col("target", "Nominal column (optional)", "Cột giá trị danh định (tuỳ chọn)", {
        optional: true,
      }),
      sel("method", "Chart", "Loại biểu đồ", [
        ["zmr", "Z-MR (parts may differ in spread)", "Z-MR (các mã có thể khác độ phân tán)"],
        [
          "dnom",
          "DNOM (deviation from nominal, same spread)",
          "DNOM (độ lệch so với danh định, cùng độ phân tán)",
        ],
      ]),
      sel("sigma", "Sigma (Z-MR only)", "Sigma (chỉ dùng cho Z-MR)", [
        ["part", "Each part on its own", "Riêng từng mã"],
        ["pooled", "Pooled over all parts", "Gộp mọi mã"],
        ["relative", "Proportional to part centre", "Tỉ lệ với tâm của mã"],
      ]),
    ],
    draw(context) {
      const partNumberLabels = context.text(context.v.part);
      const measurementValues = context.num(context.v.x);
      const nominalValues = context.v.target >= 0 ? context.num(context.v.target) : null;
      const condition = context.v.method === "zmr";
      let validRecords = measurementValues
        .map((measurementValue, index) => ({
          part: String(partNumberLabels[index] ?? "").trim(),
          x: measurementValue,
          target: nominalValues ? nominalValues[index] : null,
        }))
        .filter((record) => record.part && record.x !== null);
      const difference = measurementValues.length - validRecords.length;
      if (difference) {
        context.note(
          `${difference} rows without a part number or a number skipped.`,
          `Bỏ qua ${difference} dòng thiếu mã hàng hoặc không phải số.`,
        );
      }
      if (validRecords.length < 2) {
        context.fail(
          "Needs at least 2 rows with a part number and a measurement.",
          "Cần ít nhất 2 dòng có mã hàng và số đo.",
        );
      }
      if (nominalValues) {
        const map = new Map();
        for (const validRecord of validRecords) {
          if (validRecord.target === null) {
            context.fail(
              `Part ${validRecord.part}: nominal value is missing.`,
              `Mã ${validRecord.part}: thiếu giá trị danh định.`,
            );
          }
          if (map.has(validRecord.part) && map.get(validRecord.part) !== validRecord.target) {
            context.fail(
              `Part ${validRecord.part} has more than one nominal value.`,
              `Mã ${validRecord.part} có nhiều giá trị danh định khác nhau.`,
            );
          }
          map.set(validRecord.part, validRecord.target);
        }
      } else {
        const map = new Map();
        validRecords.forEach((validRecord) =>
          map.set(validRecord.part, (map.get(validRecord.part) || 0) + 1),
        );
        const firstItems = [...map].filter((item) => item[1] < 2).map((validItem) => validItem[0]);
        if (firstItems.length) {
          validRecords = validRecords.filter((validRecord) => map.get(validRecord.part) > 1);
          context.note(
            `Parts with a single reading skipped (add a nominal column to use them): ${firstItems.map(context.safe).join(", ")}.`,
            `Bỏ qua mã chỉ có 1 số đo (thêm cột danh định thì dùng được): ${firstItems.map(context.safe).join(", ")}.`,
          );
        }
        if (validRecords.length < 2) {
          context.fail(
            "Every part has a single reading: add a nominal column.",
            "Mã nào cũng chỉ có 1 số đo: hãy thêm cột danh định.",
          );
        }
      }
      const shortrunResult = Spc.shortrun(validRecords, context.v.method, context.v.sigma);
      if (shortrunResult.bad) {
        context.fail(
          `Cannot estimate sigma for: ${shortrunResult.bad.join(", ")}. Each needs at least 2 consecutive, different readings. Try the pooled sigma.`,
          `Không ước lượng được sigma cho mã: ${shortrunResult.bad.join(", ")}. Cần ít nhất 2 số đo liền nhau và khác nhau. Hãy thử sigma gộp.`,
        );
      }
      const validRecordCount = validRecords.length;
      const fmt = context.fmt;
      const outsideLimits = (values, value, amount) =>
        values
          .map((value2, index) => (value2 !== null && (value2 > value || value2 < amount) ? index : -1))
          .filter((index) => index >= 0);
      const flagged = outsideLimits(shortrunResult.value, shortrunResult.ucl, shortrunResult.lcl);
      const outsideLimitsResult = outsideLimits(shortrunResult.mr, shortrunResult.mrUcl, 0);
      const items = [
        {
          label: condition ? "Z" : context.tr("Deviation", "Độ lệch"),
          values: shortrunResult.value,
          cl: repeatValue(shortrunResult.center, validRecordCount),
          ucl: repeatValue(shortrunResult.ucl, validRecordCount),
          lcl: repeatValue(shortrunResult.lcl, validRecordCount),
          flagged,
        },
        {
          label: "MR",
          values: shortrunResult.mr,
          cl: repeatValue(shortrunResult.mrCenter, validRecordCount),
          ucl: repeatValue(shortrunResult.mrUcl, validRecordCount),
          lcl: repeatValue(0, validRecordCount),
          flagged: outsideLimitsResult,
        },
      ];
      const pointNames = (values) =>
        values.map((value) => `${value + 1} (${context.safe(validRecords[value].part)})`).join(", ") || "—";
      context.stat("Points out of limits", "Điểm ngoài giới hạn", pointNames(flagged));
      context.stat(
        "MR out of limits (at point)",
        "MR ngoài giới hạn (tại điểm)",
        pointNames(outsideLimitsResult),
      );
      if (!condition) {
        context.stat(
          "Centre / σ / UCL / LCL",
          "Tâm / σ / UCL / LCL",
          `${fmt(shortrunResult.center)} / ${fmt(shortrunResult.sigma)} / ${fmt(shortrunResult.ucl)} / ${fmt(shortrunResult.lcl)}`,
        );
      }
      shortrunResult.parts
        .slice(0, 20)
        .forEach((item) =>
          context.stat(
            `${context.safe(item.part)}: n / centre / σ`,
            `${context.safe(item.part)}: n / tâm / σ`,
            `${item.n} / ${fmt(item.center)} / ${fmt(condition ? item.sigma : (item.own ?? NaN))}`,
          ),
        );
      if (shortrunResult.parts.length > 20) {
        context.note(
          `Only the first 20 of ${shortrunResult.parts.length} parts are listed.`,
          `Chỉ liệt kê 20 trên ${shortrunResult.parts.length} mã.`,
        );
      }
      context.note(
        condition
          ? "Z = (x − part centre) / part σ. Moving ranges are never taken across a change of part."
          : "Deviation = x − part centre, with one pooled σ. The centre line is the average deviation, not 0. Moving ranges are never taken across a change of part.",
        condition
          ? "Z = (x − tâm của mã) / σ của mã. Độ rộng trượt MR không tính qua chỗ đổi mã."
          : "Độ lệch = x − tâm của mã, dùng chung một σ gộp. Đường giữa là độ lệch trung bình, không phải 0. Độ rộng trượt MR không tính qua chỗ đổi mã.",
      );
      if (!nominalValues) {
        context.note(
          "No nominal column: each part is centred on its own mean, so an off-target setup will not show.",
          "Không có cột danh định: tâm là trung bình của chính mã đó, nên chỉnh máy lệch đích sẽ không lộ ra.",
        );
      }
      if (shortrunResult.parts.some((part) => part.n < 10)) {
        context.note(
          "Some parts have fewer than 10 readings: treat the limits as provisional.",
          "Có mã dưới 10 số đo: chỉ nên coi giới hạn là tạm thời.",
        );
      }
      const owns = shortrunResult.parts
        .filter((part) => part.own > 0 && part.mr.length >= 4)
        .map((validPart) => validPart.own);
      if (
        owns.length > 1 &&
        (!condition || context.v.sigma === "pooled") &&
        Math.max(...owns) > Math.min(...owns) * 2
      ) {
        context.note(
          "Part spreads differ by more than 2 times (rule of thumb): one shared σ is doubtful, use Z-MR with a σ per part.",
          "Độ phân tán giữa các mã chênh hơn 2 lần (ngưỡng kinh nghiệm): dùng chung một σ là không ổn, hãy dùng Z-MR với σ riêng từng mã.",
        );
      }
      const validIndexes = shortrunResult.run
        .map((value, index) => (value === index ? index : -1))
        .filter((index) => index >= 0);
      const controlPanelsResult = controlPanels(items);
      const title = `${condition ? "Z-MR" : "DNOM"}: ${context.head[context.v.x]}`;
      controlPanelsResult.layout.shapes = validIndexes.slice(1).map((value) => ({
        type: "line",
        x0: value + 0.5,
        x1: value + 0.5,
        yref: "paper",
        y0: 0,
        y1: 1,
        line: {
          color: "#8F8F8F",
          dash: "dot",
          width: 1,
        },
      }));
      const ratio =
        Math.max(
          20,
          (((typeof document != "undefined" && document.getElementById("chart")) || {}).clientWidth || 700) -
            110,
        ) / 7.5;
      controlPanelsResult.layout.annotations = validIndexes
        .map((validIndex, index) => {
          const validIndex2 = validIndexes[index + 1] ?? validRecordCount;
          const text = String(validRecords[validIndex].part);
          const lower = Math.floor((ratio * (validIndex2 - validIndex)) / validRecordCount);
          if (lower < Math.min(5, text.length)) {
            return null;
          } else {
            return {
              x: (validIndex + validIndex2 + 1) / 2,
              yref: "paper",
              y: 1,
              yanchor: "bottom",
              showarrow: false,
              font: {
                size: 10,
              },
              text: context.safe(text.length > lower ? text.slice(0, lower - 1) + "…" : text),
            };
          }
        })
        .filter(Boolean);
      controlPanelsResult.traces
        .filter((trace) => trace.mode === "lines+markers")
        .forEach((validTrace) => {
          validTrace.text = validRecords.map((validRecord) => context.safe(validRecord.part));
          validTrace.hovertemplate = "%{text}: %{y}<extra></extra>";
        });
      return Object.assign(controlPanelsResult, {
        title,
        xTitle: context.tr("Observation", "Thứ tự quan sát"),
        py: controlPanelsPython(items, title),
      });
    },
  });
  Extra.add("cusum", {
    group: "spc",
    name: ["CUSUM chart", "Biểu đồ tổng tích luỹ (CUSUM)"],
    fn: "cusum",
    controls: [
      col("c", "Measurement column", "Cột đo"),
      num("target", "Target (empty = mean)", "Giá trị đích (trống = trung bình)", ""),
      num("k", "Reference value k (σ)", "Giá trị mốc k (σ)", 0.5),
      num("h", "Decision interval h (σ)", "Khoảng quyết định h (σ)", 4),
      text("sg", "Known σ (empty = from data)", "σ cho trước (trống = tính từ dữ liệu)", ""),
      baselineInput,
    ],
    draw(context) {
      const values = readSeries(context, "c");
      const number = Number(context.v.base);
      const chartLimits = Core.imr(number >= 2 && number < values.length ? values.slice(0, number) : values);
      const center = context.v.target.trim() === "" ? chartLimits.center : context.n("target");
      if (center === null || !(context.n("k") >= 0) || !(context.n("h") > 0)) {
        context.fail("Check target, k and h.", "Kiểm tra giá trị đích, k và h.");
      }
      const text = String(context.v.sg ?? "").trim();
      const number2 = text ? Number(text.replace(",", ".")) : null;
      if (!!text && !(number2 > 0)) {
        context.fail("Known σ must be a positive number.", "σ cho trước phải là số dương.");
      }
      const chartLimits2 = Core.imr(values);
      if (chartLimits2.mr.some((value) => value > chartLimits2.mrUcl)) {
        context.note(
          "Some moving ranges are out of limits: the spread is not stable, check the I-MR chart before reading this one.",
          "Có độ rộng trượt vượt giới hạn: độ phân tán chưa ổn định, hãy xem biểu đồ I-MR trước khi đọc biểu đồ này.",
        );
      }
      const target2 = number2 ?? chartLimits.sigma;
      const cusumResult = Spc.cusum(values, center, target2, context.n("k"), context.n("h"));
      const target = cusumResult[0].H;
      if (context.v.target.trim() === "") {
        context.note(
          `No target given, so the data mean (${context.fmt(center)}) is used. This hides a shift that is already in the data. Enter the target from the drawing or process setting.`,
          `Chưa nhập giá trị đích nên app dùng trung bình của dữ liệu (${context.fmt(center)}). Cách này che mất độ lệch đã có sẵn trong dữ liệu. Hãy nhập giá trị đích theo bản vẽ hoặc thông số cài đặt.`,
        );
      }
      context.stat(
        "Target / σ / H",
        "Đích / σ / H",
        `${context.fmt(center)} / ${context.fmt(target2)} / ${context.fmt(target)}`,
      );
      const validTotals = cusumResult
        .map((item, index) => (item.hi > target ? index + 1 : 0))
        .filter(Boolean);
      const BooleanValidTotals = cusumResult
        .map((item, index) => (item.lo > target ? index + 1 : 0))
        .filter(Boolean);
      context.stat("Shift up: signals", "Lệch lên: tín hiệu", validTotals.slice(0, 30).join(", ") || "—");
      context.stat(
        "Shift down: signals",
        "Lệch xuống: tín hiệu",
        BooleanValidTotals.slice(0, 30).join(", ") || "—",
      );
      const title = `CUSUM: ${context.head[context.v.c]}`;
      const totals = values.map((value, index) => index + 1);
      const standardizedTrace = (y, name, color, symbol) => ({
        type: "scatter",
        mode: "lines+markers",
        x: totals,
        y,
        name,
        line: {
          color,
        },
        marker: {
          size: 6,
          symbol,
          color: y.map((item) => (Math.abs(item) > target ? "#CF272D" : color)),
        },
      });
      const limitTrace = (level, name, color, dash) => ({
        type: "scatter",
        mode: "lines",
        x: [1, values.length],
        y: [level, level],
        name,
        line: {
          color,
          dash,
          width: 1,
        },
        showlegend: false,
        hoverinfo: "y",
      });
      const items = [
        `y = np.array(${callback(values)})`,
        `target, sigma, k, h = ${callback(center)}, ${callback(target2)}, ${context.n("k")}, ${context.n("h")}`,
        ...(number2 || number >= 2 ? [] : ["# sigma = np.mean(np.abs(np.diff(y))) / 1.128"]),
        "up, down = np.zeros(len(y)), np.zeros(len(y))",
        "for i, v in enumerate(y):",
        "    up[i] = max(0, (up[i-1] if i else 0) + v - target - k * sigma)",
        "    down[i] = min(0, (down[i-1] if i else 0) + v - target + k * sigma)",
        "x, H = np.arange(1, len(y) + 1), h * sigma",
        "fig, ax = plt.subplots(figsize=(9, 5))",
        'for c, name, color, mark in ((up, "C+", "#2F6CB6", "o"), (down, "C-", "#129ECB", "D")):',
        '    ax.plot(x, c, "-", marker=mark, ms=4, color=color, label=name)',
        "    out = np.abs(c) > H",
        '    ax.plot(x[out], c[out], mark, ms=5, color="#CF272D")',
        'ax.axhline(0, color="#404040", lw=1)',
        'for q in (H, -H): ax.axhline(q, color="#404040", ls="--", lw=1)',
        `ax.set_title(${callback(title)})`,
        "ax.legend()",
      ];
      return {
        traces: [
          limitTrace(0, "CL", "#404040", "solid"),
          limitTrace(target, "UCL", "#404040", "dash"),
          limitTrace(-target, "LCL", "#404040", "dash"),
          standardizedTrace(
            cusumResult.map((item) => item.hi),
            "C+",
            panelColor(0),
            "circle",
          ),
          standardizedTrace(
            cusumResult.map((item) => -item.lo),
            "C−",
            "#129ECB",
            "diamond",
          ),
        ],
        layout: {
          showlegend: true,
        },
        title,
        xTitle: context.tr("Observation", "Thứ tự quan sát"),
        yTitle: context.tr("Cumulative sum", "Tổng tích luỹ"),
        py: items,
      };
    },
  });
  Extra.add("qq", {
    group: "spc",
    name: ["Normal probability (Q-Q) + Anderson-Darling", "Đồ thị xác suất chuẩn (Q-Q) + Anderson-Darling"],
    fn: "normal / qq",
    controls: [col("c", "Column", "Cột")],
    draw(context) {
      const values = readSeries(context, "c");
      const mean = Spc.qq(values);
      const normality = Spc.andersonDarling(values);
      const y = [mean.z[0], mean.z[mean.z.length - 1]];
      context.stat(
        "Mean / SD / N",
        "Trung bình / độ lệch chuẩn / N",
        `${context.fmt(mean.mean)} / ${context.fmt(mean.sd)} / ${values.length}`,
      );
      if (normality) {
        context.stat(
          "Anderson-Darling A² / p",
          "Anderson-Darling A² / p",
          `${context.fmt(normality.a2)} / ${normality.p < 0.005 ? "< 0.005" : normality.p.toFixed(3)}`,
        );
        if (normality.p < 0.05) {
          context.note(
            "p < 0.05: the data do not look normal.",
            "p < 0,05: dữ liệu không giống phân bố chuẩn.",
          );
        } else {
          context.note(
            "p ≥ 0.05: no evidence against normality (this does not prove it).",
            "p ≥ 0,05: chưa có bằng chứng lệch chuẩn (không có nghĩa là chắc chắn chuẩn).",
          );
        }
      } else {
        context.note(
          "Anderson-Darling needs at least 8 different values.",
          "Anderson-Darling cần ít nhất 8 giá trị, không trùng hết.",
        );
      }
      const title = `${context.head[context.v.c]}: normal probability plot`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: mean.x,
            y: mean.z,
            name: context.head[context.v.c],
          },
          {
            type: "scatter",
            mode: "lines",
            x: y.map((value) => mean.mean + value * mean.sd),
            y,
            line: {
              color: "#CF272D",
            },
            name: "Normal",
          },
        ],
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Normal quantile z", "Phân vị chuẩn z"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(mean.x)}, ${callback(mean.z)}, "o")`,
          `ax.plot(${callback(y.map((value) => mean.mean + value * mean.sd))}, ${callback(y)}, color="red")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("weibullan", {
    group: "spc",
    name: ["Weibull analysis (life / reliability)", "Phân tích Weibull (tuổi thọ, độ tin cậy)"],
    fn: "weibull",
    controls: [
      col("c", "Life column (hours, cycles…)", "Cột tuổi thọ (giờ, chu kỳ…)"),
      col(
        "s",
        "Status: 1 = failed, 0 = still running (optional)",
        "Trạng thái: 1 = đã hỏng, 0 = chưa hỏng (tuỳ chọn)",
        {
          pick: 1,
          optional: true,
        },
      ),
      text("at", "Reliability at time (optional)", "Độ tin cậy tại thời điểm (tuỳ chọn)", ""),
    ],
    draw(context) {
      const lifeValues = context.num(context.v.c);
      const condition = Number(context.v.s) >= 0 && context.v.s !== context.v.c;
      const statusValues = condition ? context.num(context.v.s) : null;
      const conditions = lifeValues.map(
        (lifeValue, index) => lifeValue !== null && (!condition || statusValues[index] !== null),
      );
      const validLifeValues = lifeValues.filter((lifeValue, index) => conditions[index]);
      const conditions2 = condition
        ? statusValues
            .filter((statusValue, index) => conditions[index])
            .map((validStatusValue) => validStatusValue === 1)
        : validLifeValues.map(() => true);
      if (
        condition &&
        statusValues
          .filter((statusValue, index) => conditions[index])
          .some((validStatusValue) => validStatusValue !== 0 && validStatusValue !== 1)
      ) {
        context.fail(
          "The status column may only hold 1 (failed) or 0 (still running).",
          "Cột trạng thái chỉ được chứa 1 (đã hỏng) hoặc 0 (chưa hỏng).",
        );
      }
      const weibullResult = Spc.weibull(validLifeValues, conditions2);
      if (weibullResult && weibullResult.beta > 100) {
        context.note(
          "Shape beta is extremely large: the failure times are almost identical, so this fit is not meaningful. Check the data.",
          "Hệ số hình dạng beta lớn bất thường: các thời gian hỏng gần như trùng nhau, kết quả khớp không có ý nghĩa. Kiểm tra lại dữ liệu.",
        );
      }
      if (!weibullResult) {
        context.fail(
          "Needs positive life values and at least 2 different failure times.",
          "Cần tuổi thọ dương và ít nhất 2 thời điểm hỏng khác nhau.",
        );
      }
      const fmt = context.fmt;
      const estimateWithInterval = (estimate, interval) =>
        `${fmt(estimate)}  (95%: ${fmt(interval[0])} … ${fmt(interval[1])})`;
      context.stat(
        "Shape β",
        "Hệ số hình dạng β",
        estimateWithInterval(weibullResult.beta, weibullResult.betaRange),
      );
      context.stat(
        "Scale η (63.2% failed)",
        "Tuổi thọ đặc trưng η (63,2% hỏng)",
        estimateWithInterval(weibullResult.eta, weibullResult.etaRange),
      );
      context.stat(
        "B10 life",
        "Tuổi thọ B10",
        estimateWithInterval(weibullResult.life(0.1), weibullResult.lifeRange(0.1)),
      );
      context.stat(
        "B50 (median)",
        "B50 (trung vị)",
        estimateWithInterval(weibullResult.life(0.5), weibullResult.lifeRange(0.5)),
      );
      context.stat("MTTF (mean life)", "MTTF (tuổi thọ trung bình)", fmt(weibullResult.mttf));
      context.stat(
        "N / failed / still running",
        "N / đã hỏng / chưa hỏng",
        `${weibullResult.n} / ${weibullResult.r} / ${weibullResult.n - weibullResult.r}`,
      );
      const weibullExtraResult = Spc.weibullExtra(validLifeValues, conditions2, weibullResult);
      const lognormalResult = Spc.lognormal(validLifeValues, conditions2, null);
      context.stat(
        "Rank regression (X on Y): β / η",
        "Hồi quy hạng (X theo Y): β / η",
        `${fmt(weibullExtraResult.rr.beta)} / ${fmt(weibullExtraResult.rr.eta)}`,
      );
      if (lognormalResult) {
        context.stat(
          "AIC: Weibull / lognormal (lower is better)",
          "AIC: Weibull / lognormal (thấp hơn là tốt hơn)",
          `${fmt(weibullExtraResult.aic)} / ${fmt(lognormalResult.aic)}`,
        );
        if (weibullExtraResult.aic - lognormalResult.aic > 2) {
          context.note(
            `A lognormal model fits better here (AIC lower by ${fmt(weibullExtraResult.aic - lognormalResult.aic)}): its B10 is ${fmt(lognormalResult.lifeAt(0, 0.1).life)}. Choose the model from the failure mechanism, not from AIC alone.`,
            `Mô hình lognormal khớp tốt hơn (AIC thấp hơn ${fmt(weibullExtraResult.aic - lognormalResult.aic)}): B10 theo lognormal là ${fmt(lognormalResult.lifeAt(0, 0.1).life)}. Hãy chọn mô hình theo cơ chế hỏng, không chỉ theo AIC.`,
          );
        }
      }
      const number = Number(String(context.v.at).replace(",", "."));
      if (String(context.v.at).trim() && number > 0) {
        context.stat(
          `Reliability R(${fmt(number)})`,
          `Độ tin cậy R(${fmt(number)})`,
          `${(Math.exp(-Math.pow(number / weibullResult.eta, weibullResult.beta)) * 100).toFixed(2)}%`,
        );
      }
      if (!condition) {
        context.note(
          "No status column chosen: every row is counted as a failure. If some samples were still running, choose it.",
          "Chưa chọn cột trạng thái: mọi dòng được tính là đã hỏng. Nếu có mẫu chưa hỏng, hãy chọn cột này.",
        );
      }
      if (weibullResult.betaRange[1] < 1) {
        context.note(
          "β < 1: failure rate falls with time (early failures).",
          "β < 1: tỉ lệ hỏng giảm dần (hỏng sớm, nghi lỗi chế tạo/lắp ráp).",
        );
      } else if (weibullResult.betaRange[0] > 1) {
        context.note(
          "β > 1: failure rate rises with time (wear-out).",
          "β > 1: tỉ lệ hỏng tăng dần (mòn, mỏi).",
        );
      } else {
        context.note(
          "The interval for β includes 1: cannot tell early failure, random or wear-out apart.",
          "Khoảng tin cậy của β chứa 1: chưa đủ để phân biệt hỏng sớm, ngẫu nhiên hay mòn.",
        );
      }
      const weibullScale = (probability) => Math.log(-Math.log(1 - probability));
      let items = [0.01, 0.05, 0.1, 0.2, 0.3, 0.5, 0.632, 0.8, 0.9, 0.95, 0.99];
      const minimum = Math.min(0.01, weibullResult.points[0].F / 2);
      const items2 = [
        Math.min(weibullResult.life(minimum), weibullResult.points[0].t),
        Math.max(weibullResult.life(0.99), ...validLifeValues),
      ];
      const x = Array.from(
        {
          length: 80,
        },
        (item, index) => items2[0] * Math.pow(items2[1] / items2[0], index / 79),
      );
      const ratio = (weibullScale(0.99) - weibullScale(Math.min(minimum, 0.01))) / 13;
      let number2 = -Infinity;
      items = items.filter(
        (item) => weibullScale(item) - number2 >= ratio && ((number2 = weibullScale(item)), true),
      );
      const y = x.map((value) => Math.pow(value / weibullResult.eta, weibullResult.beta)).map(Math.log);
      const x2 = weibullResult.points.map((point) => point.t);
      const weibullScaleResults = weibullResult.points.map((point) => weibullScale(point.F));
      const title = `Weibull: ${context.head[context.v.c]} (β = ${fmt(weibullResult.beta)}, η = ${fmt(weibullResult.eta)})`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: x2,
            y: weibullScaleResults,
            name: context.tr("Failures", "Mẫu hỏng"),
            text: weibullResult.points.map((point) => `${(point.F * 100).toFixed(1)}%`),
            hovertemplate: "%{x}: %{text}<extra></extra>",
          },
          {
            type: "scatter",
            mode: "lines",
            x,
            y,
            name: "Weibull",
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {
          xaxis: Object.assign(
            {
              type: "log",
            },
            logTicks(items2[0], items2[1]),
          ),
          yaxis: {
            tickvals: items.map(weibullScale),
            ticktext: items.map((item) => +(item * 100).toFixed(1) + "%"),
          },
        },
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Percent failed", "Phần trăm hỏng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x2)}, ${callback(weibullScaleResults)}, "o")`,
          `ax.plot(${callback(x)}, ${callback(y)}, color="red")`,
          'ax.set_xscale("log")',
          `ax.set_yticks(${callback(items.map(weibullScale))}, ${callback(items.map((item) => +(item * 100).toFixed(1) + "%"))})`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("demoplan", {
    group: "spc",
    name: [
      "Reliability test plan (pass/fail, up to k failures)",
      "Kế hoạch thử độ tin cậy (đạt/hỏng, cho phép tối đa k mẫu hỏng)",
    ],
    fn: "success run",
    noData: true,
    controls: [
      num("r", "Required reliability %", "Độ tin cậy yêu cầu %", 90),
      num("cl", "Confidence %", "Mức tin cậy %", 90),
      num("k", "Failures allowed", "Số mẫu được phép hỏng", 0),
      num("m", "Test time ÷ required life", "Thời gian thử ÷ tuổi thọ yêu cầu", 1),
      num("beta", "Weibull β (used when the ratio is not 1)", "Hệ số Weibull β (dùng khi tỉ số khác 1)", 2),
      text("n", "Result: samples tested (optional)", "Kết quả: số mẫu đã thử (tuỳ chọn)", ""),
      text("f", "Result: samples failed", "Kết quả: số mẫu hỏng", "0"),
      text(
        "have",
        "Samples available (optional): how long to test?",
        "Số mẫu đang có (tuỳ chọn): cần thử bao lâu?",
        "",
      ),
    ],
    draw(context) {
      const conclusion = context.n("r") / 100;
      const ratio = context.n("cl") / 100;
      const failuresAllowed = context.n("k");
      const testTimeRequiredLife = context.n("m");
      const weibull = context.n("beta");
      if (
        !(conclusion > 0) ||
        !(conclusion < 1) ||
        !(ratio > 0) ||
        !(ratio < 1) ||
        !Number.isInteger(failuresAllowed) ||
        !(failuresAllowed >= 0) ||
        !(failuresAllowed <= 100) ||
        !(testTimeRequiredLife > 0) ||
        !(weibull > 0)
      ) {
        context.fail(
          "Reliability and confidence: between 0 and 100; failures: whole number 0–100; ratio and β: positive.",
          "Độ tin cậy, mức tin cậy: trong khoảng 0–100; số hỏng: số nguyên 0–100; tỉ số và β: số dương.",
        );
      }
      const demoSizeResult = Spc.demoSize(conclusion, ratio, failuresAllowed, testTimeRequiredLife, weibull);
      if (!demoSizeResult) {
        context.fail(
          "More than 10 million samples would be needed; raise the test time or lower the target.",
          "Cần hơn 10 triệu mẫu; hãy tăng thời gian thử hoặc giảm yêu cầu.",
        );
      }
      context.stat("Samples needed", "Số mẫu cần thử", String(demoSizeResult));
      context.stat(
        "Pass rule",
        "Điều kiện đạt",
        context.tr(
          `at most ${failuresAllowed} of ${demoSizeResult} fail`,
          `hỏng không quá ${failuresAllowed} trên ${demoSizeResult} mẫu`,
        ),
      );
      if (String(context.v.have).trim()) {
        const number = Number(context.v.have);
        if (!Number.isInteger(number) || !(number > failuresAllowed) || !(number <= 1000000)) {
          context.fail(
            "Samples available: a whole number larger than the failures allowed.",
            "Số mẫu đang có: số nguyên, lớn hơn số mẫu được phép hỏng.",
          );
        }
        const power =
          (Math.log(Spc.demoBound(number, failuresAllowed, ratio, 1, weibull)) / Math.log(conclusion)) **
          (1 / weibull);
        context.stat(
          `Test time needed with ${number} samples (÷ required life)`,
          `Thời gian thử cần có với ${number} mẫu (÷ tuổi thọ yêu cầu)`,
          `${context.fmt(power)}×`,
        );
        if (testTimeRequiredLife === 1) {
          context.note(
            "Test time assumes Weibull life with the β you entered and a failure mode that does not change over the longer test.",
            "Thời gian thử dựa trên giả định Weibull với β bạn nhập và dạng hỏng không đổi khi thử lâu hơn.",
          );
        }
      }
      const number = Number(context.v.n);
      const resultNumber = Number(context.v.f);
      if (String(context.v.n).trim()) {
        if (
          !Number.isInteger(number) ||
          !(number > 0) ||
          !(number <= 1000000) ||
          !Number.isInteger(resultNumber) ||
          !(resultNumber >= 0) ||
          !(resultNumber <= number)
        ) {
          context.fail("Check samples tested and failed.", "Kiểm tra số mẫu đã thử và số mẫu hỏng.");
        }
        const demoBoundResult = Spc.demoBound(number, resultNumber, ratio, testTimeRequiredLife, weibull);
        context.stat(
          "Reliability shown by this result (lower bound)",
          "Độ tin cậy chứng minh được (cận dưới)",
          `${(demoBoundResult * 100).toFixed(2)}%`,
        );
        context.stat(
          "Conclusion",
          "Kết luận",
          demoBoundResult >= conclusion - 1e-12
            ? context.tr("Requirement met", "Đạt yêu cầu")
            : context.tr("Not yet demonstrated", "Chưa chứng minh được"),
        );
      }
      if (testTimeRequiredLife !== 1) {
        context.note(
          "A ratio other than 1 assumes Weibull life with the β you entered; a wrong β gives a wrong sample size.",
          "Tỉ số khác 1 dựa trên giả định tuổi thọ theo Weibull với β bạn nhập; β sai thì cỡ mẫu sai.",
        );
      }
      const x = Array.from(
        {
          length: 41,
        },
        (item, index) => 0.5 + (index * (Math.max(3, testTimeRequiredLife * 1.5) - 0.5)) / 40,
      );
      const records = [...new Set([0, failuresAllowed, failuresAllowed + 1, failuresAllowed + 2])].map(
        (item) => ({
          a: item,
          y: x.map((entry) => Spc.demoSize(conclusion, ratio, item, entry, weibull)),
        }),
      );
      const title = `R ${context.n("r")}% · C ${context.n("cl")}%: n = ${demoSizeResult}`;
      return {
        traces: [
          ...records.map((record) => ({
            type: "scatter",
            mode: "lines",
            x,
            y: record.y,
            name: context.tr(`${record.a} failures`, `${record.a} mẫu hỏng`),
            line: {
              width: record.a === failuresAllowed ? 3 : 1,
            },
          })),
          {
            type: "scatter",
            mode: "markers",
            x: [testTimeRequiredLife],
            y: [demoSizeResult],
            name: `n = ${demoSizeResult}`,
            marker: {
              size: 11,
              color: "#CF272D",
            },
          },
        ],
        layout: {
          yaxis: Object.assign(
            {
              type: "log",
            },
            logTicks(
              Math.min(...records.flatMap((record) => record.y)),
              Math.max(...records.flatMap((record) => record.y)),
            ),
          ),
        },
        title,
        xTitle: context.tr("Test time ÷ required life", "Thời gian thử ÷ tuổi thọ yêu cầu"),
        yTitle: context.tr("Samples needed", "Số mẫu cần thử"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...records.map(
            (record) => `ax.plot(${callback(x)}, ${callback(record.y)}, label="${record.a} failures")`,
          ),
          `ax.plot(${callback([testTimeRequiredLife])}, ${callback([demoSizeResult])}, "ro")`,
          'ax.set_yscale("log")',
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("accfactor", {
    group: "spc",
    name: [
      "Acceleration factor calculator (Arrhenius / Peck / Coffin-Manson / power law)",
      "Tính hệ số gia tốc (Arrhenius / Peck / Coffin-Manson / luỹ thừa)",
    ],
    fn: "exp(Ea/k·(1/Tu − 1/Ts))",
    noData: true,
    controls: [
      sel("model", "Model", "Mô hình", [
        ["arr", "Arrhenius (temperature, °C)", "Arrhenius (nhiệt độ, °C)"],
        ["peck", "Peck (temperature °C and humidity %RH)", "Peck (nhiệt độ °C và độ ẩm %RH)"],
        ["cm", "Coffin-Manson (temperature swing ΔT)", "Coffin-Manson (biên độ nhiệt ΔT)"],
        ["pow", "Power law (load, voltage, vibration)", "Luỹ thừa (tải, điện áp, rung)"],
      ]),
      num("use", "Level in real use", "Mức khi dùng thật", 40),
      num("test", "Level in the test", "Mức khi thử", 85),
      num(
        "ea",
        "Activation energy Ea, eV (Arrhenius, Peck)",
        "Năng lượng hoạt hoá Ea, eV (Arrhenius, Peck)",
        0.7,
      ),
      num("n", "Exponent n (all but Arrhenius)", "Số mũ n (trừ Arrhenius)", 2.7),
      num("rhu", "Humidity in use, %RH (Peck)", "Độ ẩm khi dùng, %RH (Peck)", 60),
      num("rht", "Humidity in test, %RH (Peck)", "Độ ẩm khi thử, %RH (Peck)", 85),
      num("hours", "Test time (hours or cycles)", "Thời gian thử (giờ hoặc chu kỳ)", 1000),
    ],
    draw(context) {
      const model = context.v.model;
      const condition = model === "arr" || model === "peck";
      const levelRealUse = context.n("use");
      const levelTest = context.n("test");
      const settings = {
        ea: context.n("ea"),
        n: context.n("n"),
        rhUse: context.n("rhu"),
        rhTest: context.n("rht"),
      };
      const testTime = context.n("hours");
      if (
        levelRealUse === null ||
        levelTest === null ||
        !(testTime > 0) ||
        !(condition
          ? levelRealUse > -273.15 && levelTest > -273.15 && settings.ea > 0
          : levelRealUse > 0 && levelTest > 0) ||
        (model !== "arr" && !(settings.n > 0))
      ) {
        context.fail(
          "Check the levels, Ea, n and test time: Ea, n and time must be positive.",
          "Kiểm tra mức dùng, mức thử, Ea, n và thời gian: Ea, n và thời gian phải là số dương.",
        );
      }
      if (
        model === "peck" &&
        (!(settings.rhUse > 0) ||
          !(settings.rhUse <= 100) ||
          !(settings.rhTest > 0) ||
          !(settings.rhTest <= 100))
      ) {
        context.fail("Humidity must be between 0 and 100 %RH.", "Độ ẩm phải trong khoảng 0–100 %RH.");
      }
      const accelResult = Spc.accel(model, levelRealUse, levelTest, settings);
      const fmt = context.fmt;
      if (!Number.isFinite(accelResult) || !(accelResult > 0)) {
        context.fail("The result is too large; check the inputs.", "Kết quả quá lớn; hãy kiểm tra số nhập.");
      }
      context.stat("Acceleration factor AF", "Hệ số gia tốc AF", fmt(accelResult));
      context.stat(
        `${fmt(testTime)} in the test equals, in use`,
        `${fmt(testTime)} khi thử tương đương khi dùng`,
        fmt(testTime * accelResult),
      );
      if (condition) {
        context.stat(
          "If read as hours: years in use",
          "Nếu tính theo giờ: số năm khi dùng",
          fmt((testTime * accelResult) / 8760),
        );
      }
      if (accelResult < 1) {
        context.note(
          "AF is below 1: the test is milder than real use.",
          "AF nhỏ hơn 1: điều kiện thử nhẹ hơn khi dùng thật.",
        );
      }
      if (condition) {
        const accelResult = Spc.accel(
          model,
          levelRealUse,
          levelTest,
          Object.assign({}, settings, {
            ea: settings.ea * 0.9,
          }),
        );
        const modelAccel = Spc.accel(
          model,
          levelRealUse,
          levelTest,
          Object.assign({}, settings, {
            ea: settings.ea * 1.1,
          }),
        );
        context.stat(
          "AF if Ea is 10% lower / higher",
          "AF nếu Ea thấp hơn / cao hơn 10%",
          `${fmt(accelResult)} / ${fmt(modelAccel)}`,
        );
      }
      context.note(
        "Ea and n depend on the failure mechanism: take them from your own tests or a cited source. The default values are only examples. The factor holds only if the test causes the same failure as real use.",
        "Ea và n phụ thuộc cơ chế hỏng: hãy lấy từ thử nghiệm của bạn hoặc nguồn có trích dẫn. Giá trị điền sẵn chỉ là ví dụ. Hệ số chỉ đúng khi mẫu thử hỏng cùng cơ chế với khi dùng thật.",
      );
      const minimum = Math.min(levelRealUse, levelTest);
      const maximum = Math.max(levelRealUse, levelTest);
      const total = maximum + (maximum - minimum || Math.abs(minimum) * 0.2 || 1) * 0.25;
      const x = Array.from(
        {
          length: 60,
        },
        (item, index) => minimum + (index * (total - minimum)) / 59,
      );
      const accelResults = x.map((item) => Spc.accel(model, levelRealUse, item, settings));
      const title = `${
        {
          arr: "Arrhenius",
          peck: "Peck",
          cm: "Coffin-Manson",
          pow: context.tr("Power law", "Luỹ thừa"),
        }[model]
      }: AF = ${fmt(accelResult)}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x,
            y: accelResults,
            name: "AF",
          },
          {
            type: "scatter",
            mode: "markers",
            x: [levelTest],
            y: [accelResult],
            name: context.tr("This test", "Phép thử này"),
            marker: {
              size: 11,
              color: "#CF272D",
            },
          },
        ],
        layout: {
          yaxis: Object.assign(
            {
              type: "log",
            },
            logTicks(Math.min(...accelResults), Math.max(...accelResults)),
          ),
        },
        title,
        xTitle: condition
          ? context.tr("Test temperature (°C)", "Nhiệt độ thử (°C)")
          : model === "cm"
            ? context.tr("Temperature swing in the test ΔT", "Biên độ nhiệt khi thử ΔT")
            : context.tr("Test level", "Mức thử"),
        yTitle: context.tr("Acceleration factor", "Hệ số gia tốc"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x)}, ${callback(accelResults)})`,
          `ax.plot(${callback([levelTest])}, ${callback([accelResult])}, "ro")`,
          'ax.set_yscale("log")',
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("altplan", {
    group: "spc",
    name: [
      "Accelerated life test (Arrhenius / inverse power law)",
      "Thử tuổi thọ gia tốc (Arrhenius / luỹ thừa nghịch)",
    ],
    fn: "accelerated",
    controls: [
      col("c", "Life column (hours, cycles…)", "Cột tuổi thọ (giờ, chu kỳ…)"),
      col("x", "Stress column (temperature, load, voltage…)", "Cột ứng suất (nhiệt độ, tải, điện áp…)", {
        pick: 1,
      }),
      col(
        "s",
        "Status: 1 = failed, 0 = still running (optional)",
        "Trạng thái: 1 = đã hỏng, 0 = chưa hỏng (tuỳ chọn)",
        {
          pick: 2,
          optional: true,
        },
      ),
      sel("model", "Model", "Mô hình", [
        ["arr", "Arrhenius (temperature, °C)", "Arrhenius (nhiệt độ, °C)"],
        ["pow", "Inverse power law (load, voltage, pressure…)", "Luỹ thừa nghịch (tải, điện áp, áp suất…)"],
      ]),
      text("use", "Stress in real use", "Ứng suất khi sử dụng thật", ""),
      sel("dist", "Life distribution", "Phân bố tuổi thọ", [
        ["wbl", "Weibull", "Weibull"],
        ["ln", "Lognormal", "Lognormal"],
      ]),
    ],
    draw(context) {
      const lifeValues = context.num(context.v.c);
      const stressValues = context.num(context.v.x);
      const condition2 =
        Number(context.v.s) >= 0 && context.v.s !== context.v.c && context.v.s !== context.v.x;
      const statusValues = condition2 ? context.num(context.v.s) : null;
      if (context.v.x === context.v.c) {
        context.fail(
          "Life and stress must be two different columns.",
          "Cột tuổi thọ và cột ứng suất phải khác nhau.",
        );
      }
      const conditions2 = lifeValues.map(
        (lifeValue, index) =>
          lifeValue !== null && stressValues[index] !== null && (!condition2 || statusValues[index] !== null),
      );
      const validLifeValues = lifeValues.filter((lifeValue, index) => conditions2[index]);
      const validStressValues = stressValues.filter((stressValue, index) => conditions2[index]);
      const validStatusValues = condition2
        ? statusValues.filter((statusValue, index) => conditions2[index])
        : null;
      if (
        validStatusValues &&
        validStatusValues.some((validStatusValue) => validStatusValue !== 0 && validStatusValue !== 1)
      ) {
        context.fail(
          "The status column may only hold 1 (failed) or 0 (still running).",
          "Cột trạng thái chỉ được chứa 1 (đã hỏng) hoặc 0 (chưa hỏng).",
        );
      }
      const conditions = validStatusValues
        ? validStatusValues.map((validStatusValue) => validStatusValue === 1)
        : validLifeValues.map(() => true);
      const condition = context.v.model !== "pow";
      const isValidStress = (value) => (condition ? value > -273.15 : value > 0);
      const stressTerm = (value) => (condition ? 11604.518 / (value + 273.15) : Math.log(value));
      if (!validStressValues.every(isValidStress)) {
        context.fail(
          condition ? "Temperatures must be above −273.15 °C." : "Stress values must be positive.",
          condition ? "Nhiệt độ phải lớn hơn −273,15 °C." : "Ứng suất phải là số dương.",
        );
      }
      const sortedItems = [...new Set(validStressValues)].sort((first, second) => first - second);
      if (sortedItems.length > 20) {
        context.fail(
          "Too many stress levels (more than 20); test a few fixed levels.",
          "Quá nhiều mức ứng suất (hơn 20); hãy thử ở vài mức cố định.",
        );
      }
      const condition3 = context.v.dist === "ln";
      const lognormalResult = condition3
        ? Spc.lognormal(validLifeValues, conditions, validStressValues.map(stressTerm))
        : Spc.alt(validLifeValues, validStressValues.map(stressTerm), conditions);
      if (!lognormalResult) {
        context.fail(
          "Needs positive life values, at least 3 failures and failures at 2 or more stress levels.",
          "Cần tuổi thọ dương, ít nhất 3 mẫu hỏng và có mẫu hỏng ở từ 2 mức ứng suất trở lên.",
        );
      }
      const fmt = context.fmt;
      const lifeWithInterval = (estimate, interval) =>
        `${fmt(estimate)}  (95%: ${fmt(interval[0])} … ${fmt(interval[1])})`;
      if (condition3) {
        context.stat(
          "Common σ of ln(life)",
          "σ chung của ln(tuổi thọ)",
          lifeWithInterval(lognormalResult.sigma, lognormalResult.sigmaRange),
        );
      } else {
        context.stat(
          "Common shape β",
          "Hệ số hình dạng β (chung)",
          lifeWithInterval(lognormalResult.beta, lognormalResult.betaRange),
        );
      }
      if (condition) {
        context.stat(
          "Activation energy Ea (eV)",
          "Năng lượng hoạt hoá Ea (eV)",
          lifeWithInterval(lognormalResult.slope, lognormalResult.slopeRange),
        );
      } else {
        context.stat(
          "Power exponent n (life ∝ 1/stressⁿ)",
          "Số mũ n (tuổi thọ ∝ 1/ứng suấtⁿ)",
          lifeWithInterval(-lognormalResult.slope, [
            -lognormalResult.slopeRange[1],
            -lognormalResult.slopeRange[0],
          ]),
        );
      }
      const text = String(context.v.use).trim();
      const number = Number(text.replace(",", "."));
      if (!!text && (!Number.isFinite(number) || !isValidStress(number))) {
        context.fail("Check the use stress value.", "Kiểm tra lại ứng suất sử dụng.");
      }
      if (text) {
        const lifeAtResult = lognormalResult.lifeAt(stressTerm(number), 0.1);
        const lifeAtResult2 = lognormalResult.lifeAt(stressTerm(number), 0.5);
        context.stat(
          `B10 life at use ${fmt(number)}`,
          `Tuổi thọ B10 ở mức sử dụng ${fmt(number)}`,
          lifeWithInterval(lifeAtResult.life, lifeAtResult.range),
        );
        context.stat(
          `B50 life at use ${fmt(number)}`,
          `Tuổi thọ B50 ở mức sử dụng ${fmt(number)}`,
          lifeWithInterval(lifeAtResult2.life, lifeAtResult2.range),
        );
        const lastItem = sortedItems[sortedItems.length - 1];
        context.stat(
          `Acceleration factor at ${fmt(lastItem)}`,
          `Hệ số gia tốc ở mức ${fmt(lastItem)}`,
          fmt(Math.exp(lognormalResult.slope * (stressTerm(number) - stressTerm(lastItem)))),
        );
        if (number < sortedItems[0]) {
          context.note(
            "The use stress is below every tested level: this is an extrapolation and assumes the same failure mechanism.",
            "Mức sử dụng thấp hơn mọi mức đã thử: đây là ngoại suy, giả định cơ chế hỏng không đổi.",
          );
        }
      } else {
        context.note(
          "Enter the stress in real use to get life there and the acceleration factor.",
          "Nhập ứng suất khi sử dụng thật để có tuổi thọ ở mức đó và hệ số gia tốc.",
        );
      }
      context.stat(
        "N / failed / still running",
        "N / đã hỏng / chưa hỏng",
        `${lognormalResult.n} / ${lognormalResult.r} / ${lognormalResult.n - lognormalResult.r}`,
      );
      if (!condition2) {
        context.note(
          "No status column chosen: every row is counted as a failure. If some samples were still running, choose it.",
          "Chưa chọn cột trạng thái: mọi dòng được tính là đã hỏng. Nếu có mẫu chưa hỏng, hãy chọn cột này.",
        );
      }
      const mapped = sortedItems.map((sortedItem) => {
        const kept = validLifeValues.filter(
          (validLifeValue, index) => validStressValues[index] === sortedItem,
        );
        const validConditions = conditions.filter(
          (condition, index) => validStressValues[index] === sortedItem,
        );
        if (condition3) {
          const lognormalResult = Spc.lognormal(kept, validConditions, null);
          return lognormalResult && lognormalResult.logLik;
        }
        const weibullResult = Spc.weibull(kept, validConditions);
        return (
          weibullResult &&
          kept.reduce((total, value, index) => {
            const product = weibullResult.beta * Math.log(value / weibullResult.eta);
            return (
              total +
              (validConditions[index] ? Math.log(weibullResult.beta / value) + product : 0) -
              Math.exp(product)
            );
          }, 0)
        );
      });
      const difference = sortedItems.length * 2 - 3;
      if (mapped.every((value) => value !== null) && difference > 0) {
        const chiSqTailResult = Spc.chiSqTail(
          (mapped.reduce((total, value) => total + value, 0) - lognormalResult.logLik) * 2,
          difference,
        );
        context.stat(
          "Model fit, likelihood-ratio p",
          "Độ phù hợp mô hình, p (tỉ số hợp lý)",
          chiSqTailResult < 0.001 ? "< 0.001" : chiSqTailResult.toFixed(3),
        );
        if (chiSqTailResult < 0.05) {
          context.note(
            "p < 0.05: a common shape with this stress model does not fit well. The failure mechanism may change between levels.",
            "p < 0,05: mô hình dùng chung hệ số hình dạng không khớp dữ liệu. Cơ chế hỏng có thể đã đổi giữa các mức.",
          );
        }
      }
      const minimum = text ? Math.min(number, sortedItems[0]) : sortedItems[0];
      const maximum = text
        ? Math.max(number, sortedItems[sortedItems.length - 1])
        : sortedItems[sortedItems.length - 1];
      const x = Array.from(
        {
          length: 60,
        },
        (item, index) =>
          condition
            ? minimum + (index * (maximum - minimum)) / 59
            : minimum * Math.pow(maximum / minimum, index / 59),
      );
      const lifeLine = (value) => x.map((item) => lognormalResult.lifeAt(stressTerm(item), value).life);
      const x2 = validStressValues.filter((validStressValue, index) => conditions[index]);
      const y2 = validLifeValues.filter((validLifeValue, index) => conditions[index]);
      const x3 = validStressValues.filter((validStressValue, index) => !conditions[index]);
      const y = validLifeValues.filter((validLifeValue, index) => !conditions[index]);
      const items = [...validLifeValues, ...lifeLine(0.1), ...lifeLine(0.5)];
      const title = `${condition ? "Arrhenius" : context.tr("Inverse power law", "Luỹ thừa nghịch")}: ${context.head[context.v.c]} – ${context.head[context.v.x]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: x2,
            y: y2,
            name: context.tr("Failures", "Mẫu hỏng"),
          },
          ...(y.length
            ? [
                {
                  type: "scatter",
                  mode: "markers",
                  x: x3,
                  y,
                  name: context.tr("Still running", "Chưa hỏng"),
                  marker: {
                    symbol: "triangle-up-open",
                    size: 9,
                    color: "#666666",
                  },
                },
              ]
            : []),
          {
            type: "scatter",
            mode: "lines",
            x,
            y: lifeLine(0.5),
            name: "B50",
            line: {
              color: "#CF272D",
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x,
            y: lifeLine(0.1),
            name: "B10",
            line: {
              color: "#F57000",
              dash: "dash",
            },
          },
        ],
        layout: {
          xaxis: condition
            ? {}
            : Object.assign(
                {
                  type: "log",
                },
                logTicks(minimum, maximum),
              ),
          yaxis: Object.assign(
            {
              type: "log",
            },
            logTicks(Math.min(...items), Math.max(...items)),
          ),
        },
        title,
        xTitle: context.head[context.v.x],
        yTitle: context.head[context.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x2)}, ${callback(y2)}, "o")`,
          ...(y.length ? [`ax.plot(${callback(x3)}, ${callback(y)}, "^", mfc="none")`] : []),
          `ax.plot(${callback(x)}, ${callback(lifeLine(0.5))}, label="B50")`,
          `ax.plot(${callback(x)}, ${callback(lifeLine(0.1))}, "--", label="B10")`,
          ...(condition ? [] : ['ax.set_xscale("log")']),
          'ax.set_yscale("log")',
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("sprtplan", {
    group: "spc",
    name: [
      "Sequential probability ratio test, SPRT (pass/fail)",
      "Kiểm định tuần tự theo tỉ số xác suất, SPRT (đạt/hỏng)",
    ],
    fn: "sequential probability ratio test",
    noData: true,
    controls: [
      num("r0", "Good reliability % (should be accepted)", "Độ tin cậy tốt % (nên được chấp nhận)", 99),
      num("r1", "Poor reliability % (should be rejected)", "Độ tin cậy kém % (phải bị loại)", 90),
      num("a", "Producer's risk α %", "Rủi ro nhà sản xuất α %", 5),
      num("b", "Consumer's risk β %", "Rủi ro người tiêu dùng β %", 10),
      text(
        "seq",
        "Results in test order: 0 = pass, 1 = fail (e.g. 0 0 1 0)",
        "Kết quả theo thứ tự thử: 0 = đạt, 1 = hỏng (vd 0 0 1 0)",
        "",
      ),
    ],
    draw(context) {
      const goodReliabilityRatio = context.n("r0") / 100;
      const ratio = context.n("r1") / 100;
      const producerSRiskRatio = context.n("a") / 100;
      const consumerSRiskRatio = context.n("b") / 100;
      const sprtResult = Spc.sprt(
        1 - goodReliabilityRatio,
        1 - ratio,
        producerSRiskRatio,
        consumerSRiskRatio,
      );
      if (!sprtResult) {
        context.fail(
          "Needs 100 > good reliability > poor reliability > 0, and α, β between 0 and 50.",
          "Cần 100 > độ tin cậy tốt > độ tin cậy kém > 0; α, β trong khoảng 0–50.",
        );
      }
      if (sprtResult.firstAccept > 100000) {
        context.fail(
          "This plan needs over 100 000 samples; widen the gap between the two reliabilities.",
          "Phương án này cần hơn 100 000 mẫu; hãy nới khoảng cách giữa hai mức độ tin cậy.",
        );
      }
      const text = String(context.v.seq).trim();
      if (text && !/^[01\s,;]+$/.test(text)) {
        context.fail("Results may only hold 0 and 1.", "Kết quả chỉ được gồm 0 và 1.");
      }
      const mapped = (text.match(/[01]/g) || []).map(Number);
      const runResult = sprtResult.run(mapped);
      const fmt = context.fmt;
      const lineEquation = (intercept) => `${fmt(intercept)} + ${fmt(sprtResult.s)} × n`;
      context.stat("Accept if failures ≤", "Chấp nhận nếu số hỏng ≤", lineEquation(sprtResult.hAcc));
      context.stat("Reject if failures ≥", "Loại nếu số hỏng ≥", lineEquation(sprtResult.hRej));
      context.stat(
        "Earliest accept (no failures)",
        "Sớm nhất được chấp nhận (không hỏng)",
        context.tr(`${sprtResult.firstAccept} samples`, `${sprtResult.firstAccept} mẫu`),
      );
      const exactResult = sprtResult.firstAccept <= 5000 ? sprtResult.exact(1 - goodReliabilityRatio) : null;
      const exactResult2 = exactResult && sprtResult.exact(1 - ratio);
      if (exactResult && exactResult2) {
        context.stat(
          "Average samples, good / poor product",
          "Số mẫu trung bình, hàng tốt / hàng kém",
          `${fmt(exactResult.asn)} / ${fmt(exactResult2.asn)}`,
        );
        context.stat(
          "Actual risks α / β",
          "Rủi ro thực tế α / β",
          `${((1 - exactResult.accept) * 100).toFixed(1)}% / ${(exactResult2.accept * 100).toFixed(1)}%`,
        );
      }
      const demoSizeResult = Spc.demoSize(ratio, 1 - consumerSRiskRatio, 0, 1, 2);
      if (demoSizeResult) {
        context.stat(
          "For comparison: fixed zero-failure plan",
          "So sánh: phương án cỡ mẫu cố định, không hỏng",
          context.tr(`${demoSizeResult} samples`, `${demoSizeResult} mẫu`),
        );
      }
      if (mapped.length) {
        context.stat("Tested / failed", "Đã thử / hỏng", `${runResult.n} / ${runResult.d}`);
        context.stat(
          "Decision",
          "Quyết định",
          runResult.verdict === "accept"
            ? context.tr("ACCEPT, stop testing", "CHẤP NHẬN, dừng thử")
            : runResult.verdict === "reject"
              ? context.tr("REJECT, stop testing", "LOẠI, dừng thử")
              : context.tr("Continue testing", "Thử tiếp"),
        );
        if (runResult.n < mapped.length) {
          context.note(
            `The decision was reached at sample ${runResult.n}; later results are not counted.`,
            `Đã có quyết định ở mẫu thứ ${runResult.n}; các kết quả sau không tính.`,
          );
        }
      }
      context.note(
        "For pass/fail results of single samples (binomial). For tests judged by running time and failures (MTBF), use a time-based plan instead.",
        "Dành cho thử từng mẫu, kết quả đạt / hỏng (nhị thức). Thử theo giờ chạy và số lần hỏng (MTBF) thì cần phương án tính theo thời gian.",
      );
      context.note(
        "Wald limits give α and β approximately. This plan has no forced stop; cutting the test short changes both risks.",
        "Giới hạn Wald cho α, β gần đúng. Phương án này không có điểm cắt; tự dừng sớm sẽ làm đổi cả hai rủi ro.",
      );
      const x = [0, Math.max(Math.ceil(sprtResult.firstAccept * 1.6), runResult.n + 5, 10)];
      const totals2 = x.map((value) => sprtResult.hAcc + sprtResult.s * value);
      const totals = x.map((value) => sprtResult.hRej + sprtResult.s * value);
      const x2 = [0, ...runResult.path.map((item, index) => index + 1)];
      const y = [0, ...runResult.path];
      const title = `SPRT: R ${context.n("r0")}% / ${context.n("r1")}%`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x,
            y: totals,
            name: context.tr("Reject line", "Đường loại"),
            line: {
              color: "#CF272D",
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x,
            y: totals2,
            name: context.tr("Accept line", "Đường chấp nhận"),
            line: {
              color: "#15803D",
            },
          },
          {
            type: "scatter",
            mode: mapped.length ? "lines+markers" : "markers",
            x: x2,
            y,
            name: context.tr("Your results", "Kết quả của bạn"),
            line: {
              color: "#2F6CB6",
              shape: "hv",
            },
          },
        ],
        layout: {
          yaxis: {
            range: [-0.5, Math.max(totals[1], runResult.d) + 0.5],
          },
        },
        title,
        xTitle: context.tr("Samples tested", "Số mẫu đã thử"),
        yTitle: context.tr("Cumulative failures", "Số hỏng cộng dồn"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(x)}, ${callback(totals)}, "r")`,
          `ax.plot(${callback(x)}, ${callback(totals2)}, "g")`,
          `ax.step(${callback(x2)}, ${callback(y)}, where="post", marker="o")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  const parseNumber = (cell) => {
    const text = String(cell).trim().replace(",", ".");
    if (text === "") {
      return null;
    } else {
      return Number(text);
    }
  };
  const meanAndDeviation = (values) => {
    const mean = values.reduce((total, value) => total + value, 0) / values.length;
    return {
      m: mean,
      s: Math.sqrt(values.reduce((total, value) => total + (value - mean) ** 2, 0) / (values.length - 1)),
    };
  };
  Extra.add("cmk", {
    group: "spc",
    name: ["Machine capability (Cm / Cmk)", "Năng lực máy (Cm / Cmk)"],
    fn: "cm cmk",
    controls: [
      col("c", "Measurement column (consecutive parts)", "Cột số đo (chi tiết làm liên tiếp)"),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      num("need", "Required Cmk", "Cmk yêu cầu", 1.67),
    ],
    draw(context) {
      const x = context.num(context.v.c).filter((measurementValue) => measurementValue !== null);
      const expectedOutOfLimits = parseNumber(context.v.lsl);
      const expectedOutOfLimits2 = parseNumber(context.v.usl);
      const requiredCmk = context.n("need");
      if (expectedOutOfLimits === null && expectedOutOfLimits2 === null) {
        context.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (expectedOutOfLimits !== null && !Number.isFinite(expectedOutOfLimits)) ||
        (expectedOutOfLimits2 !== null && !Number.isFinite(expectedOutOfLimits2)) ||
        (expectedOutOfLimits !== null &&
          expectedOutOfLimits2 !== null &&
          expectedOutOfLimits >= expectedOutOfLimits2)
      ) {
        context.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      if (x.length < 10) {
        context.fail("Needs at least 10 values (50 is usual).", "Cần ít nhất 10 số đo (thường dùng 50).");
      }
      const { m: mean, s: deviation } = meanAndDeviation(x);
      if (!(deviation > 0)) {
        context.fail("All values are equal.", "Mọi số đo bằng nhau.");
      }
      const ratio =
        expectedOutOfLimits !== null && expectedOutOfLimits2 !== null
          ? (expectedOutOfLimits2 - expectedOutOfLimits) / (deviation * 6)
          : null;
      const minimum = Math.min(
        expectedOutOfLimits2 === null ? Infinity : (expectedOutOfLimits2 - mean) / (deviation * 3),
        expectedOutOfLimits === null ? Infinity : (mean - expectedOutOfLimits) / (deviation * 3),
      );
      const fmt = context.fmt;
      const cpkIntervalResult = Spc.cpkInterval(minimum, x.length);
      if (ratio !== null) {
        context.stat("Cm", "Cm", fmt(ratio));
      }
      context.stat(
        "Cmk",
        "Cmk",
        `${fmt(minimum)}  (95%: ${fmt(cpkIntervalResult[0])} … ${fmt(cpkIntervalResult[1])})`,
      );
      context.stat(
        "Mean / standard deviation",
        "Trung bình / độ lệch chuẩn",
        `${fmt(mean)} / ${fmt(deviation)}`,
      );
      context.stat("N", "N", String(x.length));
      context.stat(
        "Expected out of limits (ppm)",
        "Ngoài giới hạn dự kiến (ppm)",
        fmt(Spc.ppm(mean, deviation, expectedOutOfLimits, expectedOutOfLimits2)),
      );
      context.stat(
        "Conclusion",
        "Kết luận",
        minimum >= requiredCmk
          ? context.tr(`Cmk ≥ ${requiredCmk}: machine capable`, `Cmk ≥ ${requiredCmk}: máy đạt năng lực`)
          : context.tr(`Cmk < ${requiredCmk}: not capable`, `Cmk < ${requiredCmk}: chưa đạt`),
      );
      const coarseResult = Spc.coarse(x, expectedOutOfLimits, expectedOutOfLimits2);
      if (coarseResult) {
        context.note(...coarseResult);
      }
      context.note(
        "Cm/Cmk is the usual factory name; ISO 22514-3 calls these indices Pm/Pmk.",
        "Cm/Cmk là tên quen dùng ở nhà máy; ISO 22514-3 gọi các chỉ số này là Pm/Pmk.",
      );
      if (x.length < 50) {
        context.note(
          "Fewer than 50 parts: the estimate is wide; see the interval.",
          "Dưới 50 chi tiết: ước lượng còn rộng, hãy xem khoảng tin cậy.",
        );
      }
      const normality = Spc.andersonDarling(x);
      if (normality && normality.p < 0.05) {
        context.note(
          "The data do not look normal (Anderson-Darling p < 0.05); Cm/Cmk may mislead.",
          "Dữ liệu không giống phân bố chuẩn (Anderson-Darling p < 0,05); Cm/Cmk có thể sai lệch.",
        );
      }
      const ratio2 =
        x.slice(1).reduce((total, value, index) => total + Math.abs(value - x[index]), 0) / (x.length - 1);
      const validXCount = x.filter(
        (value, index) =>
          Math.abs(value - mean) > (ratio2 * 3) / 1.128 ||
          (index && Math.abs(value - x[index - 1]) > ratio2 * 3.267),
      ).length;
      if (validXCount) {
        context.note(
          `${validXCount} of ${x.length} points are outside the I-MR control limits (data taken in time order): the machine was not stable during the run. Find the cause before using Cm/Cmk.`,
          `${validXCount} trên ${x.length} điểm nằm ngoài giới hạn kiểm soát I-MR (coi dữ liệu theo thứ tự thời gian): máy chưa ổn định trong lúc chạy mẫu. Tìm nguyên nhân trước khi dùng Cm/Cmk.`,
        );
      }
      const minimum2 = Math.min(
        mean - deviation * 4,
        ...x,
        expectedOutOfLimits === null ? mean : expectedOutOfLimits,
      );
      const maximum = Math.max(
        mean + deviation * 4,
        ...x,
        expectedOutOfLimits2 === null ? mean : expectedOutOfLimits2,
      );
      const settingsX = Array.from(
        {
          length: 120,
        },
        (item, index) => minimum2 + (index * (maximum - minimum2)) / 119,
      );
      const ratios = settingsX.map(
        (value) => Math.exp(((value - mean) / deviation) ** 2 * -0.5) / (deviation * Math.sqrt(Math.PI * 2)),
      );
      const validItems = [
        ["LSL", expectedOutOfLimits],
        ["USL", expectedOutOfLimits2],
      ].filter((item) => item[1] !== null);
      const title = `Cm/Cmk: ${context.head[context.v.c]}`;
      return {
        traces: [
          {
            type: "histogram",
            x,
            histnorm: "probability density",
            name: context.tr("Data", "Dữ liệu"),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: settingsX,
            y: ratios,
            name: context.tr("Normal curve", "Đường chuẩn"),
            line: {
              color: "#CF272D",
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
              color: "#CF272D",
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
          })),
        },
        title,
        xTitle: context.head[context.v.c],
        yTitle: context.tr("Density", "Mật độ"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${callback(x)}, bins="auto", density=True)`,
          `ax.plot(${callback(settingsX)}, ${callback(ratios)}, color="red")`,
          ...validItems.map((validItem) => `ax.axvline(${validItem[1]}, color="red", ls="--")`),
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  Extra.add("gagetype1", {
    group: "spc",
    name: ["Gage study Type 1 (Cg / Cgk)", "Nghiên cứu thiết bị đo Type 1 (Cg / Cgk)"],
    fn: "cg cgk bias",
    controls: [
      col("c", "Repeated readings of one reference part", "Cột số đo lặp trên 1 mẫu chuẩn"),
      text("ref", "Reference value", "Giá trị chuẩn của mẫu", ""),
      text("tol", "Tolerance (USL − LSL)", "Dung sai (USL − LSL)", ""),
      num("k", "Part of tolerance used K %", "Phần dung sai dùng K %", 20),
      sel("sv", "Gage spread", "Độ rộng thiết bị", [
        ["6", "6 × s", "6 × s"],
        ["4", "4 × s", "4 × s"],
      ]),
      num("need", "Required Cg and Cgk", "Cg, Cgk yêu cầu", 1.33),
      text("res", "Gage resolution (optional)", "Độ phân giải thiết bị (tuỳ chọn)", ""),
    ],
    draw(context) {
      const validNumbers = context.num(context.v.c).filter((number) => number !== null);
      const number = parseNumber(context.v.ref);
      const toleranceNumber = parseNumber(context.v.tol);
      const partToleranceUsedK = context.n("k");
      const number2 = String(context.v.sv).trim() === "" ? 6 : Number(String(context.v.sv).replace(",", "."));
      const requiredCgAndCgk = context.n("need");
      const gageResolutionNumber = parseNumber(context.v.res);
      if (!(number2 > 0)) {
        context.fail(
          "The study variation multiplier must be positive.",
          "Hệ số độ phân tán phải là số dương.",
        );
      }
      if (number === null || !Number.isFinite(number)) {
        context.fail("Enter the reference value of the master part.", "Hãy nhập giá trị chuẩn của mẫu.");
      }
      if (toleranceNumber === null || !(toleranceNumber > 0)) {
        context.fail("Enter the tolerance (a positive number).", "Hãy nhập dung sai (số dương).");
      }
      if (!(partToleranceUsedK > 0) || !(partToleranceUsedK <= 100)) {
        context.fail("K must be between 0 and 100.", "K phải trong khoảng 0–100.");
      }
      if (validNumbers.length < 10) {
        context.fail(
          "Needs at least 10 readings (25 to 50 is usual).",
          "Cần ít nhất 10 lần đo (thường 25 đến 50).",
        );
      }
      const { m: mean, s: deviation } = meanAndDeviation(validNumbers);
      if (!(deviation > 0)) {
        context.fail(
          "All readings are equal: the gage resolution is too coarse for this study.",
          "Mọi lần đo bằng nhau: độ phân giải thiết bị quá thô cho phép thử này.",
        );
      }
      const bias = mean - number;
      const varRepeatability = ((partToleranceUsedK / 100) * toleranceNumber) / (number2 * deviation);
      const cgk =
        ((partToleranceUsedK / 200) * toleranceNumber - Math.abs(bias)) / ((number2 / 2) * deviation);
      const ttest1Result = Extra.stats.ttest1(validNumbers, number, "two", 0.95);
      const fmt = context.fmt;
      context.stat("Cg", "Cg", fmt(varRepeatability));
      context.stat("Cgk", "Cgk", fmt(cgk));
      context.stat(
        "Mean / standard deviation",
        "Trung bình / độ lệch chuẩn",
        `${fmt(mean)} / ${fmt(deviation)}`,
      );
      context.stat("Bias (mean − reference)", "Độ chệch (trung bình − chuẩn)", fmt(bias));
      context.stat(
        "t test of bias, p",
        "Kiểm định t độ chệch, p",
        ttest1Result.p < 0.001 ? "< 0.001" : ttest1Result.p.toFixed(3),
      );
      context.stat(
        "%Var repeatability / with bias",
        "%Var lặp lại / gồm độ chệch",
        `${fmt(partToleranceUsedK / varRepeatability)}% / ${cgk > 0 ? fmt(partToleranceUsedK / cgk) + "%" : "—"}`,
      );
      context.stat("N", "N", String(validNumbers.length));
      context.stat(
        "Conclusion",
        "Kết luận",
        varRepeatability >= requiredCgAndCgk && cgk >= requiredCgAndCgk
          ? validNumbers.length < 25
            ? context.tr(
                "Preliminary: reaches the requirement, but too few readings",
                "Sơ bộ: đạt mức yêu cầu nhưng còn ít lần đo",
              )
            : context.tr("Gage capable", "Thiết bị đo đạt")
          : varRepeatability >= requiredCgAndCgk
            ? context.tr(
                "Spread is fine, bias too large: calibrate",
                "Độ lặp lại đạt, độ chệch lớn: cần hiệu chuẩn",
              )
            : context.tr("Gage not capable", "Thiết bị đo chưa đạt"),
      );
      if (gageResolutionNumber !== null && gageResolutionNumber > toleranceNumber * 0.05 * 1.000000001) {
        context.note("Resolution is coarser than 5% of the tolerance.", "Độ phân giải thô hơn 5% dung sai.");
      }
      if (validNumbers.length < 50) {
        context.note(
          `${validNumbers.length} readings: the usual Type 1 study has 50 readings of one reference part.`,
          `${validNumbers.length} lần đo: Type 1 thường đo 50 lần trên một mẫu chuẩn.`,
        );
      }
      const totals = validNumbers.map((validNumber, index) => index + 1);
      const levelLine = (level) => ({
        type: "scatter",
        mode: "lines",
        x: [1, validNumbers.length],
        y: [level, level],
      });
      const product = (partToleranceUsedK / 200) * toleranceNumber;
      const title = `Type 1: ${context.head[context.v.c]} (Cg = ${fmt(varRepeatability)}, Cgk = ${fmt(cgk)})`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines+markers",
            x: totals,
            y: validNumbers,
            name: context.tr("Readings", "Số đo"),
          },
          Object.assign(levelLine(number), {
            name: context.tr("Reference", "Giá trị chuẩn"),
            line: {
              color: "#15803D",
            },
          }),
          Object.assign(levelLine(number + product), {
            name: context.tr(
              `Reference ± ${partToleranceUsedK / 2}% tolerance`,
              `Chuẩn ± ${partToleranceUsedK / 2}% dung sai`,
            ),
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          }),
          Object.assign(levelLine(number - product), {
            showlegend: false,
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          }),
        ],
        title,
        xTitle: context.tr("Reading number", "Lần đo"),
        yTitle: context.head[context.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${callback(totals)}, ${callback(validNumbers)}, "o-")`,
          `ax.axhline(${number}, color="#404040")`,
          `ax.axhline(${number + product}, color="#404040", ls="--")`,
          `ax.axhline(${number - product}, color="#404040", ls="--")`,
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
  const meanOf = (values) => values.reduce((total, value) => total + value, 0) / values.length;
  function readFactorData(context, values) {
    const numbers = context.num(context.v.y);
    const labels = values.map((value) => context.text(context.v[value]));
    const conditions = numbers.map(
      (number, index) => number !== null && labels.every((label) => label[index] !== ""),
    );
    const validNumbers = numbers.filter((number, index) => conditions[index]);
    const validLabels = labels.map((label) => label.filter((item, index) => conditions[index]));
    if (validNumbers.length < 2) {
      context.fail("No complete rows.", "Không có dòng đủ dữ liệu.");
    }
    const levels = validLabels.map((validLabel) =>
      [...new Set(validLabel)].sort((first, second) =>
        first.localeCompare(second, undefined, {
          numeric: true,
        }),
      ),
    );
    if (levels.some((level) => level.length < 2 || level.length > 12)) {
      context.fail("Each factor needs 2–12 levels.", "Mỗi yếu tố cần từ 2 đến 12 mức.");
    }
    levels.forEach((level, index) => {
      const keptCounts = level.map((value) => validLabels[index].filter((amount) => amount === value).length);
      const validLevel = level.filter((item, index) => keptCounts[index] === 1);
      if (validLevel.length && Math.max(...keptCounts) >= 3) {
        context.note(
          `Factor "${context.head[context.v[values[index]]]}": level ${validLevel.join(", ")} appears only once, check for a typing mistake.`,
          `Yếu tố "${context.head[context.v[values[index]]]}": mức ${validLevel.join(", ")} chỉ xuất hiện 1 lần, kiểm tra có gõ nhầm không.`,
        );
      }
    });
    return {
      y: validNumbers,
      f: validLabels,
      levels,
    };
  }
  const factorColumn = (key, letter, pick2, pick, optional) =>
    col(key, letter, pick2, {
      pick,
      optional,
      any: true,
    });
  function twoWayGauge(values2, values3, values, value = 0.05) {
    const items = [...new Set(values2)];
    const items2 = [...new Set(values3)];
    const cells = new Map();
    values.forEach((value, index) => {
      const text = `${values2[index]}\0${values3[index]}`;
      if (!cells.has(text)) {
        cells.set(text, []);
      }
      cells.get(text).push(value);
    });
    const itemCount = items.length;
    const itemCount2 = items2.length;
    const r = values.length / (itemCount * itemCount2);
    if (
      itemCount < 2 ||
      itemCount2 < 2 ||
      !Number.isInteger(r) ||
      r < 2 ||
      cells.size !== itemCount * itemCount2 ||
      [...cells.values()].some((item) => item.length !== r)
    ) {
      return null;
    }
    const meanOf = (values) => values.reduce((total, value) => total + value, 0) / values.length;
    const average = meanOf(values);
    const averages = items.map((item) => meanOf(values.filter((value, index) => values2[index] === item)));
    const averages2 = items2.map((item) => meanOf(values.filter((value, index) => values3[index] === item)));
    const product =
      itemCount2 * r * averages.reduce((total, average2) => total + (average2 - average) ** 2, 0);
    const product2 =
      itemCount * r * averages2.reduce((total, average2) => total + (average2 - average) ** 2, 0);
    let total2 = 0;
    let total = 0;
    for (const value of cells.values()) {
      const average2 = meanOf(value);
      total2 += r * (average2 - average) ** 2;
      total += value.reduce((total, value) => total + (value - average2) ** 2, 0);
    }
    const maximum = Math.max(0, total2 - product - product2);
    const msP = product / (itemCount - 1);
    const msO = product2 / (itemCount2 - 1);
    const msPO = maximum / ((itemCount - 1) * (itemCount2 - 1));
    const msE = total / (itemCount * itemCount2 * (r - 1));
    const product3 = (itemCount - 1) * (itemCount2 - 1);
    const product4 = itemCount * itemCount2 * (r - 1);
    const fTail = Extra.stats?.util?.fTail;
    const pInter = fTail && msE > 0 ? fTail(msPO / msE, product3, product4) : null;
    const pooled = pInter !== null && pInter > value;
    const ratio = pooled ? (maximum + total) / (product3 + product4) : msE;
    const ratio2 = pooled ? ratio : msPO;
    const repeat = ratio;
    const inter = pooled ? 0 : Math.max(0, (msPO - msE) / r);
    const oper = Math.max(0, (msO - ratio2) / (itemCount * r));
    const part = Math.max(0, (msP - ratio2) / (itemCount2 * r));
    const reprod = oper + inter;
    const grr = repeat + reprod;
    return {
      pInter,
      pooled,
      p: itemCount,
      o: itemCount2,
      r,
      P: items,
      O: items2,
      cells,
      msP,
      msO,
      msPO,
      msE,
      repeat,
      reprod,
      inter,
      oper,
      part,
      grr,
      total: grr + part,
      ndc: grr > 0 ? Math.max(1, Math.floor(Math.sqrt(part / grr) * 1.41)) : null,
    };
  }
  Extra.add("maineffects", {
    group: "spc",
    name: ["Main effects plot (DOE)", "Biểu đồ hiệu ứng chính (DOE)"],
    fn: "main",
    controls: [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      factorColumn("a", "Factor A", "Yếu tố A", 0),
      factorColumn("b", "Factor B (optional)", "Yếu tố B (tuỳ chọn)", 1, true),
      factorColumn("c", "Factor C (optional)", "Yếu tố C (tuỳ chọn)", 2, true),
    ],
    draw(context) {
      const validItems = ["a", "b", "c"].filter((item) => context.v[item] >= 0);
      const factorData = readFactorData(context, validItems);
      const average = meanOf(factorData.y);
      const validItemCount = validItems.length;
      const traces = [];
      const layout = {};
      const items = [
        `fig, axes = plt.subplots(1, ${validItemCount}, figsize=(${validItemCount * 4}, 5), sharey=True, squeeze=False)`,
      ];
      validItems.forEach((validItem, index) => {
        const averages = factorData.levels[index].map((value) =>
          meanOf(factorData.y.filter((item, position) => factorData.f[index][position] === value)),
        );
        const headEntry = context.head[context.v[validItem]];
        const text = index ? String(index + 1) : "";
        traces.push({
          type: "scatter",
          mode: "lines+markers",
          x: factorData.levels[index].map(context.safe),
          y: averages,
          xaxis: "x" + text,
          name: headEntry,
          line: {
            color: "#2F6CB6",
          },
        });
        layout["xaxis" + text] = {
          domain: [index / validItemCount + 0.02, (index + 1) / validItemCount - 0.02],
          type: "category",
          title: {
            text: context.safe(headEntry),
          },
          anchor: "y",
        };
        context.stat(
          `Effect range: ${headEntry}`,
          `Độ chênh hiệu ứng: ${headEntry}`,
          context.fmt(Math.max(...averages) - Math.min(...averages)),
        );
        items.push(
          `axes[0][${index}].plot(${callback(factorData.levels[index])}, ${callback(averages)}, "o-")`,
          `axes[0][${index}].axhline(${average}, color="gray", ls=":")`,
          `axes[0][${index}].set_xlabel(${callback(headEntry)})`,
        );
      });
      layout.shapes = [
        {
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: average,
          y1: average,
          line: {
            color: "#666666",
            dash: "dot",
            width: 1,
          },
        },
      ];
      context.note(
        "Means only; significance needs ANOVA.",
        "Chỉ là trung bình; muốn biết có ý nghĩa hay không phải làm ANOVA.",
      );
      return {
        traces,
        layout,
        legend: false,
        title: `Main effects: ${context.head[context.v.y]}`,
        yTitle: context.tr("Mean", "Trung bình"),
        py: items,
      };
    },
  });
  Extra.add("interaction", {
    group: "spc",
    name: ["Interaction plot (DOE)", "Biểu đồ tương tác (DOE)"],
    fn: "interaction",
    controls: [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      factorColumn("a", "Factor on X axis", "Yếu tố trên trục X", 0),
      factorColumn("b", "Factor as lines", "Yếu tố tách đường", 1),
    ],
    draw(context) {
      const factorData = readFactorData(context, ["a", "b"]);
      const traces = factorData.levels[1].map((value) => ({
        type: "scatter",
        mode: "lines+markers",
        name: `${context.head[context.v.b]} = ${value}`,
        x: factorData.levels[0].map(context.safe),
        y: factorData.levels[0].map((amount) => {
          const validY = factorData.y.filter(
            (item, index) => factorData.f[0][index] === amount && factorData.f[1][index] === value,
          );
          if (validY.length) {
            return meanOf(validY);
          } else {
            return null;
          }
        }),
      }));
      context.note(
        "Lines that are not parallel suggest an interaction (confirm with ANOVA).",
        "Các đường không song song gợi ý có tương tác (xác nhận bằng ANOVA).",
      );
      return {
        traces,
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title: `Interaction: ${context.head[context.v.y]}`,
        xTitle: context.head[context.v.a],
        yTitle: context.tr("Mean", "Trung bình"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map(
            (trace) =>
              `ax.plot(${callback(trace.x)}, ${callback(trace.y)}, "o-", label=${callback(trace.name)})`,
          ),
          "ax.legend()",
        ],
      };
    },
  });
  Extra.gage = twoWayGauge;
  Extra.add("gage", {
    group: "spc",
    name: ["Gage R&R (crossed, ANOVA)", "Gage R&R (chéo, ANOVA)"],
    fn: "gage / grr",
    controls: [
      col("part", "Part column", "Cột chi tiết", {
        pick: 0,
        any: true,
      }),
      col("op", "Operator column", "Cột người đo", {
        pick: 1,
        any: true,
      }),
      col("y", "Measurement column", "Cột giá trị đo", {
        pick: 2,
      }),
      num(
        "alpha",
        "Alpha to remove interaction (0.05 now; 0.25 in older books)",
        "Ngưỡng gộp tương tác (nay 0,05; sách cũ 0,25)",
        0.05,
      ),
      sel("design", "Study design", "Kiểu nghiên cứu", [
        ["crossed", "With operators (crossed)", "Có người đo (chéo)"],
        [
          "auto",
          "No operator effect (automatic gauge, Method 3)",
          "Không có người đo (máy đo tự động, phương pháp 3)",
        ],
      ]),
      text(
        "tol",
        "Tolerance USL − LSL (optional, gives %Tolerance)",
        "Dung sai USL − LSL (tuỳ chọn, để tính %Dung sai)",
        "",
      ),
    ],
    draw(context) {
      const alphaToRemoveInteraction = context.n("alpha") ?? 0.05;
      if (!(alphaToRemoveInteraction >= 0) || !(alphaToRemoveInteraction <= 1)) {
        context.fail("Alpha must be between 0 and 1.", "Ngưỡng alpha phải từ 0 đến 1.");
      }
      const measurementValues = context.num(context.v.y);
      const conditions = measurementValues.map((measurementValue) => measurementValue !== null);
      const keepRows = (values) => values.filter((value, index) => conditions[index]);
      const condition = context.v.design === "auto";
      const text = String(context.v.tol ?? "").trim();
      const number = text === "" ? null : Number(text.replace(",", "."));
      if (number !== null && !(number > 0)) {
        context.fail(
          "Tolerance must be a number above 0 (or left empty).",
          "Dung sai phải là số lớn hơn 0 (hoặc để trống).",
        );
      }
      const twoWayGaugeResult = condition
        ? (function (keepRowsResult2, keepRowsResult) {
            const items = [...new Set(keepRowsResult2)];
            const cells = new Map();
            keepRowsResult.forEach((item, index) => {
              const keepRowsEntry = keepRowsResult2[index];
              if (!cells.has(keepRowsEntry)) {
                cells.set(keepRowsEntry, []);
              }
              cells.get(keepRowsEntry).push(item);
            });
            const itemCount = items.length;
            const r = keepRowsResult.length / itemCount;
            if (
              itemCount < 2 ||
              !Number.isInteger(r) ||
              r < 2 ||
              [...cells.values()].some((item) => item.length !== r)
            ) {
              return null;
            }
            const meanOf = (values) => values.reduce((total, value) => total + value, 0) / values.length;
            const average = meanOf(keepRowsResult);
            let total = 0;
            let total2 = 0;
            for (const value of cells.values()) {
              const average2 = meanOf(value);
              total += r * (average2 - average) ** 2;
              total2 += value.reduce((total, value) => total + (value - average2) ** 2, 0);
            }
            const repeat = total2 / (itemCount * (r - 1));
            const part = Math.max(0, (total / (itemCount - 1) - repeat) / r);
            return {
              single: true,
              p: itemCount,
              o: 1,
              r,
              P: items,
              O: [""],
              cells,
              repeat,
              reprod: 0,
              part,
              grr: repeat,
              total: repeat + part,
              ndc: repeat > 0 ? Math.max(1, Math.floor(Math.sqrt(part / repeat) * 1.41)) : null,
            };
          })(keepRows(context.text(context.v.part)), keepRows(measurementValues))
        : twoWayGauge(
            keepRows(context.text(context.v.part)),
            keepRows(context.text(context.v.op)),
            keepRows(measurementValues),
            alphaToRemoveInteraction,
          );
      if (!twoWayGaugeResult && condition) {
        context.fail(
          "Needs at least 2 parts, each measured the same number (≥ 2) of times.",
          "Cần ít nhất 2 chi tiết, mỗi chi tiết đo cùng số lần (≥ 2).",
        );
      }
      if (!twoWayGaugeResult) {
        context.fail(
          "Needs a balanced study: at least 2 parts, 2 operators, and the same number (≥ 2) of repeats for every part × operator.",
          "Cần thiết kế cân bằng: ít nhất 2 chi tiết, 2 người đo, mỗi cặp chi tiết × người đo lặp cùng số lần (≥ 2).",
        );
      }
      const percentOfTotal = (variance) =>
        twoWayGaugeResult.total > 0
          ? (Math.sqrt(variance / twoWayGaugeResult.total) * 100).toFixed(1) + "%"
          : "—";
      if (!condition) {
        context.note(
          `Interaction pooling uses alpha = ${alphaToRemoveInteraction}; some conventions use 0.25. This value changes whether the part × operator term is kept.`,
          `Gộp tương tác dùng alpha = ${String(alphaToRemoveInteraction).replace(".", ",")}; một số quy ước dùng 0,25. Giá trị này ảnh hưởng việc giữ thành phần chi tiết × người đo.`,
        );
      }
      if (number !== null) {
        context.note(
          "%Tolerance uses a 6σ spread; older reports may use 5.15σ, which gives a smaller %. %StudyVar is the same either way.",
          "%Dung sai dùng độ trải 6σ; báo cáo cũ có thể dùng 5,15σ nên ra % nhỏ hơn. %StudyVar thì cách nào cũng như nhau.",
        );
      }
      for (const [text, text2, part] of [
        ["Total Gage R&R", "Gage R&R tổng", twoWayGaugeResult.grr],
        ["Repeatability", "Độ lặp lại", twoWayGaugeResult.repeat],
        ["Reproducibility", "Độ tái lập", twoWayGaugeResult.reprod],
        ["Part-to-part", "Giữa các chi tiết", twoWayGaugeResult.part],
      ]) {
        context.stat(
          text + " (%StudyVar)",
          text2 + " (%StudyVar)",
          `${percentOfTotal(part)}  (σ = ${context.fmt(Math.sqrt(part))})`,
        );
      }
      context.stat(
        "Distinct categories (ndc)",
        "Số nhóm phân biệt được (ndc)",
        twoWayGaugeResult.ndc === null ? "—" : String(twoWayGaugeResult.ndc),
      );
      if (number !== null) {
        for (const [text, text2, part] of [
          ["Total Gage R&R", "Gage R&R tổng", twoWayGaugeResult.grr],
          ["Repeatability", "Độ lặp lại", twoWayGaugeResult.repeat],
          ["Reproducibility", "Độ tái lập", twoWayGaugeResult.reprod],
        ]) {
          context.stat(
            text + " (%Tolerance, 6σ)",
            text2 + " (%Dung sai, 6σ)",
            ((Math.sqrt(part) * 600) / number).toFixed(2) + "%",
          );
        }
      }
      if (condition) {
        context.note(
          "No operator effect: repeatability is the only gauge variation (one-way ANOVA by part). Common guide: under 10 % good, 10–30 % conditional, over 30 % not capable.",
          "Không xét người đo: biến động của thiết bị chỉ còn độ lặp lại (ANOVA một yếu tố theo chi tiết). Mốc thường dùng: dưới 10 % tốt, 10–30 % có điều kiện, trên 30 % không đạt.",
        );
      } else {
        context.note(
          twoWayGaugeResult.pooled
            ? `Part × operator interaction p = ${twoWayGaugeResult.pInter.toFixed(3)} > ${alphaToRemoveInteraction}, so it is pooled into repeatability.`
            : "Part × operator interaction is kept in the model.",
          twoWayGaugeResult.pooled
            ? `Tương tác chi tiết × người đo có p = ${twoWayGaugeResult.pInter.toFixed(3)} > ${String(alphaToRemoveInteraction).replace(".", ",")} nên được gộp vào độ lặp lại.`
            : "Tương tác chi tiết × người đo được giữ trong mô hình.",
        );
      }
      const traces = twoWayGaugeResult.O.map((value) => ({
        type: "scatter",
        mode: "lines+markers",
        name: condition ? context.tr("Average", "Trung bình") : String(value),
        x: twoWayGaugeResult.P.map(context.safe),
        y: twoWayGaugeResult.P.map((amount) => {
          const entry = twoWayGaugeResult.cells.get(condition ? amount : `${amount}\0${value}`);
          return entry.reduce((total, value) => total + value, 0) / entry.length;
        }),
      }));
      const title = `Gage R&R: ${context.head[context.v.y]}`;
      return {
        traces,
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: context.head[context.v.part],
        yTitle: condition
          ? context.tr("Average per part", "Trung bình mỗi chi tiết")
          : context.tr("Average by operator", "Trung bình theo người đo"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map(
            (trace) =>
              `ax.plot(${callback(trace.x.map(String))}, ${callback(trace.y)}, "o-", label=${callback(trace.name)})`,
          ),
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      };
    },
  });
})();
