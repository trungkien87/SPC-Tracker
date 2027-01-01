/* One-page reports: acceptance run, requirement gates, punch list, PM interval. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text, sel } = Extra;
  const sheetKit = Extra.sheetKit;
  const { sheet, LANG, speak, today, rgba, sum } = sheetKit;
  const { NAVY, BLUE, GREY, OK: color, BAD, WARN, MUTED } = sheetKit.C;
  const toPython = Extra.py;
  const RIGHT = "right";
  const { cut, close, WHO, MC: value } = Extra.projectKit;
  const unique = (values) => [...new Set(values)];
  const poissonCdf = (count, rate) => {
    let exponential = Math.exp(-rate);
    let exponential2 = exponential;
    for (let step = 1; step <= count; step++) {
      exponential *= rate / step;
      exponential2 += exponential;
    }
    return exponential2;
  };
  const failureUpperLimit = (failures, confidence) => {
    let failures2 = failures;
    let total = failures + 10 + Math.sqrt(failures + 1) * 10;
    for (let step = 0; step < 80; step++) {
      const ratio = (failures2 + total) / 2;
      if (poissonCdf(failures, ratio) > 1 - confidence) {
        failures2 = ratio;
      } else {
        total = ratio;
      }
    }
    return (failures2 + total) / 2;
  };
  Extra.poisUp = failureUpperLimit;
  Extra.add("runtest", {
    group: "spc",
    name: [
      "Acceptance run (FAT / SAT): stops, MTBF, MTTR, output",
      "Chạy thử nghiệm thu (FAT / SAT): dừng máy, MTBF, MTTR, sản lượng",
    ],
    fn: "acceptance run fat sat mtbf mttr availability run at rate endurance dry run",
    controls: [
      col("t", "Length of each stop (min)", "Cột thời gian mỗi lần dừng (phút)", {
        abs: true,
        pick: 1,
        quiet: true,
        loose: true,
      }),
      col("g", "Cause column", "Cột nguyên nhân", {
        abs: true,
        pick: 0,
        any: true,
      }),
      num("p", "Planned run (min)", "Thời gian chạy thử (phút)", 480),
      num("n", "Parts made", "Tổng số chi tiết làm ra", ""),
      num("ok", "Good parts", "Số chi tiết đạt", ""),
      num("c", "Cycle time in the specification (s)", "Chu kỳ ghi trong spec (giây)", ""),
      num("a", "Availability required, %", "Độ sẵn sàng yêu cầu, %", 95),
      num("q", "Good share required, %", "Tỉ lệ đạt yêu cầu, %", 99),
      num("mb", "MTBF required (min), optional", "MTBF yêu cầu (phút), tuỳ chọn", ""),
      sel("st", "Stage", "Chặng", [
        ["FAT", "FAT (at the supplier)", "FAT (tại nhà thầu)"],
        ["SAT", "SAT (in your factory)", "SAT (tại nhà máy)"],
        ["-", "Other", "Khác"],
      ]),
      value,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const lengthEachStopValues = context.num(context.v.t);
      const causeLabels = context.text(context.v.g);
      const plannedRun = context.n("p");
      const partsMade = context.n("n");
      const goodParts = context.n("ok");
      const cycleTimeSpecification = context.n("c");
      const availabilityRequired = context.n("a");
      const goodShareRequired = context.n("q");
      const mtbfRequired = context.n("mb") || null;
      if (!(plannedRun > 0)) {
        context.fail("Enter the planned run in minutes.", "Hãy nhập thời gian chạy thử (phút).");
      }
      if (!(partsMade > 0) || !(goodParts >= 0) || !(goodParts <= partsMade)) {
        context.fail(
          "Enter the parts made and the good parts (good ≤ made).",
          "Hãy nhập tổng số chi tiết và số đạt (đạt ≤ tổng).",
        );
      }
      if (!(cycleTimeSpecification > 0)) {
        context.fail("Enter the cycle time of the specification.", "Hãy nhập chu kỳ ghi trong spec.");
      }
      const validRecords = lengthEachStopValues
        .map((item, index) => ({
          t: item,
          g: String(causeLabels[index] || "").trim() || say("not recorded", "không ghi"),
        }))
        .filter((record) => record.t !== null && record.t > 0);
      const position = lengthEachStopValues.findIndex(
        (value, index) => value === null && String(causeLabels[index] || "").trim(),
      );
      if (position >= 0) {
        context.fail(
          `Data row ${position + 1}: the stop has no length in minutes.`,
          `Dòng dữ liệu ${position + 1}: lần dừng chưa ghi số phút.`,
        );
      }
      if (lengthEachStopValues.some((value) => value !== null && value < 0)) {
        context.fail("A stop cannot be negative.", "Thời gian dừng không được âm.");
      }
      const total = sum(validRecords.map((validRecord) => validRecord.t));
      const difference = plannedRun - total;
      if (!(difference > 0)) {
        context.fail(
          "Stops add up to more than the planned run.",
          "Tổng thời gian dừng lớn hơn thời gian chạy thử.",
        );
      }
      const validRecordCount = validRecords.length;
      const ratio2 = difference / plannedRun;
      const mtbf = validRecordCount ? difference / validRecordCount : null;
      const mtbf2 = difference / failureUpperLimit(validRecordCount, 0.9);
      const mttr = validRecordCount ? total / validRecordCount : 0;
      const measuredCycleTime = (difference * 60) / partsMade;
      const ratio = goodParts / partsMade;
      const wilsonResult = Spc.wilson
        ? Spc.wilson(goodParts, partsMade)
        : (() => {
            const value = 1.959964;
            const total = 1 + (value * value) / partsMade;
            const ratio2 = (ratio + (value * value) / 2 / partsMade) / total;
            const ratio3 =
              (value *
                Math.sqrt((ratio * (1 - ratio)) / partsMade + (value * value) / 4 / partsMade / partsMade)) /
              total;
            return [ratio2 - ratio3, ratio2 + ratio3];
          })();
      const ratio3 = cycleTimeSpecification / measuredCycleTime;
      const product = ratio2 * Math.min(1, ratio3) * ratio;
      const goodPartsRatio = goodParts / (plannedRun / 60);
      const sortedRecords = unique(validRecords.map((validRecord) => validRecord.g))
        .map((uniqueGroup) => ({
          g: uniqueGroup,
          n: validRecords.filter((validRecord) => validRecord.g === uniqueGroup).length,
          t: sum(validRecords.filter((validRecord) => validRecord.g === uniqueGroup).map((item) => item.t)),
        }))
        .sort((first, second) => second.t - first.t);
      const items = [
        [
          say("Availability", "Độ sẵn sàng"),
          `≥ ${availabilityRequired}%`,
          (ratio2 * 100).toFixed(1) + "%",
          ratio2 * 100 >= availabilityRequired,
          `${total.toFixed(0)} ${say("min lost", "phút dừng")}`,
        ],
        [
          say("Cycle time", "Chu kỳ"),
          `≤ ${cycleTimeSpecification} s`,
          measuredCycleTime.toFixed(2) + " s",
          measuredCycleTime <= cycleTimeSpecification,
          say("running time / parts", "thời gian chạy / số chi tiết"),
        ],
        [
          say("Good parts", "Tỉ lệ đạt"),
          `≥ ${goodShareRequired}%`,
          (ratio * 100).toFixed(2) + "%",
          ratio * 100 >= goodShareRequired,
          `95%: ${(wilsonResult[0] * 100).toFixed(1)} … ${(wilsonResult[1] * 100).toFixed(1)}%`,
        ],
        ...(mtbfRequired
          ? [
              [
                "MTBF",
                `≥ ${mtbfRequired} ${say("min", "phút")}`,
                mtbf === null
                  ? `> ${mtbf2.toFixed(0)} ${say("min", "phút")}`
                  : mtbf.toFixed(0) + " " + say("min", "phút"),
                mtbf === null ? mtbf2 >= mtbfRequired : mtbf >= mtbfRequired,
                `${say("90% sure of", "chắc 90% là")} ≥ ${mtbf2.toFixed(0)} ${say("min", "phút")}`,
              ],
            ]
          : []),
      ];
      const validItems = items.filter((item) => !item[3]);
      const condition = (mtbfRequired && mtbf2 < mtbfRequired) || wilsonResult[0] * 100 < goodShareRequired;
      const level = validItems.length ? "bad" : condition ? "warn" : "ok";
      const report = sheet(context, 1200);
      const text = context.v.st === "-" ? "" : context.v.st + " · ";
      let top = report.header(
        context.title || text + say("ACCEPTANCE RUN", "CHẠY THỬ NGHIỆM THU"),
        `${plannedRun} ${say("min", "phút")} · ${partsMade} ${say("parts", "chi tiết")} · ${validRecordCount} ${say("stops", "lần dừng")}`,
        {
          level,
          text: validItems.length
            ? say("NOT ACCEPTED", "CHƯA ĐẠT")
            : condition
              ? say("NOT PROVEN YET, RUN LONGER", "CHƯA ĐỦ BẰNG CHỨNG, THỬ THÊM")
              : say("ACCEPTED", "ĐẠT"),
        },
        [
          [say("Machine", "Máy"), context.v.mc],
          [say("Stage", "Chặng"), context.v.st === "-" ? "" : context.v.st],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Good parts per hour", "Chi tiết đạt mỗi giờ"),
          goodPartsRatio.toFixed(1),
          say("stops included", "đã tính lúc dừng"),
          "",
        ],
        [
          "MTBF",
          mtbf === null ? "—" : mtbf.toFixed(0) + " " + say("min", "phút"),
          `${say("90% sure of", "chắc 90% là")} ≥ ${mtbf2.toFixed(0)}`,
          mtbfRequired && mtbf2 < mtbfRequired ? "warn" : "",
        ],
        [
          "MTTR",
          mttr.toFixed(1) + " " + say("min", "phút"),
          say("mean repair time", "thời gian sửa trung bình"),
          "",
        ],
        [
          "OEE",
          (product * 100).toFixed(1) + "%",
          ratio3 > 1.05
            ? say("speed counted as 100%", "tốc độ chỉ tính 100%")
            : say("at the specified cycle time", "theo chu kỳ trong spec"),
          ratio3 > 1.05 ? "warn" : "",
        ],
        [
          say("Requirements met", "Yêu cầu đạt"),
          `${items.length - validItems.length}/${items.length}`,
          "",
          validItems.length ? "bad" : "ok",
        ],
      ]);
      top = report.table(
        top,
        [
          [say("Requirement", "Yêu cầu"), 0.026],
          [say("Specification", "Trong spec"), 0.42, RIGHT],
          [say("Measured", "Đo được"), 0.6, RIGHT],
          [say("How sure", "Độ chắc chắn"), 0.64],
          [say("Result", "Kết quả"), 0.974, RIGHT],
        ],
        items.map((item) => [
          [item[0], null, true],
          item[1],
          [item[2], item[3] ? color : BAD, true],
          [item[4], MUTED],
          [item[3] ? say("met", "đạt") : say("NOT met", "CHƯA đạt"), item[3] ? color : BAD, true],
        ]),
        26,
      );
      if (validRecordCount) {
        const part = sortedRecords.slice(0, 9);
        const maximum = Math.max(180, 56 + part.length * 26);
        report.panel(
          0.016,
          0.6,
          top,
          top + maximum,
          say("Lost minutes by cause", "Phút dừng theo nguyên nhân"),
          say("minutes (number of stops)", "phút (số lần)"),
        );
        const axis = report.axis(
          0.25,
          0.585,
          top + 34,
          top + maximum - 14,
          {
            range: [0, part[0].t * 1.3],
            showticklabels: false,
          },
          {
            range: [part.length - 0.4, -0.6],
            tickvals: part.map((item, index) => index),
            ticktext: part.map((item) => context.safe(cut(item.g, 30))),
            showgrid: false,
          },
        );
        report.put(axis, {
          type: "bar",
          orientation: "h",
          x: part.map((item) => item.t),
          y: part.map((item, index) => index),
          width: 0.6,
          marker: {
            color: part.map((item, index) => (index ? "#9AC8EC" : BAD)),
          },
        });
        part.forEach((item, index) =>
          report.mark(axis, item.t, index, `${+item.t.toFixed(1)} (${item.n})`, {
            at: "left",
            dx: 5,
          }),
        );
        report.panel(
          0.612,
          0.984,
          top,
          top + maximum,
          say("Stops in the recorded order", "Các lần dừng theo thứ tự ghi"),
          say("minutes", "phút"),
        );
        const axis2 = report.axis(
          0.65,
          0.97,
          top + 36,
          top + maximum - 28,
          {
            range: [0, validRecordCount + 1],
            nticks: 8,
            tickformat: "d",
          },
          {
            rangemode: "tozero",
            nticks: 5,
          },
        );
        report.put(axis2, {
          type: "bar",
          x: validRecords.map((validRecord, index) => index + 1),
          y: validRecords.map((validRecord) => validRecord.t),
          width: 0.6,
          marker: {
            color: validRecords.map((validRecord) =>
              validRecord.g === sortedRecords[0].g ? BAD : "#9AC8EC",
            ),
          },
        });
        top += maximum + 12;
      }
      {
        const items = [
          [
            say("Machine configuration & layout", "Cấu hình & bố trí máy"),
            say("final drawing, 5S, stations", "đúng bản vẽ cuối, 5S, trạm"),
          ],
          [
            say("Equipment & component brands", "Thiết bị & thương hiệu linh kiện"),
            say("PLC, HMI, pneumatic, motor, sensor per BOM", "PLC, HMI, khí nén, motor, sensor đúng BOM"),
          ],
          [
            say("Product quality after assembly", "Chất lượng sản phẩm sau lắp"),
            say("no missing / deformed parts; defect ≤ 0.5%", "không thiếu / biến dạng; lỗi ≤ 0,5%"),
          ],
          [
            say("Automatic feeding / autonomy", "Hệ cấp phôi tự động"),
            say("within the agreed target", "trong mục tiêu đã thống nhất"),
          ],
          [
            say("Continuous operation", "Vận hành liên tục"),
            say("start–stop ≤ 3 min, changeover ≤ 10 min", "start–stop ≤ 3 phút, đổi model ≤ 10 phút"),
          ],
          [
            say("NG detection & handling", "Phát hiện & xử lý NG"),
            say("100% of target defects", "phát hiện 100% lỗi mục tiêu"),
          ],
          [
            say("Safety & ergonomics", "An toàn & ergonomics"),
            say("noise ≤ 80 dB at 1 m, interlock, e-stop", "ồn ≤ 80 dB cách 1 m, interlock, dừng khẩn"),
          ],
          [
            say("Maintenance documents", "Hồ sơ bảo trì"),
            say("manual & troubleshooting checklist", "hướng dẫn & checklist xử lý sự cố"),
          ],
          [
            say("Machine performance", "Hiệu năng máy"),
            say("cycle ≤ target, downtime ≤ 2.5%, OEE ≥ 90%", "cycle ≤ mục tiêu, downtime ≤ 2,5%, OEE ≥ 90%"),
          ],
        ];
        report.rect(0.016, 0.984, top, top + 24, "#E6E6E6");
        report.say(
          0.026,
          top + 12,
          say(
            "New-machine acceptance criteria (tick at the review)",
            "Tiêu chí nghiệm thu máy mới (tích khi xét)",
          ),
          {
            size: 11,
            bold: true,
            color: "#1C1C1C",
          },
        );
        top += 24;
        top = report.table(
          top,
          [
            ["", 0.026],
            [say("Criterion", "Tiêu chí"), 0.05],
            [say("Standard", "Chuẩn"), 0.58],
            [say("Met", "Đạt"), 0.974, RIGHT],
          ],
          items.map((item, index) => [String(index + 1), [item[0], null, true], [item[1], MUTED], "[   ]"]),
          26,
        );
      }
      const list = [];
      validItems.forEach((validItem) =>
        list.push(
          say(
            `${validItem[0]} ${validItem[2]} against ${validItem[1]}: put it on the open list; the supplier corrects it and repeats the run.`,
            `${validItem[0]} ${validItem[2]} so với ${validItem[1]}: đưa vào danh sách việc tồn; nhà thầu sửa rồi chạy lại.`,
          ),
        ),
      );
      if (validRecordCount) {
        list.push(
          say(
            `Start with "${sortedRecords[0].g}": ${((sortedRecords[0].t * 100) / total).toFixed(0)}% of the lost time.`,
            `Bắt đầu từ "${sortedRecords[0].g}": chiếm ${((sortedRecords[0].t * 100) / total).toFixed(0)}% thời gian dừng.`,
          ),
        );
      }
      if (mtbfRequired && mtbf2 < mtbfRequired) {
        const product = failureUpperLimit(0, 0.9) * mtbfRequired;
        list.push(
          say(
            `This run is too short to prove MTBF ${mtbfRequired} min: with 90% confidence it needs at least ${Math.ceil(product)} min without a stop. Agree on a longer run.`,
            `Chạy thử này còn ngắn để chứng minh MTBF ${mtbfRequired} phút: muốn chắc 90% cần ít nhất ${Math.ceil(product)} phút không dừng lần nào. Thống nhất chạy thử dài hơn.`,
          ),
        );
      }
      if (!validItems.length && wilsonResult[0] * 100 < goodShareRequired) {
        list.push(
          say(
            `The good share is met, but with ${partsMade} parts the true value may be as low as ${(wilsonResult[0] * 100).toFixed(1)}%.`,
            `Tỉ lệ đạt đã đủ, nhưng với ${partsMade} chi tiết, giá trị thật có thể chỉ ${(wilsonResult[0] * 100).toFixed(1)}%.`,
          ),
        );
      }
      if (ratio3 > 1.05) {
        list.push(
          say(
            `The parts made need only ${measuredCycleTime.toFixed(1)} s each, faster than the ${cycleTimeSpecification} s of the specification. Check the number of parts, the recorded stops and the specified cycle before using OEE.`,
            `Số chi tiết làm ra ứng với ${measuredCycleTime.toFixed(1)} giây mỗi chi tiết, nhanh hơn ${cycleTimeSpecification} giây trong spec. Kiểm lại số chi tiết, thời gian dừng đã ghi và chu kỳ trong spec trước khi dùng OEE.`,
          ),
        );
      }
      if (!list.length) {
        list.push(
          say(
            "Accept and file this sheet with the hand-over papers.",
            "Nghiệm thu và lưu phiếu này cùng hồ sơ bàn giao.",
          ),
        );
      }
      context.stat("Availability", "Độ sẵn sàng", (ratio2 * 100).toFixed(2) + "%");
      context.stat(
        "MTBF / 90% lower limit",
        "MTBF / cận dưới 90%",
        `${mtbf === null ? "—" : mtbf.toFixed(2)} / ${mtbf2.toFixed(2)}`,
      );
      context.stat("MTTR", "MTTR", mttr.toFixed(2));
      context.stat("Measured cycle time (s)", "Chu kỳ đo được (giây)", measuredCycleTime.toFixed(3));
      context.note(
        "MTBF limit assumes stops come at random at a constant rate. Record every stop, also the short ones.",
        "Cận MTBF giả định máy dừng ngẫu nhiên với tần suất không đổi. Hãy ghi mọi lần dừng, kể cả lần rất ngắn.",
      );
      context.note(
        "OEE reference: about 75% for capacity planning, at least 90% at machine acceptance (FAT), about 85% is world-class in steady production.",
        "Mốc OEE tham khảo: khoảng 75% khi hoạch định công suất, tối thiểu 90% khi nghiệm thu máy (FAT), khoảng 85% là world-class khi chạy ổn định.",
      );
      return close(context, report, top, say, list, level, say("Acceptance run", "Chạy thử nghiệm thu"), [
        `g, m = ${toPython(sortedRecords.map((sortedRecord) => sortedRecord.g))}, ${toPython(sortedRecords.map((sortedRecord) => sortedRecord.t))}`,
        "fig, ax = plt.subplots(figsize=(8, 4)); ax.barh(g, m); ax.invert_yaxis()",
      ]);
    },
  });
  const ACTION_SLOTS = [1, 2, 3, 4, 5, 6];
  Extra.add("gatereport", {
    group: "spc",
    name: [
      "Requirement tracking: specification → FAT → SAT → release",
      "Theo dõi yêu cầu theo chặng: spec → FAT → SAT → release",
    ],
    fn: "gate requirement tracking specification fat sat object release line release traceability",
    controls: [
      col("k", "Requirement column", "Cột yêu cầu", {
        abs: true,
        pick: 0,
        any: true,
      }),
      col("o", "Sign column (≥ or ≤)", "Cột dấu (≥ hoặc ≤)", {
        abs: true,
        pick: 1,
        any: true,
      }),
      col("l", "Limit column", "Cột giới hạn", {
        abs: true,
        pick: 2,
        quiet: true,
        loose: true,
      }),
      col("m", "Must-have column (x = yes), optional", "Cột bắt buộc (x = có), tuỳ chọn", {
        abs: true,
        pick: 3,
        optional: true,
        auto: true,
        any: true,
        quiet: true,
      }),
      ...ACTION_SLOTS.map((actionSlot) =>
        col("s" + actionSlot, `Stage ${actionSlot}`, `Chặng ${actionSlot}`, {
          abs: true,
          pick: actionSlot + 3,
          optional: actionSlot > 1,
          auto: true,
          quiet: true,
          loose: true,
          any: true,
        }),
      ),
      value,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const validActionSlots = ACTION_SLOTS.filter((actionSlot) => context.v["s" + actionSlot] >= 0);
      const numbers = validActionSlots.map((validActionSlot) =>
        context.num(context.v["s" + validActionSlot]),
      );
      const headEntries = validActionSlots.map(
        (validActionSlot) => context.head[context.v["s" + validActionSlot]],
      );
      const requirementLabels = context.text(context.v.k);
      const signLabels = context.text(context.v.o);
      const limitValues = context.num(context.v.l);
      const mustHaveLabels = context.v.m >= 0 ? context.text(context.v.m) : null;
      if (
        new Set([
          context.v.k,
          context.v.o,
          context.v.l,
          ...(mustHaveLabels ? [context.v.m] : []),
          ...validActionSlots.map((validActionSlot) => context.v["s" + validActionSlot]),
        ]).size <
        3 + (mustHaveLabels ? 1 : 0) + validActionSlots.length
      ) {
        context.fail("Choose a different column for each input.", "Mỗi ô hãy chọn một cột khác nhau.");
      }
      const validRecords = requirementLabels
        .map((requirementLabel, index) => ({
          k: String(requirementLabel || "").trim(),
          o: /^(≥|>=|>|min)/i.test(String(signLabels[index]).trim())
            ? 1
            : /^(≤|<=|<|max)/i.test(String(signLabels[index]).trim())
              ? -1
              : 0,
          l: limitValues[index],
          m:
            !mustHaveLabels ||
            /^(x|có|co|yes|y|1|must|a|bắt buộc)$/i.test(String(mustHaveLabels[index] || "").trim()),
          v: numbers.map((number) => number[index]),
          any:
            numbers.some((number) => number[index] !== null) ||
            (mustHaveLabels && !!String(mustHaveLabels[index] || "").trim()) ||
            !!String(signLabels[index] || "").trim(),
          row: index + 1,
        }))
        .filter((record) => record.any || record.l !== null);
      const match = validRecords.find((validRecord) => validRecord.l === null);
      if (match) {
        context.fail(
          `Data row ${match.row}: the limit is missing.`,
          `Dòng dữ liệu ${match.row}: chưa có giới hạn.`,
        );
      }
      validRecords.forEach((validRecord) => {
        validRecord.k = validRecord.k || "#" + validRecord.row;
      });
      if (!validRecords.length || validRecords.length > 30) {
        context.fail("Needs 1 to 30 requirements with a limit.", "Cần 1 đến 30 yêu cầu có giới hạn.");
      }
      const match2 = validRecords.find((validRecord) => !validRecord.o);
      if (match2) {
        context.fail(
          `Data row ${match2.row}: the sign must be ≥ or ≤.`,
          `Dòng dữ liệu ${match2.row}: dấu phải là ≥ hoặc ≤.`,
        );
      }
      const total = numbers.reduce(
        (total, number, index) =>
          validRecords.some((validRecord) => validRecord.v[index] !== null) ? index : total,
        -1,
      );
      if (total < 0) {
        context.fail("No measured value yet.", "Chưa có số đo nào.");
      }
      const meetsRequirement = (item, key) =>
        item.v[key] === null ? null : item.o > 0 ? item.v[key] >= item.l : item.v[key] <= item.l;
      const marginOf = (item, key) =>
        item.v[key] === null
          ? null
          : item.l === 0
            ? item.o * item.v[key]
            : (item.o * (item.v[key] - item.l)) / Math.abs(item.l);
      validRecords.forEach((validRecord) => {
        validRecord.now = meetsRequirement(validRecord, total);
        const last = [...Array(total).keys()].filter((item) => validRecord.v[item] !== null).pop();
        validRecord.pre = last === undefined ? null : last;
        validRecord.drop =
          validRecord.pre !== null && validRecord.now !== null
            ? marginOf(validRecord, total) - marginOf(validRecord, validRecord.pre)
            : null;
        validRecord.lost =
          validRecord.pre !== null &&
          meetsRequirement(validRecord, validRecord.pre) &&
          validRecord.now === false;
      });
      const mustHaveNotMet = validRecords.filter((validRecord) => validRecord.m && validRecord.now === false);
      const kept = validRecords.filter((validRecord) => !validRecord.m && validRecord.now === false);
      const mustHaveNotMet2 = validRecords.filter((validRecord) => validRecord.m && validRecord.now === null);
      const kept2 = validRecords.filter(
        (validRecord) => validRecord.now && validRecord.drop !== null && validRecord.drop < -0.1,
      );
      const level = mustHaveNotMet.length || mustHaveNotMet2.length ? "bad" : kept.length ? "warn" : "ok";
      const report = sheet(context, 1500);
      const headEntry = headEntries[total];
      let top = report.header(
        context.title || say("REQUIREMENT TRACKING", "THEO DÕI YÊU CẦU QUA CÁC CHẶNG"),
        `${validRecords.length} ${say("requirements", "yêu cầu")} · ${say("now at", "đang ở")} ${headEntry}`,
        {
          level,
          text: mustHaveNotMet.length
            ? say("DO NOT PASS THE GATE", "CHƯA QUA CHẶNG")
            : mustHaveNotMet2.length
              ? say("MEASUREMENTS MISSING", "CÒN THIẾU SỐ ĐO")
              : kept.length
                ? say("PASS WITH CONDITIONS", "QUA CÓ ĐIỀU KIỆN")
                : say("PASS THE GATE", "ĐƯỢC QUA CHẶNG"),
        },
        [
          [say("Machine / project", "Máy / dự án"), context.v.mc],
          [say("Gate", "Chặng xét"), headEntry],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Met at this gate", "Đạt ở chặng này"),
          `${validRecords.filter((validRecord) => validRecord.now).length}/${validRecords.length}`,
          headEntry,
          mustHaveNotMet.length ? "bad" : "ok",
        ],
        [
          say("Must-have not met", "Bắt buộc chưa đạt"),
          String(mustHaveNotMet.length),
          "",
          mustHaveNotMet.length ? "bad" : "ok",
        ],
        [
          say("Must-have not measured", "Bắt buộc chưa đo"),
          String(mustHaveNotMet2.length),
          "",
          mustHaveNotMet2.length ? "bad" : "ok",
        ],
        [
          say("Was met, now failing", "Trước đạt, nay hỏng"),
          String(validRecords.filter((validRecord) => validRecord.lost).length),
          say("against the stage before", "so với chặng trước"),
          validRecords.some((validRecord) => validRecord.lost) ? "bad" : "ok",
        ],
        [
          say("Margin shrinking", "Dư địa giảm"),
          String(kept2.length),
          say("still met, over 10% worse", "vẫn đạt, kém đi trên 10%"),
          kept2.length ? "warn" : "ok",
        ],
      ]);
      const ratio = 0.52 / headEntries.length;
      const rowPosition = (index) => 0.455 + (index + 0.5) * ratio;
      report.rect(0.016, 0.984, top, top + 24, "#E6E6E6");
      report.say(0.026, top + 12, say("Requirement (● = must-have)", "Yêu cầu (● = bắt buộc)"), {
        size: 11,
        bold: true,
        color: "#1C1C1C",
      });
      report.say(0.44, top + 12, say("Limit", "Giới hạn"), {
        size: 11,
        bold: true,
        color: "#1C1C1C",
        at: RIGHT,
      });
      headEntries.forEach((headEntry, index) =>
        report.say(rowPosition(index), top + 12, cut(headEntry, Math.floor(96 / headEntries.length)), {
          size: 11,
          bold: true,
          color: index === total ? "#2F6CB6" : "#1C1C1C",
          at: "center",
        }),
      );
      top += 24;
      validRecords.forEach((validRecord) => {
        report.say(0.026, top + 15, (validRecord.m ? "● " : "○ ") + cut(validRecord.k, 48), {
          bold: validRecord.m,
          color: validRecord.now === false ? BAD : null,
        });
        report.say(0.44, top + 15, `${validRecord.o > 0 ? "≥" : "≤"} ${validRecord.l}`, {
          at: RIGHT,
          color: MUTED,
        });
        headEntries.forEach((headEntry, index) => {
          const meetsRequirementResult = meetsRequirement(validRecord, index);
          report.rect(
            rowPosition(index) - ratio / 2 + 0.003,
            rowPosition(index) + ratio / 2 - 0.003,
            top + 3,
            top + 30 - 3,
            meetsRequirementResult === null
              ? index <= total && validRecord.m
                ? "#FFE270"
                : "#E6E6E6"
              : meetsRequirementResult
                ? "#B7F3C2"
                : "#FFC3BD",
          );
          const last = [...Array(index).keys()].filter((item) => validRecord.v[item] !== null).pop();
          const difference =
            meetsRequirementResult === null || last === undefined
              ? null
              : marginOf(validRecord, index) - marginOf(validRecord, last);
          report.say(
            rowPosition(index),
            top + 15,
            meetsRequirementResult === null
              ? index <= total
                ? say("not measured", "chưa đo")
                : "–"
              : `${validRecord.v[index]}${meetsRequirementResult ? "" : " ✗"}${difference === null || Math.abs(difference) < 0.02 ? "" : difference > 0 ? " ↑" : " ↓"}`,
            {
              at: "center",
              bold: meetsRequirementResult !== null,
              size: meetsRequirementResult === null ? 10.5 : 13,
              color: meetsRequirementResult === null ? MUTED : meetsRequirementResult ? color : BAD,
            },
          );
        });
        report.rule(0.016, 0.984, top + 30);
        top += 30;
      });
      report.say(
        0.026,
        top + 11,
        say(
          "↑ better / ↓ worse than the stage before, relative to the limit",
          "↑ tốt hơn / ↓ kém hơn chặng trước, so theo giới hạn",
        ),
        {
          size: 10.5,
          color: MUTED,
        },
      );
      top += 26;
      const list = [];
      const itemNames = (mustHaveNotMet) =>
        mustHaveNotMet
          .slice(0, 4)
          .map((item) => item.k)
          .join("; ");
      if (mustHaveNotMet.length) {
        list.push(
          say(
            `Must-have not met: ${itemNames(mustHaveNotMet)}. Stay at ${headEntry} until corrected and measured again.`,
            `Bắt buộc mà chưa đạt: ${itemNames(mustHaveNotMet)}. Ở lại chặng ${headEntry} đến khi sửa và đo lại.`,
          ),
        );
      }
      if (mustHaveNotMet2.length) {
        list.push(
          say(
            `Not measured at ${headEntry}: ${itemNames(mustHaveNotMet2)}. Measure before deciding.`,
            `Chưa đo ở ${headEntry}: ${itemNames(mustHaveNotMet2)}. Đo xong rồi mới quyết định.`,
          ),
        );
      }
      const kept3 = validRecords.filter((validRecord) => validRecord.lost);
      if (kept3.length) {
        list.push(
          say(
            `Met at the stage before and failing now: ${itemNames(kept3)}. Compare what changed: levelling, foundation, material, gauge, operator, room temperature.`,
            `Chặng trước đạt mà nay hỏng: ${itemNames(kept3)}. So những gì đã đổi: cân máy, nền móng, vật liệu, thiết bị đo, người vận hành, nhiệt độ phòng.`,
          ),
        );
      }
      if (kept.length) {
        list.push(
          say(
            `Optional items not met: ${itemNames(kept)}. Agree on owner, date and price reduction if any.`,
            `Mục không bắt buộc chưa đạt: ${itemNames(kept)}. Thống nhất người phụ trách, hạn, và giảm giá nếu có.`,
          ),
        );
      }
      if (kept2.length) {
        list.push(
          say(
            `Still met but getting worse: ${itemNames(kept2)}. Watch these at the next stage.`,
            `Vẫn đạt nhưng kém dần: ${itemNames(kept2)}. Theo dõi kỹ ở chặng sau.`,
          ),
        );
      }
      if (!list.length) {
        list.push(
          say(
            `All requirements are met at ${headEntry}: sign and go on.`,
            `Mọi yêu cầu đều đạt ở ${headEntry}: ký và sang chặng tiếp theo.`,
          ),
        );
      }
      context.stat("Gate", "Chặng", headEntry);
      context.stat(
        "Must-have not met / not measured",
        "Bắt buộc chưa đạt / chưa đo",
        `${mustHaveNotMet.length} / ${mustHaveNotMet2.length}`,
      );
      return close(context, report, top, say, list, level, say("Requirement tracking", "Theo dõi yêu cầu"), [
        `met = ${toPython(headEntries.map((headEntry, index) => validRecords.filter((validRecord) => meetsRequirement(validRecord, index)).length))}`,
        `fig, ax = plt.subplots(); ax.bar(${toPython(headEntries)}, met)`,
      ]);
    },
  });
  const parseDate = (cell) => {
    const text = String(cell || "").trim();
    const match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const match2 = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
    const items = match
      ? [+match[1], +match[2], +match[3]]
      : match2
        ? [+match2[3], +match2[2], +match2[1]]
        : null;
    if (!items) {
      return null;
    }
    const date = new Date(items[0], items[1] - 1, items[2]);
    if (date.getMonth() === items[1] - 1) {
      return date;
    } else {
      return null;
    }
  };
  function maintenanceCosts(amount, value, value2, value3) {
    const survivalAt = (value2) => Math.exp(-((value2 / value) ** amount));
    const ratio = (value * 3.2) / 4000;
    const list = [];
    let total = 0;
    for (let step = 1; step <= 4000; step++) {
      const product = step * ratio;
      total +=
        (ratio * (survivalAt(product - ratio) + survivalAt(product - ratio / 2) * 4 + survivalAt(product))) /
        6;
      list.push([product, (value2 * survivalAt(product) + value3 * (1 - survivalAt(product))) / total]);
    }
    return list;
  }
  Extra.add("punchlist", {
    group: "spc",
    name: ["Open items before release (punch list)", "Danh sách việc tồn trước khi release (punch list)"],
    fn: "punch list open items action list release gate overdue",
    controls: [
      col("k", "Item column", "Cột nội dung", {
        abs: true,
        pick: 0,
        any: true,
      }),
      col("c", "Class column (A / B / C)", "Cột mức (A / B / C)", {
        abs: true,
        pick: 1,
        any: true,
      }),
      col("w", "Owner column", "Cột người phụ trách", {
        abs: true,
        pick: 2,
        any: true,
        quiet: true,
      }),
      col("d", "Due date column", "Cột hạn", {
        abs: true,
        pick: 3,
        any: true,
        quiet: true,
      }),
      col("s", "Status column", "Cột trạng thái", {
        abs: true,
        pick: 4,
        any: true,
      }),
      text("at", "Date of this review (empty = today)", "Ngày xét (trống = hôm nay)", ""),
      value,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const fromEntriesResult = Object.fromEntries(
        ["k", "c", "w", "d", "s"].map((item) => [item, context.text(context.v[item])]),
      );
      const text = String(context.v.at || "").trim();
      const date = text ? parseDate(text) : new Date(new Date().setHours(0, 0, 0, 0));
      if (new Set(["k", "c", "w", "d", "s"].map((item) => context.v[item])).size < 5) {
        context.fail("Choose a different column for each input.", "Mỗi ô hãy chọn một cột khác nhau.");
      }
      if (!date) {
        context.fail(
          "The review date must look like 2027-03-15 or 15/03/2027.",
          "Ngày xét phải có dạng 15/03/2027 hoặc 2027-03-15.",
        );
      }
      const validRecords = fromEntriesResult.k
        .map((item, index) => ({
          k: String(item || "").trim(),
          c: String(fromEntriesResult.c[index] || "")
            .trim()
            .toUpperCase()
            .slice(0, 1),
          w: String(fromEntriesResult.w[index] || "").trim(),
          d: parseDate(fromEntriesResult.d[index]),
          dt: String(fromEntriesResult.d[index] || "").trim(),
          done: /^(xong|đã xong|đóng|đã đóng|hoàn thành|done|closed|close|ok|x)$/i.test(
            String(fromEntriesResult.s[index] || "").trim(),
          ),
          row: index + 1,
        }))
        .filter((record) => record.k || record.c || record.w || record.dt);
      validRecords.forEach((validRecord) => {
        validRecord.k = validRecord.k || "#" + validRecord.row;
      });
      if (!validRecords.length || validRecords.length > 300) {
        context.fail("Needs 1 to 300 items.", "Cần 1 đến 300 mục.");
      }
      const match = validRecords.find((validRecord) => !"ABC".includes(validRecord.c) || !validRecord.c);
      if (match) {
        context.fail(
          `Data row ${match.row}: the class must be A, B or C.`,
          `Dòng dữ liệu ${match.row}: mức phải là A, B hoặc C.`,
        );
      }
      const kept = validRecords.filter((validRecord) => !validRecord.done);
      const openA = kept.filter((item) => item.c === "A");
      const openA2 = kept.filter((item) => item.c === "B");
      const overdue = kept.filter((item) => item.d && item.d < date);
      const kept3 = kept.filter((item) => !item.w || !item.d);
      const validOpenA = openA2.filter((item) => !item.w || !item.d);
      const kept2 = kept.filter(
        (item) =>
          item.c !== "A" &&
          /an toàn|khoá liên động|khóa liên động|dừng khẩn|che chắn|pháp lý|kiểm định|\bsafety\b|interlock|e-?stop|emergency stop|guard|legal/i.test(
            item.k,
          ),
      );
      const level =
        openA.length || validOpenA.length || kept2.length
          ? "bad"
          : openA2.length || overdue.length
            ? "warn"
            : "ok";
      const report = sheet(context, 1500);
      const daysOverdue = (item) => Math.round((date - item.d) / 86400000);
      kept.sort(
        (first, second) => first.c.localeCompare(second.c) || (first.d || Infinity) - (second.d || Infinity),
      );
      let top = report.header(
        context.title || say("OPEN ITEMS BEFORE RELEASE", "VIỆC CÒN TỒN TRƯỚC KHI RELEASE"),
        `${kept.length} ${say("open of", "còn mở trên")} ${validRecords.length}`,
        {
          level,
          text: openA.length
            ? say("DO NOT RELEASE", "CHƯA ĐƯỢC RELEASE")
            : kept2.length
              ? say("SAFETY ITEM: CHECK THE CLASS", "MỤC AN TOÀN: XEM LẠI MỨC")
              : validOpenA.length
                ? say(
                    `${validOpenA.length} B ITEM(S) WITHOUT OWNER / DATE`,
                    `${validOpenA.length} MỤC B THIẾU NGƯỜI / HẠN`,
                  )
                : openA2.length || overdue.length
                  ? say("RELEASE WITH CONDITIONS", "RELEASE CÓ ĐIỀU KIỆN")
                  : say("READY", "SẴN SÀNG RELEASE"),
        },
        [
          [say("Machine / project", "Máy / dự án"), context.v.mc],
          [say("Date of review", "Ngày xét"), text || today()],
          [say("Prepared by", "Người lập"), context.v.who],
          [
            say("Rule", "Quy tắc"),
            say("A closed, every B has owner and date", "hết A, mỗi B có người và hạn"),
          ],
        ],
      );
      top = report.tiles(top, [
        [
          "A",
          String(openA.length),
          say("safety, law, product quality", "an toàn, luật, chất lượng"),
          openA.length ? "bad" : "ok",
        ],
        [
          "B",
          String(openA2.length),
          say("must be closed after release", "phải đóng sau release"),
          openA2.length ? "warn" : "ok",
        ],
        ["C", String(kept.length - openA.length - openA2.length), say("improvement", "cải tiến"), ""],
        [
          say("Overdue", "Quá hạn"),
          String(overdue.length),
          overdue.length
            ? `${say("up to", "lâu nhất")} ${Math.max(...overdue.map(daysOverdue))} ${say("days", "ngày")}`
            : "",
          overdue.length ? "bad" : "ok",
        ],
        [
          say("Closed", "Đã đóng"),
          (((validRecords.length - kept.length) * 100) / validRecords.length).toFixed(0) + "%",
          `${validRecords.length - kept.length}/${validRecords.length}`,
          "",
        ],
      ]);
      if (kept.length) {
        const part = unique(kept.map((item) => item.w || say("nobody", "chưa ai nhận")))
          .map((uniqueWeight) => ({
            w: uniqueWeight,
            l: kept.filter((item) => (item.w || say("nobody", "chưa ai nhận")) === uniqueWeight),
          }))
          .sort((first, second) => second.l.length - first.l.length)
          .slice(0, 8);
        const total = 60 + part.length * 26;
        report.panel(
          0.016,
          0.984,
          top,
          top + total,
          say("Open items by owner", "Việc còn mở theo người phụ trách"),
          say("red A · orange B · grey C", "đỏ A · cam B · xám C"),
        );
        const axis = report.axis(
          0.2,
          0.96,
          top + 34,
          top + total - 14,
          {
            range: [0, part[0].l.length * 1.15],
            showticklabels: false,
          },
          {
            range: [part.length - 0.4, -0.6],
            tickvals: part.map((item, index) => index),
            ticktext: part.map((item) => context.safe(cut(item.w, 24))),
            showgrid: false,
          },
        );
        const mapped = part.map(() => 0);
        [
          ["A", BAD],
          ["B", WARN],
          ["C", GREY],
        ].forEach(([value, color]) => {
          const validLevelCounts = part.map((item) => item.l.filter((item) => item.c === value).length);
          report.put(axis, {
            type: "bar",
            orientation: "h",
            x: validLevelCounts,
            y: validLevelCounts.map((validLevelCount, index) => index),
            base: mapped.slice(),
            width: 0.6,
            marker: {
              color,
            },
          });
          validLevelCounts.forEach((validLevelCount, index) => {
            if (validLevelCount) {
              report.mark(axis, mapped[index] + validLevelCount / 2, index, String(validLevelCount), {
                color: "#fff",
              });
            }
            mapped[index] += validLevelCount;
          });
        });
        top += total + 12;
        top = report.table(
          top,
          [
            ["", 0.026],
            [say("Item", "Nội dung"), 0.055],
            [say("Owner", "Phụ trách"), 0.66],
            [say("Due", "Hạn"), 0.86, RIGHT],
            [say("Late", "Trễ"), 0.974, RIGHT],
          ],
          kept
            .slice(0, 24)
            .map((item) => [
              [item.c, item.c === "A" ? BAD : item.c === "B" ? WARN : MUTED, true],
              [cut(item.k, 76), null, item.c === "A"],
              item.w ? cut(item.w, 20) : [say("nobody", "chưa ai nhận"), BAD, true],
              item.dt ? cut(item.dt, 12) : [say("no date", "chưa có hạn"), BAD, true],
              item.d && item.d < date ? [`${daysOverdue(item)} ${say("d", "ngày")}`, BAD, true] : "–",
            ]),
          23,
        );
        if (kept.length > 24) {
          report.say(0.026, top - 2, `… ${kept.length - 24} ${say("more", "mục nữa")}`, {
            size: 11,
            color: MUTED,
          });
          top += 12;
        }
      }
      const list = [];
      if (openA.length) {
        list.push(
          say(
            `Close before release: ${openA
              .slice(0, 3)
              .map((item) => item.k)
              .join("; ")}.`,
            `Phải đóng trước khi release: ${openA
              .slice(0, 3)
              .map((item) => item.k)
              .join("; ")}.`,
          ),
        );
      }
      if (kept2.length) {
        list.push(
          say(
            `Safety or legal item classed below A: ${kept2
              .slice(0, 3)
              .map((item) => item.k)
              .join("; ")}. Class it A and close it before release. If it is not a safety matter, reword it.`,
            `Mục an toàn hoặc pháp lý đang xếp dưới mức A: ${kept2
              .slice(0, 3)
              .map((item) => item.k)
              .join(
                "; ",
              )}. Xếp mức A và đóng trước khi release. Nếu không phải việc an toàn thì viết lại cho rõ.`,
          ),
        );
      }
      if (kept3.length) {
        list.push(
          say(
            `${kept3.length} item(s) have no owner or no readable date: assign them in this meeting.`,
            `${kept3.length} mục chưa có người nhận hoặc hạn đọc được: phân công ngay trong buổi họp.`,
          ),
        );
      }
      if (overdue.length) {
        list.push(
          say(
            `Overdue: ${overdue
              .slice(0, 3)
              .map((item) => item.k)
              .join("; ")}. Set a new date with the reason.`,
            `Quá hạn: ${overdue
              .slice(0, 3)
              .map((item) => item.k)
              .join("; ")}. Đặt hạn mới kèm lý do.`,
          ),
        );
      }
      if (!openA.length && !!openA2.length && !validOpenA.length && !kept2.length) {
        list.push(
          say(
            "Release is possible with a signed date for every B item; keep part of the final payment until they are closed.",
            "Có thể release nếu mọi mục B có hạn được ký; giữ lại một phần thanh toán cuối đến khi đóng hết.",
          ),
        );
      }
      if (!list.length) {
        list.push(say("No blocking item: release.", "Không còn việc chặn: được release."));
      }
      context.stat(
        "Open A / B / C",
        "Còn mở A / B / C",
        `${openA.length} / ${openA2.length} / ${kept.length - openA.length - openA2.length}`,
      );
      context.stat("Overdue", "Quá hạn", String(overdue.length));
      return close(context, report, top, say, list, level, say("Open items", "Việc còn tồn"), [
        `n = [${openA.length}, ${openA2.length}, ${kept.length - openA.length - openA2.length}]`,
        'fig, ax = plt.subplots(); ax.bar(["A", "B", "C"], n)',
      ]);
    },
  });
  const gammaOf = (x) => {
    let value = 1;
    let total = 1 + 1 / x;
    while (total < 7) {
      value *= total;
      total++;
    }
    return (
      Math.exp(
        (total - 0.5) * Math.log(total) -
          total +
          Math.log(Math.PI * 2) * 0.5 +
          1 / (total * 12) -
          1 / (total ** 3 * 360),
      ) / value
    );
  };
  Extra.costRate = maintenanceCosts;
  Extra.add("pminterval", {
    group: "spc",
    name: ["Preventive replacement interval (PM)", "Chu kỳ thay phụ tùng phòng ngừa (PM)"],
    fn: "preventive maintenance interval age replacement weibull spare part cost",
    noData: true,
    controls: [
      num("b", "Weibull shape β (from the life report)", "Hệ số hình dạng β (lấy từ báo cáo tuổi thọ)", 2.5),
      num("e", "Weibull scale η (hours)", "Tuổi thọ đặc trưng η (giờ)", 2000),
      num("cp", "Cost of a planned replacement", "Chi phí một lần thay có kế hoạch", 1),
      num(
        "cf",
        "Cost of a breakdown (stop and scrap included)",
        "Chi phí một lần hỏng đột xuất (gồm dừng máy, hàng lỗi)",
        8,
      ),
      num("hy", "Running hours per year", "Số giờ chạy mỗi năm", 6000),
      text("pt", "Spare part", "Phụ tùng", ""),
      value,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const [value3, value, value5, value4, value2] = ["b", "e", "cp", "cf", "hy"].map((item) =>
        context.n(item),
      );
      if (
        !(value3 >= 0.3) ||
        !(value3 <= 20) ||
        !(value > 0) ||
        !(value5 > 0) ||
        !(value4 > 0) ||
        !(value2 > 0)
      ) {
        context.fail(
          "β must be 0.3 to 20; the other numbers must be positive.",
          "β từ 0,3 đến 20; các số khác phải dương.",
        );
      }
      const maintenanceCostsResult = maintenanceCosts(value3, value, value5, value4);
      const costPerHour = value4 / (value * gammaOf(value3));
      const total = maintenanceCostsResult.reduce((total, row) => (row[1] < total[1] ? row : total));
      const bestInterval =
        value3 > 1 && value4 > value5 && total[1] < costPerHour * 0.98 && total[0] < value * 3;
      const firstTotal = bestInterval ? total[0] : null;
      const kept = maintenanceCostsResult.filter((row) => bestInterval && row[1] <= total[1] * 1.05);
      const survivalAt = (amount) => Math.exp(-((amount / value) ** value3));
      const formatCount = (value) => Math.round(value).toLocaleString("en-US");
      const report = sheet(context, 1100);
      const level = bestInterval ? "ok" : "warn";
      const formatHours = (value) => (value * value2).toFixed(value * value2 >= 100 ? 0 : 2);
      const product2 = value * gammaOf(value3);
      const maximum = kept.length
        ? Math.max(1, 10 ** Math.floor(Math.log10(kept[kept.length - 1][0])) / 10)
        : 1;
      const product = bestInterval ? Math.floor(firstTotal / maximum) * maximum : null;
      let top = report.header(
        context.title || say("PM INTERVAL", "CHU KỲ THAY PHỤ TÙNG"),
        `${context.v.pt || say("spare part", "phụ tùng")} · Weibull β = ${value3}, η = ${formatCount(value)} h`,
        {
          level,
          text: bestInterval
            ? `${say("REPLACE AT", "THAY Ở")} ${formatCount(product)} h`
            : say("REPLACE WHEN IT FAILS", "HỎNG MỚI THAY"),
        },
        [
          [say("Spare part", "Phụ tùng"), context.v.pt],
          [say("Machine", "Máy"), context.v.mc],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Cheapest interval", "Chu kỳ rẻ nhất"),
          bestInterval ? formatCount(firstTotal) + " h" : "—",
          bestInterval
            ? `${say("within 5%", "lệch dưới 5%")}: ${formatCount(kept[0][0])} … ${formatCount(kept[kept.length - 1][0])}`
            : say("planned change does not pay", "thay trước không có lợi"),
          level,
        ],
        [
          say("Cost per year", "Chi phí mỗi năm"),
          formatHours(bestInterval ? total[1] : costPerHour),
          say("same unit as the inputs", "cùng đơn vị đã nhập"),
          "",
        ],
        [
          say("If run to failure", "Nếu để hỏng mới thay"),
          formatHours(costPerHour),
          bestInterval
            ? `${say("planned change saves", "thay trước giảm")} ${((1 - total[1] / costPerHour) * 100).toFixed(0)}%`
            : "",
          "",
        ],
        [
          say("Fails before the change", "Hỏng trước khi kịp thay"),
          bestInterval ? ((1 - survivalAt(firstTotal)) * 100).toFixed(1) + "%" : "100%",
          say("of the parts", "số phụ tùng"),
          "",
        ],
        [
          say("Changes per year", "Số lần thay mỗi năm"),
          (
            value2 /
            (bestInterval
              ? maintenanceCostsResult.filter((row) => row[0] <= firstTotal).length &&
                (value5 * survivalAt(firstTotal) + value4 * (1 - survivalAt(firstTotal))) / total[1]
              : product2)
          ).toFixed(1),
          say("spares to stock and order", "để đặt phụ tùng"),
          "",
        ],
      ]);
      report.panel(
        0.016,
        0.984,
        top,
        top + 320,
        say("Cost per year against the replacement interval", "Chi phí mỗi năm theo chu kỳ thay"),
        say("hours", "giờ"),
      );
      const minimum = Math.min(value * 3.2, Math.max(value * 2.2, (firstTotal || 0) * 2));
      const kept2 = maintenanceCostsResult.filter(
        (row, index) => row[0] <= minimum && index % 8 == 0 && row[1] < Math.max(costPerHour, total[1]) * 4,
      );
      const axis = report.axis(
        0.07,
        0.972,
        top + 40,
        top + 286,
        {
          range: [0, minimum],
          nticks: 10,
        },
        {
          range: [0, Math.min(costPerHour * 3.2, Math.max(...kept2.map((row) => row[1]))) * value2],
          nticks: 6,
        },
      );
      if (bestInterval) {
        report.area(axis, kept[0][0], kept[kept.length - 1][0], 0, 1, "rgba(21,128,61,0.10)", {
          py: true,
        });
      }
      report.put(axis, {
        type: "scatter",
        mode: "lines",
        x: kept2.map((row) => row[0]),
        y: kept2.map((row) => row[1] * value2),
        line: {
          color: BLUE,
          width: 2.6,
        },
      });
      report.seg(axis, 0, 1, costPerHour * value2, costPerHour * value2, NAVY, {
        px: true,
        dash: "dash",
      });
      report.mark(axis, 1, costPerHour * value2, say("run to failure", "hỏng mới thay"), {
        px: true,
        at: "right",
        v: "bottom",
        color: NAVY,
      });
      if (bestInterval) {
        report.seg(axis, firstTotal, firstTotal, 0, 1, color, {
          py: true,
          dash: "dash",
        });
        report.mark(axis, firstTotal, 1, `${formatCount(firstTotal)} h`, {
          py: true,
          v: "top",
          at: "left",
          dx: 5,
          color,
        });
      }
      top += 332;
      const uniqueProducts = bestInterval
        ? unique([0.5, 0.75, 1, 1.25, 1.5].map((item) => item * firstTotal))
        : [0.5, 0.75, 1, 1.5, 2].map((item) => item * value);
      top = report.table(
        top,
        [
          [say("Interval (h)", "Chu kỳ (giờ)"), 0.2, RIGHT],
          [say("Fails before", "Hỏng trước"), 0.42, RIGHT],
          [say("Cost per year", "Chi phí mỗi năm"), 0.68, RIGHT],
          [say("Against run to failure", "So với hỏng mới thay"), 0.974, RIGHT],
        ],
        uniqueProducts.map((uniqueProduct) => {
          const total = maintenanceCostsResult.reduce((total, row) =>
            Math.abs(row[0] - uniqueProduct) < Math.abs(total[0] - uniqueProduct) ? row : total,
          );
          return [
            [formatCount(uniqueProduct), null, true],
            ((1 - survivalAt(uniqueProduct)) * 100).toFixed(1) + "%",
            formatHours(total[1]),
            [
              `${total[1] <= costPerHour ? "−" : "+"}${Math.abs((1 - total[1] / costPerHour) * 100).toFixed(0)}%`,
              total[1] < costPerHour ? color : BAD,
              true,
            ],
          ];
        }),
      );
      const items = bestInterval
        ? [
            say(
              `Put ${formatCount(product)} running hours into the PM plan; anything between ${formatCount(kept[0][0])} and ${formatCount(kept[kept.length - 1][0])} costs almost the same, so choose the nearest planned stop.`,
              `Ghi ${formatCount(product)} giờ chạy vào kế hoạch PM; từ ${formatCount(kept[0][0])} đến ${formatCount(kept[kept.length - 1][0])} giờ chi phí gần như nhau, nên chọn lần dừng máy theo kế hoạch gần nhất.`,
            ),
            say(
              `Even so, ${((1 - survivalAt(firstTotal)) * 100).toFixed(1)}% will fail earlier: keep at least one spare on the shelf.`,
              `Dù vậy vẫn có ${((1 - survivalAt(firstTotal)) * 100).toFixed(1)}% hỏng sớm hơn: luôn giữ ít nhất một cái dự phòng.`,
            ),
          ]
        : [
            value3 <= 1
              ? say(
                  "β ≤ 1: the part does not wear out, a new one is not better than the old one. Look for the cause of early failures instead.",
                  "β ≤ 1: phụ tùng không hỏng do mòn, cái mới không tốt hơn cái cũ. Hãy tìm nguyên nhân hỏng sớm.",
                )
              : say(
                  "A breakdown is not expensive enough to justify early changes. Keep a spare and change on failure, or use condition monitoring.",
                  "Một lần hỏng chưa đủ tốn để thay sớm. Giữ sẵn phụ tùng và thay khi hỏng, hoặc theo dõi tình trạng.",
                ),
          ];
      items.push(
        say(
          "This is a cost rule only. If a failure can hurt someone, damage the environment or disable a safety function, follow the safety requirement, not this interval.",
          "Đây chỉ là bài toán chi phí. Nếu hỏng có thể gây tai nạn, hại môi trường hoặc làm mất chức năng an toàn thì theo yêu cầu an toàn, không theo chu kỳ này.",
        ),
      );
      items.push(
        say(
          "Update β and η every year with the real failure hours.",
          "Mỗi năm cập nhật β và η bằng số giờ hỏng thật.",
        ),
      );
      context.stat("Best interval", "Chu kỳ tốt nhất", bestInterval ? firstTotal.toFixed(1) : "—");
      context.stat(
        "Cost per hour: best / run to failure",
        "Chi phí mỗi giờ: tốt nhất / hỏng mới thay",
        `${total[1].toPrecision(5)} / ${costPerHour.toPrecision(5)}`,
      );
      context.note(
        "Age replacement model: planned change at a fixed age, or at failure if that comes first; the new part is as good as new.",
        "Mô hình thay theo tuổi: thay ở một mốc giờ cố định, hoặc khi hỏng nếu hỏng trước; phụ tùng mới như ban đầu.",
      );
      return close(context, report, top, say, items, level, say("PM interval", "Chu kỳ thay phụ tùng"), [
        `t, c = ${toPython(kept2.map((row) => row[0]))}, ${toPython(kept2.map((row) => row[1] * value2))}`,
        "fig, ax = plt.subplots(figsize=(8, 4)); ax.plot(t, c)",
      ]);
    },
  });
})();
