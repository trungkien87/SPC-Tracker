/* Acceptance control chart and OEE report. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text, sel } = Extra;
  const sheetKit = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, limits, spec, span, places, two, rgba, sum, mean } = sheetKit;
  const { NAVY, BLUE, TEAL, GREY, OK: ok, BAD, WARN, MUTED } = sheetKit.C;
  const toPython = Extra.py;
  const shortText = (text, limit) =>
    String(text).length > limit ? String(text).slice(0, limit - 1) + "…" : String(text);
  const unique = (values) => [...new Set(values)];
  const finishSheet = (context, sheet, height, say, actions, actionTop, width, title) => {
    height = sheet.actions(height, say("Suggested actions", "Đề xuất hành động"), actions, actionTop);
    height = sheet.sign(height, [
      say("Prepared", "Người lập"),
      say("Checked", "Kiểm tra"),
      say("Approved", "Phê duyệt"),
    ]);
    actions.forEach((action, index) => context.stat(`Action ${index + 1}`, `Hành động ${index + 1}`, action));
    return sheet.done(height, width, title);
  };
  Extra.add("acceptchart", {
    group: "spc",
    name: [
      "Acceptance control chart (tool wear, batch shifts)",
      "Biểu đồ kiểm soát chấp nhận (dao mòn, đổi lô)",
    ],
    fn: "acceptance modified control chart tool wear drift",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thời gian)", {
        pick: 2,
      }),
      num("n", "Subgroup size", "Cỡ nhóm con", 5),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      num("p1", "Acceptable share out of spec, %", "Tỉ lệ lỗi chấp nhận được, %", 0.135),
      num("al", "False alarm risk, %", "Rủi ro báo nhầm, %", 5),
      ...HEAD,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const contextLimits = limits(context);
      const rounded = Math.round(context.n("n"));
      const ratio3 = context.n("p1") / 100;
      const falseAlarmRiskRatio = context.n("al") / 100;
      const measurementValues = context.num(context.v.c);
      const settingsList = Array.from(
        {
          length: Math.floor(measurementValues.length / rounded),
        },
        (item, index) => measurementValues.slice(index * rounded, index * rounded + rounded),
      );
      const validList = settingsList.filter((row) => row.every((value) => value !== null));
      const plainText = validList.flat();
      const validListCount = validList.length;
      if (!(rounded >= 2) || !(rounded <= 25)) {
        context.fail("Subgroup size must be 2 to 25.", "Cỡ nhóm con từ 2 đến 25.");
      }
      if (!(ratio3 > 0) || !(ratio3 < 0.2) || !(falseAlarmRiskRatio > 0) || !(falseAlarmRiskRatio < 0.5)) {
        context.fail(
          "Acceptable share: above 0 and below 20%; risk: above 0 and below 50%.",
          "Tỉ lệ lỗi: trên 0 và dưới 20%; rủi ro: trên 0 và dưới 50%.",
        );
      }
      if (validListCount < 5) {
        context.fail("Needs at least 5 subgroups.", "Cần ít nhất 5 nhóm.");
      }
      if (validListCount < settingsList.length) {
        context.note(
          settingsList.length -
            validListCount +
            " subgroup(s) with an empty cell were left out; the others keep their order.",
          `Đã bỏ ${settingsList.length - validListCount} nhóm có ô trống; các nhóm khác giữ nguyên thứ tự.`,
        );
      }
      const y = validList.map(mean);
      const pooledSigmaResult = Spc.pooledSigma(plainText.slice(0, validListCount * rounded), rounded);
      if (!(pooledSigmaResult > 0)) {
        context.fail("All values inside the subgroups are equal.", "Số đo trong từng nhóm bằng nhau hết.");
      }
      const quantile = -Spc.normInv(ratio3);
      const quantile2 = -Spc.normInv(falseAlarmRiskRatio);
      const ratio4 = pooledSigmaResult / Math.sqrt(rounded);
      const acceptableProcessLevels =
        contextLimits.usl === null ? null : contextLimits.usl - quantile * pooledSigmaResult;
      const acceptableProcessLevels2 =
        contextLimits.lsl === null ? null : contextLimits.lsl + quantile * pooledSigmaResult;
      if (
        acceptableProcessLevels !== null &&
        acceptableProcessLevels2 !== null &&
        acceptableProcessLevels <= acceptableProcessLevels2
      ) {
        context.fail(
          `This chart needs a small spread: 2 × ${quantile.toFixed(2)}σ = ${context.fmt(quantile * 2 * pooledSigmaResult)} is wider than the tolerance ${context.fmt(contextLimits.usl - contextLimits.lsl)}. Inspect 100%, reduce the spread, and use an X̄ chart meanwhile.`,
          `Biểu đồ này cần độ phân tán nhỏ: 2 × ${quantile.toFixed(2)}σ = ${context.fmt(quantile * 2 * pooledSigmaResult)} rộng hơn dung sai ${context.fmt(contextLimits.usl - contextLimits.lsl)}. Hãy kiểm 100%, giảm phân tán, và tạm dùng biểu đồ X̄.`,
        );
      }
      const acceptanceControlLimits =
        acceptableProcessLevels === null ? null : acceptableProcessLevels + quantile2 * ratio4;
      const acceptanceControlLimits2 =
        acceptableProcessLevels2 === null ? null : acceptableProcessLevels2 - quantile2 * ratio4;
      const average = mean(y);
      const validIndexes = y
        .map((value, index) =>
          (acceptanceControlLimits !== null && value > acceptanceControlLimits) ||
          (acceptanceControlLimits2 !== null && value < acceptanceControlLimits2)
            ? index
            : -1,
        )
        .filter((index) => index >= 0);
      const validYCount = y.filter((value) => Math.abs(value - average) > ratio4 * 3).length;
      const totals = y.map((item, index) => index + 1);
      const average2 = mean(totals);
      const total = sum(totals.map((total) => (total - average2) ** 2));
      const driftPerSubgroup =
        sum(totals.map((total, index) => (total - average2) * (y[index] - average))) / total;
      const root = Math.sqrt(
        sum(totals.map((total, index) => (y[index] - average - driftPerSubgroup * (total - average2)) ** 2)) /
          (validListCount - 2),
      );
      const magnitudeRatio = Math.abs(driftPerSubgroup) / (root / Math.sqrt(total));
      const tailResult = Extra.stats.util.tail(
        magnitudeRatio,
        (value) => Extra.stats.util.tCdf(value, validListCount - 2),
        "two",
      );
      const condition = tailResult < 0.01;
      const acceptableProcessLevels3 =
        driftPerSubgroup > 0 ? acceptableProcessLevels : acceptableProcessLevels2;
      const ratio =
        condition && acceptableProcessLevels3 !== null
          ? (acceptableProcessLevels3 - (average + driftPerSubgroup * (validListCount - average2))) /
            driftPerSubgroup
          : null;
      const _ = validList.map((item) => sheetKit.sd(item));
      const value = Spc.c4(rounded);
      const product = value * pooledSigmaResult;
      const product2 = pooledSigmaResult * 3 * Math.sqrt(1 - value * value);
      const validIndexes2 = _.map((value, index) => (value > product + product2 ? index : -1)).filter(
        (index) => index >= 0,
      );
      const placesResult = places(plainText);
      const formatValue = (value, digits = placesResult + 1) => value.toFixed(digits);
      const level = validIndexes.length
        ? "bad"
        : validIndexes2.length || (ratio !== null && ratio < 5)
          ? "warn"
          : "ok";
      const report = sheet(context, 1300);
      let top = report.header(
        context.title || say("ACCEPTANCE CONTROL CHART", "BIỂU ĐỒ KIỂM SOÁT CHẤP NHẬN"),
        `${validListCount} ${say("subgroups", "nhóm")} × ${rounded} · ${say("the mean may move as long as few parts are out of spec", "trung bình được phép dời, miễn là ít hàng ngoài giới hạn")}`,
        {
          level,
          text: validIndexes.length
            ? say("ADJUST NOW", "CẦN CHỈNH NGAY")
            : level === "warn"
              ? say("PREPARE TO ADJUST", "CHUẨN BỊ CHỈNH")
              : say("KEEP RUNNING", "CHẠY TIẾP"),
        },
        [
          [say("Part", "Chi tiết"), context.v.part],
          [say("Characteristic", "Đặc tính"), context.head[context.v.c]],
          [say("Specification", "Giới hạn kỹ thuật"), spec(contextLimits)],
          [
            say("Acceptance limits (mean)", "Giới hạn chấp nhận (trung bình)"),
            `${acceptanceControlLimits2 === null ? "" : formatValue(acceptanceControlLimits2)} … ${acceptanceControlLimits === null ? "" : formatValue(acceptanceControlLimits)}`,
          ],
          [say("Machine / line", "Máy / dây chuyền"), context.v.mc],
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Beyond acceptance limits", "Vượt giới hạn chấp nhận"),
          String(validIndexes.length),
          `/ ${validListCount} ${say("subgroups", "nhóm")}`,
          validIndexes.length ? "bad" : "ok",
        ],
        [
          say("Drift per subgroup", "Trôi mỗi nhóm"),
          condition
            ? `${driftPerSubgroup > 0 ? "+" : ""}${driftPerSubgroup.toFixed(placesResult + 2)}`
            : say("none", "không rõ"),
          "p " + (tailResult < 0.001 ? "< 0.001" : "= " + tailResult.toFixed(3)),
          condition ? "warn" : "ok",
        ],
        [
          say("Subgroups left", "Còn chạy được"),
          ratio === null ? "—" : ratio <= 0 ? "0" : "≈ " + Math.floor(ratio),
          ratio === null
            ? say("no clear drift", "không thấy trôi")
            : say("subgroups until adjustment", "nhóm nữa thì phải chỉnh"),
          ratio === null ? "" : ratio < 5 ? "warn" : "ok",
        ],
        [
          say("Spread inside subgroups", "Phân tán trong nhóm"),
          formatValue(pooledSigmaResult, placesResult + 2),
          "σ",
          "",
        ],
        [
          say("An X̄ chart would alarm", "Biểu đồ X̄ thường sẽ báo"),
          String(validYCount),
          say("subgroups (±3σ of the mean)", "nhóm (±3σ của trung bình)"),
          "",
        ],
      ]);
      const condition3 = contextLimits.lsl !== null && contextLimits.usl !== null;
      const ratio2 =
        (condition3
          ? contextLimits.usl - contextLimits.lsl
          : Math.abs((contextLimits.usl ?? contextLimits.lsl) - average) * 2) / pooledSigmaResult;
      const condition4 = validYCount > 0 || condition;
      const condition2 = ratio2 >= 10;
      const condition5 = ratio2 < 6;
      const recommendedChart = condition5
        ? "all"
        : condition4
          ? condition2 && !validIndexes2.length
            ? "here"
            : "fix"
          : "xbar";
      top = sheetKit.conclude(
        report,
        top,
        say,
        recommendedChart === "here" ? "ok" : "warn",
        recommendedChart === "all"
          ? say(
              `Spread too large (room of only ${ratio2.toFixed(1)}σ): no control chart protects the customer here. Inspect 100% and reduce the spread first.`,
              `Phân tán quá lớn (chỉ còn ${ratio2.toFixed(1)}σ): không biểu đồ nào bảo vệ được khách hàng. Kiểm 100% và giảm phân tán trước.`,
            )
          : recommendedChart === "xbar"
            ? say(
                "The mean does not move more than chance: use the normal X̄ chart, it sees a change sooner and keeps the process on target.",
                "Trung bình không dời quá mức ngẫu nhiên: nên dùng biểu đồ X̄ thường, vì báo thay đổi sớm hơn và giữ quá trình đúng tâm.",
              )
            : recommendedChart === "here"
              ? say(
                  "This chart fits: the mean moves, and the spread is small and stable against the tolerance.",
                  "Dùng biểu đồ này là hợp: trung bình có dời, còn phân tán nhỏ và ổn định so với dung sai.",
                )
              : condition2
                ? say(
                    "The mean moves but the spread is not stable: find that cause before relying on this chart.",
                    "Trung bình có dời nhưng phân tán chưa ổn định: tìm nguyên nhân đó trước khi dựa vào biểu đồ này.",
                  )
                : say(
                    `The mean moves and the room is only ${ratio2.toFixed(1)}σ (10σ is usual): keep the X̄ chart, remove the cause of the shifts or reduce the spread.`,
                    `Trung bình có dời mà khoảng trống chỉ ${ratio2.toFixed(1)}σ (thường cần 10σ): giữ biểu đồ X̄, loại nguyên nhân làm dời hoặc giảm phân tán.`,
                  ),
      );
      top = sheetKit.trust(
        report,
        top,
        say,
        say("Is this the right chart?", "Dùng biểu đồ này có hợp không?"),
        [
          [
            say("Spread against the tolerance", "Phân tán so với dung sai"),
            `${condition3 ? say("tolerance", "dung sai") : say("2 × distance to the limit", "2 × khoảng cách tới giới hạn")} = ${ratio2.toFixed(1)}σ`,
            say("10σ or more", "từ 10σ"),
            condition2
              ? sheetKit.judge("ok", say("met", "đạt"))
              : sheetKit.judge(condition5 ? "bad" : "warn", say("too large", "quá lớn")),
          ],
          [
            say("The mean really moves", "Trung bình có dời thật"),
            `${validYCount} / ${validListCount} ${say("outside ±3σ", "nhóm ngoài ±3σ")}${condition ? say(", steady drift", ", trôi dần") : ""}`,
            say("yes; if not, X̄ is better", "có; nếu không thì X̄ tốt hơn"),
            condition4 ? sheetKit.judge("ok", say("yes", "có")) : sheetKit.judge("warn", say("no", "không")),
          ],
          [
            say("Spread is stable", "Phân tán ổn định"),
            validIndexes2.length
              ? `${validIndexes2.length} ${say("subgroup(s) too wide", "nhóm phân tán lớn")}`
              : say("no signal", "không có bất thường"),
            say("no subgroup above the limit", "không nhóm nào vượt giới hạn"),
            validIndexes2.length
              ? sheetKit.judge("warn", say("unstable", "chưa ổn"))
              : sheetKit.judge("ok", say("met", "đạt")),
          ],
        ],
      );
      context.stat(
        "Recommended chart",
        "Biểu đồ nên dùng",
        {
          all: say("100% inspection", "kiểm 100%"),
          xbar: say("normal X̄ chart", "X̄ thường"),
          here: say("acceptance chart", "biểu đồ chấp nhận"),
          fix: say("X̄ chart, reduce shifts or spread", "X̄ thường, giảm dời hoặc giảm phân tán"),
        }[recommendedChart],
      );
      report.panel(
        0.016,
        0.984,
        top,
        top + 320,
        say("Subgroup means", "Trung bình từng nhóm"),
        say("green zone = run without adjusting", "vùng xanh = chạy, không cần chỉnh"),
      );
      const minimum = ratio !== null && ratio > 0 ? Math.min(Math.ceil(ratio) + 1, validListCount) : 0;
      const range = span(y, contextLimits, 0.1);
      const axis = report.axis(
        0.085,
        0.972,
        top + 36,
        top + 292,
        {
          range: [0, validListCount + minimum + 1],
          nticks: 12,
        },
        {
          range,
          nticks: 8,
          tickformat: `.${placesResult}f`,
        },
      );
      report.area(
        axis,
        0,
        1,
        acceptableProcessLevels2 ?? range[0],
        acceptableProcessLevels ?? range[1],
        "rgba(21,128,61,0.08)",
        {
          px: true,
        },
      );
      [
        [acceptanceControlLimits2, "bottom"],
        [acceptanceControlLimits, "top"],
      ].forEach(([value, part]) => {
        if (value !== null) {
          report.seg(axis, 0, 1, value, value, NAVY, {
            px: true,
            dash: "dash",
          });
          report.mark(axis, 0, value, say("acceptance limit ", "giới hạn chấp nhận ") + formatValue(value), {
            px: true,
            at: "left",
            v: part,
            color: NAVY,
            dx: 4,
          });
        }
      });
      sheetKit.specLines(report, axis, contextLimits, "y");
      if (condition) {
        report.put(axis, {
          type: "scatter",
          mode: "lines",
          x: [1, validListCount + minimum],
          y: [
            average + driftPerSubgroup * (1 - average2),
            average + driftPerSubgroup * (validListCount + minimum - average2),
          ],
          line: {
            color: GREY,
            width: 1.6,
            dash: "dot",
          },
          hoverinfo: "skip",
        });
      }
      report.put(axis, {
        type: "scatter",
        mode: "lines+markers",
        x: totals,
        y,
        line: {
          color: BLUE,
          width: 1.5,
        },
        marker: {
          size: 7,
          color: y.map((item, index) => (validIndexes.includes(index) ? BAD : BLUE)),
        },
      });
      top += 332;
      report.panel(
        0.016,
        0.984,
        top,
        top + 170,
        say("Spread inside each subgroup (s)", "Phân tán trong từng nhóm (s)"),
        say("must stay stable, the limits depend on it", "phải ổn định, vì giới hạn tính từ số này"),
      );
      const axis2 = report.axis(
        0.085,
        0.972,
        top + 34,
        top + 142,
        {
          range: [0, validListCount + minimum + 1],
          nticks: 12,
        },
        {
          rangemode: "tozero",
          nticks: 4,
          tickformat: `.${placesResult + 1}f`,
        },
      );
      report.put(axis2, {
        type: "scatter",
        mode: "lines+markers",
        x: totals,
        y: _,
        line: {
          color: TEAL,
          width: 1.4,
        },
        marker: {
          size: 6,
          color: _.map((item, index) => (validIndexes2.includes(index) ? BAD : TEAL)),
        },
      });
      report.seg(axis2, 0, 1, product, product, NAVY, {
        px: true,
      });
      report.seg(axis2, 0, 1, product + product2, product + product2, NAVY, {
        px: true,
        dash: "dash",
      });
      top += 182;
      const list = [];
      if (validIndexes.length) {
        list.push(
          say(
            `Subgroup ${validIndexes
              .slice(0, 6)
              .map((value) => "#" + (value + 1))
              .join(
                ", ",
              )} beyond the acceptance limits: adjust the machine and sort the parts made since the last good subgroup.`,
            `Nhóm ${validIndexes
              .slice(0, 6)
              .map((value) => "#" + (value + 1))
              .join(", ")} vượt giới hạn chấp nhận: chỉnh máy và lọc hàng làm từ nhóm đạt gần nhất.`,
          ),
        );
      }
      if (ratio !== null && ratio > 0) {
        list.push(
          say(
            `At the present wear, adjust or change the tool within about ${Math.floor(ratio)} more subgroups. Start value after adjustment: near ${formatValue(driftPerSubgroup > 0 ? (acceptableProcessLevels2 ?? average) : (acceptableProcessLevels ?? average))} to use the whole zone.`,
            `Với tốc độ mòn hiện tại, chỉnh hoặc thay dao trong khoảng ${Math.floor(ratio)} nhóm nữa. Sau khi chỉnh, đặt gần ${formatValue(driftPerSubgroup > 0 ? (acceptableProcessLevels2 ?? average) : (acceptableProcessLevels ?? average))} để dùng hết vùng cho phép.`,
          ),
        );
      }
      if (validIndexes2.length) {
        list.push(
          say(
            `Subgroup ${validIndexes2
              .slice(0, 6)
              .map((value) => "#" + (value + 1))
              .join(
                ", ",
              )}: spread jumped. Check clamping and material; the limits are not valid while the spread is unstable.`,
            `Nhóm ${validIndexes2
              .slice(0, 6)
              .map((value) => "#" + (value + 1))
              .join(
                ", ",
              )}: phân tán tăng vọt. Kiểm kẹp phôi và vật liệu; giới hạn không còn đúng khi phân tán chưa ổn định.`,
          ),
        );
      }
      if (validYCount && !validIndexes.length && recommendedChart === "here") {
        list.push(
          say(
            `A normal X̄ chart would stop the machine ${validYCount} times here although few parts are at risk: agree with quality on using this chart for this characteristic.`,
            `Biểu đồ X̄ thường sẽ bắt dừng máy ${validYCount} lần dù rất ít hàng có nguy cơ: thống nhất với bộ phận chất lượng về việc dùng biểu đồ này cho đặc tính này.`,
          ),
        );
      }
      if (!list.length) {
        list.push(say("Keep running without adjustment.", "Chạy tiếp, không cần chỉnh."));
      }
      context.stat("σ within", "σ trong nhóm", pooledSigmaResult.toPrecision(5));
      context.stat(
        "Acceptable process levels",
        "Mức trung bình chấp nhận được",
        `${acceptableProcessLevels2 === null ? "—" : formatValue(acceptableProcessLevels2)} … ${acceptableProcessLevels === null ? "—" : formatValue(acceptableProcessLevels)}`,
      );
      context.stat(
        "Acceptance control limits",
        "Giới hạn kiểm soát chấp nhận",
        `${acceptanceControlLimits2 === null ? "—" : formatValue(acceptanceControlLimits2, placesResult + 2)} … ${acceptanceControlLimits === null ? "—" : formatValue(acceptanceControlLimits, placesResult + 2)}`,
      );
      context.stat("Drift per subgroup", "Trôi mỗi nhóm", driftPerSubgroup.toPrecision(4));
      context.note(
        "Use only when the spread inside subgroups is small and stable and the drift has a known cause (tool wear, batch). It does not aim at the target value.",
        "Chỉ dùng khi phân tán trong nhóm nhỏ, ổn định và biết rõ vì sao trung bình trôi (dao mòn, đổi lô). Biểu đồ này không giữ quá trình ở đúng tâm.",
      );
      return finishSheet(
        context,
        report,
        top,
        say,
        list,
        level,
        say("Acceptance control chart", "Biểu đồ kiểm soát chấp nhận"),
        [
          `m = ${toPython(y)}`,
          'fig, ax = plt.subplots(figsize=(10, 5)); ax.plot(range(1, len(m) + 1), m, "o-")',
          ...[acceptanceControlLimits2, acceptanceControlLimits]
            .filter((item) => item !== null)
            .map((validItem) => `ax.axhline(${validItem}, color="orange", ls="--")`),
          ...[contextLimits.lsl, contextLimits.usl]
            .filter((item) => item !== null)
            .map((validItem) => `ax.axhline(${validItem}, color="red")`),
        ],
      );
    },
  });
  Extra.add("oee", {
    group: "spc",
    name: ["OEE report: time loss breakdown", "Báo cáo OEE: phân tích tổn thất thời gian"],
    fn: "oee overall equipment effectiveness availability performance quality loss",
    controls: [
      col("g", "Machine / line column, optional", "Cột máy / dây chuyền, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      col("d", "Date / shift column, optional", "Cột ngày / ca, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      col("p", "Planned time (min)", "Cột thời gian kế hoạch (phút)", {
        quiet: true,
        pick: 0,
      }),
      col("s", "Downtime (min)", "Cột thời gian dừng (phút)", {
        quiet: true,
        pick: 1,
      }),
      col("i", "Ideal cycle time (s per part)", "Cột chu kỳ chuẩn (giây / chi tiết)", {
        quiet: true,
        pick: 2,
      }),
      col("t", "Parts made", "Cột tổng sản lượng", {
        quiet: true,
        pick: 3,
      }),
      col("k", "Good parts", "Cột hàng đạt", {
        quiet: true,
        pick: 4,
      }),
      col(
        "w",
        "Reworked parts, optional (not counted as good)",
        "Cột hàng làm lại, tuỳ chọn (không tính vào hàng đạt)",
        {
          optional: true,
          quiet: true,
        },
      ),
      col(
        "h1",
        "First column of downtime by cause (min), optional",
        "Cột đầu của các cột dừng theo nguyên nhân (phút), tuỳ chọn",
        {
          optional: true,
          quiet: true,
        },
      ),
      col(
        "h2",
        "Last column of downtime by cause, optional",
        "Cột cuối của các cột dừng theo nguyên nhân, tuỳ chọn",
        {
          optional: true,
          quiet: true,
        },
      ),
      num("need", "OEE target, %", "OEE mục tiêu, %", 85),
      HEAD.find((item) => item.id === "who"),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const oeeTarget = context.n("need");
      const items3 = ["p", "s", "i", "t", "k"];
      const numbers = items3.map((item) => context.num(context.v[item]));
      const machineLabels = context.v.g >= 0 ? context.text(context.v.g) : null;
      const dateLabels = context.v.d >= 0 ? context.text(context.v.d) : null;
      const condition = context.v.w >= 0;
      const reworkedPartsValues = condition ? context.num(context.v.w) : null;
      if (condition && items3.some((item) => context.v[item] === context.v.w)) {
        context.fail(
          "The rework column must differ from the other columns.",
          "Cột hàng làm lại phải khác các cột kia.",
        );
      }
      if (new Set(items3.map((item) => context.v[item])).size < 5) {
        context.fail("Choose five different number columns.", "Hãy chọn năm cột số khác nhau.");
      }
      if (!(oeeTarget > 0) || !(oeeTarget <= 100)) {
        context.fail("The target must be between 0 and 100.", "Mục tiêu phải trong khoảng 0–100.");
      }
      const validRecords = numbers[0]
        .map((item, index) => ({
          row: index + 1,
          g: machineLabels ? machineLabels[index] : say("All", "Toàn bộ"),
          d: dateLabels ? dateLabels[index] : "#" + (index + 1),
          p: numbers[0][index],
          s: numbers[1][index],
          i: numbers[2][index],
          t: numbers[3][index],
          k: numbers[4][index],
          w: (reworkedPartsValues && reworkedPartsValues[index]) || 0,
        }))
        .filter((record) => items3.every((item) => record[item] !== null));
      if (!validRecords.length) {
        context.fail("No complete rows.", "Không có dòng đủ dữ liệu.");
      }
      const match = validRecords.find(
        (validRecord) =>
          !(validRecord.p > 0) ||
          validRecord.s < 0 ||
          validRecord.s > validRecord.p ||
          !(validRecord.i > 0) ||
          validRecord.t < 0 ||
          validRecord.k < 0 ||
          validRecord.k > validRecord.t,
      );
      if (match) {
        context.fail(
          `Data row ${match.row}: check downtime ≤ planned time, good ≤ made, cycle time above 0.`,
          `Dòng dữ liệu ${match.row}: kiểm lại dừng ≤ kế hoạch, hàng đạt ≤ tổng, chu kỳ lớn hơn 0.`,
        );
      }
      const match2 = validRecords.find(
        (validRecord) => validRecord.w < 0 || validRecord.k + validRecord.w > validRecord.t,
      );
      if (match2) {
        context.fail(
          `Data row ${match2.row}: good + reworked is more than made. Count as good only the parts that were right the first time.`,
          `Dòng dữ liệu ${match2.row}: hàng đạt + làm lại nhiều hơn tổng. Cột hàng đạt chỉ tính hàng đạt ngay lần đầu.`,
        );
      }
      const calculateOee = (values) => {
        const pValue = sum(values.map((value) => value.p));
        const run = pValue - sum(values.map((value) => value.s));
        const net = sum(values.map((value) => value.i * value.t)) / 60;
        const good = sum(values.map((value) => value.i * value.k)) / 60;
        return {
          p: pValue,
          run,
          net,
          good,
          redo: sum(values.map((value) => value.i * value.w)) / 60,
          A: run / pValue,
          P: run > 0 ? net / run : 0,
          Q: net > 0 ? good / net : 0,
          O: good / pValue,
        };
      };
      const oee = calculateOee(validRecords);
      const sortedSettings = unique(validRecords.map((validRecord) => validRecord.g))
        .map((uniqueGroup) =>
          Object.assign(
            {
              n: uniqueGroup,
            },
            calculateOee(validRecords.filter((validRecord) => validRecord.g === uniqueGroup)),
          ),
        )
        .sort((first, second) => first.O - second.O);
      const settings = unique(validRecords.map((validRecord) => validRecord.d)).map((uniqueDifference) =>
        Object.assign(
          {
            n: uniqueDifference,
          },
          calculateOee(validRecords.filter((validRecord) => validRecord.d === uniqueDifference)),
        ),
      );
      const formatPercent = (value) => (value * 100).toFixed(1) + "%";
      const kept = validRecords.filter(
        (validRecord) => (validRecord.i * validRecord.t) / 60 > (validRecord.p - validRecord.s) * 1.001,
      );
      const items = [
        [say("Downtime", "Dừng máy"), oee.p - oee.run],
        [say("Slow running and short stops", "Chạy chậm, dừng vặt"), oee.run - oee.net],
        ...(condition
          ? [
              [say("Scrap", "Phế phẩm"), oee.net - oee.good - oee.redo],
              [say("Rework", "Hàng làm lại"), oee.redo],
            ]
          : [[say("Scrap and rework", "Hàng lỗi, làm lại"), oee.net - oee.good]]),
      ];
      const total = items.reduce((total, item) => (item[1] > total[1] ? item : total));
      const product = oee.O * 100;
      const level = kept.length
        ? "warn"
        : product >= oeeTarget
          ? "ok"
          : product >= oeeTarget * 0.85
            ? "warn"
            : "bad";
      const report = sheet(context, 1300);
      const text = "right";
      const formatHours = (value) => (value / 60).toFixed(1);
      if (sortedSettings.length > 12) {
        context.fail("At most 12 machines.", "Tối đa 12 máy.");
      }
      if (settings.length > 100) {
        context.fail("At most 100 dates / shifts.", "Tối đa 100 ngày / ca.");
      }
      let values = null;
      if (context.v.h1 >= 0 || context.v.h2 >= 0) {
        const firstColumnDowntimeByCause = context.v.h1 >= 0 ? context.v.h1 : context.v.h2;
        const lastColumnDowntimeByCause = context.v.h2 >= 0 ? context.v.h2 : firstColumnDowntimeByCause;
        const list = Array.from(
          {
            length: Math.abs(lastColumnDowntimeByCause - firstColumnDowntimeByCause) + 1,
          },
          (item, index) => Math.min(firstColumnDowntimeByCause, lastColumnDowntimeByCause) + index,
        );
        if (
          list.some(
            (value) =>
              items3.some((item) => context.v[item] === value) ||
              value === context.v.g ||
              value === context.v.d,
          )
        ) {
          context.fail(
            "The cause columns must stand together and not include the other chosen columns.",
            "Các cột nguyên nhân phải nằm liền nhau và không gồm cột đã chọn ở trên.",
          );
        }
        if (list.length > 20) {
          context.fail("At most 20 causes.", "Tối đa 20 nguyên nhân.");
        }
        const numbers = list.map((item) => context.num(item));
        validRecords.forEach((validRecord) => {
          const numberEntries = numbers.map((number) => number[validRecord.row - 1] || 0);
          const total = sum(numberEntries);
          if (
            numberEntries.some((numberEntry) => numberEntry < 0) ||
            total > validRecord.s + Math.max(0.5, validRecord.s * 0.01)
          ) {
            context.fail(
              `Data row ${validRecord.row}: downtime by cause adds up to ${+total.toFixed(2)} min, but the downtime column says ${validRecord.s}.`,
              `Dòng dữ liệu ${validRecord.row}: các nguyên nhân cộng lại ${+total.toFixed(2)} phút, nhưng cột thời gian dừng ghi ${validRecord.s}.`,
            );
          }
        });
        values = list
          .map((item, index) => ({
            n: context.head[item],
            t: sum(validRecords.map((validRecord) => numbers[index][validRecord.row - 1] || 0)),
          }))
          .filter((record) => record.t > 0)
          .sort((first, second) => second.t - first.t);
        const difference = oee.p - oee.run - sum(values.map((value) => value.t));
        if (difference > Math.max(0.5, (oee.p - oee.run) * 0.01)) {
          values.push({
            n: say("Not recorded", "Chưa ghi nguyên nhân"),
            t: difference,
            blank: true,
          });
        }
        if (!values.length) {
          values = null;
        }
      }
      let top = report.header(
        context.title || say("OEE REPORT", "BÁO CÁO OEE"),
        `${sortedSettings.length} ${say("machine(s)", "máy")} · ${settings.length} ${say("period(s)", "kỳ")} · ${formatHours(oee.p)} ${say("planned hours", "giờ kế hoạch")}`,
        {
          level,
          text: kept.length ? say("CHECK DATA", "KIỂM DỮ LIỆU") : `OEE ${product.toFixed(1)}%`,
        },
        [
          [say("Target", "Mục tiêu"), `OEE ≥ ${oeeTarget}%`],
          [say("Period", "Thời gian"), `${settings[0].n} → ${settings[settings.length - 1].n}`],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          "OEE",
          formatPercent(oee.O),
          `${say("target", "mục tiêu")} ${oeeTarget}%`,
          product >= oeeTarget ? "ok" : "bad",
        ],
        [
          say("Availability", "Sẵn sàng (A)"),
          formatPercent(oee.A),
          say("running / planned", "chạy / kế hoạch"),
          "",
        ],
        [
          say("Performance", "Hiệu suất (P)"),
          formatPercent(oee.P),
          say("ideal time / running", "giờ chuẩn / giờ chạy"),
          kept.length ? "warn" : "",
        ],
        [say("Quality", "Chất lượng (Q)"), formatPercent(oee.Q), say("good / made", "hàng đạt / tổng"), ""],
        [say("Biggest loss", "Mất nhiều nhất"), `${formatHours(total[1])} h`, total[0], "warn"],
      ]);
      report.panel(
        0.016,
        0.555,
        top,
        top + 280,
        say("Where the planned hours go", "Giờ kế hoạch đi đâu"),
        say("hours", "giờ"),
      );
      const axis = report.axis(
        0.07,
        0.545,
        top + 40,
        top + 236,
        {
          range: [-0.6, 0.6 + (condition ? 5 : 4)],
          tickvals: condition ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4],
          ticktext: [
            say("Planned", "Kế hoạch"),
            say("Down", "Dừng"),
            say("Slow", "Chạy chậm"),
            ...(condition
              ? [say("Scrap", "Phế phẩm"), say("Rework", "Làm lại")]
              : [say("Defects", "Hàng lỗi")]),
            say("Useful", "Hữu ích"),
          ],
        },
        {
          rangemode: "tozero",
          nticks: 6,
        },
      );
      const items4 = [
        [0, oee.p, NAVY],
        [oee.run, oee.p, BAD],
        [Math.min(oee.net, oee.run), Math.max(oee.net, oee.run), WARN],
        ...(condition
          ? [
              [oee.good + oee.redo, oee.net, "#AC6D9A"],
              [oee.good, oee.good + oee.redo, "#12687A"],
            ]
          : [[oee.good, oee.net, "#AC6D9A"]]),
        [0, oee.good, ok],
      ];
      items4.forEach(([value, amount, color], index) => {
        report.put(axis, {
          type: "bar",
          x: [index],
          y: [(amount - value) / 60],
          base: [value / 60],
          width: 0.62,
          marker: {
            color: rgba(color, 0.85),
          },
          hovertemplate: "%{y:.1f}<extra></extra>",
        });
        report.mark(
          axis,
          index,
          amount / 60,
          `${index && index < items4.length - 1 ? "−" : ""}${formatHours(amount - value)} (${(((amount - value) * 100) / oee.p).toFixed(0)}%)`,
          {
            v: "bottom",
            color,
          },
        );
      });
      [oee.p, oee.run, oee.net, ...(condition ? [oee.good + oee.redo] : []), oee.good].forEach(
        (item, index) =>
          report.seg(axis, index + 0.31, index + 0.69, item / 60, item / 60, GREY, {
            width: 1,
          }),
      );
      report.panel(
        0.567,
        0.984,
        top,
        top + 280,
        sortedSettings.length > 1
          ? say("By machine, lowest first", "Theo máy, thấp nhất ở trên")
          : say("Factors", "Ba yếu tố"),
      );
      const items2 =
        sortedSettings.length > 1
          ? sortedSettings.map((sortedSetting) => [sortedSetting.n, sortedSetting.O * 100])
          : [
              ["A", oee.A * 100],
              ["P", oee.P * 100],
              ["Q", oee.Q * 100],
            ];
      const axis2 = report.axis(
        0.665,
        0.955,
        top + 40,
        top + 252,
        {
          range: [0, 118],
          tickvals: [0, 25, 50, 75, 100],
          ticksuffix: "%",
        },
        {
          range: [items2.length - 0.4, -0.6],
          tickvals: items2.map((item, index) => index),
          ticktext: items2.map((item) => context.safe(shortText(item[0], 12))),
          showgrid: false,
        },
      );
      report.put(axis2, {
        type: "bar",
        orientation: "h",
        x: items2.map((item) => item[1]),
        y: items2.map((item, index) => index),
        width: 0.6,
        marker: {
          color: items2.map((item) =>
            rgba(
              sortedSettings.length < 2
                ? BLUE
                : item[1] >= oeeTarget
                  ? ok
                  : item[1] >= oeeTarget * 0.85
                    ? WARN
                    : BAD,
              0.8,
            ),
          ),
        },
      });
      items2.forEach((item, index) =>
        report.mark(
          axis2,
          item[1],
          index,
          item[1].toFixed(1) + "%",
          item[1] > 20
            ? {
                at: "right",
                dx: -6,
                color: "#fff",
              }
            : {
                at: "left",
                dx: 5,
              },
        ),
      );
      if (sortedSettings.length > 1) {
        report.seg(axis2, oeeTarget, oeeTarget, 0, 1, NAVY, {
          py: true,
          dash: "dash",
        });
      }
      top += 292;
      if (values) {
        const part = values.slice(0, 10);
        const mappedTotal = sum(values.map((value) => value.t));
        const total = 62 + part.length * 26;
        report.panel(
          0.016,
          0.984,
          top,
          top + total,
          say("Downtime by cause", "Dừng máy theo nguyên nhân"),
          say("minutes, share, running total", "phút, tỉ trọng, cộng dồn"),
        );
        const axis = report.axis(
          0.24,
          0.8,
          top + 36,
          top + total - 12,
          {
            range: [0, Math.max(...part.map((item) => item.t)) * 1.02],
            showticklabels: false,
          },
          {
            range: [part.length - 0.4, -0.6],
            tickvals: part.map((item, index) => index),
            ticktext: part.map((item) => context.safe(shortText(item.n, 28))),
            showgrid: false,
          },
        );
        report.put(axis, {
          type: "bar",
          orientation: "h",
          x: part.map((item) => item.t),
          y: part.map((item, index) => index),
          width: 0.64,
          marker: {
            color: part.map((item, index) => rgba(item.blank ? GREY : index ? WARN : BAD, 0.8)),
          },
        });
        let total2 = 0;
        part.forEach((item, index) => {
          total2 += item.t;
          report.mark(
            axis,
            1,
            index,
            `${item.t.toFixed(0)} ${say("min", "phút")} · ${((item.t * 100) / mappedTotal).toFixed(0)}% · ${((total2 * 100) / mappedTotal).toFixed(0)}%`,
            {
              px: true,
              at: "left",
              dx: 8,
            },
          );
        });
        top += total + 12;
      }
      if (settings.length > 1) {
        report.panel(
          0.016,
          0.984,
          top,
          top + 220,
          say("OEE over time", "OEE theo thời gian"),
          "OEE · A · P · Q",
        );
        const upper = Math.ceil(settings.length / 12);
        const axis = report.axis(
          0.07,
          0.972,
          top + 36,
          top + 192,
          {
            range: [-0.5, settings.length - 0.5],
            tickvals: settings.map((setting, index) => index).filter((index) => index % upper === 0),
            ticktext: settings
              .filter((setting, index) => index % upper === 0)
              .map((validSetting) => context.safe(shortText(validSetting.n, 10))),
            tickangle: 0,
          },
          {
            range: [
              Math.max(0, Math.min(...settings.map((setting) => setting.O)) * 100 - 12),
              Math.max(105, Math.max(...settings.map((setting) => setting.P)) * 100 + 3),
            ],
            ticksuffix: "%",
            nticks: 6,
          },
        );
        [
          ["A", "#9AC8EC"],
          ["P", "#A0745C"],
          ["Q", "#54954F"],
        ].forEach(([index, color]) =>
          report.put(axis, {
            type: "scatter",
            mode: "lines",
            x: settings.map((setting, index) => index),
            y: settings.map((setting) => setting[index] * 100),
            line: {
              color,
              width: 1.6,
            },
          }),
        );
        report.put(axis, {
          type: "scatter",
          mode: "lines+markers",
          x: settings.map((setting, index) => index),
          y: settings.map((setting) => setting.O * 100),
          line: {
            color: NAVY,
            width: 2.2,
          },
          marker: {
            size: 7,
            color: settings.map((setting) => (setting.O * 100 >= oeeTarget ? ok : BAD)),
          },
        });
        report.seg(axis, 0, 1, oeeTarget, oeeTarget, NAVY, {
          px: true,
          dash: "dash",
        });
        const sortedRecords = [
          ["A", "#2F6CB6"],
          ["P", "#796640"],
          ["Q", "#54954F"],
          ["O", NAVY],
        ]
          .map(([index, part]) => ({
            q: index,
            c: part,
            v: settings[settings.length - 1][index] * 100,
          }))
          .sort((first, second) => first.v - second.v);
        const product =
          (14 / 156) *
          (Math.max(105, Math.max(...settings.map((setting) => setting.P)) * 100 + 3) -
            Math.max(0, Math.min(...settings.map((setting) => setting.O)) * 100 - 12));
        sortedRecords.forEach((sortedRecord, index) => {
          sortedRecord.y = index
            ? Math.max(sortedRecord.v, sortedRecords[index - 1].y + product)
            : sortedRecord.v;
        });
        sortedRecords.forEach(({ q: quantity, c: color, y }) =>
          report.mark(axis, settings.length - 1, y, quantity === "O" ? "OEE" : quantity, {
            at: "left",
            dx: 6,
            color,
          }),
        );
        top += 232;
      }
      top = report.table(
        top,
        [
          [say("Machine", "Máy"), 0.026],
          [say("Planned h", "Giờ kế hoạch"), 0.34, text],
          ["A", 0.46, text],
          ["P", 0.57, text],
          ["Q", 0.68, text],
          ["OEE", 0.8, text],
          [say("Lost hours", "Giờ mất"), 0.974, text],
        ],
        [
          ...sortedSettings,
          ...(sortedSettings.length > 1
            ? [
                Object.assign(
                  {
                    n: say("Total", "Cộng"),
                  },
                  oee,
                ),
              ]
            : []),
        ].map((item) => [
          [shortText(item.n, 24), null, true],
          formatHours(item.p),
          formatPercent(item.A),
          formatPercent(item.P),
          formatPercent(item.Q),
          [formatPercent(item.O), item.O * 100 >= oeeTarget ? ok : BAD, true],
          formatHours(item.p - item.good),
        ]),
      );
      const list = [];
      if (kept.length) {
        list.push(
          say(
            `${kept.length} row(s) made parts faster than the ideal cycle time allows (first: data row ${kept[0].row}). The cycle time or the downtime is wrong; correct it before using this OEE.`,
            `${kept.length} dòng làm nhanh hơn chu kỳ chuẩn cho phép (đầu tiên: dòng ${kept[0].row}). Chu kỳ chuẩn hoặc giờ dừng ghi sai; sửa lại trước khi dùng OEE này.`,
          ),
        );
      }
      if (values && values[0]) {
        const match = values.find((value) => !value.blank);
        const match2 = values.find((value) => value.blank);
        const total = sum(values.map((value) => value.t));
        if (match) {
          list.push(
            say(
              `"${match.n}" causes ${((match.t * 100) / total).toFixed(0)}% of the downtime (${match.t.toFixed(0)} min). Removing it would lift availability from ${formatPercent(oee.A)} to ${formatPercent((oee.run + match.t) / oee.p)}.`,
              `"${match.n}" gây ${((match.t * 100) / total).toFixed(0)}% thời gian dừng (${match.t.toFixed(0)} phút). Loại được nó thì độ sẵn sàng từ ${formatPercent(oee.A)} lên ${formatPercent((oee.run + match.t) / oee.p)}.`,
            ),
          );
        }
        if (match2 && match2.t > total * 0.2) {
          list.push(
            say(
              `${((match2.t * 100) / total).toFixed(0)}% of the downtime has no cause written down: record it first.`,
              `${((match2.t * 100) / total).toFixed(0)}% thời gian dừng chưa ghi nguyên nhân: ghi đủ trước đã.`,
            ),
          );
        }
      }
      if (!values || total !== items[0]) {
        list.push(
          total === items[0]
            ? say(
                `Downtime costs ${formatHours(total[1])} h: list the stops by cause, start with change-over and the longest breakdown.`,
                `Dừng máy mất ${formatHours(total[1])} giờ: liệt kê lần dừng theo nguyên nhân, bắt đầu từ đổi mã và lần hỏng lâu nhất.`,
              )
            : total === items[1]
              ? say(
                  `Slow running costs ${formatHours(total[1])} h: measure the real cycle time and record stops shorter than 5 minutes.`,
                  `Chạy chậm mất ${formatHours(total[1])} giờ: đo lại chu kỳ thật và ghi cả những lần dừng dưới 5 phút.`,
                )
              : total === items[3]
                ? say(
                    `Rework costs ${formatHours(total[1])} h of machine time, before the time spent on the rework itself: fix its first cause.`,
                    `Hàng làm lại mất ${formatHours(total[1])} giờ máy, chưa kể giờ ngồi sửa: xử lý nguyên nhân gây làm lại nhiều nhất.`,
                  )
                : say(
                    `Defects cost ${formatHours(total[1])} h: make a Pareto of defect types.`,
                    `Hàng lỗi mất ${formatHours(total[1])} giờ: làm Pareto theo loại lỗi.`,
                  ),
        );
      }
      if (sortedSettings.length > 1 && sortedSettings[0].O * 100 < oeeTarget) {
        const firstSetting = sortedSettings[0];
        const firstItem = [
          ["A", firstSetting.A, say("availability", "sẵn sàng")],
          ["P", firstSetting.P, say("performance", "hiệu suất")],
          ["Q", firstSetting.Q, say("quality", "chất lượng")],
        ].sort((first, second) => first[1] - second[1])[0];
        list.push(
          say(
            `${firstSetting.n} is lowest (${formatPercent(firstSetting.O)}), held back by ${firstItem[2]} ${formatPercent(firstItem[1])}. Compare it with ${sortedSettings[sortedSettings.length - 1].n} (${formatPercent(sortedSettings[sortedSettings.length - 1].O)}).`,
            `${firstSetting.n} thấp nhất (${formatPercent(firstSetting.O)}), kéo xuống bởi yếu tố ${firstItem[2]} ${formatPercent(firstItem[1])}. So với ${sortedSettings[sortedSettings.length - 1].n} (${formatPercent(sortedSettings[sortedSettings.length - 1].O)}).`,
          ),
        );
      }
      if (product < oeeTarget && !kept.length) {
        list.push(
          say(
            `Halving the biggest loss alone would bring OEE from ${formatPercent(oee.O)} to about ${(product + product * (total === items[0] ? (oee.p - oee.run) / 2 / oee.run : total === items[1] ? (oee.run - oee.net) / 2 / oee.net : (oee.net - oee.good) / 2 / oee.good)).toFixed(1)}%.`,
            `Chỉ cần giảm một nửa khoản mất lớn nhất, OEE sẽ từ ${formatPercent(oee.O)} lên khoảng ${(product + product * (total === items[0] ? (oee.p - oee.run) / 2 / oee.run : total === items[1] ? (oee.run - oee.net) / 2 / oee.net : (oee.net - oee.good) / 2 / oee.good)).toFixed(1)}%.`,
          ),
        );
      }
      if (condition) {
        const goodFirstTime = sum(validRecords.map((validRecord) => validRecord.w));
        const total = sum(validRecords.map((validRecord) => validRecord.t));
        const keysGoodFirstTime = sum(validRecords.map((validRecord) => validRecord.k));
        const withPercentOfTolerance = (goodFirstTime) =>
          `${+goodFirstTime.toFixed(3)} (${total > 0 ? ((goodFirstTime * 100) / total).toFixed(2) : "0.00"}%)`;
        context.stat(
          "Good first time / reworked / scrapped",
          "Đạt lần đầu / làm lại / phế phẩm",
          `${withPercentOfTolerance(keysGoodFirstTime)} / ${withPercentOfTolerance(goodFirstTime)} / ${withPercentOfTolerance(total - keysGoodFirstTime - goodFirstTime)}`,
        );
        context.note(
          "Reworked parts count as a quality loss even when they are sold later: OEE measures parts that were right the first time.",
          "Hàng làm lại vẫn tính là mất chất lượng dù sau đó bán được: OEE chỉ tính hàng đạt ngay lần đầu.",
        );
      }
      context.stat(
        "A / P / Q",
        "A / P / Q",
        `${formatPercent(oee.A)} / ${formatPercent(oee.P)} / ${formatPercent(oee.Q)}`,
      );
      context.stat("OEE", "OEE", (oee.O * 100).toFixed(3) + "%");
      context.note(
        "Planned time = shift time minus breaks and planned maintenance. Use the same rule for every machine, or OEE cannot be compared.",
        "Giờ kế hoạch = giờ ca trừ nghỉ và bảo trì có kế hoạch. Mọi máy phải tính cùng một cách thì OEE mới so được.",
      );
      context.note(
        "Totals are weighted by time, not the average of the daily percentages. OEE of different products or lines is not directly comparable.",
        "Số tổng tính theo thời gian, không phải trung bình các tỉ lệ từng ngày. Không so trực tiếp OEE giữa các sản phẩm hoặc dây chuyền khác nhau.",
      );
      return finishSheet(context, report, top, say, list, level, "OEE", [
        `names, o = ${toPython(sortedSettings.map((sortedSetting) => sortedSetting.n))}, ${toPython(sortedSettings.map((sortedSetting) => sortedSetting.O * 100))}`,
        `fig, ax = plt.subplots(figsize=(8, 5)); ax.barh(names, o); ax.axvline(${oeeTarget}, color="green", ls="--")`,
      ]);
    },
  });
})();
