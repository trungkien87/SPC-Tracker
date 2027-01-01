/* One-page reports: machine count, supplier score, FMEA, line simulation. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const { col, num, text } = Extra;
  const sheetKit = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, rgba, sum, mean } = sheetKit;
  const { NAVY, BLUE, TEAL, GREY, OK: ok, BAD, WARN, MUTED } = sheetKit.C;
  const toPython = Extra.py;
  const RIGHT = "right";
  const cut = (text, limit) =>
    String(text).length > limit ? String(text).slice(0, limit - 1) + "…" : String(text);
  const WHO = HEAD.find((item) => item.id === "who");
  const PART = HEAD.find((item) => item.id === "part");
  const machineInput = HEAD.find((item) => item.id === "mc");
  const close = (context, sheet, height, translateText, actions, status, width, title) => {
    height = sheet.actions(height, translateText("Suggested actions", "Đề xuất hành động"), actions, status);
    height = sheet.sign(height, [
      translateText("Prepared", "Người lập"),
      translateText("Checked", "Kiểm tra"),
      translateText("Approved", "Phê duyệt"),
    ]);
    actions.forEach((action, index) => context.stat(`Action ${index + 1}`, `Hành động ${index + 1}`, action));
    return sheet.done(height, width, title);
  };
  Extra.projectKit = {
    cut,
    close,
    WHO,
    PART,
    MC: machineInput,
  };
  const readTable = (context, numberKeys, labelKeys) => {
    const fromEntriesResult = Object.fromEntries(
      numberKeys.map((numberKey) => [numberKey, context.num(context.v[numberKey])]),
    );
    const fromEntriesResult2 = Object.fromEntries(
      labelKeys.map((labelKey) => [
        labelKey,
        context.v[labelKey] >= 0 ? context.text(context.v[labelKey]) : null,
      ]),
    );
    const settings = fromEntriesResult[numberKeys[0]].map((item, index) =>
      Object.assign(
        {
          row: index + 1,
        },
        Object.fromEntries(numberKeys.map((numberKey) => [numberKey, fromEntriesResult[numberKey][index]])),
        Object.fromEntries(
          labelKeys.map((labelKey) => [
            labelKey,
            fromEntriesResult2[labelKey] ? String(fromEntriesResult2[labelKey][index] || "").trim() : "",
          ]),
        ),
      ),
    );
    const match = settings.find(
      (setting) =>
        numberKeys.some((numberKey) => setting[numberKey] === null) &&
        (numberKeys.some((numberKey) => setting[numberKey] !== null) ||
          labelKeys.some((labelKey) => setting[labelKey])),
    );
    if (match) {
      const headEntry = context.head[context.v[numberKeys.find((numberKey) => match[numberKey] === null)]];
      context.fail(
        `Data row ${match.row}: no number in "${headEntry}". Fill it in or delete the row; it is not skipped silently.`,
        `Dòng dữ liệu ${match.row}: cột "${headEntry}" chưa có số. Điền vào hoặc xoá dòng đó; app không tự bỏ qua.`,
      );
    }
    return settings.filter((setting) => numberKeys.every((numberKey) => setting[numberKey] !== null));
  };
  const requireDistinct = (context, columns) => {
    if (new Set(columns.map((column) => context.v[column])).size < columns.length) {
      context.fail("Choose a different column for each input.", "Mỗi ô hãy chọn một cột khác nhau.");
    }
  };
  Extra.projectKit.rowsOf = readTable;
  Extra.projectKit.distinct = requireDistinct;
  Extra.add("machneed", {
    group: "spc",
    name: ["Machine capacity and takt time", "Số máy cần theo tải và nhịp takt"],
    fn: "capacity takt demand number of machines investment",
    controls: [
      col("p", "Product column", "Cột sản phẩm", {
        abs: true,
        pick: 0,
        any: true,
      }),
      col("d", "Demand per year (parts)", "Cột sản lượng mỗi năm", {
        abs: true,
        pick: 1,
        quiet: true,
        loose: true,
      }),
      col("c", "Cycle time (s per part)", "Cột chu kỳ (giây / chi tiết)", {
        abs: true,
        pick: 2,
        quiet: true,
        loose: true,
      }),
      col("u", "Change-overs per year, optional", "Cột số lần đổi mã mỗi năm, tuỳ chọn", {
        abs: true,
        pick: 3,
        optional: true,
        auto: true,
        quiet: true,
        loose: true,
      }),
      num("m", "Minutes per change-over", "Phút mỗi lần đổi mã", 30),
      num("dy", "Working days per year", "Số ngày làm việc mỗi năm", 290),
      num("h", "Working hours per day", "Số giờ chạy máy mỗi ngày", 21),
      num("o", "Planned OEE, %", "OEE dự kiến, %", 75),
      num("mx", "Highest load allowed, %", "Mức tải tối đa cho phép, %", 90),
      machineInput,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      requireDistinct(context, ["p", "d", "c", ...(context.v.u >= 0 ? ["u"] : [])]);
      const table = readTable(context, ["d", "c"], ["p"]);
      const changeOversPerYearValues = context.v.u >= 0 ? context.num(context.v.u) : null;
      const workingDaysPerYear = context.n("dy");
      const workingHoursPerDay = context.n("h");
      const ratio = context.n("o") / 100;
      const ratio2 = context.n("mx") / 100;
      const minutesPerChangeOver = context.n("m");
      if (!table.length || table.length > 20) {
        context.fail("Needs 1 to 20 products.", "Cần 1 đến 20 sản phẩm.");
      }
      if (table.some((item) => item.d < 0 || !(item.c > 0))) {
        context.fail(
          "Demand cannot be negative; cycle time must be above 0.",
          "Sản lượng không được âm; chu kỳ phải lớn hơn 0.",
        );
      }
      if (
        !(workingDaysPerYear > 0) ||
        !(workingDaysPerYear <= 366) ||
        !(workingHoursPerDay > 0) ||
        !(workingHoursPerDay <= 24) ||
        !(ratio > 0) ||
        !(ratio <= 1) ||
        !(ratio2 > 0) ||
        !(ratio2 <= 1) ||
        !(minutesPerChangeOver >= 0)
      ) {
        context.fail(
          "Check days (≤ 366), hours (≤ 24), OEE and load (≤ 100%).",
          "Kiểm lại số ngày (≤ 366), giờ (≤ 24), OEE và mức tải (≤ 100%).",
        );
      }
      table.forEach((item) => {
        item.run = (item.d * item.c) / 3600 / ratio;
        item.set = changeOversPerYearValues
          ? (Math.max(0, changeOversPerYearValues[item.row - 1] || 0) * minutesPerChangeOver) / 60
          : 0;
        item.t = item.run + item.set;
      });
      table.sort((first, second) => second.t - first.t);
      const total = sum(table.map((item) => item.d));
      if (!(total > 0)) {
        context.fail("Total demand is 0.", "Tổng sản lượng bằng 0.");
      }
      const product = workingDaysPerYear * workingHoursPerDay;
      const mappedTotal = sum(table.map((item) => item.t));
      const machinesNeeded = mappedTotal / product;
      const maximum = Math.max(1, Math.ceil(machinesNeeded / ratio2 - 1e-9));
      const machinesNeededRatio = machinesNeeded / maximum;
      const taktTime = (product * 3600) / total;
      const ratio3 = sum(table.map((item) => item.d * item.c)) / total;
      const difference = (maximum * ratio2) / machinesNeeded - 1;
      const items = [-0.2, 0, 0.1, 0.2, 0.3, 0.5].map((item) => [
        item,
        Math.max(1, Math.ceil((machinesNeeded * (1 + item)) / ratio2 - 1e-9)),
      ]);
      const report = sheet(context, 1200);
      const formatCount = (value) => Math.round(value).toLocaleString("en-US");
      const text = difference < 0.1 ? "warn" : "ok";
      let top = report.header(
        context.title || say("MACHINE NEED", "NHU CẦU MÁY"),
        `${table.length} ${say("product(s)", "sản phẩm")} · ${formatCount(total)} ${say("parts per year", "chi tiết mỗi năm")}`,
        {
          level: "ok",
          text: say(`${maximum} MACHINE${maximum > 1 ? "S" : ""}`, `CẦN ${maximum} MÁY`),
        },
        [
          [say("Machine type", "Loại máy"), context.v.mc],
          [
            say("Hours available per machine", "Giờ chạy được mỗi máy"),
            `${formatCount(product)} h/${say("year", "năm")}`,
          ],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Calculated need", "Nhu cầu tính ra"),
          machinesNeeded.toFixed(2),
          say("machines at 100% load", "máy, nếu chạy 100% tải"),
          "",
        ],
        [
          say("Load with this number", "Mức tải với số máy này"),
          (machinesNeededRatio * 100).toFixed(0) + "%",
          `${say("limit", "cho phép")} ${ratio2 * 100}%`,
          "ok",
        ],
        [
          say("Takt time", "Nhịp takt"),
          taktTime.toFixed(1) + " s",
          say("one part per, whole plant", "phải ra 1 chi tiết"),
          "",
        ],
        [
          say("Room for growth", "Còn tăng được"),
          "+" + (difference * 100).toFixed(0) + "%",
          say("demand before one more machine", "sản lượng, trước khi thêm máy"),
          text,
        ],
        [
          say("Mean cycle time", "Chu kỳ trung bình"),
          ratio3.toFixed(1) + " s",
          `${say("target for the supplier", "mục tiêu cho nhà thầu")} ≤ ${(taktTime * maximum * ratio * ratio2).toFixed(1)} s`,
          "",
        ],
      ]);
      const maximum2 = Math.max(210, 60 + table.length * 26);
      report.panel(
        0.016,
        0.6,
        top,
        top + maximum2,
        say("Machine hours per year", "Giờ máy mỗi năm"),
        say("dark: running · orange: change-over", "đậm: chạy · cam: đổi mã"),
      );
      const axis = report.axis(
        0.17,
        0.585,
        top + 36,
        top + maximum2 - 26,
        {
          rangemode: "tozero",
          nticks: 6,
          range: [0, table[0].t * 1.22],
        },
        {
          range: [table.length - 0.4, -0.6],
          tickvals: table.map((item, index) => index),
          ticktext: table.map((item) => context.safe(cut(item.p, 16))),
          showgrid: false,
        },
      );
      report.put(axis, {
        type: "bar",
        orientation: "h",
        x: table.map((item) => item.run),
        y: table.map((item, index) => index),
        width: 0.6,
        marker: {
          color: BLUE,
        },
      });
      report.put(axis, {
        type: "bar",
        orientation: "h",
        x: table.map((item) => item.set),
        y: table.map((item, index) => index),
        base: table.map((item) => item.run),
        width: 0.6,
        marker: {
          color: WARN,
        },
      });
      table.forEach((item, index) =>
        report.mark(
          axis,
          item.t,
          index,
          `${formatCount(item.t)} h (${((item.t * 100) / mappedTotal).toFixed(0)}%)`,
          {
            at: "left",
            dx: 5,
          },
        ),
      );
      report.panel(
        0.612,
        0.984,
        top,
        top + maximum2,
        say("If demand changes", "Nếu sản lượng thay đổi"),
        say("machines needed", "số máy cần"),
      );
      const axis2 = report.axis(
        0.65,
        0.97,
        top + 40,
        top + maximum2 - 28,
        {
          range: [-0.6, items.length - 0.4],
          tickvals: items.map((item, index) => index),
          ticktext: items.map((item) => (item[0] > 0 ? "+" : "") + Math.round(item[0] * 100) + "%"),
        },
        {
          range: [0, Math.max(...items.map((item) => item[1])) * 1.25],
          showticklabels: false,
        },
      );
      report.put(axis2, {
        type: "bar",
        x: items.map((item, index) => index),
        y: items.map((item) => item[1]),
        width: 0.62,
        marker: {
          color: items.map((item) => (item[1] > maximum ? WARN : item[0] === 0 ? NAVY : "#9AC8EC")),
        },
      });
      items.forEach((item, index) =>
        report.mark(axis2, index, item[1], String(item[1]), {
          v: "bottom",
          size: 13,
        }),
      );
      top += maximum2 + 12;
      top = report.table(
        top,
        [
          [say("Product", "Sản phẩm"), 0.026],
          [say("Parts / year", "Chi tiết / năm"), 0.45, RIGHT],
          [say("Cycle time (s)", "Chu kỳ (giây)"), 0.6, RIGHT],
          [say("Running (h)", "Chạy (h)"), 0.73, RIGHT],
          [say("Change-over (h)", "Đổi mã (h)"), 0.86, RIGHT],
          [say("Total (h)", "Cộng (h)"), 0.974, RIGHT],
        ],
        [
          ...table.map((item) => [
            [cut(item.p, 40), null, true],
            formatCount(item.d),
            String(item.c),
            formatCount(item.run),
            formatCount(item.set),
            [formatCount(item.t), null, true],
          ]),
          [
            [say("Total", "Cộng"), null, true],
            formatCount(total),
            "",
            formatCount(sum(table.map((item) => item.run))),
            formatCount(sum(table.map((item) => item.set))),
            [formatCount(mappedTotal), NAVY, true],
          ],
        ],
      );
      const upper = Math.ceil(((mappedTotal / product / ratio2) * ratio) / Math.min(1, ratio + 0.1) - 1e-9);
      const items2 = [
        say(
          `Write into the specification: cycle time ≤ ${(taktTime * maximum * ratio * ratio2).toFixed(1)} s per part at OEE ${ratio * 100}%, tested on your own parts. For the line simulation, the needed output is ${(total / product).toFixed(0)} good parts per hour.`,
          `Ghi vào spec: chu kỳ ≤ ${(taktTime * maximum * ratio * ratio2).toFixed(1)} giây / chi tiết ở OEE ${ratio * 100}%, thử bằng chính chi tiết của bạn. Khi mô phỏng dây chuyền, sản lượng cần là ${(total / product).toFixed(0)} chi tiết đạt mỗi giờ.`,
        ),
        text === "warn"
          ? say(
              `Only +${(difference * 100).toFixed(0)}% room for growth: ask sales for the 3-year forecast before fixing the number.`,
              `Chỉ còn dư +${(difference * 100).toFixed(0)}%: hỏi kinh doanh dự báo 3 năm trước khi chốt số máy.`,
            )
          : say(
              `Demand can grow by ${(difference * 100).toFixed(0)}% before the next machine.`,
              `Sản lượng còn tăng được ${(difference * 100).toFixed(0)}% rồi mới cần thêm máy.`,
            ),
      ];
      if (maximum > 1 && upper < maximum) {
        items2.push(
          say(
            `Raising OEE by 10 points would save a machine (${upper} instead of ${maximum}): compare that cost first.`,
            `Tăng OEE thêm 10 điểm sẽ bớt được máy (${upper} thay vì ${maximum}): so chi phí cách này trước.`,
          ),
        );
      }
      if (maximum === 1) {
        items2.push(
          say(
            "One machine means no backup: plan spare parts and an emergency route.",
            "Chỉ một máy thì không có máy dự phòng: chuẩn bị phụ tùng và phương án khi máy hỏng.",
          ),
        );
      }
      context.stat("Machines needed", "Số máy cần", `${maximum} (${machinesNeeded.toFixed(3)})`);
      context.stat("Takt time", "Nhịp takt", taktTime.toFixed(2) + " s");
      context.note(
        "OEE is an assumption here. Use the measured OEE of a similar machine when you have it.",
        "OEE ở đây là số giả định. Nếu có máy tương tự, hãy dùng OEE đo thật.",
      );
      return close(context, report, top, say, items2, text, say("Machine need", "Nhu cầu máy"), [
        `names, hours = ${toPython(table.map((item) => item.p))}, ${toPython(table.map((item) => item.t))}`,
        "fig, ax = plt.subplots(figsize=(8, 5)); ax.barh(names, hours); ax.invert_yaxis()",
      ]);
    },
  });
  const SCENARIO_SLOTS = [1, 2, 3, 4, 5];
  Extra.add("vendorscore", {
    group: "spc",
    name: ["Supplier evaluation with weighted criteria", "Đánh giá nhà thầu theo tiêu chí có trọng số"],
    fn: "supplier vendor selection weighted scoring decision matrix chọn nhà thầu đánh giá nhà thầu so sánh nhà cung cấp bảng điểm nhà thầu",
    controls: [
      col("k", "Criterion column", "Cột tiêu chí", {
        abs: true,
        pick: 0,
        any: true,
      }),
      col("w", "Weight column", "Cột trọng số", {
        abs: true,
        pick: 1,
        quiet: true,
        loose: true,
      }),
      col("q", "Lowest score allowed, optional", "Cột điểm tối thiểu, tuỳ chọn", {
        abs: true,
        pick: 2,
        optional: true,
        auto: true,
        quiet: true,
        loose: true,
      }),
      ...SCENARIO_SLOTS.map((scenarioSlot) =>
        col("v" + scenarioSlot, `Supplier ${scenarioSlot}`, `Nhà thầu ${scenarioSlot}`, {
          abs: true,
          pick: scenarioSlot + 2,
          optional: scenarioSlot > 2,
          auto: true,
          quiet: true,
          loose: true,
        }),
      ),
      num("max", "Highest score on the scale", "Điểm cao nhất của thang", 5),
      machineInput,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const mapped = SCENARIO_SLOTS.filter((scenarioSlot) => context.v["v" + scenarioSlot] >= 0).map(
        (validScenarioSlot) => "v" + validScenarioSlot,
      );
      const highestScoreOnScale = context.n("max");
      requireDistinct(context, ["k", "w", ...(context.v.q >= 0 ? ["q"] : []), ...mapped]);
      const table = readTable(context, ["w", ...mapped], ["k"]);
      const lowestScoreAllowedValues = context.v.q >= 0 ? context.num(context.v.q) : null;
      const difference =
        context.num(context.v.w).filter((weightValue) => weightValue !== null).length - table.length;
      if (difference > 0) {
        context.fail(
          `${difference} criterion row(s) have a missing score. Score every supplier on every criterion.`,
          `${difference} tiêu chí còn thiếu điểm. Hãy chấm đủ mọi nhà thầu ở mọi tiêu chí.`,
        );
      }
      if (table.length < 2 || table.length > 20 || mapped.length < 2) {
        context.fail(
          "Needs 2 to 20 criteria and 2 to 5 suppliers.",
          "Cần 2 đến 20 tiêu chí và 2 đến 5 nhà thầu.",
        );
      }
      if (
        !(highestScoreOnScale > 0) ||
        !!table.some(
          (row) => row.w < 0 || mapped.some((item) => row[item] < 0 || row[item] > highestScoreOnScale),
        )
      ) {
        context.fail(
          `Weights cannot be negative and scores must be 0 to ${highestScoreOnScale}.`,
          `Trọng số không được âm, điểm phải từ 0 đến ${highestScoreOnScale}.`,
        );
      }
      const total = sum(table.map((item) => item.w));
      if (!(total > 0)) {
        context.fail("All weights are 0.", "Mọi trọng số đều bằng 0.");
      }
      const records = mapped.map((id, index) => ({
        id,
        n: context.head[context.v[id]],
        s: (sum(table.map((row) => row.w * row[id])) * 100) / total / highestScoreOnScale,
        miss: table.filter(
          (item) =>
            lowestScoreAllowedValues &&
            lowestScoreAllowedValues[item.row - 1] !== null &&
            item[id] < lowestScoreAllowedValues[item.row - 1],
        ),
      }));
      const sorted = records
        .slice()
        .sort((first, second) => (first.miss.length > 0) - (second.miss.length > 0) || second.s - first.s);
      const kept = sorted.filter((item) => !item.miss.length);
      const firstKept = kept[0];
      const keptEntry = kept[1];
      const validTable = keptEntry
        ? table.filter((item, index) =>
            [0, 0.5, 1.5].some((item) => {
              const products = table.map((entry, position) => entry.w * (index === position ? item : 1));
              return (
                sum(products) > 0 &&
                ((products) =>
                  kept
                    .map((item) => [item, sum(table.map((row, index) => products[index] * row[item.id]))])
                    .sort((first, second) => second[1] - first[1])[0][0])(products) !== firstKept
              );
            }),
          )
        : [];
      const condition = keptEntry && firstKept.s - keptEntry.s < 1e-9;
      const level = firstKept ? (condition || validTable.length ? "warn" : "ok") : "bad";
      const report = sheet(context, 1300);
      let top = report.header(
        context.title || say("SUPPLIER COMPARISON", "SO SÁNH NHÀ THẦU"),
        `${mapped.length} ${say("suppliers", "nhà thầu")} · ${table.length} ${say("criteria", "tiêu chí")}`,
        {
          level,
          text: firstKept
            ? condition
              ? say("TIE", "ĐIỂM BẰNG NHAU")
              : cut(firstKept.n, 22)
            : say("NONE QUALIFIES", "KHÔNG AI ĐỦ ĐIỀU KIỆN"),
        },
        [
          [say("Machine", "Máy"), context.v.mc],
          [say("Scale", "Thang điểm"), `0 … ${highestScoreOnScale}`],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(
        top,
        sorted.map((item, index) => [
          `${index + 1}. ${cut(item.n, 22)}`,
          item.s.toFixed(1),
          item.miss.length
            ? `${item.miss.length} ${say("must-have missed", "điều kiện không đạt")}`
            : say("of 100, all must-haves met", "trên 100, đủ điều kiện"),
          item.miss.length ? "bad" : item === firstKept ? "ok" : "",
        ]),
      );
      const ratio = 0.5 / mapped.length;
      const rowPosition = (index) => 0.48 + (index + 0.5) * ratio;
      report.rect(0.016, 0.984, top, top + 24, "#E6E6E6");
      [
        [say("Criterion", "Tiêu chí"), 0.026],
        [say("Weight", "Trọng số"), 0.39, RIGHT],
        [say("Min.", "Tối thiểu"), 0.46, RIGHT],
      ].forEach(([part, part2, part3]) =>
        report.say(part2, top + 12, part, {
          size: 11,
          bold: true,
          color: "#1C1C1C",
          at: part3,
        }),
      );
      records.forEach((record, index) =>
        report.say(rowPosition(index), top + 12, cut(record.n, Math.floor(90 / mapped.length)), {
          size: 11,
          bold: true,
          color: "#1C1C1C",
          at: "center",
        }),
      );
      top += 24;
      table.forEach((row, index) => {
        const lowestScoreAllowedValue = lowestScoreAllowedValues
          ? lowestScoreAllowedValues[row.row - 1]
          : null;
        const maximum = Math.max(...mapped.map((item) => row[item]));
        report.say(0.026, top + 13, cut(row.k, 46), {
          bold: true,
        });
        report.say(0.39, top + 13, ((row.w * 100) / total).toFixed(0) + "%", {
          at: RIGHT,
        });
        report.say(0.46, top + 13, lowestScoreAllowedValue === null ? "–" : String(lowestScoreAllowedValue), {
          at: RIGHT,
          color: MUTED,
        });
        mapped.forEach((item, index) => {
          const condition = lowestScoreAllowedValue !== null && row[item] < lowestScoreAllowedValue;
          report.rect(
            rowPosition(index) - ratio / 2 + 0.002,
            rowPosition(index) + ratio / 2 - 0.002,
            top + 2,
            top + 26 - 2,
            condition ? "#FFC3BD" : rgba(ok, 0.05 + (row[item] / highestScoreOnScale) ** 2 * 0.4),
          );
          report.say(rowPosition(index), top + 13, String(row[item]) + (condition ? " ✗" : ""), {
            at: "center",
            bold: row[item] === maximum,
            color: condition ? BAD : null,
          });
        });
        report.rule(0.016, 0.984, top + 26);
        top += 26;
      });
      top += 12;
      report.panel(
        0.016,
        0.984,
        top,
        top + 60 + mapped.length * 30,
        say("Where the points come from", "Điểm đến từ đâu"),
        say("each block = one criterion, in table order", "mỗi khối = một tiêu chí, theo thứ tự bảng"),
      );
      const axis = report.axis(
        0.16,
        0.95,
        top + 34,
        top + 40 + mapped.length * 30,
        {
          range: [0, 108],
          nticks: 6,
        },
        {
          range: [sorted.length - 0.4, -0.6],
          tickvals: sorted.map((item, index) => index),
          ticktext: sorted.map((item) => context.safe(cut(item.n, 18))),
          showgrid: false,
        },
      );
      const mapped2 = sorted.map(() => 0);
      table.forEach((item, index) => {
        const ratios = sorted.map((entry) => (item.w * 100 * item[entry.id]) / total / highestScoreOnScale);
        report.put(axis, {
          type: "bar",
          orientation: "h",
          x: ratios,
          y: sorted.map((item, index) => index),
          base: mapped2.slice(),
          width: 0.62,
          marker: {
            color: ["#464B7E", "#2F6CB6", "#129ECB", "#12687A", "#54954F", "#AC6D9A", "#A0745C", "#796640"][
              index % 8
            ],
            line: {
              color: "#fff",
              width: 1,
            },
          },
          hovertemplate: context.safe(item.k) + ": %{x:.1f}<extra></extra>",
        });
        ratios.forEach((ratio, index) => (mapped2[index] += ratio));
      });
      sorted.forEach((item, index) =>
        report.mark(axis, item.s, index, item.s.toFixed(1), {
          at: "left",
          dx: 5,
          color: item.miss.length ? BAD : "#1C1C1C",
        }),
      );
      top += 72 + mapped.length * 30;
      const list = [];
      sorted
        .filter((item) => item.miss.length)
        .forEach((item) =>
          list.push(
            say(
              `${item.n} misses: ${item.miss
                .slice(0, 4)
                .map((item) => item.k)
                .join(", ")}. Ask for a written fix, otherwise exclude it whatever its score.`,
              `${item.n} không đạt: ${item.miss
                .slice(0, 4)
                .map((item) => item.k)
                .join(", ")}. Yêu cầu cam kết khắc phục bằng văn bản, nếu không thì loại dù điểm cao.`,
            ),
          ),
        );
      if (firstKept) {
        if (keptEntry) {
          list.push(
            say(
              `${firstKept.n} leads ${keptEntry.n} by ${(firstKept.s - keptEntry.s).toFixed(1)} points.`,
              `${firstKept.n} hơn ${keptEntry.n} ${(firstKept.s - keptEntry.s).toFixed(1)} điểm.`,
            ),
          );
          list.push(
            validTable.length
              ? say(
                  `The order changes if the weight of these criteria changes by half or they are dropped: ${validTable
                    .slice(0, 4)
                    .map((item) => item.k)
                    .join(", ")}. Agree on these weights with the whole team before signing.`,
                  `Thứ tự đổi nếu tăng giảm một nửa trọng số, hoặc bỏ, các tiêu chí: ${validTable
                    .slice(0, 4)
                    .map((item) => item.k)
                    .join(", ")}. Cả nhóm cần thống nhất trọng số này trước khi ký.`,
                )
              : say(
                  "The leader stays the same when any single weight is halved, raised by half or dropped: the result is robust.",
                  "Người dẫn đầu không đổi khi giảm nửa, tăng nửa hoặc bỏ bất kỳ một trọng số nào: kết quả vững.",
                ),
          );
          const first2 = table
            .filter((row) => row[firstKept.id] < row[keptEntry.id])
            .sort(
              (first, second) =>
                second.w * (second[keptEntry.id] - second[firstKept.id]) -
                first.w * (first[keptEntry.id] - first[firstKept.id]),
            )[0];
          if (first2) {
            list.push(
              say(
                `Negotiate with ${firstKept.n} on "${first2.k}", where ${keptEntry.n} is better.`,
                `Đàm phán với ${firstKept.n} về "${first2.k}", điểm mà ${keptEntry.n} đang hơn.`,
              ),
            );
          }
        }
      } else {
        list.push(
          say(
            "No supplier meets every must-have: revise the specification or invite others.",
            "Không nhà thầu nào đủ điều kiện bắt buộc: xem lại spec hoặc mời thêm nhà thầu.",
          ),
        );
      }
      sorted.forEach((item) => context.stat(item.n, item.n, item.s.toFixed(2)));
      context.note(
        "Scores are judgement. Let each engineer score alone first, then discuss the differences.",
        "Điểm là đánh giá chủ quan. Mỗi kỹ sư nên tự chấm trước, rồi mới bàn chỗ khác nhau.",
      );
      return close(context, report, top, say, list, level, say("Supplier comparison", "So sánh nhà thầu"), [
        `names, s = ${toPython(sorted.map((item) => item.n))}, ${toPython(sorted.map((item) => item.s))}`,
        "fig, ax = plt.subplots(figsize=(8, 4)); ax.barh(names, s); ax.invert_yaxis()",
      ]);
    },
  });
  Extra.add("fmeasheet", {
    group: "spc",
    name: ["FMEA: design risk priorities", "FMEA: thứ tự ưu tiên rủi ro thiết kế"],
    fn: "fmea risk severity occurrence detection rpn design process review đánh giá rủi ro phân tích rủi ro",
    controls: [
      col("f", "Failure mode column", "Cột kiểu lỗi", {
        abs: true,
        pick: 1,
        any: true,
      }),
      col("i", "Function / station column, optional", "Cột chức năng / trạm, tuỳ chọn", {
        abs: true,
        pick: 0,
        optional: true,
        auto: true,
        any: true,
      }),
      col("S", "Severity S (1–10)", "Cột mức nghiêm trọng S (1–10)", {
        abs: true,
        pick: 2,
        quiet: true,
        loose: true,
      }),
      col("O", "Occurrence O (1–10)", "Cột khả năng xảy ra O (1–10)", {
        abs: true,
        pick: 3,
        quiet: true,
        loose: true,
      }),
      col(
        "D",
        "Detection D (1–10, 10 = cannot detect)",
        "Cột khả năng phát hiện D (1–10, 10 = không phát hiện được)",
        {
          abs: true,
          pick: 4,
          quiet: true,
          loose: true,
        },
      ),
      col("a", "Action column, optional", "Cột biện pháp, tuỳ chọn", {
        abs: true,
        pick: 5,
        optional: true,
        auto: true,
        any: true,
        quiet: true,
      }),
      col("w", "Owner column, optional", "Cột người phụ trách, tuỳ chọn", {
        abs: true,
        pick: 6,
        optional: true,
        auto: true,
        any: true,
        quiet: true,
      }),
      col("t", "Due date column, optional", "Cột hạn, tuỳ chọn", {
        abs: true,
        pick: 7,
        optional: true,
        auto: true,
        any: true,
        quiet: true,
      }),
      num("ss", "Severity that always needs action", "S từ mức này luôn phải xử lý", 9),
      num("so", "S × O that needs action", "S × O từ mức này phải xử lý", 40),
      machineInput,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      requireDistinct(context, ["f", "S", "O", "D"]);
      const table = readTable(context, ["S", "O", "D"], ["f", "i", "a", "w", "t"]);
      const number = context.n("ss");
      const needsAction = context.n("so");
      if (!table.length || table.length > 200) {
        context.fail("Needs 1 to 200 failure modes.", "Cần 1 đến 200 kiểu lỗi.");
      }
      const match = table.find((row) =>
        ["S", "O", "D"].some((item) => !Number.isInteger(row[item]) || row[item] < 1 || row[item] > 10),
      );
      if (match) {
        context.fail(
          `Data row ${match.row}: S, O and D must be whole numbers from 1 to 10.`,
          `Dòng dữ liệu ${match.row}: S, O, D phải là số nguyên từ 1 đến 10.`,
        );
      }
      table.forEach((item) => {
        item.so = item.S * item.O;
        item.rpn = item.so * item.D;
        item.lv =
          item.S >= number || item.so >= needsAction ? 2 : item.so >= needsAction / 2 && item.D >= 7 ? 1 : 0;
      });
      table.sort(
        (first, second) =>
          second.lv - first.lv || second.S - first.S || second.so - first.so || second.D - first.D,
      );
      const validTable = table.filter((item) => item.lv === 2);
      const validTable2 = table.filter((item) => item.lv === 1);
      const kept = validTable.filter((item) => context.v.a >= 0 && !item.a);
      const maximum = Math.max(...table.map((item) => item.rpn));
      const kept2 = validTable.filter(
        (item) => table.filter((entry) => entry.rpn > item.rpn).length >= 5 && item.S >= number,
      );
      const level = kept.length ? "bad" : validTable.length ? "warn" : "ok";
      const report = sheet(context, 1500);
      let top = report.header(
        context.title || "FMEA",
        `${table.length} ${say("failure modes", "kiểu lỗi")}`,
        {
          level,
          text: kept.length
            ? say(`${kept.length} WITHOUT ACTION`, `${kept.length} CHƯA CÓ BIỆN PHÁP`)
            : validTable.length
              ? say(`${validTable.length} MUST BE ACTED ON`, `${validTable.length} PHẢI XỬ LÝ`)
              : say("NO HIGH RISK", "KHÔNG CÓ RỦI RO CAO"),
        },
        [
          [say("Machine / design", "Máy / thiết kế"), context.v.mc],
          [
            say("Rule for action", "Quy tắc xử lý"),
            `S ≥ ${number} ${say("or", "hoặc")} S×O ≥ ${needsAction}`,
          ],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Must act", "Phải xử lý"),
          String(validTable.length),
          say("high risk", "rủi ro cao"),
          validTable.length ? "bad" : "ok",
        ],
        [
          say("Consider", "Nên xem"),
          String(validTable2.length),
          say("medium", "trung bình"),
          validTable2.length ? "warn" : "ok",
        ],
        [
          say("No action written", "Chưa ghi biện pháp"),
          context.v.a >= 0 ? String(kept.length) : "—",
          say("among the high risks", "trong nhóm rủi ro cao"),
          kept.length ? "bad" : "",
        ],
        [
          say("Highest severity", "Nghiêm trọng nhất"),
          String(Math.max(...table.map((item) => item.S))),
          "S",
          "",
        ],
        [say("Highest RPN", "RPN cao nhất"), String(maximum), "S × O × D", ""],
      ]);
      report.panel(
        0.016,
        0.42,
        top,
        top + 320,
        say("Severity against occurrence", "Nghiêm trọng và khả năng xảy ra"),
        say("number = failure modes", "số = số kiểu lỗi"),
      );
      const axis2 = report.axis(
        0.06,
        0.41,
        top + 36,
        top + 278,
        {
          range: [0.5, 10.5],
          dtick: 1,
          title: {
            text: "",
          },
        },
        {
          range: [0.5, 10.5],
          dtick: 1,
          showgrid: false,
        },
      );
      const result = {};
      table.forEach((item) => (result[item.O + "," + item.S] = (result[item.O + "," + item.S] || 0) + 1));
      for (let step = 1; step <= 10; step++) {
        for (let step2 = 1; step2 <= 10; step2++) {
          const text =
            step >= number || step * step2 >= needsAction
              ? "#FFC3BD"
              : step * step2 >= needsAction / 2
                ? "#FFE270"
                : "#B7F3C2";
          report.area(axis2, step2 - 0.48, step2 + 0.48, step - 0.48, step + 0.48, text);
        }
      }
      Object.entries(result).forEach(([key, entry]) => {
        const [part, part2] = key.split(",").map(Number);
        report.mark(axis2, part, part2, String(entry), {
          size: 14,
        });
      });
      report.say(0.41, top + 306, say("occurrence O →", "khả năng xảy ra O →"), {
        size: 10.5,
        color: MUTED,
        at: RIGHT,
      });
      report.say(0.022, top + 306, say("↑ severity S", "↑ mức nghiêm trọng S"), {
        size: 10.5,
        color: MUTED,
      });
      const part = table.slice(0, 10);
      report.panel(
        0.432,
        0.984,
        top,
        top + 320,
        say("First ten by priority", "Mười mục ưu tiên đầu"),
        "S × O",
      );
      const axis = report.axis(
        0.7,
        0.965,
        top + 32,
        top + 306,
        {
          range: [0, Math.max(needsAction * 1.1, ...part.map((item) => item.so)) * 1.2],
          showticklabels: false,
        },
        {
          range: [9.6, -0.6],
          showticklabels: false,
          showgrid: false,
        },
      );
      report.put(axis, {
        type: "bar",
        orientation: "h",
        x: part.map((item) => item.so),
        y: part.map((item, index) => index),
        width: 0.6,
        marker: {
          color: part.map((item) => [ok, WARN, BAD][item.lv]),
        },
      });
      report.seg(axis, needsAction, needsAction, 0, 1, NAVY, {
        py: true,
        dash: "dash",
      });
      part.forEach((item, index) => {
        report.mark(axis, 0, index, `${item.so} · S${item.S}`, {
          at: "left",
          dx: 5,
          color: "#fff",
        });
        report.mark(axis, 0, index, cut(item.f, 34), {
          at: "right",
          dx: -5,
          bold: false,
          size: 11.5,
        });
      });
      top += 332;
      const part2 = table.slice(0, 18);
      top = report.table(
        top,
        [
          [say("Function / failure mode", "Chức năng / kiểu lỗi"), 0.026],
          ["S", 0.5, RIGHT],
          ["O", 0.54, RIGHT],
          ["D", 0.58, RIGHT],
          ["RPN", 0.63, RIGHT],
          [say("Action", "Biện pháp"), 0.65],
        ],
        part2.map((item) => [
          [cut((item.i ? item.i + ": " : "") + item.f, 62), [null, WARN, BAD][item.lv], item.lv === 2],
          [String(item.S), item.S >= number ? BAD : null, item.S >= number],
          String(item.O),
          String(item.D),
          String(item.rpn),
          item.a
            ? cut(
                item.a +
                  ([item.w, item.t].filter(Boolean).length
                    ? ` (${[item.w, item.t].filter(Boolean).join(", ")})`
                    : ""),
                50,
              )
            : [item.lv === 2 ? say("missing", "chưa có") : "–", item.lv === 2 ? BAD : MUTED, item.lv === 2],
        ]),
        23,
      );
      if (table.length > 18) {
        report.say(0.026, top - 2, `… ${table.length - 18} ${say("more", "dòng nữa")}`, {
          size: 11,
          color: MUTED,
        });
        top += 12;
      }
      const list = [];
      if (kept.length) {
        list.push(
          say(
            `Write an action, an owner and a date for: ${kept
              .slice(0, 3)
              .map((item) => item.f)
              .join("; ")}. Do not freeze the design before that.`,
            `Ghi biện pháp, người phụ trách và hạn cho: ${kept
              .slice(0, 3)
              .map((item) => item.f)
              .join("; ")}. Chưa chốt thiết kế trước khi có.`,
          ),
        );
      }
      const kept3 = validTable.filter((item) => item.S >= number);
      if (kept3.length) {
        list.push(
          say(
            `${kept3.length} item(s) with S ≥ ${number}: change the design so the failure cannot happen; more inspection alone is not enough.`,
            `${kept3.length} mục có S ≥ ${number}: đổi thiết kế để lỗi không thể xảy ra; chỉ tăng kiểm tra là chưa đủ.`,
          ),
        );
      }
      if (kept2.length) {
        list.push(
          say(
            `"${kept2[0].f}" would be missed when sorting by RPN alone (RPN ${kept2[0].rpn}).`,
            `Nếu chỉ xếp theo RPN sẽ bỏ sót "${kept2[0].f}" (RPN ${kept2[0].rpn}).`,
          ),
        );
      }
      list.push(
        validTable.length
          ? say(
              "Turn each high risk into a check at FAT and SAT, then score O and D again with the measured result.",
              "Biến mỗi rủi ro cao thành một mục kiểm ở FAT và SAT, rồi chấm lại O và D theo kết quả đo.",
            )
          : say(
              "Review again after the design review and after SAT.",
              "Xem lại sau buổi duyệt thiết kế và sau SAT.",
            ),
      );
      context.stat(
        "High / medium / low",
        "Cao / trung bình / thấp",
        `${validTable.length} / ${validTable2.length} / ${table.length - validTable.length - validTable2.length}`,
      );
      context.note(
        "Priority here is a simple rule (severity first, then S × O). If your customer requires its own priority table, that table decides.",
        "Mức ưu tiên ở đây theo quy tắc đơn giản (S trước, rồi S × O). Khách hàng có bảng ưu tiên riêng thì theo bảng đó.",
      );
      return close(context, report, top, say, list, level, "FMEA", [
        `S, O = ${toPython(table.map((item) => item.S))}, ${toPython(table.map((item) => item.O))}`,
        'fig, ax = plt.subplots(figsize=(6, 6)); ax.scatter(O, S); ax.set_xlabel("O"); ax.set_ylabel("S")',
      ]);
    },
  });
  const createRandom = (seed) => () => {
    seed = (seed + 1831565813) | 0;
    let hash = Math.imul(seed ^ (seed >>> 15), seed | 1);
    hash = (hash + Math.imul(hash ^ (hash >>> 7), hash | 61)) ^ hash;
    return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
  };
  function simulateLine(values, value, maximum, rounded) {
    const valueCount = values.length;
    const product = value * 3600;
    const minimum = Math.min(product * 0.2, 7200);
    const rate = [];
    const items = values.map(() => [0, 0, 0, 0]);
    for (let step = 0; step < maximum; step++) {
      const random = createRandom(rounded + step * 7919);
      const randomExponential = (frequency) => -Math.log(1 - random()) * frequency;
      const randomNormal = () => Math.sqrt(Math.log(1 - random()) * -2) * Math.cos(Math.PI * 2 * random());
      const randomExponentialResults = values.map((value) =>
        value.f > 0 ? randomExponential(value.f) : Infinity,
      );
      const lists = values.map(() => []);
      const roots = values.map((value) => Math.sqrt(Math.log(1 + value.v * value.v)));
      let counter = 0;
      for (let step = 0; step < 500000; step++) {
        let value = 0;
        for (let index = 0; index < valueCount; index++) {
          const value2 = values[index];
          const listEntry = step ? lists[index][step - 1] : 0;
          const maximum2 = Math.max(value, listEntry);
          const product2 =
            value2.v > 0
              ? value2.c * Math.exp(roots[index] * randomNormal() - (roots[index] * roots[index]) / 2)
              : value2.c;
          let total = 0;
          let product3 = product2;
          while (product3 >= randomExponentialResults[index]) {
            product3 -= randomExponentialResults[index];
            total += randomExponential(value2.r);
            randomExponentialResults[index] = randomExponential(value2.f);
          }
          randomExponentialResults[index] -= product3;
          const total2 = maximum2 + product2 + total;
          const listEntry2 =
            index < valueCount - 1 && step - value2.b - 1 >= 0 ? lists[index + 1][step - value2.b - 1] : 0;
          const maximum = Math.max(total2, listEntry2);
          lists[index].push(maximum);
          if (listEntry >= minimum && maximum <= product) {
            const item = items[index];
            item[0] += product2;
            item[1] += maximum2 - listEntry;
            item[2] += maximum - total2;
            item[3] += total;
          }
          value = maximum;
        }
        if (value > product) {
          break;
        }
        if (value > minimum) {
          counter++;
        }
      }
      rate.push(counter / ((product - minimum) / 3600));
    }
    return {
      rate,
      use: items.map((item) => {
        const total = sum(item) || 1;
        return item.map((value) => value / total);
      }),
    };
  }
  Extra.lineSim = simulateLine;
  Extra.add("linesim", {
    group: "spc",
    name: [
      "Production line simulation: bottleneck, buffers, breakdowns",
      "Mô phỏng dây chuyền: điểm nghẽn, bộ đệm, sự cố máy",
    ],
    fn: "simulation line balance bottleneck buffer throughput mtbf mttr",
    controls: [
      col("s", "Station column", "Cột trạm", {
        abs: true,
        pick: 0,
        any: true,
      }),
      col("c", "Cycle time (s)", "Cột chu kỳ (giây)", {
        abs: true,
        pick: 1,
        quiet: true,
        loose: true,
      }),
      col("v", "Cycle time variation (%), optional", "Cột dao động chu kỳ (%), tuỳ chọn", {
        abs: true,
        pick: 2,
        optional: true,
        auto: true,
        quiet: true,
        loose: true,
      }),
      col("f", "MTBF (min running), optional", "Cột MTBF (phút chạy), tuỳ chọn", {
        abs: true,
        pick: 3,
        optional: true,
        auto: true,
        quiet: true,
        loose: true,
      }),
      col("r", "MTTR (min), optional", "Cột MTTR (phút), tuỳ chọn", {
        abs: true,
        pick: 4,
        optional: true,
        auto: true,
        quiet: true,
        loose: true,
      }),
      col("b", "Buffer after the station (parts), optional", "Cột đệm sau trạm (chi tiết), tuỳ chọn", {
        abs: true,
        pick: 5,
        optional: true,
        auto: true,
        quiet: true,
        loose: true,
      }),
      num("need", "Needed output per hour", "Sản lượng cần mỗi giờ", 100),
      num("h", "Hours simulated per run", "Số giờ mỗi lần chạy", 40),
      num("rn", "Number of runs (4–200)", "Số lần chạy (4–200)", 30),
      num("sd", "Random seed", "Số khởi tạo ngẫu nhiên", 1),
      machineInput,
      WHO,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const validItems = ["v", "f", "r", "b"].filter((item) => context.v[item] >= 0);
      requireDistinct(context, ["s", "c", ...validItems]);
      const table = readTable(context, ["c"], ["s"]);
      const fromEntriesResult = Object.fromEntries(
        ["v", "f", "r", "b"].map((item) => [
          item,
          context.v[item] >= 0 ? context.num(context.v[item]) : null,
        ]),
      );
      const neededOutputPerHour = context.n("need");
      const hoursSimulatedPerRun = context.n("h");
      const rounded2 = Math.round(context.n("sd")) || 0;
      const match = table.find(
        (item) =>
          ((fromEntriesResult.f ? fromEntriesResult.f[item.row - 1] : null) !== null &&
            fromEntriesResult.f[item.row - 1] > 0 &&
            (fromEntriesResult.r ? fromEntriesResult.r[item.row - 1] : null) === null) ||
          ((fromEntriesResult.r ? fromEntriesResult.r[item.row - 1] : null) !== null &&
            fromEntriesResult.r[item.row - 1] > 0 &&
            (fromEntriesResult.f ? fromEntriesResult.f[item.row - 1] : null) === null),
      );
      if (match) {
        context.fail(
          `Data row ${match.row}: enter both MTBF and MTTR, or leave both empty.`,
          `Dòng dữ liệu ${match.row}: nhập cả MTBF và MTTR, hoặc để trống cả hai.`,
        );
      }
      if (table.length < 1 || table.length > 15) {
        context.fail("Needs 1 to 15 stations.", "Cần 1 đến 15 trạm.");
      }
      if (!(neededOutputPerHour > 0) || !(hoursSimulatedPerRun >= 8) || !(hoursSimulatedPerRun <= 200)) {
        context.fail(
          "Output must be positive; simulated hours 8 to 200.",
          "Sản lượng phải dương; số giờ mô phỏng từ 8 đến 200.",
        );
      }
      table.forEach((item) => {
        const stationValue = (index) =>
          (fromEntriesResult[index] && fromEntriesResult[index][item.row - 1]) || 0;
        item.v = stationValue("v") / 100;
        item.f = stationValue("f") * 60;
        item.r = stationValue("r") * 60;
        item.b = Math.round(stationValue("b"));
        if (!(item.c > 0) || item.v < 0 || item.v > 2 || item.f < 0 || item.r < 0 || item.b < 0) {
          context.fail(
            `Data row ${item.row}: check the values (cycle time above 0, nothing negative).`,
            `Dòng dữ liệu ${item.row}: kiểm lại số (chu kỳ lớn hơn 0, không có số âm).`,
          );
        }
        if (item.f > 0 && !(item.r > 0)) {
          item.f = 0;
        }
      });
      const product =
        ((hoursSimulatedPerRun * 3600) / Math.max(...table.map((item) => item.c))) * table.length;
      const rounded = Math.round(context.n("rn"));
      const maximum = Math.max(
        4,
        Math.min(rounded, Math.floor(Math.max(2500000, rounded > 30 ? 8000000 : 0) / product / 3)),
      );
      if (!(rounded >= 4) || !(rounded <= 200)) {
        context.fail("Number of runs: 4 to 200.", "Số lần chạy từ 4 đến 200.");
      }
      if (maximum < rounded) {
        context.note(
          `Only ${maximum} runs were made instead of ${rounded}, to keep the page responsive. Use fewer hours for more runs.`,
          `Chỉ chạy ${maximum} lần thay vì ${rounded} để máy không bị treo. Giảm số giờ nếu muốn chạy nhiều lần hơn.`,
        );
      }
      if (product > 1500000) {
        context.fail(
          "Too many parts to simulate. Use fewer hours.",
          "Quá nhiều chi tiết để mô phỏng. Hãy giảm số giờ.",
        );
      }
      const simulateLineResult = simulateLine(table, hoursSimulatedPerRun, maximum, rounded2);
      const average = mean(simulateLineResult.rate);
      const expectedOutputPerHour =
        ((maximum > 1 ? sheetKit.sd(simulateLineResult.rate) : 0) * 2.05) / Math.sqrt(maximum);
      const ratios = table.map((item) => 3600 / (item.c * (1 + (item.f > 0 ? item.r / item.f : 0))));
      const minimumPosition = ratios.indexOf(Math.min(...ratios));
      const tableEntry = table[minimumPosition];
      const list2 = [];
      const tryScenario = (sayResult, callback) => {
        const results = table.map((item) => Object.assign({}, item));
        callback(results);
        list2.push([
          sayResult,
          mean(
            simulateLine(results, hoursSimulatedPerRun, Math.max(4, Math.ceil(maximum / 2)), rounded2).rate,
          ),
        ]);
      };
      tryScenario(
        say(`${cut(tableEntry.s, 18)}: cycle time −10%`, `${cut(tableEntry.s, 18)}: chu kỳ −10%`),
        (values) => {
          values[minimumPosition].c *= 0.9;
        },
      );
      const ratios2 = table.map((item, index) => (item.f > 0 ? item.r / item.f : 0));
      const position = ratios2.indexOf(Math.max(...ratios2));
      if (ratios2[position] > 0) {
        tryScenario(
          say(
            `${cut(table[position].s, 18)}: repair time halved`,
            `${cut(table[position].s, 18)}: sửa nhanh gấp đôi`,
          ),
          (values) => {
            values[position].r /= 2;
          },
        );
      }
      if (table.length > 1) {
        tryScenario(say("Every buffer +10 parts", "Mọi đệm +10 chi tiết"), (values) =>
          values.forEach((value) => {
            value.b += 10;
          }),
        );
      }
      list2.sort((first, second) => second[1] - first[1]);
      const validRateCount = simulateLineResult.rate.filter((value) => value >= neededOutputPerHour).length;
      const level =
        average - expectedOutputPerHour >= neededOutputPerHour
          ? "ok"
          : average + expectedOutputPerHour < neededOutputPerHour
            ? "bad"
            : "warn";
      const ratio =
        (sum(table.map((item) => item.c)) * 100) / (table.length * Math.max(...table.map((item) => item.c)));
      const report = sheet(context, 1200);
      const formatRate = (value) => value.toFixed(1);
      const ticktext = table.map((item) =>
        sheetKit
          .wrap(item.s, Math.max(8, Math.floor(110 / table.length)))
          .slice(0, 2)
          .map((item) => context.safe(cut(item, Math.max(9, Math.floor(130 / table.length)))))
          .join("<br>"),
      );
      let top = report.header(
        context.title || say("LINE SIMULATION", "MÔ PHỎNG DÂY CHUYỀN"),
        `${table.length} ${say("stations", "trạm")} · ${maximum} ${say("runs of", "lần chạy, mỗi lần")} ${hoursSimulatedPerRun} h`,
        {
          level,
          text:
            level === "ok"
              ? say("MEETS THE OUTPUT", "ĐỦ SẢN LƯỢNG")
              : level === "bad"
                ? say("NOT ENOUGH", "THIẾU SẢN LƯỢNG")
                : say("BORDERLINE", "SÁT RANH GIỚI"),
        },
        [
          [say("Line", "Dây chuyền"), context.v.mc],
          [say("Needed", "Cần"), `${neededOutputPerHour} ${say("parts/h", "chi tiết/giờ")}`],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Expected output", "Sản lượng dự kiến"),
          formatRate(average),
          `± ${formatRate(expectedOutputPerHour)} ${say("parts/h (95%)", "chi tiết/giờ (95%)")}`,
          level,
        ],
        [
          say("Paper calculation", "Tính trên giấy"),
          formatRate(3600 / Math.max(...table.map((item) => item.c))),
          say("slowest cycle time only", "chỉ theo chu kỳ chậm nhất"),
          "",
        ],
        [
          say("Lost to real life", "Mất do thực tế"),
          Math.max(0, (1 - (average * Math.max(...table.map((item) => item.c))) / 3600) * 100).toFixed(0) +
            "%",
          say("breakdowns, waiting", "máy hỏng, chờ nhau"),
          "",
        ],
        [
          say("Bottleneck", "Điểm nghẽn"),
          formatRate(ratios[minimumPosition]) + "/h",
          cut(tableEntry.s, 30),
          "warn",
        ],
        [
          say("Line balance", "Cân bằng chuyền"),
          ratio.toFixed(0) + "%",
          say("of cycle times", "theo chu kỳ"),
          "",
        ],
      ]);
      report.panel(
        0.016,
        0.984,
        top,
        top + 280,
        say("What each station does with its time", "Thời gian của từng trạm"),
        say(
          "green run · grey waiting for parts · orange blocked · red broken",
          "xanh: chạy · xám: chờ hàng · cam: bị nghẽn · đỏ: hỏng",
        ),
      );
      const axis3 = report.axis(
        0.06,
        0.972,
        top + 38,
        top + 238,
        {
          range: [-0.5, table.length - 0.5],
          tickvals: ticktext.map((item, index) => index),
          ticktext,
          tickangle: 0,
        },
        {
          range: [0, 100],
          ticksuffix: "%",
          nticks: 6,
        },
      );
      const _ = table.map(() => 0);
      [
        [ok, 0],
        ["#CFCFCF", 1],
        [WARN, 2],
        [BAD, 3],
      ].forEach(([part, index]) => {
        const products = simulateLineResult.use.map((row) => row[index] * 100);
        report.put(axis3, {
          type: "bar",
          x: products.map((product, index) => index),
          y: products,
          base: _.slice(),
          width: 0.6,
          marker: {
            color: rgba(part, 0.85),
          },
          hovertemplate: "%{y:.1f}%<extra></extra>",
        });
        products.forEach((product, position) => {
          if (product >= 8) {
            report.mark(axis3, position, _[position] + product / 2, product.toFixed(0) + "%", {
              color: index === 1 ? "#1C1C1C" : "#fff",
            });
          }
          _[position] += product;
        });
      });
      top += 292;
      report.panel(
        0.016,
        0.494,
        top,
        top + 220,
        say("Output of each run", "Sản lượng từng lần chạy"),
        `${validRateCount}/${maximum} ${say("runs reach the need", "lần đủ sản lượng")}`,
      );
      const axis2 = report.axis(
        0.06,
        0.482,
        top + 36,
        top + 192,
        {
          range: [0, maximum + 1],
          nticks: 8,
        },
        {
          range: [
            Math.min(neededOutputPerHour, ...simulateLineResult.rate) * 0.93,
            Math.max(neededOutputPerHour, ...simulateLineResult.rate) * 1.05,
          ],
          nticks: 6,
        },
      );
      report.put(axis2, {
        type: "scatter",
        mode: "markers",
        x: simulateLineResult.rate.map((item, index) => index + 1),
        y: simulateLineResult.rate,
        marker: {
          size: 8,
          color: simulateLineResult.rate.map((value) => (value >= neededOutputPerHour ? ok : BAD)),
        },
      });
      report.seg(axis2, 0, 1, neededOutputPerHour, neededOutputPerHour, NAVY, {
        px: true,
        dash: "dash",
      });
      report.mark(axis2, 1, neededOutputPerHour, say("need", "cần") + " " + neededOutputPerHour, {
        px: true,
        at: "right",
        v: "bottom",
        color: NAVY,
      });
      report.panel(
        0.506,
        0.984,
        top,
        top + 220,
        say("What would help most", "Cải tiến nào lợi nhất"),
        say("parts per hour", "chi tiết mỗi giờ"),
      );
      const items = [[say("Now", "Hiện tại"), average], ...list2];
      const axis = report.axis(
        0.735,
        0.965,
        top + 36,
        top + 206,
        {
          range: [0, Math.max(neededOutputPerHour, ...items.map((item) => item[1])) * 1.3],
          showticklabels: false,
        },
        {
          range: [items.length - 0.4, -0.6],
          showticklabels: false,
          showgrid: false,
        },
      );
      report.put(axis, {
        type: "bar",
        orientation: "h",
        x: items.map((item) => item[1]),
        y: items.map((item, index) => index),
        width: 0.55,
        marker: {
          color: items.map((item, index) => (index ? (item[1] >= neededOutputPerHour ? ok : BLUE) : GREY)),
        },
      });
      report.seg(axis, neededOutputPerHour, neededOutputPerHour, 0, 1, NAVY, {
        py: true,
        dash: "dash",
      });
      items.forEach((item, index) => {
        report.mark(axis, 0, index, item[0], {
          at: "right",
          dx: -5,
          bold: false,
        });
        report.mark(axis, 0, index, formatRate(item[1]), {
          at: "left",
          dx: 6,
          color: "#fff",
        });
      });
      top += 232;
      const list = [];
      const firstList = list2[0];
      if (level !== "ok") {
        list.push(
          say(
            `Expected ${formatRate(average)} parts/h against ${neededOutputPerHour} needed. Most effective single change: ${firstList[0]} (${formatRate(firstList[1])}).`,
            `Dự kiến ${formatRate(average)} chi tiết/giờ, cần ${neededOutputPerHour}. Thay đổi đơn lẻ có lợi nhất: ${firstList[0]} (${formatRate(firstList[1])}).`,
          ),
        );
      } else {
        list.push(
          say(
            `The line reaches ${formatRate(average)} parts/h. Put MTBF and MTTR of ${table[position].s} into the contract, since the result depends on them.`,
            `Dây chuyền đạt ${formatRate(average)} chi tiết/giờ. Ghi MTBF và MTTR của ${table[position].s} vào hợp đồng, vì kết quả phụ thuộc vào đó.`,
          ),
        );
      }
      if (level !== "ok" && firstList[1] < neededOutputPerHour) {
        list.push(
          say(
            "No single change is enough: combine two, or add a parallel station at the bottleneck.",
            "Không thay đổi đơn lẻ nào đủ: kết hợp hai cách, hoặc thêm trạm song song ở điểm nghẽn.",
          ),
        );
      }
      list.push(
        say(
          "Measure the real cycle times, MTBF and MTTR at FAT and run this simulation again.",
          "Ở FAT, đo chu kỳ, MTBF và MTTR thật rồi chạy lại mô phỏng này.",
        ),
      );
      context.stat(
        "Expected output per hour",
        "Sản lượng dự kiến mỗi giờ",
        `${average.toFixed(2)} ± ${expectedOutputPerHour.toFixed(2)}`,
      );
      context.stat("Bottleneck alone", "Điểm nghẽn, chạy riêng", ratios[minimumPosition].toFixed(2));
      context.note(
        "Assumes endless raw parts, no shift breaks, breakdowns only while running, exponential times between failures and for repairs. The same seed gives the same result.",
        "Giả định: phôi luôn sẵn, không tính nghỉ ca, máy chỉ hỏng khi đang chạy, thời gian giữa hai lần hỏng và thời gian sửa theo phân bố mũ. Cùng số khởi tạo thì ra cùng kết quả.",
      );
      return close(context, report, top, say, list, level, say("Line simulation", "Mô phỏng dây chuyền"), [
        `rate = ${toPython(simulateLineResult.rate)}`,
        `fig, ax = plt.subplots(figsize=(8, 4)); ax.plot(range(1, len(rate) + 1), rate, "o"); ax.axhline(${neededOutputPerHour}, ls="--")`,
      ]);
    },
  });
})();
