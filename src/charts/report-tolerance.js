/* One-page reports: guard band, tolerance stack-up. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text, sel } = Extra;
  const sheetKit = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, limits, spec, span, places, two, rgba, sum } = sheetKit;
  const { NAVY, BLUE, GREY, OK: ok, BAD, WARN, MUTED } = sheetKit.C;
  const toPython = Extra.py;
  const shortText = (text, limit) =>
    String(text).length > limit ? String(text).slice(0, limit - 1) + "…" : String(text);
  const formatRisk = (probability) =>
    (probability >= 0.1
      ? (probability * 100).toFixed(1)
      : probability >= 0.0001
        ? (probability * 100).toFixed(2)
        : "< 0.01") + "%";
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
  Extra.add("guardband", {
    group: "spc",
    name: [
      "Conformity decision with measurement uncertainty (guard band)",
      "Kết luận đạt / không đạt theo độ không đảm bảo đo (vùng bảo vệ)",
    ],
    fn: "guard band conformity uncertainty decision rule",
    controls: [
      col("c", "Measurement column", "Cột số đo", {
        pick: 1,
      }),
      col("n", "Part name column, optional", "Cột tên chi tiết, tuỳ chọn", {
        optional: true,
        any: true,
        id_ok: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      text("U", "Expanded uncertainty U (k = 2)", "Độ không đảm bảo đo mở rộng U (k = 2)", ""),
      sel("r", "Guard band", "Vùng bảo vệ", [
        ["1", "w = U: wrong acceptance at most 2.3%", "w = U: nhận nhầm tối đa 2,3%"],
        ["0.8224", "w = 0.82 U: wrong acceptance at most 5%", "w = 0,82 U: nhận nhầm tối đa 5%"],
        ["0", "none (simple acceptance): up to 50%", "không có (so thẳng với giới hạn): tới 50%"],
      ]),
      ...HEAD.filter((item) => item.id !== "mc"),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const contextLimits = limits(context);
      const expandedUncertaintyU = context.n("U");
      const number = Number(context.v.r);
      const measurementValues = context.num(context.v.c);
      const partNameLabels = context.v.n >= 0 ? context.text(context.v.n) : null;
      const validRecords = measurementValues
        .map((measurementValue, index) => ({
          v: measurementValue,
          n: (partNameLabels && partNameLabels[index]) || "#" + (index + 1),
        }))
        .filter((record) => record.v !== null);
      if (!(expandedUncertaintyU > 0)) {
        context.fail(
          "Enter the expanded uncertainty U (k = 2), a positive number.",
          "Hãy nhập độ không đảm bảo đo mở rộng U (k = 2), số dương.",
        );
      }
      if (!validRecords.length || validRecords.length > 500) {
        context.fail("Needs 1 to 500 values.", "Cần 1 đến 500 số đo.");
      }
      const ratio = expandedUncertaintyU / 2;
      const probability = number === 1 ? Spc.normCdf(-2) : number > 0 ? 0.05 : null;
      const difference2 =
        contextLimits.lsl !== null && contextLimits.usl !== null
          ? contextLimits.usl - contextLimits.lsl
          : null;
      const outsideProbability = (value) =>
        Spc.normCdf(-value / ratio) + Spc.normCdf((value - difference2) / ratio);
      let product = number * expandedUncertaintyU;
      if (
        probability !== null &&
        difference2 !== null &&
        product * 2 < difference2 &&
        outsideProbability(product) > probability * 1.005
      ) {
        if (outsideProbability(difference2 / 2) > probability) {
          context.fail(
            `U is too large for this tolerance: even a part measured exactly in the middle has a ${(outsideProbability(difference2 / 2) * 100).toFixed(1)}% chance of being out. Use a better device.`,
            `U quá lớn so với dung sai: chi tiết đo đúng giữa vẫn có ${(outsideProbability(difference2 / 2) * 100).toFixed(1)}% khả năng nằm ngoài. Cần thiết bị tốt hơn.`,
          );
        }
        let product2 = product;
        let ratio = difference2 / 2;
        for (let step = 0; step < 60; step++) {
          const ratio2 = (product2 + ratio) / 2;
          if (outsideProbability(ratio2) > probability) {
            product2 = ratio2;
          } else {
            ratio = ratio2;
          }
        }
        product = ratio;
        context.note(
          `Both limits are close to each other, so their risks add up: the guard band was widened from ${context.fmt(number * expandedUncertaintyU)} to ${context.fmt(product)} to keep the chosen risk.`,
          `Hai giới hạn gần nhau nên rủi ro hai phía cộng lại: vùng bảo vệ được nới từ ${context.fmt(number * expandedUncertaintyU)} lên ${context.fmt(product)} để giữ đúng mức rủi ro đã chọn.`,
        );
      }
      const acceptanceLimits = contextLimits.lsl === null ? null : contextLimits.lsl + product;
      const acceptanceLimits2 = contextLimits.usl === null ? null : contextLimits.usl - product;
      if (acceptanceLimits !== null && acceptanceLimits2 !== null && acceptanceLimits >= acceptanceLimits2) {
        context.fail(
          `U is too large: nothing is left of the tolerance after the guard bands (2w = ${context.fmt(product * 2)}, tolerance = ${context.fmt(contextLimits.usl - contextLimits.lsl)}). Use a better device.`,
          `U quá lớn: trừ vùng bảo vệ thì không còn dung sai (2w = ${context.fmt(product * 2)}, dung sai = ${context.fmt(contextLimits.usl - contextLimits.lsl)}). Cần thiết bị tốt hơn.`,
        );
      }
      validRecords.forEach((validRecord) => {
        validRecord.p =
          (contextLimits.lsl === null ? 0 : Spc.normCdf((contextLimits.lsl - validRecord.v) / ratio)) +
          (contextLimits.usl === null ? 0 : Spc.normCdf((validRecord.v - contextLimits.usl) / ratio));
        const minimum = Math.min(
          contextLimits.lsl === null ? Infinity : validRecord.v - contextLimits.lsl,
          contextLimits.usl === null ? Infinity : contextLimits.usl - validRecord.v,
        );
        const maximumProduct = Math.max(1, Math.abs(validRecord.v)) * 1e-9;
        validRecord.z =
          minimum >= product - maximumProduct
            ? 0
            : minimum >= -maximumProduct
              ? 1
              : minimum > -product + maximumProduct
                ? 2
                : 3;
        validRecord.e = minimum;
      });
      const accepted3 = validRecords.filter((validRecord) => validRecord.z === 0);
      const accepted = validRecords.filter((validRecord) => validRecord.z === 1 || validRecord.z === 2);
      const accepted2 = validRecords.filter((validRecord) => validRecord.z === 3);
      const maximum = Math.max(
        places(validRecords.map((validRecord) => validRecord.v)),
        places([expandedUncertaintyU]),
      );
      const formatValue = (value, digits = maximum) => value.toFixed(digits);
      const difference =
        contextLimits.lsl !== null && contextLimits.usl !== null
          ? contextLimits.usl - contextLimits.lsl
          : null;
      const level = accepted2.length ? "bad" : accepted.length ? "warn" : "ok";
      const total = accepted3.reduce((total, item) => Math.max(total, item.p), 0);
      const report = sheet(context, 1300);
      const text = "right";
      let top = report.header(
        context.title || say("CONFORMITY REPORT", "BÁO CÁO KẾT LUẬN ĐẠT / KHÔNG ĐẠT"),
        `${say("with measurement uncertainty", "có tính sai số đo")} · U = ${context.v.U} (k = 2) · w = ${formatValue(product, maximum + 1)} · ${say("normal errors assumed", "giả định sai số phân bố chuẩn")}`,
        {
          level,
          text: accepted2.length
            ? say(`${accepted2.length} REJECT`, `${accepted2.length} KHÔNG ĐẠT`)
            : accepted.length
              ? say(`${accepted.length} UNCERTAIN`, `${accepted.length} CHƯA CHẮC`)
              : say("ALL ACCEPTED", "ĐẠT TẤT CẢ"),
        },
        [
          [say("Part", "Chi tiết"), context.v.part],
          [say("Characteristic", "Đặc tính"), context.head[context.v.c]],
          [say("Specification", "Giới hạn kỹ thuật"), spec(contextLimits)],
          [
            say("Acceptance limits", "Giới hạn chấp nhận"),
            acceptanceLimits === null
              ? `≤ ${formatValue(acceptanceLimits2, maximum + 1)}`
              : acceptanceLimits2 === null
                ? `≥ ${formatValue(acceptanceLimits, maximum + 1)}`
                : `${formatValue(acceptanceLimits, maximum + 1)} … ${formatValue(acceptanceLimits2, maximum + 1)}`,
          ],
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Accepted", "Đạt"),
          `${accepted3.length} / ${validRecords.length}`,
          say("inside the acceptance limits", "trong giới hạn chấp nhận"),
          "ok",
        ],
        [
          say("Uncertain", "Chưa chắc"),
          String(accepted.length),
          say("within w of a limit", "cách giới hạn dưới w"),
          accepted.length ? "warn" : "ok",
        ],
        [
          say("Rejected", "Không đạt"),
          String(accepted2.length),
          say("outside beyond doubt", "chắc chắn ngoài giới hạn"),
          accepted2.length ? "bad" : "ok",
        ],
        [
          say("Highest risk accepted", "Rủi ro nhận nhầm cao nhất"),
          accepted3.length ? formatRisk(total) : "—",
          say("of an accepted part", "của hàng được nhận"),
          "",
        ],
        [
          say("Tolerance / U", "Dung sai / U"),
          difference === null ? "—" : (difference / expandedUncertaintyU).toFixed(1),
          difference === null
            ? ""
            : `${say("left to use", "còn dùng được")} ${(((difference - product * 2) * 100) / difference).toFixed(0)}%`,
          difference === null ? "" : difference / expandedUncertaintyU >= 9.999999999 ? "ok" : "warn",
        ],
      ]);
      report.panel(
        0.016,
        0.984,
        top,
        top + 330,
        say("Every value with its uncertainty ± U", "Từng số đo kèm sai số ± U"),
        say("green = accept, amber = uncertain", "xanh = nhận, vàng = chưa chắc"),
      );
      const range = span(
        validRecords.flatMap((validRecord) => [
          validRecord.v - expandedUncertaintyU,
          validRecord.v + expandedUncertaintyU,
        ]),
        {
          lsl: contextLimits.lsl === null ? null : contextLimits.lsl - product,
          usl: contextLimits.usl === null ? null : contextLimits.usl + product,
        },
        0.08,
      );
      const axis = report.axis(
        0.085,
        0.972,
        top + 36,
        top + 302,
        {
          range: [0, validRecords.length + 1],
          tickvals: validRecords
            .map((validRecord, index) => index + 1)
            .filter((total, index) => index % Math.ceil(validRecords.length / 14) === 0),
          ticktext: validRecords
            .map((validRecord) => context.safe(shortText(validRecord.n, 8)))
            .filter((safeResult, index) => index % Math.ceil(validRecords.length / 14) === 0),
        },
        {
          range,
          nticks: 8,
          tickformat: `.${Math.max(0, maximum - 1)}f`,
        },
      );
      const items = [ok, WARN, WARN, BAD];
      report.area(
        axis,
        0,
        1,
        acceptanceLimits ?? range[0],
        acceptanceLimits2 ?? range[1],
        "rgba(21,128,61,0.08)",
        {
          px: true,
        },
      );
      [
        [contextLimits.lsl, product],
        [contextLimits.usl, product],
      ].forEach(
        ([value]) =>
          value !== null &&
          product > 0 &&
          report.area(axis, 0, 1, value - product, value + product, "rgba(255,226,112,0.3)", {
            px: true,
          }),
      );
      sheetKit.specLines(report, axis, contextLimits, "y");
      report.put(axis, {
        type: "scatter",
        mode: "lines",
        x: validRecords.flatMap((validRecord, index) => [index + 1, index + 1, null]),
        y: validRecords.flatMap((validRecord) => [
          validRecord.v - expandedUncertaintyU,
          validRecord.v + expandedUncertaintyU,
          null,
        ]),
        line: {
          color: "#8F8F8F",
          width: 1.4,
        },
        hoverinfo: "skip",
      });
      report.put(axis, {
        type: "scatter",
        mode: "markers",
        x: validRecords.map((validRecord, index) => index + 1),
        y: validRecords.map((validRecord) => validRecord.v),
        marker: {
          size: validRecords.length > 120 ? 5 : 8,
          color: validRecords.map((validRecord) => items[validRecord.z]),
          line: {
            color: "#fff",
            width: 1,
          },
        },
        customdata: validRecords.map((validRecord) => context.safe(validRecord.n)),
        hovertemplate: "%{customdata}: %{y}<extra></extra>",
      });
      top += 342;
      const part = [...accepted2, ...accepted].sort((first, second) => first.e - second.e).slice(0, 12);
      if (part.length) {
        top = report.table(
          top,
          [
            [say("Part (closest cases first)", "Chi tiết (đáng lo nhất ở trên)"), 0.026],
            [say("Value", "Số đo"), 0.4, text],
            [say("Distance to limit", "Cách giới hạn"), 0.57, text],
            [say("Chance out of spec", "Khả năng ngoài giới hạn"), 0.77, text],
            [say("Decision", "Kết luận"), 0.974, text],
          ],
          part.map((item) => [
            [shortText(item.n, 30), null, true],
            formatValue(item.v),
            (item.e > 0 ? "+" : "") + formatValue(item.e, maximum + 1),
            formatRisk(item.p),
            [
              item.z === 3
                ? "✘ " + say("reject", "không đạt")
                : item.z === 1
                  ? "▲ " + say("inside, uncertain", "trong giới hạn, chưa chắc")
                  : "▲ " + say("outside, uncertain", "ngoài giới hạn, chưa chắc"),
              items[item.z],
              true,
            ],
          ]),
        );
      }
      const list = [];
      const partNames = (accepted) =>
        accepted
          .slice(0, 6)
          .map((item) => item.n)
          .join(", ") + (accepted.length > 6 ? "…" : "");
      if (accepted2.length) {
        list.push(
          say(`Reject or rework: ${partNames(accepted2)}.`, `Loại hoặc sửa: ${partNames(accepted2)}.`),
        );
      }
      if (accepted.length) {
        list.push(
          say(
            `Uncertain: ${partNames(accepted)}. Measure again with a better device or average several readings; do not decide on this single value.`,
            `Chưa chắc: ${partNames(accepted)}. Đo lại bằng thiết bị tốt hơn hoặc lấy trung bình nhiều lần đo; chưa kết luận bằng một số đo này.`,
          ),
        );
      }
      if (difference !== null && difference / expandedUncertaintyU < 9.999999999) {
        list.push(
          say(
            `U takes ${((expandedUncertaintyU * 100) / difference).toFixed(0)}% of the tolerance. To lose less tolerance, bring U down to ${formatValue(difference / 10, maximum + 1)} (one tenth of the tolerance).`,
            `U chiếm ${((expandedUncertaintyU * 100) / difference).toFixed(0)}% dung sai. Muốn ít mất dung sai hơn, giảm U xuống ${formatValue(difference / 10, maximum + 1)} (một phần mười dung sai).`,
          ),
        );
      }
      if (number === 0) {
        list.push(
          say(
            "No guard band is used: a part measured exactly at the limit has a 50% chance of being bad. Agree on this rule with the customer.",
            "Đang không dùng vùng bảo vệ: chi tiết đo đúng tại giới hạn có 50% khả năng là hàng lỗi. Cần thống nhất quy tắc này với khách.",
          ),
        );
      }
      if (!accepted2.length && !accepted.length) {
        list.push(
          say(
            "All parts can be accepted with the chosen risk. Record U and the rule on the report.",
            "Mọi chi tiết đều nhận được với mức rủi ro đã chọn. Ghi U và quy tắc vào báo cáo.",
          ),
        );
      }
      context.stat(
        "Accepted / uncertain / rejected",
        "Đạt / chưa chắc / không đạt",
        `${accepted3.length} / ${accepted.length} / ${accepted2.length}`,
      );
      context.stat(
        "Acceptance limits",
        "Giới hạn chấp nhận",
        `${acceptanceLimits === null ? "—" : formatValue(acceptanceLimits, maximum + 1)} … ${acceptanceLimits2 === null ? "—" : formatValue(acceptanceLimits2, maximum + 1)}`,
      );
      context.note(
        "Decide the rule before measuring and agree it with the customer. The supplier proves conformity inside the limits; a customer who rejects proves nonconformity outside them.",
        "Chọn quy tắc trước khi đo và thống nhất với khách. Bên giao hàng phải chứng minh đạt (thu vào trong); bên nhận muốn trả hàng phải chứng minh không đạt (nới ra ngoài).",
      );
      return finishSheet(
        context,
        report,
        top,
        say,
        list,
        level,
        say("Conformity with uncertainty", "Kết luận có tính sai số đo"),
        [
          `v = np.array(${toPython(validRecords.map((validRecord) => validRecord.v))}); U, w = ${expandedUncertaintyU}, ${product}`,
          'fig, ax = plt.subplots(figsize=(10, 5)); ax.errorbar(range(1, len(v) + 1), v, yerr=U, fmt="o")',
          ...[contextLimits.lsl, contextLimits.usl]
            .filter((item) => item !== null)
            .map(
              (validItem) =>
                `ax.axhline(${validItem}, color="red", ls="--"); ax.axhspan(${validItem} - w, ${validItem} + w, color="orange", alpha=0.15)`,
            ),
        ],
      );
    },
  });
  Extra.add("tolstack", {
    group: "spc",
    name: [
      "Tolerance stack-up: worst case and statistical (RSS)",
      "Chuỗi dung sai: trường hợp xấu nhất và thống kê (RSS)",
    ],
    fn: "tolerance stack-up assembly gap rss worst case",
    controls: [
      col("n", "Dimension name column", "Cột tên kích thước", {
        any: true,
        id_ok: true,
      }),
      col("a", "Nominal column", "Cột kích thước danh nghĩa", {
        pick: 0,
        loose: true,
      }),
      col("u", "Tolerance ± (or upper deviation)", "Cột dung sai ± (hoặc sai lệch trên)", {
        pick: 1,
      }),
      col("l", "Lower deviation, optional", "Cột sai lệch dưới, tuỳ chọn", {
        optional: true,
      }),
      col("d", "Direction +1 / −1 (or factor), optional", "Cột chiều +1 / −1 (hoặc hệ số), tuỳ chọn", {
        optional: true,
      }),
      text("lsl", "Smallest allowed gap (may be empty)", "Khe hở nhỏ nhất cho phép (có thể trống)", ""),
      text("usl", "Largest allowed gap (may be empty)", "Khe hở lớn nhất cho phép (có thể trống)", ""),
      num("k", "Cpk of each part", "Cpk của từng chi tiết", 1),
      num("b", "Safety factor on RSS (1 to 1.5)", "Hệ số an toàn cho RSS (1 đến 1,5)", 1),
      ...HEAD.filter((item) => item.id === "part" || item.id === "who"),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const contextLimits = limits(context);
      const cpkEachPart = context.n("k");
      const safetyFactorOnRSS = context.n("b");
      const dimensionNameLabels = context.text(context.v.n);
      const nominalValues = context.num(context.v.a);
      const toleranceValues = context.num(context.v.u);
      const lowerDeviationValues = context.v.l >= 0 ? context.num(context.v.l) : null;
      const direction1Values = context.v.d >= 0 ? context.num(context.v.d) : null;
      if (!(cpkEachPart > 0)) {
        context.fail("Cpk must be positive.", "Cpk phải là số dương.");
      }
      if (!(safetyFactorOnRSS >= 1) || !(safetyFactorOnRSS <= 3)) {
        context.fail("The safety factor must be 1 to 3.", "Hệ số an toàn phải từ 1 đến 3.");
      }
      const validRecords = nominalValues
        .map((nominalValue, index) => ({
          i: index,
          a: nominalValue,
          n: dimensionNameLabels[index] || "#" + (index + 1),
          u: toleranceValues[index],
          l: lowerDeviationValues
            ? lowerDeviationValues[index]
            : toleranceValues[index] === null
              ? null
              : -toleranceValues[index],
          c: direction1Values ? direction1Values[index] : 1,
        }))
        .filter((record) => record.a !== null || record.u !== null);
      if (validRecords.length < 2 || validRecords.length > 25) {
        context.fail("Needs 2 to 25 dimensions.", "Cần 2 đến 25 kích thước.");
      }
      const match = validRecords.find((validRecord) =>
        [validRecord.a, validRecord.u, validRecord.l, validRecord.c].some((item) => item === null),
      );
      if (match) {
        context.fail(`"${match.n}": a number is missing.`, `"${match.n}": thiếu số.`);
      }
      if (validRecords.some((validRecord) => validRecord.c === 0)) {
        context.fail("Direction cannot be 0.", "Chiều không được bằng 0.");
      }
      const match2 = validRecords.find((validRecord) => validRecord.u <= validRecord.l);
      if (match2) {
        context.fail(
          `"${match2.n}": the tolerance must be above 0 (upper deviation above lower).`,
          `"${match2.n}": dung sai phải lớn hơn 0 (sai lệch trên lớn hơn sai lệch dưới).`,
        );
      }
      validRecords.forEach((validRecord) => {
        validRecord.t = (validRecord.u - validRecord.l) / 2;
        validRecord.mid = validRecord.a + (validRecord.u + validRecord.l) / 2;
        validRecord.w = Math.abs(validRecord.c) * validRecord.t;
      });
      const mean = sum(validRecords.map((validRecord) => validRecord.c * validRecord.mid));
      const weightsMean = sum(validRecords.map((validRecord) => validRecord.w));
      const root = Math.sqrt(sum(validRecords.map((validRecord) => validRecord.w ** 2)));
      const safetyFactorOnRSSMean = safetyFactorOnRSS * root;
      const ratio = safetyFactorOnRSSMean / (cpkEachPart * 3);
      const minimum = Math.min(
        contextLimits.lsl === null ? Infinity : mean - contextLimits.lsl,
        contextLimits.usl === null ? Infinity : contextLimits.usl - mean,
      );
      const condition = minimum >= weightsMean - 1e-12;
      const minimumCondition = minimum >= safetyFactorOnRSSMean - 1e-12;
      const assemblyCpk = minimum / (ratio * 3);
      const ppmResult = Spc.ppm(mean, ratio, contextLimits.lsl, contextLimits.usl);
      const minimum2 = Math.min(
        6,
        Math.max(
          ...[
            validRecords.map((validRecord) => validRecord.a),
            validRecords.map((validRecord) => validRecord.u),
            validRecords.map((validRecord) => validRecord.l),
          ].map(places),
        ) + 1,
      );
      const formatValue = (value) => value.toFixed(minimum2);
      const level = condition ? "ok" : minimumCondition ? "warn" : "bad";
      const report = sheet(context, 1300);
      const text = "right";
      const sorted = validRecords.slice().sort((first, second) => second.w - first.w);
      const assemblyCpk2 = ppmResult >= 1 ? String(Math.round(ppmResult)) : ppmResult.toFixed(2);
      let _ = report.header(
        context.title || say("TOLERANCE CHAIN REPORT", "BÁO CÁO CHUỖI DUNG SAI"),
        `${validRecords.length} ${say("dimensions", "kích thước")} · ${say("worst case and statistical (RSS)", "xấu nhất và thống kê (RSS)")}`,
        {
          level,
          text: condition
            ? say("ALWAYS FITS", "LUÔN LẮP ĐƯỢC")
            : minimumCondition
              ? say("OK STATISTICALLY", "ĐẠT THEO THỐNG KÊ")
              : say("NOT OK", "CHƯA ĐẠT"),
        },
        [
          [say("Assembly", "Cụm lắp"), context.v.part],
          [say("Allowed result", "Kết quả cho phép"), spec(contextLimits)],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      _ = report.tiles(_, [
        [
          say("Mean result", "Kết quả trung bình"),
          formatValue(mean),
          say("all parts mid-tolerance", "mọi chi tiết ở giữa dung sai"),
          "",
        ],
        [
          say("Worst case", "Xấu nhất"),
          "± " + formatValue(weightsMean),
          `${formatValue(mean - weightsMean)} … ${formatValue(mean + weightsMean)}`,
          condition ? "ok" : "bad",
        ],
        [
          say("Statistical", "Thống kê") + (safetyFactorOnRSS > 1 ? ` × ${safetyFactorOnRSS}` : " (RSS)"),
          "± " + formatValue(safetyFactorOnRSSMean),
          `${formatValue(mean - safetyFactorOnRSSMean)} … ${formatValue(mean + safetyFactorOnRSSMean)}`,
          minimumCondition ? "ok" : "bad",
        ],
        [
          say("Assembly Cpk", "Cpk khi lắp"),
          two(assemblyCpk),
          `${say("parts with Cpk", "chi tiết có Cpk")} ${cpkEachPart}`,
          assemblyCpk >= 1.33 ? "ok" : assemblyCpk >= 1 ? "warn" : "bad",
        ],
        [
          say("Expected bad assemblies", "Dự kiến cụm lỗi"),
          assemblyCpk2,
          "ppm",
          ppmResult > 2700 ? "bad" : ppmResult > 63 ? "warn" : "ok",
        ],
      ]);
      report.panel(
        0.016,
        0.555,
        _,
        _ + 260,
        say("Result against the allowed range", "Kết quả so với khoảng cho phép"),
      );
      const range = span(
        [mean - weightsMean, mean + weightsMean, mean - ratio * 4, mean + ratio * 4],
        contextLimits,
        0.1,
      );
      const axis = report.axis(
        0.12,
        0.54,
        _ + 48,
        _ + 232,
        {
          range,
          nticks: 6,
          tickformat: `.${Math.max(0, minimum2 - 1)}f`,
        },
        {
          range: [-0.7, 2.7],
          tickvals: [2, 1, 0],
          ticktext: [
            say("Worst", "Xấu nhất"),
            say("Statistical", "Thống kê"),
            say("Distribution", "Phân bố"),
          ],
          showgrid: false,
        },
      );
      report.area(
        axis,
        contextLimits.lsl ?? range[0],
        contextLimits.usl ?? range[1],
        0,
        1,
        "rgba(21,128,61,0.07)",
        {
          py: true,
        },
      );
      [
        [weightsMean, 2, condition],
        [safetyFactorOnRSSMean, 1, minimumCondition],
      ].forEach(([value, part, part2]) => {
        report.put(axis, {
          type: "scatter",
          mode: "lines",
          x: [mean - value, mean + value],
          y: [part, part],
          line: {
            color: part2 ? ok : BAD,
            width: 14,
          },
        });
      });
      const x = Array.from(
        {
          length: 81,
        },
        (item, index) => mean - ratio * 4 + (ratio * 8 * index) / 80,
      );
      report.put(axis, {
        type: "scatter",
        mode: "lines",
        x,
        y: x.map((value) => Math.exp(-((value - mean) ** 2) / (ratio * 2 * ratio)) * 1 - 0.5),
        fill: "toself",
        fillcolor: rgba(BLUE, 0.2),
        line: {
          color: BLUE,
          width: 2,
        },
      });
      report.seg(axis, mean, mean, 0, 1, NAVY, {
        py: true,
        dash: "dot",
      });
      sheetKit.specLines(report, axis, contextLimits, "x");
      report.panel(
        0.567,
        0.984,
        _,
        _ + 260,
        say(
          "Who uses the tolerance (share of variance)",
          "Kích thước nào chiếm nhiều nhất (theo phương sai)",
        ),
      );
      const part = sorted.slice(0, 8);
      const axis2 = report.axis(
        0.7,
        0.955,
        _ + 36,
        _ + 232,
        {
          rangemode: "tozero",
          ticksuffix: "%",
          nticks: 5,
        },
        {
          range: [part.length - 0.4, -0.6],
          tickvals: part.map((item, index) => index),
          ticktext: part.map((item) => context.safe(shortText(item.n, 15))),
          showgrid: false,
        },
      );
      report.put(axis2, {
        type: "bar",
        orientation: "h",
        x: part.map((item) => (item.w ** 2 * 100) / root ** 2),
        y: part.map((item, index) => index),
        width: 0.62,
        marker: {
          color: part.map((item, index) => (index ? "#9AC8EC" : NAVY)),
        },
      });
      part.forEach((item, index) =>
        report.mark(
          axis2,
          (item.w ** 2 * 100) / root ** 2,
          index,
          ((item.w ** 2 * 100) / root ** 2).toFixed(0) + "%",
          {
            at: "left",
            dx: 4,
            color: NAVY,
          },
        ),
      );
      _ += 272;
      _ = report.table(
        _,
        [
          [say("Dimension", "Kích thước"), 0.026],
          [say("Factor", "Hệ số"), 0.36, text],
          [say("Mid value", "Giá trị giữa"), 0.5, text],
          [say("Tolerance ±", "Dung sai ±"), 0.64, text],
          [say("Worst-case share", "Phần xấu nhất"), 0.81, text],
          [say("Variance share", "Phần phương sai"), 0.974, text],
        ],
        validRecords.map((validRecord) => [
          [shortText(validRecord.n, 32), null, true],
          (validRecord.c > 0 ? "+" : "") + validRecord.c,
          formatValue(validRecord.mid),
          formatValue(validRecord.t),
          ((validRecord.w * 100) / weightsMean).toFixed(0) + "%",
          ((validRecord.w ** 2 * 100) / root ** 2).toFixed(0) + "%",
        ]),
        22,
      );
      const list = [];
      const ratio2 =
        contextLimits.lsl !== null && contextLimits.usl !== null
          ? (contextLimits.lsl + contextLimits.usl) / 2
          : null;
      const ratio3 = ratio2 === null ? null : (contextLimits.usl - contextLimits.lsl) / 2;
      if (condition) {
        list.push(
          say(
            "Even the worst combination fits. " +
              (weightsMean < minimum * 0.7
                ? "There is room to loosen the cheapest-to-gain tolerance."
                : "Keep the tolerances."),
            "Kể cả tổ hợp xấu nhất vẫn lắp được. " +
              (weightsMean < minimum * 0.7
                ? "Còn dư, có thể nới dung sai nào khó gia công nhất."
                : "Giữ nguyên dung sai."),
          ),
        );
      } else if (minimumCondition) {
        list.push(
          say(
            `Accept statistically only if every part keeps Cpk ≥ ${cpkEachPart}, is centred and comes from independent production. Expected ${assemblyCpk2} ppm; worst case still exceeds the limit by ${formatValue(weightsMean - minimum)}.`,
            `Chỉ nhận theo thống kê khi mọi chi tiết giữ Cpk ≥ ${cpkEachPart}, đúng tâm và sản xuất độc lập nhau. Dự kiến ${assemblyCpk2} ppm; trường hợp xấu nhất vẫn vượt giới hạn ${formatValue(weightsMean - minimum)}.`,
          ),
        );
      }
      if (ratio2 !== null && Math.abs(mean - ratio2) > ratio3 * 0.05) {
        list.push(
          say(
            `Mean result ${formatValue(mean)} is off the middle ${formatValue(ratio2)}: change one nominal by ${formatValue(Math.abs(ratio2 - mean) / Math.abs(sorted[sorted.length - 1].c))} to centre it, this costs nothing in tolerance.`,
            `Kết quả trung bình ${formatValue(mean)} lệch khỏi giữa ${formatValue(ratio2)}: đổi một kích thước danh nghĩa ${formatValue(Math.abs(ratio2 - mean) / Math.abs(sorted[sorted.length - 1].c))} để về giữa, không tốn thêm dung sai.`,
          ),
        );
      }
      if (!minimumCondition) {
        const first = sorted[0];
        const difference = (minimum / safetyFactorOnRSS) ** 2 - (root ** 2 - first.w ** 2);
        list.push(
          minimum <= 0
            ? say(
                "The mean result is already outside the allowed range: correct the nominals first.",
                "Kết quả trung bình đã nằm ngoài khoảng cho phép: sửa kích thước danh nghĩa trước.",
              )
            : difference > 0
              ? say(
                  `Tighten "${first.n}" first: from ±${formatValue(first.t)} to ±${formatValue(Math.sqrt(difference) / Math.abs(first.c))} makes the statistical result fit.`,
                  `Siết "${first.n}" trước: từ ±${formatValue(first.t)} xuống ±${formatValue(Math.sqrt(difference) / Math.abs(first.c))} thì đạt theo thống kê.`,
                )
              : say(
                  `Tightening one dimension is not enough: reduce all tolerances to about ${((minimum * 100) / safetyFactorOnRSSMean).toFixed(0)}% or remove a part from the chain.`,
                  `Siết một kích thước không đủ: giảm mọi dung sai còn khoảng ${((minimum * 100) / safetyFactorOnRSSMean).toFixed(0)}%, hoặc bớt một chi tiết khỏi chuỗi.`,
                ),
        );
      }
      if (safetyFactorOnRSS === 1 && !condition) {
        list.push(
          say(
            "If parts may drift off centre, set the safety factor to 1.5 and check again.",
            "Nếu chi tiết có thể trôi khỏi tâm, đặt hệ số an toàn 1,5 rồi kiểm lại.",
          ),
        );
      }
      context.stat(
        "Mean / worst case / statistical",
        "Trung bình / xấu nhất / thống kê",
        `${formatValue(mean)} / ±${formatValue(weightsMean)} / ±${formatValue(safetyFactorOnRSSMean)}`,
      );
      context.stat("Assembly Cpk / ppm", "Cpk khi lắp / ppm", `${assemblyCpk.toFixed(3)} / ${assemblyCpk2}`);
      context.note(
        "RSS assumes independent, centred, roughly normal parts. It does not hold for a few parts from one batch or for sorted parts.",
        "RSS giả định các chi tiết độc lập, đúng tâm, gần chuẩn. Không dùng được khi chỉ có vài chi tiết cùng lô hoặc hàng đã phân loại.",
      );
      return finishSheet(context, report, _, say, list, level, say("Tolerance chain", "Chuỗi dung sai"), [
        `rng = np.random.default_rng(1); c, mid, t = map(np.array, (${toPython(validRecords.map((validRecord) => validRecord.c))}, ${toPython(validRecords.map((validRecord) => validRecord.mid))}, ${toPython(validRecords.map((validRecord) => validRecord.t))}))`,
        `g = (c * rng.normal(mid, t / (3 * ${cpkEachPart}), (200000, len(c)))).sum(axis=1)`,
        "fig, ax = plt.subplots(figsize=(9, 5)); ax.hist(g, bins=80)",
        ...[contextLimits.lsl, contextLimits.usl]
          .filter((item) => item !== null)
          .map((validItem) => `ax.axvline(${validItem}, color="red", ls="--")`),
      ]);
    },
  });
})();
