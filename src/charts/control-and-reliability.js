/* Control charts and reliability analyses. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, sel, text, py: r } = Extra;
  Extra.group("spc", "SPC & measurement", "SPC và đo lường");
  const o = sel("rules", "Run rules", "Quy tắc bất thường", [
    ["basic", "Basic: 3σ + 8 on one side", "Cơ bản: 3σ + 8 điểm một phía"],
    ["seven", "7 points: 3σ + run of 7 + trend of 7", "7 điểm: 3σ + 7 cùng phía + 7 tăng/giảm"],
    ["we", "Western Electric (4)", "Western Electric (4)"],
    ["nelson", "Nelson (8)", "Nelson (8)"],
  ]);
  const h = num("base", "Limits from first N points (0 = all)", "Giới hạn từ N điểm đầu (0 = tất cả)", 0);
  const c = (t) => ["#2F6CB6", "#666666"][t] || "#12687A";
  function u(t) {
    const traces = [];
    const layout = {};
    const a = t.length;
    t.forEach((t, i) => {
      const yaxis = i ? `y${i + 1}` : "y";
      const s = t.x || t.values.map((e, n) => n + 1 + (t.offset || 0));
      const r = new Set(t.flagged || []);
      traces.push({
        type: "scatter",
        mode: "lines+markers",
        x: s,
        y: t.values,
        yaxis,
        name: t.label,
        line: {
          color: t.color || c(i),
        },
        marker: {
          size: 6,
          color: t.values.map((e, n) => (r.has(n) ? "#CF272D" : t.color || c(i))),
        },
      });
      for (const [n, color, dash] of [
        ["cl", "#404040", "solid"],
        ["ucl", "#404040", "dash"],
        ["lcl", "#404040", "dash"],
      ]) {
        if (t[n]) {
          traces.push({
            type: "scatter",
            mode: "lines",
            x: s,
            y: t[n],
            yaxis,
            line: {
              color,
              dash,
              width: 1,
              shape: "hvh",
            },
            showlegend: false,
            hoverinfo: "y",
            name: n.toUpperCase(),
          });
        }
      }
      const o = a === 1 ? 1 : i === 0 ? 0.6 : 0.32;
      layout[i ? `yaxis${i + 1}` : "yaxis"] = {
        domain: a === 1 ? [0, 1] : i === 0 ? [0.4, 1] : [0, o],
        title: {
          text: t.label,
        },
        automargin: true,
      };
    });
    layout.xaxis = {
      anchor: a > 1 ? `y${a}` : "y",
    };
    return {
      traces,
      layout,
    };
  }
  function m(t, e) {
    const n = [
      `fig, axes = plt.subplots(${t.length}, 1, figsize=(9, ${t.length > 1 ? 7 : 5}), sharex=${t.length > 1 ? "True" : "False"}, squeeze=False)`,
    ];
    t.forEach((t, e) => {
      const a = t.x || t.values.map((e, n) => n + 1 + (t.offset || 0));
      n.push(
        `ax = axes[${e}][0]`,
        `x = ${r(a)}`,
        `ax.plot(x, ${r(t.values)}, "o-", color=${r(t.color || c(e))})`,
      );
      for (const [e, a, i] of [
        ["cl", "#404040", "-"],
        ["ucl", "#404040", "--"],
        ["lcl", "#404040", "--"],
      ]) {
        if (t[e]) {
          n.push(`ax.step(x, ${r(t[e])}, where="mid", color="${a}", ls="${i}", lw=1)`);
        }
      }
      if ((t.flagged || []).length) {
        n.push(
          `ax.plot(${r(t.flagged.map((t) => a[t]))}, ${r(t.flagged.map((e) => t.values[e]))}, "o", color="red")`,
        );
      }
      n.push(`ax.set_ylabel(${r(t.label)})`);
    });
    n.push(`axes[0][0].set_title(${r(e)})`);
    return n;
  }
  const g = (t, e) => Array(e).fill(t);
  function p(t, e) {
    const n = t.num(t.v[e]).filter((t) => t !== null);
    if (n.length < 2) {
      t.fail("At least 2 numbers are needed.", "Cần ít nhất 2 số.");
    }
    const a = t.skipped(t.v[e]);
    if (a) {
      t.note(`${a} empty or non-numeric cells skipped.`, `Bỏ qua ${a} ô trống hoặc không phải số.`);
    }
    return n;
  }
  function d(t, e) {
    const n = [];
    for (let a = Math.floor(Math.log10(t)); a <= Math.ceil(Math.log10(e)); a++) {
      for (const t of [1, 2, 3, 5, 7]) {
        n.push(+(t * Math.pow(10, a)).toPrecision(1));
      }
    }
    const a = n.filter((n) => n >= t && n <= e);
    const tickvals = a.length > 9 ? a.filter((t) => /^0*\.?0*[125]/.test(String(t))) : a;
    return {
      tickvals,
      ticktext: tickvals.map(String),
    };
  }
  Extra.add("xbar", {
    group: "spc",
    name: ["Xbar-R / Xbar-S chart", "Biểu đồ Xbar-R / Xbar-S"],
    fn: "xbar",
    controls: [
      col("c", "Measurement column (in time order)", "Cột đo (theo thứ tự thời gian)"),
      num("n", "Subgroup size", "Cỡ nhóm con", 5),
      sel("spread", "Spread chart", "Biểu đồ độ phân tán", [
        ["R", "R (n ≤ 10)", "R (n ≤ 10)"],
        ["S", "S", "S"],
      ]),
      o,
      num("base", "Limits from first N subgroups (0 = all)", "Giới hạn từ N nhóm đầu (0 = tất cả)", 0),
      text("lsl", "LSL, to check single values (may be empty)", "LSL, để kiểm từng số đo (có thể trống)", ""),
      text("usl", "USL, to check single values (may be empty)", "USL, để kiểm từng số đo (có thể trống)", ""),
    ],
    draw(t) {
      const n = (function (t) {
        const e = t.num(t.v.c);
        while (e.length && e[e.length - 1] === null) {
          e.pop();
        }
        const n = e.indexOf(null);
        if (n >= 0) {
          t.fail(
            `Data row ${n + 1} is empty or not a number. Subgroups follow row order, so fill it or delete that whole subgroup.`,
            `Dòng dữ liệu ${n + 1} trống hoặc không phải số. Nhóm con chia theo thứ tự dòng: hãy điền vào hoặc xoá cả nhóm đó.`,
          );
        }
        if (e.length < 2) {
          t.fail("At least 2 numbers are needed.", "Cần ít nhất 2 số.");
        }
        return e;
      })(t);
      const a = Number(t.v.n);
      const label = t.v.spread;
      const l = Spc.xbar(n, a, label, Number(t.v.base));
      if (!l) {
        t.fail(
          "Subgroup size must be 2–10 for R (2–100 for S), with at least 2 full subgroups.",
          "Cỡ nhóm phải từ 2–10 với R (2–100 với S) và có ít nhất 2 nhóm đủ.",
        );
      }
      if (l.used < n.length) {
        t.note(
          `Last ${n.length - l.used} values do not fill a subgroup and are not used.`,
          n.length - l.used + " giá trị cuối không đủ một nhóm nên không dùng.",
        );
      }
      const s = Number(t.v.base);
      if (s) {
        t.note(
          l.base === s
            ? `Limits computed from the first ${s} subgroups (${s * a} values).`
            : `Baseline "${s}" not applied (use 2 to ${l.count - 1} subgroups): limits use all ${l.count} subgroups.`,
          l.base === s
            ? `Giới hạn tính từ ${s} nhóm đầu (${s * a} giá trị).`
            : `Không dùng mốc "${s}" (chọn từ 2 đến ${l.count - 1} nhóm): giới hạn tính từ cả ${l.count} nhóm.`,
        );
      }
      const r = Spc.checkRules(l.means, l.center, l.se, t.v.rules);
      const o = {
        basic: "Basic rules flag points beyond 3σ and the end of any 8 consecutive points on one side.",
        seven:
          "7-point rules: 1 = beyond 3σ, 2 = 7 consecutive points on one side, 3 = 7 consecutive points all rising or all falling.",
        we: "WE rules flag beyond 3σ, 2 of 3 beyond 2σ, 4 of 5 beyond 1σ, and 8 consecutive points on one side.",
        nelson:
          "Nelson rules flag beyond 3σ, 9 on one side, 6-point trend, 14-point alternation, 2 of 3 beyond 2σ, 4 of 5 beyond 1σ, 15 within 1σ, and 8 beyond 1σ.",
      }[t.v.rules];
      t.note(
        `${o} Other rule sets can flag different points.`,
        (t.v.rules === "basic"
          ? "Bộ cơ bản báo điểm vượt 3σ và điểm cuối của chuỗi 8 điểm liên tiếp cùng phía."
          : t.v.rules === "seven"
            ? "Bộ 7 điểm: 1 = vượt 3σ, 2 = 7 điểm liên tiếp cùng phía, 3 = 7 điểm liên tiếp cùng tăng hoặc cùng giảm."
            : t.v.rules === "we"
              ? "Bộ WE báo điểm vượt 3σ, 2/3 điểm vượt 2σ, 4/5 điểm vượt 1σ và 8 điểm liên tiếp cùng phía."
              : "Nelson báo điểm vượt 3σ, 9 điểm cùng phía, xu hướng 6 điểm, luân phiên 14 điểm, 2/3 điểm vượt 2σ, 4/5 điểm vượt 1σ, 15 điểm trong 1σ và 8 điểm ngoài 1σ.") +
          " Bộ quy tắc khác có thể đánh dấu điểm khác nhau.",
      );
      if (t.v.rules === "seven") {
        t.note(
          "Do not use rule 3 where the mean drifts by nature (tool wear), nor rule 2 where batches shift the mean or the data are strongly skewed: use the acceptance or three-way chart there.",
          "Không dùng quy tắc 3 khi trung bình vốn trôi dần (dao mòn), không dùng quy tắc 2 khi đổi lô làm dời trung bình hoặc dữ liệu lệch hẳn một phía: khi đó dùng biểu đồ chấp nhận hoặc three-way.",
        );
      }
      const flagged = l.spreads.map((t, e) => (t > l.sUcl || t < l.sLcl ? e : -1)).filter((t) => t >= 0);
      const c = [
        {
          label: "Xbar",
          values: l.means,
          cl: g(l.center, l.count),
          ucl: g(l.ucl, l.count),
          lcl: g(l.lcl, l.count),
          flagged: r.map((t) => t.i),
        },
        {
          label,
          values: l.spreads,
          cl: g(l.sBar, l.count),
          ucl: g(l.sUcl, l.count),
          lcl: g(l.sLcl, l.count),
          flagged,
        },
      ];
      t.stat(
        "Xbar: CL / UCL / LCL",
        "Xbar: CL / UCL / LCL",
        `${t.fmt(l.center)} / ${t.fmt(l.ucl)} / ${t.fmt(l.lcl)}`,
      );
      t.stat(
        `${label}: CL / UCL / LCL`,
        `${label}: CL / UCL / LCL`,
        `${t.fmt(l.sBar)} / ${t.fmt(l.sUcl)} / ${t.fmt(l.sLcl)}`,
      );
      t.stat("σ within", "σ trong nhóm", t.fmt(l.sigma));
      ((t, e) => {
        t.stat(
          "Signals (point: rule no.)",
          "Tín hiệu (điểm: quy tắc số)",
          e
            .map((t) => `${t.i + 1}: ${t.rules.join(",")}`)
            .slice(0, 30)
            .join(" · ") || "—",
        );
      })(t, r);
      const p = r.filter((t) => t.rules.includes(1)).length;
      if (l.count >= 10 && p >= l.count * 0.25) {
        t.note(
          `${p} of ${l.count} means are beyond the limits. If each subgroup holds several cavities or positions, use the three-way chart: these limits ignore the normal difference between samples.`,
          `${p} / ${l.count} trung bình vượt giới hạn. Nếu mỗi nhóm gồm nhiều khoang hay nhiều vị trí, hãy dùng biểu đồ three-way: giới hạn ở đây bỏ qua chênh lệch bình thường giữa các lần lấy mẫu.`,
        );
      }
      if (flagged.length) {
        t.note(
          `${label} chart is out of control: fix spread before reading Xbar limits.`,
          `Biểu đồ ${label} ngoài kiểm soát: xử lý độ phân tán trước khi đọc giới hạn Xbar.`,
        );
      }
      const d = f(t.v.lsl);
      const y = f(t.v.usl);
      if (
        (d !== null && !Number.isFinite(d)) ||
        (y !== null && !Number.isFinite(y)) ||
        (d !== null && y !== null && d >= y)
      ) {
        t.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      if (d !== null || y !== null) {
        const e = n
          .map((t, e) => ((d !== null && t < d) || (y !== null && t > y) ? e : -1))
          .filter((t) => t >= 0);
        const i = [...new Set(e.map((t) => Math.floor(t / a)))];
        const s = new Set([...r.map((t) => t.i), ...flagged]);
        const o = i.filter((t) => !s.has(t));
        const c = (e) =>
          e
            .slice(0, 10)
            .map((e) => (e < l.count ? e + 1 : t.tr("leftover values", "phần dư cuối")))
            .join(", ") + (e.length > 10 ? "…" : "");
        t.stat(
          "Single values out of spec",
          "Số đo lẻ ngoài dung sai",
          `${e.length} / ${n.length}${e.length ? ` (${t.tr("subgroup", "nhóm")} ${c(i)})` : ""}`,
        );
        if (o.length) {
          t.note(
            `Subgroup ${c(o)}: single values are out of spec although the chart gives no signal there. Control limits judge the mean and the spread, not each part: hold and check these parts.`,
            `Nhóm ${c(o)}: có số đo ngoài dung sai dù biểu đồ không báo gì ở đó. Giới hạn kiểm soát chỉ xét trung bình và độ phân tán, không xét từng chi tiết: hãy giữ lại và kiểm các chi tiết này.`,
          );
        } else if (e.length) {
          t.note(
            "Parts out of spec were measured: hold and sort them, whatever the control chart says.",
            "Có chi tiết ngoài dung sai: giữ lại và lọc, dù biểu đồ kiểm soát báo thế nào.",
          );
        }
      }
      const title = `Xbar-${label}: ${t.head[t.v.c]} (n = ${a})`;
      return Object.assign(u(c), {
        title,
        xTitle: t.tr("Subgroup", "Nhóm"),
        py: m(c, title),
      });
    },
  });
  Extra.add("ma", {
    group: "spc",
    name: ["Moving average chart (MA)", "Biểu đồ trung bình trượt (MA)"],
    fn: "moving average",
    controls: [
      col("c", "Measurement column", "Cột đo"),
      num("w", "Window (points)", "Cửa sổ (số điểm)", 3),
      h,
    ],
    draw(t) {
      const a = p(t, "c");
      const i = Number(t.v.w);
      const l = Number(t.v.base);
      if (!Number.isInteger(i) || !(i >= 2) || !(i <= a.length)) {
        t.fail(
          "Window must be a whole number from 2 to the number of points.",
          "Cửa sổ phải là số nguyên từ 2 đến số điểm.",
        );
      }
      const s = l >= 2 && l < a.length ? l : a.length;
      const r = Core.imr(a.slice(0, s));
      if (l) {
        t.note(
          s === l
            ? `Limits computed from the first ${l} points.`
            : `Baseline "${l}" not applied: all points used.`,
          s === l ? `Giới hạn tính từ ${l} điểm đầu.` : `Không dùng mốc "${l}": tính từ mọi điểm.`,
        );
      }
      const o = Spc.movingAverage(a, r.center, r.sigma, i);
      const h = (t) => o.map((e) => e[t]);
      const flagged = o.map((t, e) => (t.value > t.ucl || t.value < t.lcl ? e : -1)).filter((t) => t >= 0);
      const g = [
        {
          label: "MA",
          values: h("value"),
          cl: h("cl"),
          ucl: h("ucl"),
          lcl: h("lcl"),
          flagged,
        },
      ];
      t.stat(
        "Centre line / σ (moving range)",
        "Đường giữa / σ (độ rộng trượt)",
        `${t.fmt(r.center)} / ${t.fmt(r.sigma)}`,
      );
      t.stat("Points out of limits", "Điểm ngoài giới hạn", flagged.map((t) => t + 1).join(", ") || "—");
      const title = `MA (${i}): ${t.head[t.v.c]}`;
      return Object.assign(u(g), {
        title,
        xTitle: t.tr("Observation", "Thứ tự quan sát"),
        py: m(g, title),
      });
    },
  });
  Extra.add("boxcox", {
    group: "spc",
    name: [
      "Capability for non-normal data (Box-Cox)",
      "Năng lực quá trình cho dữ liệu không chuẩn (Box-Cox)",
    ],
    fn: "boxcox",
    controls: [
      col("c", "Measurement column (positive values)", "Cột đo (giá trị dương)"),
      text("lsl", "LSL (original units, may be empty)", "LSL (đơn vị gốc, có thể để trống)", ""),
      text("usl", "USL (original units, may be empty)", "USL (đơn vị gốc, có thể để trống)", ""),
    ],
    draw(t) {
      const a = p(t, "c");
      const i = Spc.boxcox(a);
      if (!i) {
        t.fail(
          "Box-Cox needs at least 8 positive values that are not all equal.",
          "Box-Cox cần ít nhất 8 giá trị dương, không bằng nhau hết.",
        );
      }
      const lambda = Math.round(i.lambda * 2) / 2 || 0;
      const s = (t) => (lambda === 0 ? Math.log(t) : (Math.pow(t, lambda) - 1) / lambda);
      const o = {
        lambda,
        at: s,
        y: a.map(s),
        atLimit: i.atLimit,
      };
      const h = (e) => {
        const n = String(t.v[e]).trim();
        if (!n) {
          return null;
        }
        const a = Number(n.replace(",", "."));
        if (!(a > 0)) {
          t.fail(
            `${e.toUpperCase()} must be a positive number (no thousands separator).`,
            `${e.toUpperCase()} phải là số dương (không dùng dấu hàng nghìn).`,
          );
        }
        return a;
      };
      const c = h("lsl");
      const u = h("usl");
      if (c !== null && u !== null && c >= u) {
        t.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      const m = Spc.andersonDarling(a);
      const g = Spc.andersonDarling(o.y);
      const d = (t) => (t ? (t.p < 0.005 ? "< 0.005" : t.p.toFixed(3)) : "—");
      t.stat(
        "λ used (rounded) / best estimate",
        "λ dùng (làm tròn) / ước lượng tốt nhất",
        `${o.lambda} / ${i.lambda.toFixed(3)}`,
      );
      t.stat(
        "Anderson-Darling p: before / after",
        "Giá trị p Anderson-Darling: trước / sau",
        `${d(m)} / ${d(g)}`,
      );
      const f = b(o.y);
      const y = Core.stdev(o.y);
      const v = Core.imr(o.y).sigma;
      const $ = c === null ? null : o.at(c);
      const x = u === null ? null : o.at(u);
      if ($ !== null || x !== null) {
        const n = (t) =>
          Math.min(x === null ? Infinity : (x - f) / (t * 3), $ === null ? Infinity : (f - $) / (t * 3));
        const a = (e) => ($ !== null && x !== null ? t.fmt((x - $) / (e * 6)) : "—");
        t.stat(
          "Cp / Cpk (transformed, moving range)",
          "Cp / Cpk (sau biến đổi, độ rộng trượt)",
          v > 0 ? `${a(v)} / ${t.fmt(n(v))}` : "—",
        );
        t.stat("Pp / Ppk (transformed)", "Pp / Ppk (sau biến đổi)", `${a(y)} / ${t.fmt(n(y))}`);
        t.stat("Expected PPM (overall)", "PPM dự kiến (toàn bộ)", t.fmt(Spc.ppm(f, y, $, x)));
      }
      if (g && g.p < 0.05) {
        t.note(
          "Still not normal after transforming: do not trust these indices (try fitting a distribution).",
          "Biến đổi rồi vẫn không chuẩn: đừng tin các chỉ số này (hãy thử khớp một phân bố).",
        );
      }
      if (o.atLimit) {
        t.note(
          "λ reached the search limit (±5): the data barely react to this transform.",
          "λ chạm mép khoảng tìm (±5): phép biến đổi này gần như không giúp được.",
        );
      }
      const k = Math.max(5, Math.min(40, Math.ceil(Math.sqrt(a.length))));
      const w = Math.min(...o.y);
      const width = (Math.max(...o.y) - w) / k || 1;
      const M = Array(k).fill(0);
      o.y.forEach((t) => M[Math.min(k - 1, Math.floor((t - w) / width))]++);
      const S = M.map((t, e) => w + width * (e + 0.5));
      const T = [
        ["LSL", $, "#CF272D"],
        ["USL", x, "#CF272D"],
        [t.tr("Mean", "Trung bình"), f, "#1C1C1C"],
      ].filter((t) => t[1] !== null);
      const title = `Box-Cox (λ = ${o.lambda.toFixed(2)}): ${t.head[t.v.c]}`;
      return {
        title,
        xTitle: t.tr("Transformed value", "Giá trị sau biến đổi"),
        yTitle: t.tr("Count", "Số lượng"),
        legend: false,
        traces: [
          {
            type: "bar",
            x: S,
            y: M,
            width,
            marker: {
              color: "#7B9FC3",
              line: {
                color: "#fff",
                width: 1,
              },
            },
          },
        ],
        layout: {
          xaxis:
            Math.max(...o.y) - w < Math.abs(f) * 0.0001
              ? {
                  tickformat: ".11~f",
                  nticks: 5,
                }
              : {},
          shapes: T.map(([, t, color]) => ({
            type: "line",
            x0: t,
            x1: t,
            yref: "paper",
            y0: 0,
            y1: 1,
            line: {
              color,
              dash: "dash",
            },
          })),
          annotations: T.map(([e, n]) => ({
            x: n,
            yref: "paper",
            y: 1.04,
            text: t.safe(e),
            showarrow: false,
          })),
        },
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(${r(S)}, ${r(M)}, width=${width}, color="#7B9FC3")`,
          ...T.map(([, t, e]) => `ax.axvline(${t}, color="${e}", ls="--")`),
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("attr", {
    group: "spc",
    name: ["Attribute control charts p / np / c / u", "Biểu đồ kiểm soát thuộc tính p / np / c / u"],
    fn: "attribute",
    controls: [
      sel("kind", "Which chart (p, np, c, u)", "Chọn biểu đồ p, np, c hay u", [
        ["p", "p: fraction defective", "p: tỉ lệ phế phẩm"],
        ["np", "np: number defective", "np: số phế phẩm"],
        ["c", "c: number of defects, constant sample size", "c: số lỗi, cỡ mẫu không đổi"],
        ["u", "u: defects per inspected unit", "u: lỗi trên đơn vị kiểm"],
      ]),
      col("d", "Count column (defects)", "Cột số lỗi"),
      col("s", "Sample size column (not used for c)", "Cột cỡ mẫu (c không dùng)", {
        pick: 1,
      }),
      sel("wide", "Limits (p and u only)", "Giới hạn (chỉ cho p và u)", [
        ["std", "Standard", "Thông thường"],
        ["laney", "Laney P′ / U′ (very large samples)", "Laney P′ / U′ (cỡ mẫu rất lớn)"],
      ]),
    ],
    draw(t) {
      const n = t.num(t.v.d);
      const a = t.num(t.v.s);
      const label = t.v.kind;
      if (label !== "c" && t.v.d === t.v.s) {
        t.fail(
          "The count column and the sample size column must be different.",
          "Cột số lỗi và cột cỡ mẫu phải khác nhau.",
        );
      }
      if (n.some((t) => t !== null && !Number.isInteger(t))) {
        t.fail(
          `"${t.head[t.v.d]}" has decimals. This chart needs whole counts (0, 1, 2…); for measurements use I-MR or X-bar.`,
          `Cột "${t.head[t.v.d]}" có số lẻ. Biểu đồ này cần số đếm nguyên (0, 1, 2…); số đo thì dùng I-MR hoặc X-bar.`,
        );
      }
      const l = n.map((t, e) => t !== null && (label === "c" || a[e] !== null));
      const s = l.map((t, e) => (t ? e + 1 : 0)).filter(Boolean);
      const r = Math.min(t.skipped(t.v.d), n.length - s.length);
      if (r) {
        t.note(
          `${r} rows with empty cells skipped; sample numbers are row numbers.`,
          `Bỏ qua ${r} dòng có ô trống; số mẫu là số dòng.`,
        );
      }
      const o = t.v.wide === "laney" && (label === "p" || label === "u");
      const h = Spc.attribute(
        label,
        n.filter((t, e) => l[e]),
        a.filter((t, e) => l[e]),
        o,
      );
      if (!h) {
        t.fail(
          "Check the data: counts ≥ 0, sample sizes > 0, defectives ≤ sample size; np needs a constant sample size.",
          "Kiểm tra dữ liệu: số lỗi ≥ 0, cỡ mẫu > 0, phế phẩm ≤ cỡ mẫu; np cần cỡ mẫu không đổi.",
        );
      }
      const c = (t) => h.points.map((e) => e[t]);
      const g = [
        {
          label,
          x: s,
          values: c("value"),
          cl: c("cl"),
          ucl: c("ucl"),
          lcl: c("lcl"),
          flagged: h.out,
        },
      ];
      t.stat("Centre line", "Đường giữa", t.fmt(h.center));
      t.stat("Points out of limits", "Điểm ngoài giới hạn", h.out.map((t) => s[t]).join(", ") || "—");
      if (h.sigmaZ !== null) {
        t.stat("σZ (1 = only sampling variation)", "σZ (1 = chỉ có dao động lấy mẫu)", t.fmt(h.sigmaZ));
        if (!o && h.sigmaZ > 1.5 && h.points.length >= 10) {
          t.note(
            "σZ is well above 1: samples vary more than pure sampling allows, so standard limits may raise false alarms. Look for a cause first; if this is normal batch-to-batch variation, try the Laney limits.",
            "σZ lớn hơn 1 nhiều: các mẫu dao động hơn mức do lấy mẫu, nên giới hạn thông thường dễ báo oan. Hãy tìm nguyên nhân trước; nếu đó là dao động bình thường giữa các lô, thử giới hạn Laney.",
          );
        }
      }
      if (t.v.wide === "laney" && !o) {
        t.note(
          "Laney limits apply to p and u charts only; standard limits are shown.",
          "Giới hạn Laney chỉ dùng cho biểu đồ p và u; đang hiện giới hạn thông thường.",
        );
      }
      const title = `${label}${o ? "′" : ""}: ${t.head[t.v.d]}`;
      return Object.assign(u(g), {
        title,
        xTitle: t.tr("Sample", "Mẫu"),
        py: m(g, title),
      });
    },
  });
  Extra.add("ewma", {
    group: "spc",
    name: ["EWMA chart", "Biểu đồ EWMA"],
    fn: "ewma",
    controls: [
      col("c", "Measurement column", "Cột đo"),
      num("lambda", "λ (0–1)", "λ (0–1)", 0.2),
      num("L", "Limit width L (σ)", "Độ rộng giới hạn L (σ)", 3),
      text(
        "target",
        "Target / starting value (empty = mean)",
        "Giá trị đích / giá trị đầu (trống = trung bình)",
        "",
      ),
      text("sg", "Known σ (empty = from data)", "σ cho trước (trống = tính từ dữ liệu)", ""),
      h,
    ],
    draw(t) {
      const a = p(t, "c");
      const i = t.n("lambda");
      const l = t.n("L");
      const s = Number(t.v.base);
      if (!(i > 0) || !(i <= 1) || !(l > 0)) {
        t.fail("λ must be in (0, 1] and L > 0.", "λ phải trong (0, 1] và L > 0.");
      }
      const r = Core.imr(s >= 2 && s < a.length ? a.slice(0, s) : a);
      const o = String(t.v.sg ?? "").trim();
      const h = o ? Number(o.replace(",", ".")) : null;
      if (!!o && !(h > 0)) {
        t.fail("Known σ must be a positive number.", "σ cho trước phải là số dương.");
      }
      const c = String(t.v.target ?? "").trim() ? t.n("target") : r.center;
      const g = h ?? r.sigma;
      if (c === null) {
        t.fail("Check the target.", "Kiểm tra giá trị đích.");
      }
      const d = Core.imr(a);
      if (d.mr.some((t) => t > d.mrUcl)) {
        t.note(
          "Some moving ranges are out of limits: the spread is not stable, check the I-MR chart before reading this one.",
          "Có độ rộng trượt vượt giới hạn: độ phân tán chưa ổn định, hãy xem biểu đồ I-MR trước khi đọc biểu đồ này.",
        );
      }
      const f = Spc.ewma(a, c, g, i, l);
      const y = (t) => f.map((e) => e[t]);
      const flagged = f.map((t, e) => (t.value > t.ucl || t.value < t.lcl ? e : -1)).filter((t) => t >= 0);
      const v = [
        {
          label: "EWMA",
          values: y("value"),
          cl: y("cl"),
          ucl: y("ucl"),
          lcl: y("lcl"),
          flagged,
        },
      ];
      t.stat(
        h ? "Centre / σ (given)" : "Centre / σ (MR/1.128)",
        h ? "Tâm / σ (cho trước)" : "Tâm / σ (MR/1,128)",
        `${t.fmt(c)} / ${t.fmt(g)}`,
      );
      t.stat("Points out of limits", "Điểm ngoài giới hạn", flagged.map((t) => t + 1).join(", ") || "—");
      const title = `EWMA: ${t.head[t.v.c]}`;
      return Object.assign(u(v), {
        title,
        xTitle: t.tr("Observation", "Thứ tự quan sát"),
        py: m(v, title),
      });
    },
  });
  Extra.add("shortrun", {
    group: "spc",
    name: ["Short-run control chart (Z-MR / DNOM)", "Biểu đồ kiểm soát loạt ngắn (Z-MR / DNOM)"],
    fn: "short-run SPC",
    controls: [
      col("part", "Part number column", "Cột mã hàng", {
        any: true,
        pick: 0,
      }),
      col("x", "Measurement column", "Cột giá trị đo", {
        pick: 0,
      }),
      col("target", "Nominal column (optional)", "Cột giá trị danh định (tuỳ chọn)", {
        optional: true,
      }),
      sel("method", "Chart", "Loại biểu đồ", [
        ["zmr", "Z-MR (parts may differ in spread)", "Z-MR (các mã có thể khác độ phân tán)"],
        [
          "dnom",
          "DNOM (deviation from nominal, same spread)",
          "DNOM (độ lệch so với danh định, cùng độ phân tán)",
        ],
      ]),
      sel("sigma", "Sigma (Z-MR only)", "Sigma (chỉ dùng cho Z-MR)", [
        ["part", "Each part on its own", "Riêng từng mã"],
        ["pooled", "Pooled over all parts", "Gộp mọi mã"],
        ["relative", "Proportional to part centre", "Tỉ lệ với tâm của mã"],
      ]),
    ],
    draw(t) {
      const n = t.text(t.v.part);
      const a = t.num(t.v.x);
      const i = t.v.target >= 0 ? t.num(t.v.target) : null;
      const l = t.v.method === "zmr";
      let s = a
        .map((t, e) => ({
          part: String(n[e] ?? "").trim(),
          x: t,
          target: i ? i[e] : null,
        }))
        .filter((t) => t.part && t.x !== null);
      const r = a.length - s.length;
      if (r) {
        t.note(
          `${r} rows without a part number or a number skipped.`,
          `Bỏ qua ${r} dòng thiếu mã hàng hoặc không phải số.`,
        );
      }
      if (s.length < 2) {
        t.fail(
          "Needs at least 2 rows with a part number and a measurement.",
          "Cần ít nhất 2 dòng có mã hàng và số đo.",
        );
      }
      if (i) {
        const e = new Map();
        for (const n of s) {
          if (n.target === null) {
            t.fail(`Part ${n.part}: nominal value is missing.`, `Mã ${n.part}: thiếu giá trị danh định.`);
          }
          if (e.has(n.part) && e.get(n.part) !== n.target) {
            t.fail(
              `Part ${n.part} has more than one nominal value.`,
              `Mã ${n.part} có nhiều giá trị danh định khác nhau.`,
            );
          }
          e.set(n.part, n.target);
        }
      } else {
        const e = new Map();
        s.forEach((t) => e.set(t.part, (e.get(t.part) || 0) + 1));
        const n = [...e].filter((t) => t[1] < 2).map((t) => t[0]);
        if (n.length) {
          s = s.filter((t) => e.get(t.part) > 1);
          t.note(
            `Parts with a single reading skipped (add a nominal column to use them): ${n.map(t.safe).join(", ")}.`,
            `Bỏ qua mã chỉ có 1 số đo (thêm cột danh định thì dùng được): ${n.map(t.safe).join(", ")}.`,
          );
        }
        if (s.length < 2) {
          t.fail(
            "Every part has a single reading: add a nominal column.",
            "Mã nào cũng chỉ có 1 số đo: hãy thêm cột danh định.",
          );
        }
      }
      const o = Spc.shortrun(s, t.v.method, t.v.sigma);
      if (o.bad) {
        t.fail(
          `Cannot estimate sigma for: ${o.bad.join(", ")}. Each needs at least 2 consecutive, different readings. Try the pooled sigma.`,
          `Không ước lượng được sigma cho mã: ${o.bad.join(", ")}. Cần ít nhất 2 số đo liền nhau và khác nhau. Hãy thử sigma gộp.`,
        );
      }
      const h = s.length;
      const c = t.fmt;
      const p = (t, e, n) => t.map((t, a) => (t !== null && (t > e || t < n) ? a : -1)).filter((t) => t >= 0);
      const flagged = p(o.value, o.ucl, o.lcl);
      const f = p(o.mr, o.mrUcl, 0);
      const y = [
        {
          label: l ? "Z" : t.tr("Deviation", "Độ lệch"),
          values: o.value,
          cl: g(o.center, h),
          ucl: g(o.ucl, h),
          lcl: g(o.lcl, h),
          flagged,
        },
        {
          label: "MR",
          values: o.mr,
          cl: g(o.mrCenter, h),
          ucl: g(o.mrUcl, h),
          lcl: g(0, h),
          flagged: f,
        },
      ];
      const b = (e) => e.map((e) => `${e + 1} (${t.safe(s[e].part)})`).join(", ") || "—";
      t.stat("Points out of limits", "Điểm ngoài giới hạn", b(flagged));
      t.stat("MR out of limits (at point)", "MR ngoài giới hạn (tại điểm)", b(f));
      if (!l) {
        t.stat(
          "Centre / σ / UCL / LCL",
          "Tâm / σ / UCL / LCL",
          `${c(o.center)} / ${c(o.sigma)} / ${c(o.ucl)} / ${c(o.lcl)}`,
        );
      }
      o.parts
        .slice(0, 20)
        .forEach((e) =>
          t.stat(
            `${t.safe(e.part)}: n / centre / σ`,
            `${t.safe(e.part)}: n / tâm / σ`,
            `${e.n} / ${c(e.center)} / ${c(l ? e.sigma : (e.own ?? NaN))}`,
          ),
        );
      if (o.parts.length > 20) {
        t.note(
          `Only the first 20 of ${o.parts.length} parts are listed.`,
          `Chỉ liệt kê 20 trên ${o.parts.length} mã.`,
        );
      }
      t.note(
        l
          ? "Z = (x − part centre) / part σ. Moving ranges are never taken across a change of part."
          : "Deviation = x − part centre, with one pooled σ. The centre line is the average deviation, not 0. Moving ranges are never taken across a change of part.",
        l
          ? "Z = (x − tâm của mã) / σ của mã. Độ rộng trượt MR không tính qua chỗ đổi mã."
          : "Độ lệch = x − tâm của mã, dùng chung một σ gộp. Đường giữa là độ lệch trung bình, không phải 0. Độ rộng trượt MR không tính qua chỗ đổi mã.",
      );
      if (!i) {
        t.note(
          "No nominal column: each part is centred on its own mean, so an off-target setup will not show.",
          "Không có cột danh định: tâm là trung bình của chính mã đó, nên chỉnh máy lệch đích sẽ không lộ ra.",
        );
      }
      if (o.parts.some((t) => t.n < 10)) {
        t.note(
          "Some parts have fewer than 10 readings: treat the limits as provisional.",
          "Có mã dưới 10 số đo: chỉ nên coi giới hạn là tạm thời.",
        );
      }
      const v = o.parts.filter((t) => t.own > 0 && t.mr.length >= 4).map((t) => t.own);
      if (v.length > 1 && (!l || t.v.sigma === "pooled") && Math.max(...v) > Math.min(...v) * 2) {
        t.note(
          "Part spreads differ by more than 2 times (rule of thumb): one shared σ is doubtful, use Z-MR with a σ per part.",
          "Độ phân tán giữa các mã chênh hơn 2 lần (ngưỡng kinh nghiệm): dùng chung một σ là không ổn, hãy dùng Z-MR với σ riêng từng mã.",
        );
      }
      const $ = o.run.map((t, e) => (t === e ? e : -1)).filter((t) => t >= 0);
      const x = u(y);
      const title = `${l ? "Z-MR" : "DNOM"}: ${t.head[t.v.x]}`;
      x.layout.shapes = $.slice(1).map((t) => ({
        type: "line",
        x0: t + 0.5,
        x1: t + 0.5,
        yref: "paper",
        y0: 0,
        y1: 1,
        line: {
          color: "#8F8F8F",
          dash: "dot",
          width: 1,
        },
      }));
      const w =
        Math.max(
          20,
          (((typeof document != "undefined" && document.getElementById("chart")) || {}).clientWidth || 700) -
            110,
        ) / 7.5;
      x.layout.annotations = $.map((e, n) => {
        const a = $[n + 1] ?? h;
        const i = String(s[e].part);
        const l = Math.floor((w * (a - e)) / h);
        if (l < Math.min(5, i.length)) {
          return null;
        } else {
          return {
            x: (e + a + 1) / 2,
            yref: "paper",
            y: 1,
            yanchor: "bottom",
            showarrow: false,
            font: {
              size: 10,
            },
            text: t.safe(i.length > l ? i.slice(0, l - 1) + "…" : i),
          };
        }
      }).filter(Boolean);
      x.traces
        .filter((t) => t.mode === "lines+markers")
        .forEach((e) => {
          e.text = s.map((e) => t.safe(e.part));
          e.hovertemplate = "%{text}: %{y}<extra></extra>";
        });
      return Object.assign(x, {
        title,
        xTitle: t.tr("Observation", "Thứ tự quan sát"),
        py: m(y, title),
      });
    },
  });
  Extra.add("cusum", {
    group: "spc",
    name: ["CUSUM chart", "Biểu đồ tổng tích luỹ (CUSUM)"],
    fn: "cusum",
    controls: [
      col("c", "Measurement column", "Cột đo"),
      num("target", "Target (empty = mean)", "Giá trị đích (trống = trung bình)", ""),
      num("k", "Reference value k (σ)", "Giá trị mốc k (σ)", 0.5),
      num("h", "Decision interval h (σ)", "Khoảng quyết định h (σ)", 4),
      text("sg", "Known σ (empty = from data)", "σ cho trước (trống = tính từ dữ liệu)", ""),
      h,
    ],
    draw(t) {
      const a = p(t, "c");
      const i = Number(t.v.base);
      const l = Core.imr(i >= 2 && i < a.length ? a.slice(0, i) : a);
      const s = t.v.target.trim() === "" ? l.center : t.n("target");
      if (s === null || !(t.n("k") >= 0) || !(t.n("h") > 0)) {
        t.fail("Check target, k and h.", "Kiểm tra giá trị đích, k và h.");
      }
      const o = String(t.v.sg ?? "").trim();
      const h = o ? Number(o.replace(",", ".")) : null;
      if (!!o && !(h > 0)) {
        t.fail("Known σ must be a positive number.", "σ cho trước phải là số dương.");
      }
      const u = Core.imr(a);
      if (u.mr.some((t) => t > u.mrUcl)) {
        t.note(
          "Some moving ranges are out of limits: the spread is not stable, check the I-MR chart before reading this one.",
          "Có độ rộng trượt vượt giới hạn: độ phân tán chưa ổn định, hãy xem biểu đồ I-MR trước khi đọc biểu đồ này.",
        );
      }
      const m = h ?? l.sigma;
      const g = Spc.cusum(a, s, m, t.n("k"), t.n("h"));
      const d = g[0].H;
      if (t.v.target.trim() === "") {
        t.note(
          `No target given, so the data mean (${t.fmt(s)}) is used. This hides a shift that is already in the data. Enter the target from the drawing or process setting.`,
          `Chưa nhập giá trị đích nên app dùng trung bình của dữ liệu (${t.fmt(s)}). Cách này che mất độ lệch đã có sẵn trong dữ liệu. Hãy nhập giá trị đích theo bản vẽ hoặc thông số cài đặt.`,
        );
      }
      t.stat("Target / σ / H", "Đích / σ / H", `${t.fmt(s)} / ${t.fmt(m)} / ${t.fmt(d)}`);
      const f = g.map((t, e) => (t.hi > d ? e + 1 : 0)).filter(Boolean);
      const y = g.map((t, e) => (t.lo > d ? e + 1 : 0)).filter(Boolean);
      t.stat("Shift up: signals", "Lệch lên: tín hiệu", f.slice(0, 30).join(", ") || "—");
      t.stat("Shift down: signals", "Lệch xuống: tín hiệu", y.slice(0, 30).join(", ") || "—");
      const title = `CUSUM: ${t.head[t.v.c]}`;
      const v = a.map((t, e) => e + 1);
      const $ = (t, e, color, symbol) => ({
        type: "scatter",
        mode: "lines+markers",
        x: v,
        y: t,
        name: e,
        line: {
          color,
        },
        marker: {
          size: 6,
          symbol,
          color: t.map((t) => (Math.abs(t) > d ? "#CF272D" : color)),
        },
      });
      const x = (t, e, color, dash) => ({
        type: "scatter",
        mode: "lines",
        x: [1, a.length],
        y: [t, t],
        name: e,
        line: {
          color,
          dash,
          width: 1,
        },
        showlegend: false,
        hoverinfo: "y",
      });
      const k = [
        `y = np.array(${r(a)})`,
        `target, sigma, k, h = ${r(s)}, ${r(m)}, ${t.n("k")}, ${t.n("h")}`,
        ...(h || i >= 2 ? [] : ["# sigma = np.mean(np.abs(np.diff(y))) / 1.128"]),
        "up, down = np.zeros(len(y)), np.zeros(len(y))",
        "for i, v in enumerate(y):",
        "    up[i] = max(0, (up[i-1] if i else 0) + v - target - k * sigma)",
        "    down[i] = min(0, (down[i-1] if i else 0) + v - target + k * sigma)",
        "x, H = np.arange(1, len(y) + 1), h * sigma",
        "fig, ax = plt.subplots(figsize=(9, 5))",
        'for c, name, color, mark in ((up, "C+", "#2F6CB6", "o"), (down, "C-", "#129ECB", "D")):',
        '    ax.plot(x, c, "-", marker=mark, ms=4, color=color, label=name)',
        "    out = np.abs(c) > H",
        '    ax.plot(x[out], c[out], mark, ms=5, color="#CF272D")',
        'ax.axhline(0, color="#404040", lw=1)',
        'for q in (H, -H): ax.axhline(q, color="#404040", ls="--", lw=1)',
        `ax.set_title(${r(title)})`,
        "ax.legend()",
      ];
      return {
        traces: [
          x(0, "CL", "#404040", "solid"),
          x(d, "UCL", "#404040", "dash"),
          x(-d, "LCL", "#404040", "dash"),
          $(
            g.map((t) => t.hi),
            "C+",
            c(0),
            "circle",
          ),
          $(
            g.map((t) => -t.lo),
            "C−",
            "#129ECB",
            "diamond",
          ),
        ],
        layout: {
          showlegend: true,
        },
        title,
        xTitle: t.tr("Observation", "Thứ tự quan sát"),
        yTitle: t.tr("Cumulative sum", "Tổng tích luỹ"),
        py: k,
      };
    },
  });
  Extra.add("qq", {
    group: "spc",
    name: ["Normal probability (Q-Q) + Anderson-Darling", "Đồ thị xác suất chuẩn (Q-Q) + Anderson-Darling"],
    fn: "normal / qq",
    controls: [col("c", "Column", "Cột")],
    draw(t) {
      const n = p(t, "c");
      const a = Spc.qq(n);
      const i = Spc.andersonDarling(n);
      const l = [a.z[0], a.z[a.z.length - 1]];
      t.stat(
        "Mean / SD / N",
        "Trung bình / độ lệch chuẩn / N",
        `${t.fmt(a.mean)} / ${t.fmt(a.sd)} / ${n.length}`,
      );
      if (i) {
        t.stat(
          "Anderson-Darling A² / p",
          "Anderson-Darling A² / p",
          `${t.fmt(i.a2)} / ${i.p < 0.005 ? "< 0.005" : i.p.toFixed(3)}`,
        );
        if (i.p < 0.05) {
          t.note("p < 0.05: the data do not look normal.", "p < 0,05: dữ liệu không giống phân bố chuẩn.");
        } else {
          t.note(
            "p ≥ 0.05: no evidence against normality (this does not prove it).",
            "p ≥ 0,05: chưa có bằng chứng lệch chuẩn (không có nghĩa là chắc chắn chuẩn).",
          );
        }
      } else {
        t.note(
          "Anderson-Darling needs at least 8 different values.",
          "Anderson-Darling cần ít nhất 8 giá trị, không trùng hết.",
        );
      }
      const title = `${t.head[t.v.c]}: normal probability plot`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: a.x,
            y: a.z,
            name: t.head[t.v.c],
          },
          {
            type: "scatter",
            mode: "lines",
            x: l.map((t) => a.mean + t * a.sd),
            y: l,
            line: {
              color: "#CF272D",
            },
            name: "Normal",
          },
        ],
        title,
        xTitle: t.head[t.v.c],
        yTitle: t.tr("Normal quantile z", "Phân vị chuẩn z"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(a.x)}, ${r(a.z)}, "o")`,
          `ax.plot(${r(l.map((t) => a.mean + t * a.sd))}, ${r(l)}, color="red")`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("weibullan", {
    group: "spc",
    name: ["Weibull analysis (life / reliability)", "Phân tích Weibull (tuổi thọ, độ tin cậy)"],
    fn: "weibull",
    controls: [
      col("c", "Life column (hours, cycles…)", "Cột tuổi thọ (giờ, chu kỳ…)"),
      col(
        "s",
        "Status: 1 = failed, 0 = still running (optional)",
        "Trạng thái: 1 = đã hỏng, 0 = chưa hỏng (tuỳ chọn)",
        {
          pick: 1,
          optional: true,
        },
      ),
      text("at", "Reliability at time (optional)", "Độ tin cậy tại thời điểm (tuỳ chọn)", ""),
    ],
    draw(t) {
      const n = t.num(t.v.c);
      const a = Number(t.v.s) >= 0 && t.v.s !== t.v.c;
      const i = a ? t.num(t.v.s) : null;
      const l = n.map((t, e) => t !== null && (!a || i[e] !== null));
      const s = n.filter((t, e) => l[e]);
      const o = a ? i.filter((t, e) => l[e]).map((t) => t === 1) : s.map(() => true);
      if (a && i.filter((t, e) => l[e]).some((t) => t !== 0 && t !== 1)) {
        t.fail(
          "The status column may only hold 1 (failed) or 0 (still running).",
          "Cột trạng thái chỉ được chứa 1 (đã hỏng) hoặc 0 (chưa hỏng).",
        );
      }
      const h = Spc.weibull(s, o);
      if (h && h.beta > 100) {
        t.note(
          "Shape beta is extremely large: the failure times are almost identical, so this fit is not meaningful. Check the data.",
          "Hệ số hình dạng beta lớn bất thường: các thời gian hỏng gần như trùng nhau, kết quả khớp không có ý nghĩa. Kiểm tra lại dữ liệu.",
        );
      }
      if (!h) {
        t.fail(
          "Needs positive life values and at least 2 different failure times.",
          "Cần tuổi thọ dương và ít nhất 2 thời điểm hỏng khác nhau.",
        );
      }
      const c = t.fmt;
      const u = (t, e) => `${c(t)}  (95%: ${c(e[0])} … ${c(e[1])})`;
      t.stat("Shape β", "Hệ số hình dạng β", u(h.beta, h.betaRange));
      t.stat("Scale η (63.2% failed)", "Tuổi thọ đặc trưng η (63,2% hỏng)", u(h.eta, h.etaRange));
      t.stat("B10 life", "Tuổi thọ B10", u(h.life(0.1), h.lifeRange(0.1)));
      t.stat("B50 (median)", "B50 (trung vị)", u(h.life(0.5), h.lifeRange(0.5)));
      t.stat("MTTF (mean life)", "MTTF (tuổi thọ trung bình)", c(h.mttf));
      t.stat("N / failed / still running", "N / đã hỏng / chưa hỏng", `${h.n} / ${h.r} / ${h.n - h.r}`);
      const m = Spc.weibullExtra(s, o, h);
      const g = Spc.lognormal(s, o, null);
      t.stat(
        "Rank regression (X on Y): β / η",
        "Hồi quy hạng (X theo Y): β / η",
        `${c(m.rr.beta)} / ${c(m.rr.eta)}`,
      );
      if (g) {
        t.stat(
          "AIC: Weibull / lognormal (lower is better)",
          "AIC: Weibull / lognormal (thấp hơn là tốt hơn)",
          `${c(m.aic)} / ${c(g.aic)}`,
        );
        if (m.aic - g.aic > 2) {
          t.note(
            `A lognormal model fits better here (AIC lower by ${c(m.aic - g.aic)}): its B10 is ${c(g.lifeAt(0, 0.1).life)}. Choose the model from the failure mechanism, not from AIC alone.`,
            `Mô hình lognormal khớp tốt hơn (AIC thấp hơn ${c(m.aic - g.aic)}): B10 theo lognormal là ${c(g.lifeAt(0, 0.1).life)}. Hãy chọn mô hình theo cơ chế hỏng, không chỉ theo AIC.`,
          );
        }
      }
      const p = Number(String(t.v.at).replace(",", "."));
      if (String(t.v.at).trim() && p > 0) {
        t.stat(
          `Reliability R(${c(p)})`,
          `Độ tin cậy R(${c(p)})`,
          `${(Math.exp(-Math.pow(p / h.eta, h.beta)) * 100).toFixed(2)}%`,
        );
      }
      if (!a) {
        t.note(
          "No status column chosen: every row is counted as a failure. If some samples were still running, choose it.",
          "Chưa chọn cột trạng thái: mọi dòng được tính là đã hỏng. Nếu có mẫu chưa hỏng, hãy chọn cột này.",
        );
      }
      if (h.betaRange[1] < 1) {
        t.note(
          "β < 1: failure rate falls with time (early failures).",
          "β < 1: tỉ lệ hỏng giảm dần (hỏng sớm, nghi lỗi chế tạo/lắp ráp).",
        );
      } else if (h.betaRange[0] > 1) {
        t.note("β > 1: failure rate rises with time (wear-out).", "β > 1: tỉ lệ hỏng tăng dần (mòn, mỏi).");
      } else {
        t.note(
          "The interval for β includes 1: cannot tell early failure, random or wear-out apart.",
          "Khoảng tin cậy của β chứa 1: chưa đủ để phân biệt hỏng sớm, ngẫu nhiên hay mòn.",
        );
      }
      const f = (t) => Math.log(-Math.log(1 - t));
      let y = [0.01, 0.05, 0.1, 0.2, 0.3, 0.5, 0.632, 0.8, 0.9, 0.95, 0.99];
      const b = Math.min(0.01, h.points[0].F / 2);
      const v = [Math.min(h.life(b), h.points[0].t), Math.max(h.life(0.99), ...s)];
      const $ = Array.from(
        {
          length: 80,
        },
        (t, e) => v[0] * Math.pow(v[1] / v[0], e / 79),
      );
      const x = (f(0.99) - f(Math.min(b, 0.01))) / 13;
      let k = -Infinity;
      y = y.filter((t) => f(t) - k >= x && ((k = f(t)), true));
      const w = $.map((t) => Math.pow(t / h.eta, h.beta)).map(Math.log);
      const C = h.points.map((t) => t.t);
      const M = h.points.map((t) => f(t.F));
      const title = `Weibull: ${t.head[t.v.c]} (β = ${c(h.beta)}, η = ${c(h.eta)})`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: C,
            y: M,
            name: t.tr("Failures", "Mẫu hỏng"),
            text: h.points.map((t) => `${(t.F * 100).toFixed(1)}%`),
            hovertemplate: "%{x}: %{text}<extra></extra>",
          },
          {
            type: "scatter",
            mode: "lines",
            x: $,
            y: w,
            name: "Weibull",
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {
          xaxis: Object.assign(
            {
              type: "log",
            },
            d(v[0], v[1]),
          ),
          yaxis: {
            tickvals: y.map(f),
            ticktext: y.map((t) => +(t * 100).toFixed(1) + "%"),
          },
        },
        title,
        xTitle: t.head[t.v.c],
        yTitle: t.tr("Percent failed", "Phần trăm hỏng"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(C)}, ${r(M)}, "o")`,
          `ax.plot(${r($)}, ${r(w)}, color="red")`,
          'ax.set_xscale("log")',
          `ax.set_yticks(${r(y.map(f))}, ${r(y.map((t) => +(t * 100).toFixed(1) + "%"))})`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("demoplan", {
    group: "spc",
    name: [
      "Reliability test plan (pass/fail, up to k failures)",
      "Kế hoạch thử độ tin cậy (đạt/hỏng, cho phép tối đa k mẫu hỏng)",
    ],
    fn: "success run",
    noData: true,
    controls: [
      num("r", "Required reliability %", "Độ tin cậy yêu cầu %", 90),
      num("cl", "Confidence %", "Mức tin cậy %", 90),
      num("k", "Failures allowed", "Số mẫu được phép hỏng", 0),
      num("m", "Test time ÷ required life", "Thời gian thử ÷ tuổi thọ yêu cầu", 1),
      num("beta", "Weibull β (used when the ratio is not 1)", "Hệ số Weibull β (dùng khi tỉ số khác 1)", 2),
      text("n", "Result: samples tested (optional)", "Kết quả: số mẫu đã thử (tuỳ chọn)", ""),
      text("f", "Result: samples failed", "Kết quả: số mẫu hỏng", "0"),
      text(
        "have",
        "Samples available (optional): how long to test?",
        "Số mẫu đang có (tuỳ chọn): cần thử bao lâu?",
        "",
      ),
    ],
    draw(t) {
      const n = t.n("r") / 100;
      const a = t.n("cl") / 100;
      const i = t.n("k");
      const l = t.n("m");
      const s = t.n("beta");
      if (
        !(n > 0) ||
        !(n < 1) ||
        !(a > 0) ||
        !(a < 1) ||
        !Number.isInteger(i) ||
        !(i >= 0) ||
        !(i <= 100) ||
        !(l > 0) ||
        !(s > 0)
      ) {
        t.fail(
          "Reliability and confidence: between 0 and 100; failures: whole number 0–100; ratio and β: positive.",
          "Độ tin cậy, mức tin cậy: trong khoảng 0–100; số hỏng: số nguyên 0–100; tỉ số và β: số dương.",
        );
      }
      const o = Spc.demoSize(n, a, i, l, s);
      if (!o) {
        t.fail(
          "More than 10 million samples would be needed; raise the test time or lower the target.",
          "Cần hơn 10 triệu mẫu; hãy tăng thời gian thử hoặc giảm yêu cầu.",
        );
      }
      t.stat("Samples needed", "Số mẫu cần thử", String(o));
      t.stat(
        "Pass rule",
        "Điều kiện đạt",
        t.tr(`at most ${i} of ${o} fail`, `hỏng không quá ${i} trên ${o} mẫu`),
      );
      if (String(t.v.have).trim()) {
        const r = Number(t.v.have);
        if (!Number.isInteger(r) || !(r > i) || !(r <= 1000000)) {
          t.fail(
            "Samples available: a whole number larger than the failures allowed.",
            "Số mẫu đang có: số nguyên, lớn hơn số mẫu được phép hỏng.",
          );
        }
        const o = (Math.log(Spc.demoBound(r, i, a, 1, s)) / Math.log(n)) ** (1 / s);
        t.stat(
          `Test time needed with ${r} samples (÷ required life)`,
          `Thời gian thử cần có với ${r} mẫu (÷ tuổi thọ yêu cầu)`,
          `${t.fmt(o)}×`,
        );
        if (l === 1) {
          t.note(
            "Test time assumes Weibull life with the β you entered and a failure mode that does not change over the longer test.",
            "Thời gian thử dựa trên giả định Weibull với β bạn nhập và dạng hỏng không đổi khi thử lâu hơn.",
          );
        }
      }
      const h = Number(t.v.n);
      const c = Number(t.v.f);
      if (String(t.v.n).trim()) {
        if (
          !Number.isInteger(h) ||
          !(h > 0) ||
          !(h <= 1000000) ||
          !Number.isInteger(c) ||
          !(c >= 0) ||
          !(c <= h)
        ) {
          t.fail("Check samples tested and failed.", "Kiểm tra số mẫu đã thử và số mẫu hỏng.");
        }
        const i = Spc.demoBound(h, c, a, l, s);
        t.stat(
          "Reliability shown by this result (lower bound)",
          "Độ tin cậy chứng minh được (cận dưới)",
          `${(i * 100).toFixed(2)}%`,
        );
        t.stat(
          "Conclusion",
          "Kết luận",
          i >= n - 1e-12
            ? t.tr("Requirement met", "Đạt yêu cầu")
            : t.tr("Not yet demonstrated", "Chưa chứng minh được"),
        );
      }
      if (l !== 1) {
        t.note(
          "A ratio other than 1 assumes Weibull life with the β you entered; a wrong β gives a wrong sample size.",
          "Tỉ số khác 1 dựa trên giả định tuổi thọ theo Weibull với β bạn nhập; β sai thì cỡ mẫu sai.",
        );
      }
      const u = Array.from(
        {
          length: 41,
        },
        (t, e) => 0.5 + (e * (Math.max(3, l * 1.5) - 0.5)) / 40,
      );
      const m = [...new Set([0, i, i + 1, i + 2])].map((t) => ({
        a: t,
        y: u.map((i) => Spc.demoSize(n, a, t, i, s)),
      }));
      const title = `R ${t.n("r")}% · C ${t.n("cl")}%: n = ${o}`;
      return {
        traces: [
          ...m.map((e) => ({
            type: "scatter",
            mode: "lines",
            x: u,
            y: e.y,
            name: t.tr(`${e.a} failures`, `${e.a} mẫu hỏng`),
            line: {
              width: e.a === i ? 3 : 1,
            },
          })),
          {
            type: "scatter",
            mode: "markers",
            x: [l],
            y: [o],
            name: `n = ${o}`,
            marker: {
              size: 11,
              color: "#CF272D",
            },
          },
        ],
        layout: {
          yaxis: Object.assign(
            {
              type: "log",
            },
            d(Math.min(...m.flatMap((t) => t.y)), Math.max(...m.flatMap((t) => t.y))),
          ),
        },
        title,
        xTitle: t.tr("Test time ÷ required life", "Thời gian thử ÷ tuổi thọ yêu cầu"),
        yTitle: t.tr("Samples needed", "Số mẫu cần thử"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...m.map((t) => `ax.plot(${r(u)}, ${r(t.y)}, label="${t.a} failures")`),
          `ax.plot(${r([l])}, ${r([o])}, "ro")`,
          'ax.set_yscale("log")',
          "ax.legend()",
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("accfactor", {
    group: "spc",
    name: [
      "Acceleration factor calculator (Arrhenius / Peck / Coffin-Manson / power law)",
      "Tính hệ số gia tốc (Arrhenius / Peck / Coffin-Manson / luỹ thừa)",
    ],
    fn: "exp(Ea/k·(1/Tu − 1/Ts))",
    noData: true,
    controls: [
      sel("model", "Model", "Mô hình", [
        ["arr", "Arrhenius (temperature, °C)", "Arrhenius (nhiệt độ, °C)"],
        ["peck", "Peck (temperature °C and humidity %RH)", "Peck (nhiệt độ °C và độ ẩm %RH)"],
        ["cm", "Coffin-Manson (temperature swing ΔT)", "Coffin-Manson (biên độ nhiệt ΔT)"],
        ["pow", "Power law (load, voltage, vibration)", "Luỹ thừa (tải, điện áp, rung)"],
      ]),
      num("use", "Level in real use", "Mức khi dùng thật", 40),
      num("test", "Level in the test", "Mức khi thử", 85),
      num(
        "ea",
        "Activation energy Ea, eV (Arrhenius, Peck)",
        "Năng lượng hoạt hoá Ea, eV (Arrhenius, Peck)",
        0.7,
      ),
      num("n", "Exponent n (all but Arrhenius)", "Số mũ n (trừ Arrhenius)", 2.7),
      num("rhu", "Humidity in use, %RH (Peck)", "Độ ẩm khi dùng, %RH (Peck)", 60),
      num("rht", "Humidity in test, %RH (Peck)", "Độ ẩm khi thử, %RH (Peck)", 85),
      num("hours", "Test time (hours or cycles)", "Thời gian thử (giờ hoặc chu kỳ)", 1000),
    ],
    draw(t) {
      const n = t.v.model;
      const a = n === "arr" || n === "peck";
      const i = t.n("use");
      const l = t.n("test");
      const s = {
        ea: t.n("ea"),
        n: t.n("n"),
        rhUse: t.n("rhu"),
        rhTest: t.n("rht"),
      };
      const o = t.n("hours");
      if (
        i === null ||
        l === null ||
        !(o > 0) ||
        !(a ? i > -273.15 && l > -273.15 && s.ea > 0 : i > 0 && l > 0) ||
        (n !== "arr" && !(s.n > 0))
      ) {
        t.fail(
          "Check the levels, Ea, n and test time: Ea, n and time must be positive.",
          "Kiểm tra mức dùng, mức thử, Ea, n và thời gian: Ea, n và thời gian phải là số dương.",
        );
      }
      if (n === "peck" && (!(s.rhUse > 0) || !(s.rhUse <= 100) || !(s.rhTest > 0) || !(s.rhTest <= 100))) {
        t.fail("Humidity must be between 0 and 100 %RH.", "Độ ẩm phải trong khoảng 0–100 %RH.");
      }
      const h = Spc.accel(n, i, l, s);
      const c = t.fmt;
      if (!Number.isFinite(h) || !(h > 0)) {
        t.fail("The result is too large; check the inputs.", "Kết quả quá lớn; hãy kiểm tra số nhập.");
      }
      t.stat("Acceleration factor AF", "Hệ số gia tốc AF", c(h));
      t.stat(`${c(o)} in the test equals, in use`, `${c(o)} khi thử tương đương khi dùng`, c(o * h));
      if (a) {
        t.stat("If read as hours: years in use", "Nếu tính theo giờ: số năm khi dùng", c((o * h) / 8760));
      }
      if (h < 1) {
        t.note(
          "AF is below 1: the test is milder than real use.",
          "AF nhỏ hơn 1: điều kiện thử nhẹ hơn khi dùng thật.",
        );
      }
      if (a) {
        const a = Spc.accel(
          n,
          i,
          l,
          Object.assign({}, s, {
            ea: s.ea * 0.9,
          }),
        );
        const r = Spc.accel(
          n,
          i,
          l,
          Object.assign({}, s, {
            ea: s.ea * 1.1,
          }),
        );
        t.stat("AF if Ea is 10% lower / higher", "AF nếu Ea thấp hơn / cao hơn 10%", `${c(a)} / ${c(r)}`);
      }
      t.note(
        "Ea and n depend on the failure mechanism: take them from your own tests or a cited source. The default values are only examples. The factor holds only if the test causes the same failure as real use.",
        "Ea và n phụ thuộc cơ chế hỏng: hãy lấy từ thử nghiệm của bạn hoặc nguồn có trích dẫn. Giá trị điền sẵn chỉ là ví dụ. Hệ số chỉ đúng khi mẫu thử hỏng cùng cơ chế với khi dùng thật.",
      );
      const u = Math.min(i, l);
      const m = Math.max(i, l);
      const g = m + (m - u || Math.abs(u) * 0.2 || 1) * 0.25;
      const p = Array.from(
        {
          length: 60,
        },
        (t, e) => u + (e * (g - u)) / 59,
      );
      const f = p.map((t) => Spc.accel(n, i, t, s));
      const title = `${
        {
          arr: "Arrhenius",
          peck: "Peck",
          cm: "Coffin-Manson",
          pow: t.tr("Power law", "Luỹ thừa"),
        }[n]
      }: AF = ${c(h)}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x: p,
            y: f,
            name: "AF",
          },
          {
            type: "scatter",
            mode: "markers",
            x: [l],
            y: [h],
            name: t.tr("This test", "Phép thử này"),
            marker: {
              size: 11,
              color: "#CF272D",
            },
          },
        ],
        layout: {
          yaxis: Object.assign(
            {
              type: "log",
            },
            d(Math.min(...f), Math.max(...f)),
          ),
        },
        title,
        xTitle: a
          ? t.tr("Test temperature (°C)", "Nhiệt độ thử (°C)")
          : n === "cm"
            ? t.tr("Temperature swing in the test ΔT", "Biên độ nhiệt khi thử ΔT")
            : t.tr("Test level", "Mức thử"),
        yTitle: t.tr("Acceleration factor", "Hệ số gia tốc"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(p)}, ${r(f)})`,
          `ax.plot(${r([l])}, ${r([h])}, "ro")`,
          'ax.set_yscale("log")',
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("altplan", {
    group: "spc",
    name: [
      "Accelerated life test (Arrhenius / inverse power law)",
      "Thử tuổi thọ gia tốc (Arrhenius / luỹ thừa nghịch)",
    ],
    fn: "accelerated",
    controls: [
      col("c", "Life column (hours, cycles…)", "Cột tuổi thọ (giờ, chu kỳ…)"),
      col("x", "Stress column (temperature, load, voltage…)", "Cột ứng suất (nhiệt độ, tải, điện áp…)", {
        pick: 1,
      }),
      col(
        "s",
        "Status: 1 = failed, 0 = still running (optional)",
        "Trạng thái: 1 = đã hỏng, 0 = chưa hỏng (tuỳ chọn)",
        {
          pick: 2,
          optional: true,
        },
      ),
      sel("model", "Model", "Mô hình", [
        ["arr", "Arrhenius (temperature, °C)", "Arrhenius (nhiệt độ, °C)"],
        ["pow", "Inverse power law (load, voltage, pressure…)", "Luỹ thừa nghịch (tải, điện áp, áp suất…)"],
      ]),
      text("use", "Stress in real use", "Ứng suất khi sử dụng thật", ""),
      sel("dist", "Life distribution", "Phân bố tuổi thọ", [
        ["wbl", "Weibull", "Weibull"],
        ["ln", "Lognormal", "Lognormal"],
      ]),
    ],
    draw(t) {
      const n = t.num(t.v.c);
      const a = t.num(t.v.x);
      const i = Number(t.v.s) >= 0 && t.v.s !== t.v.c && t.v.s !== t.v.x;
      const l = i ? t.num(t.v.s) : null;
      if (t.v.x === t.v.c) {
        t.fail(
          "Life and stress must be two different columns.",
          "Cột tuổi thọ và cột ứng suất phải khác nhau.",
        );
      }
      const s = n.map((t, e) => t !== null && a[e] !== null && (!i || l[e] !== null));
      const o = n.filter((t, e) => s[e]);
      const h = a.filter((t, e) => s[e]);
      const c = i ? l.filter((t, e) => s[e]) : null;
      if (c && c.some((t) => t !== 0 && t !== 1)) {
        t.fail(
          "The status column may only hold 1 (failed) or 0 (still running).",
          "Cột trạng thái chỉ được chứa 1 (đã hỏng) hoặc 0 (chưa hỏng).",
        );
      }
      const u = c ? c.map((t) => t === 1) : o.map(() => true);
      const m = t.v.model !== "pow";
      const g = (t) => (m ? t > -273.15 : t > 0);
      const p = (t) => (m ? 11604.518 / (t + 273.15) : Math.log(t));
      if (!h.every(g)) {
        t.fail(
          m ? "Temperatures must be above −273.15 °C." : "Stress values must be positive.",
          m ? "Nhiệt độ phải lớn hơn −273,15 °C." : "Ứng suất phải là số dương.",
        );
      }
      const f = [...new Set(h)].sort((t, e) => t - e);
      if (f.length > 20) {
        t.fail(
          "Too many stress levels (more than 20); test a few fixed levels.",
          "Quá nhiều mức ứng suất (hơn 20); hãy thử ở vài mức cố định.",
        );
      }
      const y = t.v.dist === "ln";
      const b = y ? Spc.lognormal(o, u, h.map(p)) : Spc.alt(o, h.map(p), u);
      if (!b) {
        t.fail(
          "Needs positive life values, at least 3 failures and failures at 2 or more stress levels.",
          "Cần tuổi thọ dương, ít nhất 3 mẫu hỏng và có mẫu hỏng ở từ 2 mức ứng suất trở lên.",
        );
      }
      const v = t.fmt;
      const $ = (t, e) => `${v(t)}  (95%: ${v(e[0])} … ${v(e[1])})`;
      if (y) {
        t.stat("Common σ of ln(life)", "σ chung của ln(tuổi thọ)", $(b.sigma, b.sigmaRange));
      } else {
        t.stat("Common shape β", "Hệ số hình dạng β (chung)", $(b.beta, b.betaRange));
      }
      if (m) {
        t.stat("Activation energy Ea (eV)", "Năng lượng hoạt hoá Ea (eV)", $(b.slope, b.slopeRange));
      } else {
        t.stat(
          "Power exponent n (life ∝ 1/stressⁿ)",
          "Số mũ n (tuổi thọ ∝ 1/ứng suấtⁿ)",
          $(-b.slope, [-b.slopeRange[1], -b.slopeRange[0]]),
        );
      }
      const x = String(t.v.use).trim();
      const k = Number(x.replace(",", "."));
      if (!!x && (!Number.isFinite(k) || !g(k))) {
        t.fail("Check the use stress value.", "Kiểm tra lại ứng suất sử dụng.");
      }
      if (x) {
        const e = b.lifeAt(p(k), 0.1);
        const n = b.lifeAt(p(k), 0.5);
        t.stat(`B10 life at use ${v(k)}`, `Tuổi thọ B10 ở mức sử dụng ${v(k)}`, $(e.life, e.range));
        t.stat(`B50 life at use ${v(k)}`, `Tuổi thọ B50 ở mức sử dụng ${v(k)}`, $(n.life, n.range));
        const a = f[f.length - 1];
        t.stat(
          `Acceleration factor at ${v(a)}`,
          `Hệ số gia tốc ở mức ${v(a)}`,
          v(Math.exp(b.slope * (p(k) - p(a)))),
        );
        if (k < f[0]) {
          t.note(
            "The use stress is below every tested level: this is an extrapolation and assumes the same failure mechanism.",
            "Mức sử dụng thấp hơn mọi mức đã thử: đây là ngoại suy, giả định cơ chế hỏng không đổi.",
          );
        }
      } else {
        t.note(
          "Enter the stress in real use to get life there and the acceleration factor.",
          "Nhập ứng suất khi sử dụng thật để có tuổi thọ ở mức đó và hệ số gia tốc.",
        );
      }
      t.stat("N / failed / still running", "N / đã hỏng / chưa hỏng", `${b.n} / ${b.r} / ${b.n - b.r}`);
      if (!i) {
        t.note(
          "No status column chosen: every row is counted as a failure. If some samples were still running, choose it.",
          "Chưa chọn cột trạng thái: mọi dòng được tính là đã hỏng. Nếu có mẫu chưa hỏng, hãy chọn cột này.",
        );
      }
      const w = f.map((t) => {
        const n = o.filter((e, n) => h[n] === t);
        const a = u.filter((e, n) => h[n] === t);
        if (y) {
          const t = Spc.lognormal(n, a, null);
          return t && t.logLik;
        }
        const i = Spc.weibull(n, a);
        return (
          i &&
          n.reduce((t, e, n) => {
            const l = i.beta * Math.log(e / i.eta);
            return t + (a[n] ? Math.log(i.beta / e) + l : 0) - Math.exp(l);
          }, 0)
        );
      });
      const C = f.length * 2 - 3;
      if (w.every((t) => t !== null) && C > 0) {
        const n = Spc.chiSqTail((w.reduce((t, e) => t + e, 0) - b.logLik) * 2, C);
        t.stat(
          "Model fit, likelihood-ratio p",
          "Độ phù hợp mô hình, p (tỉ số hợp lý)",
          n < 0.001 ? "< 0.001" : n.toFixed(3),
        );
        if (n < 0.05) {
          t.note(
            "p < 0.05: a common shape with this stress model does not fit well. The failure mechanism may change between levels.",
            "p < 0,05: mô hình dùng chung hệ số hình dạng không khớp dữ liệu. Cơ chế hỏng có thể đã đổi giữa các mức.",
          );
        }
      }
      const M = x ? Math.min(k, f[0]) : f[0];
      const S = x ? Math.max(k, f[f.length - 1]) : f[f.length - 1];
      const T = Array.from(
        {
          length: 60,
        },
        (t, e) => (m ? M + (e * (S - M)) / 59 : M * Math.pow(S / M, e / 59)),
      );
      const L = (t) => T.map((e) => b.lifeAt(p(e), t).life);
      const A = h.filter((t, e) => u[e]);
      const N = o.filter((t, e) => u[e]);
      const R = h.filter((t, e) => !u[e]);
      const P = o.filter((t, e) => !u[e]);
      const q = [...o, ...L(0.1), ...L(0.5)];
      const title = `${m ? "Arrhenius" : t.tr("Inverse power law", "Luỹ thừa nghịch")}: ${t.head[t.v.c]} – ${t.head[t.v.x]}`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "markers",
            x: A,
            y: N,
            name: t.tr("Failures", "Mẫu hỏng"),
          },
          ...(P.length
            ? [
                {
                  type: "scatter",
                  mode: "markers",
                  x: R,
                  y: P,
                  name: t.tr("Still running", "Chưa hỏng"),
                  marker: {
                    symbol: "triangle-up-open",
                    size: 9,
                    color: "#666666",
                  },
                },
              ]
            : []),
          {
            type: "scatter",
            mode: "lines",
            x: T,
            y: L(0.5),
            name: "B50",
            line: {
              color: "#CF272D",
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: T,
            y: L(0.1),
            name: "B10",
            line: {
              color: "#F57000",
              dash: "dash",
            },
          },
        ],
        layout: {
          xaxis: m
            ? {}
            : Object.assign(
                {
                  type: "log",
                },
                d(M, S),
              ),
          yaxis: Object.assign(
            {
              type: "log",
            },
            d(Math.min(...q), Math.max(...q)),
          ),
        },
        title,
        xTitle: t.head[t.v.x],
        yTitle: t.head[t.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(A)}, ${r(N)}, "o")`,
          ...(P.length ? [`ax.plot(${r(R)}, ${r(P)}, "^", mfc="none")`] : []),
          `ax.plot(${r(T)}, ${r(L(0.5))}, label="B50")`,
          `ax.plot(${r(T)}, ${r(L(0.1))}, "--", label="B10")`,
          ...(m ? [] : ['ax.set_xscale("log")']),
          'ax.set_yscale("log")',
          "ax.legend()",
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("sprtplan", {
    group: "spc",
    name: [
      "Sequential probability ratio test, SPRT (pass/fail)",
      "Kiểm định tuần tự theo tỉ số xác suất, SPRT (đạt/hỏng)",
    ],
    fn: "sequential probability ratio test",
    noData: true,
    controls: [
      num("r0", "Good reliability % (should be accepted)", "Độ tin cậy tốt % (nên được chấp nhận)", 99),
      num("r1", "Poor reliability % (should be rejected)", "Độ tin cậy kém % (phải bị loại)", 90),
      num("a", "Producer's risk α %", "Rủi ro nhà sản xuất α %", 5),
      num("b", "Consumer's risk β %", "Rủi ro người tiêu dùng β %", 10),
      text(
        "seq",
        "Results in test order: 0 = pass, 1 = fail (e.g. 0 0 1 0)",
        "Kết quả theo thứ tự thử: 0 = đạt, 1 = hỏng (vd 0 0 1 0)",
        "",
      ),
    ],
    draw(t) {
      const n = t.n("r0") / 100;
      const a = t.n("r1") / 100;
      const i = t.n("a") / 100;
      const l = t.n("b") / 100;
      const s = Spc.sprt(1 - n, 1 - a, i, l);
      if (!s) {
        t.fail(
          "Needs 100 > good reliability > poor reliability > 0, and α, β between 0 and 50.",
          "Cần 100 > độ tin cậy tốt > độ tin cậy kém > 0; α, β trong khoảng 0–50.",
        );
      }
      if (s.firstAccept > 100000) {
        t.fail(
          "This plan needs over 100 000 samples; widen the gap between the two reliabilities.",
          "Phương án này cần hơn 100 000 mẫu; hãy nới khoảng cách giữa hai mức độ tin cậy.",
        );
      }
      const o = String(t.v.seq).trim();
      if (o && !/^[01\s,;]+$/.test(o)) {
        t.fail("Results may only hold 0 and 1.", "Kết quả chỉ được gồm 0 và 1.");
      }
      const h = (o.match(/[01]/g) || []).map(Number);
      const c = s.run(h);
      const u = t.fmt;
      const m = (t) => `${u(t)} + ${u(s.s)} × n`;
      t.stat("Accept if failures ≤", "Chấp nhận nếu số hỏng ≤", m(s.hAcc));
      t.stat("Reject if failures ≥", "Loại nếu số hỏng ≥", m(s.hRej));
      t.stat(
        "Earliest accept (no failures)",
        "Sớm nhất được chấp nhận (không hỏng)",
        t.tr(`${s.firstAccept} samples`, `${s.firstAccept} mẫu`),
      );
      const g = s.firstAccept <= 5000 ? s.exact(1 - n) : null;
      const p = g && s.exact(1 - a);
      if (g && p) {
        t.stat(
          "Average samples, good / poor product",
          "Số mẫu trung bình, hàng tốt / hàng kém",
          `${u(g.asn)} / ${u(p.asn)}`,
        );
        t.stat(
          "Actual risks α / β",
          "Rủi ro thực tế α / β",
          `${((1 - g.accept) * 100).toFixed(1)}% / ${(p.accept * 100).toFixed(1)}%`,
        );
      }
      const d = Spc.demoSize(a, 1 - l, 0, 1, 2);
      if (d) {
        t.stat(
          "For comparison: fixed zero-failure plan",
          "So sánh: phương án cỡ mẫu cố định, không hỏng",
          t.tr(`${d} samples`, `${d} mẫu`),
        );
      }
      if (h.length) {
        t.stat("Tested / failed", "Đã thử / hỏng", `${c.n} / ${c.d}`);
        t.stat(
          "Decision",
          "Quyết định",
          c.verdict === "accept"
            ? t.tr("ACCEPT, stop testing", "CHẤP NHẬN, dừng thử")
            : c.verdict === "reject"
              ? t.tr("REJECT, stop testing", "LOẠI, dừng thử")
              : t.tr("Continue testing", "Thử tiếp"),
        );
        if (c.n < h.length) {
          t.note(
            `The decision was reached at sample ${c.n}; later results are not counted.`,
            `Đã có quyết định ở mẫu thứ ${c.n}; các kết quả sau không tính.`,
          );
        }
      }
      t.note(
        "For pass/fail results of single samples (binomial). For tests judged by running time and failures (MTBF), use a time-based plan instead.",
        "Dành cho thử từng mẫu, kết quả đạt / hỏng (nhị thức). Thử theo giờ chạy và số lần hỏng (MTBF) thì cần phương án tính theo thời gian.",
      );
      t.note(
        "Wald limits give α and β approximately. This plan has no forced stop; cutting the test short changes both risks.",
        "Giới hạn Wald cho α, β gần đúng. Phương án này không có điểm cắt; tự dừng sớm sẽ làm đổi cả hai rủi ro.",
      );
      const f = [0, Math.max(Math.ceil(s.firstAccept * 1.6), c.n + 5, 10)];
      const y = f.map((t) => s.hAcc + s.s * t);
      const b = f.map((t) => s.hRej + s.s * t);
      const v = [0, ...c.path.map((t, e) => e + 1)];
      const $ = [0, ...c.path];
      const title = `SPRT: R ${t.n("r0")}% / ${t.n("r1")}%`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines",
            x: f,
            y: b,
            name: t.tr("Reject line", "Đường loại"),
            line: {
              color: "#CF272D",
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x: f,
            y,
            name: t.tr("Accept line", "Đường chấp nhận"),
            line: {
              color: "#15803D",
            },
          },
          {
            type: "scatter",
            mode: h.length ? "lines+markers" : "markers",
            x: v,
            y: $,
            name: t.tr("Your results", "Kết quả của bạn"),
            line: {
              color: "#2F6CB6",
              shape: "hv",
            },
          },
        ],
        layout: {
          yaxis: {
            range: [-0.5, Math.max(b[1], c.d) + 0.5],
          },
        },
        title,
        xTitle: t.tr("Samples tested", "Số mẫu đã thử"),
        yTitle: t.tr("Cumulative failures", "Số hỏng cộng dồn"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(f)}, ${r(b)}, "r")`,
          `ax.plot(${r(f)}, ${r(y)}, "g")`,
          `ax.step(${r(v)}, ${r($)}, where="post", marker="o")`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  const f = (t) => {
    const e = String(t).trim().replace(",", ".");
    if (e === "") {
      return null;
    } else {
      return Number(e);
    }
  };
  const y = (t) => {
    const e = t.reduce((t, e) => t + e, 0) / t.length;
    return {
      m: e,
      s: Math.sqrt(t.reduce((t, n) => t + (n - e) ** 2, 0) / (t.length - 1)),
    };
  };
  Extra.add("cmk", {
    group: "spc",
    name: ["Machine capability (Cm / Cmk)", "Năng lực máy (Cm / Cmk)"],
    fn: "cm cmk",
    controls: [
      col("c", "Measurement column (consecutive parts)", "Cột số đo (chi tiết làm liên tiếp)"),
      text("lsl", "LSL (may be empty)", "LSL (có thể để trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể để trống)", ""),
      num("need", "Required Cmk", "Cmk yêu cầu", 1.67),
    ],
    draw(t) {
      const n = t.num(t.v.c).filter((t) => t !== null);
      const a = f(t.v.lsl);
      const i = f(t.v.usl);
      const l = t.n("need");
      if (a === null && i === null) {
        t.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
      }
      if (
        (a !== null && !Number.isFinite(a)) ||
        (i !== null && !Number.isFinite(i)) ||
        (a !== null && i !== null && a >= i)
      ) {
        t.fail("Check the limits (LSL < USL).", "Kiểm tra lại giới hạn (LSL < USL).");
      }
      if (n.length < 10) {
        t.fail("Needs at least 10 values (50 is usual).", "Cần ít nhất 10 số đo (thường dùng 50).");
      }
      const { m: s, s: o } = y(n);
      if (!(o > 0)) {
        t.fail("All values are equal.", "Mọi số đo bằng nhau.");
      }
      const h = a !== null && i !== null ? (i - a) / (o * 6) : null;
      const c = Math.min(
        i === null ? Infinity : (i - s) / (o * 3),
        a === null ? Infinity : (s - a) / (o * 3),
      );
      const u = t.fmt;
      const m = Spc.cpkInterval(c, n.length);
      if (h !== null) {
        t.stat("Cm", "Cm", u(h));
      }
      t.stat("Cmk", "Cmk", `${u(c)}  (95%: ${u(m[0])} … ${u(m[1])})`);
      t.stat("Mean / standard deviation", "Trung bình / độ lệch chuẩn", `${u(s)} / ${u(o)}`);
      t.stat("N", "N", String(n.length));
      t.stat("Expected out of limits (ppm)", "Ngoài giới hạn dự kiến (ppm)", u(Spc.ppm(s, o, a, i)));
      t.stat(
        "Conclusion",
        "Kết luận",
        c >= l
          ? t.tr(`Cmk ≥ ${l}: machine capable`, `Cmk ≥ ${l}: máy đạt năng lực`)
          : t.tr(`Cmk < ${l}: not capable`, `Cmk < ${l}: chưa đạt`),
      );
      const g = Spc.coarse(n, a, i);
      if (g) {
        t.note(...g);
      }
      t.note(
        "Cm/Cmk is the usual factory name; ISO 22514-3 calls these indices Pm/Pmk.",
        "Cm/Cmk là tên quen dùng ở nhà máy; ISO 22514-3 gọi các chỉ số này là Pm/Pmk.",
      );
      if (n.length < 50) {
        t.note(
          "Fewer than 50 parts: the estimate is wide; see the interval.",
          "Dưới 50 chi tiết: ước lượng còn rộng, hãy xem khoảng tin cậy.",
        );
      }
      const p = Spc.andersonDarling(n);
      if (p && p.p < 0.05) {
        t.note(
          "The data do not look normal (Anderson-Darling p < 0.05); Cm/Cmk may mislead.",
          "Dữ liệu không giống phân bố chuẩn (Anderson-Darling p < 0,05); Cm/Cmk có thể sai lệch.",
        );
      }
      const d = n.slice(1).reduce((t, e, a) => t + Math.abs(e - n[a]), 0) / (n.length - 1);
      const b = n.filter(
        (t, e) => Math.abs(t - s) > (d * 3) / 1.128 || (e && Math.abs(t - n[e - 1]) > d * 3.267),
      ).length;
      if (b) {
        t.note(
          `${b} of ${n.length} points are outside the I-MR control limits (data taken in time order): the machine was not stable during the run. Find the cause before using Cm/Cmk.`,
          `${b} trên ${n.length} điểm nằm ngoài giới hạn kiểm soát I-MR (coi dữ liệu theo thứ tự thời gian): máy chưa ổn định trong lúc chạy mẫu. Tìm nguyên nhân trước khi dùng Cm/Cmk.`,
        );
      }
      const v = Math.min(s - o * 4, ...n, a === null ? s : a);
      const $ = Math.max(s + o * 4, ...n, i === null ? s : i);
      const x = Array.from(
        {
          length: 120,
        },
        (t, e) => v + (e * ($ - v)) / 119,
      );
      const k = x.map((t) => Math.exp(((t - s) / o) ** 2 * -0.5) / (o * Math.sqrt(Math.PI * 2)));
      const w = [
        ["LSL", a],
        ["USL", i],
      ].filter((t) => t[1] !== null);
      const title = `Cm/Cmk: ${t.head[t.v.c]}`;
      return {
        traces: [
          {
            type: "histogram",
            x: n,
            histnorm: "probability density",
            name: t.tr("Data", "Dữ liệu"),
            marker: {
              color: "#9AC8EC",
              line: {
                color: "#303030",
                width: 1,
              },
            },
          },
          {
            type: "scatter",
            mode: "lines",
            x,
            y: k,
            name: t.tr("Normal curve", "Đường chuẩn"),
            line: {
              color: "#CF272D",
            },
          },
        ],
        layout: {
          shapes: w.map((t) => ({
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
          annotations: w.map((t) => ({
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
        yTitle: t.tr("Density", "Mật độ"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(${r(n)}, bins="auto", density=True)`,
          `ax.plot(${r(x)}, ${r(k)}, color="red")`,
          ...w.map((t) => `ax.axvline(${t[1]}, color="red", ls="--")`),
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  Extra.add("gagetype1", {
    group: "spc",
    name: ["Gage study Type 1 (Cg / Cgk)", "Nghiên cứu thiết bị đo Type 1 (Cg / Cgk)"],
    fn: "cg cgk bias",
    controls: [
      col("c", "Repeated readings of one reference part", "Cột số đo lặp trên 1 mẫu chuẩn"),
      text("ref", "Reference value", "Giá trị chuẩn của mẫu", ""),
      text("tol", "Tolerance (USL − LSL)", "Dung sai (USL − LSL)", ""),
      num("k", "Part of tolerance used K %", "Phần dung sai dùng K %", 20),
      sel("sv", "Gage spread", "Độ rộng thiết bị", [
        ["6", "6 × s", "6 × s"],
        ["4", "4 × s", "4 × s"],
      ]),
      num("need", "Required Cg and Cgk", "Cg, Cgk yêu cầu", 1.33),
      text("res", "Gage resolution (optional)", "Độ phân giải thiết bị (tuỳ chọn)", ""),
    ],
    draw(e) {
      const n = e.num(e.v.c).filter((t) => t !== null);
      const a = f(e.v.ref);
      const i = f(e.v.tol);
      const l = e.n("k");
      const s = String(e.v.sv).trim() === "" ? 6 : Number(String(e.v.sv).replace(",", "."));
      const o = e.n("need");
      const h = f(e.v.res);
      if (!(s > 0)) {
        e.fail("The study variation multiplier must be positive.", "Hệ số độ phân tán phải là số dương.");
      }
      if (a === null || !Number.isFinite(a)) {
        e.fail("Enter the reference value of the master part.", "Hãy nhập giá trị chuẩn của mẫu.");
      }
      if (i === null || !(i > 0)) {
        e.fail("Enter the tolerance (a positive number).", "Hãy nhập dung sai (số dương).");
      }
      if (!(l > 0) || !(l <= 100)) {
        e.fail("K must be between 0 and 100.", "K phải trong khoảng 0–100.");
      }
      if (n.length < 10) {
        e.fail(
          "Needs at least 10 readings (25 to 50 is usual).",
          "Cần ít nhất 10 lần đo (thường 25 đến 50).",
        );
      }
      const { m: c, s: u } = y(n);
      if (!(u > 0)) {
        e.fail(
          "All readings are equal: the gage resolution is too coarse for this study.",
          "Mọi lần đo bằng nhau: độ phân giải thiết bị quá thô cho phép thử này.",
        );
      }
      const m = c - a;
      const g = ((l / 100) * i) / (s * u);
      const p = ((l / 200) * i - Math.abs(m)) / ((s / 2) * u);
      const d = Extra.stats.ttest1(n, a, "two", 0.95);
      const b = e.fmt;
      e.stat("Cg", "Cg", b(g));
      e.stat("Cgk", "Cgk", b(p));
      e.stat("Mean / standard deviation", "Trung bình / độ lệch chuẩn", `${b(c)} / ${b(u)}`);
      e.stat("Bias (mean − reference)", "Độ chệch (trung bình − chuẩn)", b(m));
      e.stat("t test of bias, p", "Kiểm định t độ chệch, p", d.p < 0.001 ? "< 0.001" : d.p.toFixed(3));
      e.stat(
        "%Var repeatability / with bias",
        "%Var lặp lại / gồm độ chệch",
        `${b(l / g)}% / ${p > 0 ? b(l / p) + "%" : "—"}`,
      );
      e.stat("N", "N", String(n.length));
      e.stat(
        "Conclusion",
        "Kết luận",
        g >= o && p >= o
          ? n.length < 25
            ? e.tr(
                "Preliminary: reaches the requirement, but too few readings",
                "Sơ bộ: đạt mức yêu cầu nhưng còn ít lần đo",
              )
            : e.tr("Gage capable", "Thiết bị đo đạt")
          : g >= o
            ? e.tr(
                "Spread is fine, bias too large: calibrate",
                "Độ lặp lại đạt, độ chệch lớn: cần hiệu chuẩn",
              )
            : e.tr("Gage not capable", "Thiết bị đo chưa đạt"),
      );
      if (h !== null && h > i * 0.05 * 1.000000001) {
        e.note("Resolution is coarser than 5% of the tolerance.", "Độ phân giải thô hơn 5% dung sai.");
      }
      if (n.length < 50) {
        e.note(
          `${n.length} readings: the usual Type 1 study has 50 readings of one reference part.`,
          `${n.length} lần đo: Type 1 thường đo 50 lần trên một mẫu chuẩn.`,
        );
      }
      const v = n.map((t, e) => e + 1);
      const $ = (t) => ({
        type: "scatter",
        mode: "lines",
        x: [1, n.length],
        y: [t, t],
      });
      const x = (l / 200) * i;
      const title = `Type 1: ${e.head[e.v.c]} (Cg = ${b(g)}, Cgk = ${b(p)})`;
      return {
        traces: [
          {
            type: "scatter",
            mode: "lines+markers",
            x: v,
            y: n,
            name: e.tr("Readings", "Số đo"),
          },
          Object.assign($(a), {
            name: e.tr("Reference", "Giá trị chuẩn"),
            line: {
              color: "#15803D",
            },
          }),
          Object.assign($(a + x), {
            name: e.tr(`Reference ± ${l / 2}% tolerance`, `Chuẩn ± ${l / 2}% dung sai`),
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          }),
          Object.assign($(a - x), {
            showlegend: false,
            line: {
              color: "#CF272D",
              dash: "dash",
            },
          }),
        ],
        title,
        xTitle: e.tr("Reading number", "Lần đo"),
        yTitle: e.head[e.v.c],
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(${r(v)}, ${r(n)}, "o-")`,
          `ax.axhline(${a}, color="#404040")`,
          `ax.axhline(${a + x}, color="#404040", ls="--")`,
          `ax.axhline(${a - x}, color="#404040", ls="--")`,
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
  const b = (t) => t.reduce((t, e) => t + e, 0) / t.length;
  function v(t, e) {
    const n = t.num(t.v.y);
    const a = e.map((e) => t.text(t.v[e]));
    const i = n.map((t, e) => t !== null && a.every((t) => t[e] !== ""));
    const l = n.filter((t, e) => i[e]);
    const s = a.map((t) => t.filter((t, e) => i[e]));
    if (l.length < 2) {
      t.fail("No complete rows.", "Không có dòng đủ dữ liệu.");
    }
    const levels = s.map((t) =>
      [...new Set(t)].sort((t, e) =>
        t.localeCompare(e, undefined, {
          numeric: true,
        }),
      ),
    );
    if (levels.some((t) => t.length < 2 || t.length > 12)) {
      t.fail("Each factor needs 2–12 levels.", "Mỗi yếu tố cần từ 2 đến 12 mức.");
    }
    levels.forEach((n, a) => {
      const i = n.map((t) => s[a].filter((e) => e === t).length);
      const l = n.filter((t, e) => i[e] === 1);
      if (l.length && Math.max(...i) >= 3) {
        t.note(
          `Factor "${t.head[t.v[e[a]]]}": level ${l.join(", ")} appears only once, check for a typing mistake.`,
          `Yếu tố "${t.head[t.v[e[a]]]}": mức ${l.join(", ")} chỉ xuất hiện 1 lần, kiểm tra có gõ nhầm không.`,
        );
      }
    });
    return {
      y: l,
      f: s,
      levels,
    };
  }
  const $ = (t, e, n, pick, optional) =>
    col(t, e, n, {
      pick,
      optional,
      any: true,
    });
  function x(e, n, a, i = 0.05) {
    const l = [...new Set(e)];
    const s = [...new Set(n)];
    const cells = new Map();
    a.forEach((t, a) => {
      const i = `${e[a]}\0${n[a]}`;
      if (!cells.has(i)) {
        cells.set(i, []);
      }
      cells.get(i).push(t);
    });
    const o = l.length;
    const h = s.length;
    const c = a.length / (o * h);
    if (
      o < 2 ||
      h < 2 ||
      !Number.isInteger(c) ||
      c < 2 ||
      cells.size !== o * h ||
      [...cells.values()].some((t) => t.length !== c)
    ) {
      return null;
    }
    const u = (t) => t.reduce((t, e) => t + e, 0) / t.length;
    const m = u(a);
    const g = l.map((t) => u(a.filter((n, a) => e[a] === t)));
    const p = s.map((t) => u(a.filter((e, a) => n[a] === t)));
    const d = h * c * g.reduce((t, e) => t + (e - m) ** 2, 0);
    const f = o * c * p.reduce((t, e) => t + (e - m) ** 2, 0);
    let y = 0;
    let b = 0;
    for (const t of cells.values()) {
      const e = u(t);
      y += c * (e - m) ** 2;
      b += t.reduce((t, n) => t + (n - e) ** 2, 0);
    }
    const v = Math.max(0, y - d - f);
    const msP = d / (o - 1);
    const msO = f / (h - 1);
    const msPO = v / ((o - 1) * (h - 1));
    const msE = b / (o * h * (c - 1));
    const C = (o - 1) * (h - 1);
    const M = o * h * (c - 1);
    const S = Extra.stats?.util?.fTail;
    const pInter = S && msE > 0 ? S(msPO / msE, C, M) : null;
    const pooled = pInter !== null && pInter > i;
    const A = pooled ? (v + b) / (C + M) : msE;
    const N = pooled ? A : msPO;
    const repeat = A;
    const inter = pooled ? 0 : Math.max(0, (msPO - msE) / c);
    const oper = Math.max(0, (msO - N) / (o * c));
    const part = Math.max(0, (msP - N) / (h * c));
    const reprod = oper + inter;
    const grr = repeat + reprod;
    return {
      pInter,
      pooled,
      p: o,
      o: h,
      r: c,
      P: l,
      O: s,
      cells,
      msP,
      msO,
      msPO,
      msE,
      repeat,
      reprod,
      inter,
      oper,
      part,
      grr,
      total: grr + part,
      ndc: grr > 0 ? Math.max(1, Math.floor(Math.sqrt(part / grr) * 1.41)) : null,
    };
  }
  Extra.add("maineffects", {
    group: "spc",
    name: ["Main effects plot (DOE)", "Biểu đồ hiệu ứng chính (DOE)"],
    fn: "main",
    controls: [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      $("a", "Factor A", "Yếu tố A", 0),
      $("b", "Factor B (optional)", "Yếu tố B (tuỳ chọn)", 1, true),
      $("c", "Factor C (optional)", "Yếu tố C (tuỳ chọn)", 2, true),
    ],
    draw(t) {
      const e = ["a", "b", "c"].filter((e) => t.v[e] >= 0);
      const n = v(t, e);
      const a = b(n.y);
      const i = e.length;
      const traces = [];
      const layout = {};
      const o = [`fig, axes = plt.subplots(1, ${i}, figsize=(${i * 4}, 5), sharey=True, squeeze=False)`];
      e.forEach((e, h) => {
        const c = n.levels[h].map((t) => b(n.y.filter((e, a) => n.f[h][a] === t)));
        const u = t.head[t.v[e]];
        const m = h ? String(h + 1) : "";
        traces.push({
          type: "scatter",
          mode: "lines+markers",
          x: n.levels[h].map(t.safe),
          y: c,
          xaxis: "x" + m,
          name: u,
          line: {
            color: "#2F6CB6",
          },
        });
        layout["xaxis" + m] = {
          domain: [h / i + 0.02, (h + 1) / i - 0.02],
          type: "category",
          title: {
            text: t.safe(u),
          },
          anchor: "y",
        };
        t.stat(`Effect range: ${u}`, `Độ chênh hiệu ứng: ${u}`, t.fmt(Math.max(...c) - Math.min(...c)));
        o.push(
          `axes[0][${h}].plot(${r(n.levels[h])}, ${r(c)}, "o-")`,
          `axes[0][${h}].axhline(${a}, color="gray", ls=":")`,
          `axes[0][${h}].set_xlabel(${r(u)})`,
        );
      });
      layout.shapes = [
        {
          type: "line",
          xref: "paper",
          x0: 0,
          x1: 1,
          y0: a,
          y1: a,
          line: {
            color: "#666666",
            dash: "dot",
            width: 1,
          },
        },
      ];
      t.note(
        "Means only; significance needs ANOVA.",
        "Chỉ là trung bình; muốn biết có ý nghĩa hay không phải làm ANOVA.",
      );
      return {
        traces,
        layout,
        legend: false,
        title: `Main effects: ${t.head[t.v.y]}`,
        yTitle: t.tr("Mean", "Trung bình"),
        py: o,
      };
    },
  });
  Extra.add("interaction", {
    group: "spc",
    name: ["Interaction plot (DOE)", "Biểu đồ tương tác (DOE)"],
    fn: "interaction",
    controls: [
      col("y", "Response column", "Cột đáp ứng", {
        pick: 2,
      }),
      $("a", "Factor on X axis", "Yếu tố trên trục X", 0),
      $("b", "Factor as lines", "Yếu tố tách đường", 1),
    ],
    draw(t) {
      const e = v(t, ["a", "b"]);
      const traces = e.levels[1].map((n) => ({
        type: "scatter",
        mode: "lines+markers",
        name: `${t.head[t.v.b]} = ${n}`,
        x: e.levels[0].map(t.safe),
        y: e.levels[0].map((t) => {
          const a = e.y.filter((a, i) => e.f[0][i] === t && e.f[1][i] === n);
          if (a.length) {
            return b(a);
          } else {
            return null;
          }
        }),
      }));
      t.note(
        "Lines that are not parallel suggest an interaction (confirm with ANOVA).",
        "Các đường không song song gợi ý có tương tác (xác nhận bằng ANOVA).",
      );
      return {
        traces,
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title: `Interaction: ${t.head[t.v.y]}`,
        xTitle: t.head[t.v.a],
        yTitle: t.tr("Mean", "Trung bình"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map((t) => `ax.plot(${r(t.x)}, ${r(t.y)}, "o-", label=${r(t.name)})`),
          "ax.legend()",
        ],
      };
    },
  });
  Extra.gage = x;
  Extra.add("gage", {
    group: "spc",
    name: ["Gage R&R (crossed, ANOVA)", "Gage R&R (chéo, ANOVA)"],
    fn: "gage / grr",
    controls: [
      col("part", "Part column", "Cột chi tiết", {
        pick: 0,
        any: true,
      }),
      col("op", "Operator column", "Cột người đo", {
        pick: 1,
        any: true,
      }),
      col("y", "Measurement column", "Cột giá trị đo", {
        pick: 2,
      }),
      num(
        "alpha",
        "Alpha to remove interaction (0.05 now; 0.25 in older books)",
        "Ngưỡng gộp tương tác (nay 0,05; sách cũ 0,25)",
        0.05,
      ),
      sel("design", "Study design", "Kiểu nghiên cứu", [
        ["crossed", "With operators (crossed)", "Có người đo (chéo)"],
        [
          "auto",
          "No operator effect (automatic gauge, Method 3)",
          "Không có người đo (máy đo tự động, phương pháp 3)",
        ],
      ]),
      text(
        "tol",
        "Tolerance USL − LSL (optional, gives %Tolerance)",
        "Dung sai USL − LSL (tuỳ chọn, để tính %Dung sai)",
        "",
      ),
    ],
    draw(t) {
      const e = t.n("alpha") ?? 0.05;
      if (!(e >= 0) || !(e <= 1)) {
        t.fail("Alpha must be between 0 and 1.", "Ngưỡng alpha phải từ 0 đến 1.");
      }
      const n = t.num(t.v.y);
      const a = n.map((t) => t !== null);
      const i = (t) => t.filter((t, e) => a[e]);
      const l = t.v.design === "auto";
      const s = String(t.v.tol ?? "").trim();
      const o = s === "" ? null : Number(s.replace(",", "."));
      if (o !== null && !(o > 0)) {
        t.fail(
          "Tolerance must be a number above 0 (or left empty).",
          "Dung sai phải là số lớn hơn 0 (hoặc để trống).",
        );
      }
      const h = l
        ? (function (t, e) {
            const n = [...new Set(t)];
            const cells = new Map();
            e.forEach((e, n) => {
              const i = t[n];
              if (!cells.has(i)) {
                cells.set(i, []);
              }
              cells.get(i).push(e);
            });
            const i = n.length;
            const l = e.length / i;
            if (i < 2 || !Number.isInteger(l) || l < 2 || [...cells.values()].some((t) => t.length !== l)) {
              return null;
            }
            const s = (t) => t.reduce((t, e) => t + e, 0) / t.length;
            const r = s(e);
            let o = 0;
            let h = 0;
            for (const t of cells.values()) {
              const e = s(t);
              o += l * (e - r) ** 2;
              h += t.reduce((t, n) => t + (n - e) ** 2, 0);
            }
            const repeat = h / (i * (l - 1));
            const part = Math.max(0, (o / (i - 1) - repeat) / l);
            return {
              single: true,
              p: i,
              o: 1,
              r: l,
              P: n,
              O: [""],
              cells,
              repeat,
              reprod: 0,
              part,
              grr: repeat,
              total: repeat + part,
              ndc: repeat > 0 ? Math.max(1, Math.floor(Math.sqrt(part / repeat) * 1.41)) : null,
            };
          })(i(t.text(t.v.part)), i(n))
        : x(i(t.text(t.v.part)), i(t.text(t.v.op)), i(n), e);
      if (!h && l) {
        t.fail(
          "Needs at least 2 parts, each measured the same number (≥ 2) of times.",
          "Cần ít nhất 2 chi tiết, mỗi chi tiết đo cùng số lần (≥ 2).",
        );
      }
      if (!h) {
        t.fail(
          "Needs a balanced study: at least 2 parts, 2 operators, and the same number (≥ 2) of repeats for every part × operator.",
          "Cần thiết kế cân bằng: ít nhất 2 chi tiết, 2 người đo, mỗi cặp chi tiết × người đo lặp cùng số lần (≥ 2).",
        );
      }
      const c = (t) => (h.total > 0 ? (Math.sqrt(t / h.total) * 100).toFixed(1) + "%" : "—");
      if (!l) {
        t.note(
          `Interaction pooling uses alpha = ${e}; some conventions use 0.25. This value changes whether the part × operator term is kept.`,
          `Gộp tương tác dùng alpha = ${String(e).replace(".", ",")}; một số quy ước dùng 0,25. Giá trị này ảnh hưởng việc giữ thành phần chi tiết × người đo.`,
        );
      }
      if (o !== null) {
        t.note(
          "%Tolerance uses a 6σ spread; older reports may use 5.15σ, which gives a smaller %. %StudyVar is the same either way.",
          "%Dung sai dùng độ trải 6σ; báo cáo cũ có thể dùng 5,15σ nên ra % nhỏ hơn. %StudyVar thì cách nào cũng như nhau.",
        );
      }
      for (const [e, n, a] of [
        ["Total Gage R&R", "Gage R&R tổng", h.grr],
        ["Repeatability", "Độ lặp lại", h.repeat],
        ["Reproducibility", "Độ tái lập", h.reprod],
        ["Part-to-part", "Giữa các chi tiết", h.part],
      ]) {
        t.stat(e + " (%StudyVar)", n + " (%StudyVar)", `${c(a)}  (σ = ${t.fmt(Math.sqrt(a))})`);
      }
      t.stat(
        "Distinct categories (ndc)",
        "Số nhóm phân biệt được (ndc)",
        h.ndc === null ? "—" : String(h.ndc),
      );
      if (o !== null) {
        for (const [e, n, a] of [
          ["Total Gage R&R", "Gage R&R tổng", h.grr],
          ["Repeatability", "Độ lặp lại", h.repeat],
          ["Reproducibility", "Độ tái lập", h.reprod],
        ]) {
          t.stat(
            e + " (%Tolerance, 6σ)",
            n + " (%Dung sai, 6σ)",
            ((Math.sqrt(a) * 600) / o).toFixed(2) + "%",
          );
        }
      }
      if (l) {
        t.note(
          "No operator effect: repeatability is the only gauge variation (one-way ANOVA by part). Common guide: under 10 % good, 10–30 % conditional, over 30 % not capable.",
          "Không xét người đo: biến động của thiết bị chỉ còn độ lặp lại (ANOVA một yếu tố theo chi tiết). Mốc thường dùng: dưới 10 % tốt, 10–30 % có điều kiện, trên 30 % không đạt.",
        );
      } else {
        t.note(
          h.pooled
            ? `Part × operator interaction p = ${h.pInter.toFixed(3)} > ${e}, so it is pooled into repeatability.`
            : "Part × operator interaction is kept in the model.",
          h.pooled
            ? `Tương tác chi tiết × người đo có p = ${h.pInter.toFixed(3)} > ${String(e).replace(".", ",")} nên được gộp vào độ lặp lại.`
            : "Tương tác chi tiết × người đo được giữ trong mô hình.",
        );
      }
      const traces = h.O.map((e) => ({
        type: "scatter",
        mode: "lines+markers",
        name: l ? t.tr("Average", "Trung bình") : String(e),
        x: h.P.map(t.safe),
        y: h.P.map((t) => {
          const n = h.cells.get(l ? t : `${t}\0${e}`);
          return n.reduce((t, e) => t + e, 0) / n.length;
        }),
      }));
      const title = `Gage R&R: ${t.head[t.v.y]}`;
      return {
        traces,
        layout: {
          xaxis: {
            type: "category",
          },
        },
        title,
        xTitle: t.head[t.v.part],
        yTitle: l
          ? t.tr("Average per part", "Trung bình mỗi chi tiết")
          : t.tr("Average by operator", "Trung bình theo người đo"),
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map((t) => `ax.plot(${r(t.x.map(String))}, ${r(t.y)}, "o-", label=${r(t.name)})`),
          "ax.legend()",
          `ax.set_title(${r(title)})`,
        ],
      };
    },
  });
})();
