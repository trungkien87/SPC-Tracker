/* One-page reports: machine count, supplier score, FMEA, line simulation. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const { col, num, text } = Extra;
  const a = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, rgba, sum, mean } = a;
  const { NAVY, BLUE, TEAL, GREY, OK: y, BAD, WARN, MUTED } = a.C;
  const $ = Extra.py;
  const v = "right";
  const cut = (t, e) => (String(t).length > e ? String(t).slice(0, e - 1) + "…" : String(t));
  const WHO = HEAD.find((t) => t.id === "who");
  const PART = HEAD.find((t) => t.id === "part");
  const E = HEAD.find((t) => t.id === "mc");
  const close = (t, e, n, i, a, o, h, r) => {
    n = e.actions(n, i("Suggested actions", "Đề xuất hành động"), a, o);
    n = e.sign(n, [i("Prepared", "Người lập"), i("Checked", "Kiểm tra"), i("Approved", "Phê duyệt")]);
    a.forEach((e, n) => t.stat(`Action ${n + 1}`, `Hành động ${n + 1}`, e));
    return e.done(n, h, r);
  };
  Extra.projectKit = {
    cut,
    close,
    WHO,
    PART,
    MC: E,
  };
  const O = (t, e, n) => {
    const i = Object.fromEntries(e.map((e) => [e, t.num(t.v[e])]));
    const a = Object.fromEntries(n.map((e) => [e, t.v[e] >= 0 ? t.text(t.v[e]) : null]));
    const o = i[e[0]].map((t, o) =>
      Object.assign(
        {
          row: o + 1,
        },
        Object.fromEntries(e.map((t) => [t, i[t][o]])),
        Object.fromEntries(n.map((t) => [t, a[t] ? String(a[t][o] || "").trim() : ""])),
      ),
    );
    const h = o.find(
      (t) => e.some((e) => t[e] === null) && (e.some((e) => t[e] !== null) || n.some((e) => t[e])),
    );
    if (h) {
      const n = t.head[t.v[e.find((t) => h[t] === null)]];
      t.fail(
        `Data row ${h.row}: no number in "${n}". Fill it in or delete the row; it is not skipped silently.`,
        `Dòng dữ liệu ${h.row}: cột "${n}" chưa có số. Điền vào hoặc xoá dòng đó; app không tự bỏ qua.`,
      );
    }
    return o.filter((t) => e.every((e) => t[e] !== null));
  };
  const C = (t, e) => {
    if (new Set(e.map((e) => t.v[e])).size < e.length) {
      t.fail("Choose a different column for each input.", "Mỗi ô hãy chọn một cột khác nhau.");
    }
  };
  Extra.projectKit.rowsOf = O;
  Extra.projectKit.distinct = C;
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
      E,
      WHO,
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      C(t, ["p", "d", "c", ...(t.v.u >= 0 ? ["u"] : [])]);
      const n = O(t, ["d", "c"], ["p"]);
      const i = t.v.u >= 0 ? t.num(t.v.u) : null;
      const a = t.n("dy");
      const h = t.n("h");
      const r = t.n("o") / 100;
      const l = t.n("mx") / 100;
      const p = t.n("m");
      if (!n.length || n.length > 20) {
        t.fail("Needs 1 to 20 products.", "Cần 1 đến 20 sản phẩm.");
      }
      if (n.some((t) => t.d < 0 || !(t.c > 0))) {
        t.fail(
          "Demand cannot be negative; cycle time must be above 0.",
          "Sản lượng không được âm; chu kỳ phải lớn hơn 0.",
        );
      }
      if (
        !(a > 0) ||
        !(a <= 366) ||
        !(h > 0) ||
        !(h <= 24) ||
        !(r > 0) ||
        !(r <= 1) ||
        !(l > 0) ||
        !(l <= 1) ||
        !(p >= 0)
      ) {
        t.fail(
          "Check days (≤ 366), hours (≤ 24), OEE and load (≤ 100%).",
          "Kiểm lại số ngày (≤ 366), giờ (≤ 24), OEE và mức tải (≤ 100%).",
        );
      }
      n.forEach((t) => {
        t.run = (t.d * t.c) / 3600 / r;
        t.set = i ? (Math.max(0, i[t.row - 1] || 0) * p) / 60 : 0;
        t.t = t.run + t.set;
      });
      n.sort((t, e) => e.t - t.t);
      const d = sum(n.map((t) => t.d));
      if (!(d > 0)) {
        t.fail("Total demand is 0.", "Tổng sản lượng bằng 0.");
      }
      const f = a * h;
      const y = sum(n.map((t) => t.t));
      const k = y / f;
      const x = Math.max(1, Math.ceil(k / l - 1e-9));
      const M = k / x;
      const S = (f * 3600) / d;
      const E = sum(n.map((t) => t.d * t.c)) / d;
      const T = (x * l) / k - 1;
      const F = [-0.2, 0, 0.1, 0.2, 0.3, 0.5].map((t) => [
        t,
        Math.max(1, Math.ceil((k * (1 + t)) / l - 1e-9)),
      ]);
      const D = sheet(t, 1200);
      const A = (t) => Math.round(t).toLocaleString("en-US");
      const R = T < 0.1 ? "warn" : "ok";
      let H = D.header(
        t.title || e("MACHINE NEED", "NHU CẦU MÁY"),
        `${n.length} ${e("product(s)", "sản phẩm")} · ${A(d)} ${e("parts per year", "chi tiết mỗi năm")}`,
        {
          level: "ok",
          text: e(`${x} MACHINE${x > 1 ? "S" : ""}`, `CẦN ${x} MÁY`),
        },
        [
          [e("Machine type", "Loại máy"), t.v.mc],
          [e("Hours available per machine", "Giờ chạy được mỗi máy"), `${A(f)} h/${e("year", "năm")}`],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      H = D.tiles(H, [
        [
          e("Calculated need", "Nhu cầu tính ra"),
          k.toFixed(2),
          e("machines at 100% load", "máy, nếu chạy 100% tải"),
          "",
        ],
        [
          e("Load with this number", "Mức tải với số máy này"),
          (M * 100).toFixed(0) + "%",
          `${e("limit", "cho phép")} ${l * 100}%`,
          "ok",
        ],
        [
          e("Takt time", "Nhịp takt"),
          S.toFixed(1) + " s",
          e("one part per, whole plant", "phải ra 1 chi tiết"),
          "",
        ],
        [
          e("Room for growth", "Còn tăng được"),
          "+" + (T * 100).toFixed(0) + "%",
          e("demand before one more machine", "sản lượng, trước khi thêm máy"),
          R,
        ],
        [
          e("Mean cycle time", "Chu kỳ trung bình"),
          E.toFixed(1) + " s",
          `${e("target for the supplier", "mục tiêu cho nhà thầu")} ≤ ${(S * x * r * l).toFixed(1)} s`,
          "",
        ],
      ]);
      const q = Math.max(210, 60 + n.length * 26);
      D.panel(
        0.016,
        0.6,
        H,
        H + q,
        e("Machine hours per year", "Giờ máy mỗi năm"),
        e("dark: running · orange: change-over", "đậm: chạy · cam: đổi mã"),
      );
      const P = D.axis(
        0.17,
        0.585,
        H + 36,
        H + q - 26,
        {
          rangemode: "tozero",
          nticks: 6,
          range: [0, n[0].t * 1.22],
        },
        {
          range: [n.length - 0.4, -0.6],
          tickvals: n.map((t, e) => e),
          ticktext: n.map((e) => t.safe(cut(e.p, 16))),
          showgrid: false,
        },
      );
      D.put(P, {
        type: "bar",
        orientation: "h",
        x: n.map((t) => t.run),
        y: n.map((t, e) => e),
        width: 0.6,
        marker: {
          color: BLUE,
        },
      });
      D.put(P, {
        type: "bar",
        orientation: "h",
        x: n.map((t) => t.set),
        y: n.map((t, e) => e),
        base: n.map((t) => t.run),
        width: 0.6,
        marker: {
          color: "#FCBF1D",
        },
      });
      n.forEach((t, e) =>
        D.mark(P, t.t, e, `${A(t.t)} h (${((t.t * 100) / y).toFixed(0)}%)`, {
          at: "left",
          dx: 5,
        }),
      );
      D.panel(
        0.612,
        0.984,
        H,
        H + q,
        e("If demand changes", "Nếu sản lượng thay đổi"),
        e("machines needed", "số máy cần"),
      );
      const I = D.axis(
        0.65,
        0.97,
        H + 40,
        H + q - 28,
        {
          range: [-0.6, F.length - 0.4],
          tickvals: F.map((t, e) => e),
          ticktext: F.map((t) => (t[0] > 0 ? "+" : "") + Math.round(t[0] * 100) + "%"),
        },
        {
          range: [0, Math.max(...F.map((t) => t[1])) * 1.25],
          showticklabels: false,
        },
      );
      D.put(I, {
        type: "bar",
        x: F.map((t, e) => e),
        y: F.map((t) => t[1]),
        width: 0.62,
        marker: {
          color: F.map((t) => (t[1] > x ? WARN : t[0] === 0 ? NAVY : "#7B9FC3")),
        },
      });
      F.forEach((t, e) =>
        D.mark(I, e, t[1], String(t[1]), {
          v: "bottom",
          size: 13,
        }),
      );
      H += q + 12;
      H = D.table(
        H,
        [
          [e("Product", "Sản phẩm"), 0.026],
          [e("Parts / year", "Chi tiết / năm"), 0.45, v],
          [e("Cycle time (s)", "Chu kỳ (giây)"), 0.6, v],
          [e("Running (h)", "Chạy (h)"), 0.73, v],
          [e("Change-over (h)", "Đổi mã (h)"), 0.86, v],
          [e("Total (h)", "Cộng (h)"), 0.974, v],
        ],
        [
          ...n.map((t) => [
            [cut(t.p, 40), null, true],
            A(t.d),
            String(t.c),
            A(t.run),
            A(t.set),
            [A(t.t), null, true],
          ]),
          [
            [e("Total", "Cộng"), null, true],
            A(d),
            "",
            A(sum(n.map((t) => t.run))),
            A(sum(n.map((t) => t.set))),
            [A(y), NAVY, true],
          ],
        ],
      );
      const B = Math.ceil(((y / f / l) * r) / Math.min(1, r + 0.1) - 1e-9);
      const L = [
        e(
          `Write into the specification: cycle time ≤ ${(S * x * r * l).toFixed(1)} s per part at OEE ${r * 100}%, tested on your own parts. For the line simulation, the needed output is ${(d / f).toFixed(0)} good parts per hour.`,
          `Ghi vào spec: chu kỳ ≤ ${(S * x * r * l).toFixed(1)} giây / chi tiết ở OEE ${r * 100}%, thử bằng chính chi tiết của bạn. Khi mô phỏng dây chuyền, sản lượng cần là ${(d / f).toFixed(0)} chi tiết đạt mỗi giờ.`,
        ),
        R === "warn"
          ? e(
              `Only +${(T * 100).toFixed(0)}% room for growth: ask sales for the 3-year forecast before fixing the number.`,
              `Chỉ còn dư +${(T * 100).toFixed(0)}%: hỏi kinh doanh dự báo 3 năm trước khi chốt số máy.`,
            )
          : e(
              `Demand can grow by ${(T * 100).toFixed(0)}% before the next machine.`,
              `Sản lượng còn tăng được ${(T * 100).toFixed(0)}% rồi mới cần thêm máy.`,
            ),
      ];
      if (x > 1 && B < x) {
        L.push(
          e(
            `Raising OEE by 10 points would save a machine (${B} instead of ${x}): compare that cost first.`,
            `Tăng OEE thêm 10 điểm sẽ bớt được máy (${B} thay vì ${x}): so chi phí cách này trước.`,
          ),
        );
      }
      if (x === 1) {
        L.push(
          e(
            "One machine means no backup: plan spare parts and an emergency route.",
            "Chỉ một máy thì không có máy dự phòng: chuẩn bị phụ tùng và phương án khi máy hỏng.",
          ),
        );
      }
      t.stat("Machines needed", "Số máy cần", `${x} (${k.toFixed(3)})`);
      t.stat("Takt time", "Nhịp takt", S.toFixed(2) + " s");
      t.note(
        "OEE is an assumption here. Use the measured OEE of a similar machine when you have it.",
        "OEE ở đây là số giả định. Nếu có máy tương tự, hãy dùng OEE đo thật.",
      );
      return close(t, D, H, e, L, R, e("Machine need", "Nhu cầu máy"), [
        `names, hours = ${$(n.map((t) => t.p))}, ${$(n.map((t) => t.t))}`,
        "fig, ax = plt.subplots(figsize=(8, 5)); ax.barh(names, hours); ax.invert_yaxis()",
      ]);
    },
  });
  const T = [1, 2, 3, 4, 5];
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
      ...T.map((t) =>
        col("v" + t, `Supplier ${t}`, `Nhà thầu ${t}`, {
          abs: true,
          pick: t + 2,
          optional: t > 2,
          auto: true,
          quiet: true,
          loose: true,
        }),
      ),
      num("max", "Highest score on the scale", "Điểm cao nhất của thang", 5),
      E,
      WHO,
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const n = T.filter((e) => t.v["v" + e] >= 0).map((t) => "v" + t);
      const i = t.n("max");
      C(t, ["k", "w", ...(t.v.q >= 0 ? ["q"] : []), ...n]);
      const a = O(t, ["w", ...n], ["k"]);
      const h = t.v.q >= 0 ? t.num(t.v.q) : null;
      const r = t.num(t.v.w).filter((t) => t !== null).length - a.length;
      if (r > 0) {
        t.fail(
          `${r} criterion row(s) have a missing score. Score every supplier on every criterion.`,
          `${r} tiêu chí còn thiếu điểm. Hãy chấm đủ mọi nhà thầu ở mọi tiêu chí.`,
        );
      }
      if (a.length < 2 || a.length > 20 || n.length < 2) {
        t.fail("Needs 2 to 20 criteria and 2 to 5 suppliers.", "Cần 2 đến 20 tiêu chí và 2 đến 5 nhà thầu.");
      }
      if (!(i > 0) || !!a.some((t) => t.w < 0 || n.some((e) => t[e] < 0 || t[e] > i))) {
        t.fail(
          `Weights cannot be negative and scores must be 0 to ${i}.`,
          `Trọng số không được âm, điểm phải từ 0 đến ${i}.`,
        );
      }
      const p = sum(a.map((t) => t.w));
      if (!(p > 0)) {
        t.fail("All weights are 0.", "Mọi trọng số đều bằng 0.");
      }
      const u = n.map((e, n) => ({
        id: e,
        n: t.head[t.v[e]],
        s: (sum(a.map((t) => t.w * t[e])) * 100) / p / i,
        miss: a.filter((t) => h && h[t.row - 1] !== null && t[e] < h[t.row - 1]),
      }));
      const d = u.slice().sort((t, e) => (t.miss.length > 0) - (e.miss.length > 0) || e.s - t.s);
      const f = d.filter((t) => !t.miss.length);
      const b = f[0];
      const M = f[1];
      const S = M
        ? a.filter((t, e) =>
            [0, 0.5, 1.5].some((t) => {
              const n = a.map((n, i) => n.w * (e === i ? t : 1));
              return (
                sum(n) > 0 &&
                ((t) =>
                  f.map((e) => [e, sum(a.map((n, i) => t[i] * n[e.id]))]).sort((t, e) => e[1] - t[1])[0][0])(
                  n,
                ) !== b
              );
            }),
          )
        : [];
      const E = M && b.s - M.s < 1e-9;
      const level = b ? (E || S.length ? "warn" : "ok") : "bad";
      const D = sheet(t, 1300);
      let A = D.header(
        t.title || e("SUPPLIER COMPARISON", "SO SÁNH NHÀ THẦU"),
        `${n.length} ${e("suppliers", "nhà thầu")} · ${a.length} ${e("criteria", "tiêu chí")}`,
        {
          level,
          text: b
            ? E
              ? e("TIE", "ĐIỂM BẰNG NHAU")
              : cut(b.n, 22)
            : e("NONE QUALIFIES", "KHÔNG AI ĐỦ ĐIỀU KIỆN"),
        },
        [
          [e("Machine", "Máy"), t.v.mc],
          [e("Scale", "Thang điểm"), `0 … ${i}`],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      A = D.tiles(
        A,
        d.map((t, n) => [
          `${n + 1}. ${cut(t.n, 22)}`,
          t.s.toFixed(1),
          t.miss.length
            ? `${t.miss.length} ${e("must-have missed", "điều kiện không đạt")}`
            : e("of 100, all must-haves met", "trên 100, đủ điều kiện"),
          t.miss.length ? "bad" : t === b ? "ok" : "",
        ]),
      );
      const R = 0.5 / n.length;
      const H = (t) => 0.48 + (t + 0.5) * R;
      D.rect(0.016, 0.984, A, A + 24, NAVY);
      [
        [e("Criterion", "Tiêu chí"), 0.026],
        [e("Weight", "Trọng số"), 0.39, v],
        [e("Min.", "Tối thiểu"), 0.46, v],
      ].forEach(([t, e, n]) =>
        D.say(e, A + 12, t, {
          size: 11,
          bold: true,
          color: "#fff",
          at: n,
        }),
      );
      u.forEach((t, e) =>
        D.say(H(e), A + 12, cut(t.n, Math.floor(90 / n.length)), {
          size: 11,
          bold: true,
          color: "#fff",
          at: "center",
        }),
      );
      A += 24;
      a.forEach((t, e) => {
        const a = h ? h[t.row - 1] : null;
        const o = Math.max(...n.map((e) => t[e]));
        D.say(0.026, A + 13, cut(t.k, 46), {
          bold: true,
        });
        D.say(0.39, A + 13, ((t.w * 100) / p).toFixed(0) + "%", {
          at: v,
        });
        D.say(0.46, A + 13, a === null ? "–" : String(a), {
          at: v,
          color: MUTED,
        });
        n.forEach((e, n) => {
          const h = a !== null && t[e] < a;
          D.rect(
            H(n) - R / 2 + 0.002,
            H(n) + R / 2 - 0.002,
            A + 2,
            A + 26 - 2,
            h ? "#FFC3BD" : rgba(y, 0.05 + (t[e] / i) ** 2 * 0.4),
          );
          D.say(H(n), A + 13, String(t[e]) + (h ? " ✗" : ""), {
            at: "center",
            bold: t[e] === o,
            color: h ? BAD : null,
          });
        });
        D.rule(0.016, 0.984, A + 26);
        A += 26;
      });
      A += 12;
      D.panel(
        0.016,
        0.984,
        A,
        A + 60 + n.length * 30,
        e("Where the points come from", "Điểm đến từ đâu"),
        e("each block = one criterion, in table order", "mỗi khối = một tiêu chí, theo thứ tự bảng"),
      );
      const q = D.axis(
        0.16,
        0.95,
        A + 34,
        A + 40 + n.length * 30,
        {
          range: [0, 108],
          nticks: 6,
        },
        {
          range: [d.length - 0.4, -0.6],
          tickvals: d.map((t, e) => e),
          ticktext: d.map((e) => t.safe(cut(e.n, 18))),
          showgrid: false,
        },
      );
      const P = d.map(() => 0);
      a.forEach((e, n) => {
        const a = d.map((t) => (e.w * 100 * e[t.id]) / p / i);
        D.put(q, {
          type: "bar",
          orientation: "h",
          x: a,
          y: d.map((t, e) => e),
          base: P.slice(),
          width: 0.62,
          marker: {
            color: ["#003B99", "#2F6CB6", "#40B5FC", "#08908C", "#7FC3BF", "#CF96F1", "#FCBF1D", "#FFE270"][
              n % 8
            ],
            line: {
              color: "#fff",
              width: 1,
            },
          },
          hovertemplate: t.safe(e.k) + ": %{x:.1f}<extra></extra>",
        });
        a.forEach((t, e) => (P[e] += t));
      });
      d.forEach((t, e) =>
        D.mark(q, t.s, e, t.s.toFixed(1), {
          at: "left",
          dx: 5,
          color: t.miss.length ? BAD : "#1C1C1C",
        }),
      );
      A += 72 + n.length * 30;
      const I = [];
      d.filter((t) => t.miss.length).forEach((t) =>
        I.push(
          e(
            `${t.n} misses: ${t.miss
              .slice(0, 4)
              .map((t) => t.k)
              .join(", ")}. Ask for a written fix, otherwise exclude it whatever its score.`,
            `${t.n} không đạt: ${t.miss
              .slice(0, 4)
              .map((t) => t.k)
              .join(", ")}. Yêu cầu cam kết khắc phục bằng văn bản, nếu không thì loại dù điểm cao.`,
          ),
        ),
      );
      if (b) {
        if (M) {
          I.push(
            e(
              `${b.n} leads ${M.n} by ${(b.s - M.s).toFixed(1)} points.`,
              `${b.n} hơn ${M.n} ${(b.s - M.s).toFixed(1)} điểm.`,
            ),
          );
          I.push(
            S.length
              ? e(
                  `The order changes if the weight of these criteria changes by half or they are dropped: ${S.slice(
                    0,
                    4,
                  )
                    .map((t) => t.k)
                    .join(", ")}. Agree on these weights with the whole team before signing.`,
                  `Thứ tự đổi nếu tăng giảm một nửa trọng số, hoặc bỏ, các tiêu chí: ${S.slice(0, 4)
                    .map((t) => t.k)
                    .join(", ")}. Cả nhóm cần thống nhất trọng số này trước khi ký.`,
                )
              : e(
                  "The leader stays the same when any single weight is halved, raised by half or dropped: the result is robust.",
                  "Người dẫn đầu không đổi khi giảm nửa, tăng nửa hoặc bỏ bất kỳ một trọng số nào: kết quả vững.",
                ),
          );
          const t = a
            .filter((t) => t[b.id] < t[M.id])
            .sort((t, e) => e.w * (e[M.id] - e[b.id]) - t.w * (t[M.id] - t[b.id]))[0];
          if (t) {
            I.push(
              e(
                `Negotiate with ${b.n} on "${t.k}", where ${M.n} is better.`,
                `Đàm phán với ${b.n} về "${t.k}", điểm mà ${M.n} đang hơn.`,
              ),
            );
          }
        }
      } else {
        I.push(
          e(
            "No supplier meets every must-have: revise the specification or invite others.",
            "Không nhà thầu nào đủ điều kiện bắt buộc: xem lại spec hoặc mời thêm nhà thầu.",
          ),
        );
      }
      d.forEach((e) => t.stat(e.n, e.n, e.s.toFixed(2)));
      t.note(
        "Scores are judgement. Let each engineer score alone first, then discuss the differences.",
        "Điểm là đánh giá chủ quan. Mỗi kỹ sư nên tự chấm trước, rồi mới bàn chỗ khác nhau.",
      );
      return close(t, D, A, e, I, level, e("Supplier comparison", "So sánh nhà thầu"), [
        `names, s = ${$(d.map((t) => t.n))}, ${$(d.map((t) => t.s))}`,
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
      E,
      WHO,
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      C(t, ["f", "S", "O", "D"]);
      const n = O(t, ["S", "O", "D"], ["f", "i", "a", "w", "t"]);
      const i = t.n("ss");
      const a = t.n("so");
      if (!n.length || n.length > 200) {
        t.fail("Needs 1 to 200 failure modes.", "Cần 1 đến 200 kiểu lỗi.");
      }
      const h = n.find((t) => ["S", "O", "D"].some((e) => !Number.isInteger(t[e]) || t[e] < 1 || t[e] > 10));
      if (h) {
        t.fail(
          `Data row ${h.row}: S, O and D must be whole numbers from 1 to 10.`,
          `Dòng dữ liệu ${h.row}: S, O, D phải là số nguyên từ 1 đến 10.`,
        );
      }
      n.forEach((t) => {
        t.so = t.S * t.O;
        t.rpn = t.so * t.D;
        t.lv = t.S >= i || t.so >= a ? 2 : t.so >= a / 2 && t.D >= 7 ? 1 : 0;
      });
      n.sort((t, e) => e.lv - t.lv || e.S - t.S || e.so - t.so || e.D - t.D);
      const r = n.filter((t) => t.lv === 2);
      const l = n.filter((t) => t.lv === 1);
      const m = r.filter((e) => t.v.a >= 0 && !e.a);
      const p = Math.max(...n.map((t) => t.rpn));
      const u = r.filter((t) => n.filter((e) => e.rpn > t.rpn).length >= 5 && t.S >= i);
      const level = m.length ? "bad" : r.length ? "warn" : "ok";
      const f = sheet(t, 1500);
      let M = f.header(
        t.title || "FMEA",
        `${n.length} ${e("failure modes", "kiểu lỗi")}`,
        {
          level,
          text: m.length
            ? e(`${m.length} WITHOUT ACTION`, `${m.length} CHƯA CÓ BIỆN PHÁP`)
            : r.length
              ? e(`${r.length} MUST BE ACTED ON`, `${r.length} PHẢI XỬ LÝ`)
              : e("NO HIGH RISK", "KHÔNG CÓ RỦI RO CAO"),
        },
        [
          [e("Machine / design", "Máy / thiết kế"), t.v.mc],
          [e("Rule for action", "Quy tắc xử lý"), `S ≥ ${i} ${e("or", "hoặc")} S×O ≥ ${a}`],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      M = f.tiles(M, [
        [
          e("Must act", "Phải xử lý"),
          String(r.length),
          e("high risk", "rủi ro cao"),
          r.length ? "bad" : "ok",
        ],
        [e("Consider", "Nên xem"), String(l.length), e("medium", "trung bình"), l.length ? "warn" : "ok"],
        [
          e("No action written", "Chưa ghi biện pháp"),
          t.v.a >= 0 ? String(m.length) : "—",
          e("among the high risks", "trong nhóm rủi ro cao"),
          m.length ? "bad" : "",
        ],
        [e("Highest severity", "Nghiêm trọng nhất"), String(Math.max(...n.map((t) => t.S))), "S", ""],
        [e("Highest RPN", "RPN cao nhất"), String(p), "S × O × D", ""],
      ]);
      f.panel(
        0.016,
        0.42,
        M,
        M + 320,
        e("Severity against occurrence", "Nghiêm trọng và khả năng xảy ra"),
        e("number = failure modes", "số = số kiểu lỗi"),
      );
      const S = f.axis(
        0.06,
        0.41,
        M + 36,
        M + 278,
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
      const E = {};
      n.forEach((t) => (E[t.O + "," + t.S] = (E[t.O + "," + t.S] || 0) + 1));
      for (let t = 1; t <= 10; t++) {
        for (let e = 1; e <= 10; e++) {
          const n = t >= i || t * e >= a ? "#FFC3BD" : t * e >= a / 2 ? "#FFF7C2" : "#DAF8DF";
          f.area(S, e - 0.48, e + 0.48, t - 0.48, t + 0.48, n);
        }
      }
      Object.entries(E).forEach(([t, e]) => {
        const [n, i] = t.split(",").map(Number);
        f.mark(S, n, i, String(e), {
          size: 14,
        });
      });
      f.say(0.41, M + 306, e("occurrence O →", "khả năng xảy ra O →"), {
        size: 10.5,
        color: MUTED,
        at: v,
      });
      f.say(0.022, M + 306, e("↑ severity S", "↑ mức nghiêm trọng S"), {
        size: 10.5,
        color: MUTED,
      });
      const T = n.slice(0, 10);
      f.panel(0.432, 0.984, M, M + 320, e("First ten by priority", "Mười mục ưu tiên đầu"), "S × O");
      const F = f.axis(
        0.7,
        0.965,
        M + 32,
        M + 306,
        {
          range: [0, Math.max(a * 1.1, ...T.map((t) => t.so)) * 1.2],
          showticklabels: false,
        },
        {
          range: [9.6, -0.6],
          showticklabels: false,
          showgrid: false,
        },
      );
      f.put(F, {
        type: "bar",
        orientation: "h",
        x: T.map((t) => t.so),
        y: T.map((t, e) => e),
        width: 0.6,
        marker: {
          color: T.map((t) => [y, WARN, BAD][t.lv]),
        },
      });
      f.seg(F, a, a, 0, 1, NAVY, {
        py: true,
        dash: "dash",
      });
      T.forEach((t, e) => {
        f.mark(F, 0, e, `${t.so} · S${t.S}`, {
          at: "left",
          dx: 5,
          color: "#fff",
        });
        f.mark(F, 0, e, cut(t.f, 34), {
          at: "right",
          dx: -5,
          bold: false,
          size: 11.5,
        });
      });
      M += 332;
      const D = n.slice(0, 18);
      M = f.table(
        M,
        [
          [e("Function / failure mode", "Chức năng / kiểu lỗi"), 0.026],
          ["S", 0.5, v],
          ["O", 0.54, v],
          ["D", 0.58, v],
          ["RPN", 0.63, v],
          [e("Action", "Biện pháp"), 0.65],
        ],
        D.map((t) => [
          [cut((t.i ? t.i + ": " : "") + t.f, 62), [null, WARN, BAD][t.lv], t.lv === 2],
          [String(t.S), t.S >= i ? BAD : null, t.S >= i],
          String(t.O),
          String(t.D),
          String(t.rpn),
          t.a
            ? cut(
                t.a +
                  ([t.w, t.t].filter(Boolean).length ? ` (${[t.w, t.t].filter(Boolean).join(", ")})` : ""),
                50,
              )
            : [t.lv === 2 ? e("missing", "chưa có") : "–", t.lv === 2 ? BAD : MUTED, t.lv === 2],
        ]),
        23,
      );
      if (n.length > 18) {
        f.say(0.026, M - 2, `… ${n.length - 18} ${e("more", "dòng nữa")}`, {
          size: 11,
          color: MUTED,
        });
        M += 12;
      }
      const A = [];
      if (m.length) {
        A.push(
          e(
            `Write an action, an owner and a date for: ${m
              .slice(0, 3)
              .map((t) => t.f)
              .join("; ")}. Do not freeze the design before that.`,
            `Ghi biện pháp, người phụ trách và hạn cho: ${m
              .slice(0, 3)
              .map((t) => t.f)
              .join("; ")}. Chưa chốt thiết kế trước khi có.`,
          ),
        );
      }
      const R = r.filter((t) => t.S >= i);
      if (R.length) {
        A.push(
          e(
            `${R.length} item(s) with S ≥ ${i}: change the design so the failure cannot happen; more inspection alone is not enough.`,
            `${R.length} mục có S ≥ ${i}: đổi thiết kế để lỗi không thể xảy ra; chỉ tăng kiểm tra là chưa đủ.`,
          ),
        );
      }
      if (u.length) {
        A.push(
          e(
            `"${u[0].f}" would be missed when sorting by RPN alone (RPN ${u[0].rpn}).`,
            `Nếu chỉ xếp theo RPN sẽ bỏ sót "${u[0].f}" (RPN ${u[0].rpn}).`,
          ),
        );
      }
      A.push(
        r.length
          ? e(
              "Turn each high risk into a check at FAT and SAT, then score O and D again with the measured result.",
              "Biến mỗi rủi ro cao thành một mục kiểm ở FAT và SAT, rồi chấm lại O và D theo kết quả đo.",
            )
          : e(
              "Review again after the design review and after SAT.",
              "Xem lại sau buổi duyệt thiết kế và sau SAT.",
            ),
      );
      t.stat(
        "High / medium / low",
        "Cao / trung bình / thấp",
        `${r.length} / ${l.length} / ${n.length - r.length - l.length}`,
      );
      t.note(
        "Priority here is a simple rule (severity first, then S × O). If your customer requires its own priority table, that table decides.",
        "Mức ưu tiên ở đây theo quy tắc đơn giản (S trước, rồi S × O). Khách hàng có bảng ưu tiên riêng thì theo bảng đó.",
      );
      return close(t, f, M, e, A, level, "FMEA", [
        `S, O = ${$(n.map((t) => t.S))}, ${$(n.map((t) => t.O))}`,
        'fig, ax = plt.subplots(figsize=(6, 6)); ax.scatter(O, S); ax.set_xlabel("O"); ax.set_ylabel("S")',
      ]);
    },
  });
  const F = (t) => () => {
    t = (t + 1831565813) | 0;
    let e = Math.imul(t ^ (t >>> 15), t | 1);
    e = (e + Math.imul(e ^ (e >>> 7), e | 61)) ^ e;
    return ((e ^ (e >>> 14)) >>> 0) / 4294967296;
  };
  function D(t, e, n, i) {
    const a = t.length;
    const o = e * 3600;
    const h = Math.min(o * 0.2, 7200);
    const rate = [];
    const s = t.map(() => [0, 0, 0, 0]);
    for (let e = 0; e < n; e++) {
      const n = F(i + e * 7919);
      const c = (t) => -Math.log(1 - n()) * t;
      const l = () => Math.sqrt(Math.log(1 - n()) * -2) * Math.cos(Math.PI * 2 * n());
      const m = t.map((t) => (t.f > 0 ? c(t.f) : Infinity));
      const p = t.map(() => []);
      const g = t.map((t) => Math.sqrt(Math.log(1 + t.v * t.v)));
      let u = 0;
      for (let e = 0; e < 500000; e++) {
        let n = 0;
        for (let i = 0; i < a; i++) {
          const r = t[i];
          const u = e ? p[i][e - 1] : 0;
          const d = Math.max(n, u);
          const f = r.v > 0 ? r.c * Math.exp(g[i] * l() - (g[i] * g[i]) / 2) : r.c;
          let y = 0;
          let k = f;
          while (k >= m[i]) {
            k -= m[i];
            y += c(r.r);
            m[i] = c(r.f);
          }
          m[i] -= k;
          const b = d + f + y;
          const x = i < a - 1 && e - r.b - 1 >= 0 ? p[i + 1][e - r.b - 1] : 0;
          const $ = Math.max(b, x);
          p[i].push($);
          if (u >= h && $ <= o) {
            const t = s[i];
            t[0] += f;
            t[1] += d - u;
            t[2] += $ - b;
            t[3] += y;
          }
          n = $;
        }
        if (n > o) {
          break;
        }
        if (n > h) {
          u++;
        }
      }
      rate.push(u / ((o - h) / 3600));
    }
    return {
      rate,
      use: s.map((t) => {
        const e = sum(t) || 1;
        return t.map((t) => t / e);
      }),
    };
  }
  Extra.lineSim = D;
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
      E,
      WHO,
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const n = ["v", "f", "r", "b"].filter((e) => t.v[e] >= 0);
      C(t, ["s", "c", ...n]);
      const i = O(t, ["c"], ["s"]);
      const h = Object.fromEntries(["v", "f", "r", "b"].map((e) => [e, t.v[e] >= 0 ? t.num(t.v[e]) : null]));
      const r = t.n("need");
      const d = t.n("h");
      const b = Math.round(t.n("sd")) || 0;
      const x = i.find(
        (t) =>
          ((h.f ? h.f[t.row - 1] : null) !== null &&
            h.f[t.row - 1] > 0 &&
            (h.r ? h.r[t.row - 1] : null) === null) ||
          ((h.r ? h.r[t.row - 1] : null) !== null &&
            h.r[t.row - 1] > 0 &&
            (h.f ? h.f[t.row - 1] : null) === null),
      );
      if (x) {
        t.fail(
          `Data row ${x.row}: enter both MTBF and MTTR, or leave both empty.`,
          `Dòng dữ liệu ${x.row}: nhập cả MTBF và MTTR, hoặc để trống cả hai.`,
        );
      }
      if (i.length < 1 || i.length > 15) {
        t.fail("Needs 1 to 15 stations.", "Cần 1 đến 15 trạm.");
      }
      if (!(r > 0) || !(d >= 8) || !(d <= 200)) {
        t.fail(
          "Output must be positive; simulated hours 8 to 200.",
          "Sản lượng phải dương; số giờ mô phỏng từ 8 đến 200.",
        );
      }
      i.forEach((e) => {
        const n = (t) => (h[t] && h[t][e.row - 1]) || 0;
        e.v = n("v") / 100;
        e.f = n("f") * 60;
        e.r = n("r") * 60;
        e.b = Math.round(n("b"));
        if (!(e.c > 0) || e.v < 0 || e.v > 2 || e.f < 0 || e.r < 0 || e.b < 0) {
          t.fail(
            `Data row ${e.row}: check the values (cycle time above 0, nothing negative).`,
            `Dòng dữ liệu ${e.row}: kiểm lại số (chu kỳ lớn hơn 0, không có số âm).`,
          );
        }
        if (e.f > 0 && !(e.r > 0)) {
          e.f = 0;
        }
      });
      const v = ((d * 3600) / Math.max(...i.map((t) => t.c))) * i.length;
      const M = Math.round(t.n("rn"));
      const S = Math.max(4, Math.min(M, Math.floor(Math.max(2500000, M > 30 ? 8000000 : 0) / v / 3)));
      if (!(M >= 4) || !(M <= 200)) {
        t.fail("Number of runs: 4 to 200.", "Số lần chạy từ 4 đến 200.");
      }
      if (S < M) {
        t.note(
          `Only ${S} runs were made instead of ${M}, to keep the page responsive. Use fewer hours for more runs.`,
          `Chỉ chạy ${S} lần thay vì ${M} để máy không bị treo. Giảm số giờ nếu muốn chạy nhiều lần hơn.`,
        );
      }
      if (v > 1500000) {
        t.fail(
          "Too many parts to simulate. Use fewer hours.",
          "Quá nhiều chi tiết để mô phỏng. Hãy giảm số giờ.",
        );
      }
      const E = D(i, d, S, b);
      const T = mean(E.rate);
      const F = ((S > 1 ? a.sd(E.rate) : 0) * 2.05) / Math.sqrt(S);
      const A = i.map((t) => 3600 / (t.c * (1 + (t.f > 0 ? t.r / t.f : 0))));
      const R = A.indexOf(Math.min(...A));
      const H = i[R];
      const q = [];
      const P = (t, e) => {
        const n = i.map((t) => Object.assign({}, t));
        e(n);
        q.push([t, mean(D(n, d, Math.max(4, Math.ceil(S / 2)), b).rate)]);
      };
      P(e(`${cut(H.s, 18)}: cycle time −10%`, `${cut(H.s, 18)}: chu kỳ −10%`), (t) => {
        t[R].c *= 0.9;
      });
      const I = i.map((t, e) => (t.f > 0 ? t.r / t.f : 0));
      const B = I.indexOf(Math.max(...I));
      if (I[B] > 0) {
        P(e(`${cut(i[B].s, 18)}: repair time halved`, `${cut(i[B].s, 18)}: sửa nhanh gấp đôi`), (t) => {
          t[B].r /= 2;
        });
      }
      if (i.length > 1) {
        P(e("Every buffer +10 parts", "Mọi đệm +10 chi tiết"), (t) =>
          t.forEach((t) => {
            t.b += 10;
          }),
        );
      }
      q.sort((t, e) => e[1] - t[1]);
      const L = E.rate.filter((t) => t >= r).length;
      const level = T - F >= r ? "ok" : T + F < r ? "bad" : "warn";
      const j = (sum(i.map((t) => t.c)) * 100) / (i.length * Math.max(...i.map((t) => t.c)));
      const G = sheet(t, 1200);
      const z = (t) => t.toFixed(1);
      const ticktext = i.map((e) =>
        a
          .wrap(e.s, Math.max(8, Math.floor(110 / i.length)))
          .slice(0, 2)
          .map((e) => t.safe(cut(e, Math.max(9, Math.floor(130 / i.length)))))
          .join("<br>"),
      );
      let W = G.header(
        t.title || e("LINE SIMULATION", "MÔ PHỎNG DÂY CHUYỀN"),
        `${i.length} ${e("stations", "trạm")} · ${S} ${e("runs of", "lần chạy, mỗi lần")} ${d} h`,
        {
          level,
          text:
            level === "ok"
              ? e("MEETS THE OUTPUT", "ĐỦ SẢN LƯỢNG")
              : level === "bad"
                ? e("NOT ENOUGH", "THIẾU SẢN LƯỢNG")
                : e("BORDERLINE", "SÁT RANH GIỚI"),
        },
        [
          [e("Line", "Dây chuyền"), t.v.mc],
          [e("Needed", "Cần"), `${r} ${e("parts/h", "chi tiết/giờ")}`],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      W = G.tiles(W, [
        [
          e("Expected output", "Sản lượng dự kiến"),
          z(T),
          `± ${z(F)} ${e("parts/h (95%)", "chi tiết/giờ (95%)")}`,
          level,
        ],
        [
          e("Paper calculation", "Tính trên giấy"),
          z(3600 / Math.max(...i.map((t) => t.c))),
          e("slowest cycle time only", "chỉ theo chu kỳ chậm nhất"),
          "",
        ],
        [
          e("Lost to real life", "Mất do thực tế"),
          Math.max(0, (1 - (T * Math.max(...i.map((t) => t.c))) / 3600) * 100).toFixed(0) + "%",
          e("breakdowns, waiting", "máy hỏng, chờ nhau"),
          "",
        ],
        [e("Bottleneck", "Điểm nghẽn"), z(A[R]) + "/h", cut(H.s, 30), "warn"],
        [e("Line balance", "Cân bằng chuyền"), j.toFixed(0) + "%", e("of cycle times", "theo chu kỳ"), ""],
      ]);
      G.panel(
        0.016,
        0.984,
        W,
        W + 280,
        e("What each station does with its time", "Thời gian của từng trạm"),
        e(
          "green run · grey waiting for parts · orange blocked · red broken",
          "xanh: chạy · xám: chờ hàng · cam: bị nghẽn · đỏ: hỏng",
        ),
      );
      const Y = G.axis(
        0.06,
        0.972,
        W + 38,
        W + 238,
        {
          range: [-0.5, i.length - 0.5],
          tickvals: ticktext.map((t, e) => e),
          ticktext,
          tickangle: 0,
        },
        {
          range: [0, 100],
          ticksuffix: "%",
          nticks: 6,
        },
      );
      const _ = i.map(() => 0);
      [
        [y, 0],
        ["#CFCFCF", 1],
        ["#FCBF1D", 2],
        [BAD, 3],
      ].forEach(([t, e]) => {
        const n = E.use.map((t) => t[e] * 100);
        G.put(Y, {
          type: "bar",
          x: n.map((t, e) => e),
          y: n,
          base: _.slice(),
          width: 0.6,
          marker: {
            color: rgba(t, 0.85),
          },
          hovertemplate: "%{y:.1f}%<extra></extra>",
        });
        n.forEach((t, n) => {
          if (t >= 8) {
            G.mark(Y, n, _[n] + t / 2, t.toFixed(0) + "%", {
              color: e === 1 ? "#1C1C1C" : "#fff",
            });
          }
          _[n] += t;
        });
      });
      W += 292;
      G.panel(
        0.016,
        0.494,
        W,
        W + 220,
        e("Output of each run", "Sản lượng từng lần chạy"),
        `${L}/${S} ${e("runs reach the need", "lần đủ sản lượng")}`,
      );
      const Q = G.axis(
        0.06,
        0.482,
        W + 36,
        W + 192,
        {
          range: [0, S + 1],
          nticks: 8,
        },
        {
          range: [Math.min(r, ...E.rate) * 0.93, Math.max(r, ...E.rate) * 1.05],
          nticks: 6,
        },
      );
      G.put(Q, {
        type: "scatter",
        mode: "markers",
        x: E.rate.map((t, e) => e + 1),
        y: E.rate,
        marker: {
          size: 8,
          color: E.rate.map((t) => (t >= r ? y : BAD)),
        },
      });
      G.seg(Q, 0, 1, r, r, NAVY, {
        px: true,
        dash: "dash",
      });
      G.mark(Q, 1, r, e("need", "cần") + " " + r, {
        px: true,
        at: "right",
        v: "bottom",
        color: NAVY,
      });
      G.panel(
        0.506,
        0.984,
        W,
        W + 220,
        e("What would help most", "Cải tiến nào lợi nhất"),
        e("parts per hour", "chi tiết mỗi giờ"),
      );
      const X = [[e("Now", "Hiện tại"), T], ...q];
      const V = G.axis(
        0.735,
        0.965,
        W + 36,
        W + 206,
        {
          range: [0, Math.max(r, ...X.map((t) => t[1])) * 1.3],
          showticklabels: false,
        },
        {
          range: [X.length - 0.4, -0.6],
          showticklabels: false,
          showgrid: false,
        },
      );
      G.put(V, {
        type: "bar",
        orientation: "h",
        x: X.map((t) => t[1]),
        y: X.map((t, e) => e),
        width: 0.55,
        marker: {
          color: X.map((t, e) => (e ? (t[1] >= r ? y : BLUE) : GREY)),
        },
      });
      G.seg(V, r, r, 0, 1, NAVY, {
        py: true,
        dash: "dash",
      });
      X.forEach((t, e) => {
        G.mark(V, 0, e, t[0], {
          at: "right",
          dx: -5,
          bold: false,
        });
        G.mark(V, 0, e, z(t[1]), {
          at: "left",
          dx: 6,
          color: "#fff",
        });
      });
      W += 232;
      const J = [];
      const Z = q[0];
      if (level !== "ok") {
        J.push(
          e(
            `Expected ${z(T)} parts/h against ${r} needed. Most effective single change: ${Z[0]} (${z(Z[1])}).`,
            `Dự kiến ${z(T)} chi tiết/giờ, cần ${r}. Thay đổi đơn lẻ có lợi nhất: ${Z[0]} (${z(Z[1])}).`,
          ),
        );
      } else {
        J.push(
          e(
            `The line reaches ${z(T)} parts/h. Put MTBF and MTTR of ${i[B].s} into the contract, since the result depends on them.`,
            `Dây chuyền đạt ${z(T)} chi tiết/giờ. Ghi MTBF và MTTR của ${i[B].s} vào hợp đồng, vì kết quả phụ thuộc vào đó.`,
          ),
        );
      }
      if (level !== "ok" && Z[1] < r) {
        J.push(
          e(
            "No single change is enough: combine two, or add a parallel station at the bottleneck.",
            "Không thay đổi đơn lẻ nào đủ: kết hợp hai cách, hoặc thêm trạm song song ở điểm nghẽn.",
          ),
        );
      }
      J.push(
        e(
          "Measure the real cycle times, MTBF and MTTR at FAT and run this simulation again.",
          "Ở FAT, đo chu kỳ, MTBF và MTTR thật rồi chạy lại mô phỏng này.",
        ),
      );
      t.stat("Expected output per hour", "Sản lượng dự kiến mỗi giờ", `${T.toFixed(2)} ± ${F.toFixed(2)}`);
      t.stat("Bottleneck alone", "Điểm nghẽn, chạy riêng", A[R].toFixed(2));
      t.note(
        "Assumes endless raw parts, no shift breaks, breakdowns only while running, exponential times between failures and for repairs. The same seed gives the same result.",
        "Giả định: phôi luôn sẵn, không tính nghỉ ca, máy chỉ hỏng khi đang chạy, thời gian giữa hai lần hỏng và thời gian sửa theo phân bố mũ. Cùng số khởi tạo thì ra cùng kết quả.",
      );
      return close(t, G, W, e, J, level, e("Line simulation", "Mô phỏng dây chuyền"), [
        `rate = ${$(E.rate)}`,
        `fig, ax = plt.subplots(figsize=(8, 4)); ax.plot(range(1, len(rate) + 1), rate, "o"); ax.axhline(${r}, ls="--")`,
      ]);
    },
  });
})();
