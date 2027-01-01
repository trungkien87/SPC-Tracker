/* One-page reports: gauge stability, total cost of ownership. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text } = Extra;
  const sheetKit = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, span, places, two, rgba, mean, sum } = sheetKit;
  const { INK, MUTED, NAVY, BLUE, GREY, OK: ok, BAD, WARN } = sheetKit.C;
  const { close } = Extra.projectKit;
  const toPython = (value) => JSON.stringify(value);
  const parseNumber = (cell) => {
    const text = String(cell ?? "")
      .trim()
      .replace(",", ".");
    if (text) {
      return Number(text);
    } else {
      return null;
    }
  };
  Extra.add("gaugestable", {
    group: "spc",
    name: ["Gauge stability over time", "Độ ổn định thiết bị đo theo thời gian"],
    fn: "gauge stability drift calibration interval msa reference master",
    controls: [
      col("c", "Reading column", "Cột số đo mẫu chuẩn", {
        pick: 1,
      }),
      col(
        "t",
        "Date / check column (same value = same check)",
        "Cột ngày / lần kiểm (cùng giá trị = cùng một lần)",
        {
          pick: 0,
          any: true,
          id_ok: true,
        },
      ),
      text("ref", "Reference value", "Giá trị chuẩn của mẫu", ""),
      text("tol", "Tolerance (USL − LSL)", "Dung sai (USL − LSL)", ""),
      num("need", "Required Cgk", "Cgk yêu cầu", 1.33),
      ...["part", "gauge", "who"].map((item) => HEAD.find((entry) => entry.id === item)),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const readingValues = context.num(context.v.c);
      const dateLabels = context.text(context.v.t);
      const number = parseNumber(context.v.ref);
      const toleranceNumber = parseNumber(context.v.tol);
      const requiredCgk = context.n("need");
      if (context.v.c === context.v.t) {
        context.fail("Choose a different column for the date.", "Cột ngày phải khác cột số đo.");
      }
      if (number === null || !Number.isFinite(number)) {
        context.fail("Enter the reference value.", "Hãy nhập giá trị chuẩn của mẫu.");
      }
      if (!(toleranceNumber > 0)) {
        context.fail("Enter the tolerance (a positive number).", "Hãy nhập dung sai (số dương).");
      }
      if (!(requiredCgk > 0)) {
        context.fail("The requirement must be positive.", "Mức yêu cầu phải là số dương.");
      }
      const position = readingValues.findIndex(
        (readingValue, index) => readingValue !== null && !dateLabels[index],
      );
      if (position >= 0) {
        context.fail(
          `Data row ${position + 1}: the reading has no date / check number.`,
          `Dòng dữ liệu ${position + 1}: số đo chưa ghi ngày hoặc lần kiểm.`,
        );
      }
      const mapped = ((validDateLabels = dateLabels.filter(
        (dateLabel, index) => dateLabel && readingValues[index] !== null,
      )),
      [...new Set(validDateLabels)]).map((value) => {
        const validReadingValues = readingValues.filter(
          (readingValue, index) => readingValue !== null && dateLabels[index] === value,
        );
        return {
          d: value,
          v: validReadingValues,
          n: validReadingValues.length,
          m: mean(validReadingValues),
        };
      });
      const mappedCount = mapped.length;
      const lines = mapped.flatMap((item) => item.v);
      var validDateLabels;
      if (mappedCount < 6) {
        context.fail("Needs at least 6 checks on different dates.", "Cần ít nhất 6 lần kiểm khác ngày.");
      }
      if (mappedCount > 200) {
        context.fail("At most 200 checks.", "Tối đa 200 lần kiểm.");
      }
      if (new Set(lines).size < 2) {
        context.fail(
          "All readings are equal: the resolution is too coarse to see drift.",
          "Mọi số đo bằng nhau: độ phân giải quá thô để thấy trôi.",
        );
      }
      const means = mapped.map((item) => item.m);
      const kept2 = mapped.filter((item) => item.n > 1);
      const total = sum(kept2.map((item) => item.n - 1));
      const chartLimits = Core.imr(means);
      const condition3 = total >= 5;
      const repeatabilityS = condition3
        ? Math.sqrt(sum(kept2.map((item) => sum(item.v.map((input) => (input - item.m) ** 2)))) / total) /
          Spc.c4(total + 1)
        : chartLimits.sigma;
      if (!(repeatabilityS > 0)) {
        context.fail(
          "No spread within the checks: use a finer resolution or more readings.",
          "Trong mỗi lần kiểm không có phân tán: dùng độ phân giải mịn hơn hoặc đo thêm.",
        );
      }
      const difference = toleranceNumber * 0.1 - repeatabilityS * 3 * requiredCgk;
      const mappedEntry = mapped[mappedCount - 1];
      const cgkNow = mappedEntry.m - number;
      const cgkAt = (mean) => (toleranceNumber * 0.1 - Math.abs(mean - number)) / (repeatabilityS * 3);
      const totals = means.map((mean, index) => index + 1);
      const average = mean(totals);
      const meansAverage = mean(means);
      const powersTotal = sum(totals.map((total) => (total - average) ** 2));
      const driftPerCheck =
        sum(totals.map((total, index) => (total - average) * (means[index] - meansAverage))) / powersTotal;
      const trendAt = (mappedCount) => meansAverage + driftPerCheck * (mappedCount - average);
      const root = Math.sqrt(
        sum(means.map((mean, index) => (mean - trendAt(index + 1)) ** 2)) / (mappedCount - 2) / powersTotal,
      );
      const driftPerCheck2 =
        root > 0 ? (1 - window.Dist.D.t.cdf(Math.abs(driftPerCheck / root), mappedCount - 2)) * 2 : 0;
      const condition = driftPerCheck2 < 0.05;
      const kept = mapped.filter((item) => Math.abs(item.m - number) > difference);
      const magnitudeCondition = Math.abs(cgkNow) > difference;
      const _ =
        condition && difference > 0
          ? ((driftPerCheck > 0 ? number + difference : number - difference) - trendAt(mappedCount)) /
            driftPerCheck
          : null;
      const condition4 = _ !== null && _ > 0 && _ <= 5;
      const list2 = condition ? [] : chartLimits.out;
      const condition2 = difference <= 0;
      const level =
        condition2 || magnitudeCondition ? "bad" : condition || list2.length || kept.length ? "warn" : "ok";
      const report = sheet(context, 1200);
      const maximum = Math.max(places(lines), places([number]));
      const formatValue = (value, digits = maximum + 1) => value.toFixed(digits);
      const formatSigned = (value) => (value > 0 ? "+" : "") + formatValue(value);
      let top = report.header(
        context.title || say("GAUGE STABILITY REPORT", "ĐỘ ỔN ĐỊNH THIẾT BỊ ĐO"),
        `${mappedCount} ${say("checks", "lần kiểm")} · ${mapped[0].d} → ${mappedEntry.d}`,
        {
          level,
          text: condition2
            ? say("REPEATABILITY TOO POOR", "ĐỘ LẶP LẠI KHÔNG ĐẠT")
            : magnitudeCondition
              ? say("ADJUST NOW", "PHẢI CHỈNH NGAY")
              : condition
                ? say("DRIFTING", "ĐANG TRÔI")
                : level === "warn"
                  ? say("CHECK", "CẦN XEM LẠI")
                  : say("STABLE", "ỔN ĐỊNH"),
        },
        [
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
          [say("Reference value", "Giá trị chuẩn"), String(context.v.ref)],
          [say("Tolerance", "Dung sai"), String(context.v.tol)],
          [say("Requirement", "Yêu cầu"), `Cgk ≥ ${requiredCgk}`],
          [say("Part", "Chi tiết"), context.v.part],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Cgk now", "Cgk hiện tại"),
          two(cgkAt(mappedEntry.m)),
          say("from the last check", "theo lần kiểm cuối"),
          cgkAt(mappedEntry.m) >= requiredCgk ? "ok" : "bad",
        ],
        [
          say("Bias now", "Độ chệch hiện tại"),
          formatSigned(cgkNow),
          `${say("allowed", "cho phép")} ±${formatValue(Math.max(0, difference))}`,
          magnitudeCondition || condition2 ? "bad" : "ok",
        ],
        [
          say("Drift per check", "Trôi mỗi lần kiểm"),
          condition ? formatSigned(driftPerCheck) : "—",
          "p " + (driftPerCheck2 < 0.001 ? "< 0.001" : "= " + driftPerCheck2.toFixed(3)),
          condition ? "warn" : "ok",
        ],
        [
          say("Checks left", "Còn mấy lần kiểm"),
          _ === null || _ <= 0 ? "—" : _ > 99 ? "> 99" : String(Math.floor(_)),
          say("before the limit, if it goes on", "tới giới hạn, nếu cứ trôi"),
          condition4 ? "bad" : "",
        ],
        [
          say("Checks beyond limit", "Lần kiểm vượt mức"),
          String(kept.length),
          `/ ${mappedCount}`,
          kept.length ? "warn" : "ok",
        ],
      ]);
      const upper = Math.ceil(mappedCount / 12);
      report.panel(
        0.016,
        0.984,
        top,
        top + 330,
        say("Mean of each check", "Trung bình từng lần kiểm"),
        say("green band: bias that still keeps Cgk", "dải xanh: độ chệch vẫn giữ được Cgk"),
      );
      const axis = report.axis(
        0.085,
        0.972,
        top + 38,
        top + 296,
        {
          range: [0.4, mappedCount + 0.6],
          tickvals: totals.filter((total, index) => index % upper === 0),
          ticktext: mapped
            .filter((item, index) => index % upper === 0)
            .map((item) => context.safe(String(item.d).slice(0, 10))),
          tickangle: 0,
        },
        {
          range: span(
            [...lines, chartLimits.lcl, chartLimits.ucl].filter(Number.isFinite),
            {
              lsl: number - toleranceNumber * 0.1,
              usl: number + toleranceNumber * 0.1,
            },
            0.12,
          ),
          nticks: 8,
          tickformat: `.${maximum}f`,
        },
      );
      if (difference > 0) {
        report.area(axis, 0, 1, number - difference, number + difference, "rgba(21,128,61,0.10)", {
          px: true,
        });
      }
      [
        [number + toleranceNumber * 0.1, "+10% T", "bottom"],
        [number - toleranceNumber * 0.1, "−10% T", "top"],
      ].forEach(([part, part2, part3]) => {
        report.seg(axis, 0, 1, part, part, NAVY, {
          px: true,
          dash: "dash",
        });
        report.mark(axis, 1, part, part2, {
          px: true,
          at: "right",
          v: part3,
          color: NAVY,
          dx: -3,
        });
      });
      report.seg(axis, 0, 1, number, number, NAVY, {
        px: true,
      });
      report.put(axis, {
        type: "scatter",
        mode: "markers",
        x: mapped.flatMap((item, index) => item.v.map(() => index + 1)),
        y: lines,
        marker: {
          size: 4,
          color: rgba(GREY, 0.7),
        },
        hoverinfo: "skip",
      });
      report.put(axis, {
        type: "scatter",
        mode: "lines+markers",
        x: totals,
        y: means,
        line: {
          color: rgba(BLUE, 0.6),
          width: 1.4,
        },
        marker: {
          size: 8,
          color: means.map((mean, index) =>
            Math.abs(mean - number) > difference ? BAD : list2.includes(index) ? WARN : BLUE,
          ),
        },
        customdata: mapped.map((item) => item.d),
        hovertemplate: "%{customdata}: %{y}<extra></extra>",
      });
      if (condition) {
        report.seg(axis, 1, mappedCount, trendAt(1), trendAt(mappedCount), WARN, {
          dash: "dot",
          width: 2,
        });
      }
      top += 342;
      top = report.table(
        top,
        [
          [say("Check", "Lần kiểm"), 0.026],
          ["n", 0.3, "right"],
          [say("Mean", "Trung bình"), 0.46, "right"],
          [say("Bias", "Độ chệch"), 0.62, "right"],
          ["Cgk", 0.76, "right"],
          [say("Result", "Kết quả"), 0.974, "right"],
        ],
        mapped.slice(-10).map((item) => {
          const condition = cgkAt(item.m) >= requiredCgk;
          return [
            [String(item.d).slice(0, 18), null, true],
            String(item.n),
            formatValue(item.m),
            formatSigned(item.m - number),
            [two(cgkAt(item.m)), condition ? ok : BAD, true],
            [
              condition ? "✔ " + say("usable", "dùng được") : "✘ " + say("not usable", "không dùng được"),
              condition ? ok : BAD,
              true,
            ],
          ];
        }),
        23,
      );
      const list = [];
      if (condition2) {
        list.push(
          say(
            `Even without bias the gauge reaches only Cgk ${two((toleranceNumber * 0.1) / (repeatabilityS * 3))}: repair it or use a finer device before looking at drift.`,
            `Dù không chệch, thiết bị cũng chỉ đạt Cgk ${two((toleranceNumber * 0.1) / (repeatabilityS * 3))}: sửa hoặc đổi thiết bị mịn hơn trước khi xét trôi.`,
          ),
        );
      } else if (magnitudeCondition) {
        list.push(
          say(
            `Stop using the gauge, clean and re-measure the reference; if it repeats, adjust by ${formatSigned(-cgkNow)} and calibrate. Check parts measured since the last good check (${
              (
                mapped
                  .slice()
                  .reverse()
                  .find((item) => Math.abs(item.m - number) <= difference) || {
                  d: "—",
                }
              ).d
            }).`,
            `Tạm ngừng dùng, lau sạch và đo lại mẫu chuẩn; nếu vẫn vậy thì chỉnh ${formatSigned(-cgkNow)} rồi hiệu chuẩn. Kiểm lại chi tiết đã đo từ lần kiểm đạt gần nhất (${
              (
                mapped
                  .slice()
                  .reverse()
                  .find((item) => Math.abs(item.m - number) <= difference) || {
                  d: "—",
                }
              ).d
            }).`,
          ),
        );
      }
      if (!condition2 && condition) {
        list.push(
          !magnitudeCondition && _ !== null && _ > 0
            ? say(
                `Drift ${formatSigned(driftPerCheck)} per check. If it continues, the limit is reached in about ${Math.floor(_)} checks: calibrate before then and shorten the interval.`,
                `Trôi ${formatSigned(driftPerCheck)} mỗi lần kiểm. Nếu cứ tiếp tục, khoảng ${Math.floor(_)} lần kiểm nữa sẽ chạm giới hạn: hiệu chuẩn trước lúc đó và rút ngắn chu kỳ.`,
              )
            : say(
                `Drift ${formatSigned(driftPerCheck)} per check is real (p ${driftPerCheck2 < 0.001 ? "< 0.001" : "= " + driftPerCheck2.toFixed(3)}): look for tip wear, temperature or a loose fixture.`,
                `Trôi ${formatSigned(driftPerCheck)} mỗi lần kiểm là có thật (p ${driftPerCheck2 < 0.001 ? "< 0.001" : "= " + driftPerCheck2.toFixed(3)}): kiểm mòn đầu đo, nhiệt độ, đồ gá lỏng.`,
              ),
        );
      }
      if (list2.length) {
        list.push(
          say(
            `Check ${list2
              .slice(0, 4)
              .map((item) => mapped[item].d)
              .join(", ")} is outside the control limits: look at what was different that day.`,
            `Lần kiểm ${list2
              .slice(0, 4)
              .map((item) => mapped[item].d)
              .join(", ")} vượt giới hạn kiểm soát: xem ngày đó có gì khác.`,
          ),
        );
      }
      if (!list.length) {
        list.push(
          say(
            "Keep the present check interval and the same reference part.",
            "Giữ chu kỳ kiểm và mẫu chuẩn hiện tại.",
          ),
        );
      }
      if (!condition3) {
        list.push(
          say(
            "Few repeats per check: read the reference 3 to 5 times each time so that repeatability and drift can be told apart.",
            "Mỗi lần kiểm có ít số đo: nên đo mẫu chuẩn 3 đến 5 lần để tách được độ lặp lại và độ trôi.",
          ),
        );
      }
      if (mappedCount < 20) {
        list.push(
          say(
            `${mappedCount} checks so far: 20 or more give a firmer judgement.`,
            `Mới có ${mappedCount} lần kiểm: từ 20 lần trở lên thì kết luận chắc hơn.`,
          ),
        );
      }
      context.stat(
        "Cgk now / bias",
        "Cgk hiện tại / độ chệch",
        `${cgkAt(mappedEntry.m).toFixed(3)} / ${formatSigned(cgkNow)}`,
      );
      context.stat("Repeatability s", "Độ lặp lại s", formatValue(repeatabilityS, maximum + 3));
      context.stat(
        "Drift per check / p",
        "Trôi mỗi lần / p",
        `${driftPerCheck.toExponential(3)} / ${driftPerCheck2.toFixed(4)}`,
      );
      context.note(
        "Checks are taken in the order of the table and treated as evenly spaced.",
        "Các lần kiểm lấy theo thứ tự trong bảng và coi như cách đều nhau.",
      );
      return close(context, report, top, say, list, level, say("Gauge stability", "Độ ổn định thiết bị đo"), [
        `m = ${toPython(means)}; ref, room = ${number}, ${difference}`,
        'fig, ax = plt.subplots(figsize=(10, 5)); ax.plot(range(1, len(m) + 1), m, "o-"); ax.axhline(ref, color="green"); ax.axhspan(ref - max(room, 0), ref + max(room, 0), color="green", alpha=.1)',
      ]);
    },
  });
  const SCENARIO_SLOTS = [1, 2, 3, 4, 5];
  Extra.add("tco", {
    group: "spc",
    name: [
      "Total cost of ownership (TCO): supplier comparison",
      "Tổng chi phí sở hữu (TCO): so sánh nhà thầu",
    ],
    fn: "tco life cycle cost lcc net present value supplier purchase break even",
    controls: [
      col("k", "Cost item column", "Cột khoản chi", {
        abs: true,
        pick: 0,
        any: true,
      }),
      col("w", "When column (once / year / end)", "Cột lúc chi (một lần / mỗi năm / cuối kỳ)", {
        abs: true,
        pick: 1,
        any: true,
      }),
      ...SCENARIO_SLOTS.map((scenarioSlot) =>
        col(
          "v" + scenarioSlot,
          `Supplier ${scenarioSlot}${scenarioSlot > 2 ? ", optional" : ""}`,
          `Nhà thầu ${scenarioSlot}${scenarioSlot > 2 ? ", tuỳ chọn" : ""}`,
          {
            abs: true,
            pick: scenarioSlot + 1,
            optional: scenarioSlot > 2,
            auto: true,
            quiet: true,
            loose: true,
          },
        ),
      ),
      num("y", "Years of use", "Số năm sử dụng", 7),
      num("r", "Discount rate, % per year", "Lãi suất chiết khấu, % mỗi năm", 8),
      text("q", "Good parts per year, optional", "Số chi tiết đạt mỗi năm, tuỳ chọn", ""),
      text("cu", "Currency / unit", "Đơn vị tiền", ""),
      ...["mc", "who"].map((item) => HEAD.find((entry) => entry.id === item)),
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const mapped = SCENARIO_SLOTS.filter((scenarioSlot) => context.v["v" + scenarioSlot] >= 0).map(
        (validScenarioSlot) => "v" + validScenarioSlot,
      );
      Extra.projectKit.distinct(context, ["k", "w", ...mapped]);
      if (mapped.length < 2) {
        context.fail("Needs at least 2 suppliers.", "Cần ít nhất 2 nhà thầu.");
      }
      const rowsOfResult = Extra.projectKit.rowsOf(context, mapped, ["k", "w"]);
      const rounded = Math.round(context.n("y"));
      const ratio = context.n("r") / 100;
      const number = parseNumber(context.v.q);
      const text = String(context.v.cu || "").trim();
      if (!(rounded >= 1) || !(rounded <= 40)) {
        context.fail("Years of use: 1 to 40.", "Số năm sử dụng từ 1 đến 40.");
      }
      if (!(ratio >= 0) || !(ratio < 1)) {
        context.fail("Discount rate: 0 to below 100%.", "Lãi suất từ 0 đến dưới 100%.");
      }
      if (number !== null && !(number > 0)) {
        context.fail("Parts per year must be positive.", "Số chi tiết mỗi năm phải là số dương.");
      }
      if (!rowsOfResult.length || rowsOfResult.length > 40) {
        context.fail("Needs 1 to 40 cost items.", "Cần 1 đến 40 khoản chi.");
      }
      rowsOfResult.forEach((item) => {
        const text = item.w.toLowerCase();
        item.t = /^(một lần|1 lần|once|one|ban đầu|initial)/.test(text)
          ? 0
          : /(năm|year|annual)/.test(text)
            ? 1
            : /^(cuối|end|thu hồi|residual)/.test(text)
              ? 2
              : -1;
        if (item.t < 0) {
          context.fail(
            `Data row ${item.row}: write "once", "year" or "end" in the When column.`,
            `Dòng dữ liệu ${item.row}: cột lúc chi phải là "một lần", "mỗi năm" hoặc "cuối kỳ".`,
          );
        }
      });
      const annuityFactor = (rounded) => (ratio ? (1 - (1 + ratio) ** -rounded) / ratio : rounded);
      const costAfter = (id, item) =>
        sum(rowsOfResult.filter((item) => item.t === 0).map((row) => row[id])) +
        annuityFactor(item) * sum(rowsOfResult.filter((item) => item.t === 1).map((row) => row[id]));
      const records = mapped.map((id) => ({
        id,
        n: context.head[context.v[id]],
        once: sum(rowsOfResult.filter((item) => item.t === 0).map((row) => row[id])),
        year: sum(rowsOfResult.filter((item) => item.t === 1).map((row) => row[id])),
        end: sum(rowsOfResult.filter((item) => item.t === 2).map((row) => row[id])) / (1 + ratio) ** rounded,
      }));
      records.forEach((record) => {
        record.run = record.year * annuityFactor(rounded);
        record.all = record.once + record.run + record.end;
      });
      if (records.some((record) => !(record.all > 0))) {
        context.fail(
          "A total cost is zero or negative: check the signs (only income at the end is negative).",
          "Có tổng chi phí bằng 0 hoặc âm: kiểm lại dấu (chỉ tiền thu hồi cuối kỳ mới ghi số âm).",
        );
      }
      const sorted2 = records.slice().sort((first, second) => first.all - second.all);
      const first2 = sorted2[0];
      const sortedEntry = sorted2[1];
      const difference = sortedEntry.all / first2.all - 1;
      const first3 = records.slice().sort((first, second) => first.once - second.once)[0];
      const condition2 = difference < 0.05;
      const maximum = Math.max(...records.map((record) => record.all));
      const minimumFractionDigits = maximum >= 1000 ? 0 : maximum >= 10 ? 1 : 2;
      const formatMoney = (value) =>
        value
          .toLocaleString("en-US", {
            minimumFractionDigits,
            maximumFractionDigits: minimumFractionDigits,
          })
          .replace(/,/g, " ");
      const condition =
        (first3 !== first2 &&
          Array.from(
            {
              length: rounded,
            },
            (item, index) => index + 1,
          ).find((item) => costAfter(first2.id, item) < costAfter(first3.id, item))) ||
        null;
      const level = condition2 ? "warn" : "ok";
      const report = sheet(context, 1300);
      const shortText = (text, limit) =>
        String(text).length > limit ? String(text).slice(0, limit - 1) + "…" : String(text);
      let top = report.header(
        context.title || say("TOTAL COST OF OWNERSHIP", "TỔNG CHI PHÍ SỞ HỮU (TCO)"),
        `${records.length} ${say("suppliers", "nhà thầu")} · ${rounded} ${say("years", "năm")} · ${+(ratio * 100).toFixed(2)}%${text ? " · " + text : ""}`,
        {
          level,
          text: condition2
            ? say("ALMOST EQUAL", "GẦN NHƯ NGANG NHAU")
            : `${shortText(first2.n, 16)}: ${say("LOWEST", "THẤP NHẤT")}`,
        },
        [
          [say("Machine / project", "Máy / dự án"), context.v.mc],
          [say("Unit", "Đơn vị"), text],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [say("Lowest total", "Tổng thấp nhất"), formatMoney(first2.all), shortText(first2.n, 22), "ok"],
        [
          say("Next one", "Đứng thứ hai"),
          `+${(difference * 100).toFixed(1)}%`,
          `${shortText(sortedEntry.n, 14)} · ${formatMoney(sortedEntry.all)}`,
          condition2 ? "warn" : "",
        ],
        [
          say("Lowest purchase price", "Giá mua thấp nhất"),
          formatMoney(first3.once),
          shortText(first3.n, 22),
          "",
        ],
        [
          say("Extra price paid back", "Bù lại giá mua sau"),
          first3 === first2 ? "—" : condition ? `${condition} ${say("yr", "năm")}` : "—",
          first3 === first2
            ? say("also the cheapest to buy", "giá mua cũng thấp nhất")
            : `${shortText(first2.n, 10)} / ${shortText(first3.n, 10)}`,
          "",
        ],
        [
          say("Cost per part", "Chi phí mỗi chi tiết"),
          number ? (first2.all / (number * annuityFactor(rounded))).toPrecision(3) : "—",
          number ? shortText(first2.n, 22) : say("enter parts per year", "nhập số chi tiết mỗi năm"),
          "",
        ],
      ]);
      report.panel(
        0.016,
        0.5,
        top,
        top + 290,
        say("What the money is spent on", "Tiền chi vào đâu"),
        say("number on the bar: total after end value", "số trên cột: tổng đã trừ thu hồi"),
      );
      report.panel(
        0.512,
        0.984,
        top,
        top + 290,
        say("Total cost by year", "Chi phí cộng dồn theo năm"),
        say("without income at the end", "chưa trừ tiền thu hồi cuối kỳ"),
      );
      const axis = report.axis(
        0.075,
        0.49,
        top + 62,
        top + 256,
        {
          range: [-0.6, records.length - 0.4],
          tickvals: records.map((record, index) => index),
          ticktext: records.map((record) => context.safe(shortText(record.n, 14))),
        },
        {
          rangemode: "tozero",
          nticks: 6,
        },
      );
      [
        ["once", NAVY, say("purchase", "mua ban đầu")],
        ["run", "#9AC8EC", say("running", "vận hành")],
      ].forEach(([position, color, text], index) => {
        report.put(axis, {
          type: "bar",
          x: records.map((record, index) => index),
          y: records.map((record) => record[position]),
          base: records.map((record) => (index ? record.once : 0)),
          width: 0.55,
          marker: {
            color: rgba(color, 0.88),
          },
          hovertemplate: `${text}: %{y}<extra></extra>`,
        });
        report.say(0.075 + index * 0.13, top + 46, "■ " + text, {
          size: 11,
          color,
          bold: true,
        });
      });
      records.forEach((record, index) =>
        report.mark(axis, index, record.once + record.run, formatMoney(record.all), {
          v: "bottom",
          size: 13,
          color: record === first2 ? ok : INK,
        }),
      );
      const axis2 = report.axis(
        0.57,
        0.955,
        top + 62,
        top + 256,
        {
          range: [0, rounded * 1.04],
          nticks: Math.min(8, rounded + 1),
        },
        {
          rangemode: "tozero",
          nticks: 6,
        },
      );
      const items2 = [BLUE, "#A0745C", "#12687A", "#AC6D9A", GREY];
      records.forEach((record, index) => {
        const x = Array.from(
          {
            length: rounded + 1,
          },
          (item, index) => index,
        );
        report.put(axis2, {
          type: "scatter",
          mode: "lines+markers",
          x,
          y: x.map((item) => costAfter(record.id, item)),
          line: {
            color: items2[index],
            width: 2.2,
          },
          marker: {
            size: 5,
          },
          name: record.n,
        });
        report.say(
          0.57 + index * (0.4 / records.length),
          top + 46,
          "■ " + shortText(record.n, Math.floor(52 / records.length)),
          {
            size: 11,
            color: items2[index],
            bold: true,
          },
        );
      });
      top += 302;
      const sorted = rowsOfResult
        .map((item) => {
          const annuityFactorResult =
            item.t === 0 ? 1 : item.t === 1 ? annuityFactor(rounded) : (1 + ratio) ** -rounded;
          const products = mapped.map((entry) => item[entry] * annuityFactorResult);
          return {
            q: item,
            v: products,
            d: Math.max(...products) - Math.min(...products),
          };
        })
        .sort((first, second) => second.d - first.d);
      const rowHeightAt = (value) => 0.974 - (mapped.length - 1 - value) * (0.52 / mapped.length);
      const items3 = [say("once", "một lần"), say("each year", "mỗi năm"), say("at the end", "cuối kỳ")];
      top = report.table(
        top,
        [
          [say("Item (biggest difference first)", "Khoản chi (chênh nhiều nhất trước)"), 0.026],
          [say("When", "Lúc chi"), 0.35],
          ...records.map((record, index) => [shortText(record.n, 14), rowHeightAt(index), "right"]),
        ],
        [
          ...sorted
            .slice(0, 14)
            .map((item) => [
              [shortText(item.q.k, 40), null, true],
              items3[item.q.t],
              ...item.v.map((input) => formatMoney(input)),
            ]),
          [
            [say("Total", "Cộng"), null, true],
            "",
            ...records.map((record) => [formatMoney(record.all), record === first2 ? ok : INK, true]),
          ],
        ],
        23,
      );
      if (sorted.length > 14) {
        report.say(
          0.026,
          top - 2,
          `… ${sorted.length - 14} ${say("more items, included in the total", "khoản nữa, đã tính trong tổng")}`,
          {
            size: 11,
            color: MUTED,
          },
        );
        top += 12;
      }
      const list = [];
      [
        [Math.max(1, Math.round(rounded / 2)), ratio],
        [rounded * 2 > 40 ? 40 : rounded * 2, ratio],
      ].forEach(([part]) => {
        const first4 = records
          .slice()
          .sort((first, second) => costAfter(first.id, part) - costAfter(second.id, part))[0];
        if (first4 !== first2) {
          list.push([part, first4.n]);
        }
      });
      const items = [
        condition2
          ? say(
              `${first2.n} and ${sortedEntry.n} differ by only ${(difference * 100).toFixed(1)}%, less than the uncertainty of these estimates: decide on quality, service and delivery.`,
              `${first2.n} và ${sortedEntry.n} chỉ chênh ${(difference * 100).toFixed(1)}%, nhỏ hơn sai số của các con số ước tính: hãy quyết định theo chất lượng, dịch vụ, tiến độ.`,
            )
          : say(
              `${first2.n} costs least over ${rounded} years, ${formatMoney(sortedEntry.all - first2.all)} below ${sortedEntry.n}.`,
              `${first2.n} tốn ít nhất trong ${rounded} năm, thấp hơn ${sortedEntry.n} ${formatMoney(sortedEntry.all - first2.all)}.`,
            ),
      ];
      if (first3 !== first2) {
        items.push(
          say(
            `${first3.n} is cheapest to buy but not to own. The dearer price of ${first2.n} is paid back ${condition ? `in year ${condition}` : "only through the value at the end"}.`,
            `${first3.n} có giá mua thấp nhất nhưng không rẻ nhất khi dùng. Phần giá mua cao hơn của ${first2.n} được bù lại ${condition ? `ở năm thứ ${condition}` : "chỉ nhờ tiền thu hồi cuối kỳ"}.`,
          ),
        );
      }
      items.push(
        say(
          `Largest difference: "${sorted[0].q.k}". Ask the suppliers to guarantee this figure in the contract.`,
          `Khoản chênh nhiều nhất: "${sorted[0].q.k}". Yêu cầu nhà thầu cam kết con số này trong hợp đồng.`,
        ),
      );
      list.forEach(([value, amount]) =>
        items.push(
          say(
            `With ${value} years of use, ${amount} would be lowest: agree on the years first.`,
            `Nếu dùng ${value} năm thì ${amount} lại thấp nhất: thống nhất số năm sử dụng trước.`,
          ),
        ),
      );
      records.forEach((record) =>
        context.stat(
          `${record.n}: once / running / total`,
          `${record.n}: ban đầu / vận hành / tổng`,
          `${formatMoney(record.once)} / ${formatMoney(record.run)} / ${formatMoney(record.all)}`,
        ),
      );
      context.note(
        "Yearly costs are counted at the end of each year. Prices are assumed constant. Cost per part discounts the parts as well as the money.",
        "Chi phí hằng năm tính vào cuối mỗi năm. Giả định giá không đổi. Chi phí mỗi chi tiết: cả tiền và số chi tiết đều chiết khấu.",
      );
      return close(
        context,
        report,
        top,
        say,
        items,
        level,
        say("Total cost of ownership", "Tổng chi phí sở hữu"),
        [
          `names, once, run = ${toPython(records.map((record) => record.n))}, ${toPython(records.map((record) => record.once))}, ${toPython(records.map((record) => record.run))}`,
          'fig, ax = plt.subplots(figsize=(8, 5)); ax.bar(names, once, label="purchase"); ax.bar(names, run, bottom=once, label="running"); ax.legend()',
        ],
      );
    },
  });
})();
