/* Made-up example data from circuit board manufacturing, flexible circuits (FPC) first.
   Every table is generated with a fixed seed. Limits are assumed; none is taken from a standard. */
(function () {
  "use strict";

  const createRandom = (start) => {
    let seed = start;
    const uniform = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return {
      uniform,
      normal: () => Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform()),
    };
  };
  const round = (value, digits) => (Math.round(value * 10 ** digits) / 10 ** digits).toFixed(digits);
  const times = (count, build) => Array.from({ length: count }, (_, index) => build(index));
  const toTsv = (header, rows) => [header, ...rows].map((cells) => cells.join("\t")).join("\n");
  const two = (number) => String(number).padStart(2, "0");

  const DATASETS = {
    /* ---------- circuit forming: exposure, development, etching ---------- */
    lineWidth: () => {
      const random = createRandom(41);
      const rows = [];
      times(25, (group) => {
        const shift = random.normal() * 0.45;
        times(5, (place) =>
          rows.push([
            `2026-11-${two(2 + Math.floor(group / 2))}`,
            group % 2 ? "Đêm" : "Ngày",
            group + 1,
            place + 1,
            round(50.3 + shift + random.normal() * 1.75, 2),
          ]),
        );
      });
      return toTsv(["Ngày", "Ca", "Nhóm con", "Vị trí trên tấm", "Bề rộng mạch (µm)"], rows);
    },
    lineWidthPanels: () => {
      const defects = [
        "Khuyết mạch",
        "Hở mạch",
        "Hở mạch",
        "Ngắn mạch",
        "Hở mạch",
        "Khuyết mạch",
        "Hở mạch",
        "Ngắn mạch",
        "Hở mạch",
        "Đồng thừa",
      ];
      const values = [
        50.2, 49.5, 50.9, 49.7, 50.4, 50, 49.1, 50.7, 51.1, 49.3, 50.2, 49.8, 50.5, 55.6, 50, 49.6, 50.8,
        51.3, 51.1, 51.6, 50.9, 51.8, 51.4, 51.2, 52,
      ];
      return toTsv(
        ["Tấm", "Bề rộng mạch (µm)", "Nhiệt độ dung dịch (°C)", "Loại lỗi"],
        values.map((value, index) => [
          index + 1,
          value.toFixed(1),
          round(50 - (value - 50) * 0.55 + ((index % 3) - 1) * 0.2, 1),
          defects[index % defects.length],
        ]),
      );
    },
    etchDrift: () => {
      const random = createRandom(51);
      return toTsv(
        ["Thứ tự tấm", "Ca", "Bề rộng mạch TB (µm)"],
        times(60, (index) => [
          index + 1,
          index < 30 ? "Ngày" : "Đêm",
          round(50 + random.normal() * 0.8 + (index >= 32 ? Math.min(1.5, (index - 31) * 0.09) : 0), 2),
        ]),
      );
    },
    developSpeed: () => {
      const random = createRandom(191);
      return toTsv(
        ["Tốc độ cài (m/phút)", "Tốc độ đo (m/phút)"],
        times(16, (index) => {
          const set = 1 + index * 0.2;
          return [set.toFixed(1), round(set * 0.97 + random.normal() * 0.03, 2)];
        }),
      );
    },
    cleanRoom: () => {
      const random = createRandom(67);
      return toTsv(
        ["Ngày", "Ca", "Số hạt ≥ 0,5 µm (hạt/m³)"],
        times(36, (index) => [
          `2026-11-${two(1 + Math.floor(index / 2))}`,
          index % 2 ? "Đêm" : "Ngày",
          Math.round(1800 + random.normal() * 190 + (index % 2) * 60),
        ]),
      );
    },
    developedLots: () =>
      toTsv(
        ["Mã hàng", "Cỡ mẫu n", "Trung bình (µm)", "Độ lệch chuẩn (µm)"],
        [
          ["FPC-A", 30, 50.42, 1.18],
          ["FPC-B", 28, 49.31, 1.26],
          ["FPC-C", 32, 50.55, 1.09],
        ],
      ),
    shortRuns: () => {
      const random = createRandom(25);
      const rows = [];
      [
        ["FPC-A", 50, 1.1],
        ["FPC-B", 75, 1.5],
        ["FPC-C", 100, 2],
        ["FPC-A", 50, 1.1],
      ].forEach(([part, nominal, spread], lot) =>
        times(8, (index) =>
          rows.push([
            rows.length + 1,
            part,
            nominal,
            round(nominal + random.normal() * spread + (lot === 2 && index > 5 ? spread * 3.6 : 0), 1),
          ]),
        ),
      );
      return toTsv(["Thứ tự", "Mã hàng", "Danh định (µm)", "Bề rộng mạch (µm)"], rows);
    },

    /* ---------- optical inspection ---------- */
    defects: () =>
      toTsv(
        ["Loại lỗi", "Số lỗi"],
        [
          ["Hở mạch", 84],
          ["Khuyết mạch", 52],
          ["Ngắn mạch", 31],
          ["Xước", 17],
          ["Dị vật", 9],
          ["Khác", 6],
        ],
      ),
    defectLots: () => {
      const random = createRandom(3);
      return toTsv(
        ["Ngày", "Ca", "Lô", "Số pcs lỗi", "Số pcs kiểm"],
        times(30, (index) => {
          const size = Math.round(900 + random.uniform() * 500);
          const night = index % 2 === 1;
          const share = night && index > 23 ? 0.029 : 0.012;
          return [
            `2026-11-${two(1 + Math.floor(index / 2))}`,
            night ? "Đêm" : "Ngày",
            `L${two(index + 1)}`,
            Math.max(0, Math.round(size * share + random.normal() * Math.sqrt(size * share * (1 - share)))),
            size,
          ];
        }),
      );
    },
    defectsByShift: () =>
      toTsv(
        ["Ca", "Loại lỗi", "Số lỗi"],
        [
          ["Sáng", "Hở mạch", 22],
          ["Sáng", "Ngắn mạch", 15],
          ["Sáng", "Xước", 8],
          ["Chiều", "Hở mạch", 25],
          ["Chiều", "Ngắn mạch", 14],
          ["Chiều", "Xước", 9],
          ["Đêm", "Hở mạch", 21],
          ["Đêm", "Ngắn mạch", 38],
          ["Đêm", "Xước", 10],
        ],
      ),
    defectsByPosition: () =>
      toTsv(
        ["Vùng trên tấm", "Số lỗi", "Tỉ lệ kỳ vọng"],
        [
          ["Trái trên", 18, 1],
          ["Phải trên", 21, 1],
          ["Trái dưới", 41, 1],
          ["Phải dưới", 20, 1],
        ],
      ),
    beforeAfter: () =>
      toTsv(
        ["Giai đoạn", "Số pcs lỗi", "Số pcs kiểm"],
        [
          ["Trước cải tiến", 46, 1200],
          ["Sau cải tiến", 21, 1150],
        ],
      ),
    lineOutput: () =>
      toTsv(
        ["Chuyền AOI", "Hàng đạt (tấm)", "Hàng lỗi (tấm)"],
        [
          ["AOI 1", 940, 28],
          ["AOI 2", 1015, 41],
          ["AOI 3", 780, 96],
          ["AOI 4", 990, 22],
        ],
      ),
    dailyOutput: () => {
      const random = createRandom(227);
      return toTsv(
        ["Ngày thứ", "Hàng đạt (tấm)", "Hàng lỗi (tấm)"],
        times(20, (index) => [
          index + 1,
          round(620 + index * 9 + random.normal() * 22, 0),
          round(95 - index * 2.6 + random.normal() * 9, 0),
        ]),
      );
    },
    inspectors: () => {
      const random = createRandom(31);
      const truth = times(20, (index) => ([2, 5, 6, 9, 13, 16, 18].includes(index) ? "NG" : "OK"));
      const miss = [0.01, 0.03, 0.22];
      const rows = [];
      times(2, (run) =>
        times(3, (person) =>
          truth.forEach((answer, sample) => {
            const wrong = random.uniform() < (answer === "NG" ? miss[person] * 1.6 : miss[person] * 0.5);
            rows.push([
              `KTV-${person + 1}`,
              `M${two(sample + 1)}`,
              run + 1,
              wrong ? (answer === "NG" ? "OK" : "NG") : answer,
              answer,
            ]);
          }),
        ),
      );
      return toTsv(["Người kiểm", "Mã mẫu", "Lần kiểm", "Kết quả đánh giá", "Đáp án chuẩn"], rows);
    },

    /* ---------- drilling ---------- */
    laserRun: () => {
      const random = createRandom(73);
      return toTsv(
        ["Thứ tự lỗ", "Đường kính lỗ (µm)"],
        times(50, (index) => [index + 1, round(75.4 + random.normal() * 1.15, 2)]),
      );
    },
    laserHeads: () => {
      const random = createRandom(223);
      const rows = [];
      [
        ["Đầu A", 75, 1.1],
        ["Đầu B", 77, 1.1],
        ["Đầu C", 75.4, 2.4],
      ].forEach(([head, mean, spread]) =>
        ["Ngày", "Đêm"].forEach((shift, index) =>
          times(15, () => rows.push([head, shift, round(mean + index * 0.5 + random.normal() * spread, 2)])),
        ),
      );
      return toTsv(["Đầu laser", "Ca", "Đường kính lỗ (µm)"], rows);
    },
    machineOutput: () =>
      toTsv(
        ["Máy khoan", "Sản lượng (tấm)"],
        [
          ["Khoan 1", 118],
          ["Khoan 2", 124],
          ["Khoan 3", 91],
          ["Khoan 4", 120],
          ["Khoan 5", 109],
        ],
      ),
    downtime: () => {
      const random = createRandom(193);
      const rows = [];
      times(5, (machine) =>
        ["Sáng", "Chiều", "Đêm"].forEach((shift, index) =>
          rows.push([
            `Khoan ${machine + 1}`,
            shift,
            round(12 + random.uniform() * 14 + (machine === 2 && index === 2 ? 38 : 0), 0),
          ]),
        ),
      );
      return toTsv(["Máy khoan", "Ca", "Dừng (phút)"], rows);
    },
    hourlyStops: () =>
      toTsv(
        ["Giờ", "Số lần dừng máy"],
        [3, 1, 0, 2, 5, 1, 0, 4, 2, 0, 1, 6].map((count, index) => [index + 7, count]),
      ),
    bufferStock: () =>
      toTsv(
        ["Giờ", "Tồn trước mạ (tấm)"],
        [40, 55, 72, 60, 48, 30, 44, 65, 81, 58].map((count, index) => [index + 7, count]),
      ),
    spindle: () => {
      const random = createRandom(139);
      return toTsv(
        ["Thời gian (s)", "Độ rung (mm/s)"],
        times(512, (index) => [
          round(index / 512, 4),
          round(
            Math.sin((2 * Math.PI * 25 * index) / 512) * 1.8 +
              Math.sin((2 * Math.PI * 120 * index) / 512) * 0.7 +
              random.normal() * 0.25,
            3,
          ),
        ]),
      );
    },
    routerPath: () =>
      toTsv(
        ["X (mm)", "Y (mm)", "Z (mm)"],
        times(120, (index) => [
          round(Math.cos(index / 6) * 20, 3),
          round(Math.sin(index / 6) * 20, 3),
          round(-index * 0.0134, 3),
        ]),
      ),
    alarms: () => {
      const random = createRandom(197);
      return toTsv(
        times(10, (index) => `Trạm ${index + 1}`),
        times(20, () => times(10, (station) => (random.uniform() < (station === 6 ? 0.6 : 0.12) ? 1 : 0))),
      );
    },

    /* ---------- copper plating ---------- */
    platingRuns: () => {
      const random = createRandom(211);
      return toTsv(
        [
          "Bể mạ",
          "Mật độ dòng (A/dm²)",
          "Thời gian mạ (phút)",
          "Nhiệt độ (°C)",
          "Chiều dày Cu (µm)",
          "Chênh lệch dày (%)",
        ],
        times(60, (index) => {
          const current = 1.5 + random.uniform() * 1.5;
          const minutes = 40 + random.uniform() * 30;
          const heat = 22 + random.uniform() * 6;
          const bath = index % 3;
          return [
            `Bể ${bath + 1}`,
            current.toFixed(2),
            minutes.toFixed(1),
            heat.toFixed(1),
            round(current * minutes * 0.212 - bath * 0.5 + random.normal() * 0.35, 2),
            round(
              5 +
                (current - 1.5) * 3.2 +
                (current - 1.5) ** 2 * 1.1 -
                (minutes - 55) * 0.035 +
                (minutes - 55) ** 2 * 0.003 +
                bath * 0.4 +
                random.normal() * 0.3,
              2,
            ),
          ];
        }),
      );
    },
    platingGrid: () => {
      const rows = [];
      for (let x = 0; x <= 250; x += 25)
        for (let y = 0; y <= 400; y += 40)
          rows.push([
            x,
            y,
            round(
              20 +
                ((x - 120) / 125) ** 2 * 3.1 +
                ((y - 210) / 200) ** 2 * 2.2 +
                ((x - 120) * (y - 210)) / 60000,
              2,
            ),
          ]);
      return toTsv(["X (mm)", "Y (mm)", "Chiều dày Cu (µm)"], rows);
    },
    platingPositions: () => {
      const random = createRandom(101);
      const rows = [];
      times(25, (panel) => {
        const mean = 22 + random.normal() * 0.35;
        times(5, (place) =>
          rows.push([
            panel + 1,
            `Vị trí ${place + 1}`,
            round(mean + [0, 0.7, -0.5, 0.25, -0.35][place] + random.normal() * 0.18, 2),
          ]),
        );
      });
      return toTsv(["Tấm", "Vị trí đo", "Chiều dày Cu (µm)"], rows);
    },
    platingShifts: () => {
      const random = createRandom(37);
      const rows = [];
      ["Sáng", "Chiều", "Đêm"].forEach((shift, index) =>
        times(5, (panel) => {
          const mean = 22 + index * 0.35 + random.normal() * 0.18;
          ["Trái", "Giữa", "Phải"].forEach((place, side) =>
            rows.push([
              shift,
              panel + 1,
              place,
              round(mean + (side === 1 ? -0.8 : 0.45) + random.normal() * 0.12, 2),
            ]),
          );
        }),
      );
      return toTsv(["Ca", "Tấm", "Vị trí đo", "Chiều dày Cu (µm)"], rows);
    },
    rectifiers: () => {
      const random = createRandom(131);
      return toTsv(
        ["Bộ nguồn", "Chiều dày Cu (µm)"],
        [
          ["Nguồn cũ", 22.6, 0.75],
          ["Nguồn mới", 21.9, 0.4],
        ].flatMap(([name, mean, spread]) =>
          times(20, () => [name, round(mean + random.normal() * spread, 2)]),
        ),
      );
    },
    copperContent: () => {
      const random = createRandom(53);
      const rows = [];
      times(5, (batch) => {
        const first = random.normal() * 1.6;
        times(4, (bottle) => {
          const second = random.normal() * 0.9;
          times(3, (run) =>
            rows.push([
              `Mẻ ${batch + 1}`,
              `M${batch + 1}-${bottle + 1}`,
              run + 1,
              round(75 + first + second + random.normal() * 0.35, 2),
            ]),
          );
        });
      });
      return toTsv(["Mẻ dung dịch", "Mẫu trong mẻ", "Lần đo", "CuSO₄ (g/L)"], rows);
    },
    tankFlow: () => {
      const rows = [];
      for (let x = 0; x <= 5; x++)
        for (let y = 0; y <= 4; y++)
          for (let z = 0; z <= 4; z++)
            rows.push([
              x * 20,
              y * 20,
              z * 20,
              round(20 + Math.sin(z) * 2, 2),
              round(Math.cos(x) * 6, 2),
              round(Math.sin(x) * 5 * (1 - z / 6), 2),
            ]);
      return toTsv(["X (cm)", "Y (cm)", "Z (cm)", "Dòng X (cm/s)", "Dòng Y (cm/s)", "Dòng Z (cm/s)"], rows);
    },
    tankSection: () => {
      const rows = [];
      for (let x = 0; x <= 10; x++)
        for (let y = 0; y <= 6; y++)
          rows.push([
            x * 10,
            y * 10,
            round(24 - (y - 3) ** 2 * 1.8 + Math.sin(x / 2) * 2.5, 2),
            round(Math.sin(x / 1.6) * 7 * Math.cos((y - 3) / 3), 2),
          ]);
      return toTsv(["X (cm)", "Y (cm)", "Dòng X (cm/s)", "Dòng Y (cm/s)"], rows);
    },

    /* ---------- coverlay, lamination, stiffener ---------- */
    peelFactorial: () => {
      const random = createRandom(11);
      const rows = [];
      for (const heat of [160, 180])
        for (const pressure of [2, 3])
          for (const minutes of [60, 90])
            times(3, (run) =>
              rows.push([
                heat,
                pressure,
                minutes,
                run + 1,
                round(
                  10 +
                    (heat - 170) * 0.085 +
                    (pressure - 2.5) * 1.3 +
                    (minutes - 75) * 0.016 +
                    (heat - 170) * (pressure - 2.5) * 0.06 +
                    random.normal() * 0.22,
                  2,
                ),
              ]),
            );
      return toTsv(
        ["Nhiệt độ ép (°C)", "Áp lực (MPa)", "Thời gian (phút)", "Lần lặp", "Lực bóc (N/cm)"],
        rows,
      );
    },
    peelSplitPlot: () => {
      const random = createRandom(41);
      const rows = [];
      times(4, (lot) =>
        [150, 165, 180].forEach((heat) => {
          const press = random.normal() * 0.25;
          ["Keo A", "Keo B", "Keo C"].forEach((glue, index) =>
            rows.push([
              `Lô ${lot + 1}`,
              heat,
              glue,
              round(
                9.5 +
                  lot * 0.15 +
                  (heat - 165) * 0.04 +
                  [0, 0.8, 0.35][index] +
                  press +
                  random.normal() * 0.16,
                2,
              ),
            ]),
          );
        }),
      );
      return toTsv(["Lô vật liệu", "Nhiệt độ ép (°C)", "Loại keo", "Lực bóc (N/cm)"], rows);
    },
    adhesiveMix: () => {
      const random = createRandom(127);
      const points = [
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
      ];
      return toTsv(
        ["Nhựa A", "Nhựa B", "Chất độn", "Lực bóc (N/cm)"],
        points.flatMap(([first, second, third]) =>
          times(2, () => {
            const a = +round(first, 4);
            const b = +round(second, 4);
            return [
              a.toFixed(4),
              b.toFixed(4),
              round(1 - a - b, 4),
              round(
                first * 9 +
                  second * 7 +
                  third * 5 +
                  first * second * 9 +
                  second * third * 3 +
                  random.normal() * 0.15,
                2,
              ),
            ];
          }),
        ),
      );
    },
    coverlayOffset: () => {
      const random = createRandom(43);
      return toTsv(
        ["Tấm", "Lệch X (µm)", "Lệch Y (µm)", "Độ lệch (µm)"],
        times(50, (index) => {
          const x = 18 + random.normal() * 16;
          const y = -10 + random.normal() * 14;
          return [index + 1, round(x, 1), round(y, 1), round(Math.hypot(x, y), 1)];
        }),
      );
    },
    offsetSequence: () =>
      toTsv(
        ["Lệch X (µm)", "Lệch Y (µm)"],
        times(16, (index) => [
          round(Math.cos(index / 2.6) * 22 + 6, 1),
          round(16 + Math.sin(index / 2.6) * 16, 1),
        ]),
      ),
    offsetDirections: () =>
      toTsv(
        ["Góc lệch (độ)", "Độ lệch (µm)"],
        [
          [20, 32],
          [75, 45],
          [110, 21],
          [160, 36],
          [215, 62],
          [230, 71],
          [245, 55],
          [300, 26],
        ],
      ),
    stiffenerAngle: () => {
      const random = createRandom(199);
      return toTsv(
        ["Góc lệch stiffener (độ)"],
        times(80, (index) => [
          round((720 + (index % 3 ? 210 + random.normal() * 28 : random.uniform() * 360)) % 360, 0),
        ]),
      );
    },
    viaRoundness: () => {
      const random = createRandom(229);
      return toTsv(
        ["Góc (độ)", "Bán kính lỗ (µm)", "Độ nhám thành lỗ (µm)"],
        times(37, (index) => {
          const angle = (index * 10 * Math.PI) / 180;
          return [
            index * 10,
            round(37.5 + Math.cos(angle * 2) * 4 + Math.cos(angle) * 1.5 + random.normal() * 0.3, 1),
            round(1.2 + Math.abs(Math.sin(angle)) * 0.9, 2),
          ];
        }),
      );
    },
    shrinkage: () => {
      const random = createRandom(97);
      return toTsv(
        ["Mã tấm", "MD trước ép (%)", "MD sau ép (%)"],
        times(20, (index) => {
          const before = -0.02 + random.normal() * 0.012;
          return [`T${two(index + 1)}`, round(before, 4), round(before - 0.018 + random.normal() * 0.009, 4)];
        }),
      );
    },
    shrinkageLots: () => {
      const random = createRandom(59);
      return toTsv(
        ["Lô PI", "Co giãn TD (%)"],
        [-0.05, -0.048, -0.022, -0.052].flatMap((mean, lot) =>
          times(15, () => [`Lô ${lot + 1}`, round(mean + random.normal() * 0.011, 4)]),
        ),
      );
    },
    pressHeat: () =>
      toTsv(
        times(10, (index) => `Cột ${index + 1}`),
        times(10, (row) =>
          times(10, (column) => round(172 + Math.exp(-((column - 6) ** 2 + (row - 3) ** 2) / 9) * 9, 1)),
        ),
      ),
    ovenVolume: () => {
      const rows = [];
      for (let x = 0; x <= 8; x++)
        for (let y = 0; y <= 6; y++)
          for (let z = 0; z <= 5; z++)
            rows.push([
              x * 10,
              y * 10,
              z * 10,
              round(152 - ((x * 10 - 45) ** 2 + (y * 10 - 28) ** 2) * 0.0026 - (z * 10 - 24) ** 2 * 0.004, 1),
            ]);
      return toTsv(["X (cm)", "Y (cm)", "Cao (cm)", "Nhiệt độ lò (°C)"], rows);
    },
    punchWear: () => {
      const random = createRandom(6);
      return toTsv(
        ["Thứ tự", "Bề rộng biên dạng (mm)"],
        times(70, (index) => [
          index + 1,
          round(12 + random.normal() * 0.006 + (index > 44 ? (index - 44) * 0.0006 : 0), 4),
        ]),
      );
    },

    /* ---------- surface finish ---------- */
    goldThickness: () => {
      const random = createRandom(89);
      return toTsv(
        ["Vị trí đo", "Chiều dày Au (µm)"],
        times(90, (index) => [index + 1, round(0.034 + Math.exp(-3.6 + random.normal() * 0.45), 4)]),
      );
    },
    nickelThickness: () => {
      const random = createRandom(47);
      return toTsv(
        ["Vị trí đo", "Chiều dày Ni (µm)"],
        times(80, (index) => [index + 1, round(4.12 + random.normal() * 0.28, 2)]),
      );
    },
    nickelTwoBaths: () => {
      const random = createRandom(109);
      return toTsv(
        ["Bể Ni", "Chiều dày Ni (µm)"],
        times(120, (index) =>
          index % 2
            ? ["Bể 2", round(4.9 + random.normal() * 0.18, 2)]
            : ["Bể 1", round(3.9 + random.normal() * 0.18, 2)],
        ),
      );
    },
    warpage: () =>
      toTsv(
        ["X (mm)", "Y (mm)", "Độ vênh (µm)"],
        times(25, (index) => {
          const column = index % 5;
          const row = Math.floor(index / 5);
          return [column * 50, row * 50, round(180 - ((column - 2) ** 2 + (row - 2) ** 2) * 21, 0)];
        }),
      ),
    suppliers: () =>
      toTsv(
        ["Lực bóc", "Co giãn", "Chiều dày", "Ngoại quan", "Giao hàng"],
        [
          [9, 7, 8, 9, 6],
          [6, 8, 7, 5, 9],
          [8, 8, 9, 8, 8],
          [5, 4, 6, 7, 9],
          [9, 9, 7, 6, 5],
          [7, 6, 8, 9, 7],
        ],
      ),

    /* ---------- electrical test, reliability ---------- */
    yieldLots: () => {
      const random = createRandom(71);
      return toTsv(
        ["Lô", "Tấm", "Yield điện (%)"],
        [97.6, 97.9, 97.5, 96.4, 97.8].flatMap((mean, lot) =>
          times(12, (index) => [`Lô ${lot + 1}`, index + 1, round(mean + random.normal() * 0.38, 2)]),
        ),
      );
    },
    viaResistance: () => {
      const random = createRandom(79);
      return toTsv(
        ["Tháng", "Điện trở chuỗi via (mΩ)"],
        [
          ["2026-08", 100, 3.4],
          ["2026-09", 100.6, 3.3],
          ["2026-10", 101.2, 3.5],
          ["2026-11", 106.5, 4.1],
        ].flatMap(([month, mean, spread]) =>
          times(30, () => [month, round(mean + random.normal() * spread, 1)]),
        ),
      );
    },
    bendLife: () => {
      const random = createRandom(42);
      return toTsv(
        ["Mã mẫu", "Số chu kỳ uốn (nghìn)", "Hỏng = 1"],
        times(40, (index) => {
          const life = 130 * (-Math.log(random.uniform())) ** (1 / 2.6);
          return [`U${two(index + 1)}`, round(Math.min(life, 200), 1), life > 200 ? 0 : 1];
        }),
      );
    },
    copperTypes: () => {
      const random = createRandom(163);
      const rows = [];
      [
        ["Đồng ED", 75],
        ["Đồng RA", 150],
      ].forEach(([foil, scale]) =>
        times(20, () => {
          const life = scale * (-Math.log(random.uniform())) ** (1 / 2.3);
          rows.push([foil, round(Math.min(life, 200), 1), life > 200 ? 0 : 1]);
        }),
      );
      return toTsv(["Loại đồng", "Số chu kỳ uốn (nghìn)", "Hỏng = 1"], rows);
    },
    insulationLife: () => {
      const random = createRandom(113);
      return toTsv(
        ["Nhiệt độ thử (°C)", "Tuổi thọ cách điện (giờ)"],
        [
          [85, 5200],
          [105, 2100],
          [125, 930],
        ].flatMap(([heat, scale]) =>
          times(12, () => [heat, round(scale * (-Math.log(random.uniform())) ** (1 / 2.4), 0)]),
        ),
      );
    },
    noFailure: () =>
      toTsv(
        ["Số chu kỳ uốn (nghìn)", "Số mẫu"],
        [
          [50, 4],
          [80, 6],
          [100, 10],
        ],
      ),

    /* ---------- measurement systems ---------- */
    microscopeGrr: () => {
      const random = createRandom(103);
      const parts = times(10, () => 50 + random.normal() * 2.6);
      const rows = [];
      times(2, (run) =>
        times(3, (person) =>
          parts.forEach((value, part) =>
            rows.push([
              `M${two(part + 1)}`,
              `NV${person + 1}`,
              run + 1,
              round(value + [0, 0.25, -0.2][person] + random.normal() * 0.32, 2),
            ]),
          ),
        ),
      );
      return toTsv(["Mẫu", "Người đo", "Lần đo", "Bề rộng mạch (µm)"], rows);
    },
    microscopeMaster: () => {
      const random = createRandom(149);
      return toTsv(
        ["Lần đo", "Số đo mẫu chuẩn (µm)"],
        times(50, (index) => [index + 1, round(50.1 + random.normal() * 0.32, 2)]),
      );
    },
    aoiRepeat: () => {
      const random = createRandom(167);
      return toTsv(
        ["Mẫu", "Lần 1 (µm)", "Lần 2 (µm)", "Lần 3 (µm)"],
        times(25, (index) => {
          const value = 50 + random.normal() * 2.4;
          return [index + 1, ...times(3, () => round(value + random.normal() * 0.25, 2))];
        }),
      );
    },
    microscopeScale: () => {
      const random = createRandom(173);
      return toTsv(
        ["Giá trị chuẩn (µm)", "Lần đo", "Số đo (µm)"],
        [25, 50, 75, 100, 150].flatMap((reference) =>
          times(10, (index) => [
            reference,
            index + 1,
            round(reference + (reference - 60) * 0.008 + random.normal() * 0.25, 2),
          ]),
        ),
      );
    },
    destructivePeel: () => {
      const random = createRandom(23);
      const rows = [];
      times(3, (person) =>
        times(5, (part) => {
          const mean = 12 + person * 0.04 + random.normal() * 0.75;
          times(3, (run) =>
            rows.push([
              `NV${person + 1}`,
              `N${person + 1}-${part + 1}`,
              run + 1,
              round(mean + random.normal() * 0.14, 2),
            ]),
          );
        }),
      );
      return toTsv(["Người đo", "Mẫu", "Lần đo", "Lực bóc (N/cm)"], rows);
    },
    xrfReadings: () => {
      const random = createRandom(179);
      return toTsv(
        ["Lần đo", "Số đọc (µm)"],
        times(10, (index) => [index + 1, round(4.02 + random.normal() * 0.018, 3)]),
      );
    },
    laboratories: () =>
      toTsv(
        ["Phòng đo", "Kết quả (µm)", "U phòng đo", "Giá trị chuẩn (µm)", "U chuẩn"],
        [
          ["PT-01", 4.042, 0.036, 4.02, 0.016],
          ["PT-02", 4.008, 0.03, 4.02, 0.016],
          ["PT-03", 4.084, 0.038, 4.02, 0.016],
          ["PT-04", 4.026, 0.044, 4.02, 0.016],
          ["PT-05", 3.992, 0.024, 4.02, 0.016],
          ["PT-06", 4.016, 0.032, 4.02, 0.016],
        ],
      ),
    proficiency: () =>
      toTsv(
        ["Phòng thử", "Chiều dày Ni (µm)"],
        [4.02, 4.06, 3.96, 4.4, 4, 4.1, 3.82, 4.04, 3.98, 4.08].map((value, index) => [
          `PT-${two(index + 1)}`,
          value.toFixed(2),
        ]),
      ),
    peelSensor: () => {
      const random = createRandom(181);
      return toTsv(
        ["Lực chuẩn (N)", "Tín hiệu (mV)"],
        [0, 4, 8, 12, 16, 20].flatMap((force) =>
          times(3, () => [force, round(0.12 + force * 0.251 + random.normal() * 0.012, 3)]),
        ),
      );
    },
    uncertaintyBudget: () =>
      toTsv(
        ["Thành phần", "Giá trị (µm)", "Số chia", "Hệ số nhạy", "Bậc tự do"],
        [
          ["Độ lặp lại", 0.18, "chuẩn", 1, 9],
          ["Thước chuẩn", 0.25, 2, 1, 60],
          ["Độ phân giải", 0.1, "chữ nhật", 1, 1000],
          ["Dò cạnh ảnh", 0.45, "chữ nhật", 1, 50],
        ],
      ),
    training: () => {
      const random = createRandom(157);
      return toTsv(
        ["Học viên", "Điểm trước", "Điểm sau"],
        times(18, (index) => {
          const before = 45 + random.uniform() * 30;
          return [
            `HV${index + 1}`,
            round(before, 0),
            round(Math.min(98, before + 14 + random.normal() * 6), 0),
          ];
        }),
      );
    },
    trainingMethods: () => {
      const random = createRandom(151);
      return toTsv(
        ["Cách đào tạo", "Điểm trước", "Điểm sau"],
        [
          ["Cách cũ", 4],
          ["Cách mới", 11],
        ].flatMap(([method, gain]) =>
          times(16, () => {
            const before = 48 + random.normal() * 9;
            return [method, round(before, 1), round(18 + before * 0.72 + gain + random.normal() * 3, 1)];
          }),
        ),
      );
    },
    shiftFatigue: () => {
      const random = createRandom(61);
      const rows = [];
      times(10, (person) => {
        const base = random.normal() * 2.2;
        [0, 2, 4, 8].forEach((hour, index) =>
          rows.push([
            `CN${person + 1}`,
            `${hour} giờ`,
            round(38 + base + [0, 1.2, 2.9, 5.4][index] + random.normal() * 0.8, 1),
          ]),
        );
      });
      return toTsv(["Công nhân", "Thời điểm trong ca", "Thời gian dán (s)"], rows);
    },

    /* ---------- rigid boards, rigid-flex, SMT on FPC ---------- */
    impedance: () => {
      const random = createRandom(13);
      const rows = [];
      times(20, (group) =>
        times(5, () =>
          rows.push([
            `2026-11-${two(2 + Math.floor(group / 2))}`,
            group + 1,
            round(50.4 + random.normal() * 0.98, 2),
          ]),
        ),
      );
      return toTsv(["Ngày", "Nhóm con", "Trở kháng (Ω)"], rows);
    },
    impedanceCoupons: () => {
      const random = createRandom(19);
      return toTsv(
        ["Mã coupon", "Trở kháng (Ω)"],
        times(30, (index) => [`C${two(index + 1)}`, round(51.4 + random.normal() * 1.9, 2)]),
      );
    },
    solderPaste: () => {
      const random = createRandom(17);
      const rows = [];
      times(20, (group) =>
        times(5, () =>
          rows.push([
            `2026-11-${two(2 + Math.floor(group / 2))}`,
            group % 2 ? "Đêm" : "Ngày",
            group + 1,
            round(102 + random.normal() * 5.4, 1),
          ]),
        ),
      );
      return toTsv(["Ngày", "Ca", "Nhóm con", "Thể tích kem hàn (%)"], rows);
    },
    reflow: () => {
      const random = createRandom(71);
      return toTsv(
        ["Nhiệt độ đỉnh (°C)", "Kết quả"],
        times(80, (index) => {
          const heat = 228 + (index % 20) * 1.5;
          return [heat.toFixed(1), random.uniform() < 1 / (1 + Math.exp((heat - 240) / 3.2)) ? "NG" : "OK"];
        }),
      );
    },
    shiftRelease: () => {
      const random = createRandom(97);
      const rows = [];
      [
        ["Bề rộng mạch (µm)", 40, 60, 50, 1.8],
        ["Đường kính lỗ (µm)", 68, 82, 75.4, 1.3],
        ["Lệch coverlay (µm)", -100, 100, 31, 24],
      ].forEach(([name, low, high, mean, spread]) =>
        ["Sáng", "Chiều", "Đêm"].forEach((shift, index) =>
          rows.push([
            "28/12/2026",
            shift,
            name,
            low,
            high,
            ...times(5, () => round(mean + (index === 2 ? spread * 0.8 : 0) + random.normal() * spread, 1)),
          ]),
        ),
      );
      return toTsv(
        ["Ngày", "Ca", "Đặc tính", "LSL", "USL", "Mẫu 1", "Mẫu 2", "Mẫu 3", "Mẫu 4", "Mẫu 5"],
        rows,
      );
    },
    shortCauses: () =>
      toTsv(
        ["Nhóm", "Nguyên nhân"],
        [
          ["Người", "Thao tác dán film sai"],
          ["Người", "Đổi ca giữa lô"],
          ["Máy", "Vòi phun ăn mòn tắc"],
          ["Máy", "Lệch đèn phơi"],
          ["Vật liệu", "Dry film quá hạn"],
          ["Vật liệu", "Đồng dày không đều"],
          ["Phương pháp", "Hiện chưa đủ"],
          ["Phương pháp", "Tốc độ băng tải cao"],
          ["Đo lường", "Ngưỡng AOI quá rộng"],
          ["Môi trường", "Bụi phòng vàng"],
        ],
      ),

    /* ---------- project: a new laser drilling machine ---------- */
    fatHoles: () => {
      const random = createRandom(301);
      return toTsv(
        ["Thứ tự lỗ", "Đường kính lỗ FAT (µm)"],
        times(50, (index) => [index + 1, round(75.2 + random.normal() * 0.95, 2)]),
      );
    },
    satHoles: () => {
      const rows = [];
      [
        ["FAT", 75.2, 0.95, 301],
        ["SAT lần 1", 78, 1.15, 307],
        ["SAT lần 2", 75.3, 0.9, 309],
      ].forEach(([run, mean, spread, seed]) => {
        const random = createRandom(seed);
        times(50, (index) => rows.push([run, index + 1, round(mean + random.normal() * spread, 2)]));
      });
      return toTsv(["Lần chạy", "Thứ tự lỗ", "Đường kính lỗ (µm)"], rows);
    },
    holeMaster: () => {
      const random = createRandom(311);
      return toTsv(
        ["Lần đo", "Số đo lỗ chuẩn (µm)"],
        times(50, (index) => [index + 1, round(75.06 + random.normal() * 0.17, 2)]),
      );
    },
    holeMasterWeeks: () => {
      const random = createRandom(313);
      const rows = [];
      times(16, (week) => {
        const mean = 75.04 + random.normal() * 0.03 + Math.max(0, week - 10) * 0.025;
        times(5, (run) => rows.push([`W${two(week + 1)}`, run + 1, round(mean + random.normal() * 0.14, 2)]));
      });
      return toTsv(["Tuần", "Lần", "Số đo lỗ chuẩn (µm)"], rows);
    },
    holeGrr: () => {
      const random = createRandom(317);
      const rows = [];
      times(3, (run) =>
        times(3, (person) =>
          times(10, (part) =>
            rows.push([
              `L${two(part + 1)}`,
              `Người ${person + 1}`,
              run + 1,
              round(70.6 + part * 1.05 + [0, 0.15, -0.12][person] + random.normal() * 0.2, 2),
            ]),
          ),
        ),
      );
      return toTsv(["Lỗ", "Người đo", "Lần", "Số đo (µm)"], rows);
    },
    holeCharacteristics: () => {
      const random = createRandom(331);
      return toTsv(
        [
          "Đường kính miệng lỗ (µm)",
          "Đường kính đáy lỗ (µm)",
          "Độ méo (µm)",
          "Lệch vị trí (µm)",
          "Lẹm keo (µm)",
        ],
        times(50, () => [
          round(75.2 + random.normal() * 0.95, 2),
          round(64.1 + random.normal() * 1, 2),
          round(1.6 + Math.abs(random.normal()) * 0.5, 2),
          round(6.5 + random.normal() * 1.4, 2),
          round(2.4 + random.normal() * 0.45, 2),
        ]),
      );
    },
    holeProduction: () => {
      const random = createRandom(337);
      const rows = [];
      times(25, (group) => {
        const mean = 75.3 + random.normal() * 0.35;
        times(5, () =>
          rows.push([
            `2027-03-0${1 + Math.floor(group / 5)}`,
            group + 1,
            round(mean + random.normal() * 1.15, 2),
          ]),
        );
      });
      return toTsv(["Ngày", "Nhóm con", "Đường kính lỗ (µm)"], rows);
    },
    lensDrift: () => {
      const random = createRandom(347);
      const rows = [];
      times(20, (group) =>
        times(5, () =>
          rows.push([
            group + 1,
            rows.length + 1,
            round(72.2 + (group % 10) * 0.62 + random.normal() * 0.75, 2),
          ]),
        ),
      );
      return toTsv(["Nhóm con", "Thứ tự mẫu", "Đường kính lỗ SOP (µm)"], rows);
    },
    machineDemand: () =>
      toTsv(
        ["Sản phẩm", "Sản lượng năm (tấm)", "Chu kỳ (s)", "Số lần đổi mã"],
        [
          ["FPC 2 lớp", 120000, 90, 24],
          ["FPC 4 lớp", 55000, 110, 18],
          ["Rigid-flex", 30000, 75, 12],
        ],
      ),
    registrationChain: () =>
      toTsv(
        ["Kích thước", "Danh nghĩa (mm)", "Sai lệch trên (mm)", "Sai lệch dưới (mm)", "Chiều"],
        [
          ["Nửa cửa sổ coverlay", 0.325, 0.02, -0.02, 1],
          ["Nửa pad", 0.25, 0.015, -0.015, -1],
          ["Lệch dán coverlay", 0, 0.05, -0.05, 1],
          ["Co giãn vật liệu", 0, 0.02, -0.02, 1],
        ],
      ),
    vendors: () =>
      toTsv(
        ["Tiêu chí", "Trọng số", "Tối thiểu", "Nhà thầu A", "Nhà thầu B", "Nhà thầu C"],
        [
          ["Năng lực đường kính lỗ (Cmk)", 30, 3, 5, 4, 2],
          ["Chu kỳ, nạp tấm tự động", 20, 3, 4, 5, 4],
          ["Độ chính xác vị trí", 20, 3, 5, 4, 3],
          ["Giá mua, chi phí nguồn laser", 15, 2, 2, 4, 5],
          ["Hỗ trợ kỹ thuật tại chỗ", 15, 3, 3, 5, 2],
        ],
      ),
    drillFmea: () =>
      toTsv(
        ["Trạm", "Kiểu lỗi", "S", "O", "D", "Biện pháp"],
        [
          ["Nạp tấm", "Tấm nhăn khi hút", 5, 4, 4, "Đổi cốc hút mềm"],
          ["Định vị", "Lệch điểm chuẩn", 8, 5, 5, ""],
          ["Khoan laser", "Năng lượng trôi, lỗ nhỏ", 9, 4, 6, "Đo năng lượng mỗi tấm"],
          ["Hút bụi", "Muội bám đáy lỗ", 7, 5, 4, "Cảnh báo áp suất hút"],
          ["Đo lỗ", "Bụi che ống kính", 7, 4, 7, ""],
          ["Dỡ tấm", "Lẫn hàng đạt và hỏng", 8, 2, 3, "Khoá khay hàng hỏng"],
        ],
      ),
    drillLine: () =>
      toTsv(
        ["Trạm", "Chu kỳ (s)", "Dao động (%)", "MTBF (phút)", "MTTR (phút)", "Đệm"],
        [
          ["Nạp tấm", 72, 5, 360, 8, 5],
          ["Khoan laser", 90, 4, 240, 12, 4],
          ["Làm sạch lỗ", 78, 6, 300, 10, 4],
          ["Đo, dỡ tấm", 65, 5, 420, 6, 0],
        ],
      ),
    fatStops: () =>
      toTsv(
        ["Nguyên nhân", "Dừng (phút)"],
        [
          ["Hút hai tấm", 4.5],
          ["Báo lỗi cửa", 2],
          ["Hút hai tấm", 6],
          ["Cân năng lượng", 5],
          ["Mất điểm chuẩn", 3.5],
        ],
      ),
    satStops: () =>
      toTsv(
        ["Nguyên nhân", "Dừng (phút)"],
        [
          ["Khí nén tụt áp", 9],
          ["Hút hai tấm", 5],
          ["Khí nén tụt áp", 12],
          ["Mất kết nối băng tải", 7],
          ["Hút hai tấm", 4],
          ["Khí nén tụt áp", 8],
          ["Cân năng lượng", 5],
        ],
      ),
    requirements: () =>
      toTsv(
        ["Yêu cầu", "Dấu", "Giới hạn", "Bắt buộc", "FAT", "SAT", "Object release", "Line release"],
        [
          ["Cmk đường kính lỗ", "≥", 1.67, "x", "2.08", "1.39", "2.64", ""],
          ["Cgk thiết bị đo", "≥", 1.33, "x", "3.00", "2.90", "2.95", ""],
          ["Chu kỳ (s)", "≤", 90, "x", "88.3", "93.1", "89.0", ""],
          ["Độ sẵn sàng (%)", "≥", 95, "x", "95.6", "89.6", "96.2", ""],
          ["Tỉ lệ đạt (%)", "≥", 99, "x", "99.5", "98.6", "99.3", ""],
          ["Dừng khẩn cấp (số lỗi)", "≤", 0, "x", "0", "0", "0", ""],
          ["Độ ồn (dB)", "≤", 75, "", "71", "74", "74", ""],
          ["Thời gian đổi mã (phút)", "≤", 15, "", "13", "18", "16", ""],
          ["Khí nén (m³/h)", "≤", 25, "", "21", "24", "24", ""],
        ],
      ),
    openItems: () =>
      toTsv(
        ["Nội dung", "Mức", "Phụ trách", "Hạn", "Trạng thái"],
        [
          ["Khoá cửa chưa ngắt nguồn laser", "A", "Nhà thầu", "2027-03-05", "xong"],
          ["Chỉnh lại tiêu cự sau lắp đặt", "A", "Quy trình", "2027-03-08", "xong"],
          ["Bình tích khí riêng cho máy", "A", "Bảo trì", "2027-03-12", "đang làm"],
          ["Bàn giao bản sao PLC, thông số", "B", "Nhà thầu", "2027-03-15", "đang làm"],
          ["Danh mục phụ tùng và giá", "B", "Bảo trì", "2027-03-10", "đang làm"],
          ["Giấy hiệu chuẩn thước đo", "B", "Chất lượng", "2027-03-18", "xong"],
          ["Hướng dẫn xử lý kẹt tấm", "B", "Quy trình", "", "đang làm"],
          ["Giảm thời gian đổi mã", "C", "Quy trình", "2027-04-20", "đang làm"],
          ["Nhãn đường ống hút bụi", "C", "", "2027-03-25", "đang làm"],
        ],
      ),
    ownership: () =>
      toTsv(
        ["Khoản chi", "Lúc chi", "Nhà thầu A", "Nhà thầu B", "Nhà thầu C"],
        [
          ["Giá máy", "một lần", 6200, 7100, 5400],
          ["Vận chuyển, lắp đặt", "một lần", 350, 280, 420],
          ["Đào tạo, phụ tùng ban đầu", "một lần", 180, 240, 90],
          ["Điện, khí nén", "mỗi năm", 310, 240, 380],
          ["Bảo trì, nguồn laser", "mỗi năm", 220, 170, 390],
          ["Dừng máy đột xuất", "mỗi năm", 260, 150, 520],
          ["Hàng lỗi", "mỗi năm", 140, 90, 210],
          ["Bán lại máy cũ", "cuối kỳ", -600, -900, -300],
        ],
      ),
    drillOee: () =>
      toTsv(
        [
          "Ngày",
          "Kế hoạch (phút)",
          "Dừng (phút)",
          "Chu kỳ chuẩn (s)",
          "Tổng làm ra",
          "Hàng đạt",
          "Đổi mã",
          "Hỏng máy",
          "Cân năng lượng",
          "Chờ tấm",
        ],
        [
          ["2027-04-01", 480, 70, 90, 263, 262, 30, 18, 12, 10],
          ["2027-04-02", 480, 44, 90, 274, 272, 30, 0, 8, 6],
          ["2027-04-03", 480, 47, 90, 278, 277, 35, 0, 12, 0],
          ["2027-04-04", 480, 59, 90, 274, 273, 30, 18, 5, 6],
          ["2027-04-05", 480, 50, 90, 276, 274, 35, 0, 5, 10],
          ["2027-04-06", 480, 82, 90, 259, 256, 35, 42, 5, 0],
          ["2027-04-07", 480, 46, 90, 283, 282, 35, 0, 5, 6],
          ["2027-04-08", 480, 92, 90, 245, 242, 35, 42, 5, 10],
          ["2027-04-09", 480, 47, 90, 276, 274, 35, 0, 12, 0],
          ["2027-04-10", 480, 85, 90, 254, 252, 25, 42, 12, 6],
        ],
      ),
  };

  /* Vietnamese words of the tables and their English form; numbered names ("Bể 2") are matched by the word */
  const TERMS = {
    Ngày: "Date",
    Ca: "Shift",
    "Nhóm con": "Subgroup",
    "Vị trí trên tấm": "Panel position",
    "Bề rộng mạch (µm)": "Line width (µm)",
    Đêm: "Night",
    Tấm: "Panel",
    "Nhiệt độ dung dịch (°C)": "Bath temperature (°C)",
    "Loại lỗi": "Defect",
    "Khuyết mạch": "Mouse bite",
    "Hở mạch": "Open",
    "Ngắn mạch": "Short",
    "Đồng thừa": "Excess copper",
    "Thứ tự tấm": "Panel no.",
    "Bề rộng mạch TB (µm)": "Mean line width (µm)",
    "Tốc độ cài (m/phút)": "Set speed (m/min)",
    "Tốc độ đo (m/phút)": "Measured speed (m/min)",
    "Số hạt ≥ 0,5 µm (hạt/m³)": "Particles ≥ 0.5 µm (1/m³)",
    "Mã hàng": "Part",
    "Cỡ mẫu n": "Sample size n",
    "Trung bình (µm)": "Mean (µm)",
    "Độ lệch chuẩn (µm)": "Std dev (µm)",
    "Thứ tự": "No.",
    "Danh định (µm)": "Nominal (µm)",
    "Số lỗi": "Defects",
    Xước: "Scratch",
    "Dị vật": "Foreign matter",
    Khác: "Other",
    Lô: "Lot",
    "Số pcs lỗi": "Bad pcs",
    "Số pcs kiểm": "Checked pcs",
    Sáng: "Morning",
    Chiều: "Afternoon",
    "Vùng trên tấm": "Panel zone",
    "Tỉ lệ kỳ vọng": "Expected share",
    "Trái trên": "Top left",
    "Phải trên": "Top right",
    "Trái dưới": "Bottom left",
    "Phải dưới": "Bottom right",
    "Giai đoạn": "Stage",
    "Trước cải tiến": "Before",
    "Sau cải tiến": "After",
    "Chuyền AOI": "AOI line",
    "Hàng đạt (tấm)": "Good (panels)",
    "Hàng lỗi (tấm)": "Bad (panels)",
    "Ngày thứ": "Day",
    "Người kiểm": "Inspector",
    "Mã mẫu": "Sample",
    "Lần kiểm": "Run",
    "Kết quả đánh giá": "Rating",
    "Đáp án chuẩn": "Reference",
    "KTV-1": "INS-1",
    "KTV-2": "INS-2",
    "KTV-3": "INS-3",
    "Thứ tự lỗ": "Hole no.",
    "Đường kính lỗ (µm)": "Hole diameter (µm)",
    "Đầu laser": "Laser head",
    "Đầu A": "Head A",
    "Đầu B": "Head B",
    "Đầu C": "Head C",
    "Máy khoan": "Drill",
    "Sản lượng (tấm)": "Output (panels)",
    "Dừng (phút)": "Stop (min)",
    Giờ: "Hour",
    "Số lần dừng máy": "Machine stops",
    "Tồn trước mạ (tấm)": "Stock before plating (panels)",
    "Thời gian (s)": "Time (s)",
    "Độ rung (mm/s)": "Vibration (mm/s)",
    "Bể mạ": "Plating tank",
    "Mật độ dòng (A/dm²)": "Current density (A/dm²)",
    "Thời gian mạ (phút)": "Plating time (min)",
    "Nhiệt độ (°C)": "Temperature (°C)",
    "Chiều dày Cu (µm)": "Cu thickness (µm)",
    "Chênh lệch dày (%)": "Thickness range (%)",
    "Vị trí đo": "Position",
    Trái: "Left",
    Giữa: "Centre",
    Phải: "Right",
    "Bộ nguồn": "Rectifier",
    "Nguồn cũ": "Old",
    "Nguồn mới": "New",
    "Mẻ dung dịch": "Batch",
    "Mẫu trong mẻ": "Bottle",
    "Lần đo": "Reading",
    "Dòng X (cm/s)": "Flow X (cm/s)",
    "Dòng Y (cm/s)": "Flow Y (cm/s)",
    "Dòng Z (cm/s)": "Flow Z (cm/s)",
    "Nhiệt độ ép (°C)": "Press temperature (°C)",
    "Áp lực (MPa)": "Pressure (MPa)",
    "Thời gian (phút)": "Time (min)",
    "Lần lặp": "Replicate",
    "Lực bóc (N/cm)": "Peel strength (N/cm)",
    "Lô vật liệu": "Material lot",
    "Loại keo": "Adhesive",
    "Keo A": "Adhesive A",
    "Keo B": "Adhesive B",
    "Keo C": "Adhesive C",
    "Nhựa A": "Resin A",
    "Nhựa B": "Resin B",
    "Chất độn": "Filler",
    "Lệch X (µm)": "Offset X (µm)",
    "Lệch Y (µm)": "Offset Y (µm)",
    "Độ lệch (µm)": "Offset (µm)",
    "Góc lệch (độ)": "Offset angle (deg)",
    "Góc lệch stiffener (độ)": "Stiffener offset angle (deg)",
    "Góc (độ)": "Angle (deg)",
    "Bán kính lỗ (µm)": "Hole radius (µm)",
    "Độ nhám thành lỗ (µm)": "Wall roughness (µm)",
    "Mã tấm": "Panel ID",
    "MD trước ép (%)": "MD before (%)",
    "MD sau ép (%)": "MD after (%)",
    "Lô PI": "PI lot",
    "Co giãn TD (%)": "TD movement (%)",
    "Cao (cm)": "Height (cm)",
    "Nhiệt độ lò (°C)": "Oven temperature (°C)",
    "Bề rộng biên dạng (mm)": "Outline width (mm)",
    "Chiều dày Au (µm)": "Au thickness (µm)",
    "Chiều dày Ni (µm)": "Ni thickness (µm)",
    "Bể Ni": "Ni tank",
    "Độ vênh (µm)": "Warpage (µm)",
    "Lực bóc": "Peel strength",
    "Co giãn": "Movement",
    "Chiều dày": "Thickness",
    "Ngoại quan": "Appearance",
    "Giao hàng": "Delivery",
    "Yield điện (%)": "Electrical yield (%)",
    Tháng: "Month",
    "Điện trở chuỗi via (mΩ)": "Via chain resistance (mΩ)",
    "Số chu kỳ uốn (nghìn)": "Bend cycles (thousand)",
    "Loại đồng": "Copper foil",
    "Đồng ED": "ED copper",
    "Đồng RA": "RA copper",
    "Nhiệt độ thử (°C)": "Test temperature (°C)",
    "Tuổi thọ cách điện (giờ)": "Insulation life (h)",
    "Số mẫu": "Samples",
    Mẫu: "Sample",
    "Người đo": "Operator",
    "Số đo mẫu chuẩn (µm)": "Master reading (µm)",
    "Lần 1 (µm)": "Run 1 (µm)",
    "Lần 2 (µm)": "Run 2 (µm)",
    "Lần 3 (µm)": "Run 3 (µm)",
    "Giá trị chuẩn (µm)": "Reference (µm)",
    "Số đo (µm)": "Measured (µm)",
    "Số đọc (µm)": "Reading (µm)",
    "Phòng đo": "Laboratory",
    "Kết quả (µm)": "Result (µm)",
    "U phòng đo": "U laboratory",
    "U chuẩn": "U reference",
    "Phòng thử": "Laboratory",
    "Lực chuẩn (N)": "Reference force (N)",
    "Tín hiệu (mV)": "Signal (mV)",
    "Thành phần": "Component",
    "Giá trị (µm)": "Value (µm)",
    "Số chia": "Divisor",
    "Hệ số nhạy": "Sensitivity",
    "Bậc tự do": "Degrees of freedom",
    "Độ lặp lại": "Repeatability",
    chuẩn: "normal",
    "Thước chuẩn": "Reference scale",
    "Độ phân giải": "Resolution",
    "chữ nhật": "rectangular",
    "Dò cạnh ảnh": "Edge detection",
    "Học viên": "Trainee",
    "Điểm trước": "Score before",
    "Điểm sau": "Score after",
    "Cách đào tạo": "Method",
    "Cách cũ": "Old method",
    "Cách mới": "New method",
    "Công nhân": "Worker",
    "Thời điểm trong ca": "Time in shift",
    "Thời gian dán (s)": "Bonding time (s)",
    "0 giờ": "0 h",
    "2 giờ": "2 h",
    "4 giờ": "4 h",
    "8 giờ": "8 h",
    "Trở kháng (Ω)": "Impedance (Ω)",
    "Mã coupon": "Coupon",
    "Thể tích kem hàn (%)": "Paste volume (%)",
    "Nhiệt độ đỉnh (°C)": "Peak temperature (°C)",
    "Kết quả": "Result",
    "Đặc tính": "Characteristic",
    "Lệch coverlay (µm)": "Coverlay offset (µm)",
    Nhóm: "Group",
    "Nguyên nhân": "Cause",
    Người: "People",
    "Thao tác dán film sai": "Film laminated wrongly",
    "Đổi ca giữa lô": "Shift change in a lot",
    Máy: "Machine",
    "Vòi phun ăn mòn tắc": "Blocked etch nozzle",
    "Lệch đèn phơi": "Exposure misaligned",
    "Vật liệu": "Material",
    "Dry film quá hạn": "Expired dry film",
    "Đồng dày không đều": "Uneven copper",
    "Phương pháp": "Method",
    "Hiện chưa đủ": "Under-developed",
    "Tốc độ băng tải cao": "Conveyor too fast",
    "Đo lường": "Measurement",
    "Ngưỡng AOI quá rộng": "AOI limit too wide",
    "Môi trường": "Environment",
    "Bụi phòng vàng": "Dust in yellow room",
    "Đường kính lỗ FAT (µm)": "FAT hole diameter (µm)",
    "Lần chạy": "Run",
    "SAT lần 1": "SAT run 1",
    "SAT lần 2": "SAT run 2",
    "Số đo lỗ chuẩn (µm)": "Master hole reading (µm)",
    Tuần: "Week",
    Lần: "Run",
    Lỗ: "Hole",
    "Đường kính miệng lỗ (µm)": "Top diameter (µm)",
    "Đường kính đáy lỗ (µm)": "Bottom diameter (µm)",
    "Độ méo (µm)": "Ovality (µm)",
    "Lệch vị trí (µm)": "Position error (µm)",
    "Lẹm keo (µm)": "Adhesive undercut (µm)",
    "Thứ tự mẫu": "Sample no.",
    "Đường kính lỗ SOP (µm)": "SOP hole diameter (µm)",
    "Sản phẩm": "Product",
    "Sản lượng năm (tấm)": "Yearly volume (panels)",
    "Chu kỳ (s)": "Cycle (s)",
    "Số lần đổi mã": "Change-overs",
    "FPC 2 lớp": "2-layer FPC",
    "FPC 4 lớp": "4-layer FPC",
    "Kích thước": "Dimension",
    "Danh nghĩa (mm)": "Nominal (mm)",
    "Sai lệch trên (mm)": "Upper (mm)",
    "Sai lệch dưới (mm)": "Lower (mm)",
    "Nửa cửa sổ coverlay": "Half coverlay opening",
    "Nửa pad": "Half pad",
    "Lệch dán coverlay": "Coverlay placement",
    "Co giãn vật liệu": "Material movement",
    "Tiêu chí": "Criterion",
    "Trọng số": "Weight",
    "Tối thiểu": "Minimum",
    "Nhà thầu A": "Supplier A",
    "Nhà thầu B": "Supplier B",
    "Nhà thầu C": "Supplier C",
    "Năng lực đường kính lỗ (Cmk)": "Hole diameter Cmk",
    "Chu kỳ, nạp tấm tự động": "Cycle, auto loading",
    "Độ chính xác vị trí": "Position accuracy",
    "Giá mua, chi phí nguồn laser": "Price, laser source cost",
    "Hỗ trợ kỹ thuật tại chỗ": "Local service",
    Trạm: "Station",
    "Kiểu lỗi": "Failure mode",
    "Biện pháp": "Action",
    "Nạp tấm": "Load panel",
    "Tấm nhăn khi hút": "Panel creased by suction",
    "Đổi cốc hút mềm": "Softer suction cups",
    "Định vị": "Align",
    "Lệch điểm chuẩn": "Fiducial offset",
    "Khoan laser": "Laser drilling",
    "Năng lượng trôi, lỗ nhỏ": "Energy drift, small hole",
    "Đo năng lượng mỗi tấm": "Check energy per panel",
    "Hút bụi": "Dust suction",
    "Muội bám đáy lỗ": "Residue at hole bottom",
    "Cảnh báo áp suất hút": "Suction pressure alarm",
    "Đo lỗ": "Measure hole",
    "Bụi che ống kính": "Dust on lens",
    "Dỡ tấm": "Unload panel",
    "Lẫn hàng đạt và hỏng": "Good and bad mixed",
    "Khoá khay hàng hỏng": "Locked reject tray",
    "Dao động (%)": "Variation (%)",
    "MTBF (phút)": "MTBF (min)",
    "MTTR (phút)": "MTTR (min)",
    Đệm: "Buffer",
    "Làm sạch lỗ": "Hole cleaning",
    "Đo, dỡ tấm": "Measure, unload",
    "Hút hai tấm": "Double pick",
    "Báo lỗi cửa": "Door alarm",
    "Cân năng lượng": "Energy calibration",
    "Mất điểm chuẩn": "Fiducial lost",
    "Khí nén tụt áp": "Air pressure drop",
    "Mất kết nối băng tải": "Conveyor link lost",
    "Yêu cầu": "Requirement",
    Dấu: "Sign",
    "Giới hạn": "Limit",
    "Bắt buộc": "Must",
    "Cmk đường kính lỗ": "Hole diameter Cmk",
    "Cgk thiết bị đo": "Gauge Cgk",
    "Độ sẵn sàng (%)": "Availability (%)",
    "Tỉ lệ đạt (%)": "Good rate (%)",
    "Dừng khẩn cấp (số lỗi)": "Emergency stop (faults)",
    "Độ ồn (dB)": "Noise (dB)",
    "Thời gian đổi mã (phút)": "Change-over (min)",
    "Khí nén (m³/h)": "Compressed air (m³/h)",
    "Nội dung": "Item",
    Mức: "Class",
    "Phụ trách": "Owner",
    Hạn: "Due",
    "Trạng thái": "Status",
    "Khoá cửa chưa ngắt nguồn laser": "Door lock does not cut the laser",
    xong: "done",
    "Nhà thầu": "Supplier",
    "Chỉnh lại tiêu cự sau lắp đặt": "Refocus after installation",
    "Quy trình": "Process",
    "Bình tích khí riêng cho máy": "Own air tank for the machine",
    "Bảo trì": "Maintenance",
    "đang làm": "open",
    "Bàn giao bản sao PLC, thông số": "PLC and parameter backup",
    "Danh mục phụ tùng và giá": "Spare part list with prices",
    "Giấy hiệu chuẩn thước đo": "Scale calibration certificate",
    "Chất lượng": "Quality",
    "Hướng dẫn xử lý kẹt tấm": "Guide for jammed panels",
    "Giảm thời gian đổi mã": "Shorter change-over",
    "Nhãn đường ống hút bụi": "Labels on suction pipes",
    "Khoản chi": "Cost item",
    "Lúc chi": "When",
    "Giá máy": "Machine price",
    "một lần": "once",
    "Vận chuyển, lắp đặt": "Transport, installation",
    "Đào tạo, phụ tùng ban đầu": "Training, first spares",
    "Điện, khí nén": "Power, air",
    "mỗi năm": "yearly",
    "Bảo trì, nguồn laser": "Maintenance, laser source",
    "Dừng máy đột xuất": "Unplanned stops",
    "Hàng lỗi": "Rejects",
    "Bán lại máy cũ": "Resale",
    "cuối kỳ": "end",
    "Kế hoạch (phút)": "Planned (min)",
    "Chu kỳ chuẩn (s)": "Ideal cycle (s)",
    "Tổng làm ra": "Total made",
    "Hàng đạt": "Good",
    "Đổi mã": "Change-over",
    "Hỏng máy": "Breakdown",
    "Chờ tấm": "No panel",
    "Hỏng = 1": "Failed = 1",
    "Máy khoan laser mới": "New laser drill",
    "Hở, ngắn mạch sau ăn mòn": "Opens and shorts after etching",
    "Nguồn laser": "Laser source",
    "Thước đo trên máy": "Machine vision gauge",
    "triệu đồng": "million VND",
  };
  const NUMBERED = {
    Trạm: "Station",
    Khoan: "Drill",
    Bể: "Tank",
    "Vị trí": "Position",
    Mẻ: "Batch",
    Lô: "Lot",
    Cột: "Column",
    Mẫu: "Part",
    Người: "Operator",
  };

  const cache = {};
  const dataset = (name) => (cache[name] ||= DATASETS[name]());
  const inEnglish = () => window.SPCApp && window.SPCApp.pair("en", "vi") === "en";
  const term = (text) => {
    if (TERMS[text]) return TERMS[text];
    const match = /^(.+?) (\d+)$/.exec(text);
    return match && NUMBERED[match[1]] ? `${NUMBERED[match[1]]} ${match[2]}` : text;
  };
  /* an example in the language of the page: column names, names in the cells and the inputs that point to them */
  const localize = (example) => {
    if (!example || !inEnglish()) return example;
    const inputs = Object.entries(example.v || {}).map(([key, value]) => [
      key,
      typeof value !== "string" ? value : value.startsWith("@") ? "@" + term(value.slice(1)) : term(value),
    ]);
    return Object.assign({}, example, {
      csv: String(example.csv)
        .split("\n")
        .map((line) => line.split("\t").map(term).join("\t"))
        .join("\n"),
      v: Object.fromEntries(inputs),
    });
  };
  window.SPCDatasets = { dataset, localize, names: Object.keys(DATASETS) };
  window.SPCBasicExample = () => ({
    table: dataset("lineWidthPanels")
      .split("\n")
      .map((line) => line.split("\t")),
    lsl: "42",
    usl: "58",
  });
})();
