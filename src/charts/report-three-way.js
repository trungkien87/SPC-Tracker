/* Three-way control chart. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text } = Extra;
  const sheetKit = Extra.sheetKit;
  const {
    sheet,
    HEAD,
    LANG,
    speak,
    today,
    spec,
    span,
    places,
    two,
    rgba,
    sum,
    mean,
    sd: callback,
    conclude,
    trust,
    judge,
  } = sheetKit;
  const { NAVY, BLUE, TEAL, GREY, OK: ok, BAD, WARN } = sheetKit.C;
  const toPython = Extra.py;
  const unique = (values) => [...new Set(values)];
  Extra.add("threeway", {
    group: "spc",
    name: [
      "Three-way control chart (several positions per sample)",
      "Biểu đồ kiểm soát three-way (nhiều vị trí mỗi lần lấy mẫu)",
    ],
    fn: "three-way between within i-mr-s control chart cavity position khoang khuon vi tri",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thời gian)", {
        pick: 2,
      }),
      col(
        "b",
        "Sample number column, optional (replaces the size)",
        "Cột số lần lấy mẫu, tuỳ chọn (thay cho số lượng)",
        {
          optional: true,
          any: true,
          id_ok: true,
          quiet: true,
        },
      ),
      num("n", "Values per sample", "Số đo trong một lần lấy mẫu", 5),
      col("q", "Position / cavity column, optional", "Cột vị trí / khoang khuôn, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("lsl", "LSL, optional", "LSL, tuỳ chọn", ""),
      text("usl", "USL, optional", "USL, tuỳ chọn", ""),
      ...HEAD,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const measurementValues = context.num(context.v.c);
      const rounded = Math.round(context.n("n"));
      const sampleNumberLabels = context.v.b >= 0 ? context.text(context.v.b) : null;
      const positionLabels = context.v.q >= 0 ? context.text(context.v.q) : null;
      const readLimit = (index) => {
        if (!String(context.v[index] ?? "").trim()) {
          return null;
        }
        const number = context.n(index);
        if (!Number.isFinite(number)) {
          context.fail("LSL / USL must be numbers.", "LSL / USL phải là số.");
        }
        return number;
      };
      const settings = {
        lsl: readLimit("lsl"),
        usl: readLimit("usl"),
        tl: String(context.v.lsl ?? "").trim(),
        tu: String(context.v.usl ?? "").trim(),
      };
      const condition2 = settings.lsl !== null || settings.usl !== null;
      if (settings.lsl !== null && settings.usl !== null && settings.lsl >= settings.usl) {
        context.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      if (
        (sampleNumberLabels && context.v.b === context.v.c) ||
        (positionLabels && (context.v.q === context.v.c || context.v.q === context.v.b))
      ) {
        context.fail(
          "Measurement, sample and position must be different columns.",
          "Cột số đo, lần lấy mẫu và vị trí phải khác nhau.",
        );
      }
      if (!sampleNumberLabels && (!(rounded >= 2) || !(rounded <= 50))) {
        context.fail("Values per sample must be 2 to 50.", "Số đo trong một lần lấy mẫu phải từ 2 đến 50.");
      }
      const records2 = sampleNumberLabels
        ? unique(
            sampleNumberLabels.filter(
              (sampleNumberLabel, index) => sampleNumberLabel && measurementValues[index] !== null,
            ),
          ).map((name) => ({
            name,
            id: measurementValues
              .map((measurementValue, index) => index)
              .filter((index) => sampleNumberLabels[index] === name && measurementValues[index] !== null),
          }))
        : Array.from(
            {
              length: Math.floor(measurementValues.length / rounded),
            },
            (item, index) => ({
              name: String(index + 1),
              id: Array.from(
                {
                  length: rounded,
                },
                (item, position) => index * rounded + position,
              ).filter((item) => measurementValues[item] !== null),
            }),
          );
      const map = new Map();
      records2.forEach((record) => map.set(record.id.length, (map.get(record.id.length) || 0) + 1));
      const firstItem = sampleNumberLabels
        ? [...map].sort((first, second) => second[1] - first[1] || second[0] - first[0])[0]?.[0]
        : rounded;
      const records = records2
        .filter((record) => record.id.length === firstItem)
        .map((validRecord) => ({
          name: validRecord.name,
          id: validRecord.id,
          v: validRecord.id.map((item) => measurementValues[item]),
        }));
      const recordCount = records.length;
      const difference = records2.length - recordCount;
      if (!(firstItem >= 2) || !(firstItem <= 50)) {
        context.fail("Each sample needs 2 to 50 values.", "Mỗi lần lấy mẫu cần từ 2 đến 50 số đo.");
      }
      if (recordCount < 8) {
        context.fail(
          `Needs at least 8 complete samples; found ${recordCount}.`,
          `Cần ít nhất 8 lần lấy mẫu đủ số đo; đang có ${recordCount}.`,
        );
      }
      if (recordCount > 200) {
        context.fail("At most 200 samples.", "Tối đa 200 lần lấy mẫu.");
      }
      if (difference) {
        context.note(
          `${difference} sample(s) without exactly ${firstItem} values were left out.`,
          `Đã bỏ ${difference} lần lấy mẫu không có đúng ${firstItem} số đo.`,
        );
      }
      const lines = records.flatMap((record) => record.v);
      const averages = records.map((record) => mean(record.v));
      const callbackResults = records.map((record) => callback(record.v));
      const magnitudes = averages.map((average, index) =>
        index ? Math.abs(average - averages[index - 1]) : null,
      );
      const partAverage = mean(magnitudes.slice(1));
      const average = mean(averages);
      const recordCountProduct = recordCount * (firstItem - 1);
      const between =
        Math.sqrt(
          sum(callbackResults.map((callbackResult) => callbackResult * callbackResult)) / recordCount,
        ) / Spc.c4(recordCountProduct + 1);
      const ratio = partAverage / 1.128;
      if (!(between > 0) || !(ratio > 0)) {
        context.fail(
          "The values do not vary inside or between the samples.",
          "Số đo không thay đổi trong một lần hoặc giữa các lần lấy mẫu.",
        );
      }
      const maximumRoot = Math.sqrt(Math.max(0, ratio * ratio - (between * between) / firstItem));
      const root = Math.sqrt(maximumRoot * maximumRoot + between * between);
      const _ = (maximumRoot * 100 * maximumRoot) / (root * root);
      const mean2 = ratio * 3;
      const averageProduct = partAverage * 3.267;
      const value2 = Spc.c4(firstItem);
      const product = value2 * between;
      const total = product + between * 3 * Math.sqrt(1 - value2 * value2);
      const maximum = Math.max(0, product - between * 3 * Math.sqrt(1 - value2 * value2));
      const ratio2 = (between * 3) / Math.sqrt(firstItem);
      const violations = Spc.checkRules(averages, average, ratio, "nelson");
      const pointsWithRule = (value) =>
        violations
          .filter((violation) => violation.rules.includes(value))
          .map((validViolation) => validViolation.i);
      const pointsWithRuleResult2 = pointsWithRule(1);
      const pointsWithRuleResult3 = pointsWithRule(2);
      const pointsWithRuleResult = pointsWithRule(3);
      const validIndexes = magnitudes
        .map((magnitude, index) => (magnitude !== null && magnitude > averageProduct ? index : -1))
        .filter((index) => index >= 0);
      const validIndexes2 = callbackResults
        .map((callbackResult, index) => (callbackResult > total ? index : -1))
        .filter((index) => index >= 0);
      const validAverageCount = averages.filter((average2) => Math.abs(average2 - average) > ratio2).length;
      const ratio3 =
        (firstItem * sum(averages.map((average2) => (average2 - average) ** 2))) /
        (recordCount - 1) /
        (sum(callbackResults.map((callbackResult) => callbackResult * callbackResult)) / recordCount);
      const pValue = Extra.stats.util.fTail(ratio3, recordCount - 1, recordCountProduct);
      const pValueCondition = pValue < 0.01;
      const recordCountCondition = recordCount < 20;
      const validRecords = records.filter((record) =>
        record.v.some(
          (input) =>
            (settings.lsl !== null && input < settings.lsl) ||
            (settings.usl !== null && input > settings.usl),
        ),
      );
      const validFlattenedCount = lines.filter(
        (value) =>
          (settings.lsl !== null && value < settings.lsl) || (settings.usl !== null && value > settings.usl),
      ).length;
      const indicesResult = condition2
        ? Extra.cap.indices(mean(lines), root, settings.lsl, settings.usl)
        : null;
      const uniquePositionLabels = positionLabels
        ? unique(
            lines.map(
              (item, index) => positionLabels[records[Math.floor(index / firstItem)].id[index % firstItem]],
            ),
          )
        : [];
      if (positionLabels && uniquePositionLabels.length > 24) {
        context.fail("At most 24 positions.", "Tối đa 24 vị trí.");
      }
      const condition3 =
        positionLabels &&
        uniquePositionLabels.length === firstItem &&
        uniquePositionLabels.length > 1 &&
        records.every((record) => new Set(record.id.map((item) => positionLabels[item])).size === firstItem);
      const flatteneds = uniquePositionLabels.map((value) =>
        records.flatMap((record, index) =>
          record.id
            .map((item, position) =>
              positionLabels[item] === value ? record.v[position] - averages[index] : null,
            )
            .filter((difference) => difference !== null),
        ),
      );
      const mapped = flatteneds.map(mean);
      let value = null;
      if (condition3) {
        const recordCountProduct = recordCount * sum(mapped.map((value) => value * value));
        const total = sum(
          flatteneds.flatMap((lines2, index) => lines2.map((value) => (value - mapped[index]) ** 2)),
        );
        const product = (recordCount - 1) * (firstItem - 1);
        value =
          total > 0
            ? Extra.stats.util.fTail(
                recordCountProduct / (firstItem - 1) / (total / product),
                firstItem - 1,
                product,
              )
            : 0;
      }
      if (positionLabels && !condition3) {
        context.note(
          "The position effect is shown but not tested: every sample must hold every position exactly once.",
          "Chỉ vẽ ảnh hưởng của vị trí, không kiểm định: mỗi lần lấy mẫu phải có đủ mọi vị trí, mỗi vị trí một số đo.",
        );
      }
      const condition = value !== null && value < 0.01;
      const position = mapped.indexOf(Math.max(...mapped));
      const minimumPosition = mapped.indexOf(Math.min(...mapped));
      const placesResult = places(lines);
      const formatValue = (value, digits = placesResult + 1) => value.toFixed(digits);
      const subgroupNames = (part) =>
        unique(part)
          .sort((first, second) => first - second)
          .slice(0, 6)
          .map((item) => records[item].name)
          .join(", ") + (unique(part).length > 6 ? "…" : "");
      const uniqueItems = unique([...pointsWithRuleResult2, ...pointsWithRuleResult3]);
      const uniqueItems2 = unique([...uniqueItems, ...validIndexes, ...validIndexes2]);
      const formatP = (pValue) => (pValue < 0.001 ? "< 0.001" : "= " + pValue.toFixed(3));
      const level = validFlattenedCount
        ? "bad"
        : uniqueItems2.length || recordCountCondition || pointsWithRuleResult.length || condition
          ? "warn"
          : "ok";
      const report = sheet(context, 1800);
      let top = report.header(
        context.title || say("THREE-WAY CONTROL CHART", "BIỂU ĐỒ KIỂM SOÁT THREE-WAY"),
        `${recordCount} ${say("samples", "lần lấy mẫu")} × ${firstItem} ${say("values", "số đo")}`,
        {
          level,
          text: validFlattenedCount
            ? say("PARTS OUT OF SPEC", "CÓ HÀNG NGOÀI DUNG SAI")
            : uniqueItems2.length
              ? say("NOT STABLE YET", "CHƯA ỔN ĐỊNH")
              : condition
                ? say("POSITIONS DIFFER", "VỊ TRÍ LỆCH NHAU")
                : recordCountCondition || pointsWithRuleResult.length
                  ? say("LOOK CLOSER", "CẦN THEO DÕI THÊM")
                  : say("STABLE", "ỔN ĐỊNH"),
        },
        [
          [say("Part", "Chi tiết"), context.v.part],
          [say("Characteristic", "Đặc tính"), context.head[context.v.c]],
          [say("Specification", "Giới hạn kỹ thuật"), condition2 ? spec(settings) : ""],
          [say("Machine / line", "Máy / dây chuyền"), context.v.mc],
          [say("Measuring device", "Thiết bị đo"), context.v.gauge],
          [
            say("Position", "Vị trí"),
            positionLabels ? `${context.head[context.v.q]} (${uniquePositionLabels.length})` : "",
          ],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      top = report.tiles(top, [
        [
          say("Signals: mean", "Bất thường: trung bình"),
          String(uniqueItems.length),
          `/ ${recordCount} ${say("samples", "lần")}`,
          uniqueItems.length ? "warn" : "ok",
        ],
        [
          say("Signals: between", "Bất thường: giữa các lần"),
          String(validIndexes.length),
          say("jumps between samples", "bước nhảy giữa hai lần"),
          validIndexes.length ? "warn" : "ok",
        ],
        [
          say("Signals: within", "Bất thường: trong một lần"),
          String(validIndexes2.length),
          say("spread inside a sample", "phân tán trong một lần"),
          validIndexes2.length ? "warn" : "ok",
        ],
        [
          say("Variation between samples", "Biến động giữa các lần"),
          `${_.toFixed(0)}%`,
          say("of the total variance", "của phương sai tổng"),
          "",
        ],
        [
          say("An X̄ chart would alarm", "Nếu dùng X̄ thường sẽ báo"),
          String(validAverageCount),
          `/ ${recordCount} ${say("samples", "lần")}`,
          "",
        ],
        ...(indicesResult
          ? [
              [
                say("Cpk (between + within)", "Cpk (giữa + trong)"),
                two(indicesResult.k),
                validFlattenedCount
                  ? `${validFlattenedCount} ${say("values out of spec", "số đo ngoài")}`
                  : uniqueItems2.length
                    ? say("not stable: for reference", "chưa ổn định: tham khảo")
                    : say("no value out of spec", "không số đo nào ngoài"),
                validFlattenedCount ? "bad" : uniqueItems2.length ? "warn" : "",
              ],
            ]
          : []),
      ]);
      const validItems = [
        uniqueItems.length
          ? say(
              `the mean gives a signal at sample ${subgroupNames(uniqueItems)}`,
              `trung bình bất thường ở lần ${subgroupNames(uniqueItems)}`,
            )
          : "",
        validIndexes.length
          ? say(
              `a jump arrives at sample ${subgroupNames(validIndexes)}`,
              `có bước nhảy khi sang lần ${subgroupNames(validIndexes)}`,
            )
          : "",
        validIndexes2.length
          ? say(
              `the spread inside sample ${subgroupNames(validIndexes2)} is too large`,
              `phân tán trong lần ${subgroupNames(validIndexes2)} quá lớn`,
            )
          : "",
      ].filter(Boolean);
      top = conclude(
        report,
        top,
        say,
        level,
        (validFlattenedCount
          ? say(
              `${validFlattenedCount} value(s) are out of spec: hold those parts first. `,
              `Có ${validFlattenedCount} số đo ngoài dung sai: giữ lại các chi tiết đó trước. `,
            )
          : "") +
          (validItems.length
            ? say(
                `The process is not stable: ${validItems.join("; ")}.`,
                `Quá trình chưa ổn định: ${validItems.join("; ")}.`,
              )
            : pointsWithRuleResult.length
              ? say(
                  `No point is beyond the limits, but the mean may be drifting up to sample ${subgroupNames(pointsWithRuleResult.slice(-1))}.`,
                  `Không điểm nào vượt giới hạn, nhưng trung bình có thể đang trôi, tới lần ${subgroupNames(pointsWithRuleResult.slice(-1))}.`,
                )
              : say(
                  "Mean, difference between samples and spread inside a sample show no signal.",
                  "Trung bình, chênh giữa các lần và phân tán trong một lần đều không có bất thường.",
                )) +
          (recordCountCondition
            ? say(
                ` Only ${recordCount} samples, so the limits are provisional.`,
                ` Mới có ${recordCount} lần lấy mẫu nên giới hạn chỉ là tạm tính.`,
              )
            : "") +
          (condition
            ? say(
                ` Positions differ: ${uniquePositionLabels[position]} is ${formatValue(mapped[position] - mapped[minimumPosition])} above ${uniquePositionLabels[minimumPosition]}.`,
                ` Các vị trí khác nhau: ${uniquePositionLabels[position]} cao hơn ${uniquePositionLabels[minimumPosition]} ${formatValue(mapped[position] - mapped[minimumPosition])}.`,
              )
            : ""),
      );
      top = trust(report, top, say, say("Is this the right chart?", "Dùng biểu đồ này có hợp không?"), [
        [
          say("Amount of data", "Lượng dữ liệu"),
          `${recordCount} ${say("samples", "lần")} × ${firstItem}`,
          say("20 to 25 samples or more", "từ 20 đến 25 lần trở lên"),
          recordCountCondition ? judge("warn", say("little", "còn ít")) : judge("ok", say("met", "đạt")),
        ],
        [
          say("Samples really differ", "Các lần khác nhau thật"),
          `F = ${ratio3.toFixed(1)}, p ${formatP(pValue)}`,
          say("p < 0.01, otherwise X̄–s is enough", "p < 0,01; nếu không thì X̄–s là đủ"),
          pValueCondition
            ? judge("ok", say("three-way fits", "hợp three-way"))
            : judge("none", say("X̄–s is enough", "X̄–s là đủ")),
        ],
        [
          say("Positions alike", "Các vị trí giống nhau"),
          value === null
            ? positionLabels
              ? say("not tested", "không kiểm định")
              : say("no position column", "chưa có cột vị trí")
            : `p ${formatP(value)}`,
          "p ≥ 0.01",
          value === null
            ? judge("none", say("not checked", "chưa kiểm"))
            : condition
              ? judge("warn", say("they differ", "có khác nhau"))
              : judge("ok", say("met", "đạt")),
        ],
      ]);
      const totals = averages.map((average, index) => index + 1);
      const drawChartPanel = (amount, sayResult, value3, y, average, value2, value, item, callback) => {
        report.panel(0.016, 0.984, top, top + amount, sayResult, value3);
        const items = [...y.filter((value) => value !== null), value2, ...(value === null ? [] : [value])];
        const product = (Math.max(...items) - Math.min(...items)) * 0.12 || 1;
        const axis = report.axis(
          0.078,
          0.905,
          top + 34,
          top + amount - 24,
          {
            range: [0.4, recordCount + 0.6],
            nticks: 12,
          },
          {
            range: [callback ? Math.min(...items) - product : 0, Math.max(...items) + product],
            nticks: 5,
            tickformat: `.${Math.max(1, placesResult)}f`,
          },
        );
        if (callback) {
          callback(axis);
        }
        [
          [value2, "UCL", NAVY],
          [average, "CL", NAVY],
          ...(value === null || (!callback && value === 0) ? [] : [[value, "LCL", NAVY]]),
        ].forEach(([part, value, color]) => {
          report.seg(axis, 0, 1, part, part, color, {
            px: true,
            dash: value === "CL" ? "solid" : "dash",
          });
          report.mark(axis, 1, part, `${value} ${formatValue(part)}`, {
            px: true,
            at: "left",
            dx: 4,
            color,
            size: 10,
          });
        });
        report.put(axis, {
          type: "scatter",
          mode: "lines+markers",
          x: totals,
          y,
          customdata: records.map((record) => record.name),
          hovertemplate: "%{customdata}: %{y}<extra></extra>",
          line: {
            color: rgba(BLUE, 0.7),
            width: 1.3,
          },
          marker: {
            size: y.map((entry, index) => (item.includes(index) ? 9 : recordCount > 80 ? 4 : 6)),
            color: y.map((entry, index) => (item.includes(index) ? BAD : BLUE)),
          },
        });
        top += amount + 12;
      };
      drawChartPanel(
        226,
        say("1. Sample means", "1. Trung bình từng lần lấy mẫu"),
        say("grey band = limits an X̄ chart would use", "dải xám = giới hạn nếu dùng biểu đồ X̄ thường"),
        averages,
        average,
        average + mean2,
        average - mean2,
        uniqueItems,
        (value) =>
          report.area(value, 0, 1, average - ratio2, average + ratio2, "rgba(102,102,102,0.14)", {
            px: true,
          }),
      );
      drawChartPanel(
        166,
        say(
          "2. Between samples: step from the previous one (MR)",
          "2. Giữa các lần: chênh so với lần trước (MR)",
        ),
        "UCL = 3.267·MR̄",
        magnitudes,
        partAverage,
        averageProduct,
        null,
        validIndexes,
      );
      drawChartPanel(
        166,
        say("3. Within a sample: standard deviation (s)", "3. Trong một lần: độ lệch chuẩn (s)"),
        "",
        callbackResults,
        product,
        total,
        maximum,
        validIndexes2,
      );
      if (positionLabels) {
        report.panel(
          0.016,
          0.984,
          top,
          top + 200,
          say(
            "Difference from the sample mean, by position",
            "Chênh so với trung bình của lần đó, theo vị trí",
          ),
          say("dot = one value, bar = mean", "chấm = một số đo, vạch = trung bình"),
        );
        const axis = report.axis(
          0.078,
          0.972,
          top + 34,
          top + 174,
          {
            range: [-0.6, uniquePositionLabels.length - 0.4],
            tickvals: uniquePositionLabels.map((item, index) => index),
            ticktext: uniquePositionLabels.map((item) =>
              context.safe(
                ((item, value) =>
                  String(item).length > value ? String(item).slice(0, value - 1) + "…" : String(item))(
                  item,
                  uniquePositionLabels.length > 12 ? 5 : 12,
                ),
              ),
            ),
          },
          {
            nticks: 5,
            tickformat: `.${Math.max(1, placesResult)}f`,
          },
        );
        report.seg(axis, 0, 1, 0, 0, GREY, {
          px: true,
        });
        flatteneds.forEach((lines2, index) => {
          report.put(axis, {
            type: "scatter",
            mode: "markers",
            x: lines2.map(
              (item, position) =>
                index - 0.22 + ((((position * 7) % lines2.length) + 0.5) * 0.44) / lines2.length,
            ),
            y: lines2,
            marker: {
              size: 4,
              color: rgba(TEAL, 0.45),
            },
            hoverinfo: "y",
          });
          report.put(axis, {
            type: "scatter",
            mode: "lines",
            x: [index - 0.3, index + 0.3],
            y: [mapped[index], mapped[index]],
            line: {
              color: !condition || (index !== position && index !== minimumPosition) ? NAVY : BAD,
              width: 3,
            },
          });
          report.mark(
            axis,
            index + 0.31,
            mapped[index],
            `${mapped[index] >= 0 ? "+" : "−"}${formatValue(Math.abs(mapped[index]))}`,
            {
              at: "left",
              size: 10,
              color: NAVY,
            },
          );
        });
        top += 212;
      }
      const text = "right";
      const componentRow = (sayResult, root2, sayResult2) => [
        [sayResult, null, true],
        formatValue(root2, placesResult + 2),
        `${((root2 * 100 * root2) / (root * root)).toFixed(0)}%`,
        sayResult2,
      ];
      top = report.table(
        top,
        [
          [say("Source of variation", "Nguồn biến động"), 0.026],
          ["σ", 0.4, text],
          [say("Share of variance", "Tỉ trọng phương sai"), 0.58, text],
          [say("Where to look", "Tìm ở đâu"), 0.62],
        ],
        [
          componentRow(
            say("Between samples", "Giữa các lần lấy mẫu"),
            maximumRoot,
            say("time, batch, set-up, temperature, tool", "thời gian, lô, set-up, nhiệt độ, dao"),
          ),
          componentRow(
            say("Within a sample", "Trong một lần lấy mẫu"),
            between,
            say("position, cavity, fixture, measuring", "vị trí, khoang, đồ gá, phép đo"),
          ),
          componentRow(
            say("Together", "Gộp lại"),
            root,
            indicesResult ? `Cpk = ${two(indicesResult.k)}` : "",
          ),
        ],
      );
      const list = [];
      if (validFlattenedCount) {
        list.push(
          say(
            `${validFlattenedCount} value(s) out of spec in sample ${validRecords
              .slice(0, 6)
              .map((item) => item.name)
              .join(", ")}: hold those parts and sort the production around them.`,
            `${validFlattenedCount} số đo ngoài dung sai ở lần ${validRecords
              .slice(0, 6)
              .map((item) => item.name)
              .join(", ")}: giữ lại các chi tiết đó và lọc hàng làm quanh thời điểm ấy.`,
          ),
        );
      }
      if (uniqueItems.length || validIndexes.length) {
        list.push(
          say(
            `Sample ${subgroupNames([...uniqueItems, ...validIndexes])}: look for something that changed over time (batch, set-up, tool, temperature, shift).`,
            `Lần ${subgroupNames([...uniqueItems, ...validIndexes])}: tìm thứ thay đổi theo thời gian (lô, set-up, dao, nhiệt độ, ca).`,
          ),
        );
      }
      if (validIndexes2.length) {
        list.push(
          say(
            `Sample ${subgroupNames(validIndexes2)}: look inside the sample (one position, clamping, a wrong reading). Measure again first.`,
            `Lần ${subgroupNames(validIndexes2)}: tìm nguyên nhân bên trong lần đó (một vị trí, kẹp phôi, đọc nhầm). Đo lại trước.`,
          ),
        );
      }
      if (condition) {
        list.push(
          say(
            `${uniquePositionLabels[position]} and ${uniquePositionLabels[minimumPosition]} differ by ${formatValue(mapped[position] - mapped[minimumPosition])} on average (p ${formatP(value)}): correct the position or cavity; adjusting the whole machine does not help.`,
            `${uniquePositionLabels[position]} và ${uniquePositionLabels[minimumPosition]} chênh trung bình ${formatValue(mapped[position] - mapped[minimumPosition])} (p ${formatP(value)}): sửa đúng vị trí hoặc khoang đó; chỉnh cả máy không giải quyết được.`,
          ),
        );
      }
      if (pValueCondition) {
        if (validAverageCount > uniqueItems.length) {
          list.push(
            say(
              `An ordinary X̄ chart would alarm at ${validAverageCount} of ${recordCount} samples because it ignores the normal difference between samples: use the limits of this chart.`,
              `Biểu đồ X̄ thường sẽ báo ở ${validAverageCount} / ${recordCount} lần, vì nó bỏ qua chênh lệch bình thường giữa các lần: hãy dùng giới hạn của biểu đồ này.`,
            ),
          );
        }
      } else {
        list.push(
          say(
            "The samples do not differ more than the values inside them: an ordinary X̄–s chart is enough and reacts faster.",
            "Các lần lấy mẫu không khác nhau nhiều hơn chênh lệch bên trong: dùng biểu đồ X̄–s thường là đủ và nhạy hơn.",
          ),
        );
      }
      if (recordCountCondition) {
        list.push(
          say(
            `Collect at least 20 to 25 samples (now ${recordCount}), then fix the limits.`,
            `Lấy đủ từ 20 đến 25 lần (hiện có ${recordCount}) rồi mới chốt giới hạn.`,
          ),
        );
      }
      if (level === "ok") {
        list.push(
          say(
            "Keep the current settings and continue with these limits.",
            "Giữ thông số hiện tại và tiếp tục dùng các giới hạn này.",
          ),
        );
      }
      if (uniqueItems2.length === 1) {
        context.note(
          "A single signal can be chance. Look for a cause before changing the process.",
          "Chỉ một tín hiệu thì có thể là ngẫu nhiên. Tìm nguyên nhân trước khi chỉnh quá trình.",
        );
      }
      context.stat(
        "Mean: CL / UCL / LCL",
        "Trung bình: CL / UCL / LCL",
        `${formatValue(average, placesResult + 2)} / ${formatValue(average + mean2, placesResult + 2)} / ${formatValue(average - mean2, placesResult + 2)}`,
      );
      context.stat(
        "MR: CL / UCL",
        "MR: CL / UCL",
        `${formatValue(partAverage, placesResult + 2)} / ${formatValue(averageProduct, placesResult + 2)}`,
      );
      context.stat(
        "s: CL / UCL / LCL",
        "s: CL / UCL / LCL",
        `${formatValue(product, placesResult + 2)} / ${formatValue(total, placesResult + 2)} / ${formatValue(maximum, placesResult + 2)}`,
      );
      context.stat(
        "σ between / within / together",
        "σ giữa / trong / gộp",
        `${formatValue(maximumRoot, placesResult + 3)} / ${formatValue(between, placesResult + 3)} / ${formatValue(root, placesResult + 3)}`,
      );
      if (indicesResult) {
        context.stat("Cpk (between + within)", "Cpk (giữa + trong)", indicesResult.k.toFixed(3));
      }
      top = report.actions(top, say("Suggested actions", "Đề xuất hành động"), list, level);
      top = report.sign(top, [
        say("Prepared", "Người lập"),
        say("Checked", "Kiểm tra"),
        say("Approved", "Phê duyệt"),
      ]);
      list.forEach((item, index) => context.stat(`Action ${index + 1}`, `Hành động ${index + 1}`, item));
      return report.done(top, `Three-way: ${context.head[context.v.c]}`, [
        `g = np.array(${toPython(records.map((record) => record.v))})`,
        "m, s = g.mean(axis=1), g.std(axis=1, ddof=1); mr = np.abs(np.diff(m))",
        "fig, ax = plt.subplots(3, 1, figsize=(10, 9), sharex=True); x = np.arange(1, len(m) + 1)",
        'ax[0].plot(x, m, "o-"); [ax[0].axhline(q, color="red", ls="--") for q in (m.mean() - 3 * mr.mean() / 1.128, m.mean() + 3 * mr.mean() / 1.128)]',
        'ax[1].plot(x[1:], mr, "o-"); ax[1].axhline(3.267 * mr.mean(), color="red", ls="--")',
        `ax[2].plot(x, s, "o-"); ax[2].axhline(${total}, color="red", ls="--")`,
        'ax[0].set_ylabel("mean"); ax[1].set_ylabel("MR"); ax[2].set_ylabel("s")',
      ]);
    },
  });
})();
