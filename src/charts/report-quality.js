/* One-page reports: monthly capability, shift release, gauge, inspectors, life test, training. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text, sel } = Extra;
  const sheetKit = Extra.sheetKit;
  const {
    conclude,
    trust,
    judge,
    sheet,
    HEAD,
    LANG,
    speak,
    today,
    limits,
    spec,
    cap,
    specLines,
    span,
    histogram,
    advice,
    places,
    pText,
    two,
    vs: callback,
    rgba,
    mean,
    sd: callback2,
    sum,
  } = sheetKit;
  const { NAVY, BLUE, TEAL, GREY, OK: ok, BAD, WARN, MUTED, LINE } = sheetKit.C;
  const toPython = Extra.py;
  const GROUP_COLORS = [BLUE, TEAL, "#F57000", "#80529A", "#E3769B", "#666666"];
  const unique = (values) => [...new Set(values)];
  const shortText = (text, limit) =>
    String(text).length > limit ? String(text).slice(0, limit - 1) + "…" : String(text);
  const parseNumber = (cell) => {
    const text = String(cell ?? "").trim();
    if (text === "") {
      return null;
    } else {
      return Number(text.replace(",", "."));
    }
  };
  const categoryAxis = (context, labels, limit = 12) => ({
    range: [-0.6, labels.length - 0.4],
    tickvals: labels.map((label, index) => index),
    ticktext: labels.map((label) => context.safe(shortText(label, limit))),
  });
  const reportFields = (context, say, fields) => [
    ...fields,
    [say("Prepared by", "Người lập"), context.v.who],
    [say("Report date", "Ngày lập"), today()],
  ];
  const finishSheet = (context, sheet, height, say, actions, actionTop, width, title) => {
    height = sheet.actions(height, say("Suggested actions", "Đề xuất hành động"), actions, actionTop);
    height = sheet.sign(
      height,
      ((say) => [say("Prepared", "Người lập"), say("Checked", "Kiểm tra"), say("Approved", "Phê duyệt")])(
        say,
      ),
    );
    actions.forEach((action, index) => context.stat(`Action ${index + 1}`, `Hành động ${index + 1}`, action));
    return sheet.done(height, width, title);
  };
  const headInputs = (...ids) => HEAD.filter((item) => ids.includes(item.id));
  function drawBox(report, axis, index, y, color, flag) {
    if (flag) {
      report.put(axis, {
        type: "scatter",
        mode: "markers",
        x: y.map((item, position) => index - 0.27 + ((((position * 7) % y.length) + 0.5) * 0.54) / y.length),
        y,
        marker: {
          size: 4,
          color: rgba(color, 0.4),
        },
        hoverinfo: "y",
      });
    }
    const [part, part2, part3] = [0.25, 0.5, 0.75].map((item) =>
      ((y, item) => {
        const sorted = y.slice().sort((first, second) => first - second);
        const product = (sorted.length - 1) * item;
        const lower = Math.floor(product);
        return sorted[lower] + (product - lower) * ((sorted[lower + 1] ?? sorted[lower]) - sorted[lower]);
      })(y, item),
    );
    report.put(axis, {
      type: "scatter",
      mode: "lines",
      x: [index, index],
      y: [Math.min(...y), Math.max(...y)],
      line: {
        color,
        width: 1.2,
      },
      hoverinfo: "skip",
    });
    report.put(axis, {
      type: "scatter",
      mode: "lines",
      fill: "toself",
      fillcolor: rgba(color, 0.25),
      x: [index - 0.3, index + 0.3, index + 0.3, index - 0.3, index - 0.3],
      y: [part, part, part3, part3, part],
      line: {
        color,
        width: 1.4,
      },
      hoverinfo: "skip",
    });
    report.put(axis, {
      type: "scatter",
      mode: "lines",
      x: [index - 0.3, index + 0.3],
      y: [part2, part2],
      line: {
        color,
        width: 2.4,
      },
      hoverinfo: "skip",
    });
  }
  Extra.add("procreport", {
    group: "spc",
    name: ["Monthly process capability report: Cpk, Ppk", "Báo cáo năng lực quá trình theo tháng: Cpk, Ppk"],
    fn: "monthly capability report cpk ppk",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thời gian)", {
        pick: 2,
      }),
      col("g", "Month / period column, optional", "Cột tháng / kỳ, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      num("n", "Subgroup size (1 = single values)", "Cỡ nhóm con (1 = đo từng cái)", 5),
      col(
        "b",
        "Subgroup number column, optional (replaces the size)",
        "Cột số nhóm con, tuỳ chọn (thay cho cỡ nhóm)",
        {
          optional: true,
          any: true,
          id_ok: true,
          quiet: true,
        },
      ),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      num("need", "Required Cpk", "Cpk yêu cầu", 1.33),
      text("grr", "%GRR of the gauge, optional", "%GRR của thiết bị đo, tuỳ chọn", ""),
      ...HEAD,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const contextLimits = limits(context);
      const requiredCpk = context.n("need");
      const rounded = Math.round(context.n("n"));
      const measurementValues = context.num(context.v.c);
      const monthLabels =
        context.v.g >= 0
          ? context.text(context.v.g)
          : measurementValues.map(() => say("All data", "Toàn bộ"));
      if (!(requiredCpk > 0)) {
        context.fail("Required Cpk must be positive.", "Cpk yêu cầu phải là số dương.");
      }
      if (!(rounded >= 1) || !(rounded <= 25)) {
        context.fail("Subgroup size must be 1 to 25.", "Cỡ nhóm con từ 1 đến 25.");
      }
      const uniqueValues = unique(
        monthLabels.filter((monthLabel, index) => measurementValues[index] !== null && monthLabel),
      );
      if (!uniqueValues.length) {
        context.fail(
          "No usable data row: check the chosen columns and the decimal mark.",
          "Không có dòng nào dùng được: kiểm lại cột đã chọn và dấu thập phân.",
        );
      }
      if (uniqueValues.length > 13) {
        context.fail("At most 13 periods in one report.", "Tối đa 13 kỳ trong một báo cáo.");
      }
      const subgroupNumberLabels = context.v.b >= 0 ? context.text(context.v.b) : null;
      if (subgroupNumberLabels && context.v.b === context.v.c) {
        context.fail(
          "The subgroup column cannot be the measurement column.",
          "Cột nhóm con không được trùng cột số đo.",
        );
      }
      const condition2 = rounded === 1 && !subgroupNumberLabels;
      const mapped = uniqueValues.map((uniqueValue) => {
        const kept = measurementValues.filter(
          (measurementValue, index) => measurementValue !== null && monthLabels[index] === uniqueValue,
        );
        const values = ((uniqueValue) => {
          const validIndexes = measurementValues
            .map((measurementValue, index) => index)
            .filter((index) => monthLabels[index] === uniqueValue);
          while (validIndexes.length && measurementValues[validIndexes[validIndexes.length - 1]] === null) {
            validIndexes.pop();
          }
          return (
            subgroupNumberLabels
              ? unique(validIndexes.map((validIndex) => subgroupNumberLabels[validIndex]))
                  .filter(Boolean)
                  .map((validValue) => ({
                    name: validValue,
                    id: validIndexes.filter((validIndex) => subgroupNumberLabels[validIndex] === validValue),
                  }))
              : Array.from(
                  {
                    length: Math.floor(validIndexes.length / rounded),
                  },
                  (item, index) => ({
                    name: "#" + (index + 1),
                    id: validIndexes.slice(index * rounded, index * rounded + rounded),
                  }),
                )
          )
            .map((record) => ({
              name: record.name,
              v: record.id
                .map((item) => measurementValues[item])
                .filter((measurementValue) => measurementValue !== null),
            }))
            .filter((record) => record.v.length);
        })(uniqueValue);
        if (subgroupNumberLabels && !values.some((value) => value.v.length > 1)) {
          context.fail(
            `Period "${uniqueValue}": every subgroup has one value. Leave the subgroup column empty and set the size to 1.`,
            `Kỳ "${uniqueValue}": mỗi nhóm con chỉ có một số đo. Bỏ trống cột nhóm con và đặt cỡ nhóm bằng 1.`,
          );
        }
        const withinResult =
          kept.length >= Math.max(10, subgroupNumberLabels ? 0 : rounded * 2)
            ? condition2
              ? Extra.cap.within(kept, 1)
              : ((values) => {
                  const validValues = values.filter((value) => value.v.length > 1);
                  const total = sum(validValues.map((validValue) => validValue.v.length - 1));
                  if (validValues.length < 2 || total < 2) {
                    return null;
                  } else {
                    return (
                      Math.sqrt(
                        sum(
                          validValues.map((validValue) => {
                            const average = mean(validValue.v);
                            return sum(validValue.v.map((input) => (input - average) ** 2));
                          }),
                        ) / total,
                      ) / Spc.c4(total + 1)
                    );
                  }
                })(values)
            : null;
        if (!(withinResult > 0)) {
          context.fail(
            `Period "${uniqueValue}" needs at least ${Math.max(10, rounded * 2)} values that are not all equal.`,
            `Kỳ "${uniqueValue}" cần ít nhất ${Math.max(10, rounded * 2)} số đo không bằng nhau hết.`,
          );
        }
        const capability = cap(kept, contextLimits);
        const keptCapability = cap(kept, contextLimits, withinResult);
        return {
          g: uniqueValue,
          v: kept,
          G: values,
          n: kept.length,
          m: capability.m,
          s: capability.s,
          sw: withinResult,
          cp: keptCapability.both,
          k: keptCapability.k,
          ci: keptCapability.ci,
          pp: capability.both,
          pk: capability.k,
          q: keptCapability,
          ppm: Spc.ppm(capability.m, capability.s, contextLimits.lsl, contextLimits.usl),
          out: kept.filter(
            (value) =>
              (contextLimits.lsl !== null && value < contextLimits.lsl) ||
              (contextLimits.usl !== null && value > contextLimits.usl),
          ).length,
        };
      });
      mapped.forEach((item) => {
        item.c0 = mean(item.G.flatMap((item) => item.v));
        item.pt = item.G.map((entry, index) => {
          const inputCount = entry.v.length;
          const average = mean(entry.v);
          const value = inputCount > 1 ? Spc.c4(inputCount) : 0;
          return {
            name: entry.name,
            k: inputCount,
            m: average,
            h: (item.sw * 3) / Math.sqrt(inputCount),
            r: condition2
              ? index
                ? Math.abs(average - mean(item.G[index - 1].v))
                : null
              : inputCount > 1
                ? callback2(entry.v)
                : null,
            rc: condition2 ? item.sw * 1.128 : value * item.sw,
            ru: condition2
              ? item.sw * 3.6851759999999993
              : value * item.sw + item.sw * 3 * Math.sqrt(1 - value * value),
          };
        });
        const violations = Spc.checkRules(
          item.pt.map((entry) => ((entry.m - item.c0) * 3) / entry.h),
          0,
          1,
          "nelson",
        );
        const pointsWithRule = (value) =>
          violations
            .filter((violation) => violation.rules.includes(value))
            .map((validViolation) => validViolation.i);
        item.far = pointsWithRule(1);
        item.run = pointsWithRule(2);
        item.tr = pointsWithRule(3);
        item.wide = item.pt
          .map((item, index) => (item.r !== null && item.r > item.ru ? index : -1))
          .filter((index) => index >= 0);
        item.sig = unique([...item.far, ...item.run, ...item.wide])
          .sort((first, second) => first - second)
          .map((sortedItem) => item.pt[sortedItem].name);
        item.ad = Spc.andersonDarling(item.v);
        item.skew = Boolean(item.ad && item.ad.p < 0.005);
        item.off =
          contextLimits.lsl !== null && contextLimits.usl !== null
            ? ((item.m - (contextLimits.lsl + contextLimits.usl) / 2) * 200) /
              (contextLimits.usl - contextLimits.lsl)
            : null;
      });
      const lastMapped = mapped[mapped.length - 1];
      const total = mapped.reduce((total, item) => (item.k < total.k ? item : total));
      const placesResult = places(lastMapped.v);
      const formatValue = (value, digits = placesResult) => value.toFixed(digits);
      const _ = mapped.filter((item) => item.k < requiredCpk);
      const condition = mapped.length === 1;
      const headEntry = context.head[context.v.c];
      const number = parseNumber(context.v.grr);
      if (number !== null && (!(number >= 0) || !(number <= 1000))) {
        context.fail("%GRR must be a number, 0 or more.", "%GRR phải là số, từ 0 trở lên.");
      }
      const pointNames = (values) =>
        values
          .slice(0, 6)
          .map((item) => lastMapped.pt[item].name)
          .join(", ") + (values.length > 6 ? "…" : "");
      const condition4 = lastMapped.n < 100 || (!condition2 && lastMapped.G.length < 25);
      const condition3 = number !== null && number > 30;
      const condition6 = number !== null && number > 10;
      const sigCountCondition = lastMapped.sig.length > 0;
      const sigCount = lastMapped.sig.length;
      const skew =
        condition4 ||
        condition6 ||
        lastMapped.skew ||
        lastMapped.tr.length ||
        lastMapped.ci[0] < requiredCpk ||
        lastMapped.pk < requiredCpk;
      const level =
        lastMapped.k < requiredCpk || condition3
          ? "bad"
          : _.length || sigCountCondition || skew || number === null
            ? "warn"
            : "ok";
      const report = sheet(context, 2000);
      const text2 = condition2
        ? `${lastMapped.n} ${say("single values", "số đo đơn")}`
        : `${lastMapped.G.length} ${say("subgroups", "nhóm")} · n = ${lastMapped.n}`;
      let top = report.header(
        context.title || say("PROCESS CAPABILITY REPORT", "BÁO CÁO NĂNG LỰC QUÁ TRÌNH"),
        condition
          ? `Cp, Cpk, Pp, Ppk · n = ${lastMapped.n}`
          : `Cp, Cpk, Pp, Ppk · ${mapped[0].g} → ${lastMapped.g}`,
        {
          level,
          text:
            lastMapped.k < requiredCpk
              ? say("NOT CAPABLE", "CHƯA ĐẠT")
              : condition3
                ? say("GAUGE NOT FIT", "ĐO CHƯA TIN ĐƯỢC")
                : sigCountCondition
                  ? say("NOT STABLE YET", "CHƯA ỔN ĐỊNH")
                  : skew
                    ? say("CONDITIONAL", "ĐẠT CÓ ĐIỀU KIỆN")
                    : _.length
                      ? say("CAPABLE, WATCH", "ĐẠT, CẦN THEO DÕI")
                      : number === null
                        ? say("CAPABLE, GAUGE UNKNOWN", "ĐẠT, CHƯA KIỂM ĐO")
                        : say("CAPABLE", "ĐẠT"),
        },
        reportFields(context, say, [
          [say("Part", "Chi tiết"), context.v.part],
          [say("Characteristic", "Đặc tính"), headEntry],
          [say("Specification", "Giới hạn kỹ thuật"), spec(contextLimits)],
          [say("Requirement", "Yêu cầu"), `Cpk ≥ ${requiredCpk}`],
          [say("Machine / line", "Máy / dây chuyền"), context.v.mc],
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
        ]),
      );
      const formatPpm = (value) => (value.ppm >= 1 ? String(Math.round(value.ppm)) : value.ppm.toFixed(2));
      const outsTotal = sum(mapped.map((item) => item.out));
      const condition5 = lastMapped.off !== null && Math.abs(lastMapped.off) > 25;
      top = report.tiles(top, [
        [
          condition ? "Cpk" : "Cpk " + lastMapped.g,
          callback(lastMapped.k, requiredCpk),
          `95%: ${two(lastMapped.ci[0])} … ${two(lastMapped.ci[1])}`,
          lastMapped.k >= requiredCpk ? "ok" : "bad",
        ],
        [
          "Ppk",
          callback(lastMapped.pk, requiredCpk),
          say("overall spread", "phân tán toàn bộ"),
          lastMapped.pk >= requiredCpk ? "ok" : "warn",
        ],
        condition
          ? ["Cp", two(lastMapped.cp), say("if perfectly centred", "nếu chỉnh đúng tâm"), ""]
          : [
              say("Lowest Cpk", "Cpk thấp nhất"),
              callback(total.k, requiredCpk),
              total.g,
              total.k >= requiredCpk ? "ok" : "bad",
            ],
        [
          say("Off centre", "Lệch tâm"),
          lastMapped.off === null ? "—" : `${Math.abs(lastMapped.off).toFixed(0)}%`,
          lastMapped.off === null
            ? say("one limit only", "chỉ có một giới hạn")
            : Math.abs(lastMapped.off) < 0.5
              ? say("on target", "đúng tâm")
              : `${say("of half tolerance, to", "nửa dung sai, về")} ${lastMapped.off > 0 ? "USL" : "LSL"}`,
          condition5 ? "warn" : "",
        ],
        [
          say("Stability", "Độ ổn định") + (condition ? "" : " " + lastMapped.g),
          sigCount ? String(sigCount) : "OK",
          sigCount ? say("points with a signal", "điểm bất thường") : say("no signal", "không có bất thường"),
          sigCount ? "warn" : "ok",
        ],
        [
          say("Measured out of spec", "Đo thấy ngoài giới hạn"),
          `${outsTotal} / ${sum(mapped.map((item) => item.n))}`,
          `${say("expected", "dự kiến")}${condition ? "" : " " + lastMapped.g} ${formatPpm(lastMapped)} ppm`,
          outsTotal ? "bad" : "ok",
        ],
      ]);
      const validItems = [
        condition3
          ? say(`the gauge takes ${number}% of the tolerance`, `thiết bị đo chiếm ${number}% dung sai`)
          : "",
        sigCountCondition ? say("the process is not stable", "quá trình chưa ổn định") : "",
        condition4 ? say(`there is little data (${text2})`, `dữ liệu còn ít (${text2})`) : "",
        lastMapped.skew
          ? say("the values are not normally distributed", "số đo không theo phân bố chuẩn")
          : "",
        condition6 && !condition3
          ? say(
              `the gauge is only conditionally accepted (%GRR ${number})`,
              `thiết bị đo chỉ đạt có điều kiện (%GRR ${number})`,
            )
          : "",
        lastMapped.tr.length && !sigCountCondition
          ? say("the mean may be drifting", "trung bình có thể đang trôi")
          : "",
        lastMapped.k >= requiredCpk && lastMapped.pk < requiredCpk
          ? say(
              `Ppk ${callback(lastMapped.pk, requiredCpk)} is below ${requiredCpk}`,
              `Ppk ${callback(lastMapped.pk, requiredCpk)} còn dưới ${requiredCpk}`,
            )
          : "",
        lastMapped.k >= requiredCpk && lastMapped.ci[0] < requiredCpk
          ? say(
              `the lower 95% limit ${callback(lastMapped.ci[0], requiredCpk)} is below ${requiredCpk}`,
              `cận dưới 95% là ${callback(lastMapped.ci[0], requiredCpk)}, còn dưới ${requiredCpk}`,
            )
          : "",
      ].filter(Boolean);
      const total3 =
        lastMapped.k < requiredCpk
          ? say(
              `Cpk ${callback(lastMapped.k, requiredCpk)} is below the required ${requiredCpk}: ${lastMapped.cp === null ? "the mean is too close to the limit for this spread" : lastMapped.cp >= requiredCpk ? "the spread is fine, the mean is off centre" : condition5 ? "the mean is off centre and the spread is too large" : "the spread is too large"}.`,
              `Cpk ${callback(lastMapped.k, requiredCpk)} thấp hơn mức yêu cầu ${requiredCpk}: ${lastMapped.cp === null ? "trung bình quá gần giới hạn so với độ phân tán" : lastMapped.cp >= requiredCpk ? "phân tán đủ tốt, nhưng trung bình bị lệch tâm" : condition5 ? "trung bình lệch tâm và độ phân tán cũng quá lớn" : "độ phân tán quá lớn"}.`,
            ) +
            (validItems.length
              ? say(` Also note: ${validItems.join("; ")}.`, ` Lưu ý thêm: ${validItems.join("; ")}.`)
              : "")
          : validItems.length
            ? say(
                `Cpk ${callback(lastMapped.k, requiredCpk)} reaches ${requiredCpk}, but it cannot be confirmed yet: ${validItems.join("; ")}.`,
                `Cpk ${callback(lastMapped.k, requiredCpk)} đạt mức ${requiredCpk}, nhưng chưa thể khẳng định vì: ${validItems.join("; ")}.`,
              )
            : say(
                `Cpk ${callback(lastMapped.k, requiredCpk)} reaches ${requiredCpk}; the process is stable, with enough data and a normal distribution.`,
                `Cpk ${callback(lastMapped.k, requiredCpk)} đạt mức ${requiredCpk}; quá trình ổn định, đủ dữ liệu, phân bố chuẩn.`,
              ) +
              (_.length
                ? say(
                    ` Not capable earlier: ${_.map((item) => item.g).join(", ")}.`,
                    ` Kỳ chưa đạt trước đó: ${_.map((item) => item.g).join(", ")}.`,
                  )
                : "") +
              (number === null
                ? say(" %GRR of the gauge is not recorded.", " Chưa ghi %GRR của thiết bị đo.")
                : "");
      const color = level === "ok" ? ok : level === "warn" ? WARN : BAD;
      const wrapResult = sheetKit.wrap((condition ? "" : lastMapped.g + ": ") + total3, 112);
      const total2 = 16 + wrapResult.length * 19;
      report.rect(
        0.016,
        0.984,
        top,
        top + total2,
        level === "ok" ? "#F0FBF3" : level === "warn" ? "#FFFDEB" : "#FFF2F0",
        LINE,
      );
      report.rect(0.016, 0.021, top, top + total2, color);
      report.say(0.034, top + 17, say("Conclusion", "Kết luận"), {
        size: 13,
        bold: true,
        color,
      });
      wrapResult.forEach((item, index) =>
        report.say(0.115, top + 17 + index * 19, item, {
          size: 13,
        }),
      );
      top += total2 + 12;
      const sayResult = say("met", "đạt");
      const statusCell = (status, text) => [
        `${status === "ok" ? "✔" : status === "bad" ? "✘" : status === "none" ? "–" : "▲"} ${text}`,
        status === "ok" ? ok : status === "bad" ? BAD : status === "none" ? MUTED : WARN,
        true,
      ];
      const text3 = [
        lastMapped.far.length ? `${say("beyond ±3σ", "ngoài ±3σ")}: ${pointNames(lastMapped.far)}` : "",
        lastMapped.run.length
          ? `${lastMapped.run.length} ${say("point(s) of a run of 9 on one side, up to", "điểm báo lệch một phía (từ 9 liền), tới")} ${pointNames(lastMapped.run.slice(-1))}`
          : "",
        lastMapped.tr.length
          ? `${say("6 rising / falling, up to", "6 điểm tăng / giảm liền, tới")} ${pointNames(lastMapped.tr.slice(-1))}`
          : "",
      ]
        .filter(Boolean)
        .join(" · ");
      top = report.table(
        top,
        [
          [
            say("Can this Cpk be trusted?", "Cpk này có đáng tin không?") +
              (condition ? "" : ` (${lastMapped.g})`),
            0.026,
          ],
          [say("Found", "Thực tế"), 0.3],
          [say("Usual requirement", "Mức thường yêu cầu"), 0.63],
          [say("Judgement", "Đánh giá"), 0.974, "right"],
        ],
        [
          [
            ["1. " + say("Measuring system", "Hệ thống đo"), null, true],
            number === null ? say("not recorded", "chưa ghi") : `%GRR = ${number}`,
            say("%GRR ≤ 10; 10–30 conditional", "%GRR ≤ 10; từ 10 đến 30 là có điều kiện"),
            number === null
              ? statusCell("none", say("not checked", "chưa kiểm"))
              : condition3
                ? statusCell("bad", say("not met", "không đạt"))
                : condition6
                  ? statusCell("warn", say("conditional", "có điều kiện"))
                  : statusCell("ok", sayResult),
          ],
          [
            ["2. " + say("Amount of data", "Lượng dữ liệu"), null, true],
            text2,
            condition2
              ? say("100 values or more", "từ 100 số đo")
              : say("25 subgroups and 100 values or more", "từ 25 nhóm và 100 số đo"),
            condition4 ? statusCell("warn", say("little", "còn ít")) : statusCell("ok", sayResult),
          ],
          [
            ["3. " + say("Stable mean", "Trung bình ổn định"), null, true],
            shortText(text3 || say("no signal", "không có bất thường"), 52),
            say("no point beyond ±3σ, no long run", "không điểm ngoài ±3σ, không lệch một phía"),
            lastMapped.far.length || lastMapped.run.length
              ? statusCell("warn", say("not stable", "chưa ổn định"))
              : lastMapped.tr.length
                ? statusCell("warn", say("look closer", "cần xem"))
                : statusCell("ok", sayResult),
          ],
          [
            ["4. " + say("Stable spread", "Phân tán ổn định"), null, true],
            lastMapped.wide.length
              ? shortText(`${say("above UCL", "vượt UCL")}: ${pointNames(lastMapped.wide)}`, 52)
              : say("no signal", "không có bất thường"),
            say("no point above UCL", "không điểm vượt UCL"),
            lastMapped.wide.length
              ? statusCell("warn", say("not stable", "chưa ổn định"))
              : statusCell("ok", sayResult),
          ],
          [
            ["5. " + say("Normal distribution", "Phân bố chuẩn"), null, true],
            lastMapped.ad
              ? "Anderson–Darling p " +
                (lastMapped.ad.p < 0.001 ? "< 0.001" : "= " + lastMapped.ad.p.toFixed(3))
              : "—",
            "p ≥ 0.005",
            lastMapped.ad
              ? lastMapped.skew
                ? statusCell("warn", say("not normal", "không chuẩn"))
                : statusCell("ok", sayResult)
              : statusCell("none", "—"),
          ],
        ],
        23,
      );
      const count = lastMapped.pt.length;
      const totals = lastMapped.pt.map((item, index) => index + 1);
      const drawLimitSteps = (axis, values, warn, dash) => {
        const x = [];
        const y = [];
        values.forEach((value, index) => {
          x.push(index + 0.5, index + 1.5);
          y.push(value, value);
        });
        report.put(axis, {
          type: "scatter",
          mode: "lines",
          x,
          y,
          line: {
            color: warn,
            width: 1.4,
            dash,
          },
          hoverinfo: "skip",
        });
      };
      const drawControlPanel = (value, amount, top, value2, flag) => {
        const y = lastMapped.pt.map((item) => (flag ? item.r : item.m));
        const totals2 = lastMapped.pt.map((item) => (flag ? item.ru : lastMapped.c0 + item.h));
        const maximums = lastMapped.pt.map((item) =>
          flag ? Math.max(0, item.rc * 2 - item.ru) : lastMapped.c0 - item.h,
        );
        const isFlagged = (index) =>
          (flag ? lastMapped.wide : [...lastMapped.far, ...lastMapped.run]).includes(index);
        const validItems = [...y, ...totals2, ...maximums].filter(Number.isFinite);
        const minimum = Math.min(...validItems);
        const maximum = Math.max(...validItems);
        const product = (maximum - minimum) * 0.1 || 1;
        const axis = report.axis(
          value + 0.062,
          amount - 0.048,
          top + 34,
          top + value2 - 26,
          {
            range: [0.4, count + 0.6],
            nticks: 9,
          },
          {
            range: [flag ? Math.max(0, minimum - product) : minimum - product, maximum + product],
            nticks: 5,
            tickformat: `.${Math.max(1, placesResult)}f`,
          },
        );
        report.panel(
          value,
          amount,
          top,
          top + value2,
          (flag
            ? condition2
              ? say("Difference between neighbours (MR)", "Chênh giữa hai lần đo liền nhau (MR)")
              : say("Spread within subgroups (s)", "Phân tán trong nhóm (s)")
            : condition2
              ? say("Values in time order", "Số đo theo thời gian")
              : say("Subgroup means (x̄)", "Trung bình nhóm (x̄)")) + (condition ? "" : ` · ${lastMapped.g}`),
          flag ? "UCL" : "±3σ",
        );
        drawLimitSteps(axis, totals2, WARN, "dash");
        if (!flag || Math.max(...maximums) > 0) {
          drawLimitSteps(axis, maximums, WARN, "dash");
        }
        drawLimitSteps(
          axis,
          lastMapped.pt.map((item) => (flag ? item.rc : lastMapped.c0)),
          ok,
          "solid",
        );
        report.put(axis, {
          type: "scatter",
          mode: "lines+markers",
          x: totals,
          y,
          customdata: lastMapped.pt.map((item) => item.name),
          hovertemplate: "%{customdata}: %{y}<extra></extra>",
          line: {
            color: rgba(BLUE, 0.7),
            width: 1.3,
          },
          marker: {
            size: y.map((item, index) => (isFlagged(index) ? 9 : count > 80 ? 4 : 6)),
            color: y.map((item, index) => (isFlagged(index) ? BAD : BLUE)),
          },
        });
        const difference = count - 1;
        [
          [totals2[difference], "UCL", WARN],
          [flag ? lastMapped.pt[difference].rc : lastMapped.c0, flag ? (condition2 ? "MR̄" : "s̄") : "x̄", ok],
          ...(!flag || maximums[difference] > 0 ? [[maximums[difference], "LCL", WARN]] : []),
        ].forEach(([part, part2, color]) =>
          report.mark(axis, 1, part, part2, {
            px: true,
            at: "left",
            dx: 4,
            color,
          }),
        );
      };
      const drawHistogram = (value, amount, top, value2) => {
        report.panel(
          value,
          amount,
          top,
          top + value2,
          say("Distribution", "Phân bố") +
            (condition ? "" : ` · ${total === lastMapped ? lastMapped.g : `${total.g} / ${lastMapped.g}`}`),
          condition || total === lastMapped ? "" : say("lowest / latest", "thấp nhất / mới nhất"),
        );
        const axis = report.axis(
          value + 0.038,
          amount - 0.012,
          top + 48,
          top + value2 - 26,
          {
            range: span([...total.v, ...lastMapped.v], contextLimits, 0.09),
            nticks: 5,
            tickformat: `.${Math.max(0, placesResult - 1)}f`,
          },
          {
            rangemode: "tozero",
            nticks: 5,
          },
        );
        if (total !== lastMapped) {
          histogram(report, axis, total.v, total.m, total.s, total.k < requiredCpk ? BAD : GREY);
        }
        histogram(report, axis, lastMapped.v, lastMapped.m, lastMapped.s, BLUE);
        if (contextLimits.lsl !== null && contextLimits.usl !== null) {
          report.seg(
            axis,
            (contextLimits.lsl + contextLimits.usl) / 2,
            (contextLimits.lsl + contextLimits.usl) / 2,
            0,
            1,
            ok,
            {
              py: true,
              dash: "dot",
              width: 1.2,
            },
          );
        }
        specLines(report, axis, contextLimits, "x");
      };
      const drawProbabilityPlot = (value, amount, top, value2) => {
        const item = Spc.qq(lastMapped.v);
        const items = [0.01, 0.1, 0.5, 0.9, 0.99];
        const axis = report.axis(
          value + 0.045,
          amount - 0.012,
          top + 34,
          top + value2 - 26,
          {
            nticks: 5,
            tickformat: `.${Math.max(0, placesResult - 1)}f`,
          },
          {
            range: [-3.1, 3.1],
            tickvals: items.map(Spc.normInv),
            ticktext: items.map((item) => `${Math.round(item * 100)}%`),
          },
        );
        report.panel(
          value,
          amount,
          top,
          top + value2,
          say("Normal probability plot", "Giấy xác suất chuẩn") + (condition ? "" : ` · ${lastMapped.g}`),
          say("on the line = normal", "bám đường thẳng = chuẩn"),
        );
        report.put(axis, {
          type: "scatter",
          mode: "lines",
          x: [-3, 3].map((entry) => item.mean + entry * item.sd),
          y: [-3, 3],
          line: {
            color: GREY,
            width: 1.4,
          },
          hoverinfo: "skip",
        });
        report.put(axis, {
          type: "scatter",
          mode: "markers",
          x: item.x,
          y: item.z,
          marker: {
            size: 4.5,
            color: lastMapped.skew ? WARN : BLUE,
          },
          hoverinfo: "x",
        });
      };
      if (!condition) {
        report.panel(
          0.016,
          0.984,
          top,
          top + 236,
          say("Values by period", "Số đo theo kỳ"),
          say("box 25–75%, line = median, whiskers min–max", "hộp 25–75%, vạch = trung vị, râu min–max"),
        );
        const axis2 = report.axis(0.078, 0.972, top + 34, top + 208, categoryAxis(context, uniqueValues), {
          range: span(
            mapped.flatMap((item) => item.v),
            contextLimits,
            0.12,
          ),
          tickformat: `.${Math.max(0, placesResult - 1)}f`,
          nticks: 7,
        });
        mapped.forEach((item, index) =>
          drawBox(report, axis2, index, item.v, item.k >= requiredCpk ? BLUE : BAD, true),
        );
        report.put(axis2, {
          type: "scatter",
          mode: "lines",
          x: mapped.map((item, index) => index),
          y: mapped.map((item) => item.m),
          line: {
            color: NAVY,
            width: 1.4,
            dash: "dot",
          },
        });
        specLines(report, axis2, contextLimits, "y");
        top += 248;
        report.panel(
          0.016,
          0.61,
          top,
          top + 226,
          say("Cpk and Ppk trend", "Diễn biến Cpk và Ppk"),
          `● Cpk   ○ Ppk   ${say("band", "vạch")} 95%`,
        );
        const product = Math.max(requiredCpk * 1.2, ...mapped.map((item) => item.ci[1])) * 1.12;
        const axis = report.axis(
          0.06,
          0.6,
          top + 34,
          top + 200,
          {
            ...categoryAxis(context, uniqueValues, 8),
            range: [-0.75, mapped.length - 0.3],
          },
          {
            range: [Math.min(0, ...mapped.map((item) => item.ci[0])), product],
            nticks: 6,
          },
        );
        report.area(axis, 0, 1, requiredCpk, product, "rgba(21,128,61,0.07)", {
          px: true,
        });
        report.seg(axis, 0, 1, requiredCpk, requiredCpk, ok, {
          px: true,
          dash: "dash",
        });
        report.mark(axis, 0, requiredCpk, `≥ ${requiredCpk}`, {
          px: true,
          at: "left",
          v: "top",
          color: ok,
          dx: 3,
        });
        mapped.forEach((item, index) =>
          report.put(axis, {
            type: "scatter",
            mode: "lines",
            x: [index, index],
            y: item.ci,
            line: {
              color: rgba(item.k >= requiredCpk ? ok : BAD, 0.3),
              width: 7,
            },
          }),
        );
        report.put(axis, {
          type: "scatter",
          mode: "lines+markers",
          x: mapped.map((item, index) => index),
          y: mapped.map((item) => item.pk),
          line: {
            color: GREY,
            width: 1.3,
            dash: "dot",
          },
          marker: {
            size: 7,
            color: "#fff",
            line: {
              color: GREY,
              width: 1.6,
            },
          },
        });
        report.put(axis, {
          type: "scatter",
          mode: "lines+markers",
          x: mapped.map((item, index) => index),
          y: mapped.map((item) => item.k),
          line: {
            color: NAVY,
            width: 1.8,
          },
          marker: {
            size: 9,
            color: mapped.map((item) => (item.k >= requiredCpk ? ok : BAD)),
          },
        });
        mapped.forEach((item, index) =>
          report.mark(axis, index, item.ci[1], callback(item.k, requiredCpk), {
            v: "bottom",
            dy: 3,
            color: item.k >= requiredCpk ? ok : BAD,
          }),
        );
        drawHistogram(0.622, 0.984, top, 226);
        top += 238;
      }
      const value = condition ? 206 : 186;
      drawControlPanel(0.016, 0.61, top, value, false);
      if (condition) {
        drawHistogram(0.622, 0.984, top, value);
      } else {
        drawProbabilityPlot(0.622, 0.984, top, value * 2 + 12);
      }
      top += value + 12;
      drawControlPanel(0.016, 0.61, top, value, true);
      if (condition) {
        drawProbabilityPlot(0.622, 0.984, top, value);
      }
      top += value + 12;
      const text = "right";
      top = report.table(
        top,
        [
          [say("Period", "Kỳ"), 0.026],
          ["n", 0.17, text],
          [say("Mean", "Trung bình"), 0.265, text],
          [say("Off centre", "Lệch tâm"), 0.345, text],
          [say("s within", "s trong nhóm"), 0.445, text],
          [say("s overall", "s toàn bộ"), 0.535, text],
          ["Cp", 0.592, text],
          ["Cpk", 0.65, text],
          ["Pp", 0.706, text],
          ["Ppk", 0.762, text],
          ["ppm", 0.835, text],
          [say("Result", "Kết quả"), 0.974, text],
        ],
        mapped.map((item) => [
          [shortText(item.g, 14), null, true],
          String(item.n),
          formatValue(item.m, placesResult + 1),
          item.off === null
            ? "—"
            : `${item.off > 0 ? "+" : item.off < 0 ? "−" : ""}${Math.abs(item.off).toFixed(0)}%`,
          formatValue(item.sw, placesResult + 2),
          formatValue(item.s, placesResult + 2),
          two(item.cp),
          [callback(item.k, requiredCpk), item.k >= requiredCpk ? ok : BAD, true],
          two(item.pp),
          [callback(item.pk, requiredCpk), item.pk >= requiredCpk ? null : WARN],
          formatPpm(item),
          item.k >= requiredCpk && item.sig.length
            ? ["▲ " + say("not stable", "chưa ổn định"), WARN, true]
            : [
                item.k >= requiredCpk ? "✔ " + say("capable", "đạt") : "✘ " + say("not capable", "chưa đạt"),
                item.k >= requiredCpk ? ok : BAD,
                true,
              ],
        ]),
        23,
      );
      const list = [];
      const match = mapped.find((item) => item.out);
      if (match) {
        list.push(
          say(
            `${match.g}: ${match.out} of ${match.n} values out of spec. Contain that production, check every part and agree with the customer before release.`,
            `${match.g}: ${match.out} / ${match.n} số đo ngoài giới hạn. Cách ly lô của kỳ đó, kiểm 100% và thống nhất với khách trước khi giao.`,
          ),
        );
      }
      if (condition3) {
        list.push(
          say(
            `%GRR ${number} is above 30: repair or replace the measuring device, then measure again before using this Cpk.`,
            `%GRR ${number} vượt 30: sửa hoặc thay thiết bị đo rồi đo lại trước khi dùng Cpk này.`,
          ),
        );
      }
      mapped
        .filter((item) => item.sig.length)
        .slice(-2)
        .forEach((item) =>
          list.push(
            say(
              `${condition ? "Not stable" : `${item.g}: not stable`}, ${condition2 ? "value" : "subgroup"} ${item.sig.slice(0, 5).join(", ")}${item.sig.length > 5 ? ` and ${item.sig.length - 5} more` : ""}. Find the cause first (set-up, tool, batch, shift); until then Cpk does not predict future output, quote Ppk.`,
              `${condition ? "Chưa ổn định" : `${item.g}: chưa ổn định`}, ${condition2 ? "số đo" : "nhóm"} ${item.sig.slice(0, 5).join(", ")}${item.sig.length > 5 ? ` và ${item.sig.length - 5} điểm nữa` : ""}. Tìm nguyên nhân trước (set-up, dao, lô, ca); khi chưa xong thì Cpk không dự báo được, chỉ nên báo Ppk.`,
            ),
          ),
        );
      if (lastMapped.skew) {
        list.push(
          say(
            'Not normal: Cpk, ppm and the shift or spread figures below are only approximate. First check for mixed batches or a natural limit such as zero, then use "Capability by sigma level (3σ–6σ), choose distribution" before adjusting the machine.',
            'Không chuẩn: Cpk, ppm và các con số dời tâm, giảm phân tán bên dưới chỉ là gần đúng. Xem có trộn lô hoặc có giới hạn tự nhiên (như số 0) không, rồi dùng công cụ "Năng lực theo mức sigma (3σ–6σ), chọn phân bố" trước khi chỉnh máy.',
          ),
        );
      }
      if (!!condition5 && (!(lastMapped.k < requiredCpk) || !(lastMapped.cp >= requiredCpk))) {
        list.push(
          say(
            `The mean is ${Math.abs(lastMapped.off).toFixed(0)}% of the half tolerance off centre: centring it raises Cpk from ${two(lastMapped.k)} to ${two(lastMapped.cp)}.`,
            `Trung bình lệch ${Math.abs(lastMapped.off).toFixed(0)}% nửa dung sai: chỉnh về tâm thì Cpk tăng từ ${two(lastMapped.k)} lên ${two(lastMapped.cp)}.`,
          ),
        );
      }
      _.slice()
        .sort((first, second) => first.k - second.k)
        .slice(0, 2)
        .forEach((item) =>
          advice(
            item.q,
            contextLimits,
            requiredCpk,
            {
              p: "Cp",
              k: "Cpk",
            },
            placesResult + 1,
            say,
          ).forEach((value) =>
            list.push(condition ? value : `${item.g} (Cpk ${callback(item.k, requiredCpk)}): ${value}`),
          ),
        );
      if (lastMapped.k - lastMapped.pk > 0.2) {
        list.push(
          say(
            `Cpk is ${two(lastMapped.k - lastMapped.pk)} above Ppk: subgroups drift apart. Look for set-up, shift, tool or batch differences.`,
            `Cpk cao hơn Ppk ${two(lastMapped.k - lastMapped.pk)}: các nhóm trôi khác nhau. Tìm khác biệt do set-up, ca, dao hoặc lô.`,
          ),
        );
      }
      if (condition4) {
        list.push(
          say(
            `Only ${text2}: collect up to ${condition2 ? "100 values" : "25 subgroups and 100 values"} over several shifts, then report again.`,
            `Mới có ${text2}: lấy thêm cho đủ ${condition2 ? "100 số đo" : "25 nhóm và 100 số đo"}, trải qua nhiều ca, rồi báo cáo lại.`,
          ),
        );
      } else if (lastMapped.k >= requiredCpk && lastMapped.ci[0] < requiredCpk) {
        list.push(
          say(
            `Lower 95% limit is ${callback(lastMapped.ci[0], requiredCpk)}, below ${requiredCpk}: collect more values before promising the figure to a customer.`,
            `Cận dưới 95% là ${callback(lastMapped.ci[0], requiredCpk)}, thấp hơn ${requiredCpk}: lấy thêm số đo trước khi cam kết với khách.`,
          ),
        );
      }
      if (!condition && lastMapped.k >= requiredCpk && _.length) {
        list.push(
          say(
            `Now capable again (${lastMapped.g}: ${callback(lastMapped.k, requiredCpk)}). Write down what was changed and add it to the control plan so it does not come back.`,
            `Hiện đã đạt lại (${lastMapped.g}: ${callback(lastMapped.k, requiredCpk)}). Ghi rõ đã thay đổi gì và đưa vào control plan để không tái diễn.`,
          ),
        );
      }
      if (number === null) {
        list.push(
          say(
            "Add the %GRR of the measuring device: without it nobody can tell part variation from measuring error.",
            "Bổ sung %GRR của thiết bị đo: thiếu số này thì không tách được dao động chi tiết với sai số đo.",
          ),
        );
      }
      if (level === "ok") {
        list.push(
          say(
            "Keep the current settings and control chart; report again next period.",
            "Giữ thông số và biểu đồ kiểm soát hiện tại; báo cáo lại ở kỳ sau.",
          ),
        );
      }
      if (mapped.some((item) => item.sig.length === 1)) {
        context.note(
          "A single signal can be chance: in simulation about 1 in 7 stable processes with 25 subgroups shows one. Look for a cause before changing the process.",
          "Chỉ một tín hiệu thì có thể là ngẫu nhiên: thử mô phỏng, khoảng 1 trong 7 quá trình ổn định với 25 nhóm vẫn có. Tìm nguyên nhân trước khi chỉnh quá trình.",
        );
      }
      mapped.forEach((item) =>
        context.stat(
          `${item.g}: Cp / Cpk / Ppk`,
          `${item.g}: Cp / Cpk / Ppk`,
          `${two(item.cp)} / ${callback(item.k, requiredCpk)} / ${callback(item.pk, requiredCpk)}  (n = ${item.n})`,
        ),
      );
      const coarseResult = Spc.coarse(lastMapped.v, contextLimits.lsl, contextLimits.usl);
      if (coarseResult) {
        context.note(...coarseResult);
      }
      return finishSheet(
        context,
        report,
        top,
        say,
        list,
        level,
        `${say("Process capability", "Năng lực quá trình")}: ${headEntry}`,
        [
          `data = ${toPython(Object.fromEntries(mapped.map((item) => [item.g, item.v])))}`,
          "fig, ax = plt.subplots(figsize=(11, 5))",
          "ax.boxplot(list(data.values())); ax.set_xticks(range(1, len(data) + 1), list(data))",
          ...[contextLimits.lsl, contextLimits.usl]
            .filter((item) => item !== null)
            .map((validItem) => `ax.axhline(${validItem}, color="red", ls="--")`),
        ],
      );
    },
  });
  const ACTION_SLOTS = [1, 2, 3, 4, 5, 6];
  Extra.add("charreport", {
    group: "spc",
    name: ["Capability overview of several characteristics", "Tổng hợp năng lực nhiều đặc tính"],
    fn: "overview summary characteristics cmk cpk",
    controls: [
      ...ACTION_SLOTS.flatMap((actionSlot) => [
        col("c" + actionSlot, `Characteristic ${actionSlot}`, `Đặc tính ${actionSlot}`, {
          pick: actionSlot - 1,
          optional: actionSlot > 1,
        }),
        text(
          "s" + actionSlot,
          `Limits ${actionSlot}: LSL ; USL (one may be empty)`,
          `Giới hạn ${actionSlot}: LSL ; USL (có thể trống một bên)`,
          "",
        ),
      ]),
      col("g", "Group column, optional", "Cột nhóm, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("gv", "Only this group", "Chỉ lấy nhóm này", ""),
      sel("ix", "Index", "Chỉ số", [
        ["mk", "Cm / Cmk", "Cm / Cmk"],
        ["pk", "Pp / Ppk", "Pp / Ppk"],
      ]),
      num("need", "Requirement", "Yêu cầu", 1.67),
      text(
        "cgk",
        "Cgk of the gauge (lower of Cg, Cgk), optional",
        "Cgk của thiết bị đo (số nhỏ hơn giữa Cg, Cgk), tuỳ chọn",
        "",
      ),
      ...HEAD,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const requirement = context.n("need");
      const condition = context.v.ix !== "pk";
      const text4 = condition ? "Cm" : "Pp";
      const text = condition ? "Cmk" : "Ppk";
      const groupLabels = context.v.g >= 0 ? context.text(context.v.g) : null;
      const text2 = String(context.v.gv || "").trim();
      if (!(requirement > 0)) {
        context.fail("The requirement must be positive.", "Mức yêu cầu phải là số dương.");
      }
      if (!!text2 && (!groupLabels || !groupLabels.includes(text2))) {
        context.fail(`Group "${text2}" was not found.`, `Không thấy nhóm "${text2}".`);
      }
      const sorted = ACTION_SLOTS.filter((actionSlot) => context.v["c" + actionSlot] >= 0)
        .map((validActionSlot) => {
          const headEntry = context.head[context.v["c" + validActionSlot]];
          const mapped = String(context.v["s" + validActionSlot] || "")
            .split(";")
            .map((part) => part.trim());
          const [lsl, usl] = [parseNumber(mapped[0]), parseNumber(mapped[1])];
          if (
            mapped.length !== 2 ||
            [lsl, usl].some((item) => item !== null && !Number.isFinite(item)) ||
            (lsl === null && usl === null) ||
            (lsl !== null && usl !== null && lsl >= usl)
          ) {
            context.fail(
              `Limits of "${headEntry}": type LSL ; USL, for example 9 ; 11.2 or  ; 0.02`,
              `Giới hạn của "${headEntry}": gõ LSL ; USL, ví dụ 9 ; 11.2 hoặc  ; 0.02`,
            );
          }
          const validNumbers = context
            .num(context.v["c" + validActionSlot])
            .filter((number, index) => number !== null && (!text2 || groupLabels[index] === text2));
          if (validNumbers.length < 10 || new Set(validNumbers).size < 2) {
            context.fail(
              `"${headEntry}" needs at least 10 values that are not all equal.`,
              `"${headEntry}" cần ít nhất 10 số đo không bằng nhau hết.`,
            );
          }
          const settings = {
            lsl,
            usl,
            tl: mapped[0],
            tu: mapped[1],
          };
          return Object.assign(cap(validNumbers, settings), {
            name: headEntry,
            v: validNumbers,
            L: settings,
            d: places(validNumbers),
            im: Core.imr(validNumbers),
            ad: Spc.andersonDarling(validNumbers),
          });
        })
        .sort((first, second) => first.k - second.k);
      const kept = sorted.filter((item) => item.k < requirement);
      const gaugeResult = sheetKit.gauge(context);
      const kept2 = sorted.filter((item) => item.im.out.length || (item.ad && item.ad.p < 0.05));
      const level = kept.length || gaugeResult.bad ? "bad" : kept2.length ? "warn" : "ok";
      const report = sheet(context, 1200);
      const text3 = "right";
      let top = report.header(
        context.title || say("CAPABILITY OVERVIEW", "TỔNG HỢP NĂNG LỰC"),
        `${text4} / ${text} · ${sorted.length} ${say("characteristics, worst first", "đặc tính, kém nhất xếp trên")}${text2 ? " · " + text2 : ""}`,
        {
          level,
          text: gaugeResult.bad
            ? say("GAUGE NOT CAPABLE", "THIẾT BỊ ĐO CHƯA ĐẠT")
            : kept.length
              ? say(`${kept.length} NOT CAPABLE`, `${kept.length} CHƯA ĐẠT`)
              : kept2.length
                ? say(`CAPABLE, CHECK ${kept2.length}`, `ĐẠT, KIỂM THÊM ${kept2.length}`)
                : say("ALL CAPABLE", "ĐẠT TẤT CẢ"),
        },
        reportFields(context, say, [
          [say("Part", "Chi tiết"), context.v.part],
          [say("Machine / line", "Máy / dây chuyền"), context.v.mc],
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
          [say("Requirement", "Yêu cầu"), `${text} ≥ ${requirement}`],
        ]),
      );
      const product =
        Math.max(requirement * 1.5, ...sorted.map((item) => Math.min(item.ci[1], requirement * 2.2))) * 1.05;
      const total = 86;
      report.rect(0.016, 0.984, top, top + 24, NAVY);
      [
        [say("Characteristic / limits", "Đặc tính / giới hạn"), 0.026],
        [say("Values in order", "Số đo theo thứ tự"), 0.235],
        [say("Mean / s", "Trung bình / s"), 0.62, text3],
        [text4, 0.675, text3],
        [`${text} (95%)`, 0.7],
        [say("Result", "Kết quả"), 0.974, text3],
      ].forEach(([part, part2, part3]) =>
        report.say(part2, top + 12, part, {
          size: 11,
          bold: true,
          color: "#fff",
          at: part3,
        }),
      );
      top += 24;
      sorted.forEach((item, index) => {
        const color = item.k >= requirement ? ok : BAD;
        const formatValue = (value, digits = item.d) => value.toFixed(digits);
        report.rect(0.016, 0.984, top, top + total, index % 2 ? "#F5F5F5" : "#fff");
        report.rule(0.016, 0.984, top + total);
        report.rect(0.016, 0.02, top, top + total, color);
        report.say(0.028, top + 24, shortText(item.name, 24), {
          size: 13,
          bold: true,
        });
        report.say(0.028, top + 44, spec(item.L), {
          size: 11.5,
          color: MUTED,
        });
        report.say(0.028, top + 62, `n = ${item.n}`, {
          size: 11,
          color: MUTED,
        });
        const axis2 = report.axis(
          0.235,
          0.525,
          top + 8,
          top + total - 8,
          {
            visible: false,
            range: [0, item.n + 1],
          },
          {
            visible: false,
            range: span(item.v, item.L, 0.08),
          },
        );
        report.put(axis2, {
          type: "scatter",
          mode: "lines+markers",
          x: item.v.map((input, index) => index + 1),
          y: item.v,
          line: {
            color: rgba(BLUE, 0.5),
            width: 1,
          },
          marker: {
            size: 3.5,
            color: item.v.map((input, index) => (item.im.out.includes(index) ? BAD : BLUE)),
          },
        });
        [item.L.lsl, item.L.usl].forEach(
          (item) =>
            item !== null &&
            report.seg(axis2, 0, 1, item, item, BAD, {
              px: true,
              dash: "dash",
              width: 1.2,
            }),
        );
        report.seg(axis2, 0, 1, item.m, item.m, ok, {
          px: true,
          width: 1.2,
        });
        report.say(0.62, top + 34, formatValue(item.m, item.d + 1), {
          at: text3,
        });
        report.say(0.62, top + 54, formatValue(item.s, item.d + 2), {
          at: text3,
          size: 11.5,
          color: MUTED,
        });
        report.say(0.675, top + 43, two(item.both), {
          at: text3,
          size: 13,
        });
        const axis = report.axis(
          0.7,
          0.865,
          top + 12,
          top + total - 12,
          {
            visible: false,
            range: [0, product],
          },
          {
            visible: false,
            range: [-1, 1],
          },
        );
        report.area(axis, requirement, product, 0, 1, "rgba(21,128,61,0.08)", {
          py: true,
        });
        report.seg(axis, requirement, requirement, 0, 1, ok, {
          py: true,
          dash: "dash",
        });
        report.put(axis, {
          type: "scatter",
          mode: "lines",
          x: item.ci.map((item) => Math.min(product, item)),
          y: [0, 0],
          line: {
            color: rgba(color, 0.35),
            width: 9,
          },
        });
        report.put(axis, {
          type: "scatter",
          mode: "markers",
          x: [Math.min(product, item.k)],
          y: [0],
          marker: {
            size: 11,
            color,
            line: {
              color: "#fff",
              width: 1.5,
            },
          },
        });
        report.say(0.974, top + 34, callback(item.k, requirement), {
          at: text3,
          size: 18,
          bold: true,
          color,
        });
        report.say(
          0.974,
          top + 58,
          item.k >= requirement ? "✔ " + say("capable", "đạt") : "✘ " + say("not capable", "chưa đạt"),
          {
            at: text3,
            size: 11.5,
            bold: true,
            color,
          },
        );
        top += total;
      });
      top += 12;
      const lines = kept.slice(0, 3).flatMap((item) =>
        advice(
          item,
          item.L,
          requirement,
          {
            p: text4,
            k: text,
          },
          item.d + 1,
          say,
        ).map((value) => `${item.name}: ${value}`),
      );
      sorted
        .filter((item) => item.im.out.length)
        .slice(0, 2)
        .forEach((item) =>
          lines.push(
            say(
              `${item.name}: part ${item.im.out
                .slice(0, 5)
                .map((value) => "#" + (value + 1))
                .join(", ")} outside the control limits, re-measure and find the cause.`,
              `${item.name}: chi tiết ${item.im.out
                .slice(0, 5)
                .map((value) => "#" + (value + 1))
                .join(", ")} vượt giới hạn kiểm soát, đo lại và tìm nguyên nhân.`,
            ),
          ),
        );
      sorted
        .filter((item) => item.ad && item.ad.p < 0.05)
        .slice(0, 2)
        .forEach((item) =>
          lines.push(
            say(
              `${item.name}: not normal (p ${pText(item.ad.p)}), confirm the index with another distribution.`,
              `${item.name}: không theo phân bố chuẩn (p ${pText(item.ad.p)}), kiểm lại chỉ số bằng phân bố khác.`,
            ),
          ),
        );
      if (!lines.length) {
        lines.push(
          say(
            "All characteristics meet the requirement. Freeze the parameters and monitor the lowest one first.",
            "Mọi đặc tính đều đạt. Khoá thông số và ưu tiên theo dõi đặc tính thấp nhất.",
          ),
        );
      }
      if (gaugeResult.bad) {
        lines.splice(0, lines.length, ...gaugeResult.say(say));
      }
      if (sorted.some((item) => item.both === null)) {
        context.note(
          `One-sided limits have no ${text4}: only ${text} applies.`,
          `Đặc tính chỉ có một giới hạn thì không có ${text4}, chỉ xét ${text}.`,
        );
      }
      sorted.forEach((item) =>
        context.stat(
          `${item.name}: ${text4} / ${text}`,
          `${item.name}: ${text4} / ${text}`,
          `${two(item.both)} / ${callback(item.k, requirement)}  (${two(item.ci[0])} … ${two(item.ci[1])})`,
        ),
      );
      return finishSheet(
        context,
        report,
        top,
        say,
        lines,
        level,
        say("Capability overview", "Tổng hợp năng lực"),
        [
          `names, k = ${toPython(sorted.map((item) => item.name))}, ${toPython(sorted.map((item) => item.k))}`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
          "ax.barh(names, k); ax.invert_yaxis()",
          `ax.axvline(${requirement}, color="green", ls="--")`,
        ],
      );
    },
  });
  Extra.add("shiftreport", {
    group: "spc",
    name: ["Start-of-shift release report", "Báo cáo release đầu ca"],
    fn: "shift line release first piece start",
    controls: [
      col("a", "First sample column", "Cột mẫu đầu tiên", {
        pick: 2,
      }),
      col("b", "Last sample column", "Cột mẫu cuối cùng", {
        pick: 6,
      }),
      col("l", "LSL column", "Cột LSL", {
        pick: 0,
        optional: true,
      }),
      col("u", "USL column", "Cột USL", {
        pick: 1,
        optional: true,
      }),
      col("k", "Characteristic column", "Cột đặc tính", {
        any: true,
      }),
      col("d", "Date column", "Cột ngày", {
        any: true,
      }),
      col("s", "Shift column", "Cột ca", {
        any: true,
      }),
      ...headInputs("part", "mc", "who"),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const { a: firstSampleColumn, b: lastSampleColumn, l: lslColumn, u: uslColumn } = context.v;
      if (!(lastSampleColumn >= firstSampleColumn) || !!(lastSampleColumn - firstSampleColumn > 24)) {
        context.fail(
          "Sample columns must sit next to each other, first before last (up to 25).",
          "Các cột mẫu phải nằm cạnh nhau, cột đầu trước cột cuối (tối đa 25).",
        );
      }
      if (lslColumn < 0 && uslColumn < 0) {
        context.fail("Choose the LSL and/or USL column.", "Hãy chọn cột LSL và/hoặc USL.");
      }
      const list = Array.from(
        {
          length: lastSampleColumn - firstSampleColumn + 1,
        },
        (item, index) => context.num(firstSampleColumn + index),
      );
      const numbers = context.num(lslColumn);
      const uslColumnNumbers = context.num(uslColumn);
      const characteristicLabels = context.text(context.v.k);
      const dateLabels = context.text(context.v.d);
      const shiftLabels = context.text(context.v.s);
      const validRecords = characteristicLabels
        .map((item, index) => ({
          c: item,
          slot: `${dateLabels[index]} · ${shiftLabels[index]}`,
          d: dateLabels[index],
          s: shiftLabels[index],
          v: list.map((row) => row[index]).filter((rowEntry) => rowEntry !== null),
          lo: numbers[index] ?? null,
          hi: uslColumnNumbers[index] ?? null,
        }))
        .filter((record) => record.c && record.v.length && (record.lo !== null || record.hi !== null));
      if (validRecords.length < 2) {
        context.fail("No complete rows.", "Không có dòng đủ dữ liệu.");
      }
      validRecords.forEach((validRecord) => {
        validRecord.ng = validRecord.v.filter(
          (input) =>
            (validRecord.lo !== null && input < validRecord.lo) ||
            (validRecord.hi !== null && input > validRecord.hi),
        ).length;
        const minimum = Math.min(
          ...validRecord.v.flatMap((input) => [
            validRecord.lo === null ? Infinity : input - validRecord.lo,
            validRecord.hi === null ? Infinity : validRecord.hi - input,
          ]),
        );
        const ratio =
          validRecord.lo !== null && validRecord.hi !== null
            ? (validRecord.hi - validRecord.lo) / 2
            : Math.abs(validRecord.hi ?? validRecord.lo);
        validRecord.use = (1 - minimum / ratio) * 100;
        validRecord.near = !validRecord.ng && validRecord.use > 75;
      });
      const uniqueColumns = unique(validRecords.map((validRecord) => validRecord.c));
      const uniqueSlots = unique(validRecords.map((validRecord) => validRecord.slot));
      if (uniqueColumns.length > 6 || uniqueSlots.length > 62) {
        context.fail(
          "At most 6 characteristics and 62 shifts in one report.",
          "Tối đa 6 đặc tính và 62 ca trong một báo cáo.",
        );
      }
      const kept = validRecords.filter((validRecord) => validRecord.ng);
      const kept2 = validRecords.filter((validRecord) => validRecord.near);
      const allMatch = validRecords
        .filter((validRecord) => validRecord.slot === uniqueSlots[uniqueSlots.length - 1])
        .every((item) => !item.ng);
      const stoppedSlots = unique(kept.map((item) => item.slot));
      const level = allMatch ? (kept.length ? "warn" : "ok") : "bad";
      const report = sheet(context, 1500);
      let top = report.header(
        context.title || say("START-OF-SHIFT RELEASE", "BÁO CÁO RELEASE ĐẦU CA"),
        `${uniqueSlots[0]} → ${uniqueSlots[uniqueSlots.length - 1]}`,
        {
          level,
          text: allMatch ? say("LAST SHIFT: OK", "CA CUỐI: ĐẠT") : say("LAST SHIFT: STOP", "CA CUỐI: DỪNG"),
        },
        reportFields(context, say, [
          [say("Part", "Chi tiết"), context.v.part],
          [say("Line", "Dây chuyền"), context.v.mc],
        ]),
      );
      top = report.tiles(top, [
        [
          say("Shifts released first time", "Ca đạt ngay lần đầu"),
          `${(((uniqueSlots.length - stoppedSlots.length) * 100) / uniqueSlots.length).toFixed(1)}%`,
          `${uniqueSlots.length - stoppedSlots.length} / ${uniqueSlots.length}`,
          stoppedSlots.length ? "warn" : "ok",
        ],
        [
          say("Shifts stopped", "Ca phải dừng"),
          String(stoppedSlots.length),
          stoppedSlots[0] || "—",
          stoppedSlots.length ? "bad" : "ok",
        ],
        [
          say("Parts out of spec", "Mẫu ngoài giới hạn"),
          String(sum(kept.map((item) => item.ng))),
          `/ ${sum(validRecords.map((validRecord) => validRecord.v.length))}`,
          kept.length ? "bad" : "ok",
        ],
        [
          say("Close to a limit", "Sát giới hạn"),
          String(kept2.length),
          say("uses over 75% of tolerance", "dùng quá 75% dung sai"),
          kept2.length ? "warn" : "ok",
        ],
      ]);
      const total = 34 + uniqueColumns.length * 26 + 30;
      report.panel(
        0.016,
        0.984,
        top,
        top + total,
        say("Release matrix", "Bảng trạng thái release"),
        `■ ${say("ok", "đạt")}   ▲ ${say("close", "sát")}   ✘ ${say("stop", "dừng")}`,
      );
      const upper = Math.ceil(uniqueSlots.length / 6);
      const axis = report.axis(
        0.19,
        0.974,
        top + 32,
        top + total - 26,
        Object.assign({}, categoryAxis(context, uniqueSlots), {
          tickvals: uniqueSlots.map((uniqueSlot, index) => index).filter((index) => index % upper === 0),
          ticktext: uniqueSlots.filter((uniqueSlot, index) => index % upper === 0).map(context.safe),
          tickangle: 0,
          showline: false,
        }),
        {
          range: [uniqueColumns.length - 0.5, -0.5],
          tickvals: uniqueColumns.map((uniqueColumn, index) => index),
          ticktext: uniqueColumns.map((uniqueColumn) => context.safe(shortText(uniqueColumn, 22))),
          showgrid: false,
          showline: false,
        },
      );
      report.put(axis, {
        type: "heatmap",
        x: uniqueSlots.map((uniqueSlot, index) => index),
        y: uniqueColumns.map((uniqueColumn, index) => index),
        z: uniqueColumns.map((uniqueColumn) =>
          uniqueSlots.map((uniqueSlot) => {
            const kept = validRecords.filter(
              (validRecord) => validRecord.c === uniqueColumn && validRecord.slot === uniqueSlot,
            );
            if (kept.length) {
              return Math.max(...kept.map((item) => (item.ng ? 2 : item.near ? 1 : 0)));
            } else {
              return null;
            }
          }),
        ),
        zmin: 0,
        zmax: 2,
        xgap: 2,
        ygap: 3,
        showscale: false,
        colorscale: [
          [0, "#B7F3C2"],
          [0.33, "#B7F3C2"],
          [0.34, "#FFE270"],
          [0.66, "#FFE270"],
          [0.67, BAD],
          [1, BAD],
        ],
        hovertemplate: "%{x} · %{y}<extra></extra>",
      });
      const checkKey = (item) => `${item.slot}\0${item.c}`;
      const set = new Set(kept.map(checkKey));
      const latestChecks = (values) => [...new Map(values.map((value) => [checkKey(value), value])).values()];
      latestChecks(kept).forEach((item) =>
        report.mark(axis, uniqueSlots.indexOf(item.slot), uniqueColumns.indexOf(item.c), "✘", {
          color: "#fff",
          size: 12,
        }),
      );
      latestChecks(kept2.filter((item) => !set.has(checkKey(item)))).forEach((item) =>
        report.mark(axis, uniqueSlots.indexOf(item.slot), uniqueColumns.indexOf(item.c), "▲", {
          color: WARN,
          size: 9,
        }),
      );
      top += total + 12;
      uniqueColumns.forEach((uniqueColumn, index) => {
        const kept = validRecords.filter((validRecord) => validRecord.c === uniqueColumn);
        const settings = {
          lsl: kept[0].lo,
          usl: kept[0].hi,
        };
        const allMatch = kept.every((item) => item.lo === settings.lsl && item.hi === settings.usl);
        places(kept.flatMap((item) => item.v));
        report.panel(
          0.016,
          0.984,
          top,
          top + 150,
          uniqueColumn,
          allMatch ? spec(settings) : say("limits differ by row", "giới hạn khác nhau theo dòng"),
        );
        const axis = report.axis(
          0.078,
          0.974,
          top + 32,
          top + 138,
          {
            range: [-0.8, uniqueSlots.length - 0.2],
            showticklabels: false,
          },
          {
            range: span(
              kept.flatMap((item) => item.v),
              settings,
              0.14,
            ),
            nticks: 4,
          },
        );
        report.put(axis, {
          type: "scatter",
          mode: "lines",
          x: kept.flatMap((item) => {
            const position = uniqueSlots.indexOf(item.slot);
            return [position, position, null];
          }),
          y: kept.flatMap((item) => [Math.min(...item.v), Math.max(...item.v), null]),
          line: {
            color: rgba(GROUP_COLORS[index], 0.35),
            width: 5,
          },
        });
        report.put(axis, {
          type: "scatter",
          mode: "lines+markers",
          x: kept.map((item) => uniqueSlots.indexOf(item.slot)),
          y: kept.map((item) => mean(item.v)),
          line: {
            color: GROUP_COLORS[index],
            width: 1.3,
          },
          marker: {
            size: 6,
            color: kept.map((item) => (item.ng ? BAD : GROUP_COLORS[index])),
          },
        });
        if (allMatch) {
          specLines(report, axis, settings, "y");
        }
        kept
          .filter((item) => item.ng)
          .slice(0, 3)
          .forEach((item) =>
            report.mark(axis, uniqueSlots.indexOf(item.slot), mean(item.v), item.slot, {
              color: BAD,
              arrow: [54, 14],
              bg: "rgba(255,255,255,0.85)",
            }),
          );
        top += 160;
      });
      const repeatLabel = (item) => {
        const kept = validRecords.filter((validRecord) => checkKey(validRecord) === checkKey(item));
        if (kept.length > 1) {
          return say(` (check ${kept.indexOf(item) + 1})`, ` (lần kiểm ${kept.indexOf(item) + 1})`);
        } else {
          return "";
        }
      };
      const mapped = kept.slice(0, 8).map((item) => {
        const average = mean(item.v);
        const ratio = item.lo !== null && item.hi !== null ? (item.lo + item.hi) / 2 : null;
        const last = validRecords
          .filter(
            (validRecord) =>
              validRecord.c === item.c &&
              uniqueSlots.indexOf(validRecord.slot) < uniqueSlots.indexOf(item.slot),
          )
          .pop();
        const placesResult = places(item.v);
        return say(
          `${item.slot}, ${item.c}${repeatLabel(item)}: ${item.ng}/${item.v.length} parts out of spec (mean ${average.toFixed(placesResult)}). Stop, ${ratio !== null ? `correct by ${(ratio - average).toFixed(placesResult)}, ` : ""}measure 5 new parts, then release. Sort everything made since ${last ? last.slot : "the last good release"}.`,
          `${item.slot}, ${item.c}${repeatLabel(item)}: ${item.ng}/${item.v.length} mẫu ngoài giới hạn (trung bình ${average.toFixed(placesResult)}). Dừng, ${ratio !== null ? `chỉnh ${(ratio - average).toFixed(placesResult)}, ` : ""}đo lại 5 mẫu mới rồi mới release. Lọc hàng làm từ ${last ? last.slot : "lần release đạt gần nhất"}.`,
        );
      });
      if (kept.length > 8) {
        const items = [...new Set(kept.slice(8).map((item) => `${item.slot}, ${item.c}`))];
        const total = items.slice(0, 6).join("; ") + (items.length > 6 ? "…" : "");
        mapped.push(
          say(
            `${kept.length - 8} more checks out of spec: ${total}. Handle them the same way.`,
            `Còn ${kept.length - 8} lần kiểm nữa có mẫu ngoài giới hạn: ${total}. Xử lý như trên.`,
          ),
        );
      }
      kept2
        .sort((first, second) => second.use - first.use)
        .slice(0, 2)
        .forEach((item) =>
          mapped.push(
            say(
              `${item.slot}, ${item.c}${repeatLabel(item)}: still OK but uses ${item.use.toFixed(0)}% of the tolerance, check the setting before it goes out.`,
              `${item.slot}, ${item.c}${repeatLabel(item)}: vẫn đạt nhưng đã dùng ${item.use.toFixed(0)}% dung sai, kiểm lại thông số trước khi vượt.`,
            ),
          ),
        );
      if (!mapped.length) {
        mapped.push(
          say(
            "Every shift released first time. Keep the current start-up check.",
            "Mọi ca đều đạt ngay lần đầu. Giữ cách kiểm đầu ca hiện tại.",
          ),
        );
      }
      if (validRecords.length < uniqueColumns.length * uniqueSlots.length) {
        mapped.push(
          say(
            uniqueColumns.length * uniqueSlots.length -
              validRecords.length +
              " checks are missing in the table.",
            `Thiếu ${uniqueColumns.length * uniqueSlots.length - validRecords.length} lần kiểm trong bảng.`,
          ),
        );
      }
      context.stat(
        "Shifts released first time",
        "Ca đạt ngay lần đầu",
        `${uniqueSlots.length - stoppedSlots.length} / ${uniqueSlots.length}`,
      );
      context.stat("Shifts stopped", "Ca phải dừng", stoppedSlots.join(", ") || "0");
      return finishSheet(
        context,
        report,
        top,
        say,
        mapped,
        level,
        say("Start-of-shift release", "Release đầu ca"),
        [
          `m = ${toPython(uniqueColumns.map((uniqueColumn) => validRecords.filter((validRecord) => validRecord.c === uniqueColumn).map((item) => mean(item.v))))}`,
          `fig, ax = plt.subplots(${uniqueColumns.length}, 1, figsize=(10, ${uniqueColumns.length * 2.4}), squeeze=False)`,
          'for a, v in zip(ax[:, 0], m): a.plot(v, "o-")',
        ],
      );
    },
  });
  Extra.add("gaugesheet", {
    group: "spc",
    name: ["Gauge capability report: Cg, Cgk", "Báo cáo năng lực thiết bị đo: Cg, Cgk"],
    fn: "gauge type 1 report cg cgk",
    controls: [
      col("c", "Repeated readings of one reference part", "Cột số đo lặp trên 1 mẫu chuẩn", {
        pick: 1,
      }),
      text("ref", "Reference value", "Giá trị chuẩn của mẫu", ""),
      text("tol", "Tolerance (USL − LSL)", "Dung sai (USL − LSL)", ""),
      num("need", "Required Cg, Cgk", "Cg, Cgk yêu cầu", 1.33),
      text("res", "Resolution (optional)", "Độ phân giải (tuỳ chọn)", ""),
      ...headInputs("part", "gauge", "who"),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const validNumbers = context.num(context.v.c).filter((number) => number !== null);
      const number = parseNumber(context.v.ref);
      const toleranceNumber = parseNumber(context.v.tol);
      const requiredCg = context.n("need");
      const resolutionNumber = parseNumber(context.v.res);
      if (number === null || !Number.isFinite(number)) {
        context.fail("Enter the reference value.", "Hãy nhập giá trị chuẩn của mẫu.");
      }
      if (!(toleranceNumber > 0)) {
        context.fail("Enter the tolerance (a positive number).", "Hãy nhập dung sai (số dương).");
      }
      if (!(requiredCg > 0)) {
        context.fail("The requirement must be positive.", "Mức yêu cầu phải là số dương.");
      }
      if (validNumbers.length < 10 || new Set(validNumbers).size < 2) {
        context.fail(
          "Needs at least 10 readings that are not all equal.",
          "Cần ít nhất 10 lần đo không bằng nhau hết.",
        );
      }
      const average = mean(validNumbers);
      const callbackResult = callback2(validNumbers);
      const bias = average - number;
      const ratio = (toleranceNumber * 0.2) / (callbackResult * 6);
      const ratio2 = (toleranceNumber * 0.1 - Math.abs(bias)) / (callbackResult * 3);
      const ttest1Result = Extra.stats.ttest1(validNumbers, number, "two", 0.95);
      const maximum = Math.max(places(validNumbers), places([number]));
      const formatValue = (value, digits = maximum) => value.toFixed(digits);
      const condition2 = ratio >= requiredCg && ratio2 >= requiredCg;
      const condition = resolutionNumber === null || resolutionNumber <= toleranceNumber * 0.05 * 1.000000001;
      const chartLimits = Core.imr(validNumbers);
      const condition3 = validNumbers.length < 25;
      const level = condition2 && condition ? (chartLimits.out.length || condition3 ? "warn" : "ok") : "bad";
      const report = sheet(context, 1200);
      const product = toleranceNumber * 0.1;
      const maximum2 = Math.max(
        (callbackResult * 6 * requiredCg) / 0.2,
        (callbackResult * 3 * requiredCg + Math.abs(bias)) / 0.1,
      );
      let top = report.header(
        context.title || say("GAUGE CAPABILITY REPORT", "BÁO CÁO NĂNG LỰC THIẾT BỊ ĐO"),
        `Cg / Cgk · ${validNumbers.length} ${say("repeated readings on one reference part", "lần đo lặp trên một mẫu chuẩn")}`,
        {
          level,
          text:
            level === "bad"
              ? say("NOT CAPABLE", "CHƯA ĐẠT")
              : level === "warn"
                ? condition3
                  ? say("PRELIMINARY, MEASURE MORE", "SƠ BỘ, CẦN ĐO THÊM")
                  : say("CAPABLE, CHECK", "ĐẠT, CẦN XEM LẠI")
                : say("CAPABLE", "ĐẠT"),
        },
        reportFields(context, say, [
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
          [say("Part / characteristic", "Chi tiết / đặc tính"), context.v.part || context.head[context.v.c]],
          [say("Reference value", "Giá trị chuẩn"), String(context.v.ref)],
          [say("Tolerance", "Dung sai"), String(context.v.tol)],
          [say("Resolution", "Độ phân giải"), resolutionNumber === null ? "" : String(resolutionNumber)],
          [say("Requirement", "Yêu cầu"), `Cg, Cgk ≥ ${requiredCg}`],
        ]),
      );
      top = report.tiles(top, [
        ["Cg", two(ratio), say("repeatability", "độ lặp lại"), ratio >= requiredCg ? "ok" : "bad"],
        ["Cgk", two(ratio2), say("with bias", "gồm độ chệch"), ratio2 >= requiredCg ? "ok" : "bad"],
        [
          say("Bias", "Độ chệch"),
          `${bias > 0 ? "+" : ""}${formatValue(bias, maximum + 1)}`,
          `${((Math.abs(bias) * 100) / toleranceNumber).toFixed(2)}% ${say("of tolerance", "dung sai")}`,
          "",
        ],
        [
          say("Bias, p", "Độ chệch, p"),
          pText(ttest1Result.p),
          ttest1Result.p < 0.05
            ? say("significant", "có ý nghĩa thống kê")
            : say("not significant", "không có ý nghĩa"),
          ttest1Result.p < 0.05 ? "warn" : "ok",
        ],
        [
          say("Resolution", "Độ phân giải"),
          resolutionNumber === null ? "—" : `${((resolutionNumber * 100) / toleranceNumber).toFixed(2)}%`,
          say("of tolerance, max 5%", "của dung sai, tối đa 5%"),
          resolutionNumber === null ? "" : condition ? "ok" : "bad",
        ],
        [
          say("Smallest tolerance", "Dung sai nhỏ nhất"),
          formatValue(maximum2),
          say("this gauge can serve", "thiết bị này dùng được"),
        ],
      ]);
      report.panel(
        0.016,
        0.984,
        top,
        top + 250,
        say("Readings in order", "Số đo theo thứ tự"),
        say("dashed: reference ± 10% tolerance", "nét đứt: giá trị chuẩn ± 10% dung sai"),
      );
      const axis = report.axis(
        0.085,
        0.972,
        top + 34,
        top + 222,
        {
          range: [0, validNumbers.length + 1],
          nticks: 11,
        },
        {
          range: span(
            validNumbers,
            {
              lsl: number - product,
              usl: number + product,
            },
            0.14,
          ),
          nticks: 7,
          tickformat: `.${Math.max(0, maximum - 1)}f`,
        },
      );
      report.area(axis, 0, 1, number - product, number + product, "rgba(21,128,61,0.05)", {
        px: true,
      });
      [
        [number + product, "+10% T", "bottom"],
        [number - product, "−10% T", "top"],
      ].forEach(([part, value, part2]) => {
        report.seg(axis, 0, 1, part, part, BAD, {
          px: true,
          dash: "dash",
          above: true,
        });
        report.mark(axis, 1, part, `${value} ${formatValue(part)}`, {
          px: true,
          at: "right",
          v: part2,
          color: BAD,
          dx: -3,
        });
      });
      report.seg(axis, 0, 1, number, number, ok, {
        px: true,
      });
      report.mark(axis, 0, number, say("reference", "giá trị chuẩn"), {
        px: true,
        at: "left",
        v: "top",
        color: ok,
        dx: 3,
        dy: -8,
      });
      report.seg(axis, 0, 1, average, average, BLUE, {
        px: true,
        dash: "dot",
      });
      report.put(axis, {
        type: "scatter",
        mode: "lines+markers",
        x: validNumbers.map((validNumber, index) => index + 1),
        y: validNumbers,
        line: {
          color: rgba(BLUE, 0.5),
          width: 1.2,
        },
        marker: {
          size: 5.5,
          color: validNumbers.map((validNumber, index) => (chartLimits.out.includes(index) ? BAD : BLUE)),
        },
      });
      top += 262;
      report.panel(
        0.016,
        0.46,
        top,
        top + 220,
        say("Distribution", "Phân bố"),
        `s = ${formatValue(callbackResult, maximum + 2)}`,
      );
      report.panel(
        0.472,
        0.984,
        top,
        top + 220,
        say("Result against requirement", "Kết quả so với yêu cầu"),
        `≥ ${requiredCg}`,
      );
      const axis2 = report.axis(
        0.05,
        0.45,
        top + 34,
        top + 192,
        {
          nticks: 5,
          tickformat: `.${maximum}f`,
        },
        {
          nticks: 5,
          rangemode: "tozero",
        },
      );
      histogram(report, axis2, validNumbers, average, callbackResult, BLUE);
      report.seg(axis2, number, number, 0, 1, ok, {
        py: true,
      });
      report.seg(axis2, average, average, 0, 1, BLUE, {
        py: true,
        dash: "dot",
      });
      const axis3 = report.axis(
        0.52,
        0.972,
        top + 34,
        top + 192,
        {
          range: [Math.min(0, ratio2), Math.max(ratio, requiredCg) * 1.2],
          nticks: 6,
        },
        {
          range: [-0.6, 1.6],
          tickvals: [1, 0],
          ticktext: ["Cg", "Cgk"],
          showgrid: false,
        },
      );
      [ratio, ratio2].forEach((item, index) => {
        report.put(axis3, {
          type: "bar",
          orientation: "h",
          y: [1 - index],
          x: [item],
          width: 0.45,
          marker: {
            color: rgba(item >= requiredCg ? ok : BAD, 0.75),
          },
        });
        report.mark(axis3, Math.max(item, 0), 1 - index, two(item), {
          at: "left",
          dx: 6,
          size: 13,
          color: item >= requiredCg ? ok : BAD,
        });
      });
      report.seg(axis3, requiredCg, requiredCg, 0, 1, NAVY, {
        py: true,
        dash: "dash",
        above: true,
      });
      top += 232;
      const list = [];
      if (!condition) {
        list.push(
          say(
            "Resolution is coarser than 5% of the tolerance: choose a finer device.",
            "Độ phân giải thô hơn 5% dung sai: chọn thiết bị mịn hơn.",
          ),
        );
      }
      if (ratio < requiredCg) {
        list.push(
          say(
            `Repeatability too poor: s must drop from ${formatValue(callbackResult, maximum + 2)} to ${formatValue((toleranceNumber * 0.2) / 6 / requiredCg, maximum + 2)}. Check fixture, contact force, cleaning and temperature.`,
            `Độ lặp lại kém: s phải giảm từ ${formatValue(callbackResult, maximum + 2)} xuống ${formatValue((toleranceNumber * 0.2) / 6 / requiredCg, maximum + 2)}. Kiểm đồ gá, lực đo, vệ sinh và nhiệt độ.`,
          ),
        );
      } else if (ratio2 < requiredCg) {
        list.push(
          say(
            `Repeatability is fine, bias is too large: adjust by ${formatValue(-bias, maximum + 1)} and calibrate again.`,
            `Độ lặp lại tốt nhưng độ chệch lớn: chỉnh ${formatValue(-bias, maximum + 1)} và hiệu chuẩn lại.`,
          ),
        );
      }
      if (ttest1Result.p < 0.05 && ratio2 >= requiredCg) {
        list.push(
          say(
            `Bias ${formatValue(bias, maximum + 1)} is statistically real but small (${((Math.abs(bias) * 100) / toleranceNumber).toFixed(2)}% of tolerance): no correction needed, watch it in the stability check.`,
            `Độ chệch ${formatValue(bias, maximum + 1)} là có thật nhưng nhỏ (${((Math.abs(bias) * 100) / toleranceNumber).toFixed(2)}% dung sai): chưa cần chỉnh, theo dõi ở phép kiểm ổn định.`,
          ),
        );
      }
      if (chartLimits.out.length) {
        list.push(
          say(
            `Reading ${chartLimits.out
              .slice(0, 5)
              .map((value) => "#" + (value + 1))
              .join(", ")} is outside the control limits: check for dirt or a handling error.`,
            `Lần đo ${chartLimits.out
              .slice(0, 5)
              .map((value) => "#" + (value + 1))
              .join(", ")} vượt giới hạn kiểm soát: kiểm bụi bẩn hoặc lỗi thao tác.`,
          ),
        );
      }
      if (condition2 && condition && 20 / ratio > 10) {
        list.push(
          say(
            `Repeatability alone already uses ${(20 / ratio).toFixed(1)}% of the tolerance (6s): Gage R&R cannot be lower than that, so it may end up conditional although Cg passes.`,
            `Riêng độ lặp lại đã chiếm ${(20 / ratio).toFixed(1)}% dung sai (6s): Gage R&R không thể nhỏ hơn mức này, nên có thể chỉ đạt có điều kiện dù Cg đạt.`,
          ),
        );
      }
      if (condition2 && condition) {
        list.push(
          say(
            "Next: Gage R&R with real parts and operators, then set the stability check interval.",
            "Bước tiếp: làm Gage R&R với chi tiết và người đo thật, rồi đặt chu kỳ kiểm ổn định.",
          ),
        );
      }
      if (condition3) {
        list.unshift(
          say(
            `Only ${validNumbers.length} readings: this result is preliminary. Take 50 readings before declaring the gauge capable.`,
            `Mới có ${validNumbers.length} lần đo: kết quả chỉ là sơ bộ. Đo đủ 50 lần rồi mới kết luận thiết bị đo đạt.`,
          ),
        );
      } else if (validNumbers.length < 50) {
        list.push(
          say(
            `${validNumbers.length} readings: usable, but the usual Type 1 study has 50. Check what the customer requires.`,
            `${validNumbers.length} lần đo: dùng được, nhưng Type 1 thường đo 50 lần. Xem lại yêu cầu của khách.`,
          ),
        );
      }
      context.stat("Cg / Cgk", "Cg / Cgk", `${ratio.toFixed(3)} / ${ratio2.toFixed(3)}`);
      context.stat(
        "Mean / s",
        "Trung bình / s",
        `${formatValue(average, maximum + 1)} / ${formatValue(callbackResult, maximum + 2)}`,
      );
      context.stat(
        "Bias / p",
        "Độ chệch / p",
        `${formatValue(bias, maximum + 1)} / ${pText(ttest1Result.p)}`,
      );
      context.note(
        "Cg uses 20% of the tolerance over 6s; Cgk uses 10% of the tolerance over 3s.",
        "Cg dùng 20% dung sai chia 6s; Cgk dùng 10% dung sai chia 3s.",
      );
      return finishSheet(
        context,
        report,
        top,
        say,
        list,
        level,
        say("Gauge capability", "Năng lực thiết bị đo"),
        [
          `v = np.array(${toPython(validNumbers)}); ref, T = ${number}, ${toleranceNumber}`,
          'fig, ax = plt.subplots(figsize=(10, 5)); ax.plot(v, "o-")',
          'for q, c in ((ref, "green"), (ref + 0.1 * T, "red"), (ref - 0.1 * T, "red")): ax.axhline(q, color=c)',
        ],
      );
    },
  });
  Extra.add("grrsheet", {
    group: "spc",
    name: ["Gage R&R report (6 panels)", "Báo cáo Gage R&R (6 hình)"],
    fn: "gage r&r report msa",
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
      text("tol", "Tolerance (USL − LSL), optional", "Dung sai (USL − LSL), tuỳ chọn", ""),
      num("alpha", "Alpha to remove interaction", "Ngưỡng gộp tương tác", 0.05),
      text("cg", "Cg of the same device, optional", "Cg của cùng thiết bị, tuỳ chọn", ""),
      ...headInputs("gauge", "who"),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const measurementValues = context.num(context.v.y);
      const conditions = measurementValues.map((measurementValue) => measurementValue !== null);
      const keepRows = (values) => values.filter((value, index) => conditions[index]);
      const partLabelsKeepRows = keepRows(context.text(context.v.part));
      const keepRowsResult2 = keepRows(context.text(context.v.op));
      const keepRowsResult = keepRows(measurementValues);
      const number = parseNumber(context.v.tol);
      const alphaToRemoveInteraction = context.n("alpha");
      if (number !== null && !(number > 0)) {
        context.fail(
          "Tolerance must be a positive number or empty.",
          "Dung sai phải là số dương hoặc để trống.",
        );
      }
      if (!(alphaToRemoveInteraction >= 0) || !(alphaToRemoveInteraction <= 1)) {
        context.fail("Alpha must be between 0 and 1.", "Ngưỡng alpha phải từ 0 đến 1.");
      }
      const gageResult = Extra.gage(
        partLabelsKeepRows,
        keepRowsResult2,
        keepRowsResult,
        alphaToRemoveInteraction,
      );
      if (!gageResult) {
        context.fail(
          "Needs a balanced study: every operator measures every part the same number (≥ 2) of times.",
          "Cần thiết kế cân bằng: mỗi người đo mọi chi tiết cùng số lần (≥ 2).",
        );
      }
      if (gageResult.O.length > 6 || gageResult.P.length > 30) {
        context.fail("At most 6 operators and 30 parts.", "Tối đa 6 người đo và 30 chi tiết.");
      }
      if (!(gageResult.total > 0)) {
        context.fail("All values are equal.", "Mọi số đo bằng nhau.");
      }
      const percentOfStudy = (grr) => Math.sqrt(grr / gageResult.total) * 100;
      const percentOfTolerance = (value) => (number === null ? null : (Math.sqrt(value) * 600) / number);
      const formatPercent = (value) => (value === null ? "—" : value.toFixed(1) + "%");
      const percentOfStudyResult =
        number === null ? percentOfStudy(gageResult.grr) : percentOfTolerance(gageResult.grr);
      const gaugeStatus = (value) =>
        value === null ? "" : value <= 10 ? "ok" : value <= 30 ? "warn" : "bad";
      const gaugeStatusResult = gaugeStatus(percentOfStudyResult);
      const placesResult = places(keepRowsResult);
      const formatValue = (value, digits = placesResult) => value.toFixed(digits);
      const cellOf = (item, entry) => gageResult.cells.get(`${entry}\0${item}`);
      const differences = gageResult.O.map((item) =>
        gageResult.P.map((entry) => Math.max(...cellOf(item, entry)) - Math.min(...cellOf(item, entry))),
      );
      const averages2 = gageResult.O.map((item) => gageResult.P.map((entry) => mean(cellOf(item, entry))));
      const average = mean(differences.flat());
      const item = [0, 0, 1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078][gageResult.r];
      const item2 = [0, 0, 0.853, 0.888, 0.88, 0.864, 0.848, 0.833, 0.82, 0.808, 0.797][gageResult.r];
      if (!item) {
        context.fail("At most 10 repeats.", "Tối đa 10 lần lặp.");
      }
      const keepRowsResultAverage = mean(keepRowsResult);
      const ratio3 = (average * 3) / item / Math.sqrt(gageResult.r);
      const _ = keepRowsResultAverage + ratio3;
      const difference = keepRowsResultAverage - ratio3;
      const product = average * (1 + (item2 * 3) / item);
      const report = sheet(context, 1800);
      const lines = gageResult.O.flatMap((item, index) =>
        gageResult.P.map((entry, position) =>
          differences[index][position] > product * 1.000000001
            ? `${shortText(entry, 8)} (${shortText(item, 10)})`
            : "",
        ).filter(Boolean),
      );
      const flattenedCount = lines.length;
      const ratio2 =
        averages2.flat().filter((value) => value > _ || value < difference).length / averages2.flat().length;
      const sorted = unique(keepRowsResult).sort((first, second) => first - second);
      const minimum = Math.min(...sorted.slice(1).map((value, index) => value - sorted[index]));
      const ratio = number === null ? null : (minimum * 100) / number;
      const condition = gageResult.P.length < 10 || gageResult.O.length < 3;
      const condition2 = gageResult.pInter !== null && !gageResult.pooled;
      const level =
        gaugeStatusResult === "ok" && (condition || flattenedCount > 1) ? "warn" : gaugeStatusResult;
      let top = report.header(
        context.title || say("GAGE R&R REPORT", "BÁO CÁO GAGE R&R"),
        `${gageResult.P.length} ${say("parts", "chi tiết")} × ${gageResult.O.length} ${say("operators", "người đo")} × ${gageResult.r} ${say("repeats", "lần lặp")} · ANOVA, ${say(`interaction pooled when p > ${alphaToRemoveInteraction}`, `gộp tương tác khi p > ${alphaToRemoveInteraction}`)}`,
        {
          level,
          text:
            level === "ok"
              ? say("CAPABLE", "ĐẠT")
              : level === "warn"
                ? say("CONDITIONAL", "CÓ ĐIỀU KIỆN")
                : say("NOT CAPABLE", "CHƯA ĐẠT"),
        },
        reportFields(context, say, [
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
          [say("Characteristic", "Đặc tính"), context.head[context.v.y]],
          [
            say("Tolerance", "Dung sai"),
            number === null ? say("not given", "không nhập") : String(context.v.tol),
          ],
          [say("Judged by", "Kết luận theo"), number === null ? "%StudyVar" : "%Tolerance (6σ)"],
          [say("Guide", "Mốc"), "≤ 10% · 10–30% · > 30%"],
          [
            say("Interaction", "Tương tác"),
            gageResult.pInter === null
              ? "—"
              : `p = ${pText(gageResult.pInter)}${gageResult.pooled ? say(", pooled", ", đã gộp") : ""}`,
          ],
        ]),
      );
      top = report.tiles(top, [
        [
          "GRR %Tolerance",
          formatPercent(percentOfTolerance(gageResult.grr)),
          "6σ",
          gaugeStatus(percentOfTolerance(gageResult.grr)),
        ],
        [
          "GRR %StudyVar",
          formatPercent(percentOfStudy(gageResult.grr)),
          say("of total variation", "của biến động tổng"),
          gaugeStatus(percentOfStudy(gageResult.grr)),
        ],
        [
          "ndc",
          gageResult.ndc === null ? "—" : String(gageResult.ndc),
          say("needs ≥ 5", "cần ≥ 5"),
          gageResult.ndc >= 5 ? "ok" : number === null ? "bad" : "warn",
        ],
        [
          say("Repeatability", "Độ lặp lại"),
          formatPercent(
            number === null ? percentOfStudy(gageResult.repeat) : percentOfTolerance(gageResult.repeat),
          ),
          say("device", "do thiết bị"),
        ],
        [
          say("Reproducibility", "Độ tái lập"),
          formatPercent(
            number === null ? percentOfStudy(gageResult.reprod) : percentOfTolerance(gageResult.reprod),
          ),
          say("operators", "do người đo"),
        ],
      ]);
      const sayResult =
        number === null
          ? say("of the total variation", "biến động tổng")
          : say("of the tolerance", "dung sai");
      const sayResult3 =
        gageResult.repeat >= gageResult.reprod
          ? say("mostly from the device", "phần lớn do thiết bị")
          : say("mostly from the operators", "phần lớn do người đo");
      const validItems = [
        condition
          ? say(
              `the study is small (${gageResult.P.length} parts, ${gageResult.O.length} operators)`,
              `nghiên cứu còn nhỏ (${gageResult.P.length} chi tiết, ${gageResult.O.length} người)`,
            )
          : "",
        flattenedCount > 1
          ? say(
              `${flattenedCount} repeat ranges are above the limit`,
              `có ${flattenedCount} độ rộng R vượt giới hạn`,
            )
          : "",
      ].filter(Boolean);
      const BooleanValidItems = [
        flattenedCount === 1
          ? say(
              `the repeats of ${lines[0]} differ too much, measure that part again`,
              `các lần lặp ở ${lines[0]} chênh nhiều, nên đo lại chi tiết đó`,
            )
          : "",
        gageResult.ndc < 5
          ? say(
              `ndc ${gageResult.ndc} is below 5, so it cannot follow small process changes`,
              `ndc ${gageResult.ndc} dưới 5 nên khó thấy thay đổi nhỏ của quá trình`,
            )
          : "",
        condition2
          ? say("some operators measure certain parts differently", "có người đo khác hẳn ở vài chi tiết")
          : "",
      ].filter(Boolean);
      top = conclude(
        report,
        top,
        say,
        level,
        (gaugeStatusResult === "ok"
          ? say(
              `Measuring error takes ${formatPercent(percentOfStudyResult)} ${sayResult}, within 10%`,
              `Sai số đo chiếm ${formatPercent(percentOfStudyResult)} ${sayResult}, trong mức 10%`,
            ) +
            (validItems.length
              ? say(
                  `, but this is not final: ${validItems.join("; ")}.`,
                  `, nhưng chưa thể chốt vì: ${validItems.join("; ")}.`,
                )
              : say(
                  ": the device can be used for this characteristic.",
                  ": dùng được thiết bị cho đặc tính này.",
                ))
          : (gaugeStatusResult === "warn"
              ? say(
                  `Measuring error takes ${formatPercent(percentOfStudyResult)} ${sayResult} (10 to 30%), ${sayResult3}: use only under agreed conditions.`,
                  `Sai số đo chiếm ${formatPercent(percentOfStudyResult)} ${sayResult} (mức 10 đến 30%), ${sayResult3}: chỉ dùng khi đã thống nhất điều kiện.`,
                )
              : say(
                  `Measuring error takes ${formatPercent(percentOfStudyResult)} ${sayResult}, above 30%, ${sayResult3}: do not use this device to accept parts or to calculate Cpk.`,
                  `Sai số đo chiếm ${formatPercent(percentOfStudyResult)} ${sayResult}, vượt 30%, ${sayResult3}: không dùng thiết bị này để nhận hàng hay tính Cpk.`,
                )) +
            (validItems.length
              ? say(` Also note: ${validItems.join("; ")}.`, ` Lưu ý thêm: ${validItems.join("; ")}.`)
              : "")) +
          (BooleanValidItems.length
            ? say(` Note: ${BooleanValidItems.join("; ")}.`, ` Chú ý: ${BooleanValidItems.join("; ")}.`)
            : ""),
      );
      const sayResult2 = say("met", "đạt");
      top = trust(report, top, say, say("Can this result be trusted?", "Kết quả này có đáng tin không?"), [
        [
          say("Size of the study", "Quy mô nghiên cứu"),
          `${gageResult.P.length} × ${gageResult.O.length} × ${gageResult.r}`,
          say("10 parts × 3 operators × 2 repeats or more", "từ 10 chi tiết × 3 người × 2 lần"),
          condition ? judge("warn", say("small", "còn nhỏ")) : judge("ok", sayResult2),
        ],
        [
          say("Repeats consistent", "Các lần lặp ổn định"),
          flattenedCount
            ? shortText(lines.join(", "), 44)
            : say("no range above UCL", "không R nào vượt UCL"),
          say("no range above UCL", "không R nào vượt UCL"),
          flattenedCount ? judge("warn", say("measure again", "đo lại")) : judge("ok", sayResult2),
        ],
        [
          say("Parts cover the range", "Chi tiết trải đủ rộng"),
          `${(ratio2 * 100).toFixed(0)}% ${say("of averages outside the limits", "trung bình nằm ngoài giới hạn")}`,
          say("half or more", "từ một nửa trở lên"),
          ratio2 >= 0.5
            ? judge("ok", sayResult2)
            : judge("warn", say("parts too alike", "chi tiết quá giống nhau")),
        ],
        [
          say("Operators agree on every part", "Mọi người đo giống nhau trên từng chi tiết"),
          gageResult.pInter === null
            ? "—"
            : `${say("interaction", "tương tác")} p ${gageResult.pInter < 0.001 ? "< 0.001" : "= " + pText(gageResult.pInter)}`,
          `p ≥ ${alphaToRemoveInteraction}`,
          gageResult.pInter === null
            ? judge("none", "—")
            : condition2
              ? judge("warn", say("they differ", "có khác nhau"))
              : judge("ok", sayResult2),
        ],
        [
          say("Resolution", "Độ phân giải"),
          ratio === null
            ? say("no tolerance given", "chưa nhập dung sai")
            : `${say("step", "bước")} ${Number(minimum.toPrecision(3))} = ${ratio < 0.1 ? "< 0.1" : ratio.toFixed(1)}% ${say("of tolerance", "dung sai")}`,
          say("at most 10% of the tolerance", "không quá 10% dung sai"),
          ratio === null
            ? judge("none", say("not checked", "chưa kiểm"))
            : ratio <= 10.0001
              ? judge("ok", sayResult2)
              : judge("warn", say("too coarse", "quá thô")),
        ],
      ]);
      const settings2 = {
        "00": [0, 0],
        21: [0, 1],
        11: [1, 0],
        "01": [1, 1],
        20: [2, 0],
        10: [2, 1],
      };
      const items = [0.016, 0.506];
      const items2 = [0.494, 0.984];
      const openPanel = (amount, value2, sayResult, value3) => {
        const [value, index] = settings2[`${amount}${value2}`];
        report.panel(
          items[index],
          items2[index],
          top + value * 212,
          top + value * 212 + 200,
          sayResult,
          value3,
        );
      };
      const panelAxis = (
        amount,
        value2,
        value3,
        settings,
        [value, index] = settings2[`${amount}${value2}`],
      ) =>
        report.axis(
          items[index] + 0.062,
          items2[index] - 0.01,
          top + value * 212 + 34,
          top + value * 212 + 200 - 26,
          value3,
          settings,
        );
      const settings = {
        nticks: 5,
        tickformat: `.${Math.max(0, placesResult - 1)}f`,
      };
      openPanel(
        0,
        0,
        say("Components of variation", "Thành phần biến động"),
        number === null
          ? "%StudyVar"
          : say("light = %StudyVar, dark = %Tolerance", "nhạt = %StudyVar, đậm = %Tolerance"),
      );
      const items4 = ["GRR", say("Repeat", "Lặp lại"), say("Reprod", "Tái lập"), say("Part", "Chi tiết")];
      const items3 = [gageResult.grr, gageResult.repeat, gageResult.reprod, gageResult.part];
      const panelAxisResult = panelAxis(0, 0, categoryAxis(context, items4), {
        rangemode: "tozero",
        nticks: 6,
        ticksuffix: "%",
      });
      report.put(panelAxisResult, {
        type: "bar",
        x: [0, 1, 2, 3].map((item) => item - (number === null ? 0 : 0.19)),
        y: items3.map(percentOfStudy),
        width: 0.36,
        marker: {
          color: "#7B9FC3",
        },
      });
      if (number !== null) {
        report.put(panelAxisResult, {
          type: "bar",
          x: [0, 1, 2, 3].map((item) => item + 0.19),
          y: items3.map((item, index) => (index === 3 ? null : percentOfTolerance(item))),
          width: 0.36,
          marker: {
            color: NAVY,
          },
        });
      }
      [10, 30].forEach((item, index) =>
        report.seg(panelAxisResult, 0, 1, item, item, index ? BAD : ok, {
          px: true,
          dash: "dash",
        }),
      );
      openPanel(
        0,
        1,
        say("Measurement by part", "Số đo theo chi tiết"),
        say("dots = readings, line = mean", "chấm = số đo, đường = trung bình"),
      );
      const panelAxisResult2 = panelAxis(
        0,
        1,
        categoryAxis(context, gageResult.P, gageResult.P.length > 12 ? 3 : 6),
        settings,
      );
      report.put(panelAxisResult2, {
        type: "scatter",
        mode: "markers",
        x: partLabelsKeepRows.map((item) => gageResult.P.indexOf(item)),
        y: keepRowsResult,
        marker: {
          size: 5,
          color: rgba(BLUE, 0.4),
        },
      });
      report.put(panelAxisResult2, {
        type: "scatter",
        mode: "lines",
        x: gageResult.P.map((item, index) => index),
        y: gageResult.P.map((value) =>
          mean(keepRowsResult.filter((item, index) => partLabelsKeepRows[index] === value)),
        ),
        line: {
          color: NAVY,
          width: 1.8,
        },
      });
      const drawOperatorPanel = (value, values, sayResult, amount, values2) => {
        openPanel(value, 0, sayResult, amount);
        const panelAxisResult = panelAxis(
          value,
          0,
          {
            range: [-0.6, gageResult.O.length * gageResult.P.length - 0.4],
            tickvals: gageResult.O.map((item, index) => (index + 0.5) * gageResult.P.length - 0.5),
            ticktext: gageResult.O.map((item) => context.safe(shortText(item, 14))),
          },
          Object.assign(
            {},
            settings,
            value === 1
              ? {
                  rangemode: "tozero",
                  tickformat: `.${placesResult}f`,
                }
              : {},
          ),
        );
        gageResult.O.forEach((item, index) => {
          report.put(panelAxisResult, {
            type: "scatter",
            mode: "lines+markers",
            x: values[index].map((item, position) => index * gageResult.P.length + position),
            y: values[index],
            line: {
              color: GROUP_COLORS[index],
              width: 1.3,
            },
            marker: {
              size: values[index].map((amount) => (value === 1 && amount > product * 1.000000001 ? 9 : 5)),
              color: values[index].map((amount) =>
                value === 1 && amount > product * 1.000000001 ? BAD : GROUP_COLORS[index],
              ),
            },
          });
          if (index) {
            report.seg(
              panelAxisResult,
              index * gageResult.P.length - 0.5,
              index * gageResult.P.length - 0.5,
              0,
              1,
              "#CFCFCF",
              {
                py: true,
                width: 1,
              },
            );
          }
        });
        values2.forEach(([part, value]) =>
          report.seg(panelAxisResult, 0, 1, part, part, value, {
            px: true,
            dash: value === ok ? "solid" : "dash",
          }),
        );
      };
      drawOperatorPanel(
        1,
        differences,
        say("Range by operator", "Độ rộng R theo người đo"),
        `UCL ${formatValue(product, placesResult + 1)}`,
        [
          [average, ok],
          [product, BAD],
        ],
      );
      drawOperatorPanel(
        2,
        averages2,
        say("Average by operator", "Trung bình theo người đo"),
        say("most points should be outside", "phần lớn điểm nên nằm ngoài"),
        [
          [keepRowsResultAverage, ok],
          [_, BAD],
          [difference, BAD],
        ],
      );
      openPanel(1, 1, say("Measurement by operator", "Số đo theo người đo"));
      const panelAxisResult3 = panelAxis(1, 1, categoryAxis(context, gageResult.O, 14), settings);
      gageResult.O.forEach((value, index) =>
        drawBox(
          report,
          panelAxisResult3,
          index,
          keepRowsResult.filter((item, index) => keepRowsResult2[index] === value),
          GROUP_COLORS[index],
          true,
        ),
      );
      report.put(panelAxisResult3, {
        type: "scatter",
        mode: "lines+markers",
        x: gageResult.O.map((item, index) => index),
        y: gageResult.O.map((value) =>
          mean(keepRowsResult.filter((item, index) => keepRowsResult2[index] === value)),
        ),
        line: {
          color: NAVY,
          width: 1.4,
          dash: "dot",
        },
        marker: {
          size: 7,
          color: NAVY,
        },
      });
      openPanel(
        2,
        1,
        say("Part × operator", "Chi tiết × người đo"),
        gageResult.O.map((item, index) => shortText(item, 10)).join(" · "),
      );
      const panelAxisResult4 = panelAxis(
        2,
        1,
        categoryAxis(context, gageResult.P, gageResult.P.length > 12 ? 3 : 6),
        settings,
      );
      gageResult.O.forEach((item, index) =>
        report.put(panelAxisResult4, {
          type: "scatter",
          mode: "lines+markers",
          x: gageResult.P.map((item, index) => index),
          y: averages2[index],
          line: {
            color: GROUP_COLORS[index],
            width: 1.4,
          },
          marker: {
            size: 6,
            color: GROUP_COLORS[index],
          },
        }),
      );
      top += 636;
      const text = "right";
      top = report.table(
        top,
        [
          [say("Source", "Nguồn"), 0.026],
          ["σ", 0.42, text],
          ["6σ", 0.55, text],
          ["%Contribution", 0.69, text],
          ["%StudyVar", 0.83, text],
          ["%Tolerance", 0.974, text],
        ],
        [
          [say("Total Gage R&R", "Gage R&R tổng"), gageResult.grr, 1],
          ["   " + say("Repeatability", "Độ lặp lại"), gageResult.repeat],
          ["   " + say("Reproducibility", "Độ tái lập"), gageResult.reprod],
          [say("Part-to-part", "Giữa các chi tiết"), gageResult.part],
          [say("Total variation", "Biến động tổng"), gageResult.total, 1],
        ].map(([part, value, part2]) => [
          [part, null, part2],
          formatValue(Math.sqrt(value), placesResult + 2),
          formatValue(Math.sqrt(value) * 6, placesResult + 1),
          formatPercent((value * 100) / gageResult.total),
          formatPercent(percentOfStudy(value)),
          formatPercent(percentOfTolerance(value)),
        ]),
        22,
      );
      const averages = gageResult.O.map((value) =>
        mean(keepRowsResult.filter((item, index) => keepRowsResult2[index] === value)),
      );
      const position = averages.indexOf(Math.max(...averages));
      const minimumPosition = averages.indexOf(Math.min(...averages));
      const list = [];
      if (flattenedCount) {
        list.push(
          say(
            `Measure again: ${lines.slice(0, 5).join(", ")}${flattenedCount > 5 ? "…" : ""}. Their repeats differ more than the limit; look for a wrong reading before changing the gauge.`,
            `Đo lại: ${lines.slice(0, 5).join(", ")}${flattenedCount > 5 ? "…" : ""}. Các lần lặp chênh nhau quá giới hạn; tìm lỗi đọc nhầm trước khi sửa thiết bị.`,
          ),
        );
      }
      if (gaugeStatusResult !== "ok") {
        list.push(
          gageResult.repeat >= gageResult.reprod
            ? say(
                "Repeatability is the larger part of the measuring error: work on the device first (fixture, contact point, cleaning, resolution, maintenance).",
                "Độ lặp lại chiếm phần lớn sai số đo: xử lý thiết bị trước (đồ gá, điểm tiếp xúc, vệ sinh, độ phân giải, bảo trì).",
              )
            : say(
                "Reproducibility is the larger part of the measuring error: standardise the method and retrain the operators.",
                "Độ tái lập chiếm phần lớn sai số đo: chuẩn hoá thao tác đo và đào tạo lại người đo.",
              ),
        );
      }
      if (
        gageResult.oper > 0 &&
        (number === null ? percentOfStudy(gageResult.reprod) : percentOfTolerance(gageResult.reprod)) > 5
      ) {
        list.push(
          say(
            `${gageResult.O[position]} reads ${formatValue(averages[position] - averages[minimumPosition], placesResult + 1)} higher than ${gageResult.O[minimumPosition]} on average: watch both measure the same part and align the method.`,
            `${gageResult.O[position]} đo cao hơn ${gageResult.O[minimumPosition]} trung bình ${formatValue(averages[position] - averages[minimumPosition], placesResult + 1)}: cho hai người đo cùng một chi tiết để thống nhất thao tác.`,
          ),
        );
      }
      if (gageResult.ndc < 5) {
        list.push(
          say(
            `ndc = ${gageResult.ndc}: the gauge cannot separate the parts well, or the parts are too similar. Choose parts across the whole tolerance.`,
            `ndc = ${gageResult.ndc}: thiết bị khó phân biệt các chi tiết, hoặc chi tiết quá giống nhau. Chọn chi tiết trải khắp dung sai.`,
          ),
        );
      }
      if (condition2) {
        list.push(
          say(
            "Part × operator interaction: compare how each operator holds and locates the parts where the lines cross.",
            "Có tương tác chi tiết × người đo: so cách cầm, cách đặt của từng người ở những chi tiết có đường cắt nhau.",
          ),
        );
      }
      if (condition) {
        list.push(
          say(
            "Repeat with at least 10 parts and 3 operators before release.",
            "Làm lại với ít nhất 10 chi tiết và 3 người đo trước khi cho dùng.",
          ),
        );
      }
      if (ratio !== null && ratio > 10.0001) {
        list.push(
          say(
            "The gauge reads in steps above 10% of the tolerance: use a finer gauge.",
            "Bước đọc lớn hơn 10% dung sai: dùng thiết bị có độ phân giải tốt hơn.",
          ),
        );
      }
      if (gaugeStatusResult === "warn") {
        list.push(
          say(
            "Conditional use: agree with the customer and keep a safety margin at the limits.",
            "Dùng có điều kiện: thống nhất với khách và chừa biên an toàn ở sát giới hạn.",
          ),
        );
      }
      if (level === "ok") {
        list.push(
          say(
            "Release the gauge for this characteristic; repeat the study after repair or once a year.",
            "Cho dùng thiết bị với đặc tính này; làm lại sau sửa chữa hoặc mỗi năm.",
          ),
        );
      }
      const number2 = parseNumber(context.v.cg);
      if (number2 !== null && !(number2 > 0)) {
        context.fail("Cg must be a positive number or empty.", "Cg phải là số dương hoặc để trống.");
      }
      if (number2 !== null && number !== null && number2 >= 1.33 && gaugeStatusResult !== "ok") {
        list.push(
          say(
            `Cg = ${number2} passes but Gage R&R does not. No contradiction: Cg is one master part under ideal conditions (${(20 / number2).toFixed(1)}% of tolerance), while the real parts give ${formatPercent(percentOfTolerance(gageResult.repeat))} repeatability plus ${formatPercent(percentOfTolerance(gageResult.reprod))} from operators. Trust Gage R&R for daily use; look at part shape, surface, clamping and handling.`,
            `Cg = ${number2} đạt nhưng Gage R&R chưa đạt. Không mâu thuẫn: Cg đo một mẫu chuẩn ở điều kiện tốt nhất (${(20 / number2).toFixed(1)}% dung sai), còn trên chi tiết thật độ lặp lại là ${formatPercent(percentOfTolerance(gageResult.repeat))} và người đo thêm ${formatPercent(percentOfTolerance(gageResult.reprod))}. Khi dùng hằng ngày hãy tin Gage R&R; xem hình dạng, bề mặt chi tiết, cách kẹp và thao tác.`,
          ),
        );
      }
      if (
        number !== null &&
        gaugeStatus(percentOfStudy(gageResult.grr)) !== gaugeStatus(percentOfTolerance(gageResult.grr))
      ) {
        list.push(
          say(
            `%StudyVar (${formatPercent(percentOfStudy(gageResult.grr))}) and %Tolerance (${formatPercent(percentOfTolerance(gageResult.grr))}) give different grades: use %Tolerance for accept / reject, %StudyVar for process control.`,
            `%StudyVar (${formatPercent(percentOfStudy(gageResult.grr))}) và %Tolerance (${formatPercent(percentOfTolerance(gageResult.grr))}) xếp hạng khác nhau: dùng %Tolerance khi phân loại đạt / loại, %StudyVar khi kiểm soát quá trình.`,
          ),
        );
      }
      context.stat(
        "GRR %StudyVar / %Tolerance",
        "GRR %StudyVar / %Dung sai",
        `${formatPercent(percentOfStudy(gageResult.grr))} / ${formatPercent(percentOfTolerance(gageResult.grr))}`,
      );
      context.stat("ndc", "ndc", String(gageResult.ndc));
      context.stat(
        "Averages outside the limits",
        "Trung bình nằm ngoài giới hạn",
        `${(ratio2 * 100).toFixed(0)}%`,
      );
      return finishSheet(context, report, top, say, list, level, "Gage R&R", [
        "fig, ax = plt.subplots(figsize=(9, 5))",
        ...gageResult.O.map(
          (item, index) =>
            `ax.plot(${toPython(gageResult.P)}, ${toPython(averages2[index])}, "o-", label=${toPython(item)})`,
        ),
        "ax.legend()",
      ]);
    },
  });
  Extra.add("agreesheet", {
    group: "spc",
    name: ["Inspector assessment report (OK / NG)", "Báo cáo đánh giá người kiểm (OK / NG)"],
    fn: "attribute msa kappa inspector training report",
    controls: [
      col("s", "Sample column", "Cột mẫu", {
        pick: 0,
        any: true,
      }),
      col("a", "Inspector column", "Cột người kiểm", {
        pick: 1,
        any: true,
      }),
      col("r", "Rating column", "Cột đánh giá", {
        pick: 3,
        any: true,
      }),
      col("k", "Known answer column", "Cột đáp án chuẩn", {
        pick: 4,
        any: true,
      }),
      text("ng", "Word for a defect", "Chữ chỉ hàng lỗi", "NG"),
      headInputs("part")[0],
      headInputs("who")[0],
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const labels = ["s", "a", "r", "k"].map((item) => context.text(context.v[item]));
      const text = String(context.v.ng).trim();
      const validLabelEntries = labels[0]
        .map((item, index) => labels.map((label) => label[index]))
        .filter((labelEntry) => labelEntry.every((value) => value !== ""));
      const uniqueValues = unique(validLabelEntries.map((validLabelEntry) => validLabelEntry[0]));
      const uniqueValues2 = unique(validLabelEntries.map((validLabelEntry) => validLabelEntry[1]));
      const uniqueFlattened = unique(
        validLabelEntries.flatMap((validLabelEntry) => [validLabelEntry[2], validLabelEntry[3]]),
      );
      if (uniqueFlattened.length !== 2 || !uniqueFlattened.includes(text)) {
        context.fail(
          `Needs exactly two ratings, one of them "${text}". Found: ${uniqueFlattened.slice(0, 5).join(", ")}.`,
          `Cần đúng hai loại đánh giá, trong đó có "${text}". Đang thấy: ${uniqueFlattened.slice(0, 5).join(", ")}.`,
        );
      }
      if (uniqueValues2.length > 8 || uniqueValues.length < 5 || uniqueValues.length > 100) {
        context.fail(
          "Needs 5 to 100 samples and at most 8 inspectors.",
          "Cần 5 đến 100 mẫu và tối đa 8 người kiểm.",
        );
      }
      const map = new Map(
        validLabelEntries.map((validLabelEntry) => [validLabelEntry[0], validLabelEntry[3]]),
      );
      if (validLabelEntries.some((validLabelEntry) => map.get(validLabelEntry[0]) !== validLabelEntry[3])) {
        context.fail(
          "The known answer differs between rows of the same sample.",
          "Đáp án chuẩn của cùng một mẫu không giống nhau giữa các dòng.",
        );
      }
      const rowEntries = uniqueValues2.map((uniqueValue) =>
        uniqueValues.map((uniqueValue2) =>
          validLabelEntries
            .filter(
              (validLabelEntry) => validLabelEntry[0] === uniqueValue2 && validLabelEntry[1] === uniqueValue,
            )
            .map((row) => row[2]),
        ),
      );
      const zmax = rowEntries[0][0].length;
      if (!zmax || !!rowEntries.flat().some((row) => row.length !== zmax)) {
        context.fail(
          "Every inspector must rate every sample the same number of times.",
          "Mỗi người phải đánh giá mọi mẫu với số lần bằng nhau.",
        );
      }
      const kappaStatus = (key) => (key >= 0.9 ? "ok" : key >= 0.7 ? "warn" : "bad");
      const settings = {
        ok,
        warn: WARN,
        bad: BAD,
      };
      const rateStatus = (value, amount, value2) =>
        value === null || value <= amount ? "ok" : value <= value2 ? "warn" : "bad";
      const worstStatus = (...statuses) =>
        statuses.includes("bad") ? "bad" : statuses.includes("warn") ? "warn" : "ok";
      const formatKappa = (key) =>
        [0.9, 0.7].some((item) => key < item && Number(key.toFixed(2)) >= item)
          ? (Math.floor(key * 1000) / 1000).toFixed(3)
          : two(key);
      const records = uniqueValues2
        .map((uniqueValue, index) => {
          const plainText = rowEntries[index].flat();
          const lines = rowEntries[index].flatMap((row, index) =>
            row.map(() => map.get(uniqueValues[index])),
          );
          const validFlattenedCount = lines.filter((value) => value === text).length;
          const difference = lines.length - validFlattenedCount;
          const mapped = uniqueValues.map((uniqueValue, index) =>
            ((index) =>
              Extra.kappa.cohen(
                plainText.filter((item, position) => Math.floor(position / zmax) !== index),
                lines.filter((item, position) => Math.floor(position / zmax) !== index),
              ))(index),
          );
          const ratio = sum(mapped) / mapped.length;
          const cohenResult = Extra.kappa.cohen(plainText, lines);
          const root = Math.sqrt(
            ((uniqueValues.length - 1) / uniqueValues.length) *
              sum(mapped.map((value) => (value - ratio) ** 2)),
          );
          return {
            w: uniqueValue,
            c: rowEntries[index],
            ci: [Math.max(-1, cohenResult - root * 1.96), Math.min(1, cohenResult + root * 1.96)],
            self:
              (rowEntries[index].filter((row) => row.every((value) => value === row[0])).length * 100) /
              uniqueValues.length,
            eff:
              (rowEntries[index].filter((row, index) =>
                row.every((value) => value === map.get(uniqueValues[index])),
              ).length *
                100) /
              uniqueValues.length,
            miss: validFlattenedCount
              ? (plainText.filter((value, index) => lines[index] === text && value !== text).length * 100) /
                validFlattenedCount
              : null,
            fa: difference
              ? (plainText.filter((value, index) => lines[index] !== text && value === text).length * 100) /
                difference
              : null,
            k: cohenResult,
          };
        })
        .map((item) => ({
          ...item,
          lv: worstStatus(
            kappaStatus(item.k),
            item.miss === null ? "warn" : rateStatus(item.miss, 2, 5),
            rateStatus(item.fa, 5, 10),
            rateStatus(100 - item.eff, 10, 20),
          ),
        }));
      const validValueCount = uniqueValues.filter((uniqueValue) => map.get(uniqueValue) === text).length;
      const total2 = records.reduce((total, record) => (record.k < total.k ? record : total));
      const fleissResult =
        uniqueValues2.length * zmax < 2
          ? null
          : Extra.kappa.fleiss(
              uniqueValues.map((uniqueValue, index) =>
                uniqueFlattened.map((value) =>
                  sum(
                    rowEntries.map((rowEntry) => rowEntry[index].filter((amount) => amount === value).length),
                  ),
                ),
              ),
            );
      const ratio =
        (uniqueValues.filter((uniqueValue, index) =>
          rowEntries.every((rowEntry) => rowEntry[index].every((value) => value === map.get(uniqueValue))),
        ).length *
          100) /
        uniqueValues.length;
      const level = worstStatus(...records.map((record) => record.lv));
      const report = sheet(context, 1500);
      const formatPercent = (value) => (value === null ? "—" : value.toFixed(1) + "%");
      let top = report.header(
        context.title || say("INSPECTOR ASSESSMENT REPORT", "BÁO CÁO ĐÁNH GIÁ NGƯỜI KIỂM"),
        `${uniqueValues.length} ${say("samples", "mẫu")} × ${uniqueValues2.length} ${say("inspectors", "người")} × ${zmax} ${say("rounds", "lần")}`,
        {
          level,
          text:
            level === "ok"
              ? say("ALL QUALIFIED", "ĐẠT TẤT CẢ")
              : level === "warn"
                ? say("CONDITIONAL", "CÓ ĐIỀU KIỆN")
                : say("TRAINING NEEDED", "CẦN ĐÀO TẠO LẠI"),
        },
        reportFields(context, say, [
          [say("Part / defect", "Chi tiết / loại lỗi"), context.v.part],
          [say("Qualified when", "Đạt khi"), say("kappa ≥ 0.9 · missed ≤ 2%", "kappa ≥ 0.9 · bỏ sót ≤ 2%")],
          [
            say("and at the same time", "và đồng thời"),
            say("false alarm ≤ 5% · correct ≥ 90%", "báo nhầm ≤ 5% · đúng ≥ 90%"),
          ],
        ]),
      );
      top = report.tiles(top, [
        [say("Lowest kappa", "Kappa thấp nhất"), formatKappa(total2.k), total2.w, kappaStatus(total2.k)],
        [
          say("Fleiss' kappa", "Fleiss kappa"),
          fleissResult === null ? "—" : formatKappa(fleissResult),
          fleissResult === null
            ? say("needs 2 ratings", "cần từ 2 lượt chấm")
            : say("everyone together", "cả nhóm"),
          fleissResult === null ? "" : kappaStatus(fleissResult),
        ],
        [
          say("All correct, every round", "Cả nhóm đúng mọi lần"),
          formatPercent(ratio),
          say("inspectors together", "tính chung mọi người"),
        ],
        [
          say("Worst miss rate", "Bỏ sót lỗi cao nhất"),
          validValueCount ? formatPercent(Math.max(...records.map((record) => record.miss ?? 0))) : "—",
          validValueCount
            ? say("bad part passed", "lỗi mà cho qua")
            : say("no defect sample", "không có mẫu lỗi"),
          validValueCount ? rateStatus(Math.max(...records.map((record) => record.miss ?? 0)), 2, 5) : "warn",
        ],
        [
          say("Worst false alarm", "Báo nhầm cao nhất"),
          formatPercent(Math.max(...records.map((record) => record.fa ?? 0))),
          say("good part rejected", "tốt mà loại"),
          rateStatus(Math.max(...records.map((record) => record.fa ?? 0)), 5, 10),
        ],
        [
          say("Samples", "Số mẫu"),
          String(uniqueValues.length),
          `${validValueCount} ${say("defects", "mẫu lỗi")} · ${say("usual", "mốc")} 25 / 50`,
          uniqueValues.length >= 50 ? "ok" : uniqueValues.length >= 25 ? "" : "warn",
        ],
      ]);
      report.panel(
        0.016,
        0.494,
        top,
        top + 220,
        say("Kappa against the known answer", "Kappa so với đáp án chuẩn"),
      );
      report.panel(
        0.506,
        0.984,
        top,
        top + 220,
        say("Error rates", "Tỉ lệ sai"),
        `■ ${say("missed", "bỏ sót")}   □ ${say("false alarm", "báo nhầm")}`,
      );
      const axis = report.axis(0.06, 0.484, top + 34, top + 194, categoryAxis(context, uniqueValues2, 12), {
        range: [Math.min(0, total2.k), 1.12],
        nticks: 6,
      });
      report.area(axis, 0, 1, 0.9, 1.12, "rgba(21,128,61,0.08)", {
        px: true,
      });
      report.area(axis, 0, 1, 0.7, 0.9, "rgba(245,112,0,0.08)", {
        px: true,
      });
      records.forEach((record, index) => {
        report.put(axis, {
          type: "bar",
          x: [index],
          y: [record.k],
          width: 0.5,
          marker: {
            color: rgba(settings[kappaStatus(record.k)], 0.8),
          },
        });
        report.mark(axis, index, Math.max(0, record.k), formatKappa(record.k), {
          v: "bottom",
          color: settings[kappaStatus(record.k)],
          size: 13,
        });
      });
      const axis3 = report.axis(0.55, 0.974, top + 34, top + 194, categoryAxis(context, uniqueValues2, 12), {
        rangemode: "tozero",
        ticksuffix: "%",
        nticks: 5,
      });
      report.put(axis3, {
        type: "bar",
        x: uniqueValues2.map((uniqueValue, index) => index - 0.19),
        y: records.map((record) => record.miss),
        width: 0.36,
        marker: {
          color: rgba(BAD, 0.8),
        },
      });
      report.put(axis3, {
        type: "bar",
        x: uniqueValues2.map((uniqueValue, index) => index + 0.19),
        y: records.map((record) => record.fa),
        width: 0.36,
        marker: {
          color: "#DCB87A",
        },
      });
      top += 232;
      const sortedIndexes = uniqueValues
        .map((uniqueValue, index) => index)
        .sort(
          (first, second) =>
            (map.get(uniqueValues[first]) === text) - (map.get(uniqueValues[second]) === text) ||
            first - second,
        );
      const total3 = 60 + uniqueValues2.length * 28;
      report.panel(
        0.016,
        0.984,
        top,
        top + total3,
        say("Every sample, every inspector", "Từng mẫu, từng người"),
        say("colour = number of wrong ratings", "màu = số lần chấm sai"),
      );
      const axis2 = report.axis(
        0.1,
        0.974,
        top + 32,
        top + total3 - 28,
        {
          range: [-0.5, uniqueValues.length - 0.5],
          tickvals: sortedIndexes
            .map((sortedIndex, index) => index)
            .filter((index) => index % Math.ceil(uniqueValues.length / 15) === 0),
          ticktext: sortedIndexes
            .map((sortedIndex) => context.safe(shortText(uniqueValues[sortedIndex], 6)))
            .filter((safeResult, index) => index % Math.ceil(uniqueValues.length / 15) === 0),
          showline: false,
        },
        {
          range: [uniqueValues2.length - 0.5, -0.5],
          tickvals: uniqueValues2.map((uniqueValue, index) => index),
          ticktext: uniqueValues2.map((uniqueValue) => context.safe(shortText(uniqueValue, 12))),
          showgrid: false,
          showline: false,
        },
      );
      report.put(axis2, {
        type: "heatmap",
        x: sortedIndexes.map((sortedIndex, index) => index),
        y: uniqueValues2.map((uniqueValue, index) => index),
        z: rowEntries.map((rowEntry) =>
          sortedIndexes.map(
            (sortedIndex) =>
              rowEntry[sortedIndex].filter((value) => value !== map.get(uniqueValues[sortedIndex])).length,
          ),
        ),
        zmin: 0,
        zmax,
        colorscale: [
          [0, "#DAF8DF"],
          [0.01, "#FFEE99"],
          [1, BAD],
        ],
        showscale: false,
        xgap: 2,
        ygap: 3,
      });
      const keptCount = sortedIndexes.filter(
        (sortedIndex) => map.get(uniqueValues[sortedIndex]) !== text,
      ).length;
      report.seg(axis2, keptCount - 0.5, keptCount - 0.5, 0, 1, NAVY, {
        py: true,
        width: 2,
        above: true,
      });
      report.mark(
        axis2,
        keptCount - 0.5,
        1,
        `${uniqueFlattened.find((value) => value !== text)} ← | → ${text}`,
        {
          py: true,
          v: "bottom",
          color: NAVY,
        },
      );
      top += total3 + 12;
      const text2 = "right";
      top = report.table(
        top,
        [
          [say("Inspector", "Người kiểm"), 0.026],
          [say("Same every round", "Giống nhau mọi lần"), 0.33, text2],
          [say("Correct every round", "Đúng mọi lần"), 0.46, text2],
          [say("Missed", "Bỏ sót"), 0.55, text2],
          [say("False alarm", "Báo nhầm"), 0.65, text2],
          ["Kappa (95%)", 0.83, text2],
          [say("Decision", "Kết luận"), 0.974, text2],
        ],
        records.map((record) => [
          [shortText(record.w, 24), null, true],
          formatPercent(record.self),
          [
            formatPercent(record.eff),
            record.eff < 90 ? settings[rateStatus(100 - record.eff, 10, 20)] : null,
          ],
          [formatPercent(record.miss), record.miss > 2 ? settings[rateStatus(record.miss, 2, 5)] : null],
          [formatPercent(record.fa), record.fa > 5 ? settings[rateStatus(record.fa, 5, 10)] : null],
          [
            `${formatKappa(record.k)} (${two(record.ci[0])}…${two(record.ci[1])})`,
            settings[kappaStatus(record.k)],
            true,
          ],
          [
            record.lv === "ok"
              ? "✔ " + say("qualified", "đạt")
              : record.lv === "warn"
                ? "▲ " + say("conditional", "có điều kiện")
                : "✘ " + say("retrain", "đào tạo lại"),
            settings[record.lv],
            true,
          ],
        ]),
      );
      const sortedItems = uniqueValues
        .map((uniqueValue, index) => [
          uniqueValue,
          sum(
            rowEntries.map(
              (rowEntry) => rowEntry[index].filter((value) => value !== map.get(uniqueValue)).length,
            ),
          ),
        ])
        .sort((first, second) => second[1] - first[1]);
      const inspectorFindings = (item) =>
        [
          item.miss === null &&
            say("misses not tested, no defect sample", "chưa kiểm được bỏ sót vì không có mẫu lỗi"),
          kappaStatus(item.k) !== "ok" && `kappa ${formatKappa(item.k)}`,
          item.miss > 2 && say(`missed ${formatPercent(item.miss)}`, `bỏ sót ${formatPercent(item.miss)}`),
          item.fa > 5 && say(`false alarm ${formatPercent(item.fa)}`, `báo nhầm ${formatPercent(item.fa)}`),
          item.eff < 90 &&
            say(`correct every round ${formatPercent(item.eff)}`, `đúng mọi lần ${formatPercent(item.eff)}`),
        ]
          .filter(Boolean)
          .join(", ");
      const _ = records
        .filter((record) => record.lv === "bad")
        .map((validRecord) =>
          say(
            `${validRecord.w}: ${inspectorFindings(validRecord)}. Stop deciding alone. Retrain with boundary samples, then test again with new samples.`,
            `${validRecord.w}: ${inspectorFindings(validRecord)}. Tạm không tự quyết định. Đào tạo lại bằng mẫu giới hạn, sau đó thi lại bằng mẫu mới.`,
          ),
        );
      records
        .filter((record) => record.lv === "warn")
        .forEach((validRecord) =>
          _.push(
            say(
              `${validRecord.w}: conditional (${inspectorFindings(validRecord)}). Give extra practice on ${(validRecord.miss ?? 0) >= (validRecord.fa ?? 0) ? "missed defects" : "false alarms"} and test again.`,
              `${validRecord.w}: có điều kiện (${inspectorFindings(validRecord)}). Luyện thêm phần ${(validRecord.miss ?? 0) >= (validRecord.fa ?? 0) ? "bỏ sót lỗi" : "báo nhầm"} rồi thi lại.`,
            ),
          ),
        );
      if (uniqueValues.length < 50) {
        _.push(
          uniqueValues.length < 25
            ? say(
                `Only ${uniqueValues.length} samples: treat this as practice. Use at least 25 for a quick check and 50 to certify an inspector.`,
                `Mới có ${uniqueValues.length} mẫu: chỉ nên coi là luyện tập. Kiểm nhanh cần từ 25 mẫu, chứng nhận người kiểm nên dùng 50 mẫu.`,
              )
            : say(
                `${uniqueValues.length} samples are enough for a quick or periodic check; use 50 to certify a new inspector or a new defect mode.`,
                `${uniqueValues.length} mẫu đủ để kiểm nhanh hoặc kiểm định kỳ; khi chứng nhận người mới hoặc mode lỗi mới thì nên dùng 50 mẫu.`,
              ),
        );
      }
      if (validValueCount) {
        if (validValueCount < 15) {
          _.push(
            say(
              `Only ${validValueCount} defect samples: even with no miss, the true miss rate could be up to ${((1 - 0.05 ** (1 / validValueCount)) * 100).toFixed(0)}% (95%). For a new defect mode, collect more defect samples, borderline ones included.`,
              `Chỉ có ${validValueCount} mẫu lỗi: dù không bỏ sót lần nào, tỉ lệ bỏ sót thật vẫn có thể tới ${((1 - 0.05 ** (1 / validValueCount)) * 100).toFixed(0)}% (mức tin 95%). Với mode lỗi mới, hãy gom thêm mẫu lỗi, gồm cả mẫu sát ranh giới.`,
            ),
          );
        }
      } else {
        _.push(
          say(
            "There is no defect sample, so nobody knows whether defects would be found. Add defect samples and repeat the test.",
            "Không có mẫu lỗi nào nên chưa biết người kiểm có bắt được lỗi hay không. Thêm mẫu lỗi rồi kiểm lại.",
          ),
        );
      }
      const total = records.reduce((total, record) =>
        (record.miss ?? 0) > (total.miss ?? 0) ? record : total,
      );
      if (total.miss > 5) {
        _.push(
          say(
            `${total.w} passes ${formatPercent(total.miss)} of the defects: recheck recent lots inspected by this person.`,
            `${total.w} bỏ sót ${formatPercent(total.miss)} hàng lỗi: kiểm lại các lô gần đây do người này kiểm.`,
          ),
        );
      }
      if (sortedItems[0][1]) {
        _.push(
          say(
            `Most confusing samples: ${sortedItems
              .filter((sortedItem) => sortedItem[1])
              .slice(0, 3)
              .map((row) => `${row[0]} (${row[1]}×)`)
              .join(", ")}. Use them as training examples and make the criterion clearer.`,
            `Mẫu dễ nhầm nhất: ${sortedItems
              .filter((sortedItem) => sortedItem[1])
              .slice(0, 3)
              .map((row) => `${row[0]} (${row[1]} lần)`)
              .join(", ")}. Dùng làm mẫu dạy và viết lại tiêu chí cho rõ.`,
          ),
        );
      }
      if (level === "ok") {
        _.push(
          say(
            "All inspectors qualified; plan the next refresh test.",
            "Mọi người đều đạt; đặt lịch kiểm tra lại định kỳ.",
          ),
        );
      }
      records.forEach((record) =>
        context.stat(
          `${record.w}: kappa / missed / false alarm`,
          `${record.w}: kappa / bỏ sót / báo nhầm`,
          `${record.k.toFixed(3)} / ${formatPercent(record.miss)} / ${formatPercent(record.fa)}`,
        ),
      );
      if (zmax > 1) {
        records.forEach((record) =>
          context.stat(
            `${record.w}: kappa between own rounds`,
            `${record.w}: kappa giữa các lần tự chấm`,
            Extra.kappa
              .fleiss(
                record.c.map((row) =>
                  uniqueFlattened.map((value) => row.filter((amount) => amount === value).length),
                ),
              )
              .toFixed(3),
          ),
        );
      }
      records.forEach((record) =>
        context.stat(
          `${record.w}: kappa 95%`,
          `${record.w}: kappa 95%`,
          `${record.ci[0].toFixed(3)} … ${record.ci[1].toFixed(3)}`,
        ),
      );
      context.stat("Fleiss' kappa", "Fleiss kappa", fleissResult === null ? "—" : fleissResult.toFixed(3));
      return finishSheet(
        context,
        report,
        top,
        say,
        _,
        level,
        say("Inspector assessment", "Đánh giá người kiểm"),
        [
          "fig, ax = plt.subplots(figsize=(8, 5))",
          `ax.bar(${toPython(uniqueValues2)}, ${toPython(records.map((record) => record.k))})`,
          'ax.axhline(0.9, color="green", ls="--"); ax.axhline(0.7, color="orange", ls="--")',
        ],
      );
    },
  });
  Extra.add("lifesheet", {
    group: "spc",
    name: [
      "Life test report (Weibull, design comparison)",
      "Báo cáo thử tuổi thọ (Weibull, so sánh thiết kế)",
    ],
    fn: "weibull reliability life report b10",
    controls: [
      col("c", "Life column (hours, cycles…)", "Cột tuổi thọ (giờ, chu kỳ…)"),
      col(
        "s",
        "Status: 1 = failed, 0 = running (optional)",
        "Trạng thái: 1 = hỏng, 0 = còn chạy (tuỳ chọn)",
        {
          pick: 1,
          optional: true,
        },
      ),
      col("g", "Design column, optional", "Cột thiết kế, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("need", "Required B10 life, optional", "B10 yêu cầu, tuỳ chọn", ""),
      headInputs("part")[0],
      headInputs("who")[0],
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const lifeValues = context.num(context.v.c);
      const statusValues = context.v.s >= 0 ? context.num(context.v.s) : lifeValues.map(() => 1);
      const designLabels =
        context.v.g >= 0 ? context.text(context.v.g) : lifeValues.map(() => say("Test", "Lô thử"));
      const number = parseNumber(context.v.need);
      if (number !== null && !(number > 0)) {
        context.fail(
          "Required life must be positive or empty.",
          "Tuổi thọ yêu cầu phải là số dương hoặc để trống.",
        );
      }
      if (
        statusValues.some(
          (statusValue, index) => lifeValues[index] !== null && statusValue !== 0 && statusValue !== 1,
        )
      ) {
        context.fail("Status must be 1 or 0.", "Trạng thái chỉ được là 1 hoặc 0.");
      }
      const uniqueValues = unique(
        designLabels.filter((designLabel, index) => designLabel && lifeValues[index] !== null),
      );
      if (!uniqueValues.length) {
        context.fail(
          "No usable data row: check the chosen columns and the decimal mark.",
          "Không có dòng nào dùng được: kiểm lại cột đã chọn và dấu thập phân.",
        );
      }
      if (uniqueValues.length > 4) {
        context.fail("At most 4 designs.", "Tối đa 4 thiết kế.");
      }
      const mapped = uniqueValues.map((uniqueValue, index) => {
        const validIndexes = lifeValues
          .map((lifeValue, index) => index)
          .filter((index) => lifeValues[index] !== null && designLabels[index] === uniqueValue);
        const lifeValues2 = validIndexes.map((validIndex) => lifeValues[validIndex]);
        const conditions = validIndexes.map((validIndex) => statusValues[validIndex] === 1);
        const weibullResult = Spc.weibull(lifeValues2, conditions);
        if (!weibullResult) {
          context.fail(
            `"${uniqueValue}" needs at least 2 different failure times, all above 0. With few or no failures, use "Weibayes" (known β) or "Reliability test plan".`,
            `"${uniqueValue}" cần ít nhất 2 thời điểm hỏng khác nhau, đều lớn hơn 0. Nếu ít hoặc chưa có mẫu hỏng, hãy dùng "Weibayes" (biết trước β) hoặc "Kế hoạch thử độ tin cậy".`,
          );
        }
        return {
          g: uniqueValue,
          T: lifeValues2,
          F: conditions,
          w: weibullResult,
          b: weibullResult.life(0.1),
          bi: weibullResult.lifeRange(0.1),
          color: GROUP_COLORS[index],
        };
      });
      const total = mapped.reduce((total, item) => (item.b > total.b ? item : total));
      const firstMapped = mapped[0];
      const formatLife = (value) => (value >= 100 ? value.toFixed(0) : value.toPrecision(3));
      const meetsTarget = (item) => number === null || item.bi[0] >= number;
      const level =
        number === null ? "none" : mapped.some(meetsTarget) ? "ok" : total.b >= number ? "warn" : "bad";
      const report = sheet(context, 1300);
      const headEntry = context.head[context.v.c];
      let top = report.header(
        context.title || say("LIFE TEST REPORT", "BÁO CÁO THỬ TUỔI THỌ"),
        `Weibull · ${mapped.map((item) => `${item.g}: ${item.w.r}/${item.w.n} ${say("failed", "hỏng")}`).join(" · ")}`,
        {
          level,
          text:
            number === null
              ? say("RESULT", "KẾT QUẢ")
              : level === "ok"
                ? say("CONFIRMED", "ĐẠT, CÓ BẰNG CHỨNG")
                : level === "warn"
                  ? say("NOT PROVEN", "CHƯA ĐỦ BẰNG CHỨNG")
                  : say("NOT REACHED", "CHƯA ĐẠT"),
        },
        reportFields(context, say, [
          [say("Product", "Sản phẩm"), context.v.part],
          [say("Requirement", "Yêu cầu"), number === null ? "" : `B10 ≥ ${number}`],
        ]),
      );
      top = report.tiles(
        top,
        mapped
          .flatMap((item) => [
            [
              `B10 · ${shortText(item.g, 14)}`,
              formatLife(item.b),
              `95%: ${formatLife(item.bi[0])} … ${formatLife(item.bi[1])}`,
              number === null ? "" : meetsTarget(item) ? "ok" : item.b >= number ? "warn" : "bad",
            ],
            [
              `β · ${shortText(item.g, 14)}`,
              two(item.w.beta),
              item.w.betaRange[0] > 1
                ? say("wear-out", "hỏng do mòn")
                : item.w.betaRange[1] < 1
                  ? say("early failures", "hỏng sớm")
                  : say("no clear trend", "chưa rõ kiểu hỏng"),
            ],
          ])
          .slice(0, 6),
      );
      const minimumProduct = Math.min(...mapped.flatMap((item) => [item.w.life(0.01), ...item.T])) * 0.8;
      const product = Math.max(...mapped.flatMap((item) => [item.w.life(0.99), ...item.T])) * 1.15;
      const x = Array.from(
        {
          length: 90,
        },
        (item, index) => minimumProduct * (product / minimumProduct) ** (index / 89),
      );
      const weibullScale = (probability) => Math.log(-Math.log(1 - probability));
      const sorted = [1, 2, 5]
        .flatMap((item) =>
          Array.from(
            {
              length: 19,
            },
            (entry, index) => Number((item * 10 ** (index - 6)).toPrecision(1)),
          ),
        )
        .filter((value) => value >= minimumProduct && value <= product)
        .sort((first, second) => first - second);
      const tickvals = sorted.length > 10 ? sorted.filter((item) => /^0*\.?0*1/.test(String(item))) : sorted;
      const items = [0.01, 0.05, 0.1, 0.2, 0.5, 0.8, 0.95, 0.99];
      report.panel(
        0.016,
        0.555,
        top,
        top + 330,
        say("Weibull probability plot", "Đồ thị xác suất Weibull"),
        say("points on the line = good fit", "điểm nằm sát đường = khớp tốt"),
      );
      const axis = report.axis(
        0.075,
        0.545,
        top + 34,
        top + 302,
        {
          type: "log",
          range: [Math.log10(minimumProduct), Math.log10(product)],
          showgrid: true,
          tickvals,
          ticktext: tickvals.map(String),
        },
        {
          range: [weibullScale(0.008), weibullScale(0.994)],
          tickvals: items.map(weibullScale),
          ticktext: items.map((item) => item * 100 + "%"),
        },
      );
      mapped.forEach((item) => {
        report.put(axis, {
          type: "scatter",
          mode: "lines",
          x,
          y: x.map((value) => item.w.beta * Math.log(value / item.w.eta)),
          line: {
            color: item.color,
            width: 2,
          },
        });
        report.put(axis, {
          type: "scatter",
          mode: "markers",
          x: item.w.points.map((point) => point.t),
          y: item.w.points.map((point) => weibullScale(point.F)),
          marker: {
            size: 7,
            color: item.color,
            line: {
              color: "#fff",
              width: 1,
            },
          },
        });
      });
      report.seg(axis, 0, 1, weibullScale(0.1), weibullScale(0.1), WARN, {
        px: true,
        dash: "dash",
      });
      report.mark(axis, 0, weibullScale(0.1), "B10", {
        px: true,
        at: "left",
        v: "bottom",
        dx: 3,
        color: WARN,
      });
      mapped.forEach((item, index) =>
        report.mark(axis, 1, 0.13 - index * 0.07, "● " + item.g, {
          px: true,
          py: true,
          at: "right",
          color: item.color,
          dx: -6,
        }),
      );
      report.panel(0.567, 0.984, top, top + 330, say("Reliability over time", "Độ tin cậy theo thời gian"));
      const axis2 = report.axis(
        0.625,
        0.972,
        top + 34,
        top + 302,
        {
          range: [0, product],
          nticks: 6,
        },
        {
          range: [0, 103],
          ticksuffix: "%",
          nticks: 6,
        },
      );
      const settingsX = Array.from(
        {
          length: 100,
        },
        (item, index) => (product * index) / 99,
      );
      mapped.forEach((item) =>
        report.put(axis2, {
          type: "scatter",
          mode: "lines",
          x: settingsX,
          y: settingsX.map((value) => Math.exp(-((value / item.w.eta) ** item.w.beta)) * 100),
          line: {
            color: item.color,
            width: 2.4,
          },
        }),
      );
      report.seg(axis2, 0, 1, 90, 90, WARN, {
        px: true,
        dash: "dash",
      });
      report.mark(axis2, 1, 90, "90%", {
        px: true,
        at: "right",
        v: "top",
        color: WARN,
        dx: -3,
      });
      if (number !== null) {
        report.seg(axis2, number, number, 0, 1, BAD, {
          py: true,
          dash: "dash",
        });
        report.mark(axis2, number, 0, String(number), {
          py: true,
          at: "left",
          v: "bottom",
          dx: 4,
          color: BAD,
        });
      }
      top += 342;
      const text = "right";
      top = report.table(
        top,
        [
          [say("Design", "Thiết kế"), 0.026],
          [say("Failed / total", "Hỏng / tổng"), 0.33, text],
          ["β (95%)", 0.5, text],
          ["η", 0.6, text],
          ["B10 (95%)", 0.81, text],
          ["B50", 0.89, text],
          [say("Mean life", "Trung bình"), 0.974, text],
        ],
        mapped.map((item) => [
          [item.g, item.color, true],
          `${item.w.r} / ${item.w.n}`,
          `${two(item.w.beta)} (${two(item.w.betaRange[0])} … ${two(item.w.betaRange[1])})`,
          formatLife(item.w.eta),
          [`${formatLife(item.b)} (${formatLife(item.bi[0])} … ${formatLife(item.bi[1])})`, null, true],
          formatLife(item.w.life(0.5)),
          formatLife(item.w.mttf),
        ]),
      );
      const list = [];
      if (total !== firstMapped) {
        const condition = total.bi[0] > firstMapped.bi[1];
        list.push(
          say(
            `${total.g} lasts longer: B10 ${formatLife(total.b)} against ${formatLife(firstMapped.b)} (×${(total.b / firstMapped.b).toFixed(2)}). ${condition ? "The 95% intervals do not overlap: choose this design." : "The 95% intervals overlap: promising, not proven. Test more samples before deciding."}`,
            `${total.g} bền hơn: B10 ${formatLife(total.b)} so với ${formatLife(firstMapped.b)} (×${(total.b / firstMapped.b).toFixed(2)}). ${condition ? "Hai khoảng 95% không chồng nhau: chọn thiết kế này." : "Hai khoảng 95% còn chồng nhau: có triển vọng nhưng chưa chắc chắn. Thử thêm mẫu trước khi quyết định."}`,
          ),
        );
      }
      mapped
        .filter((item) => item.w.betaRange[0] > 1)
        .slice(0, 1)
        .forEach((item) =>
          list.push(
            say(
              `β > 1 (${item.g}): failures come from wear or fatigue. Examine the failed parts and plan replacement before B10.`,
              `β > 1 (${item.g}): hỏng do mòn hoặc mỏi. Mổ xẻ mẫu hỏng và lập lịch thay trước mốc B10.`,
            ),
          ),
        );
      mapped
        .filter((item) => item.w.betaRange[1] < 1)
        .slice(0, 1)
        .forEach((item) =>
          list.push(
            say(
              `β < 1 (${item.g}): early failures. Look for assembly or material defects, consider burn-in.`,
              `β < 1 (${item.g}): hỏng sớm. Tìm lỗi lắp ráp hoặc vật liệu, cân nhắc chạy rà.`,
            ),
          ),
        );
      if (number !== null) {
        mapped.forEach((item) =>
          list.push(
            meetsTarget(item)
              ? say(
                  `${item.g}: lower B10 limit ${formatLife(item.bi[0])} ≥ ${number}, requirement met at 95% confidence.`,
                  `${item.g}: cận dưới B10 ${formatLife(item.bi[0])} ≥ ${number}, đạt yêu cầu ở mức tin 95%.`,
                )
              : item.b >= number
                ? say(
                    `${item.g}: B10 estimate is enough, but the lower limit ${formatLife(item.bi[0])} is below ${number}. Add samples or test longer.`,
                    `${item.g}: B10 ước lượng đủ, nhưng cận dưới ${formatLife(item.bi[0])} thấp hơn ${number}. Thêm mẫu hoặc thử lâu hơn.`,
                  )
                : item.bi[1] >= number
                  ? say(
                      `${item.g}: B10 ${formatLife(item.b)} is below ${number}, but the 95% interval still reaches ${formatLife(item.bi[1])}. Too little evidence to reject the design: test more samples and study the failed parts first.`,
                      `${item.g}: B10 ${formatLife(item.b)} thấp hơn ${number}, nhưng khoảng 95% còn tới ${formatLife(item.bi[1])}. Chưa đủ bằng chứng để loại thiết kế: thử thêm mẫu và xem kỹ mẫu hỏng trước.`,
                    )
                  : say(
                      `${item.g}: B10 ${formatLife(item.b)} is below ${number}. Improve the design.`,
                      `${item.g}: B10 ${formatLife(item.b)} thấp hơn ${number}. Cần cải tiến thiết kế.`,
                    ),
          ),
        );
      }
      const kept = mapped.filter((item) => item.w.r < item.w.n);
      if (kept.length) {
        list.push(
          say(
            `${sum(kept.map((item) => item.w.n - item.w.r))} samples were still running at the end; they are included as unfailed, not discarded.`,
            `${sum(kept.map((item) => item.w.n - item.w.r))} mẫu còn chạy khi dừng thử; đã tính là chưa hỏng, không bỏ đi.`,
          ),
        );
      }
      mapped.forEach((item) =>
        context.stat(
          `${item.g}: β / η / B10`,
          `${item.g}: β / η / B10`,
          `${item.w.beta.toFixed(3)} / ${formatLife(item.w.eta)} / ${formatLife(item.b)}`,
        ),
      );
      return finishSheet(
        context,
        report,
        top,
        say,
        list,
        level,
        `${say("Life test", "Thử tuổi thọ")}: ${headEntry}`,
        [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `x = np.linspace(0, ${product}, 200)`,
          ...mapped.map(
            (item) => `ax.plot(x, np.exp(-(x / ${item.w.eta}) ** ${item.w.beta}), label=${toPython(item.g)})`,
          ),
          "ax.legend()",
        ],
      );
    },
  });
  Extra.add("trainsheet", {
    group: "tests",
    name: ["Training result report (before / after)", "Báo cáo hiệu quả đào tạo (trước / sau)"],
    fn: "training before after paired report",
    controls: [
      col("n", "Name / code column", "Cột tên / mã học viên", {
        any: true,
        id_ok: true,
      }),
      col("a", "Score before", "Điểm trước", {
        pick: 0,
      }),
      col("b", "Score after", "Điểm sau", {
        pick: 1,
      }),
      num("need", "Pass score", "Điểm đạt", 70),
      text("course", "Course name", "Tên khoá học", ""),
      headInputs("who")[0],
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const nameLabels = context.text(context.v.n);
      const scoreBeforeValues = context.num(context.v.a);
      const scoreAfterValues = context.num(context.v.b);
      const passScore = context.n("need");
      const validIndexes = nameLabels
        .map((nameLabel, index) => index)
        .filter((index) => scoreBeforeValues[index] !== null && scoreAfterValues[index] !== null);
      if (context.v.a === context.v.b) {
        context.fail(
          "Before and after must be different columns.",
          "Điểm trước và sau phải là hai cột khác nhau.",
        );
      }
      if (validIndexes.length < 5 || validIndexes.length > 60) {
        context.fail("Needs 5 to 60 people with both scores.", "Cần 5 đến 60 người có đủ hai điểm.");
      }
      if (!Number.isFinite(passScore)) {
        context.fail("Enter the pass score.", "Hãy nhập điểm đạt.");
      }
      const sortedRecords = validIndexes
        .map((validIndex) => ({
          n: nameLabels[validIndex] || "#" + (validIndex + 1),
          a: scoreBeforeValues[validIndex],
          b: scoreAfterValues[validIndex],
          d: scoreAfterValues[validIndex] - scoreBeforeValues[validIndex],
        }))
        .sort((first, second) => first.b - second.b);
      const differences = sortedRecords.map((sortedRecord) => sortedRecord.d);
      if (new Set(differences).size < 2) {
        context.fail(
          "Every person changed by the same amount: no test possible.",
          "Mọi người thay đổi như nhau: không kiểm định được.",
        );
      }
      const ttest1Result = Extra.stats.ttest1(differences, 0, "two", 0.95);
      const keptCount = sortedRecords.filter((sortedRecord) => sortedRecord.a >= passScore).length;
      const keptCount2 = sortedRecords.filter((sortedRecord) => sortedRecord.b >= passScore).length;
      const kept = sortedRecords.filter((sortedRecord) => sortedRecord.b < passScore);
      const kept2 = sortedRecords.filter((sortedRecord) => sortedRecord.d <= 0);
      const sortedRecordCount = sortedRecords.length;
      const condition = ttest1Result.p < 0.05 && ttest1Result.mean > 0;
      const level = condition ? (kept.length ? "warn" : "ok") : "bad";
      const report = sheet(context, 1300);
      let top = report.header(
        context.title || say("TRAINING RESULT REPORT", "BÁO CÁO HIỆU QUẢ ĐÀO TẠO"),
        `${sortedRecordCount} ${say("people, scores before and after", "học viên, điểm trước và sau")}`,
        {
          level,
          text: condition
            ? kept.length
              ? say(`${kept.length} TO FOLLOW UP`, `CÒN ${kept.length} CẦN KÈM`)
              : say("EFFECTIVE", "HIỆU QUẢ")
            : say("NO CLEAR EFFECT", "CHƯA THẤY HIỆU QUẢ"),
        },
        reportFields(context, say, [
          [say("Course", "Khoá học"), context.v.course],
          [say("Pass score", "Điểm đạt"), `≥ ${passScore}`],
        ]),
      );
      top = report.tiles(top, [
        [
          say("Average gain", "Tăng trung bình"),
          `${ttest1Result.mean > 0 ? "+" : ""}${ttest1Result.mean.toFixed(1)}`,
          `95%: ${ttest1Result.lo.toFixed(1)} … ${ttest1Result.hi.toFixed(1)}`,
          condition ? "ok" : "bad",
        ],
        [
          say("Paired t-test, p", "Kiểm định t ghép cặp, p"),
          pText(ttest1Result.p),
          `t = ${ttest1Result.t.toFixed(2)}`,
          condition ? "ok" : "bad",
        ],
        [
          say("Pass rate before", "Tỉ lệ đạt trước"),
          `${((keptCount * 100) / sortedRecordCount).toFixed(0)}%`,
          `${keptCount} / ${sortedRecordCount}`,
        ],
        [
          say("Pass rate after", "Tỉ lệ đạt sau"),
          `${((keptCount2 * 100) / sortedRecordCount).toFixed(0)}%`,
          `${keptCount2} / ${sortedRecordCount}`,
          kept.length ? "warn" : "ok",
        ],
        [
          say("Did not improve", "Không tiến bộ"),
          String(kept2.length),
          say("people", "người"),
          kept2.length ? "warn" : "ok",
        ],
      ]);
      const maximum = Math.max(320, 62 + sortedRecordCount * 15);
      const lines = sortedRecords.flatMap((sortedRecord) => [sortedRecord.a, sortedRecord.b]);
      const product = (Math.max(...lines) - Math.min(...lines)) * 0.06;
      report.panel(
        0.016,
        0.6,
        top,
        top + maximum,
        say("Each person, lowest first", "Từng người, thấp nhất ở trên"),
        `○ ${say("before", "trước")}   ● ${say("after", "sau")}`,
      );
      const axis = report.axis(
        0.1,
        0.59,
        top + 34,
        top + maximum - 26,
        {
          range: [Math.min(passScore, ...lines) - product, Math.max(passScore, ...lines) + product],
          showgrid: true,
        },
        {
          range: [sortedRecordCount - 0.4, -0.6],
          tickvals: sortedRecords.map((sortedRecord, index) => index),
          ticktext: sortedRecords.map((sortedRecord) => context.safe(shortText(sortedRecord.n, 10))),
          showgrid: false,
        },
      );
      report.put(axis, {
        type: "scatter",
        mode: "lines",
        x: sortedRecords.flatMap((sortedRecord) => [sortedRecord.a, sortedRecord.b, null]),
        y: sortedRecords.flatMap((sortedRecord, index) => [index, index, null]),
        line: {
          color: "#C7CBD1",
          width: 3,
        },
      });
      report.put(axis, {
        type: "scatter",
        mode: "markers",
        x: sortedRecords.map((sortedRecord) => sortedRecord.a),
        y: sortedRecords.map((sortedRecord, index) => index),
        marker: {
          size: 8,
          color: "#fff",
          line: {
            color: GREY,
            width: 2,
          },
        },
      });
      report.put(axis, {
        type: "scatter",
        mode: "markers",
        x: sortedRecords.map((sortedRecord) => sortedRecord.b),
        y: sortedRecords.map((sortedRecord, index) => index),
        marker: {
          size: 10,
          color: sortedRecords.map((sortedRecord) => (sortedRecord.b >= passScore ? ok : BAD)),
        },
      });
      report.seg(axis, passScore, passScore, 0, 1, NAVY, {
        py: true,
        dash: "dash",
      });
      report.mark(axis, passScore, 1, String(passScore), {
        py: true,
        v: "bottom",
        color: NAVY,
      });
      const total = top + maximum / 2;
      report.panel(0.612, 0.984, top, total - 6, say("Score distribution", "Phân bố điểm"));
      report.panel(
        0.612,
        0.984,
        total + 6,
        top + maximum,
        say("Gain per person", "Mức tăng mỗi người"),
        say("dashed = average", "nét đứt = trung bình"),
      );
      const axis2 = report.axis(
        0.655,
        0.974,
        top + 34,
        total - 32,
        categoryAxis(context, [say("Before", "Trước"), say("After", "Sau")]),
        {
          nticks: 5,
        },
      );
      drawBox(
        report,
        axis2,
        0,
        sortedRecords.map((sortedRecord) => sortedRecord.a),
        GREY,
        true,
      );
      drawBox(
        report,
        axis2,
        1,
        sortedRecords.map((sortedRecord) => sortedRecord.b),
        BLUE,
        true,
      );
      report.seg(axis2, 0, 1, passScore, passScore, NAVY, {
        px: true,
        dash: "dash",
      });
      const axis3 = report.axis(
        0.655,
        0.974,
        total + 40,
        top + maximum - 26,
        {
          showticklabels: false,
          range: [-0.6, sortedRecordCount - 0.4],
        },
        {
          nticks: 5,
          zeroline: true,
          zerolinecolor: GREY,
        },
      );
      const sorted = sortedRecords.slice().sort((first, second) => second.d - first.d);
      report.put(axis3, {
        type: "bar",
        x: sorted.map((item, index) => index),
        y: sorted.map((item) => item.d),
        width: 0.75,
        marker: {
          color: sorted.map((item) => (item.d > 0 ? rgba(ok, 0.7) : BAD)),
        },
        customdata: sorted.map((item) => context.safe(item.n)),
        hovertemplate: "%{customdata}: %{y}<extra></extra>",
      });
      report.seg(axis3, 0, 1, ttest1Result.mean, ttest1Result.mean, NAVY, {
        px: true,
        dash: "dash",
      });
      top += maximum + 12;
      const traineeNames = (values) =>
        values
          .slice(0, 8)
          .map((item) => `${item.n} (${item.b})`)
          .join(", ") + (values.length > 8 ? "…" : "");
      const items = [
        condition
          ? say(
              `The course raised scores by ${ttest1Result.mean.toFixed(1)} on average (95%: ${ttest1Result.lo.toFixed(1)} to ${ttest1Result.hi.toFixed(1)}): keep the content.`,
              `Khoá học giúp tăng trung bình ${ttest1Result.mean.toFixed(1)} điểm (95%: ${ttest1Result.lo.toFixed(1)} đến ${ttest1Result.hi.toFixed(1)}): giữ nội dung này.`,
            )
          : say(
              "No clear improvement: review the content, the trainer and the test itself.",
              "Chưa thấy tiến bộ rõ: xem lại nội dung, người dạy và chính bài kiểm tra.",
            ),
      ];
      if (kept.length) {
        items.push(
          say(
            `Still below ${passScore}: ${traineeNames(kept)}. Coach on the job and test again within 2 weeks.`,
            `Còn dưới ${passScore}: ${traineeNames(kept)}. Kèm tại chỗ và kiểm tra lại trong 2 tuần.`,
          ),
        );
      }
      if (kept2.length) {
        items.push(
          say(
            `No gain: ${traineeNames(kept2)}. Talk to them to find the reason.`,
            `Không tiến bộ: ${traineeNames(kept2)}. Trao đổi riêng để tìm lý do.`,
          ),
        );
      }
      items.push(
        say(
          "Check real work after 1–3 months (defects, kappa): a test score alone does not prove skill.",
          "Sau 1–3 tháng kiểm trên việc thật (tỉ lệ lỗi, kappa): điểm thi chưa chứng minh được tay nghề.",
        ),
      );
      context.note(
        "No comparison group: part of the gain may come from seeing the test a second time.",
        "Không có nhóm đối chứng: một phần mức tăng có thể do đã làm bài kiểm tra một lần.",
      );
      context.stat(
        "Average gain / t / p",
        "Tăng trung bình / t / p",
        `${ttest1Result.mean.toFixed(2)} / ${ttest1Result.t.toFixed(3)} / ${ttest1Result.p.toExponential(2)}`,
      );
      context.stat(
        "Pass rate before → after",
        "Tỉ lệ đạt trước → sau",
        `${keptCount}/${sortedRecordCount} → ${keptCount2}/${sortedRecordCount}`,
      );
      return finishSheet(
        context,
        report,
        top,
        say,
        items,
        level,
        say("Training result", "Hiệu quả đào tạo"),
        [
          `a, b = np.array(${toPython(sortedRecords.map((sortedRecord) => sortedRecord.a))}), np.array(${toPython(sortedRecords.map((sortedRecord) => sortedRecord.b))})`,
          'fig, ax = plt.subplots(figsize=(8, 5)); ax.boxplot([a, b]); ax.set_xticks([1, 2], ["Before", "After"])',
        ],
      );
    },
  });
})();
