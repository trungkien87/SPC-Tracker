/* Acceptance control chart and OEE report. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text, sel } = Extra;
  const o = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, limits, spec, span, places, two, rgba, sum, mean } = o;
  const { NAVY, BLUE, TEAL, GREY, OK: E, BAD, WARN, MUTED } = o.C;
  const P = Extra.py;
  const M = (t, n) => (String(t).length > n ? String(t).slice(0, n - 1) + "…" : String(t));
  const S = (t) => [...new Set(t)];
  const T = (t, n, e, h, a, i, o, l) => {
    e = n.actions(e, h("Suggested actions", "Đề xuất hành động"), a, i);
    e = n.sign(e, [h("Prepared", "Người lập"), h("Checked", "Kiểm tra"), h("Approved", "Phê duyệt")]);
    a.forEach((n, e) => t.stat(`Action ${e + 1}`, `Hành động ${e + 1}`, n));
    return n.done(e, o, l);
  };
  Extra.add("acceptchart", {
    group: "spc",
    name: [
      "Acceptance control chart (tool wear, batch shifts)",
      "Biểu đồ kiểm soát chấp nhận (dao mòn, đổi lô)",
    ],
    fn: "acceptance modified control chart tool wear drift",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thời gian)", {
        pick: 2,
      }),
      num("n", "Subgroup size", "Cỡ nhóm con", 5),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      num("p1", "Acceptable share out of spec, %", "Tỉ lệ lỗi chấp nhận được, %", 0.135),
      num("al", "False alarm risk, %", "Rủi ro báo nhầm, %", 5),
      ...HEAD,
      LANG,
    ],
    draw(e) {
      const h = speak(e);
      const a = limits(e);
      const i = Math.round(e.n("n"));
      const r = e.n("p1") / 100;
      const s = e.n("al") / 100;
      const f = e.num(e.v.c);
      const b = Array.from(
        {
          length: Math.floor(f.length / i),
        },
        (t, n) => f.slice(n * i, n * i + i),
      );
      const $ = b.filter((t) => t.every((t) => t !== null));
      const C = $.flat();
      const M = $.length;
      if (!(i >= 2) || !(i <= 25)) {
        e.fail("Subgroup size must be 2 to 25.", "Cỡ nhóm con từ 2 đến 25.");
      }
      if (!(r > 0) || !(r < 0.2) || !(s > 0) || !(s < 0.5)) {
        e.fail(
          "Acceptable share: above 0 and below 20%; risk: above 0 and below 50%.",
          "Tỉ lệ lỗi: trên 0 và dưới 20%; rủi ro: trên 0 và dưới 50%.",
        );
      }
      if (M < 5) {
        e.fail("Needs at least 5 subgroups.", "Cần ít nhất 5 nhóm.");
      }
      if (M < b.length) {
        e.note(
          b.length - M + " subgroup(s) with an empty cell were left out; the others keep their order.",
          `Đã bỏ ${b.length - M} nhóm có ô trống; các nhóm khác giữ nguyên thứ tự.`,
        );
      }
      const S = $.map(mean);
      const F = Spc.pooledSigma(C.slice(0, M * i), i);
      if (!(F > 0)) {
        e.fail("All values inside the subgroups are equal.", "Số đo trong từng nhóm bằng nhau hết.");
      }
      const D = -Spc.normInv(r);
      const N = -Spc.normInv(s);
      const q = F / Math.sqrt(i);
      const H = a.usl === null ? null : a.usl - D * F;
      const j = a.lsl === null ? null : a.lsl + D * F;
      if (H !== null && j !== null && H <= j) {
        e.fail(
          `This chart needs a small spread: 2 × ${D.toFixed(2)}σ = ${e.fmt(D * 2 * F)} is wider than the tolerance ${e.fmt(a.usl - a.lsl)}. Inspect 100%, reduce the spread, and use an X̄ chart meanwhile.`,
          `Biểu đồ này cần độ phân tán nhỏ: 2 × ${D.toFixed(2)}σ = ${e.fmt(D * 2 * F)} rộng hơn dung sai ${e.fmt(a.usl - a.lsl)}. Hãy kiểm 100%, giảm phân tán, và tạm dùng biểu đồ X̄.`,
        );
      }
      const R = H === null ? null : H + N * q;
      const B = j === null ? null : j - N * q;
      const L = mean(S);
      const Q = S.map((t, n) => ((R !== null && t > R) || (B !== null && t < B) ? n : -1)).filter(
        (t) => t >= 0,
      );
      const X = S.filter((t) => Math.abs(t - L) > q * 3).length;
      const G = S.map((t, n) => n + 1);
      const I = mean(G);
      const K = sum(G.map((t) => (t - I) ** 2));
      const U = sum(G.map((t, n) => (t - I) * (S[n] - L))) / K;
      const z = Math.sqrt(sum(G.map((t, n) => (S[n] - L - U * (t - I)) ** 2)) / (M - 2));
      const Y = Math.abs(U) / (z / Math.sqrt(K));
      const V = Extra.stats.util.tail(Y, (n) => Extra.stats.util.tCdf(n, M - 2), "two");
      const W = V < 0.01;
      const J = U > 0 ? H : j;
      const Z = W && J !== null ? (J - (L + U * (M - I))) / U : null;
      const _ = $.map((t) => o.sd(t));
      const tt = Spc.c4(i);
      const nt = tt * F;
      const et = F * 3 * Math.sqrt(1 - tt * tt);
      const ht = _.map((t, n) => (t > nt + et ? n : -1)).filter((t) => t >= 0);
      const at = places(C);
      const it = (t, n = at + 1) => t.toFixed(n);
      const level = Q.length ? "bad" : ht.length || (Z !== null && Z < 5) ? "warn" : "ok";
      const lt = sheet(e, 1300);
      let rt = lt.header(
        e.title || h("ACCEPTANCE CONTROL CHART", "BIỂU ĐỒ KIỂM SOÁT CHẤP NHẬN"),
        `${M} ${h("subgroups", "nhóm")} × ${i} · ${h("the mean may move as long as few parts are out of spec", "trung bình được phép dời, miễn là ít hàng ngoài giới hạn")}`,
        {
          level,
          text: Q.length
            ? h("ADJUST NOW", "CẦN CHỈNH NGAY")
            : level === "warn"
              ? h("PREPARE TO ADJUST", "CHUẨN BỊ CHỈNH")
              : h("KEEP RUNNING", "CHẠY TIẾP"),
        },
        [
          [h("Part", "Chi tiết"), e.v.part],
          [h("Characteristic", "Đặc tính"), e.head[e.v.c]],
          [h("Specification", "Giới hạn kỹ thuật"), spec(a)],
          [
            h("Acceptance limits (mean)", "Giới hạn chấp nhận (trung bình)"),
            `${B === null ? "" : it(B)} … ${R === null ? "" : it(R)}`,
          ],
          [h("Machine / line", "Máy / dây chuyền"), e.v.mc],
          [h("Measuring device", "Thiết bị đo"), e.v.gauge],
          [h("Prepared by", "Người lập"), e.v.who],
          [h("Report date", "Ngày lập"), today()],
        ],
      );
      rt = lt.tiles(rt, [
        [
          h("Beyond acceptance limits", "Vượt giới hạn chấp nhận"),
          String(Q.length),
          `/ ${M} ${h("subgroups", "nhóm")}`,
          Q.length ? "bad" : "ok",
        ],
        [
          h("Drift per subgroup", "Trôi mỗi nhóm"),
          W ? `${U > 0 ? "+" : ""}${U.toFixed(at + 2)}` : h("none", "không rõ"),
          "p " + (V < 0.001 ? "< 0.001" : "= " + V.toFixed(3)),
          W ? "warn" : "ok",
        ],
        [
          h("Subgroups left", "Còn chạy được"),
          Z === null ? "—" : Z <= 0 ? "0" : "≈ " + Math.floor(Z),
          Z === null
            ? h("no clear drift", "không thấy trôi")
            : h("subgroups until adjustment", "nhóm nữa thì phải chỉnh"),
          Z === null ? "" : Z < 5 ? "warn" : "ok",
        ],
        [h("Spread inside subgroups", "Phân tán trong nhóm"), it(F, at + 2), "σ", ""],
        [
          h("An X̄ chart would alarm", "Biểu đồ X̄ thường sẽ báo"),
          String(X),
          h("subgroups (±3σ of the mean)", "nhóm (±3σ của trung bình)"),
          "",
        ],
      ]);
      const st = a.lsl !== null && a.usl !== null;
      const ct = (st ? a.usl - a.lsl : Math.abs((a.usl ?? a.lsl) - L) * 2) / F;
      const gt = X > 0 || W;
      const mt = ct >= 10;
      const ut = ct < 6;
      const pt = ut ? "all" : gt ? (mt && !ht.length ? "here" : "fix") : "xbar";
      rt = o.conclude(
        lt,
        rt,
        h,
        pt === "here" ? "ok" : "warn",
        pt === "all"
          ? h(
              `Spread too large (room of only ${ct.toFixed(1)}σ): no control chart protects the customer here. Inspect 100% and reduce the spread first.`,
              `Phân tán quá lớn (chỉ còn ${ct.toFixed(1)}σ): không biểu đồ nào bảo vệ được khách hàng. Kiểm 100% và giảm phân tán trước.`,
            )
          : pt === "xbar"
            ? h(
                "The mean does not move more than chance: use the normal X̄ chart, it sees a change sooner and keeps the process on target.",
                "Trung bình không dời quá mức ngẫu nhiên: nên dùng biểu đồ X̄ thường, vì báo thay đổi sớm hơn và giữ quá trình đúng tâm.",
              )
            : pt === "here"
              ? h(
                  "This chart fits: the mean moves, and the spread is small and stable against the tolerance.",
                  "Dùng biểu đồ này là hợp: trung bình có dời, còn phân tán nhỏ và ổn định so với dung sai.",
                )
              : mt
                ? h(
                    "The mean moves but the spread is not stable: find that cause before relying on this chart.",
                    "Trung bình có dời nhưng phân tán chưa ổn định: tìm nguyên nhân đó trước khi dựa vào biểu đồ này.",
                  )
                : h(
                    `The mean moves and the room is only ${ct.toFixed(1)}σ (10σ is usual): keep the X̄ chart, remove the cause of the shifts or reduce the spread.`,
                    `Trung bình có dời mà khoảng trống chỉ ${ct.toFixed(1)}σ (thường cần 10σ): giữ biểu đồ X̄, loại nguyên nhân làm dời hoặc giảm phân tán.`,
                  ),
      );
      rt = o.trust(lt, rt, h, h("Is this the right chart?", "Dùng biểu đồ này có hợp không?"), [
        [
          h("Spread against the tolerance", "Phân tán so với dung sai"),
          `${st ? h("tolerance", "dung sai") : h("2 × distance to the limit", "2 × khoảng cách tới giới hạn")} = ${ct.toFixed(1)}σ`,
          h("10σ or more", "từ 10σ"),
          mt ? o.judge("ok", h("met", "đạt")) : o.judge(ut ? "bad" : "warn", h("too large", "quá lớn")),
        ],
        [
          h("The mean really moves", "Trung bình có dời thật"),
          `${X} / ${M} ${h("outside ±3σ", "nhóm ngoài ±3σ")}${W ? h(", steady drift", ", trôi dần") : ""}`,
          h("yes; if not, X̄ is better", "có; nếu không thì X̄ tốt hơn"),
          gt ? o.judge("ok", h("yes", "có")) : o.judge("warn", h("no", "không")),
        ],
        [
          h("Spread is stable", "Phân tán ổn định"),
          ht.length
            ? `${ht.length} ${h("subgroup(s) too wide", "nhóm phân tán lớn")}`
            : h("no signal", "không có bất thường"),
          h("no subgroup above the limit", "không nhóm nào vượt giới hạn"),
          ht.length ? o.judge("warn", h("unstable", "chưa ổn")) : o.judge("ok", h("met", "đạt")),
        ],
      ]);
      e.stat(
        "Recommended chart",
        "Biểu đồ nên dùng",
        {
          all: h("100% inspection", "kiểm 100%"),
          xbar: h("normal X̄ chart", "X̄ thường"),
          here: h("acceptance chart", "biểu đồ chấp nhận"),
          fix: h("X̄ chart, reduce shifts or spread", "X̄ thường, giảm dời hoặc giảm phân tán"),
        }[pt],
      );
      lt.panel(
        0.016,
        0.984,
        rt,
        rt + 320,
        h("Subgroup means", "Trung bình từng nhóm"),
        h("green zone = run without adjusting", "vùng xanh = chạy, không cần chỉnh"),
      );
      const dt = Z !== null && Z > 0 ? Math.min(Math.ceil(Z) + 1, M) : 0;
      const range = span(S, a, 0.1);
      const bt = lt.axis(
        0.085,
        0.972,
        rt + 36,
        rt + 292,
        {
          range: [0, M + dt + 1],
          nticks: 12,
        },
        {
          range,
          nticks: 8,
          tickformat: `.${at}f`,
        },
      );
      lt.area(bt, 0, 1, j ?? range[0], H ?? range[1], "rgba(21,128,61,0.08)", {
        px: true,
      });
      [
        [B, "bottom"],
        [R, "top"],
      ].forEach(([t, n]) => {
        if (t !== null) {
          lt.seg(bt, 0, 1, t, t, WARN, {
            px: true,
            dash: "dash",
          });
          lt.mark(bt, 0, t, h("acceptance limit ", "giới hạn chấp nhận ") + it(t), {
            px: true,
            at: "left",
            v: n,
            color: WARN,
            dx: 4,
          });
        }
      });
      o.specLines(lt, bt, a, "y");
      if (W) {
        lt.put(bt, {
          type: "scatter",
          mode: "lines",
          x: [1, M + dt],
          y: [L + U * (1 - I), L + U * (M + dt - I)],
          line: {
            color: GREY,
            width: 1.6,
            dash: "dot",
          },
          hoverinfo: "skip",
        });
      }
      lt.put(bt, {
        type: "scatter",
        mode: "lines+markers",
        x: G,
        y: S,
        line: {
          color: BLUE,
          width: 1.5,
        },
        marker: {
          size: 7,
          color: S.map((t, n) => (Q.includes(n) ? BAD : BLUE)),
        },
      });
      rt += 332;
      lt.panel(
        0.016,
        0.984,
        rt,
        rt + 170,
        h("Spread inside each subgroup (s)", "Phân tán trong từng nhóm (s)"),
        h("must stay stable, the limits depend on it", "phải ổn định, vì giới hạn tính từ số này"),
      );
      const kt = lt.axis(
        0.085,
        0.972,
        rt + 34,
        rt + 142,
        {
          range: [0, M + dt + 1],
          nticks: 12,
        },
        {
          rangemode: "tozero",
          nticks: 4,
          tickformat: `.${at + 1}f`,
        },
      );
      lt.put(kt, {
        type: "scatter",
        mode: "lines+markers",
        x: G,
        y: _,
        line: {
          color: TEAL,
          width: 1.4,
        },
        marker: {
          size: 6,
          color: _.map((t, n) => (ht.includes(n) ? BAD : TEAL)),
        },
      });
      lt.seg(kt, 0, 1, nt, nt, E, {
        px: true,
      });
      lt.seg(kt, 0, 1, nt + et, nt + et, BAD, {
        px: true,
        dash: "dash",
      });
      rt += 182;
      const yt = [];
      if (Q.length) {
        yt.push(
          h(
            `Subgroup ${Q.slice(0, 6)
              .map((t) => "#" + (t + 1))
              .join(
                ", ",
              )} beyond the acceptance limits: adjust the machine and sort the parts made since the last good subgroup.`,
            `Nhóm ${Q.slice(0, 6)
              .map((t) => "#" + (t + 1))
              .join(", ")} vượt giới hạn chấp nhận: chỉnh máy và lọc hàng làm từ nhóm đạt gần nhất.`,
          ),
        );
      }
      if (Z !== null && Z > 0) {
        yt.push(
          h(
            `At the present wear, adjust or change the tool within about ${Math.floor(Z)} more subgroups. Start value after adjustment: near ${it(U > 0 ? (j ?? L) : (H ?? L))} to use the whole zone.`,
            `Với tốc độ mòn hiện tại, chỉnh hoặc thay dao trong khoảng ${Math.floor(Z)} nhóm nữa. Sau khi chỉnh, đặt gần ${it(U > 0 ? (j ?? L) : (H ?? L))} để dùng hết vùng cho phép.`,
          ),
        );
      }
      if (ht.length) {
        yt.push(
          h(
            `Subgroup ${ht
              .slice(0, 6)
              .map((t) => "#" + (t + 1))
              .join(
                ", ",
              )}: spread jumped. Check clamping and material; the limits are not valid while the spread is unstable.`,
            `Nhóm ${ht
              .slice(0, 6)
              .map((t) => "#" + (t + 1))
              .join(
                ", ",
              )}: phân tán tăng vọt. Kiểm kẹp phôi và vật liệu; giới hạn không còn đúng khi phân tán chưa ổn định.`,
          ),
        );
      }
      if (X && !Q.length && pt === "here") {
        yt.push(
          h(
            `A normal X̄ chart would stop the machine ${X} times here although few parts are at risk: agree with quality on using this chart for this characteristic.`,
            `Biểu đồ X̄ thường sẽ bắt dừng máy ${X} lần dù rất ít hàng có nguy cơ: thống nhất với bộ phận chất lượng về việc dùng biểu đồ này cho đặc tính này.`,
          ),
        );
      }
      if (!yt.length) {
        yt.push(h("Keep running without adjustment.", "Chạy tiếp, không cần chỉnh."));
      }
      e.stat("σ within", "σ trong nhóm", F.toPrecision(5));
      e.stat(
        "Acceptable process levels",
        "Mức trung bình chấp nhận được",
        `${j === null ? "—" : it(j)} … ${H === null ? "—" : it(H)}`,
      );
      e.stat(
        "Acceptance control limits",
        "Giới hạn kiểm soát chấp nhận",
        `${B === null ? "—" : it(B, at + 2)} … ${R === null ? "—" : it(R, at + 2)}`,
      );
      e.stat("Drift per subgroup", "Trôi mỗi nhóm", U.toPrecision(4));
      e.note(
        "Use only when the spread inside subgroups is small and stable and the drift has a known cause (tool wear, batch). It does not aim at the target value.",
        "Chỉ dùng khi phân tán trong nhóm nhỏ, ổn định và biết rõ vì sao trung bình trôi (dao mòn, đổi lô). Biểu đồ này không giữ quá trình ở đúng tâm.",
      );
      return T(e, lt, rt, h, yt, level, h("Acceptance control chart", "Biểu đồ kiểm soát chấp nhận"), [
        `m = ${P(S)}`,
        'fig, ax = plt.subplots(figsize=(10, 5)); ax.plot(range(1, len(m) + 1), m, "o-")',
        ...[B, R].filter((t) => t !== null).map((t) => `ax.axhline(${t}, color="orange", ls="--")`),
        ...[a.lsl, a.usl].filter((t) => t !== null).map((t) => `ax.axhline(${t}, color="red")`),
      ]);
    },
  });
  Extra.add("oee", {
    group: "spc",
    name: ["OEE report: time loss breakdown", "Báo cáo OEE: phân tích tổn thất thời gian"],
    fn: "oee overall equipment effectiveness availability performance quality loss",
    controls: [
      col("g", "Machine / line column, optional", "Cột máy / dây chuyền, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      col("d", "Date / shift column, optional", "Cột ngày / ca, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      col("p", "Planned time (min)", "Cột thời gian kế hoạch (phút)", {
        quiet: true,
        pick: 0,
      }),
      col("s", "Downtime (min)", "Cột thời gian dừng (phút)", {
        quiet: true,
        pick: 1,
      }),
      col("i", "Ideal cycle time (s per part)", "Cột chu kỳ chuẩn (giây / chi tiết)", {
        quiet: true,
        pick: 2,
      }),
      col("t", "Parts made", "Cột tổng sản lượng", {
        quiet: true,
        pick: 3,
      }),
      col("k", "Good parts", "Cột hàng đạt", {
        quiet: true,
        pick: 4,
      }),
      col(
        "w",
        "Reworked parts, optional (not counted as good)",
        "Cột hàng làm lại, tuỳ chọn (không tính vào hàng đạt)",
        {
          optional: true,
          quiet: true,
        },
      ),
      col(
        "h1",
        "First column of downtime by cause (min), optional",
        "Cột đầu của các cột dừng theo nguyên nhân (phút), tuỳ chọn",
        {
          optional: true,
          quiet: true,
        },
      ),
      col(
        "h2",
        "Last column of downtime by cause, optional",
        "Cột cuối của các cột dừng theo nguyên nhân, tuỳ chọn",
        {
          optional: true,
          quiet: true,
        },
      ),
      num("need", "OEE target, %", "OEE mục tiêu, %", 85),
      HEAD.find((t) => t.id === "who"),
      LANG,
    ],
    draw(t) {
      const n = speak(t);
      const e = t.n("need");
      const h = ["p", "s", "i", "t", "k"];
      const a = h.map((n) => t.num(t.v[n]));
      const i = t.v.g >= 0 ? t.text(t.v.g) : null;
      const o = t.v.d >= 0 ? t.text(t.v.d) : null;
      const r = t.v.w >= 0;
      const s = r ? t.num(t.v.w) : null;
      if (r && h.some((n) => t.v[n] === t.v.w)) {
        t.fail(
          "The rework column must differ from the other columns.",
          "Cột hàng làm lại phải khác các cột kia.",
        );
      }
      if (new Set(h.map((n) => t.v[n])).size < 5) {
        t.fail("Choose five different number columns.", "Hãy chọn năm cột số khác nhau.");
      }
      if (!(e > 0) || !(e <= 100)) {
        t.fail("The target must be between 0 and 100.", "Mục tiêu phải trong khoảng 0–100.");
      }
      const m = a[0]
        .map((t, e) => ({
          row: e + 1,
          g: i ? i[e] : n("All", "Toàn bộ"),
          d: o ? o[e] : "#" + (e + 1),
          p: a[0][e],
          s: a[1][e],
          i: a[2][e],
          t: a[3][e],
          k: a[4][e],
          w: (s && s[e]) || 0,
        }))
        .filter((t) => h.every((n) => t[n] !== null));
      if (!m.length) {
        t.fail("No complete rows.", "Không có dòng đủ dữ liệu.");
      }
      const u = m.find(
        (t) => !(t.p > 0) || t.s < 0 || t.s > t.p || !(t.i > 0) || t.t < 0 || t.k < 0 || t.k > t.t,
      );
      if (u) {
        t.fail(
          `Data row ${u.row}: check downtime ≤ planned time, good ≤ made, cycle time above 0.`,
          `Dòng dữ liệu ${u.row}: kiểm lại dừng ≤ kế hoạch, hàng đạt ≤ tổng, chu kỳ lớn hơn 0.`,
        );
      }
      const p = m.find((t) => t.w < 0 || t.k + t.w > t.t);
      if (p) {
        t.fail(
          `Data row ${p.row}: good + reworked is more than made. Count as good only the parts that were right the first time.`,
          `Dòng dữ liệu ${p.row}: hàng đạt + làm lại nhiều hơn tổng. Cột hàng đạt chỉ tính hàng đạt ngay lần đầu.`,
        );
      }
      const d = (t) => {
        const n = sum(t.map((t) => t.p));
        const run = n - sum(t.map((t) => t.s));
        const net = sum(t.map((t) => t.i * t.t)) / 60;
        const good = sum(t.map((t) => t.i * t.k)) / 60;
        return {
          p: n,
          run,
          net,
          good,
          redo: sum(t.map((t) => t.i * t.w)) / 60,
          A: run / n,
          P: run > 0 ? net / run : 0,
          Q: net > 0 ? good / net : 0,
          O: good / n,
        };
      };
      const f = d(m);
      const y = S(m.map((t) => t.g))
        .map((t) =>
          Object.assign(
            {
              n: t,
            },
            d(m.filter((n) => n.g === t)),
          ),
        )
        .sort((t, n) => t.O - n.O);
      const v = S(m.map((t) => t.d)).map((t) =>
        Object.assign(
          {
            n: t,
          },
          d(m.filter((n) => n.d === t)),
        ),
      );
      const C = (t) => (t * 100).toFixed(1) + "%";
      const F = m.filter((t) => (t.i * t.t) / 60 > (t.p - t.s) * 1.001);
      const D = [
        [n("Downtime", "Dừng máy"), f.p - f.run],
        [n("Slow running and short stops", "Chạy chậm, dừng vặt"), f.run - f.net],
        ...(r
          ? [
              [n("Scrap", "Phế phẩm"), f.net - f.good - f.redo],
              [n("Rework", "Hàng làm lại"), f.redo],
            ]
          : [[n("Scrap and rework", "Hàng lỗi, làm lại"), f.net - f.good]]),
      ];
      const N = D.reduce((t, n) => (n[1] > t[1] ? n : t));
      const q = f.O * 100;
      const level = F.length ? "warn" : q >= e ? "ok" : q >= e * 0.85 ? "warn" : "bad";
      const j = sheet(t, 1300);
      const R = "right";
      const B = (t) => (t / 60).toFixed(1);
      if (y.length > 12) {
        t.fail("At most 12 machines.", "Tối đa 12 máy.");
      }
      if (v.length > 100) {
        t.fail("At most 100 dates / shifts.", "Tối đa 100 ngày / ca.");
      }
      let L = null;
      if (t.v.h1 >= 0 || t.v.h2 >= 0) {
        const e = t.v.h1 >= 0 ? t.v.h1 : t.v.h2;
        const a = t.v.h2 >= 0 ? t.v.h2 : e;
        const i = Array.from(
          {
            length: Math.abs(a - e) + 1,
          },
          (t, n) => Math.min(e, a) + n,
        );
        if (i.some((n) => h.some((e) => t.v[e] === n) || n === t.v.g || n === t.v.d)) {
          t.fail(
            "The cause columns must stand together and not include the other chosen columns.",
            "Các cột nguyên nhân phải nằm liền nhau và không gồm cột đã chọn ở trên.",
          );
        }
        if (i.length > 20) {
          t.fail("At most 20 causes.", "Tối đa 20 nguyên nhân.");
        }
        const o = i.map((n) => t.num(n));
        m.forEach((n) => {
          const e = o.map((t) => t[n.row - 1] || 0);
          const h = sum(e);
          if (e.some((t) => t < 0) || h > n.s + Math.max(0.5, n.s * 0.01)) {
            t.fail(
              `Data row ${n.row}: downtime by cause adds up to ${+h.toFixed(2)} min, but the downtime column says ${n.s}.`,
              `Dòng dữ liệu ${n.row}: các nguyên nhân cộng lại ${+h.toFixed(2)} phút, nhưng cột thời gian dừng ghi ${n.s}.`,
            );
          }
        });
        L = i
          .map((n, e) => ({
            n: t.head[n],
            t: sum(m.map((t) => o[e][t.row - 1] || 0)),
          }))
          .filter((t) => t.t > 0)
          .sort((t, n) => n.t - t.t);
        const l = f.p - f.run - sum(L.map((t) => t.t));
        if (l > Math.max(0.5, (f.p - f.run) * 0.01)) {
          L.push({
            n: n("Not recorded", "Chưa ghi nguyên nhân"),
            t: l,
            blank: true,
          });
        }
        if (!L.length) {
          L = null;
        }
      }
      let Q = j.header(
        t.title || n("OEE REPORT", "BÁO CÁO OEE"),
        `${y.length} ${n("machine(s)", "máy")} · ${v.length} ${n("period(s)", "kỳ")} · ${B(f.p)} ${n("planned hours", "giờ kế hoạch")}`,
        {
          level,
          text: F.length ? n("CHECK DATA", "KIỂM DỮ LIỆU") : `OEE ${q.toFixed(1)}%`,
        },
        [
          [n("Target", "Mục tiêu"), `OEE ≥ ${e}%`],
          [n("Period", "Thời gian"), `${v[0].n} → ${v[v.length - 1].n}`],
          [n("Prepared by", "Người lập"), t.v.who],
          [n("Report date", "Ngày lập"), today()],
        ],
      );
      Q = j.tiles(Q, [
        ["OEE", C(f.O), `${n("target", "mục tiêu")} ${e}%`, q >= e ? "ok" : "bad"],
        [n("Availability", "Sẵn sàng (A)"), C(f.A), n("running / planned", "chạy / kế hoạch"), ""],
        [
          n("Performance", "Hiệu suất (P)"),
          C(f.P),
          n("ideal time / running", "giờ chuẩn / giờ chạy"),
          F.length ? "warn" : "",
        ],
        [n("Quality", "Chất lượng (Q)"), C(f.Q), n("good / made", "hàng đạt / tổng"), ""],
        [n("Biggest loss", "Mất nhiều nhất"), `${B(N[1])} h`, N[0], "warn"],
      ]);
      j.panel(
        0.016,
        0.555,
        Q,
        Q + 280,
        n("Where the planned hours go", "Giờ kế hoạch đi đâu"),
        n("hours", "giờ"),
      );
      const X = j.axis(
        0.07,
        0.545,
        Q + 40,
        Q + 236,
        {
          range: [-0.6, 0.6 + (r ? 5 : 4)],
          tickvals: r ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4],
          ticktext: [
            n("Planned", "Kế hoạch"),
            n("Down", "Dừng"),
            n("Slow", "Chạy chậm"),
            ...(r ? [n("Scrap", "Phế phẩm"), n("Rework", "Làm lại")] : [n("Defects", "Hàng lỗi")]),
            n("Useful", "Hữu ích"),
          ],
        },
        {
          rangemode: "tozero",
          nticks: 6,
        },
      );
      const G = [
        [0, f.p, NAVY],
        [f.run, f.p, BAD],
        [Math.min(f.net, f.run), Math.max(f.net, f.run), WARN],
        ...(r
          ? [
              [f.good + f.redo, f.net, "#80529A"],
              [f.good, f.good + f.redo, "#12687A"],
            ]
          : [[f.good, f.net, "#80529A"]]),
        [0, f.good, E],
      ];
      G.forEach(([t, n, color], h) => {
        j.put(X, {
          type: "bar",
          x: [h],
          y: [(n - t) / 60],
          base: [t / 60],
          width: 0.62,
          marker: {
            color: rgba(color, 0.85),
          },
          hovertemplate: "%{y:.1f}<extra></extra>",
        });
        j.mark(
          X,
          h,
          n / 60,
          `${h && h < G.length - 1 ? "−" : ""}${B(n - t)} (${(((n - t) * 100) / f.p).toFixed(0)}%)`,
          {
            v: "bottom",
            color,
          },
        );
      });
      [f.p, f.run, f.net, ...(r ? [f.good + f.redo] : []), f.good].forEach((t, n) =>
        j.seg(X, n + 0.31, n + 0.69, t / 60, t / 60, GREY, {
          width: 1,
        }),
      );
      j.panel(
        0.567,
        0.984,
        Q,
        Q + 280,
        y.length > 1
          ? n("By machine, lowest first", "Theo máy, thấp nhất ở trên")
          : n("Factors", "Ba yếu tố"),
      );
      const I =
        y.length > 1
          ? y.map((t) => [t.n, t.O * 100])
          : [
              ["A", f.A * 100],
              ["P", f.P * 100],
              ["Q", f.Q * 100],
            ];
      const K = j.axis(
        0.665,
        0.955,
        Q + 40,
        Q + 252,
        {
          range: [0, 118],
          tickvals: [0, 25, 50, 75, 100],
          ticksuffix: "%",
        },
        {
          range: [I.length - 0.4, -0.6],
          tickvals: I.map((t, n) => n),
          ticktext: I.map((n) => t.safe(M(n[0], 12))),
          showgrid: false,
        },
      );
      j.put(K, {
        type: "bar",
        orientation: "h",
        x: I.map((t) => t[1]),
        y: I.map((t, n) => n),
        width: 0.6,
        marker: {
          color: I.map((t) => rgba(y.length < 2 ? BLUE : t[1] >= e ? E : t[1] >= e * 0.85 ? WARN : BAD, 0.8)),
        },
      });
      I.forEach((t, n) =>
        j.mark(
          K,
          t[1],
          n,
          t[1].toFixed(1) + "%",
          t[1] > 20
            ? {
                at: "right",
                dx: -6,
                color: "#fff",
              }
            : {
                at: "left",
                dx: 5,
              },
        ),
      );
      if (y.length > 1) {
        j.seg(K, e, e, 0, 1, NAVY, {
          py: true,
          dash: "dash",
        });
      }
      Q += 292;
      if (L) {
        const e = L.slice(0, 10);
        const h = sum(L.map((t) => t.t));
        const a = 62 + e.length * 26;
        j.panel(
          0.016,
          0.984,
          Q,
          Q + a,
          n("Downtime by cause", "Dừng máy theo nguyên nhân"),
          n("minutes, share, running total", "phút, tỉ trọng, cộng dồn"),
        );
        const i = j.axis(
          0.24,
          0.8,
          Q + 36,
          Q + a - 12,
          {
            range: [0, Math.max(...e.map((t) => t.t)) * 1.02],
            showticklabels: false,
          },
          {
            range: [e.length - 0.4, -0.6],
            tickvals: e.map((t, n) => n),
            ticktext: e.map((n) => t.safe(M(n.n, 28))),
            showgrid: false,
          },
        );
        j.put(i, {
          type: "bar",
          orientation: "h",
          x: e.map((t) => t.t),
          y: e.map((t, n) => n),
          width: 0.64,
          marker: {
            color: e.map((t, n) => rgba(t.blank ? GREY : n ? WARN : BAD, 0.8)),
          },
        });
        let o = 0;
        e.forEach((t, e) => {
          o += t.t;
          j.mark(
            i,
            1,
            e,
            `${t.t.toFixed(0)} ${n("min", "phút")} · ${((t.t * 100) / h).toFixed(0)}% · ${((o * 100) / h).toFixed(0)}%`,
            {
              px: true,
              at: "left",
              dx: 8,
            },
          );
        });
        Q += a + 12;
      }
      if (v.length > 1) {
        j.panel(0.016, 0.984, Q, Q + 220, n("OEE over time", "OEE theo thời gian"), "OEE · A · P · Q");
        const h = Math.ceil(v.length / 12);
        const a = j.axis(
          0.07,
          0.972,
          Q + 36,
          Q + 192,
          {
            range: [-0.5, v.length - 0.5],
            tickvals: v.map((t, n) => n).filter((t) => t % h === 0),
            ticktext: v.filter((t, n) => n % h === 0).map((n) => t.safe(M(n.n, 10))),
            tickangle: 0,
          },
          {
            range: [
              Math.max(0, Math.min(...v.map((t) => t.O)) * 100 - 12),
              Math.max(105, Math.max(...v.map((t) => t.P)) * 100 + 3),
            ],
            ticksuffix: "%",
            nticks: 6,
          },
        );
        [
          ["A", "#7B9FC3"],
          ["P", "#DCB87A"],
          ["Q", "#83B77E"],
        ].forEach(([t, color]) =>
          j.put(a, {
            type: "scatter",
            mode: "lines",
            x: v.map((t, n) => n),
            y: v.map((n) => n[t] * 100),
            line: {
              color,
              width: 1.6,
            },
          }),
        );
        j.put(a, {
          type: "scatter",
          mode: "lines+markers",
          x: v.map((t, n) => n),
          y: v.map((t) => t.O * 100),
          line: {
            color: NAVY,
            width: 2.2,
          },
          marker: {
            size: 7,
            color: v.map((t) => (t.O * 100 >= e ? E : BAD)),
          },
        });
        j.seg(a, 0, 1, e, e, E, {
          px: true,
          dash: "dash",
        });
        const i = [
          ["A", "#2F6CB6"],
          ["P", "#B88513"],
          ["Q", "#54954F"],
          ["O", NAVY],
        ]
          .map(([t, n]) => ({
            q: t,
            c: n,
            v: v[v.length - 1][t] * 100,
          }))
          .sort((t, n) => t.v - n.v);
        const o =
          (14 / 156) *
          (Math.max(105, Math.max(...v.map((t) => t.P)) * 100 + 3) -
            Math.max(0, Math.min(...v.map((t) => t.O)) * 100 - 12));
        i.forEach((t, n) => {
          t.y = n ? Math.max(t.v, i[n - 1].y + o) : t.v;
        });
        i.forEach(({ q: t, c: color, y: e }) =>
          j.mark(a, v.length - 1, e, t === "O" ? "OEE" : t, {
            at: "left",
            dx: 6,
            color,
          }),
        );
        Q += 232;
      }
      Q = j.table(
        Q,
        [
          [n("Machine", "Máy"), 0.026],
          [n("Planned h", "Giờ kế hoạch"), 0.34, R],
          ["A", 0.46, R],
          ["P", 0.57, R],
          ["Q", 0.68, R],
          ["OEE", 0.8, R],
          [n("Lost hours", "Giờ mất"), 0.974, R],
        ],
        [
          ...y,
          ...(y.length > 1
            ? [
                Object.assign(
                  {
                    n: n("Total", "Cộng"),
                  },
                  f,
                ),
              ]
            : []),
        ].map((t) => [
          [M(t.n, 24), null, true],
          B(t.p),
          C(t.A),
          C(t.P),
          C(t.Q),
          [C(t.O), t.O * 100 >= e ? E : BAD, true],
          B(t.p - t.good),
        ]),
      );
      const U = [];
      if (F.length) {
        U.push(
          n(
            `${F.length} row(s) made parts faster than the ideal cycle time allows (first: data row ${F[0].row}). The cycle time or the downtime is wrong; correct it before using this OEE.`,
            `${F.length} dòng làm nhanh hơn chu kỳ chuẩn cho phép (đầu tiên: dòng ${F[0].row}). Chu kỳ chuẩn hoặc giờ dừng ghi sai; sửa lại trước khi dùng OEE này.`,
          ),
        );
      }
      if (L && L[0]) {
        const t = L.find((t) => !t.blank);
        const e = L.find((t) => t.blank);
        const h = sum(L.map((t) => t.t));
        if (t) {
          U.push(
            n(
              `"${t.n}" causes ${((t.t * 100) / h).toFixed(0)}% of the downtime (${t.t.toFixed(0)} min). Removing it would lift availability from ${C(f.A)} to ${C((f.run + t.t) / f.p)}.`,
              `"${t.n}" gây ${((t.t * 100) / h).toFixed(0)}% thời gian dừng (${t.t.toFixed(0)} phút). Loại được nó thì độ sẵn sàng từ ${C(f.A)} lên ${C((f.run + t.t) / f.p)}.`,
            ),
          );
        }
        if (e && e.t > h * 0.2) {
          U.push(
            n(
              `${((e.t * 100) / h).toFixed(0)}% of the downtime has no cause written down: record it first.`,
              `${((e.t * 100) / h).toFixed(0)}% thời gian dừng chưa ghi nguyên nhân: ghi đủ trước đã.`,
            ),
          );
        }
      }
      if (!L || N !== D[0]) {
        U.push(
          N === D[0]
            ? n(
                `Downtime costs ${B(N[1])} h: list the stops by cause, start with change-over and the longest breakdown.`,
                `Dừng máy mất ${B(N[1])} giờ: liệt kê lần dừng theo nguyên nhân, bắt đầu từ đổi mã và lần hỏng lâu nhất.`,
              )
            : N === D[1]
              ? n(
                  `Slow running costs ${B(N[1])} h: measure the real cycle time and record stops shorter than 5 minutes.`,
                  `Chạy chậm mất ${B(N[1])} giờ: đo lại chu kỳ thật và ghi cả những lần dừng dưới 5 phút.`,
                )
              : N === D[3]
                ? n(
                    `Rework costs ${B(N[1])} h of machine time, before the time spent on the rework itself: fix its first cause.`,
                    `Hàng làm lại mất ${B(N[1])} giờ máy, chưa kể giờ ngồi sửa: xử lý nguyên nhân gây làm lại nhiều nhất.`,
                  )
                : n(
                    `Defects cost ${B(N[1])} h: make a Pareto of defect types.`,
                    `Hàng lỗi mất ${B(N[1])} giờ: làm Pareto theo loại lỗi.`,
                  ),
        );
      }
      if (y.length > 1 && y[0].O * 100 < e) {
        const t = y[0];
        const e = [
          ["A", t.A, n("availability", "sẵn sàng")],
          ["P", t.P, n("performance", "hiệu suất")],
          ["Q", t.Q, n("quality", "chất lượng")],
        ].sort((t, n) => t[1] - n[1])[0];
        U.push(
          n(
            `${t.n} is lowest (${C(t.O)}), held back by ${e[2]} ${C(e[1])}. Compare it with ${y[y.length - 1].n} (${C(y[y.length - 1].O)}).`,
            `${t.n} thấp nhất (${C(t.O)}), kéo xuống bởi yếu tố ${e[2]} ${C(e[1])}. So với ${y[y.length - 1].n} (${C(y[y.length - 1].O)}).`,
          ),
        );
      }
      if (q < e && !F.length) {
        U.push(
          n(
            `Halving the biggest loss alone would bring OEE from ${C(f.O)} to about ${(q + q * (N === D[0] ? (f.p - f.run) / 2 / f.run : N === D[1] ? (f.run - f.net) / 2 / f.net : (f.net - f.good) / 2 / f.good)).toFixed(1)}%.`,
            `Chỉ cần giảm một nửa khoản mất lớn nhất, OEE sẽ từ ${C(f.O)} lên khoảng ${(q + q * (N === D[0] ? (f.p - f.run) / 2 / f.run : N === D[1] ? (f.run - f.net) / 2 / f.net : (f.net - f.good) / 2 / f.good)).toFixed(1)}%.`,
          ),
        );
      }
      if (r) {
        const n = sum(m.map((t) => t.w));
        const e = sum(m.map((t) => t.t));
        const h = sum(m.map((t) => t.k));
        const a = (t) => `${+t.toFixed(3)} (${e > 0 ? ((t * 100) / e).toFixed(2) : "0.00"}%)`;
        t.stat(
          "Good first time / reworked / scrapped",
          "Đạt lần đầu / làm lại / phế phẩm",
          `${a(h)} / ${a(n)} / ${a(e - h - n)}`,
        );
        t.note(
          "Reworked parts count as a quality loss even when they are sold later: OEE measures parts that were right the first time.",
          "Hàng làm lại vẫn tính là mất chất lượng dù sau đó bán được: OEE chỉ tính hàng đạt ngay lần đầu.",
        );
      }
      t.stat("A / P / Q", "A / P / Q", `${C(f.A)} / ${C(f.P)} / ${C(f.Q)}`);
      t.stat("OEE", "OEE", (f.O * 100).toFixed(3) + "%");
      t.note(
        "Planned time = shift time minus breaks and planned maintenance. Use the same rule for every machine, or OEE cannot be compared.",
        "Giờ kế hoạch = giờ ca trừ nghỉ và bảo trì có kế hoạch. Mọi máy phải tính cùng một cách thì OEE mới so được.",
      );
      t.note(
        "Totals are weighted by time, not the average of the daily percentages. OEE of different products or lines is not directly comparable.",
        "Số tổng tính theo thời gian, không phải trung bình các tỉ lệ từng ngày. Không so trực tiếp OEE giữa các sản phẩm hoặc dây chuyền khác nhau.",
      );
      return T(t, j, Q, n, U, level, "OEE", [
        `names, o = ${P(y.map((t) => t.n))}, ${P(y.map((t) => t.O * 100))}`,
        `fig, ax = plt.subplots(figsize=(8, 5)); ax.barh(names, o); ax.axvline(${e}, color="green", ls="--")`,
      ]);
    },
  });
})();
