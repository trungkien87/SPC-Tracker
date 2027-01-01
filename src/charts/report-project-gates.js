/* One-page reports: acceptance run, requirement gates, punch list, PM interval. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text, sel } = Extra;
  const o = Extra.sheetKit;
  const { sheet, LANG, speak, today, rgba, sum } = o;
  const { NAVY, BLUE, GREY, OK: color, BAD, WARN, MUTED } = o.C;
  const $ = Extra.py;
  const v = "right";
  const { cut, close, WHO, MC: M } = Extra.projectKit;
  const x = (t) => [...new Set(t)];
  const A = (t, e) => {
    let n = Math.exp(-e);
    let i = n;
    for (let a = 1; a <= t; a++) {
      n *= e / a;
      i += n;
    }
    return i;
  };
  const E = (t, e) => {
    let n = t;
    let i = t + 10 + Math.sqrt(t + 1) * 10;
    for (let a = 0; a < 80; a++) {
      const a = (n + i) / 2;
      if (A(t, a) > 1 - e) {
        n = a;
      } else {
        i = a;
      }
    }
    return (n + i) / 2;
  };
  Extra.poisUp = E;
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
      M,
      WHO,
      LANG,
    ],
    draw(t) {
      const n = speak(t);
      const i = t.num(t.v.t);
      const a = t.text(t.v.g);
      const h = t.n("p");
      const o = t.n("n");
      const r = t.n("ok");
      const g = t.n("c");
      const m = t.n("a");
      const d = t.n("q");
      const k = t.n("mb") || null;
      if (!(h > 0)) {
        t.fail("Enter the planned run in minutes.", "Hãy nhập thời gian chạy thử (phút).");
      }
      if (!(o > 0) || !(r >= 0) || !(r <= o)) {
        t.fail(
          "Enter the parts made and the good parts (good ≤ made).",
          "Hãy nhập tổng số chi tiết và số đạt (đạt ≤ tổng).",
        );
      }
      if (!(g > 0)) {
        t.fail("Enter the cycle time of the specification.", "Hãy nhập chu kỳ ghi trong spec.");
      }
      const T = i
        .map((t, e) => ({
          t,
          g: String(a[e] || "").trim() || n("not recorded", "không ghi"),
        }))
        .filter((t) => t.t !== null && t.t > 0);
      const M = i.findIndex((t, e) => t === null && String(a[e] || "").trim());
      if (M >= 0) {
        t.fail(
          `Data row ${M + 1}: the stop has no length in minutes.`,
          `Dòng dữ liệu ${M + 1}: lần dừng chưa ghi số phút.`,
        );
      }
      if (i.some((t) => t !== null && t < 0)) {
        t.fail("A stop cannot be negative.", "Thời gian dừng không được âm.");
      }
      const A = sum(T.map((t) => t.t));
      const S = h - A;
      if (!(S > 0)) {
        t.fail(
          "Stops add up to more than the planned run.",
          "Tổng thời gian dừng lớn hơn thời gian chạy thử.",
        );
      }
      const N = T.length;
      const F = S / h;
      const H = N ? S / N : null;
      const B = S / E(N, 0.9);
      const R = N ? A / N : 0;
      const O = (S * 60) / o;
      const I = r / o;
      const P = Spc.wilson
        ? Spc.wilson(r, o)
        : (() => {
            const t = 1.959964;
            const e = 1 + (t * t) / o;
            const n = (I + (t * t) / 2 / o) / e;
            const i = (t * Math.sqrt((I * (1 - I)) / o + (t * t) / 4 / o / o)) / e;
            return [n - i, n + i];
          })();
      const q = g / O;
      const D = F * Math.min(1, q) * I;
      const G = r / (h / 60);
      const L = x(T.map((t) => t.g))
        .map((t) => ({
          g: t,
          n: T.filter((e) => e.g === t).length,
          t: sum(T.filter((e) => e.g === t).map((t) => t.t)),
        }))
        .sort((t, e) => e.t - t.t);
      const U = [
        [
          n("Availability", "Độ sẵn sàng"),
          `≥ ${m}%`,
          (F * 100).toFixed(1) + "%",
          F * 100 >= m,
          `${A.toFixed(0)} ${n("min lost", "phút dừng")}`,
        ],
        [
          n("Cycle time", "Chu kỳ"),
          `≤ ${g} s`,
          O.toFixed(2) + " s",
          O <= g,
          n("running time / parts", "thời gian chạy / số chi tiết"),
        ],
        [
          n("Good parts", "Tỉ lệ đạt"),
          `≥ ${d}%`,
          (I * 100).toFixed(2) + "%",
          I * 100 >= d,
          `95%: ${(P[0] * 100).toFixed(1)} … ${(P[1] * 100).toFixed(1)}%`,
        ],
        ...(k
          ? [
              [
                "MTBF",
                `≥ ${k} ${n("min", "phút")}`,
                H === null ? `> ${B.toFixed(0)} ${n("min", "phút")}` : H.toFixed(0) + " " + n("min", "phút"),
                H === null ? B >= k : H >= k,
                `${n("90% sure of", "chắc 90% là")} ≥ ${B.toFixed(0)} ${n("min", "phút")}`,
              ],
            ]
          : []),
      ];
      const K = U.filter((t) => !t[3]);
      const j = (k && B < k) || P[0] * 100 < d;
      const level = K.length ? "bad" : j ? "warn" : "ok";
      const Y = sheet(t, 1200);
      const z = t.v.st === "-" ? "" : t.v.st + " · ";
      let Q = Y.header(
        t.title || z + n("ACCEPTANCE RUN", "CHẠY THỬ NGHIỆM THU"),
        `${h} ${n("min", "phút")} · ${o} ${n("parts", "chi tiết")} · ${N} ${n("stops", "lần dừng")}`,
        {
          level,
          text: K.length
            ? n("NOT ACCEPTED", "CHƯA ĐẠT")
            : j
              ? n("NOT PROVEN YET, RUN LONGER", "CHƯA ĐỦ BẰNG CHỨNG, THỬ THÊM")
              : n("ACCEPTED", "ĐẠT"),
        },
        [
          [n("Machine", "Máy"), t.v.mc],
          [n("Stage", "Chặng"), t.v.st === "-" ? "" : t.v.st],
          [n("Prepared by", "Người lập"), t.v.who],
          [n("Report date", "Ngày lập"), today()],
        ],
      );
      Q = Y.tiles(Q, [
        [
          n("Good parts per hour", "Chi tiết đạt mỗi giờ"),
          G.toFixed(1),
          n("stops included", "đã tính lúc dừng"),
          "",
        ],
        [
          "MTBF",
          H === null ? "—" : H.toFixed(0) + " " + n("min", "phút"),
          `${n("90% sure of", "chắc 90% là")} ≥ ${B.toFixed(0)}`,
          k && B < k ? "warn" : "",
        ],
        [
          "MTTR",
          R.toFixed(1) + " " + n("min", "phút"),
          n("mean repair time", "thời gian sửa trung bình"),
          "",
        ],
        [
          "OEE",
          (D * 100).toFixed(1) + "%",
          q > 1.05
            ? n("speed counted as 100%", "tốc độ chỉ tính 100%")
            : n("at the specified cycle time", "theo chu kỳ trong spec"),
          q > 1.05 ? "warn" : "",
        ],
        [
          n("Requirements met", "Yêu cầu đạt"),
          `${U.length - K.length}/${U.length}`,
          "",
          K.length ? "bad" : "ok",
        ],
      ]);
      Q = Y.table(
        Q,
        [
          [n("Requirement", "Yêu cầu"), 0.026],
          [n("Specification", "Trong spec"), 0.42, v],
          [n("Measured", "Đo được"), 0.6, v],
          [n("How sure", "Độ chắc chắn"), 0.64],
          [n("Result", "Kết quả"), 0.974, v],
        ],
        U.map((t) => [
          [t[0], null, true],
          t[1],
          [t[2], t[3] ? color : BAD, true],
          [t[4], MUTED],
          [t[3] ? n("met", "đạt") : n("NOT met", "CHƯA đạt"), t[3] ? color : BAD, true],
        ]),
        26,
      );
      if (N) {
        const e = L.slice(0, 9);
        const i = Math.max(180, 56 + e.length * 26);
        Y.panel(
          0.016,
          0.6,
          Q,
          Q + i,
          n("Lost minutes by cause", "Phút dừng theo nguyên nhân"),
          n("minutes (number of stops)", "phút (số lần)"),
        );
        const a = Y.axis(
          0.25,
          0.585,
          Q + 34,
          Q + i - 14,
          {
            range: [0, e[0].t * 1.3],
            showticklabels: false,
          },
          {
            range: [e.length - 0.4, -0.6],
            tickvals: e.map((t, e) => e),
            ticktext: e.map((e) => t.safe(cut(e.g, 30))),
            showgrid: false,
          },
        );
        Y.put(a, {
          type: "bar",
          orientation: "h",
          x: e.map((t) => t.t),
          y: e.map((t, e) => e),
          width: 0.6,
          marker: {
            color: e.map((t, e) => (e ? "#7B9FC3" : BAD)),
          },
        });
        e.forEach((t, e) =>
          Y.mark(a, t.t, e, `${+t.t.toFixed(1)} (${t.n})`, {
            at: "left",
            dx: 5,
          }),
        );
        Y.panel(
          0.612,
          0.984,
          Q,
          Q + i,
          n("Stops in the recorded order", "Các lần dừng theo thứ tự ghi"),
          n("minutes", "phút"),
        );
        const h = Y.axis(
          0.65,
          0.97,
          Q + 36,
          Q + i - 28,
          {
            range: [0, N + 1],
            nticks: 8,
            tickformat: "d",
          },
          {
            rangemode: "tozero",
            nticks: 5,
          },
        );
        Y.put(h, {
          type: "bar",
          x: T.map((t, e) => e + 1),
          y: T.map((t) => t.t),
          width: 0.6,
          marker: {
            color: T.map((t) => (t.g === L[0].g ? BAD : "#7B9FC3")),
          },
        });
        Q += i + 12;
      }
      {
        const t = [
          [
            n("Machine configuration & layout", "Cấu hình & bố trí máy"),
            n("final drawing, 5S, stations", "đúng bản vẽ cuối, 5S, trạm"),
          ],
          [
            n("Equipment & component brands", "Thiết bị & thương hiệu linh kiện"),
            n("PLC, HMI, pneumatic, motor, sensor per BOM", "PLC, HMI, khí nén, motor, sensor đúng BOM"),
          ],
          [
            n("Product quality after assembly", "Chất lượng sản phẩm sau lắp"),
            n("no missing / deformed parts; defect ≤ 0.5%", "không thiếu / biến dạng; lỗi ≤ 0,5%"),
          ],
          [
            n("Automatic feeding / autonomy", "Hệ cấp phôi tự động"),
            n("within the agreed target", "trong mục tiêu đã thống nhất"),
          ],
          [
            n("Continuous operation", "Vận hành liên tục"),
            n("start–stop ≤ 3 min, changeover ≤ 10 min", "start–stop ≤ 3 phút, đổi model ≤ 10 phút"),
          ],
          [
            n("NG detection & handling", "Phát hiện & xử lý NG"),
            n("100% of target defects", "phát hiện 100% lỗi mục tiêu"),
          ],
          [
            n("Safety & ergonomics", "An toàn & ergonomics"),
            n("noise ≤ 80 dB at 1 m, interlock, e-stop", "ồn ≤ 80 dB cách 1 m, interlock, dừng khẩn"),
          ],
          [
            n("Maintenance documents", "Hồ sơ bảo trì"),
            n("manual & troubleshooting checklist", "hướng dẫn & checklist xử lý sự cố"),
          ],
          [
            n("Machine performance", "Hiệu năng máy"),
            n("cycle ≤ target, downtime ≤ 2.5%, OEE ≥ 90%", "cycle ≤ mục tiêu, downtime ≤ 2,5%, OEE ≥ 90%"),
          ],
        ];
        Y.rect(0.016, 0.984, Q, Q + 24, NAVY);
        Y.say(
          0.026,
          Q + 12,
          n(
            "New-machine acceptance criteria (tick at the review)",
            "Tiêu chí nghiệm thu máy mới (tích khi xét)",
          ),
          {
            size: 11,
            bold: true,
            color: "#fff",
          },
        );
        Q += 24;
        Q = Y.table(
          Q,
          [
            ["", 0.026],
            [n("Criterion", "Tiêu chí"), 0.05],
            [n("Standard", "Chuẩn"), 0.58],
            [n("Met", "Đạt"), 0.974, v],
          ],
          t.map((t, e) => [String(e + 1), [t[0], null, true], [t[1], MUTED], "[   ]"]),
          26,
        );
      }
      const V = [];
      K.forEach((t) =>
        V.push(
          n(
            `${t[0]} ${t[2]} against ${t[1]}: put it on the open list; the supplier corrects it and repeats the run.`,
            `${t[0]} ${t[2]} so với ${t[1]}: đưa vào danh sách việc tồn; nhà thầu sửa rồi chạy lại.`,
          ),
        ),
      );
      if (N) {
        V.push(
          n(
            `Start with "${L[0].g}": ${((L[0].t * 100) / A).toFixed(0)}% of the lost time.`,
            `Bắt đầu từ "${L[0].g}": chiếm ${((L[0].t * 100) / A).toFixed(0)}% thời gian dừng.`,
          ),
        );
      }
      if (k && B < k) {
        const t = E(0, 0.9) * k;
        V.push(
          n(
            `This run is too short to prove MTBF ${k} min: with 90% confidence it needs at least ${Math.ceil(t)} min without a stop. Agree on a longer run.`,
            `Chạy thử này còn ngắn để chứng minh MTBF ${k} phút: muốn chắc 90% cần ít nhất ${Math.ceil(t)} phút không dừng lần nào. Thống nhất chạy thử dài hơn.`,
          ),
        );
      }
      if (!K.length && P[0] * 100 < d) {
        V.push(
          n(
            `The good share is met, but with ${o} parts the true value may be as low as ${(P[0] * 100).toFixed(1)}%.`,
            `Tỉ lệ đạt đã đủ, nhưng với ${o} chi tiết, giá trị thật có thể chỉ ${(P[0] * 100).toFixed(1)}%.`,
          ),
        );
      }
      if (q > 1.05) {
        V.push(
          n(
            `The parts made need only ${O.toFixed(1)} s each, faster than the ${g} s of the specification. Check the number of parts, the recorded stops and the specified cycle before using OEE.`,
            `Số chi tiết làm ra ứng với ${O.toFixed(1)} giây mỗi chi tiết, nhanh hơn ${g} giây trong spec. Kiểm lại số chi tiết, thời gian dừng đã ghi và chu kỳ trong spec trước khi dùng OEE.`,
          ),
        );
      }
      if (!V.length) {
        V.push(
          n(
            "Accept and file this sheet with the hand-over papers.",
            "Nghiệm thu và lưu phiếu này cùng hồ sơ bàn giao.",
          ),
        );
      }
      t.stat("Availability", "Độ sẵn sàng", (F * 100).toFixed(2) + "%");
      t.stat(
        "MTBF / 90% lower limit",
        "MTBF / cận dưới 90%",
        `${H === null ? "—" : H.toFixed(2)} / ${B.toFixed(2)}`,
      );
      t.stat("MTTR", "MTTR", R.toFixed(2));
      t.stat("Measured cycle time (s)", "Chu kỳ đo được (giây)", O.toFixed(3));
      t.note(
        "MTBF limit assumes stops come at random at a constant rate. Record every stop, also the short ones.",
        "Cận MTBF giả định máy dừng ngẫu nhiên với tần suất không đổi. Hãy ghi mọi lần dừng, kể cả lần rất ngắn.",
      );
      t.note(
        "OEE reference: about 75% for capacity planning, at least 90% at machine acceptance (FAT), about 85% is world-class in steady production.",
        "Mốc OEE tham khảo: khoảng 75% khi hoạch định công suất, tối thiểu 90% khi nghiệm thu máy (FAT), khoảng 85% là world-class khi chạy ổn định.",
      );
      return close(t, Y, Q, n, V, level, n("Acceptance run", "Chạy thử nghiệm thu"), [
        `g, m = ${$(L.map((t) => t.g))}, ${$(L.map((t) => t.t))}`,
        "fig, ax = plt.subplots(figsize=(8, 4)); ax.barh(g, m); ax.invert_yaxis()",
      ]);
    },
  });
  const S = [1, 2, 3, 4, 5, 6];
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
      ...S.map((t) =>
        col("s" + t, `Stage ${t}`, `Chặng ${t}`, {
          abs: true,
          pick: t + 3,
          optional: t > 1,
          auto: true,
          quiet: true,
          loose: true,
          any: true,
        }),
      ),
      M,
      WHO,
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const n = S.filter((e) => t.v["s" + e] >= 0);
      const i = n.map((e) => t.num(t.v["s" + e]));
      const a = n.map((e) => t.head[t.v["s" + e]]);
      const h = t.text(t.v.k);
      const o = t.text(t.v.o);
      const r = t.num(t.v.l);
      const g = t.v.m >= 0 ? t.text(t.v.m) : null;
      if (
        new Set([t.v.k, t.v.o, t.v.l, ...(g ? [t.v.m] : []), ...n.map((e) => t.v["s" + e])]).size <
        3 + (g ? 1 : 0) + n.length
      ) {
        t.fail("Choose a different column for each input.", "Mỗi ô hãy chọn một cột khác nhau.");
      }
      const u = h
        .map((t, e) => ({
          k: String(t || "").trim(),
          o: /^(≥|>=|>|min)/i.test(String(o[e]).trim())
            ? 1
            : /^(≤|<=|<|max)/i.test(String(o[e]).trim())
              ? -1
              : 0,
          l: r[e],
          m: !g || /^(x|có|co|yes|y|1|must|a|bắt buộc)$/i.test(String(g[e] || "").trim()),
          v: i.map((t) => t[e]),
          any:
            i.some((t) => t[e] !== null) || (g && !!String(g[e] || "").trim()) || !!String(o[e] || "").trim(),
          row: e + 1,
        }))
        .filter((t) => t.any || t.l !== null);
      const m = u.find((t) => t.l === null);
      if (m) {
        t.fail(`Data row ${m.row}: the limit is missing.`, `Dòng dữ liệu ${m.row}: chưa có giới hạn.`);
      }
      u.forEach((t) => {
        t.k = t.k || "#" + t.row;
      });
      if (!u.length || u.length > 30) {
        t.fail("Needs 1 to 30 requirements with a limit.", "Cần 1 đến 30 yêu cầu có giới hạn.");
      }
      const d = u.find((t) => !t.o);
      if (d) {
        t.fail(`Data row ${d.row}: the sign must be ≥ or ≤.`, `Dòng dữ liệu ${d.row}: dấu phải là ≥ hoặc ≤.`);
      }
      const k = i.reduce((t, e, n) => (u.some((t) => t.v[n] !== null) ? n : t), -1);
      if (k < 0) {
        t.fail("No measured value yet.", "Chưa có số đo nào.");
      }
      const T = (t, e) => (t.v[e] === null ? null : t.o > 0 ? t.v[e] >= t.l : t.v[e] <= t.l);
      const M = (t, e) =>
        t.v[e] === null ? null : t.l === 0 ? t.o * t.v[e] : (t.o * (t.v[e] - t.l)) / Math.abs(t.l);
      u.forEach((t) => {
        t.now = T(t, k);
        const e = [...Array(k).keys()].filter((e) => t.v[e] !== null).pop();
        t.pre = e === undefined ? null : e;
        t.drop = t.pre !== null && t.now !== null ? M(t, k) - M(t, t.pre) : null;
        t.lost = t.pre !== null && T(t, t.pre) && t.now === false;
      });
      const x = u.filter((t) => t.m && t.now === false);
      const A = u.filter((t) => !t.m && t.now === false);
      const E = u.filter((t) => t.m && t.now === null);
      const N = u.filter((t) => t.now && t.drop !== null && t.drop < -0.1);
      const level = x.length || E.length ? "bad" : A.length ? "warn" : "ok";
      const H = sheet(t, 1500);
      const B = a[k];
      let R = H.header(
        t.title || e("REQUIREMENT TRACKING", "THEO DÕI YÊU CẦU QUA CÁC CHẶNG"),
        `${u.length} ${e("requirements", "yêu cầu")} · ${e("now at", "đang ở")} ${B}`,
        {
          level,
          text: x.length
            ? e("DO NOT PASS THE GATE", "CHƯA QUA CHẶNG")
            : E.length
              ? e("MEASUREMENTS MISSING", "CÒN THIẾU SỐ ĐO")
              : A.length
                ? e("PASS WITH CONDITIONS", "QUA CÓ ĐIỀU KIỆN")
                : e("PASS THE GATE", "ĐƯỢC QUA CHẶNG"),
        },
        [
          [e("Machine / project", "Máy / dự án"), t.v.mc],
          [e("Gate", "Chặng xét"), B],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      R = H.tiles(R, [
        [
          e("Met at this gate", "Đạt ở chặng này"),
          `${u.filter((t) => t.now).length}/${u.length}`,
          B,
          x.length ? "bad" : "ok",
        ],
        [e("Must-have not met", "Bắt buộc chưa đạt"), String(x.length), "", x.length ? "bad" : "ok"],
        [e("Must-have not measured", "Bắt buộc chưa đo"), String(E.length), "", E.length ? "bad" : "ok"],
        [
          e("Was met, now failing", "Trước đạt, nay hỏng"),
          String(u.filter((t) => t.lost).length),
          e("against the stage before", "so với chặng trước"),
          u.some((t) => t.lost) ? "bad" : "ok",
        ],
        [
          e("Margin shrinking", "Dư địa giảm"),
          String(N.length),
          e("still met, over 10% worse", "vẫn đạt, kém đi trên 10%"),
          N.length ? "warn" : "ok",
        ],
      ]);
      const O = 0.52 / a.length;
      const I = (t) => 0.455 + (t + 0.5) * O;
      H.rect(0.016, 0.984, R, R + 24, NAVY);
      H.say(0.026, R + 12, e("Requirement (● = must-have)", "Yêu cầu (● = bắt buộc)"), {
        size: 11,
        bold: true,
        color: "#fff",
      });
      H.say(0.44, R + 12, e("Limit", "Giới hạn"), {
        size: 11,
        bold: true,
        color: "#fff",
        at: v,
      });
      a.forEach((t, e) =>
        H.say(I(e), R + 12, cut(t, Math.floor(96 / a.length)), {
          size: 11,
          bold: true,
          color: e === k ? "#FFEE99" : "#fff",
          at: "center",
        }),
      );
      R += 24;
      u.forEach((t) => {
        H.say(0.026, R + 15, (t.m ? "● " : "○ ") + cut(t.k, 48), {
          bold: t.m,
          color: t.now === false ? BAD : null,
        });
        H.say(0.44, R + 15, `${t.o > 0 ? "≥" : "≤"} ${t.l}`, {
          at: v,
          color: MUTED,
        });
        a.forEach((n, i) => {
          const a = T(t, i);
          H.rect(
            I(i) - O / 2 + 0.003,
            I(i) + O / 2 - 0.003,
            R + 3,
            R + 30 - 3,
            a === null ? (i <= k && t.m ? "#FFF7C2" : "#F0F2F5") : a ? "#DAF8DF" : "#FFC3BD",
          );
          const h = [...Array(i).keys()].filter((e) => t.v[e] !== null).pop();
          const o = a === null || h === undefined ? null : M(t, i) - M(t, h);
          H.say(
            I(i),
            R + 15,
            a === null
              ? i <= k
                ? e("not measured", "chưa đo")
                : "–"
              : `${t.v[i]}${a ? "" : " ✗"}${o === null || Math.abs(o) < 0.02 ? "" : o > 0 ? " ↑" : " ↓"}`,
            {
              at: "center",
              bold: a !== null,
              size: a === null ? 10.5 : 13,
              color: a === null ? MUTED : a ? color : BAD,
            },
          );
        });
        H.rule(0.016, 0.984, R + 30);
        R += 30;
      });
      H.say(
        0.026,
        R + 11,
        e(
          "↑ better / ↓ worse than the stage before, relative to the limit",
          "↑ tốt hơn / ↓ kém hơn chặng trước, so theo giới hạn",
        ),
        {
          size: 10.5,
          color: MUTED,
        },
      );
      R += 26;
      const P = [];
      const q = (t) =>
        t
          .slice(0, 4)
          .map((t) => t.k)
          .join("; ");
      if (x.length) {
        P.push(
          e(
            `Must-have not met: ${q(x)}. Stay at ${B} until corrected and measured again.`,
            `Bắt buộc mà chưa đạt: ${q(x)}. Ở lại chặng ${B} đến khi sửa và đo lại.`,
          ),
        );
      }
      if (E.length) {
        P.push(
          e(
            `Not measured at ${B}: ${q(E)}. Measure before deciding.`,
            `Chưa đo ở ${B}: ${q(E)}. Đo xong rồi mới quyết định.`,
          ),
        );
      }
      const D = u.filter((t) => t.lost);
      if (D.length) {
        P.push(
          e(
            `Met at the stage before and failing now: ${q(D)}. Compare what changed: levelling, foundation, material, gauge, operator, room temperature.`,
            `Chặng trước đạt mà nay hỏng: ${q(D)}. So những gì đã đổi: cân máy, nền móng, vật liệu, thiết bị đo, người vận hành, nhiệt độ phòng.`,
          ),
        );
      }
      if (A.length) {
        P.push(
          e(
            `Optional items not met: ${q(A)}. Agree on owner, date and price reduction if any.`,
            `Mục không bắt buộc chưa đạt: ${q(A)}. Thống nhất người phụ trách, hạn, và giảm giá nếu có.`,
          ),
        );
      }
      if (N.length) {
        P.push(
          e(
            `Still met but getting worse: ${q(N)}. Watch these at the next stage.`,
            `Vẫn đạt nhưng kém dần: ${q(N)}. Theo dõi kỹ ở chặng sau.`,
          ),
        );
      }
      if (!P.length) {
        P.push(
          e(
            `All requirements are met at ${B}: sign and go on.`,
            `Mọi yêu cầu đều đạt ở ${B}: ký và sang chặng tiếp theo.`,
          ),
        );
      }
      t.stat("Gate", "Chặng", B);
      t.stat("Must-have not met / not measured", "Bắt buộc chưa đạt / chưa đo", `${x.length} / ${E.length}`);
      return close(t, H, R, e, P, level, e("Requirement tracking", "Theo dõi yêu cầu"), [
        `met = ${$(a.map((t, e) => u.filter((t) => T(t, e)).length))}`,
        `fig, ax = plt.subplots(); ax.bar(${$(a)}, met)`,
      ]);
    },
  });
  const N = (t) => {
    const e = String(t || "").trim();
    const n = e.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const i = e.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
    const a = n ? [+n[1], +n[2], +n[3]] : i ? [+i[3], +i[2], +i[1]] : null;
    if (!a) {
      return null;
    }
    const h = new Date(a[0], a[1] - 1, a[2]);
    if (h.getMonth() === a[1] - 1) {
      return h;
    } else {
      return null;
    }
  };
  function F(t, e, n, i) {
    const a = (n) => Math.exp(-((n / e) ** t));
    const h = (e * 3.2) / 4000;
    const o = [];
    let l = 0;
    for (let t = 1; t <= 4000; t++) {
      const e = t * h;
      l += (h * (a(e - h) + a(e - h / 2) * 4 + a(e))) / 6;
      o.push([e, (n * a(e) + i * (1 - a(e))) / l]);
    }
    return o;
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
      M,
      WHO,
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const n = Object.fromEntries(["k", "c", "w", "d", "s"].map((e) => [e, t.text(t.v[e])]));
      const i = String(t.v.at || "").trim();
      const a = i ? N(i) : new Date(new Date().setHours(0, 0, 0, 0));
      if (new Set(["k", "c", "w", "d", "s"].map((e) => t.v[e])).size < 5) {
        t.fail("Choose a different column for each input.", "Mỗi ô hãy chọn một cột khác nhau.");
      }
      if (!a) {
        t.fail(
          "The review date must look like 2027-03-15 or 15/03/2027.",
          "Ngày xét phải có dạng 15/03/2027 hoặc 2027-03-15.",
        );
      }
      const h = n.k
        .map((t, e) => ({
          k: String(t || "").trim(),
          c: String(n.c[e] || "")
            .trim()
            .toUpperCase()
            .slice(0, 1),
          w: String(n.w[e] || "").trim(),
          d: N(n.d[e]),
          dt: String(n.d[e] || "").trim(),
          done: /^(xong|đã xong|đóng|đã đóng|hoàn thành|done|closed|close|ok|x)$/i.test(
            String(n.s[e] || "").trim(),
          ),
          row: e + 1,
        }))
        .filter((t) => t.k || t.c || t.w || t.dt);
      h.forEach((t) => {
        t.k = t.k || "#" + t.row;
      });
      if (!h.length || h.length > 300) {
        t.fail("Needs 1 to 300 items.", "Cần 1 đến 300 mục.");
      }
      const o = h.find((t) => !"ABC".includes(t.c) || !t.c);
      if (o) {
        t.fail(
          `Data row ${o.row}: the class must be A, B or C.`,
          `Dòng dữ liệu ${o.row}: mức phải là A, B hoặc C.`,
        );
      }
      const r = h.filter((t) => !t.done);
      const g = r.filter((t) => t.c === "A");
      const u = r.filter((t) => t.c === "B");
      const p = r.filter((t) => t.d && t.d < a);
      const m = r.filter((t) => !t.w || !t.d);
      const f = u.filter((t) => !t.w || !t.d);
      const $ = r.filter(
        (t) =>
          t.c !== "A" &&
          /an toàn|khoá liên động|khóa liên động|dừng khẩn|che chắn|pháp lý|kiểm định|\bsafety\b|interlock|e-?stop|emergency stop|guard|legal/i.test(
            t.k,
          ),
      );
      const level = g.length || f.length || $.length ? "bad" : u.length || p.length ? "warn" : "ok";
      const M = sheet(t, 1500);
      const A = (t) => Math.round((a - t.d) / 86400000);
      r.sort((t, e) => t.c.localeCompare(e.c) || (t.d || Infinity) - (e.d || Infinity));
      let E = M.header(
        t.title || e("OPEN ITEMS BEFORE RELEASE", "VIỆC CÒN TỒN TRƯỚC KHI RELEASE"),
        `${r.length} ${e("open of", "còn mở trên")} ${h.length}`,
        {
          level,
          text: g.length
            ? e("DO NOT RELEASE", "CHƯA ĐƯỢC RELEASE")
            : $.length
              ? e("SAFETY ITEM: CHECK THE CLASS", "MỤC AN TOÀN: XEM LẠI MỨC")
              : f.length
                ? e(`${f.length} B ITEM(S) WITHOUT OWNER / DATE`, `${f.length} MỤC B THIẾU NGƯỜI / HẠN`)
                : u.length || p.length
                  ? e("RELEASE WITH CONDITIONS", "RELEASE CÓ ĐIỀU KIỆN")
                  : e("READY", "SẴN SÀNG RELEASE"),
        },
        [
          [e("Machine / project", "Máy / dự án"), t.v.mc],
          [e("Date of review", "Ngày xét"), i || today()],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Rule", "Quy tắc"), e("A closed, every B has owner and date", "hết A, mỗi B có người và hạn")],
        ],
      );
      E = M.tiles(E, [
        [
          "A",
          String(g.length),
          e("safety, law, product quality", "an toàn, luật, chất lượng"),
          g.length ? "bad" : "ok",
        ],
        [
          "B",
          String(u.length),
          e("must be closed after release", "phải đóng sau release"),
          u.length ? "warn" : "ok",
        ],
        ["C", String(r.length - g.length - u.length), e("improvement", "cải tiến"), ""],
        [
          e("Overdue", "Quá hạn"),
          String(p.length),
          p.length ? `${e("up to", "lâu nhất")} ${Math.max(...p.map(A))} ${e("days", "ngày")}` : "",
          p.length ? "bad" : "ok",
        ],
        [
          e("Closed", "Đã đóng"),
          (((h.length - r.length) * 100) / h.length).toFixed(0) + "%",
          `${h.length - r.length}/${h.length}`,
          "",
        ],
      ]);
      if (r.length) {
        const n = x(r.map((t) => t.w || e("nobody", "chưa ai nhận")))
          .map((t) => ({
            w: t,
            l: r.filter((n) => (n.w || e("nobody", "chưa ai nhận")) === t),
          }))
          .sort((t, e) => e.l.length - t.l.length)
          .slice(0, 8);
        const i = 60 + n.length * 26;
        M.panel(
          0.016,
          0.984,
          E,
          E + i,
          e("Open items by owner", "Việc còn mở theo người phụ trách"),
          e("red A · orange B · grey C", "đỏ A · cam B · xám C"),
        );
        const h = M.axis(
          0.2,
          0.96,
          E + 34,
          E + i - 14,
          {
            range: [0, n[0].l.length * 1.15],
            showticklabels: false,
          },
          {
            range: [n.length - 0.4, -0.6],
            tickvals: n.map((t, e) => e),
            ticktext: n.map((e) => t.safe(cut(e.w, 24))),
            showgrid: false,
          },
        );
        const o = n.map(() => 0);
        [
          ["A", BAD],
          ["B", "#FCBF1D"],
          ["C", GREY],
        ].forEach(([t, color]) => {
          const i = n.map((e) => e.l.filter((e) => e.c === t).length);
          M.put(h, {
            type: "bar",
            orientation: "h",
            x: i,
            y: i.map((t, e) => e),
            base: o.slice(),
            width: 0.6,
            marker: {
              color,
            },
          });
          i.forEach((t, e) => {
            if (t) {
              M.mark(h, o[e] + t / 2, e, String(t), {
                color: "#fff",
              });
            }
            o[e] += t;
          });
        });
        E += i + 12;
        E = M.table(
          E,
          [
            ["", 0.026],
            [e("Item", "Nội dung"), 0.055],
            [e("Owner", "Phụ trách"), 0.66],
            [e("Due", "Hạn"), 0.86, v],
            [e("Late", "Trễ"), 0.974, v],
          ],
          r
            .slice(0, 24)
            .map((t) => [
              [t.c, t.c === "A" ? BAD : t.c === "B" ? WARN : MUTED, true],
              [cut(t.k, 76), null, t.c === "A"],
              t.w ? cut(t.w, 20) : [e("nobody", "chưa ai nhận"), BAD, true],
              t.dt ? cut(t.dt, 12) : [e("no date", "chưa có hạn"), BAD, true],
              t.d && t.d < a ? [`${A(t)} ${e("d", "ngày")}`, BAD, true] : "–",
            ]),
          23,
        );
        if (r.length > 24) {
          M.say(0.026, E - 2, `… ${r.length - 24} ${e("more", "mục nữa")}`, {
            size: 11,
            color: MUTED,
          });
          E += 12;
        }
      }
      const S = [];
      if (g.length) {
        S.push(
          e(
            `Close before release: ${g
              .slice(0, 3)
              .map((t) => t.k)
              .join("; ")}.`,
            `Phải đóng trước khi release: ${g
              .slice(0, 3)
              .map((t) => t.k)
              .join("; ")}.`,
          ),
        );
      }
      if ($.length) {
        S.push(
          e(
            `Safety or legal item classed below A: ${$.slice(0, 3)
              .map((t) => t.k)
              .join("; ")}. Class it A and close it before release. If it is not a safety matter, reword it.`,
            `Mục an toàn hoặc pháp lý đang xếp dưới mức A: ${$.slice(0, 3)
              .map((t) => t.k)
              .join(
                "; ",
              )}. Xếp mức A và đóng trước khi release. Nếu không phải việc an toàn thì viết lại cho rõ.`,
          ),
        );
      }
      if (m.length) {
        S.push(
          e(
            `${m.length} item(s) have no owner or no readable date: assign them in this meeting.`,
            `${m.length} mục chưa có người nhận hoặc hạn đọc được: phân công ngay trong buổi họp.`,
          ),
        );
      }
      if (p.length) {
        S.push(
          e(
            `Overdue: ${p
              .slice(0, 3)
              .map((t) => t.k)
              .join("; ")}. Set a new date with the reason.`,
            `Quá hạn: ${p
              .slice(0, 3)
              .map((t) => t.k)
              .join("; ")}. Đặt hạn mới kèm lý do.`,
          ),
        );
      }
      if (!g.length && !!u.length && !f.length && !$.length) {
        S.push(
          e(
            "Release is possible with a signed date for every B item; keep part of the final payment until they are closed.",
            "Có thể release nếu mọi mục B có hạn được ký; giữ lại một phần thanh toán cuối đến khi đóng hết.",
          ),
        );
      }
      if (!S.length) {
        S.push(e("No blocking item: release.", "Không còn việc chặn: được release."));
      }
      t.stat(
        "Open A / B / C",
        "Còn mở A / B / C",
        `${g.length} / ${u.length} / ${r.length - g.length - u.length}`,
      );
      t.stat("Overdue", "Quá hạn", String(p.length));
      return close(t, M, E, e, S, level, e("Open items", "Việc còn tồn"), [
        `n = [${g.length}, ${u.length}, ${r.length - g.length - u.length}]`,
        'fig, ax = plt.subplots(); ax.bar(["A", "B", "C"], n)',
      ]);
    },
  });
  const H = (t) => {
    let e = 1;
    let n = 1 + 1 / t;
    while (n < 7) {
      e *= n;
      n++;
    }
    return (
      Math.exp(
        (n - 0.5) * Math.log(n) - n + Math.log(Math.PI * 2) * 0.5 + 1 / (n * 12) - 1 / (n ** 3 * 360),
      ) / e
    );
  };
  Extra.costRate = F;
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
      M,
      WHO,
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const [n, i, a, h, o] = ["b", "e", "cp", "cf", "hy"].map((e) => t.n(e));
      if (!(n >= 0.3) || !(n <= 20) || !(i > 0) || !(a > 0) || !(h > 0) || !(o > 0)) {
        t.fail(
          "β must be 0.3 to 20; the other numbers must be positive.",
          "β từ 0,3 đến 20; các số khác phải dương.",
        );
      }
      const r = F(n, i, a, h);
      const g = h / (i * H(n));
      const u = r.reduce((t, e) => (e[1] < t[1] ? e : t));
      const p = n > 1 && h > a && u[1] < g * 0.98 && u[0] < i * 3;
      const d = p ? u[0] : null;
      const k = r.filter((t) => p && t[1] <= u[1] * 1.05);
      const b = (t) => Math.exp(-((t / i) ** n));
      const w = (t) => Math.round(t).toLocaleString("en-US");
      const T = sheet(t, 1100);
      const level = p ? "ok" : "warn";
      const A = (t) => (t * o).toFixed(t * o >= 100 ? 0 : 2);
      const E = i * H(n);
      const S = k.length ? Math.max(1, 10 ** Math.floor(Math.log10(k[k.length - 1][0])) / 10) : 1;
      const N = p ? Math.floor(d / S) * S : null;
      let B = T.header(
        t.title || e("PM INTERVAL", "CHU KỲ THAY PHỤ TÙNG"),
        `${t.v.pt || e("spare part", "phụ tùng")} · Weibull β = ${n}, η = ${w(i)} h`,
        {
          level,
          text: p ? `${e("REPLACE AT", "THAY Ở")} ${w(N)} h` : e("REPLACE WHEN IT FAILS", "HỎNG MỚI THAY"),
        },
        [
          [e("Spare part", "Phụ tùng"), t.v.pt],
          [e("Machine", "Máy"), t.v.mc],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      B = T.tiles(B, [
        [
          e("Cheapest interval", "Chu kỳ rẻ nhất"),
          p ? w(d) + " h" : "—",
          p
            ? `${e("within 5%", "lệch dưới 5%")}: ${w(k[0][0])} … ${w(k[k.length - 1][0])}`
            : e("planned change does not pay", "thay trước không có lợi"),
          level,
        ],
        [
          e("Cost per year", "Chi phí mỗi năm"),
          A(p ? u[1] : g),
          e("same unit as the inputs", "cùng đơn vị đã nhập"),
          "",
        ],
        [
          e("If run to failure", "Nếu để hỏng mới thay"),
          A(g),
          p ? `${e("planned change saves", "thay trước giảm")} ${((1 - u[1] / g) * 100).toFixed(0)}%` : "",
          "",
        ],
        [
          e("Fails before the change", "Hỏng trước khi kịp thay"),
          p ? ((1 - b(d)) * 100).toFixed(1) + "%" : "100%",
          e("of the parts", "số phụ tùng"),
          "",
        ],
        [
          e("Changes per year", "Số lần thay mỗi năm"),
          (o / (p ? r.filter((t) => t[0] <= d).length && (a * b(d) + h * (1 - b(d))) / u[1] : E)).toFixed(1),
          e("spares to stock and order", "để đặt phụ tùng"),
          "",
        ],
      ]);
      T.panel(
        0.016,
        0.984,
        B,
        B + 320,
        e("Cost per year against the replacement interval", "Chi phí mỗi năm theo chu kỳ thay"),
        e("hours", "giờ"),
      );
      const R = Math.min(i * 3.2, Math.max(i * 2.2, (d || 0) * 2));
      const O = r.filter((t, e) => t[0] <= R && e % 8 == 0 && t[1] < Math.max(g, u[1]) * 4);
      const I = T.axis(
        0.07,
        0.972,
        B + 40,
        B + 286,
        {
          range: [0, R],
          nticks: 10,
        },
        {
          range: [0, Math.min(g * 3.2, Math.max(...O.map((t) => t[1]))) * o],
          nticks: 6,
        },
      );
      if (p) {
        T.area(I, k[0][0], k[k.length - 1][0], 0, 1, "rgba(21,128,61,0.10)", {
          py: true,
        });
      }
      T.put(I, {
        type: "scatter",
        mode: "lines",
        x: O.map((t) => t[0]),
        y: O.map((t) => t[1] * o),
        line: {
          color: BLUE,
          width: 2.6,
        },
      });
      T.seg(I, 0, 1, g * o, g * o, BAD, {
        px: true,
        dash: "dash",
      });
      T.mark(I, 1, g * o, e("run to failure", "hỏng mới thay"), {
        px: true,
        at: "right",
        v: "bottom",
        color: BAD,
      });
      if (p) {
        T.seg(I, d, d, 0, 1, color, {
          py: true,
          dash: "dash",
        });
        T.mark(I, d, 1, `${w(d)} h`, {
          py: true,
          v: "top",
          at: "left",
          dx: 5,
          color,
        });
      }
      B += 332;
      const P = p ? x([0.5, 0.75, 1, 1.25, 1.5].map((t) => t * d)) : [0.5, 0.75, 1, 1.5, 2].map((t) => t * i);
      B = T.table(
        B,
        [
          [e("Interval (h)", "Chu kỳ (giờ)"), 0.2, v],
          [e("Fails before", "Hỏng trước"), 0.42, v],
          [e("Cost per year", "Chi phí mỗi năm"), 0.68, v],
          [e("Against run to failure", "So với hỏng mới thay"), 0.974, v],
        ],
        P.map((t) => {
          const e = r.reduce((e, n) => (Math.abs(n[0] - t) < Math.abs(e[0] - t) ? n : e));
          return [
            [w(t), null, true],
            ((1 - b(t)) * 100).toFixed(1) + "%",
            A(e[1]),
            [
              `${e[1] <= g ? "−" : "+"}${Math.abs((1 - e[1] / g) * 100).toFixed(0)}%`,
              e[1] < g ? color : BAD,
              true,
            ],
          ];
        }),
      );
      const q = p
        ? [
            e(
              `Put ${w(N)} running hours into the PM plan; anything between ${w(k[0][0])} and ${w(k[k.length - 1][0])} costs almost the same, so choose the nearest planned stop.`,
              `Ghi ${w(N)} giờ chạy vào kế hoạch PM; từ ${w(k[0][0])} đến ${w(k[k.length - 1][0])} giờ chi phí gần như nhau, nên chọn lần dừng máy theo kế hoạch gần nhất.`,
            ),
            e(
              `Even so, ${((1 - b(d)) * 100).toFixed(1)}% will fail earlier: keep at least one spare on the shelf.`,
              `Dù vậy vẫn có ${((1 - b(d)) * 100).toFixed(1)}% hỏng sớm hơn: luôn giữ ít nhất một cái dự phòng.`,
            ),
          ]
        : [
            n <= 1
              ? e(
                  "β ≤ 1: the part does not wear out, a new one is not better than the old one. Look for the cause of early failures instead.",
                  "β ≤ 1: phụ tùng không hỏng do mòn, cái mới không tốt hơn cái cũ. Hãy tìm nguyên nhân hỏng sớm.",
                )
              : e(
                  "A breakdown is not expensive enough to justify early changes. Keep a spare and change on failure, or use condition monitoring.",
                  "Một lần hỏng chưa đủ tốn để thay sớm. Giữ sẵn phụ tùng và thay khi hỏng, hoặc theo dõi tình trạng.",
                ),
          ];
      q.push(
        e(
          "This is a cost rule only. If a failure can hurt someone, damage the environment or disable a safety function, follow the safety requirement, not this interval.",
          "Đây chỉ là bài toán chi phí. Nếu hỏng có thể gây tai nạn, hại môi trường hoặc làm mất chức năng an toàn thì theo yêu cầu an toàn, không theo chu kỳ này.",
        ),
      );
      q.push(
        e(
          "Update β and η every year with the real failure hours.",
          "Mỗi năm cập nhật β và η bằng số giờ hỏng thật.",
        ),
      );
      t.stat("Best interval", "Chu kỳ tốt nhất", p ? d.toFixed(1) : "—");
      t.stat(
        "Cost per hour: best / run to failure",
        "Chi phí mỗi giờ: tốt nhất / hỏng mới thay",
        `${u[1].toPrecision(5)} / ${g.toPrecision(5)}`,
      );
      t.note(
        "Age replacement model: planned change at a fixed age, or at failure if that comes first; the new part is as good as new.",
        "Mô hình thay theo tuổi: thay ở một mốc giờ cố định, hoặc khi hỏng nếu hỏng trước; phụ tùng mới như ban đầu.",
      );
      return close(t, T, B, e, q, level, e("PM interval", "Chu kỳ thay phụ tùng"), [
        `t, c = ${$(O.map((t) => t[0]))}, ${$(O.map((t) => t[1] * o))}`,
        "fig, ax = plt.subplots(figsize=(8, 4)); ax.plot(t, c)",
      ]);
    },
  });
})();
