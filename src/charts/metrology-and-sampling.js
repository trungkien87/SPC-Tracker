/* Calibration, laboratory comparison, acceptance sampling, concession form. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const { col, num, sel, text, py: o } = Extra;
  const s = (t) => t.reduce((t, n) => t + n, 0);
  const h = (t) => s(t) / t.length;
  const l = (t) => {
    const n = h(t);
    return Math.sqrt(s(t.map((t) => (t - n) ** 2)) / (t.length - 1));
  };
  const c = (t, n) => {
    const e = [...t].sort((t, n) => t - n);
    const a = (e.length - 1) * n;
    const i = Math.floor(a);
    return e[i] + (a - i) * ((e[i + 1] ?? e[i]) - e[i]);
  };
  const u = (t) => c(t, 0.5);
  const p = (t) => Dist.D.normal.cdf(t, 0, 1);
  const g = (t) => (t < 0.001 ? "< 0.001" : t.toFixed(3));
  const m = (t, n, e) => {
    const a = t.num(t.v[n]).filter((t) => t !== null);
    if (a.length < e) {
      t.fail(`Needs at least ${e} values.`, `Cần ít nhất ${e} dữ liệu.`);
    }
    return a;
  };
  const d = (t, n, e, a, i) => {
    const r = ((t) => {
      const n = String(t ?? "")
        .trim()
        .replace(",", ".");
      if (n === "") {
        return null;
      } else {
        return Number(n);
      }
    })(t.v[n]);
    if (r !== null && (!Number.isFinite(r) || (i !== undefined && r < i))) {
      t.fail(`Check "${e}".`, `Kiểm tra lại "${a}".`);
    }
    return r;
  };
  const f = (t, n, e) => ({
    type: "bar",
    x: t,
    y: n,
    name: e,
    marker: {
      color: "#9AC8EC",
      line: {
        color: "#303030",
        width: 1,
      },
    },
  });
  const y = (t, n, e, color, dash) => ({
    type: "scatter",
    mode: "lines",
    x: t,
    y: n,
    name: e,
    line: {
      color,
      dash,
    },
  });
  const b = (t, n) => {
    const e = n.map((n) => t.num(t.v[n]));
    return e[0].map((t, n) => e.map((t) => t[n])).filter((t) => t.every((t) => t !== null));
  };
  const x = (t, n) => {
    if (new Set(n.map((n) => t.v[n])).size !== n.length) {
      t.fail("Pick a different column for each input.", "Mỗi ô phải chọn một cột khác nhau.");
    }
  };
  Extra.add("uncert", {
    group: "spc",
    name: ["Measurement uncertainty budget (GUM)", "Ngân sách độ không đảm bảo đo (GUM)"],
    fn: "uncertainty gum type a type b",
    controls: [
      col("c", "Repeated readings", "Các lần đo lặp"),
      text(
        "ucert",
        "Reference certificate U (may be empty)",
        "U trên giấy chứng nhận hiệu chuẩn của chuẩn (có thể để trống)",
        "",
      ),
      num("kcert", "k of the certificate", "Hệ số k trên giấy", 2),
      text("res", "Resolution (may be empty)", "Độ phân giải (có thể để trống)", ""),
      text("mpe", "Max permissible error ± (may be empty)", "Sai số cho phép ± (có thể để trống)", ""),
      text(
        "other",
        "Other standard uncertainty (may be empty)",
        "Độ không đảm bảo chuẩn khác (có thể để trống)",
        "",
      ),
    ],
    draw(e) {
      const a = m(e, "c", 2);
      const i = a.length;
      const r = e.fmt;
      const c = String(e.v.kcert).trim() === "" ? 2 : e.n("kcert");
      const u = d(e, "ucert", "Certificate U", "U trên giấy", 0);
      const p = d(e, "res", "Resolution", "Độ phân giải", 0);
      const g = d(e, "mpe", "Max error", "Sai số cho phép", 0);
      const y = d(e, "other", "Other", "Khác", 0);
      if (!(c > 0)) {
        e.fail("k must be positive.", "k phải là số dương.");
      }
      const b = l(a) / Math.sqrt(i);
      const x = [
        [e.tr("Repeatability (type A)", "Lặp lại (loại A)"), b],
        [e.tr("Reference certificate", "Giấy hiệu chuẩn"), u === null ? null : u / c],
        [e.tr("Resolution", "Độ phân giải"), p === null ? null : p / Math.sqrt(12)],
        [e.tr("Max permissible error", "Sai số cho phép"), g === null ? null : g / Math.sqrt(3)],
        [e.tr("Other", "Khác"), y],
      ].filter((t) => t[1] !== null);
      const v = Math.sqrt(s(x.map((t) => t[1] ** 2)));
      if (!(v > 0)) {
        e.fail("All components are zero.", "Mọi thành phần đều bằng 0.");
      }
      const $ = b > 0 ? v ** 4 / (b ** 4 / (i - 1)) : Infinity;
      const k = $ > 1000000 ? 2 : Dist.quantile("t", 0.97725, [$]);
      e.stat("Mean of readings", "Trung bình các lần đo", r(h(a)));
      x.forEach(([t, n]) => e.stat(t, t, `u = ${r(n)} ; ${r((n * 100 * n) / (v * v))}%`));
      e.stat("Combined standard uncertainty u_c", "Độ không đảm bảo chuẩn tổng hợp u_c", r(v));
      e.stat("Effective degrees of freedom", "Bậc tự do hiệu dụng", $ > 1000000 ? "> 1000000" : r($));
      e.stat("Coverage factor k (95.45%)", "Hệ số phủ k (95,45%)", r(k));
      e.stat("Expanded uncertainty U", "Độ không đảm bảo mở rộng U", r(k * v));
      e.stat("Result", "Kết quả", Extra.pair(h(a), k * v));
      e.note(
        "All sensitivity coefficients are 1 and components are independent. Resolution and maximum error are treated as rectangular.",
        "Các hệ số nhạy đều bằng 1, các thành phần độc lập. Độ phân giải và sai số cho phép coi là phân bố chữ nhật.",
      );
      const M = x.map((t) => t[0]);
      const C = x.map((t) => (t[1] * 100 * t[1]) / (v * v));
      const title = `U = ${r(k * v)} (k = ${r(k)})`;
      return {
        traces: [f(M, C, "%")],
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: e.tr("Component", "Thành phần"),
        yTitle: e.tr("Share of u_c² (%)", "Tỉ phần trong u_c² (%)"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${o(M.map((t) => t.replace(/[\u2063\u2064]/g, " ")))}, ${o(C)})`,
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("enscore", {
    group: "spc",
    name: ["En score (laboratory against reference)", "Số En (phòng đo so với chuẩn)"],
    fn: "en number interlaboratory",
    controls: [
      col("x", "Lab value", "Giá trị phòng đo"),
      col("ux", "Lab U (k = 2)", "U của phòng đo (k = 2)", {
        pick: 1,
      }),
      col("r", "Reference value", "Giá trị chuẩn", {
        pick: 2,
      }),
      col("ur", "Reference U (k = 2)", "U của chuẩn (k = 2)", {
        pick: 3,
      }),
    ],
    draw(t) {
      x(t, ["x", "ux", "r", "ur"]);
      const n = b(t, ["x", "ux", "r", "ur"]);
      const e = t.fmt;
      if (
        !n.length ||
        n.length > 200 ||
        n.some((t) => !(Math.hypot(t[1], t[3]) > 0) || t[1] < 0 || t[3] < 0)
      ) {
        t.fail(
          "Needs 1 to 200 rows with non-negative U (not both zero).",
          "Cần 1 đến 200 dòng, U không âm và không cùng bằng 0.",
        );
      }
      const a = n.map((t) => (t[0] - t[2]) / Math.hypot(t[1], t[3]));
      const i = a.filter((t) => Math.abs(t) <= 1).length;
      const r = n.map((t, n) => n + 1);
      a.slice(0, 40).forEach((n, a) =>
        t.stat(
          `#${a + 1}`,
          `#${a + 1}`,
          `En = ${e(n)} ; ${Math.abs(n) <= 1 ? t.tr("Satisfactory", "Đạt") : t.tr("Unsatisfactory", "Không đạt")}`,
        ),
      );
      t.stat("Points with |En| ≤ 1", "Số điểm |En| ≤ 1", `${i} / ${a.length}`);
      const title = `En: ${i} / ${a.length}`;
      return {
        traces: [
          f(r, a, "En"),
          y([0.5, a.length + 0.5], [1, 1], "+1", "#CF272D", "dash"),
          y([0.5, a.length + 0.5], [-1, -1], "−1", "#CF272D", "dash"),
        ],
        layout: {},
        title,
        xTitle: t.tr("Point", "Điểm đo"),
        yTitle: "En",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${o(r)}, ${o(a)})`,
          'ax.axhline(1, color="red", ls="--")',
          'ax.axhline(-1, color="red", ls="--")',
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("zscore", {
    group: "spc",
    name: ["z-score (proficiency testing)", "Điểm z (thử nghiệm liên phòng)"],
    fn: "z score proficiency",
    controls: [
      col("c", "Results column", "Cột kết quả"),
      col("g", "Lab name column (optional)", "Cột tên phòng (tuỳ chọn)", {
        optional: true,
        any: true,
      }),
      text("xa", "Assigned value (empty: median)", "Giá trị ấn định (trống: trung vị)", ""),
      text("sp", "Standard deviation σpt (empty: robust)", "Độ lệch chuẩn σpt (trống: ước lượng bền)", ""),
    ],
    draw(t) {
      const n = t.num(t.v.c);
      const e = t.v.g >= 0 ? t.text(t.v.g) : null;
      const a = t.fmt;
      const i = n
        .map((n, a) => [n, e && e[a] !== "" ? t.safe(e[a]) : `#${a + 1}`])
        .filter((t) => t[0] !== null);
      if (i.length < 3 || i.length > 500) {
        t.fail("Needs 3 to 500 results.", "Cần 3 đến 500 kết quả.");
      }
      const r = i.map((t) => t[0]);
      const s = d(t, "xa", "Assigned value", "Giá trị ấn định") ?? u(r);
      const h = d(t, "sp", "σpt", "σpt", 0) ?? (c(r, 0.75) - c(r, 0.25)) * 0.7413;
      if (!(h > 0)) {
        t.fail("The standard deviation is zero: type σpt.", "Độ lệch chuẩn bằng 0: hãy nhập σpt.");
      }
      const l = r.map((t) => (t - s) / h);
      t.stat("Assigned value / σpt", "Giá trị ấn định / σpt", `${a(s)} / ${a(h)}`);
      t.stat(
        "|z| ≤ 2 / 2–3 / ≥ 3",
        "|z| ≤ 2 / 2–3 / ≥ 3",
        `${l.filter((t) => Math.abs(t) <= 2).length} / ${l.filter((t) => Math.abs(t) > 2 && Math.abs(t) < 3).length} / ${l.filter((t) => Math.abs(t) >= 3).length}`,
      );
      l.slice(0, 40).forEach((n, e) =>
        t.stat(
          i[e][1],
          i[e][1],
          `z = ${a(n)} ; ${((n) => (Math.abs(n) <= 2 ? t.tr("Satisfactory", "Đạt") : Math.abs(n) < 3 ? t.tr("Questionable", "Cảnh báo") : t.tr("Unsatisfactory", "Không đạt")))(n)}`,
        ),
      );
      t.note(
        "Empty fields use the median and 0.7413 × interquartile range. Your scheme may prescribe another method (ISO 13528).",
        "Ô trống thì dùng trung vị và 0,7413 × khoảng tứ phân vị. Chương trình thử nghiệm của bạn có thể quy định cách khác (ISO 13528).",
      );
      const p = i.map((t) => t[1]);
      const g = [p[0], p[p.length - 1]];
      const title = "z-score";
      return {
        traces: [
          f(p, l, "z"),
          ...[
            [2, "#FCBF1D"],
            [-2, "#FCBF1D"],
            [3, "#CF272D"],
            [-3, "#CF272D"],
          ].map(([t, n]) => y(g, [t, t], String(t), n, "dash")),
        ],
        layout: {
          xaxis: {
            type: "category",
          },
          showlegend: false,
        },
        title,
        xTitle: t.tr("Laboratory", "Phòng thí nghiệm"),
        yTitle: "z",
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${o(p)}, ${o(l)})`,
          'for h in (-3, -2, 2, 3): ax.axhline(h, ls="--", color="red" if abs(h) == 3 else "orange")',
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("calib", {
    group: "spc",
    name: ["Calibration curve and inverse prediction", "Đường cong hiệu chuẩn và suy ngược giá trị đo"],
    fn: "calibration curve lod loq",
    controls: [
      col("x", "Standard (known) values", "Giá trị chuẩn đã biết"),
      col("y", "Instrument response", "Tín hiệu / số đọc của thiết bị", {
        pick: 1,
      }),
      text("y0", "Response of the unknown (may be empty)", "Số đọc của mẫu chưa biết (có thể để trống)", ""),
      num("m", "Readings averaged for the unknown", "Số lần đo mẫu chưa biết", 1),
    ],
    draw(t) {
      x(t, ["x", "y"]);
      const e = b(t, ["x", "y"]);
      const a = e.length;
      const i = t.fmt;
      const r = String(t.v.m).trim() === "" ? 1 : t.n("m");
      if (!Number.isInteger(r) || r < 1) {
        t.fail(
          "Readings of the unknown must be a whole number of 1 or more.",
          "Số lần đo mẫu chưa biết phải là số nguyên từ 1 trở lên.",
        );
      }
      if (a < 3) {
        t.fail(
          "Needs at least 3 pairs (5 or more levels is better).",
          "Cần ít nhất 3 cặp số (nên từ 5 mức).",
        );
      }
      const l = e.map((t) => t[0]);
      const c = e.map((t) => t[1]);
      const u = h(l);
      const p = h(c);
      const g = s(l.map((t) => (t - u) ** 2));
      if (!(g > 0)) {
        t.fail("The standard values do not vary.", "Giá trị chuẩn không thay đổi.");
      }
      const m = s(l.map((t, n) => (t - u) * (c[n] - p))) / g;
      const f = p - m * u;
      if (m === 0) {
        t.fail("The slope is zero.", "Độ dốc bằng 0.");
      }
      const v = c.map((t, n) => t - f - m * l[n]);
      const $ = Math.sqrt(s(v.map((t) => t * t)) / (a - 2));
      const k = s(c.map((t) => (t - p) ** 2));
      t.stat("Equation", "Phương trình", `y = ${i(f)} + ${i(m)} · x`);
      t.stat(
        "R² / residual standard deviation",
        "R² / độ lệch chuẩn phần dư",
        `${i(1 - s(v.map((t) => t * t)) / k)} / ${i($)}`,
      );
      t.stat(
        "Detection limit 3.3 s/b ; quantitation 10 s/b",
        "Giới hạn phát hiện 3,3 s/b ; định lượng 10 s/b",
        `${i(($ * 3.3) / Math.abs(m))} ; ${i(($ * 10) / Math.abs(m))}`,
      );
      const M = d(t, "y0", "Response", "Số đọc");
      const traces = [
        {
          type: "scatter",
          mode: "markers",
          x: l,
          y: c,
          name: t.tr("Standards", "Điểm chuẩn"),
        },
      ];
      const w = [Math.min(...l), Math.max(...l)];
      traces.push(
        y(
          w,
          w.map((t) => f + m * t),
          t.tr("Fitted line", "Đường chuẩn"),
          "#CF272D",
        ),
      );
      if (M !== null) {
        const e = (M - f) / m;
        const o = ($ / Math.abs(m)) * Math.sqrt(1 / r + 1 / a + (M - p) ** 2 / (m * m * g));
        const s = Dist.quantile("t", 0.975, [a - 2]) * o;
        t.stat(
          "Unknown: value ± 95% half-width",
          "Mẫu chưa biết: giá trị ± nửa khoảng 95%",
          `${i(e)} ± ${i(s)}`,
        );
        t.stat("Standard error of that value", "Sai số chuẩn của giá trị đó", i(o));
        traces.push({
          type: "scatter",
          mode: "markers",
          x: [e],
          y: [M],
          name: t.tr("Unknown", "Mẫu chưa biết"),
          marker: {
            size: 12,
            symbol: "diamond",
            color: "#15803D",
          },
        });
        if (e < w[0] || e > w[1]) {
          t.note(
            "The unknown is outside the calibrated range.",
            "Mẫu chưa biết nằm ngoài khoảng đã hiệu chuẩn.",
          );
        }
      }
      t.note(
        "Straight line with equal scatter at every level. Check the residuals if the range is wide.",
        "Đường thẳng, độ tản đều ở mọi mức. Khoảng đo rộng thì nên xem lại phần dư.",
      );
      const title = `y = ${i(f)} + ${i(m)} x`;
      return {
        traces,
        layout: {},
        title,
        xTitle: t.head[t.v.x],
        yTitle: t.head[t.v.y],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${o(l)}, ${o(c)}, "o")`,
          `ax.plot(${o(w)}, ${o(w.map((t) => f + m * t))}, color="red")`,
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("aql", {
    group: "spc",
    name: [
      "Acceptance sampling plan (AQL / RQL, OC curve)",
      "Phương án lấy mẫu chấp nhận (AQL / RQL, đường OC)",
    ],
    fn: "aql acceptance sampling oc",
    noData: true,
    controls: [
      num("aql", "AQL: good quality, % defective", "AQL: mức tốt, % lỗi", 1),
      num("rql", "RQL (LQ, LTPD): bad quality, % defective", "RQL (LQ, LTPD): mức xấu, % lỗi", 6.5),
      num("alpha", "Producer risk α %", "Rủi ro người sản xuất α %", 5),
      num("beta", "Consumer risk β %", "Rủi ro người tiêu dùng β %", 10),
      text("lot", "Lot size (empty: large)", "Cỡ lô (trống: rất lớn)", ""),
    ],
    draw(t) {
      const e = t.n("aql") / 100;
      const a = t.n("rql") / 100;
      const i = t.n("alpha") / 100;
      const r = t.n("beta") / 100;
      const s = d(t, "lot", "Lot size", "Cỡ lô", 2);
      const h = t.fmt;
      if (!(e > 0) || !(a > e) || !(a < 1)) {
        t.fail("Needs 0 < AQL < RQL < 100.", "Cần 0 < AQL < RQL < 100.");
      }
      if (!(i > 0) || !(i < 0.5) || !(r > 0) || !(r < 0.5)) {
        t.fail("Risks must be between 0 and 50%.", "Rủi ro phải trong khoảng 0 đến 50%.");
      }
      if (s !== null && !Number.isInteger(s)) {
        t.fail("Lot size must be a whole number.", "Cỡ lô phải là số nguyên.");
      }
      const l = (t, e) => Dist.lgam(t + 1) - Dist.lgam(e + 1) - Dist.lgam(t - e + 1);
      const c = (t, n, e) => {
        const a = s === null ? 0 : Math.round(e * s);
        let i = 0;
        for (let r = 0; r <= n && r <= t; r++) {
          if (s === null) {
            i += e <= 0 ? (r === 0 ? 1 : 0) : Math.exp(l(t, r) + r * Math.log(e) + (t - r) * Math.log1p(-e));
          } else if (r <= a && t - r <= s - a) {
            i += Math.exp(l(a, r) + l(s - a, t - r) - l(s, t));
          }
        }
        return Math.min(1, i);
      };
      const u = Math.min(s ?? 6000, 6000);
      let p = null;
      for (let t = 0; t <= 150 && !p; t++) {
        let n = t + 1;
        let o = u;
        if (!(n > o) && !(c(o, t, a) > r)) {
          while (n < o) {
            const e = (n + o) >> 1;
            if (c(e, t, a) <= r) {
              o = e;
            } else {
              n = e + 1;
            }
          }
          if (c(n, t, e) >= 1 - i) {
            p = {
              n,
              c: t,
            };
          }
        }
      }
      if (!p) {
        t.fail(
          "No plan within 6000 samples (or the lot): move AQL and RQL further apart or accept more risk.",
          "Không có phương án trong 6000 mẫu (hoặc cỡ lô): tách AQL và RQL xa hơn hoặc chấp nhận rủi ro cao hơn.",
        );
      }
      if (s !== null) {
        t.stat(
          "Defective parts in the lot used for AQL / RQL",
          "Số sản phẩm lỗi trong lô dùng cho AQL / RQL",
          `${Math.round(e * s)} / ${Math.round(a * s)} (${h((Math.round(e * s) * 100) / s)}% / ${h((Math.round(a * s) * 100) / s)}%)`,
        );
      }
      t.stat("Sample size n", "Cỡ mẫu n", String(p.n));
      t.stat("Acceptance number c (reject at c + 1)", "Số chấp nhận c (loại lô khi c + 1)", String(p.c));
      t.stat("Probability of accepting at AQL", "Xác suất nhận lô ở mức AQL", `${h(c(p.n, p.c, e) * 100)}%`);
      t.stat("Probability of accepting at RQL", "Xác suất nhận lô ở mức RQL", `${h(c(p.n, p.c, a) * 100)}%`);
      t.note(
        "This plan is computed from the risks you typed. It is not the ISO 2859-1 code-letter table; use that table if your contract names it.",
        "Phương án được tính từ rủi ro bạn nhập. Đây không phải bảng mã chữ của ISO 2859-1; hợp đồng ghi bảng đó thì phải dùng bảng đó.",
      );
      const g = Array.from(
        {
          length: 121,
        },
        (t, n) => (n * Math.min(0.999, a * 2)) / 120,
      );
      const m = g.map((t) => c(p.n, p.c, t));
      const f = g.map((t) => t * 100);
      const title = `OC: n = ${p.n}, c = ${p.c}`;
      const x = s === null ? 1 : (s - p.n) / s;
      const v = (t) => {
        const n = s === null ? t : Math.round(t * s) / s;
        return n * c(p.n, p.c, n) * x;
      };
      let $ = 0;
      const k = Math.min(1, a * 3);
      for (let t = 1; t <= 600; t++) {
        if (v((k * t) / 600) > v($)) {
          $ = (k * t) / 600;
        }
      }
      if (s === null) {
        let t = Math.max(0, $ - k / 600);
        let n = Math.min(1, $ + k / 600);
        for (let e = 0; e < 60; e++) {
          const e = t + (n - t) / 3;
          const a = n - (n - t) / 3;
          if (v(e) < v(a)) {
            t = e;
          } else {
            n = a;
          }
        }
        $ = (t + n) / 2;
      } else {
        const t = Math.round($ * s);
        const n = Math.ceil((k * s) / 600) + 1;
        let e = t;
        for (
          let a = Math.max(0, t - n), i = Math.max(1, Math.floor(n / 2000));
          a <= Math.min(s, t + n);
          a += i
        ) {
          if (v(a / s) > v(e / s)) {
            e = a;
          }
        }
        $ = e / s;
      }
      t.stat(
        "AOQL: worst average outgoing quality",
        "AOQL: chất lượng đầu ra trung bình xấu nhất",
        `${h(v($) * 100)}% (${t.tr("at", "khi lô có")} ${h($ * 100)}% ${t.tr("defective", "lỗi")})`,
      );
      t.note(
        "AOQ and AOQL hold only when every rejected lot is inspected 100% and its defective parts are replaced by good ones. AOQL is an average over many lots, not a promise for one lot.",
        "AOQ và AOQL chỉ đúng khi mọi lô bị loại đều được kiểm 100% và thay hết hàng lỗi bằng hàng đạt. AOQL là trung bình của nhiều lô, không phải cam kết cho từng lô.",
      );
      const M = g.map((t) => v(t) * 100);
      return {
        traces: [
          y(f, m, "OC", "#2F6CB6"),
          {
            type: "scatter",
            mode: "markers",
            x: [e * 100, a * 100],
            y: [c(p.n, p.c, e), c(p.n, p.c, a)],
            name: "AQL, RQL",
            marker: {
              size: 10,
              color: "#CF272D",
            },
          },
          Object.assign(y(f, M, "AOQ", "#08908C"), {
            yaxis: "y2",
          }),
          Object.assign(y([0, f[f.length - 1]], [v($) * 100, v($) * 100], "AOQL", "#A84100", "dash"), {
            yaxis: "y2",
          }),
        ],
        layout: {
          height: 620,
          yaxis: {
            domain: [0.44, 1],
          },
          yaxis2: {
            domain: [0, 0.34],
            rangemode: "tozero",
            automargin: true,
            title: {
              text: "AOQ, %",
            },
          },
          xaxis: {
            anchor: "y2",
          },
        },
        title,
        xTitle: t.tr("Lot % defective", "% lỗi của lô"),
        yTitle: t.tr("P(accept)", "Xác suất nhận"),
        py: [
          "fig, (ax, bx) = plt.subplots(2, 1, figsize=(9, 7), sharex=True)",
          `ax.plot(${o(f)}, ${o(m)})`,
          `bx.plot(${o(f)}, ${o(M)}, color="teal"); bx.axhline(${v($) * 100}, color="orange", ls="--"); bx.set_ylabel("AOQ %")`,
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("runchart", {
    group: "spc",
    name: ["Run chart (randomness tests)", "Run chart (kiểm tra tính ngẫu nhiên)"],
    fn: "run chart",
    controls: [col("c", "Data column (in time order)", "Cột dữ liệu (theo thứ tự thời gian)")],
    draw(t) {
      const n = m(t, "c", 10);
      const e = n.length;
      const a = u(n);
      const i = t.fmt;
      const r = n.map((t) => t > a);
      const l = r.filter(Boolean).length;
      const c = e - l;
      if (!l || !c) {
        t.fail(
          "Too many equal values for a run chart.",
          "Quá nhiều giá trị bằng nhau, không vẽ run chart được.",
        );
      }
      const d = 1 + r.slice(1).filter((t, n) => t !== r[n]).length;
      const f = 1 + (l * 2 * c) / e;
      const b = (l * 2 * c * (l * 2 * c - e)) / (e * e * (e - 1));
      const x = n
        .slice(1)
        .map((t, e) => Math.sign(t - n[e]))
        .filter((t) => t !== 0);
      const v = x.length ? 1 + x.slice(1).filter((t, n) => t !== x[n]).length : 0;
      const $ = n.some((t, e) => e && t === n[e - 1]);
      let k = (e * 2 - 1) / 3;
      let M = (e * 16 - 29) / 90;
      if ($) {
        const a = n.slice();
        const i = Math.max(300, Math.min(4000, Math.round(4000000 / e)));
        const r = [];
        let o = 20261228;
        const l = () => {
          o = (o + 1831565813) | 0;
          let t = Math.imul(o ^ (o >>> 15), o | 1);
          t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        for (let t = 0; t < i; t++) {
          for (let t = e - 1; t > 0; t--) {
            const n = Math.floor(l() * (t + 1));
            const e = a[t];
            a[t] = a[n];
            a[n] = e;
          }
          let t = 0;
          let n = 0;
          for (let i = 1; i < e; i++) {
            const e = Math.sign(a[i] - a[i - 1]);
            if (e && e !== n) {
              t++;
              n = e;
            }
          }
          r.push(t);
        }
        k = h(r);
        M = s(r.map((t) => (t - k) ** 2)) / (i - 1) || 1;
        t.note(
          "Neighbouring values are equal (rounded data): the expected number of runs up or down comes from shuffling the data.",
          "Có số liền nhau bằng nhau (số đo làm tròn): số chuỗi lên xuống kỳ vọng được tính bằng cách xáo thứ tự dữ liệu.",
        );
      }
      const C = (d - f) / Math.sqrt(b);
      const w = (v - k) / Math.sqrt(M);
      t.stat(
        "Runs about the median: seen / expected",
        "Số chuỗi quanh trung vị: thực tế / kỳ vọng",
        `${d} / ${i(f)}`,
      );
      t.stat("p for clustering", "p gom cụm (clustering)", g(p(C)));
      t.stat("p for mixtures", "p trộn lẫn (mixtures)", g(1 - p(C)));
      t.stat("Runs up or down: seen / expected", "Số chuỗi lên xuống: thực tế / kỳ vọng", `${v} / ${i(k)}`);
      t.stat("p for trends", "p xu hướng (trends)", g(p(w)));
      t.stat("p for oscillation", "p dao động (oscillation)", g(1 - p(w)));
      t.note(
        "A p-value below 0.05 points to that non-random pattern.",
        "p dưới 0,05 cho thấy có kiểu không ngẫu nhiên đó.",
      );
      const S = n.map((t, n) => n + 1);
      const title = `Run chart: ${t.head[t.v.c]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines+markers",
            x: S,
            y: n,
            name: t.head[t.v.c],
          },
          y([1, e], [a, a], t.tr("Median", "Trung vị"), "#15803D"),
        ],
        layout: {},
        title,
        xTitle: t.tr("Order", "Thứ tự"),
        yTitle: t.head[t.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${o(S)}, ${o(n)}, "o-")`,
          `ax.axhline(${a}, color="green")`,
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("tolint", {
    group: "tests",
    name: ["Statistical tolerance interval (normal data)", "Khoảng dung sai thống kê (phân bố chuẩn)"],
    fn: "tolerance interval",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      num("cover", "Share of population to cover %", "Phần tổng thể cần phủ %", 99),
      num("conf", "Confidence %", "Độ tin cậy %", 95),
    ],
    draw(t) {
      const e = m(t, "c", 3);
      const a = e.length;
      const i = t.n("cover") / 100;
      const r = t.n("conf") / 100;
      const c = t.fmt;
      const u = h(e);
      const g = l(e);
      if (!(i >= 0.5) || !(i < 1) || !(r >= 0.5) || !(r < 1)) {
        t.fail(
          "Coverage and confidence must be between 50 and below 100.",
          "Phần phủ và độ tin cậy phải từ 50 đến dưới 100.",
        );
      }
      if (a > 5000) {
        t.fail("At most 5000 values.", "Tối đa 5000 dữ liệu.");
      }
      if (!(g > 0)) {
        t.fail("All values are equal.", "Mọi dữ liệu bằng nhau.");
      }
      const d = (t) => {
        let n = 0;
        let e = 40;
        for (let a = 0; a < 45; a++) {
          const a = (n + e) / 2;
          if (p(t + a) - p(t - a) < i) {
            n = a;
          } else {
            e = a;
          }
        }
        return (n + e) / 2;
      };
      const f = 7 / Math.sqrt(a) / 80;
      const y = Array.from(
        {
          length: 81,
        },
        (t, n) => ({
          r2: d(n * f) ** 2,
          w: (n === 0 || n === 80 ? 1 : n % 2 ? 4 : 2) * Math.exp((-a * (n * f) ** 2) / 2),
        }),
      );
      const b = (t) =>
        ((Math.sqrt((a * 2) / Math.PI) * f) / 3) *
        s(y.map((e) => e.w * (1 - Dist.gammaP((a - 1) / 2, ((a - 1) * e.r2) / (t * 2 * t)))));
      let x = 0.1;
      let v = 200;
      for (let t = 0; t < 45; t++) {
        const t = (x + v) / 2;
        if (b(t) < r) {
          x = t;
        } else {
          v = t;
        }
      }
      const $ = (x + v) / 2;
      t.stat("N / mean / standard deviation", "N / trung bình / độ lệch chuẩn", `${a} / ${c(u)} / ${c(g)}`);
      t.stat("k factor (two-sided)", "Hệ số k (hai phía)", c($));
      t.stat("Tolerance interval", "Khoảng dung sai", `${c(u - $ * g)} … ${c(u + $ * g)}`);
      t.note(
        "Assumes normal data. It is where parts fall, not the confidence interval of the mean.",
        "Giả định phân bố chuẩn. Đây là khoảng chứa sản phẩm, không phải khoảng tin cậy của trung bình.",
      );
      const title = `${c(i * 100)}% / ${c(r * 100)}%: ${c(u - $ * g)} … ${c(u + $ * g)}`;
      return {
        traces: [
          {
            type: "histogram",
            x: e,
            name: t.tr("Data", "Dữ liệu"),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
        ],
        layout: {
          shapes: [u - $ * g, u + $ * g].map((t) => ({
            type: "line",
            x0: t,
            x1: t,
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          })),
        },
        title,
        xTitle: t.head[t.v.c],
        yTitle: t.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${o(e)}, bins="auto")`,
          `ax.axvline(${u - $ * g}, color="red", ls="--")`,
          `ax.axvline(${u + $ * g}, color="red", ls="--")`,
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("grubbs", {
    group: "tests",
    name: ["Outlier test (Grubbs)", "Kiểm định ngoại lai (Grubbs)"],
    fn: "grubbs outlier",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      num("alpha", "Significance level %", "Mức ý nghĩa %", 5),
    ],
    draw(t) {
      const e = m(t, "c", 3);
      const a = e.length;
      const i = h(e);
      const r = l(e);
      const s = t.n("alpha") / 100;
      const c = t.fmt;
      if (!(r > 0)) {
        t.fail("All values are equal.", "Mọi dữ liệu bằng nhau.");
      }
      if (!(s > 0) || !(s < 0.5)) {
        t.fail("The level must be between 0 and 50%.", "Mức ý nghĩa phải trong khoảng 0 đến 50%.");
      }
      let u = 0;
      e.forEach((t, n) => {
        if (Math.abs(t - i) > Math.abs(e[u] - i)) {
          u = n;
        }
      });
      const p = Math.abs(e[u] - i) / r;
      const d = Dist.quantile("t", 1 - s / (a * 2), [a - 2]);
      const f = ((a - 1) / Math.sqrt(a)) * Math.sqrt((d * d) / (a - 2 + d * d));
      const y = (a - 1) ** 2 - a * p * p;
      const b = y > 0 ? Math.sqrt((a * (a - 2) * p * p) / y) : Infinity;
      const x = Math.min(1, a * 2 * Dist.D.t.cdf(-b, a - 2));
      t.stat("Most extreme value (row)", "Giá trị xa nhất (dòng)", `${c(e[u])} (${u + 1})`);
      t.stat("G / critical G", "G / G tới hạn", `${c(p)} / ${c(f)}`);
      t.stat("p-value (upper bound)", "Giá trị p (chặn trên)", g(x));
      t.stat(
        "Conclusion",
        "Kết luận",
        p > f
          ? t.tr("It is an outlier", "Là điểm ngoại lai")
          : t.tr("No outlier shown", "Chưa đủ bằng chứng là ngoại lai"),
      );
      t.note(
        "Tests one point, assuming the rest are normal. Find the cause before removing data.",
        "Chỉ xét một điểm, giả định phần còn lại phân bố chuẩn. Tìm nguyên nhân trước khi loại dữ liệu.",
      );
      const v = e.map((t, n) => n + 1);
      const title = `Grubbs: G = ${c(p)}, p = ${g(x)}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: v,
            y: e,
            name: t.head[t.v.c],
            marker: {
              size: v.map((t, n) => (n === u ? 13 : 7)),
              color: v.map((t, n) => (n === u ? "#CF272D" : "#2F6CB6")),
            },
          },
        ],
        layout: {},
        title,
        xTitle: t.tr("Row", "Dòng"),
        yTitle: t.head[t.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${o(v)}, ${o(e)}, "o")`,
          `ax.plot([${u + 1}], [${e[u]}], "ro", ms=12)`,
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
  Extra.add("fishbone", {
    group: "spc",
    name: ["Fishbone (cause and effect) diagram", "Biểu đồ xương cá (nhân quả)"],
    fn: "ishikawa fishbone",
    controls: [
      col("g", "Category column (Man, Machine…)", "Cột nhóm (Người, Máy…)", {
        any: true,
      }),
      col("c", "Cause column", "Cột nguyên nhân", {
        pick: 1,
        any: true,
      }),
      text("effect", "Effect (problem)", "Vấn đề (hệ quả)", ""),
    ],
    draw(t) {
      x(t, ["g", "c"]);
      const n = t.text(t.v.g);
      const e = t.text(t.v.c);
      const a = new Map();
      n.forEach((t, n) => {
        const i = String(t).trim();
        const r = String(e[n]).trim();
        if (i && r) {
          if (!a.has(i)) {
            a.set(i, []);
          }
          a.get(i).push(r);
        }
      });
      if (!a.size || a.size > 8) {
        t.fail("Needs 1 to 8 categories with causes.", "Cần từ 1 đến 8 nhóm có nguyên nhân.");
      }
      const i = [...a];
      const r = Math.ceil(i.length / 2);
      const shapes = [];
      const annotations = [];
      const l = (n) => t.safe(n.length > 34 ? n.slice(0, 33) + "…" : n);
      const c = (t, n, e, a, width) =>
        shapes.push({
          type: "line",
          x0: t,
          y0: n,
          x1: e,
          y1: a,
          line: {
            color: "#404040",
            width,
          },
        });
      c(0, 0, r * 10 + 2, 0, 3);
      i.forEach(([n, e], a) => {
        const i = Math.floor(a / 2) * 10 + 9;
        const r = a % 2 ? -1 : 1;
        c(i - 3.5, r * 8, i, 0, 2);
        annotations.push({
          x: i - 3.5,
          y: r * 8.8,
          text: `<b>${l(n)}</b>`,
          showarrow: false,
          bgcolor: "#E6F5FF",
          bordercolor: "#404040",
        });
        e.slice(0, 7).forEach((t, n) => {
          const e = 7 - n;
          const a = i - (e * 3.5) / 8;
          c(a - 1.2, e * r, a, e * r, 1);
          annotations.push({
            x: a - 1.3,
            y: e * r,
            text: l(t),
            showarrow: false,
            xanchor: "right",
            font: {
              size: 11,
            },
          });
        });
        if (e.length > 7) {
          t.note(
            `${t.safe(n)}: only the first 7 causes are drawn.`,
            `${t.safe(n)}: chỉ vẽ 7 nguyên nhân đầu.`,
          );
        }
      });
      const u = String(t.v.effect || "").trim() || t.tr("Problem", "Vấn đề");
      annotations.push({
        x: r * 10 + 2,
        y: 0,
        text: l(u),
        showarrow: false,
        xanchor: "left",
        bgcolor: "#FFE6E3",
        bordercolor: "#CF272D",
      });
      i.forEach(([n, e]) => t.stat(`${n}: number of causes`, `${n}: số nguyên nhân`, String(e.length)));
      const title = `${t.tr("Cause and effect", "Nhân quả")}: ${t.safe(u)}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: [-6, r * 10 + 9],
            y: [-10, 10],
            marker: {
              opacity: 0,
            },
            hoverinfo: "skip",
            showlegend: false,
          },
        ],
        layout: {
          shapes,
          annotations,
          height: 620,
          xaxis: {
            visible: false,
            range: [-6, r * 10 + 9],
          },
          yaxis: {
            visible: false,
            range: [-10, 10],
          },
        },
        title,
        xTitle: "",
        yTitle: "",
        py: [
          "fig, ax = plt.subplots(figsize=(12, 7))",
          ...shapes.map((t) => `ax.plot([${t.x0}, ${t.x1}], [${t.y0}, ${t.y1}], color="#404040")`),
          ...annotations.map(
            (t) =>
              `ax.text(${t.x}, ${t.y}, ${o(t.text.replace(/<\/?b>/g, ""))}, ha="${t.xanchor || "center"}", va="center")`,
          ),
          'ax.axis("off")',
        ],
      };
    },
  });
  Extra.add("concession", {
    group: "spc",
    name: ["Cpk concession request form", "Phiếu đề nghị nhân nhượng (concession) khi Cpk chưa đạt"],
    fn: "concession deviation waiver",
    controls: [
      col("c", "Measurement column", "Cột số đo"),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      num("need", "Required Cpk", "Cpk yêu cầu", 1.33),
      num("ask", "Cpk requested for this period", "Mức Cpk xin áp dụng cho kỳ này", 1),
      text("period", "Period / lot", "Kỳ / lô", ""),
      text("id", "Request number / date / requester", "Số phiếu / ngày lập / người đề nghị", ""),
      text("part", "Part number, drawing, characteristic", "Mã chi tiết, bản vẽ, đặc tính", ""),
      sel("class", "Characteristic class", "Phân loại đặc tính", [
        ["", "Not stated", "Chưa ghi"],
        ["normal", "Normal", "Thường"],
        ["sc", "Significant (SC)", "Quan trọng (SC)"],
        ["cc", "Critical / safety / legal (CC)", "Tới hạn / an toàn / pháp lý (CC)"],
      ]),
      sel("customer", "Customer approval needed?", "Có cần khách hàng chấp thuận?", [
        ["", "Not decided", "Chưa xác định"],
        ["yes", "Yes", "Có"],
        ["no", "No", "Không"],
      ]),
      text("qty", "Maximum quantity, machine / line", "Số lượng tối đa, máy / chuyền", ""),
      text("msa", "Gauge study (MSA) still valid?", "MSA thiết bị đo còn hiệu lực?", ""),
      text("reason", "Cause of the shortfall", "Nguyên nhân không đạt", ""),
      text("action", "Corrective action and containment", "Hành động khắc phục và ngăn chặn", ""),
      text("contain", "Containment for the next period", "Biện pháp chặn (containment) cho kỳ tới", ""),
      text("project", "Prevention project / proposal", "Dự án / đề xuất phòng tái diễn", ""),
      text("owner", "Owner and due date", "Người chịu trách nhiệm và hạn", ""),
      text("until", "Valid until", "Hiệu lực đến", ""),
    ],
    draw(t) {
      const n = m(t, "c", 10);
      const e = t.fmt;
      const a = d(t, "lsl", "LSL", "LSL");
      const i = d(t, "usl", "USL", "USL");
      const r = t.n("need");
      const c = t.n("ask");
      if (a === null && i === null) {
        t.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (a !== null && i !== null && a >= i) {
        t.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      if (!(c > 0) || !(c < r)) {
        t.fail(
          "The requested Cpk must be above 0 and below the required value.",
          "Mức xin phải lớn hơn 0 và thấp hơn mức yêu cầu.",
        );
      }
      const u = h(n);
      const g = l(n);
      const f = s(n.slice(1).map((t, e) => Math.abs(t - n[e]))) / (n.length - 1) / 1.128;
      if (!(g > 0) || !(f > 0)) {
        t.fail("The data do not vary.", "Dữ liệu không thay đổi.");
      }
      const y = (t) =>
        Math.min(i === null ? Infinity : (i - u) / (t * 3), a === null ? Infinity : (u - a) / (t * 3));
      const b = y(f);
      const x = y(g);
      const v = ((a === null ? 0 : p((a - u) / g)) + (i === null ? 0 : 1 - p((i - u) / g))) * 1000000;
      const $ = (n) => t.safe(String(t.v[n] || "").trim()) || "……………………";
      t.stat(
        "Status",
        "Trạng thái",
        b >= r
          ? t.tr("Meets the requirement: no concession needed", "Đạt yêu cầu: không cần xin nhân nhượng")
          : b >= c
            ? t.tr("DRAFT: pending review and approval", "BẢN NHÁP: chờ xét và duyệt")
            : t.tr("Below even the requested level", "Thấp hơn cả mức xin"),
      );
      t.stat("Period / lot", "Kỳ / lô", $("period"));
      t.stat("Request number / date / requester", "Số phiếu / ngày lập / người đề nghị", $("id"));
      t.stat("Part / drawing / characteristic", "Mã chi tiết / bản vẽ / đặc tính", $("part"));
      const k = {
        normal: t.tr("Normal", "Thường"),
        sc: t.tr("Significant (SC)", "Quan trọng (SC)"),
        cc: t.tr("Critical (CC)", "Tới hạn (CC)"),
      };
      const M = {
        yes: t.tr("Yes", "Có"),
        no: t.tr("No", "Không"),
      };
      t.stat("Characteristic class", "Phân loại đặc tính", k[t.v.class] || "……………………");
      t.stat("Customer approval needed", "Cần khách hàng chấp thuận", M[t.v.customer] || "……………………");
      t.stat("Maximum quantity / machine", "Số lượng tối đa / máy", $("qty"));
      t.stat("Gauge study (MSA)", "Tình trạng MSA", $("msa"));
      if (t.v.class === "cc") {
        t.note(
          "Critical, safety or legal characteristic: an internal concession is normally not allowed. Ask the customer and your quality system first.",
          "Đặc tính tới hạn, an toàn hoặc pháp lý: thường không được tự nới nội bộ. Hỏi khách hàng và quy định hệ thống chất lượng trước.",
        );
      }
      t.stat("LSL / USL", "LSL / USL", `${a === null ? "—" : e(a)} / ${i === null ? "—" : e(i)}`);
      t.stat(
        "Min / max / out of limits (measured)",
        "Nhỏ nhất / lớn nhất / số đo ngoài giới hạn",
        `${e(Math.min(...n))} / ${e(Math.max(...n))} / ${n.filter((t) => (a !== null && t < a) || (i !== null && t > i)).length}`,
      );
      t.stat("N / mean", "N / trung bình", `${n.length} / ${e(u)}`);
      t.stat("Cpk / Ppk", "Cpk / Ppk", `${e(b)} / ${e(x)}`);
      t.stat("Required / requested Cpk", "Cpk yêu cầu / xin áp dụng", `${e(r)} / ${e(c)}`);
      t.stat("Expected out of limits (ppm, normal)", "Ngoài giới hạn dự kiến (ppm, phân bố chuẩn)", e(v));
      t.stat("Cause", "Nguyên nhân", $("reason"));
      t.stat("Corrective action", "Hành động khắc phục", $("action"));
      t.stat("Containment for the next period", "Biện pháp chặn cho kỳ tới", $("contain"));
      t.stat("Prevention project / proposal", "Dự án phòng tái diễn", $("project"));
      t.stat("Owner and due date", "Người chịu trách nhiệm, hạn", $("owner"));
      t.stat("Valid until", "Hiệu lực đến", $("until"));
      const C = [
        ["reason", "cause", "nguyên nhân"],
        ["action", "corrective action", "khắc phục"],
        ["contain", "containment", "biện pháp chặn"],
        ["project", "prevention project", "dự án phòng tái diễn"],
        ["owner", "owner", "người phụ trách"],
        ["until", "valid-until date", "hạn hiệu lực"],
      ].filter((n) => !String(t.v[n[0]] || "").trim());
      if (C.length) {
        t.note(
          `Not ready to submit. Missing: ${C.map((t) => t[1]).join(", ")}.`,
          `Chưa đủ để trình. Còn thiếu: ${C.map((t) => t[2]).join(", ")}.`,
        );
      }
      const w = t.tr("Name ……… ; date ……… ; agree / disagree", "Họ tên ……… ; ngày ……… ; đồng ý / không");
      for (const [n, e] of [
        ["Review: process engineer", "Xét: kỹ sư quy trình"],
        ["Review: quality engineer", "Xét: kỹ sư chất lượng"],
        ["Review: R&D", "Xét: R&D"],
        ["Review: product testing", "Xét: thử nghiệm sản phẩm"],
        ["Review: SPC expert", "Xét: chuyên gia SPC nhà máy"],
        ["Approval: production manager", "Duyệt: trưởng sản xuất"],
        ["Approval: quality manager", "Duyệt: trưởng chất lượng"],
        ["Approval: R&D manager", "Duyệt: trưởng R&D"],
      ]) {
        t.stat(n, e, w);
      }
      t.stat(
        "Approval: decision",
        "Duyệt: quyết định",
        t.tr(
          "☐ Approve   ☐ Approve with conditions ……………   ☐ Reject",
          "☐ Đồng ý   ☐ Đồng ý có điều kiện ……………   ☐ Từ chối",
        ),
      );
      t.stat(
        "Approval: close-out check",
        "Duyệt: xác nhận đóng phiếu",
        t.tr("Name ……… ; date ………", "Họ tên ……… ; ngày ………"),
      );
      t.note(
        "This sheet does not approve anything: signatures are collected outside the app. A concession does not change the specification limits.",
        "Phiếu này không tự duyệt gì: chữ ký lấy ngoài app. Nhân nhượng không làm thay đổi giới hạn kỹ thuật.",
      );
      const S = [
        ["LSL", a],
        ["USL", i],
      ].filter((t) => t[1] !== null);
      const title = t.tr(
        `Cpk = ${e(b)} (required ${e(r)}, requested ${e(c)})`,
        `yêu cầu ${e(r)}, xin áp dụng ${e(c)}`,
      );
      return {
        traces: [
          {
            type: "histogram",
            x: n,
            name: t.tr("Data", "Dữ liệu"),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
        ],
        layout: {
          shapes: S.map((t) => ({
            type: "line",
            x0: t[1],
            x1: t[1],
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          })),
          annotations: S.map((t) => ({
            x: t[1],
            yref: "paper",
            y: 1,
            yanchor: "bottom",
            showarrow: false,
            text: t[0],
          })),
        },
        title,
        xTitle: t.head[t.v.c],
        yTitle: t.tr("Count", "Số lượng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${o(n)}, bins="auto")`,
          ...S.map((t) => `ax.axvline(${t[1]}, color="red", ls="--")`),
          `ax.set_title(${o(title)})`,
        ],
      };
    },
  });
})();
