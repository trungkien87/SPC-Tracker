/* Example data by chart type (generated with a fixed seed). */
(function () {
  "use strict";

  const SPCExamples = window.SPCExamples;
  const createRandom = (seed2) => {
    let seed = seed2;
    const nextUniform = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return {
      u: nextUniform,
      z: () => Math.sqrt(Math.log(nextUniform()) * -2) * Math.cos(Math.PI * 2 * nextUniform()),
    };
  };
  const toTsv = (header, rows) => [header, ...rows].map((item) => item.join("\t")).join("\n");
  const toDecimals = (value, digits) => (Math.round(value * 10 ** digits) / 10 ** digits).toFixed(digits);
  const times = (count, build) =>
    Array.from(
      {
        length: count,
      },
      (item, index) => build(index),
    );
  const cache = {};
  const cached = (key, build) => () => (cache[key] ||= build());
  const hardnessData = cached("grid", () => {
    const list = [];
    for (let step = 780; step <= 880; step += 10) {
      for (let step2 = 10; step2 <= 60; step2 += 5) {
        list.push([
          step,
          step2,
          toDecimals(
            62 -
              ((step - 838) / 22) ** 2 * 0.9 -
              ((step2 - 36) / 16) ** 2 * 1.4 -
              ((step - 838) * (step2 - 36)) / 900,
            2,
          ),
        ]);
      }
    }
    return toTsv(["Nhiệt độ tôi (°C)", "Thời gian giữ (phút)", "Độ cứng (HRC)"], list);
  });
  const sealData = cached("factorial", () => {
    const random = createRandom(11);
    const list = [];
    for (const item of [180, 200]) {
      for (const item2 of [4, 6]) {
        for (const item3 of [10, 20]) {
          for (let step = 1; step <= 3; step++) {
            list.push([
              item,
              item2,
              item3,
              step,
              toDecimals(
                42 +
                  (item - 190) * 0.28 +
                  (item2 - 5) * 2.1 +
                  (item3 - 15) * 0.12 +
                  (item - 190) * (item2 - 5) * 0.13 +
                  random.z() * 0.7,
                1,
              ),
            ]);
          }
        }
      }
    }
    return toTsv(
      ["Nhiệt độ (°C)", "Áp lực (bar)", "Thời gian (giây)", "Lần lặp", "Lực bóc mối hàn (N)"],
      list,
    );
  });
  const gaugeData = cached("nested", () => {
    const random = createRandom(23);
    const list = [];
    ["Lan", "Minh", "Tuấn"].forEach((item, index) => {
      for (let step = 1; step <= 5; step++) {
        const total = 118 + index * 0.35 + random.z() * 3.2;
        for (let step2 = 1; step2 <= 3; step2++) {
          list.push([item, `${item[0]}${step}`, step2, toDecimals(total + random.z() * 0.55, 2)]);
        }
      }
    });
    return toTsv(["Người đo", "Chi tiết", "Lần đo", "Lực phá huỷ (N)"], list);
  });
  const fromCase = (id, inputs, caption) => {
    const match = SPCExamples.cases.find((value) => value.id === id);
    return {
      csv: match.csv,
      v: inputs,
      caption: caption || match.name,
    };
  };
  const caption = [
    "Hardness against quenching temperature and holding time",
    "Độ cứng theo nhiệt độ tôi và thời gian giữ",
  ];
  const hardnessGrid = () => ({
    csv: hardnessData(),
    v: {
      x: "@Nhiệt độ tôi (°C)",
      y: "@Thời gian giữ (phút)",
      z: "@Độ cứng (HRC)",
    },
    caption,
  });
  const sealFactorial = (inputs) => () => ({
    csv: sealData(),
    v: inputs,
    caption: [
      "Seal strength: temperature, pressure and time at two levels",
      "Lực bóc mối hàn: nhiệt độ, áp lực, thời gian, mỗi yếu tố hai mức",
    ],
  });
  const pareto = () => ({
    csv: toTsv(
      ["Loại lỗi", "Số lỗi"],
      [
        ["Xước", 84],
        ["Ba via", 52],
        ["Móp", 23],
        ["Sai màu", 12],
        ["Thiếu ốc", 7],
        ["Khác", 5],
      ],
    ),
    v: {
      x: "@Loại lỗi",
      y: "@Số lỗi",
      agg: "sum",
    },
    caption: ["Defects found in one week", "Lỗi phát hiện trong một tuần"],
  });
  const mouldingData = cached("ep", () => {
    const random = createRandom(211);
    const list = [];
    times(60, (value) => {
      const total3 = 215 + random.u() * 25;
      const total = 70 + random.u() * 40;
      const total2 = 12 + random.u() * 10;
      const remainder = value % 3;
      const total4 =
        2.1 -
        (total - 70) * 0.0105 -
        (total2 - 12) * 0.045 +
        (total2 - 17) ** 2 * 0.0016 +
        remainder * 0.09 +
        random.z() * 0.04;
      list.push([
        `Máy ${remainder + 1}`,
        toDecimals(total3, 1),
        toDecimals(total, 1),
        toDecimals(total2, 1),
        toDecimals(
          24.2 + (total - 70) * 0.016 + (total3 - 215) * 0.006 - remainder * 0.05 + random.z() * 0.05,
          3,
        ),
        toDecimals(total4, 3),
      ]);
    });
    return toTsv(
      ["Máy", "Nhiệt độ nhựa (°C)", "Áp suất (bar)", "Làm nguội (giây)", "Khối lượng (g)", "Co ngót (%)"],
      list,
    );
  });
  const mouldingRuns = (inputs) => () => ({
    csv: mouldingData(),
    v: inputs,
    caption: [
      "Injection moulding: settings against weight and shrinkage",
      "Ép nhựa: thông số máy với khối lượng và độ co ngót",
    ],
  });
  const roughnessData = cached("groups", () => {
    const random = createRandom(223);
    const list = [];
    [
      ["Máy A", 0.62, 0.05],
      ["Máy B", 0.71, 0.05],
      ["Máy C", 0.64, 0.11],
    ].forEach(([part, value, amount]) =>
      ["Sáng", "Đêm"].forEach((item, index) =>
        times(15, () => list.push([part, item, toDecimals(value + index * 0.03 + random.z() * amount, 3)])),
      ),
    );
    return toTsv(["Máy", "Ca", "Độ nhám Ra (μm)"], list);
  });
  const roughnessGroups = (inputs) => () => ({
    csv: roughnessData(),
    v: inputs,
    caption: ["Surface roughness of three machines", "Độ nhám bề mặt của ba máy"],
  });
  const donut = () => ({
    csv: pareto().csv,
    v: {
      l: "@Loại lỗi",
      val: "@Số lỗi",
    },
    caption: pareto().caption,
  });
  const barstack = () => ({
    csv: toTsv(
      ["Chuyền", "Hàng đạt", "Hàng lỗi"],
      [
        ["Chuyền 1", 940, 28],
        ["Chuyền 2", 1015, 41],
        ["Chuyền 3", 780, 96],
        ["Chuyền 4", 990, 22],
      ],
    ),
    v: {
      x: "@Chuyền",
      y: "@Hàng đạt",
      y2: "@Hàng lỗi",
    },
    caption: ["Good and bad parts of four lines", "Hàng đạt và hàng lỗi của bốn chuyền"],
  });
  const dailyOutput = (inputs) => () => {
    const random = createRandom(227);
    return {
      csv: toTsv(
        ["Ngày", "Hàng đạt", "Hàng lỗi"],
        times(20, (value) => [
          value + 1,
          toDecimals(620 + value * 9 + random.z() * 22, 0),
          toDecimals(95 - value * 2.6 + random.z() * 9, 0),
        ]),
      ),
      v: inputs,
      caption: [
        "Output of twenty days: good parts rise, defects fall",
        "Sản lượng hai mươi ngày: hàng đạt tăng, hàng lỗi giảm",
      ],
    };
  };
  const plot3 = () => ({
    csv: toTsv(
      ["X (mm)", "Y (mm)", "Z (mm)"],
      times(120, (value) => [
        toDecimals(Math.cos(value / 6) * 20, 3),
        toDecimals(Math.sin(value / 6) * 20, 3),
        toDecimals(-value * 0.1, 2),
      ]),
    ),
    v: {
      x: "@X (mm)",
      y: "@Y (mm)",
      z: "@Z (mm)",
    },
    caption: ["Tool path when milling a round pocket", "Đường chạy dao khi phay hốc tròn"],
  });
  const ringRoundness = (inputs) => () => {
    const random = createRandom(229);
    return {
      csv: toTsv(
        ["Góc (độ)", "Bán kính đo (mm)", "Độ nhám Ra (μm)"],
        times(37, (value) => {
          const product = value * 10;
          const ratio = (product * Math.PI) / 180;
          return [
            product,
            toDecimals(10 + Math.cos(ratio * 3) * 1.1 + Math.cos(ratio) * 0.5 + random.z() * 0.08, 2),
            toDecimals(0.6 + Math.abs(Math.sin(ratio)) * 0.35, 2),
          ];
        }),
      ),
      v: {
        a: "@Góc (độ)",
        unit: "deg",
        ...inputs,
      },
      caption: [
        "Roundness of a ring: three lobes from a three-jaw chuck",
        "Độ tròn của vòng: ba múi do mâm cặp ba chấu",
      ],
    };
  };
  const quiver3 = () => {
    const list = [];
    for (let step = 0; step <= 5; step++) {
      for (let step2 = 0; step2 <= 4; step2++) {
        for (let step3 = 0; step3 <= 4; step3++) {
          list.push([
            step,
            step2,
            step3,
            toDecimals(2 + Math.sin(step3) * 0.2, 3),
            toDecimals(Math.cos(step) * 0.6, 3),
            toDecimals(Math.sin(step) * 0.5 * (1 - step3 / 6), 3),
          ]);
        }
      }
    }
    return {
      csv: toTsv(["X (m)", "Y (m)", "Z (m)", "Gió X (m/s)", "Gió Y (m/s)", "Gió Z (m/s)"], list),
      v: {
        x: "@X (m)",
        y: "@Y (m)",
        z: "@Z (m)",
        u: "@Gió X (m/s)",
        v: "@Gió Y (m/s)",
        w: "@Gió Z (m/s)",
      },
      caption: ["Air flow inside a drying room", "Luồng gió trong buồng sấy"],
    };
  };
  const EXAMPLES = {
    regress: mouldingRuns({
      y: "@Khối lượng (g)",
      a: "@Nhiệt độ nhựa (°C)",
      b: "@Áp suất (bar)",
      c: "@Làm nguội (giây)",
    }),
    corr: mouldingRuns({
      a: "@Nhiệt độ nhựa (°C)",
      b: "@Áp suất (bar)",
      c: "@Làm nguội (giây)",
      d: "@Khối lượng (g)",
      e: "@Co ngót (%)",
    }),
    plotmatrix: mouldingRuns({
      max: "5",
      g: "@Máy",
    }),
    biplot: mouldingRuns({
      max: "5",
    }),
    parallel: mouldingRuns({
      max: "5",
    }),
    andrews: mouldingRuns({
      max: "5",
    }),
    scatterhist: mouldingRuns({
      x: "@Áp suất (bar)",
      y: "@Khối lượng (g)",
    }),
    bivar: mouldingRuns({
      a: "@Áp suất (bar)",
      b: "@Khối lượng (g)",
      kind: "n",
    }),
    hist2: mouldingRuns({
      x: "@Áp suất (bar)",
      y: "@Khối lượng (g)",
    }),
    binscatter: mouldingRuns({
      x: "@Áp suất (bar)",
      y: "@Khối lượng (g)",
    }),
    gscatter: mouldingRuns({
      x: "@Áp suất (bar)",
      y: "@Co ngót (%)",
      g: "@Máy",
    }),
    scatter3: mouldingRuns({
      x: "@Nhiệt độ nhựa (°C)",
      y: "@Áp suất (bar)",
      z: "@Khối lượng (g)",
    }),
    swarm3: mouldingRuns({
      x: "@Nhiệt độ nhựa (°C)",
      y: "@Áp suất (bar)",
      z: "@Khối lượng (g)",
    }),
    bubble3: mouldingRuns({
      x: "@Nhiệt độ nhựa (°C)",
      y: "@Áp suất (bar)",
      z: "@Khối lượng (g)",
      s: "@Co ngót (%)",
    }),
    rsm: mouldingRuns({
      y: "@Co ngót (%)",
      a: "@Áp suất (bar)",
      b: "@Làm nguội (giây)",
    }),
    optimizer: mouldingRuns({
      a: "@Áp suất (bar)",
      b: "@Làm nguội (giây)",
      y1: "@Co ngót (%)",
      g1: "min",
      y2: "@Khối lượng (g)",
      g2: "max",
    }),
    ancova: () => {
      const random = createRandom(151);
      const list = [];
      [
        ["Phương pháp cũ", 4],
        ["Phương pháp mới", 11],
      ].forEach(([part, value]) =>
        times(16, () => {
          const total = 48 + random.z() * 9;
          list.push([part, toDecimals(total, 1), toDecimals(18 + total * 0.72 + value + random.z() * 3, 1)]);
        }),
      );
      return {
        csv: toTsv(["Cách đào tạo", "Điểm trước", "Điểm sau"], list),
        v: {
          y: "@Điểm sau",
          g: "@Cách đào tạo",
          x: "@Điểm trước",
        },
        caption: [
          "Compare two training methods, allowing for the starting score",
          "So hai cách đào tạo, có tính điểm xuất phát",
        ],
      };
    },
    trainsheet: () => {
      const random = createRandom(157);
      return {
        csv: toTsv(
          ["Học viên", "Điểm trước", "Điểm sau"],
          times(18, (value) => {
            const total = 45 + random.u() * 30;
            return [
              `HV${value + 1}`,
              toDecimals(total, 0),
              toDecimals(Math.min(98, total + 14 + random.z() * 6), 0),
            ];
          }),
        ),
        v: {
          n: "@Học viên",
          a: "@Điểm trước",
          b: "@Điểm sau",
          need: "70",
        },
        caption: ["Operator training: test before and after", "Đào tạo công nhân: kiểm tra trước và sau"],
      };
    },
    wilcoxon: () =>
      fromCase("17", {
        a: "@Sai số đo trước (mΩ)",
        b: "@Sai số đo sau (mΩ)",
      }),
    lifesheet: () => {
      const random = createRandom(163);
      const list = [];
      [
        ["Thiết kế A", 1500],
        ["Thiết kế B", 2300],
      ].forEach(([part, value]) =>
        times(20, () => {
          const product = value * (-Math.log(random.u())) ** (1 / 2.2);
          const condition = product > 3000;
          list.push([part, toDecimals(condition ? 3000 : product, 0), condition ? 0 : 1]);
        }),
      );
      return {
        csv: toTsv(["Thiết kế", "Tuổi thọ (giờ)", "Hỏng = 1"], list),
        v: {
          c: "@Tuổi thọ (giờ)",
          s: "@Hỏng = 1",
          g: "@Thiết kế",
          need: "700",
        },
        caption: [
          "Life test of two designs, stopped at 3000 hours",
          "Thử tuổi thọ hai thiết kế, dừng ở 3000 giờ",
        ],
      };
    },
    weibayes: () => ({
      csv: toTsv(
        ["Giờ thử", "Số mẫu"],
        [
          [500, 4],
          [800, 6],
          [1000, 10],
        ],
      ),
      v: {
        t: "@Giờ thử",
        n: "@Số mẫu",
        beta: "2",
        r: "0",
        cl: "90",
        at: "500",
      },
      caption: ["Twenty units tested, no failure", "Thử hai mươi mẫu, chưa mẫu nào hỏng"],
    }),
    chisq: () => ({
      csv: toTsv(
        ["Ca", "Loại lỗi", "Số lỗi"],
        [
          ["Sáng", "Xước", 22],
          ["Sáng", "Ba via", 15],
          ["Sáng", "Móp", 8],
          ["Chiều", "Xước", 25],
          ["Chiều", "Ba via", 14],
          ["Chiều", "Móp", 9],
          ["Đêm", "Xước", 21],
          ["Đêm", "Ba via", 38],
          ["Đêm", "Móp", 10],
        ],
      ),
      v: {
        a: "@Ca",
        b: "@Loại lỗi",
        n: "@Số lỗi",
      },
      caption: ["Does the kind of defect depend on the shift?", "Loại lỗi có phụ thuộc vào ca không?"],
    }),
    gof: () => ({
      csv: toTsv(
        ["Khoang khuôn", "Số lỗi", "Tỉ lệ kỳ vọng"],
        [
          ["Khoang 1", 18, 1],
          ["Khoang 2", 21, 1],
          ["Khoang 3", 41, 1],
          ["Khoang 4", 20, 1],
        ],
      ),
      v: {
        o: "@Số lỗi",
      },
      caption: [
        "Are defects shared equally by four cavities?",
        "Lỗi có chia đều cho bốn khoang khuôn không?",
      ],
    }),
    fishbone: () => ({
      csv: toTsv(
        ["Nhóm", "Nguyên nhân"],
        [
          ["Người", "Chưa được đào tạo"],
          ["Người", "Đổi ca giữa lô"],
          ["Máy", "Dao mòn"],
          ["Máy", "Kẹp lỏng"],
          ["Vật liệu", "Phôi lẫn mác thép"],
          ["Vật liệu", "Lượng dư không đều"],
          ["Phương pháp", "Tốc độ cắt cao"],
          ["Phương pháp", "Không làm nóng máy"],
          ["Đo lường", "Panme chưa hiệu chuẩn"],
          ["Môi trường", "Nhiệt độ xưởng dao động"],
        ],
      ),
      v: {
        g: "@Nhóm",
        c: "@Nguyên nhân",
        effect: "Đường kính trục bị lớn",
      },
      caption: ["Causes of an oversize shaft", "Tìm nguyên nhân đường kính trục bị lớn"],
    }),
    gagetype3: () => {
      const random = createRandom(167);
      return {
        csv: toTsv(
          ["Chi tiết", "Lần 1 (mm)", "Lần 2 (mm)", "Lần 3 (mm)"],
          times(25, (value) => {
            const total = 12 + random.z() * 0.006;
            return [value + 1, ...times(3, () => toDecimals(total + random.z() * 0.0005, 4))];
          }),
        ),
        v: {
          a: "@Lần 1 (mm)",
          b: "@Lần 2 (mm)",
          c: "@Lần 3 (mm)",
          tol: "0.04",
          layout: "wide",
        },
        caption: ["Automatic gauge: 25 parts measured three times", "Máy đo tự động: 25 chi tiết đo ba lần"],
      };
    },
    linearity: () => {
      const random = createRandom(173);
      const list = [];
      [2, 4, 6, 8, 10].forEach((item) =>
        times(10, (value) =>
          list.push([item, value + 1, toDecimals(item + (item - 5) * 0.012 + random.z() * 0.012, 3)]),
        ),
      );
      return {
        csv: toTsv(["Giá trị chuẩn (mm)", "Lần đo", "Số đo (mm)"], list),
        v: {
          r: "@Giá trị chuẩn (mm)",
          y: "@Số đo (mm)",
        },
        caption: [
          "Bias grows with size: the gauge needs adjustment",
          "Độ lệch tăng theo kích thước: thiết bị cần chỉnh lại",
        ],
      };
    },
    uncert: () => {
      const random = createRandom(179);
      return {
        csv: toTsv(
          ["Lần đo", "Số đọc (mm)"],
          times(10, (value) => [value + 1, toDecimals(25.0012 + random.z() * 0.0009, 4)]),
        ),
        v: {
          c: "@Số đọc (mm)",
          ucert: "0.0012",
          kcert: "2",
          res: "0.001",
          mpe: "0.002",
        },
        caption: ["Uncertainty of a micrometer at 25 mm", "Độ không đảm bảo đo của panme tại 25 mm"],
      };
    },
    zscore: () => ({
      csv: toTsv(
        ["Phòng thử", "Độ cứng (HRC)"],
        [
          ["PT-01", 58.2],
          ["PT-02", 58.4],
          ["PT-03", 57.9],
          ["PT-04", 60.1],
          ["PT-05", 58.1],
          ["PT-06", 58.6],
          ["PT-07", 57.2],
          ["PT-08", 58.3],
          ["PT-09", 58],
          ["PT-10", 58.5],
        ],
      ),
      v: {
        c: "@Độ cứng (HRC)",
        g: "@Phòng thử",
        xa: "58.2",
        sp: "0.5",
      },
      caption: ["Ten laboratories test the same sample", "Mười phòng thử cùng đo một mẫu"],
    }),
    calib: () => {
      const random = createRandom(181);
      return {
        csv: toTsv(
          ["Lực chuẩn (N)", "Tín hiệu (mV)"],
          [0, 20, 40, 60, 80, 100].flatMap((item) =>
            times(3, () => [item, toDecimals(0.12 + item * 0.0502 + random.z() * 0.012, 3)]),
          ),
        ),
        v: {
          x: "@Lực chuẩn (N)",
          y: "@Tín hiệu (mV)",
          y0: "3.15",
          m: "1",
        },
        caption: [
          "Load cell calibration: read back an unknown force",
          "Hiệu chuẩn cảm biến lực: suy ra lực chưa biết",
        ],
      };
    },
    gumbudget: () => ({
      csv: toTsv(
        ["Thành phần", "Giá trị (μm)", "Số chia", "Hệ số nhạy", "Bậc tự do"],
        [
          ["Độ lặp lại", 0.4, "chuẩn", 1, 9],
          ["Căn mẫu chuẩn", 0.6, 2, 1, 60],
          ["Độ phân giải", 0.5, "chữ nhật", 1, 1000],
          ["Chênh nhiệt độ", 0.8, "chữ nhật", 1, 50],
        ],
      ),
      v: {
        name: "@Thành phần",
        u: "@Giá trị (μm)",
        d: "@Số chia",
        c: "@Hệ số nhạy",
        df: "@Bậc tự do",
        mode: "abs",
        k: "two",
      },
      caption: ["Which source gives the largest uncertainty?", "Nguồn nào gây sai số lớn nhất?"],
    }),
    refcurve: () => {
      const random = createRandom(191);
      return {
        csv: toTsv(
          ["Lưu lượng cài (l/phút)", "Lưu lượng đo (l/phút)"],
          times(16, (value) => {
            const total = 2 + value;
            return [total, toDecimals(total * 0.97 + random.z() * 0.2, 2)];
          }),
        ),
        v: {
          x: "@Lưu lượng cài (l/phút)",
          y: "@Lưu lượng đo (l/phút)",
          f: "x",
        },
        caption: ["Measured flow against the ideal line y = x", "Lưu lượng đo so với đường lý tưởng y = x"],
      };
    },
    maineffects: sealFactorial({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
      c: "@Thời gian (giây)",
    }),
    swarm: roughnessGroups({
      y: "@Độ nhám Ra (μm)",
      g: "@Máy",
    }),
    raincloud: roughnessGroups({
      y: "@Độ nhám Ra (μm)",
      g: "@Máy",
    }),
    violin: roughnessGroups({
      y: "@Độ nhám Ra (μm)",
      g: "@Máy",
    }),
    variability: roughnessGroups({
      y: "@Độ nhám Ra (μm)",
      g1: "@Máy",
      g2: "@Ca",
    }),
    donut,
    wordcloud: donut,
    bubblecloud: donut,
    barstack,
    bar3: barstack,
    bar3h: barstack,
    barh: barstack,
    area: dailyOutput({
      x: "@Ngày",
      y: "@Hàng đạt",
      y2: "@Hàng lỗi",
    }),
    stem: () => ({
      csv: toTsv(
        ["Giờ", "Số lần dừng máy"],
        [3, 1, 0, 2, 5, 1, 0, 4, 2, 0, 1, 6].map((item, index) => [index + 7, item]),
      ),
      v: {
        x: "@Giờ",
        y: "@Số lần dừng máy",
      },
      caption: ["Machine stops in each hour", "Số lần dừng máy theo giờ"],
    }),
    stairs: () => ({
      csv: toTsv(
        ["Giờ", "Tồn kho giữa chuyền"],
        [40, 55, 72, 60, 48, 30, 44, 65, 81, 58].map((item, index) => [index + 7, item]),
      ),
      v: {
        x: "@Giờ",
        y: "@Tồn kho giữa chuyền",
      },
      caption: ["Stock between two stations through the shift", "Tồn giữa hai trạm trong ca"],
    }),
    comet: dailyOutput({
      x: "@Ngày",
      y: "@Hàng đạt",
    }),
    stem3: () => ({
      csv: toTsv(
        ["X (mm)", "Y (mm)", "Độ võng (μm)"],
        times(25, (value) => {
          const remainder = value % 5;
          const lower = Math.floor(value / 5);
          return [
            remainder * 50,
            lower * 50,
            toDecimals(18 - ((remainder - 2) ** 2 + (lower - 2) ** 2) * 2.6 * 0.8, 1),
          ];
        }),
      ),
      v: {
        x: "@X (mm)",
        y: "@Y (mm)",
        z: "@Độ võng (μm)",
      },
      caption: ["Plate deflection at 25 points", "Độ võng của tấm tại 25 điểm"],
    }),
    plot3,
    comet3: plot3,
    heatmap: () => {
      const random = createRandom(193);
      const list = [];
      times(5, (value) =>
        ["Sáng", "Chiều", "Đêm"].forEach((item, index) =>
          list.push([
            `Máy ${value + 1}`,
            item,
            toDecimals(12 + random.u() * 14 + (value === 2 && index === 2 ? 38 : 0), 0),
          ]),
        ),
      );
      return {
        csv: toTsv(["Máy", "Ca", "Phút dừng"], list),
        v: {
          a: "@Máy",
          b: "@Ca",
          val: "@Phút dừng",
        },
        caption: ["Downtime by machine and shift", "Phút dừng theo máy và ca"],
      };
    },
    imagesc: () => ({
      csv: toTsv(
        times(10, (value) => `Cột ${value + 1}`),
        times(10, (value) =>
          times(10, (amount) =>
            toDecimals(205 + Math.exp(-((amount - 6) ** 2 + (value - 3) ** 2) / 9) * 14, 1),
          ),
        ),
      ),
      v: {
        max: "10",
      },
      caption: ["Surface temperature of a mould, 10 × 10 points", "Nhiệt độ mặt khuôn, 10 × 10 điểm"],
    }),
    spy: () => {
      const random = createRandom(197);
      return {
        csv: toTsv(
          times(10, (value) => `Trạm ${value + 1}`),
          times(20, () => times(10, (value) => (random.u() < (value === 6 ? 0.6 : 0.12) ? 1 : 0))),
        ),
        v: {
          max: "10",
        },
        caption: ["Where alarms appear: 20 lots, 10 stations", "Báo lỗi nằm ở đâu: 20 lô, 10 trạm"],
      };
    },
    glyph: () => ({
      csv: toTsv(
        ["Độ cứng", "Độ nhám", "Kích thước", "Ngoại quan", "Giao hàng"],
        [
          [9, 7, 8, 9, 6],
          [6, 8, 7, 5, 9],
          [8, 8, 9, 8, 8],
          [5, 4, 6, 7, 9],
          [9, 9, 7, 6, 5],
          [7, 6, 8, 9, 7],
        ],
      ),
      v: {
        max: "5",
      },
      caption: ["Six suppliers scored on five points", "Sáu nhà cung cấp chấm theo năm tiêu chí"],
    }),
    polarplot: ringRoundness({
      r: "@Bán kính đo (mm)",
    }),
    polarscatter: ringRoundness({
      r: "@Bán kính đo (mm)",
    }),
    polarbubble: ringRoundness({
      r: "@Bán kính đo (mm)",
      s: "@Độ nhám Ra (μm)",
    }),
    compass: () => ({
      csv: toTsv(
        ["Góc lệch (độ)", "Độ lệch tâm (μm)"],
        [
          [20, 6],
          [75, 9],
          [110, 4],
          [160, 7],
          [215, 12],
          [230, 14],
          [245, 11],
          [300, 5],
        ],
      ),
      v: {
        a: "@Góc lệch (độ)",
        r: "@Độ lệch tâm (μm)",
        unit: "deg",
      },
      caption: ["Direction and size of assembly offset", "Hướng và độ lớn lệch tâm khi lắp"],
    }),
    polarhist: () => {
      const random = createRandom(199);
      return {
        csv: toTsv(
          ["Góc xuất hiện vết nứt (độ)"],
          times(80, (value) => [
            toDecimals((720 + (value % 3 ? 210 + random.z() * 28 : random.u() * 360)) % 360, 0),
          ]).map((item) => item),
        ),
        v: {
          a: "@Góc xuất hiện vết nứt (độ)",
          unit: "deg",
          bins: "12",
        },
        caption: ["Where cracks appear around a ring", "Vết nứt nằm ở góc nào quanh vòng"],
      };
    },
    feather: () => ({
      csv: toTsv(
        ["Lệch X (μm)", "Lệch Y (μm)"],
        times(16, (value) => [
          toDecimals(Math.cos(value / 2.6) * 4 + 1, 2),
          toDecimals(3 + Math.sin(value / 2.6) * 3, 2),
        ]),
      ),
      v: {
        u: "@Lệch X (μm)",
        v: "@Lệch Y (μm)",
      },
      caption: [
        "Placement offset of sixteen parts in order",
        "Độ lệch đặt linh kiện của mười sáu chi tiết theo thứ tự",
      ],
    }),
    quiver3,
    coneplot: quiver3,
    streamtube: quiver3,
    ...Object.fromEntries(
      [
        "contour",
        "surf",
        "contourline",
        "mesh",
        "ribbon",
        "meshc",
        "contour3",
        "surfc",
        "meshz",
        "pcolor",
        "surfl",
        "waterfall",
      ].map((item) => [item, hardnessGrid]),
    ),
    streamline: () => {
      const list = [];
      for (let step = 0; step <= 10; step++) {
        for (let step2 = 0; step2 <= 6; step2++) {
          list.push([
            step,
            step2,
            toDecimals(2.4 - (step2 - 3) ** 2 * 0.18 + Math.sin(step / 2) * 0.25, 3),
            toDecimals(Math.sin(step / 1.6) * 0.7 * Math.cos((step2 - 3) / 3), 3),
          ]);
        }
      }
      return {
        csv: toTsv(["X (cm)", "Y (cm)", "Tốc độ gió ngang (m/s)", "Tốc độ gió dọc (m/s)"], list),
        v: {
          x: "@X (cm)",
          y: "@Y (cm)",
          u: "@Tốc độ gió ngang (m/s)",
          v: "@Tốc độ gió dọc (m/s)",
        },
        caption: ["Air flow above a cooling belt", "Dòng gió làm mát phía trên băng tải"],
      };
    },
    slice: () => {
      const list = [];
      for (let step = 0; step <= 8; step++) {
        for (let step2 = 0; step2 <= 6; step2++) {
          for (let step3 = 0; step3 <= 5; step3++) {
            list.push([
              step * 10,
              step2 * 10,
              step3 * 10,
              toDecimals(
                840 -
                  ((step * 10 - 45) ** 2 + (step2 * 10 - 28) ** 2) * 0.018 -
                  (step3 * 10 - 24) ** 2 * 0.03,
                1,
              ),
            ]);
          }
        }
      }
      return {
        csv: toTsv(["X (cm)", "Y (cm)", "Cao (cm)", "Nhiệt độ lò (°C)"], list),
        v: {
          x: "@X (cm)",
          y: "@Y (cm)",
          z: "@Cao (cm)",
          v: "@Nhiệt độ lò (°C)",
        },
        caption: ["Temperature uniformity inside a furnace", "Độ đồng đều nhiệt độ trong buồng lò"],
      };
    },
    doe: sealFactorial({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
      c: "@Thời gian (giây)",
    }),
    glm: sealFactorial({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
      c: "@Thời gian (giây)",
      i: "yes",
    }),
    anova2: sealFactorial({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
    }),
    interaction: sealFactorial({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
    }),
    multivari: () => {
      const random = createRandom(37);
      const list = [];
      ["Sáng", "Chiều", "Đêm"].forEach((item, index) =>
        times(5, (value) => {
          const total = 12.004 + index * 0.0016 + random.z() * 0.0007;
          ["Đầu", "Giữa", "Cuối"].forEach((entry, index) =>
            list.push([
              item,
              value + 1,
              entry,
              toDecimals(total + (index - 1) * 0.0021 + random.z() * 0.0005, 4),
            ]),
          );
        }),
      );
      return {
        csv: toTsv(["Ca", "Trục số", "Vị trí đo", "Đường kính trục (mm)"], list),
        v: {
          y: "@Đường kính trục (mm)",
          a: "@Ca",
          b: "@Vị trí đo",
        },
        caption: [
          "Shaft diameter: position on the shaft against shift",
          "Đường kính trục: khác nhau do vị trí đo hay do ca",
        ],
      };
    },
    splitplot: () => {
      const random = createRandom(41);
      const list = [];
      ["Lô 1", "Lô 2", "Lô 3", "Lô 4"].forEach((item, index) =>
        [170, 190, 210].forEach((entry) => {
          const product = random.z() * 0.8;
          ["Keo A", "Keo B", "Keo C"].forEach((item2, position) =>
            list.push([
              item,
              entry,
              item2,
              toDecimals(
                31 +
                  index * 0.5 +
                  (entry - 190) * 0.09 +
                  [0, 2.4, 1.1][position] +
                  product +
                  random.z() * 0.5,
                1,
              ),
            ]),
          );
        }),
      );
      return {
        csv: toTsv(["Lô vật liệu", "Nhiệt độ lò (°C)", "Loại keo", "Lực dính (N)"], list),
        v: {
          y: "@Lực dính (N)",
          k: "@Lô vật liệu",
          a: "@Nhiệt độ lò (°C)",
          b: "@Loại keo",
        },
        caption: [
          "Oven temperature is hard to change, glue is easy to change",
          "Nhiệt độ lò khó đổi, loại keo dễ đổi",
        ],
      };
    },
    nestedanova: () => {
      const random = createRandom(53);
      const list = [];
      times(5, (value) => {
        const product = random.z() * 1.6;
        times(4, (amount) => {
          const product2 = random.z() * 0.9;
          times(3, (value2) =>
            list.push([
              `Mẻ ${value + 1}`,
              `M${value + 1}-${amount + 1}`,
              value2 + 1,
              toDecimals(55 + product + product2 + random.z() * 0.35, 2),
            ]),
          );
        });
      });
      return {
        csv: toTsv(["Mẻ", "Mẫu trong mẻ", "Lần đo", "Hàm lượng (%)"], list),
        v: {
          y: "@Hàm lượng (%)",
          a: "@Mẻ",
          b: "@Mẫu trong mẻ",
        },
        caption: [
          "Does the spread come from the batch, the sample or the test?",
          "Dao động đến từ mẻ, từ mẫu hay từ phép thử?",
        ],
      };
    },
    gagenested: () => ({
      csv: gaugeData(),
      v: {
        y: "@Lực phá huỷ (N)",
        o: "@Người đo",
        p: "@Chi tiết",
        tol: "30",
      },
      caption: [
        "Destructive test: each operator breaks different parts",
        "Phép thử phá huỷ: mỗi người thử những chi tiết khác nhau",
      ],
    }),
    rmanova: () => {
      const random = createRandom(61);
      const list = [];
      times(10, (value) => {
        const product = random.z() * 2.2;
        [0, 2, 4, 8].forEach((item, index) =>
          list.push([
            `CN${value + 1}`,
            `${item} giờ`,
            toDecimals(38 + product + [0, 1.2, 2.9, 5.4][index] + random.z() * 0.8, 1),
          ]),
        );
      });
      return {
        csv: toTsv(["Công nhân", "Thời điểm trong ca", "Thời gian thao tác (giây)"], list),
        v: {
          shape: "long",
          s: "@Công nhân",
          t: "@Thời điểm trong ca",
          y: "@Thời gian thao tác (giây)",
        },
        caption: [
          "Is the same worker slower at the end of the shift?",
          "Cùng một người, cuối ca có chậm hơn đầu ca không?",
        ],
      };
    },
    logistic: () => {
      const random = createRandom(71);
      return {
        csv: toTsv(
          ["Nhiệt độ hàn (°C)", "Kết quả"],
          times(80, (value) => {
            const total = 235 + (value % 20) * 1.5;
            return [toDecimals(total, 1), random.u() < 1 / (1 + Math.exp((total - 248) / 3.2)) ? "NG" : "OK"];
          }),
        ),
        v: {
          y: "@Kết quả",
          a: "@Nhiệt độ hàn (°C)",
          event: "NG",
        },
        caption: [
          "Chance of a bad joint against soldering temperature",
          "Khả năng mối hàn hỏng theo nhiệt độ hàn",
        ],
      };
    },
    sumtest: () => ({
      csv: toTsv(
        ["Dây chuyền", "Cỡ mẫu n", "Trung bình (g)", "Độ lệch chuẩn (g)"],
        [
          ["Chuyền 1", 30, 250.42, 1.18],
          ["Chuyền 2", 28, 249.31, 1.26],
          ["Chuyền 3", 32, 250.55, 1.09],
        ],
      ),
      v: {
        g: "@Dây chuyền",
        n: "@Cỡ mẫu n",
        m: "@Trung bình (g)",
        s: "@Độ lệch chuẩn (g)",
      },
      caption: [
        "Only the summary is known: n, mean, standard deviation",
        "Chỉ có số tóm tắt: cỡ mẫu, trung bình, độ lệch chuẩn",
      ],
    }),
    pareto,
    pie: pareto,
    bar: () => ({
      csv: toTsv(
        ["Máy", "Sản lượng (chi tiết)"],
        [
          ["Máy 1", 1180],
          ["Máy 2", 1235],
          ["Máy 3", 910],
          ["Máy 4", 1204],
          ["Máy 5", 1090],
        ],
      ),
      v: {
        x: "@Máy",
        y: "@Sản lượng (chi tiết)",
      },
      caption: ["Output of five machines in one shift", "Sản lượng năm máy trong một ca"],
    }),
    box: () =>
      fromCase("11", {
        x: "@Lòng khuôn",
        y: "@Độ co ngót (%)",
      }),
    fft: () => {
      const random = createRandom(139);
      return {
        csv: toTsv(
          ["Thời gian (giây)", "Độ rung (mm/s)"],
          times(512, (value) => [
            toDecimals(value / 512, 4),
            toDecimals(
              Math.sin((Math.PI * 2 * 25 * value) / 512) * 1.8 +
                Math.sin((Math.PI * 2 * 120 * value) / 512) * 0.7 +
                random.z() * 0.25,
              3,
            ),
          ]),
        ),
        v: {
          y: "@Độ rung (mm/s)",
          fs: "512",
        },
        caption: [
          "Spindle vibration: 25 Hz is the rotation, 120 Hz a bearing",
          "Rung trục chính: 25 Hz do quay, 120 Hz nghi do ổ bi",
        ],
      };
    },
    ttest2: () => {
      const random = createRandom(131);
      return {
        csv: toTsv(
          ["Máy", "Độ dày lớp mạ (μm)"],
          [
            ["Máy cũ", 12.41, 0.09],
            ["Máy mới", 12.3, 0.05],
          ].flatMap(([part, value, amount]) =>
            times(20, () => [part, toDecimals(value + random.z() * amount, 3)]),
          ),
        ),
        v: {
          y: "@Độ dày lớp mạ (μm)",
          g: "@Máy",
        },
        caption: ["Is the new machine different from the old one?", "Máy mới có khác máy cũ không?"],
      };
    },
    prop: () => ({
      csv: toTsv(
        ["Giai đoạn", "Số lỗi", "Số kiểm"],
        [
          ["Trước cải tiến", 46, 1200],
          ["Sau cải tiến", 21, 1150],
        ],
      ),
      v: {
        k1: "46",
        n1: "1200",
        k2: "21",
        n2: "1150",
      },
      caption: ["Defect rate before and after an improvement", "Tỉ lệ lỗi trước và sau cải tiến"],
    }),
    var1: () =>
      fromCase("10", {
        c: "@Khối lượng sản phẩm (g)",
        s0: "0.05",
      }),
    nonpar: () =>
      fromCase("11", {
        y: "@Độ co ngót (%)",
        g: "@Lòng khuôn",
      }),
    vartest: () =>
      fromCase("11", {
        y: "@Độ co ngót (%)",
        g: "@Lòng khuôn",
      }),
    paretotails: () =>
      fromCase("15", {
        c: "@Độ nhám bề mặt Ra (μm)",
        t: "10",
      }),
    capsigma: () =>
      fromCase("10", {
        c: "@Khối lượng sản phẩm (g)",
        lsl: "18.2",
        usl: "18.8",
        level: "4",
      }),
    concession: () =>
      fromCase("10", {
        c: "@Khối lượng sản phẩm (g)",
        lsl: "18.35",
        usl: "18.65",
        need: "1.33",
        ask: "1",
      }),
    agreesheet: () =>
      fromCase("21", {
        s: "@Mã mẫu",
        a: "@Người kiểm",
        r: "@Kết quả đánh giá",
        k: "@Đáp án chuẩn",
        ng: "NG",
      }),
    shortrun: () => {
      const random = createRandom(83);
      const list = [];
      [
        ["Trục A", 12, 0.004],
        ["Bạc B", 25, 0.006],
        ["Chốt C", 8, 0.003],
        ["Trục A", 12, 0.004],
      ].forEach(([part, value, amount], index) =>
        times(8, (value2) =>
          list.push([
            list.length + 1,
            part,
            value.toFixed(3),
            toDecimals(value + random.z() * amount + (index === 2 && value2 > 5 ? amount * 3.6 : 0), 4),
          ]),
        ),
      );
      return {
        csv: toTsv(["Thứ tự", "Mã hàng", "Danh định (mm)", "Kích thước đo (mm)"], list),
        v: {
          part: "@Mã hàng",
          x: "@Kích thước đo (mm)",
          target: "@Danh định (mm)",
        },
        caption: ["Small lots of three part numbers on one machine", "Lô nhỏ, ba mã hàng chạy chung một máy"],
      };
    },
    shiftreport: () => {
      const random = createRandom(97);
      const list = [];
      [
        ["Chiều dài", 49.9, 50.1, 50, 0.018],
        ["Chiều rộng", 19.95, 20.05, 20.004, 0.01],
        ["Độ dày", 1.95, 2.05, 1.985, 0.013],
      ].forEach(([part, part2, part3, amount, value]) =>
        ["Sáng", "Chiều", "Đêm"].forEach((item, index) =>
          list.push([
            "28/12/2026",
            item,
            part,
            part2,
            part3,
            ...times(5, () => toDecimals(amount + (index === 2 ? value * 0.8 : 0) + random.z() * value, 3)),
          ]),
        ),
      );
      return {
        csv: toTsv(
          ["Ngày", "Ca", "Đặc tính", "LSL", "USL", "Mẫu 1", "Mẫu 2", "Mẫu 3", "Mẫu 4", "Mẫu 5"],
          list,
        ),
        v: {
          a: "@Mẫu 1",
          b: "@Mẫu 5",
          l: "@LSL",
          u: "@USL",
          k: "@Đặc tính",
          d: "@Ngày",
          s: "@Ca",
        },
        caption: ["Three characteristics measured in three shifts", "Ba đặc tính đo ở ba ca"],
      };
    },
    threeway: () => {
      const random = createRandom(101);
      const list = [];
      times(25, (value) => {
        const total = 3.2 + random.z() * 0.008;
        times(5, (index) =>
          list.push([
            value + 1,
            `Khoang ${index + 1}`,
            toDecimals(total + [0, 0.012, -0.009, 0.004, -0.006][index] + random.z() * 0.004, 3),
          ]),
        );
      });
      return {
        csv: toTsv(["Lần lấy mẫu", "Khoang khuôn", "Độ dày thành (mm)"], list),
        v: {
          c: "@Độ dày thành (mm)",
          b: "@Lần lấy mẫu",
          q: "@Khoang khuôn",
          lsl: "3.12",
          usl: "3.28",
        },
        caption: [
          "One shot gives five cavities: within and between shots",
          "Mỗi lần ép ra năm khoang: tách dao động trong và giữa các lần",
        ],
      };
    },
    altplan: () => {
      const random = createRandom(113);
      const list = [];
      [
        [85, 5200],
        [105, 2100],
        [125, 930],
      ].forEach(([part, value]) =>
        times(12, () => list.push([part, toDecimals(value * (-Math.log(random.u())) ** (1 / 2.4), 0)])),
      );
      return {
        csv: toTsv(["Nhiệt độ thử (°C)", "Tuổi thọ (giờ)"], list),
        v: {
          c: "@Tuổi thọ (giờ)",
          x: "@Nhiệt độ thử (°C)",
          use: "55",
          model: "arr",
          dist: "wbl",
        },
        caption: [
          "Accelerated life at three temperatures, real use at 55 °C",
          "Thử nhanh ở ba nhiệt độ, dùng thật ở 55 °C",
        ],
      };
    },
    enscore: () => ({
      csv: toTsv(
        ["Phòng đo", "Kết quả (mm)", "U phòng đo", "Giá trị chuẩn (mm)", "U chuẩn"],
        [
          ["PT-01", 10.0021, 0.0018, 10.001, 0.0008],
          ["PT-02", 10.0004, 0.0015, 10.001, 0.0008],
          ["PT-03", 10.0042, 0.0019, 10.001, 0.0008],
          ["PT-04", 10.0013, 0.0022, 10.001, 0.0008],
          ["PT-05", 9.9996, 0.0012, 10.001, 0.0008],
          ["PT-06", 10.0008, 0.0016, 10.001, 0.0008],
        ],
      ),
      v: {
        x: "@Kết quả (mm)",
        ux: "@U phòng đo",
        r: "@Giá trị chuẩn (mm)",
        ur: "@U chuẩn",
      },
      caption: ["Six laboratories measure the same gauge block", "Sáu phòng đo cùng đo một căn mẫu"],
    }),
    mixture: () => {
      const random = createRandom(127);
      const list = [];
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0.5, 0.5, 0],
        [0.5, 0, 0.5],
        [0, 0.5, 0.5],
        [1 / 3, 1 / 3, 1 / 3],
        [2 / 3, 1 / 6, 1 / 6],
        [1 / 6, 2 / 3, 1 / 6],
        [1 / 6, 1 / 6, 2 / 3],
      ].forEach(([amount, value, value2]) =>
        times(2, () => {
          const decimals = +toDecimals(amount, 4);
          const decimals2 = +toDecimals(value, 4);
          list.push([
            decimals.toFixed(4),
            decimals2.toFixed(4),
            toDecimals(1 - decimals - decimals2, 4),
            toDecimals(
              amount * 24 +
                value * 19 +
                value2 * 15 +
                amount * 26 * value +
                value * 9 * value2 +
                random.z() * 0.4,
              1,
            ),
          ]);
        }),
      );
      return {
        csv: toTsv(["Nhựa A", "Nhựa B", "Phụ gia", "Độ bền kéo (MPa)"], list),
        v: {
          y: "@Độ bền kéo (MPa)",
          a: "@Nhựa A",
          b: "@Nhựa B",
          c: "@Phụ gia",
        },
        caption: ["Blend of two resins and an additive", "Pha trộn hai loại nhựa và phụ gia"],
      };
    },
  };
  const BASIC_TYPES = ["line", "scatter", "hist", "imr"];
  window.SPCExampleFor = (index) => {
    if (Object.prototype.hasOwnProperty.call(EXAMPLES, index)) {
      return EXAMPLES[index]();
    }
    const projectEntry =
      SPCExamples.project[index] || Object.values(SPCExamples.project).find((value) => value.type === index);
    const match = SPCExamples.cases.find((value) => value.type === index);
    if (projectEntry && projectEntry.csv) {
      return {
        csv: projectEntry.csv,
        v: projectEntry.v,
        caption: ["New machine project", "Dự án máy mới"],
      };
    }
    if (match) {
      return {
        csv: match.csv,
        v: match.v,
        caption: match.name,
      };
    }
    const spcChartExamples = window.SPCChartExamples && window.SPCChartExamples[index];
    if (spcChartExamples && spcChartExamples.csv && !BASIC_TYPES.includes(index)) {
      return {
        csv: spcChartExamples.csv,
        v: spcChartExamples.v || {},
        caption: /^Illustrative/.test(spcChartExamples.caption[0]) ? null : spcChartExamples.caption,
      };
    } else {
      return null;
    }
  };
})();
