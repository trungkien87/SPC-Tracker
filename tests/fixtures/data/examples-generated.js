/* Example data by chart type (generated with a fixed seed). */
(function () {
  "use strict";

  const SPCExamples = window.SPCExamples;
  const t = (n) => {
    let t = n;
    const i = () => (t = (t * 16807) % 2147483647) / 2147483647;
    return {
      u: i,
      z: () => Math.sqrt(Math.log(i()) * -2) * Math.cos(Math.PI * 2 * i()),
    };
  };
  const i = (n, t) => [n, ...t].map((n) => n.join("\t")).join("\n");
  const h = (n, t) => (Math.round(n * 10 ** t) / 10 ** t).toFixed(t);
  const c = (n, t) =>
    Array.from(
      {
        length: n,
      },
      (n, i) => t(i),
    );
  const e = {};
  const a = (n, t) => () => (e[n] ||= t());
  const o = a("grid", () => {
    const n = [];
    for (let t = 780; t <= 880; t += 10) {
      for (let i = 10; i <= 60; i += 5) {
        n.push([
          t,
          i,
          h(62 - ((t - 838) / 22) ** 2 * 0.9 - ((i - 36) / 16) ** 2 * 1.4 - ((t - 838) * (i - 36)) / 900, 2),
        ]);
      }
    }
    return i(["Nhiệt độ tôi (°C)", "Thời gian giữ (phút)", "Độ cứng (HRC)"], n);
  });
  const s = a("factorial", () => {
    const n = t(11);
    const c = [];
    for (const t of [180, 200]) {
      for (const i of [4, 6]) {
        for (const e of [10, 20]) {
          for (let a = 1; a <= 3; a++) {
            c.push([
              t,
              i,
              e,
              a,
              h(
                42 +
                  (t - 190) * 0.28 +
                  (i - 5) * 2.1 +
                  (e - 15) * 0.12 +
                  (t - 190) * (i - 5) * 0.13 +
                  n.z() * 0.7,
                1,
              ),
            ]);
          }
        }
      }
    }
    return i(["Nhiệt độ (°C)", "Áp lực (bar)", "Thời gian (giây)", "Lần lặp", "Lực bóc mối hàn (N)"], c);
  });
  const r = a("nested", () => {
    const n = t(23);
    const c = [];
    ["Lan", "Minh", "Tuấn"].forEach((t, i) => {
      for (let e = 1; e <= 5; e++) {
        const a = 118 + i * 0.35 + n.z() * 3.2;
        for (let i = 1; i <= 3; i++) {
          c.push([t, `${t[0]}${e}`, i, h(a + n.z() * 0.55, 2)]);
        }
      }
    });
    return i(["Người đo", "Chi tiết", "Lần đo", "Lực phá huỷ (N)"], c);
  });
  const m = (t, i, h) => {
    const c = SPCExamples.cases.find((n) => n.id === t);
    return {
      csv: c.csv,
      v: i,
      caption: h || c.name,
    };
  };
  const caption = [
    "Hardness against quenching temperature and holding time",
    "Độ cứng theo nhiệt độ tôi và thời gian giữ",
  ];
  const u = () => ({
    csv: o(),
    v: {
      x: "@Nhiệt độ tôi (°C)",
      y: "@Thời gian giữ (phút)",
      z: "@Độ cứng (HRC)",
    },
    caption,
  });
  const l = (n) => () => ({
    csv: s(),
    v: n,
    caption: [
      "Seal strength: temperature, pressure and time at two levels",
      "Lực bóc mối hàn: nhiệt độ, áp lực, thời gian, mỗi yếu tố hai mức",
    ],
  });
  const pareto = () => ({
    csv: i(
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
  const p = a("ep", () => {
    const n = t(211);
    const e = [];
    c(60, (t) => {
      const i = 215 + n.u() * 25;
      const c = 70 + n.u() * 40;
      const a = 12 + n.u() * 10;
      const o = t % 3;
      const s = 2.1 - (c - 70) * 0.0105 - (a - 12) * 0.045 + (a - 17) ** 2 * 0.0016 + o * 0.09 + n.z() * 0.04;
      e.push([
        `Máy ${o + 1}`,
        h(i, 1),
        h(c, 1),
        h(a, 1),
        h(24.2 + (c - 70) * 0.016 + (i - 215) * 0.006 - o * 0.05 + n.z() * 0.05, 3),
        h(s, 3),
      ]);
    });
    return i(
      ["Máy", "Nhiệt độ nhựa (°C)", "Áp suất (bar)", "Làm nguội (giây)", "Khối lượng (g)", "Co ngót (%)"],
      e,
    );
  });
  const y = (n) => () => ({
    csv: p(),
    v: n,
    caption: [
      "Injection moulding: settings against weight and shrinkage",
      "Ép nhựa: thông số máy với khối lượng và độ co ngót",
    ],
  });
  const d = a("groups", () => {
    const n = t(223);
    const e = [];
    [
      ["Máy A", 0.62, 0.05],
      ["Máy B", 0.71, 0.05],
      ["Máy C", 0.64, 0.11],
    ].forEach(([t, i, a]) =>
      ["Sáng", "Đêm"].forEach((o, s) => c(15, () => e.push([t, o, h(i + s * 0.03 + n.z() * a, 3)]))),
    );
    return i(["Máy", "Ca", "Độ nhám Ra (μm)"], e);
  });
  const f = (n) => () => ({
    csv: d(),
    v: n,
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
    csv: i(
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
  const C = (n) => () => {
    const e = t(227);
    return {
      csv: i(
        ["Ngày", "Hàng đạt", "Hàng lỗi"],
        c(20, (n) => [n + 1, h(620 + n * 9 + e.z() * 22, 0), h(95 - n * 2.6 + e.z() * 9, 0)]),
      ),
      v: n,
      caption: [
        "Output of twenty days: good parts rise, defects fall",
        "Sản lượng hai mươi ngày: hàng đạt tăng, hàng lỗi giảm",
      ],
    };
  };
  const plot3 = () => ({
    csv: i(
      ["X (mm)", "Y (mm)", "Z (mm)"],
      c(120, (n) => [h(Math.cos(n / 6) * 20, 3), h(Math.sin(n / 6) * 20, 3), h(-n * 0.1, 2)]),
    ),
    v: {
      x: "@X (mm)",
      y: "@Y (mm)",
      z: "@Z (mm)",
    },
    caption: ["Tool path when milling a round pocket", "Đường chạy dao khi phay hốc tròn"],
  });
  const k = (n) => () => {
    const e = t(229);
    return {
      csv: i(
        ["Góc (độ)", "Bán kính đo (mm)", "Độ nhám Ra (μm)"],
        c(37, (n) => {
          const t = n * 10;
          const i = (t * Math.PI) / 180;
          return [
            t,
            h(10 + Math.cos(i * 3) * 1.1 + Math.cos(i) * 0.5 + e.z() * 0.08, 2),
            h(0.6 + Math.abs(Math.sin(i)) * 0.35, 2),
          ];
        }),
      ),
      v: {
        a: "@Góc (độ)",
        unit: "deg",
        ...n,
      },
      caption: [
        "Roundness of a ring: three lobes from a three-jaw chuck",
        "Độ tròn của vòng: ba múi do mâm cặp ba chấu",
      ],
    };
  };
  const quiver3 = () => {
    const n = [];
    for (let t = 0; t <= 5; t++) {
      for (let i = 0; i <= 4; i++) {
        for (let c = 0; c <= 4; c++) {
          n.push([
            t,
            i,
            c,
            h(2 + Math.sin(c) * 0.2, 3),
            h(Math.cos(t) * 0.6, 3),
            h(Math.sin(t) * 0.5 * (1 - c / 6), 3),
          ]);
        }
      }
    }
    return {
      csv: i(["X (m)", "Y (m)", "Z (m)", "Gió X (m/s)", "Gió Y (m/s)", "Gió Z (m/s)"], n),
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
  const N = {
    regress: y({
      y: "@Khối lượng (g)",
      a: "@Nhiệt độ nhựa (°C)",
      b: "@Áp suất (bar)",
      c: "@Làm nguội (giây)",
    }),
    corr: y({
      a: "@Nhiệt độ nhựa (°C)",
      b: "@Áp suất (bar)",
      c: "@Làm nguội (giây)",
      d: "@Khối lượng (g)",
      e: "@Co ngót (%)",
    }),
    plotmatrix: y({
      max: "5",
      g: "@Máy",
    }),
    biplot: y({
      max: "5",
    }),
    parallel: y({
      max: "5",
    }),
    andrews: y({
      max: "5",
    }),
    scatterhist: y({
      x: "@Áp suất (bar)",
      y: "@Khối lượng (g)",
    }),
    bivar: y({
      a: "@Áp suất (bar)",
      b: "@Khối lượng (g)",
      kind: "n",
    }),
    hist2: y({
      x: "@Áp suất (bar)",
      y: "@Khối lượng (g)",
    }),
    binscatter: y({
      x: "@Áp suất (bar)",
      y: "@Khối lượng (g)",
    }),
    gscatter: y({
      x: "@Áp suất (bar)",
      y: "@Co ngót (%)",
      g: "@Máy",
    }),
    scatter3: y({
      x: "@Nhiệt độ nhựa (°C)",
      y: "@Áp suất (bar)",
      z: "@Khối lượng (g)",
    }),
    swarm3: y({
      x: "@Nhiệt độ nhựa (°C)",
      y: "@Áp suất (bar)",
      z: "@Khối lượng (g)",
    }),
    bubble3: y({
      x: "@Nhiệt độ nhựa (°C)",
      y: "@Áp suất (bar)",
      z: "@Khối lượng (g)",
      s: "@Co ngót (%)",
    }),
    rsm: y({
      y: "@Co ngót (%)",
      a: "@Áp suất (bar)",
      b: "@Làm nguội (giây)",
    }),
    optimizer: y({
      a: "@Áp suất (bar)",
      b: "@Làm nguội (giây)",
      y1: "@Co ngót (%)",
      g1: "min",
      y2: "@Khối lượng (g)",
      g2: "max",
    }),
    ancova: () => {
      const n = t(151);
      const e = [];
      [
        ["Phương pháp cũ", 4],
        ["Phương pháp mới", 11],
      ].forEach(([t, i]) =>
        c(16, () => {
          const c = 48 + n.z() * 9;
          e.push([t, h(c, 1), h(18 + c * 0.72 + i + n.z() * 3, 1)]);
        }),
      );
      return {
        csv: i(["Cách đào tạo", "Điểm trước", "Điểm sau"], e),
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
      const n = t(157);
      return {
        csv: i(
          ["Học viên", "Điểm trước", "Điểm sau"],
          c(18, (t) => {
            const i = 45 + n.u() * 30;
            return [`HV${t + 1}`, h(i, 0), h(Math.min(98, i + 14 + n.z() * 6), 0)];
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
      m("17", {
        a: "@Sai số đo trước (mΩ)",
        b: "@Sai số đo sau (mΩ)",
      }),
    lifesheet: () => {
      const n = t(163);
      const e = [];
      [
        ["Thiết kế A", 1500],
        ["Thiết kế B", 2300],
      ].forEach(([t, i]) =>
        c(20, () => {
          const c = i * (-Math.log(n.u())) ** (1 / 2.2);
          const a = c > 3000;
          e.push([t, h(a ? 3000 : c, 0), a ? 0 : 1]);
        }),
      );
      return {
        csv: i(["Thiết kế", "Tuổi thọ (giờ)", "Hỏng = 1"], e),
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
      csv: i(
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
      csv: i(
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
      csv: i(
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
      csv: i(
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
      const n = t(167);
      return {
        csv: i(
          ["Chi tiết", "Lần 1 (mm)", "Lần 2 (mm)", "Lần 3 (mm)"],
          c(25, (t) => {
            const i = 12 + n.z() * 0.006;
            return [t + 1, ...c(3, () => h(i + n.z() * 0.0005, 4))];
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
      const n = t(173);
      const e = [];
      [2, 4, 6, 8, 10].forEach((t) =>
        c(10, (i) => e.push([t, i + 1, h(t + (t - 5) * 0.012 + n.z() * 0.012, 3)])),
      );
      return {
        csv: i(["Giá trị chuẩn (mm)", "Lần đo", "Số đo (mm)"], e),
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
      const n = t(179);
      return {
        csv: i(
          ["Lần đo", "Số đọc (mm)"],
          c(10, (t) => [t + 1, h(25.0012 + n.z() * 0.0009, 4)]),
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
      csv: i(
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
      const n = t(181);
      return {
        csv: i(
          ["Lực chuẩn (N)", "Tín hiệu (mV)"],
          [0, 20, 40, 60, 80, 100].flatMap((t) => c(3, () => [t, h(0.12 + t * 0.0502 + n.z() * 0.012, 3)])),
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
      csv: i(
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
      const n = t(191);
      return {
        csv: i(
          ["Lưu lượng cài (l/phút)", "Lưu lượng đo (l/phút)"],
          c(16, (t) => {
            const i = 2 + t;
            return [i, h(i * 0.97 + n.z() * 0.2, 2)];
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
    maineffects: l({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
      c: "@Thời gian (giây)",
    }),
    swarm: f({
      y: "@Độ nhám Ra (μm)",
      g: "@Máy",
    }),
    raincloud: f({
      y: "@Độ nhám Ra (μm)",
      g: "@Máy",
    }),
    violin: f({
      y: "@Độ nhám Ra (μm)",
      g: "@Máy",
    }),
    variability: f({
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
    area: C({
      x: "@Ngày",
      y: "@Hàng đạt",
      y2: "@Hàng lỗi",
    }),
    stem: () => ({
      csv: i(
        ["Giờ", "Số lần dừng máy"],
        [3, 1, 0, 2, 5, 1, 0, 4, 2, 0, 1, 6].map((n, t) => [t + 7, n]),
      ),
      v: {
        x: "@Giờ",
        y: "@Số lần dừng máy",
      },
      caption: ["Machine stops in each hour", "Số lần dừng máy theo giờ"],
    }),
    stairs: () => ({
      csv: i(
        ["Giờ", "Tồn kho giữa chuyền"],
        [40, 55, 72, 60, 48, 30, 44, 65, 81, 58].map((n, t) => [t + 7, n]),
      ),
      v: {
        x: "@Giờ",
        y: "@Tồn kho giữa chuyền",
      },
      caption: ["Stock between two stations through the shift", "Tồn giữa hai trạm trong ca"],
    }),
    comet: C({
      x: "@Ngày",
      y: "@Hàng đạt",
    }),
    stem3: () => ({
      csv: i(
        ["X (mm)", "Y (mm)", "Độ võng (μm)"],
        c(25, (n) => {
          const t = n % 5;
          const i = Math.floor(n / 5);
          return [t * 50, i * 50, h(18 - ((t - 2) ** 2 + (i - 2) ** 2) * 2.6 * 0.8, 1)];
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
      const n = t(193);
      const e = [];
      c(5, (t) =>
        ["Sáng", "Chiều", "Đêm"].forEach((i, c) =>
          e.push([`Máy ${t + 1}`, i, h(12 + n.u() * 14 + (t === 2 && c === 2 ? 38 : 0), 0)]),
        ),
      );
      return {
        csv: i(["Máy", "Ca", "Phút dừng"], e),
        v: {
          a: "@Máy",
          b: "@Ca",
          val: "@Phút dừng",
        },
        caption: ["Downtime by machine and shift", "Phút dừng theo máy và ca"],
      };
    },
    imagesc: () => ({
      csv: i(
        c(10, (n) => `Cột ${n + 1}`),
        c(10, (n) => c(10, (t) => h(205 + Math.exp(-((t - 6) ** 2 + (n - 3) ** 2) / 9) * 14, 1))),
      ),
      v: {
        max: "10",
      },
      caption: ["Surface temperature of a mould, 10 × 10 points", "Nhiệt độ mặt khuôn, 10 × 10 điểm"],
    }),
    spy: () => {
      const n = t(197);
      return {
        csv: i(
          c(10, (n) => `Trạm ${n + 1}`),
          c(20, () => c(10, (t) => (n.u() < (t === 6 ? 0.6 : 0.12) ? 1 : 0))),
        ),
        v: {
          max: "10",
        },
        caption: ["Where alarms appear: 20 lots, 10 stations", "Báo lỗi nằm ở đâu: 20 lô, 10 trạm"],
      };
    },
    glyph: () => ({
      csv: i(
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
    polarplot: k({
      r: "@Bán kính đo (mm)",
    }),
    polarscatter: k({
      r: "@Bán kính đo (mm)",
    }),
    polarbubble: k({
      r: "@Bán kính đo (mm)",
      s: "@Độ nhám Ra (μm)",
    }),
    compass: () => ({
      csv: i(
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
      const n = t(199);
      return {
        csv: i(
          ["Góc xuất hiện vết nứt (độ)"],
          c(80, (t) => [h((720 + (t % 3 ? 210 + n.z() * 28 : n.u() * 360)) % 360, 0)]).map((n) => n),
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
      csv: i(
        ["Lệch X (μm)", "Lệch Y (μm)"],
        c(16, (n) => [h(Math.cos(n / 2.6) * 4 + 1, 2), h(3 + Math.sin(n / 2.6) * 3, 2)]),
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
      ].map((n) => [n, u]),
    ),
    streamline: () => {
      const n = [];
      for (let t = 0; t <= 10; t++) {
        for (let i = 0; i <= 6; i++) {
          n.push([
            t,
            i,
            h(2.4 - (i - 3) ** 2 * 0.18 + Math.sin(t / 2) * 0.25, 3),
            h(Math.sin(t / 1.6) * 0.7 * Math.cos((i - 3) / 3), 3),
          ]);
        }
      }
      return {
        csv: i(["X (cm)", "Y (cm)", "Tốc độ gió ngang (m/s)", "Tốc độ gió dọc (m/s)"], n),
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
      const n = [];
      for (let t = 0; t <= 8; t++) {
        for (let i = 0; i <= 6; i++) {
          for (let c = 0; c <= 5; c++) {
            n.push([
              t * 10,
              i * 10,
              c * 10,
              h(840 - ((t * 10 - 45) ** 2 + (i * 10 - 28) ** 2) * 0.018 - (c * 10 - 24) ** 2 * 0.03, 1),
            ]);
          }
        }
      }
      return {
        csv: i(["X (cm)", "Y (cm)", "Cao (cm)", "Nhiệt độ lò (°C)"], n),
        v: {
          x: "@X (cm)",
          y: "@Y (cm)",
          z: "@Cao (cm)",
          v: "@Nhiệt độ lò (°C)",
        },
        caption: ["Temperature uniformity inside a furnace", "Độ đồng đều nhiệt độ trong buồng lò"],
      };
    },
    doe: l({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
      c: "@Thời gian (giây)",
    }),
    glm: l({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
      c: "@Thời gian (giây)",
      i: "yes",
    }),
    anova2: l({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
    }),
    interaction: l({
      y: "@Lực bóc mối hàn (N)",
      a: "@Nhiệt độ (°C)",
      b: "@Áp lực (bar)",
    }),
    multivari: () => {
      const n = t(37);
      const e = [];
      ["Sáng", "Chiều", "Đêm"].forEach((t, i) =>
        c(5, (c) => {
          const a = 12.004 + i * 0.0016 + n.z() * 0.0007;
          ["Đầu", "Giữa", "Cuối"].forEach((i, o) =>
            e.push([t, c + 1, i, h(a + (o - 1) * 0.0021 + n.z() * 0.0005, 4)]),
          );
        }),
      );
      return {
        csv: i(["Ca", "Trục số", "Vị trí đo", "Đường kính trục (mm)"], e),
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
      const n = t(41);
      const c = [];
      ["Lô 1", "Lô 2", "Lô 3", "Lô 4"].forEach((t, i) =>
        [170, 190, 210].forEach((e) => {
          const a = n.z() * 0.8;
          ["Keo A", "Keo B", "Keo C"].forEach((o, s) =>
            c.push([t, e, o, h(31 + i * 0.5 + (e - 190) * 0.09 + [0, 2.4, 1.1][s] + a + n.z() * 0.5, 1)]),
          );
        }),
      );
      return {
        csv: i(["Lô vật liệu", "Nhiệt độ lò (°C)", "Loại keo", "Lực dính (N)"], c),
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
      const n = t(53);
      const e = [];
      c(5, (t) => {
        const i = n.z() * 1.6;
        c(4, (a) => {
          const o = n.z() * 0.9;
          c(3, (c) => e.push([`Mẻ ${t + 1}`, `M${t + 1}-${a + 1}`, c + 1, h(55 + i + o + n.z() * 0.35, 2)]));
        });
      });
      return {
        csv: i(["Mẻ", "Mẫu trong mẻ", "Lần đo", "Hàm lượng (%)"], e),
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
      csv: r(),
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
      const n = t(61);
      const e = [];
      c(10, (t) => {
        const i = n.z() * 2.2;
        [0, 2, 4, 8].forEach((c, a) =>
          e.push([`CN${t + 1}`, `${c} giờ`, h(38 + i + [0, 1.2, 2.9, 5.4][a] + n.z() * 0.8, 1)]),
        );
      });
      return {
        csv: i(["Công nhân", "Thời điểm trong ca", "Thời gian thao tác (giây)"], e),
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
      const n = t(71);
      return {
        csv: i(
          ["Nhiệt độ hàn (°C)", "Kết quả"],
          c(80, (t) => {
            const i = 235 + (t % 20) * 1.5;
            return [h(i, 1), n.u() < 1 / (1 + Math.exp((i - 248) / 3.2)) ? "NG" : "OK"];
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
      csv: i(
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
      csv: i(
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
      m("11", {
        x: "@Lòng khuôn",
        y: "@Độ co ngót (%)",
      }),
    fft: () => {
      const n = t(139);
      return {
        csv: i(
          ["Thời gian (giây)", "Độ rung (mm/s)"],
          c(512, (t) => [
            h(t / 512, 4),
            h(
              Math.sin((Math.PI * 2 * 25 * t) / 512) * 1.8 +
                Math.sin((Math.PI * 2 * 120 * t) / 512) * 0.7 +
                n.z() * 0.25,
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
      const n = t(131);
      return {
        csv: i(
          ["Máy", "Độ dày lớp mạ (μm)"],
          [
            ["Máy cũ", 12.41, 0.09],
            ["Máy mới", 12.3, 0.05],
          ].flatMap(([t, i, e]) => c(20, () => [t, h(i + n.z() * e, 3)])),
        ),
        v: {
          y: "@Độ dày lớp mạ (μm)",
          g: "@Máy",
        },
        caption: ["Is the new machine different from the old one?", "Máy mới có khác máy cũ không?"],
      };
    },
    prop: () => ({
      csv: i(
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
      m("10", {
        c: "@Khối lượng sản phẩm (g)",
        s0: "0.05",
      }),
    nonpar: () =>
      m("11", {
        y: "@Độ co ngót (%)",
        g: "@Lòng khuôn",
      }),
    vartest: () =>
      m("11", {
        y: "@Độ co ngót (%)",
        g: "@Lòng khuôn",
      }),
    paretotails: () =>
      m("15", {
        c: "@Độ nhám bề mặt Ra (μm)",
        t: "10",
      }),
    capsigma: () =>
      m("10", {
        c: "@Khối lượng sản phẩm (g)",
        lsl: "18.2",
        usl: "18.8",
        level: "4",
      }),
    concession: () =>
      m("10", {
        c: "@Khối lượng sản phẩm (g)",
        lsl: "18.35",
        usl: "18.65",
        need: "1.33",
        ask: "1",
      }),
    agreesheet: () =>
      m("21", {
        s: "@Mã mẫu",
        a: "@Người kiểm",
        r: "@Kết quả đánh giá",
        k: "@Đáp án chuẩn",
        ng: "NG",
      }),
    shortrun: () => {
      const n = t(83);
      const e = [];
      [
        ["Trục A", 12, 0.004],
        ["Bạc B", 25, 0.006],
        ["Chốt C", 8, 0.003],
        ["Trục A", 12, 0.004],
      ].forEach(([t, i, a], o) =>
        c(8, (c) =>
          e.push([e.length + 1, t, i.toFixed(3), h(i + n.z() * a + (o === 2 && c > 5 ? a * 3.6 : 0), 4)]),
        ),
      );
      return {
        csv: i(["Thứ tự", "Mã hàng", "Danh định (mm)", "Kích thước đo (mm)"], e),
        v: {
          part: "@Mã hàng",
          x: "@Kích thước đo (mm)",
          target: "@Danh định (mm)",
        },
        caption: ["Small lots of three part numbers on one machine", "Lô nhỏ, ba mã hàng chạy chung một máy"],
      };
    },
    shiftreport: () => {
      const n = t(97);
      const e = [];
      [
        ["Chiều dài", 49.9, 50.1, 50, 0.018],
        ["Chiều rộng", 19.95, 20.05, 20.004, 0.01],
        ["Độ dày", 1.95, 2.05, 1.985, 0.013],
      ].forEach(([t, i, a, o, s]) =>
        ["Sáng", "Chiều", "Đêm"].forEach((r, m) =>
          e.push(["28/12/2026", r, t, i, a, ...c(5, () => h(o + (m === 2 ? s * 0.8 : 0) + n.z() * s, 3))]),
        ),
      );
      return {
        csv: i(["Ngày", "Ca", "Đặc tính", "LSL", "USL", "Mẫu 1", "Mẫu 2", "Mẫu 3", "Mẫu 4", "Mẫu 5"], e),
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
      const n = t(101);
      const e = [];
      c(25, (t) => {
        const i = 3.2 + n.z() * 0.008;
        c(5, (c) =>
          e.push([t + 1, `Khoang ${c + 1}`, h(i + [0, 0.012, -0.009, 0.004, -0.006][c] + n.z() * 0.004, 3)]),
        );
      });
      return {
        csv: i(["Lần lấy mẫu", "Khoang khuôn", "Độ dày thành (mm)"], e),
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
      const n = t(113);
      const e = [];
      [
        [85, 5200],
        [105, 2100],
        [125, 930],
      ].forEach(([t, i]) => c(12, () => e.push([t, h(i * (-Math.log(n.u())) ** (1 / 2.4), 0)])));
      return {
        csv: i(["Nhiệt độ thử (°C)", "Tuổi thọ (giờ)"], e),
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
      csv: i(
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
      const n = t(127);
      const e = [];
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
      ].forEach(([t, i, a]) =>
        c(2, () => {
          const c = +h(t, 4);
          const o = +h(i, 4);
          e.push([
            c.toFixed(4),
            o.toFixed(4),
            h(1 - c - o, 4),
            h(t * 24 + i * 19 + a * 15 + t * 26 * i + i * 9 * a + n.z() * 0.4, 1),
          ]);
        }),
      );
      return {
        csv: i(["Nhựa A", "Nhựa B", "Phụ gia", "Độ bền kéo (MPa)"], e),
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
  const x = ["line", "scatter", "hist", "imr"];
  window.SPCExampleFor = (t) => {
    if (Object.prototype.hasOwnProperty.call(N, t)) {
      return N[t]();
    }
    const i = SPCExamples.project[t] || Object.values(SPCExamples.project).find((n) => n.type === t);
    const h = SPCExamples.cases.find((n) => n.type === t);
    if (i && i.csv) {
      return {
        csv: i.csv,
        v: i.v,
        caption: ["New machine project", "Dự án máy mới"],
      };
    }
    if (h) {
      return {
        csv: h.csv,
        v: h.v,
        caption: h.name,
      };
    }
    const c = window.SPCChartExamples && window.SPCChartExamples[t];
    if (c && c.csv && !x.includes(t)) {
      return {
        csv: c.csv,
        v: c.v || {},
        caption: /^Illustrative/.test(c.caption[0]) ? null : c.caption,
      };
    } else {
      return null;
    }
  };
})();
