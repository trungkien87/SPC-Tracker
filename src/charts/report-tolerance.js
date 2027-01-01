/* One-page reports: guard band, tolerance stack-up. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text, sel } = Extra;
  const h = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, limits, spec, span, places, two, rgba, sum } = h;
  const { NAVY, BLUE, GREY, OK: x, BAD, WARN, MUTED } = h.C;
  const T = Extra.py;
  const U = (t, n) => (String(t).length > n ? String(t).slice(0, n - 1) + "…" : String(t));
  const M = (t) => (t >= 0.1 ? (t * 100).toFixed(1) : t >= 0.0001 ? (t * 100).toFixed(2) : "< 0.01") + "%";
  const A = (t, n, e, a, i, l, h, o) => {
    e = n.actions(e, a("Suggested actions", "Đề xuất hành động"), i, l);
    e = n.sign(e, [a("Prepared", "Người lập"), a("Checked", "Kiểm tra"), a("Approved", "Phê duyệt")]);
    i.forEach((n, e) => t.stat(`Action ${e + 1}`, `Hành động ${e + 1}`, n));
    return n.done(e, h, o);
  };
  Extra.add("guardband", {
    group: "spc",
    name: [
      "Conformity decision with measurement uncertainty (guard band)",
      "Kết luận đạt / không đạt theo độ không đảm bảo đo (vùng bảo vệ)",
    ],
    fn: "guard band conformity uncertainty decision rule",
    controls: [
      col("c", "Measurement column", "Cột số đo", {
        pick: 1,
      }),
      col("n", "Part name column, optional", "Cột tên chi tiết, tuỳ chọn", {
        optional: true,
        any: true,
        id_ok: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      text("U", "Expanded uncertainty U (k = 2)", "Độ không đảm bảo đo mở rộng U (k = 2)", ""),
      sel("r", "Guard band", "Vùng bảo vệ", [
        ["1", "w = U: wrong acceptance at most 2.3%", "w = U: nhận nhầm tối đa 2,3%"],
        ["0.8224", "w = 0.82 U: wrong acceptance at most 5%", "w = 0,82 U: nhận nhầm tối đa 5%"],
        ["0", "none (simple acceptance): up to 50%", "không có (so thẳng với giới hạn): tới 50%"],
      ]),
      ...HEAD.filter((t) => t.id !== "mc"),
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const a = limits(t);
      const i = t.n("U");
      const l = Number(t.v.r);
      const s = t.num(t.v.c);
      const c = t.v.n >= 0 ? t.text(t.v.n) : null;
      const f = s
        .map((t, n) => ({
          v: t,
          n: (c && c[n]) || "#" + (n + 1),
        }))
        .filter((t) => t.v !== null);
      if (!(i > 0)) {
        t.fail(
          "Enter the expanded uncertainty U (k = 2), a positive number.",
          "Hãy nhập độ không đảm bảo đo mở rộng U (k = 2), số dương.",
        );
      }
      if (!f.length || f.length > 500) {
        t.fail("Needs 1 to 500 values.", "Cần 1 đến 500 số đo.");
      }
      const k = i / 2;
      const b = l === 1 ? Spc.normCdf(-2) : l > 0 ? 0.05 : null;
      const v = a.lsl !== null && a.usl !== null ? a.usl - a.lsl : null;
      const $ = (t) => Spc.normCdf(-t / k) + Spc.normCdf((t - v) / k);
      let w = l * i;
      if (b !== null && v !== null && w * 2 < v && $(w) > b * 1.005) {
        if ($(v / 2) > b) {
          t.fail(
            `U is too large for this tolerance: even a part measured exactly in the middle has a ${($(v / 2) * 100).toFixed(1)}% chance of being out. Use a better device.`,
            `U quá lớn so với dung sai: chi tiết đo đúng giữa vẫn có ${($(v / 2) * 100).toFixed(1)}% khả năng nằm ngoài. Cần thiết bị tốt hơn.`,
          );
        }
        let n = w;
        let e = v / 2;
        for (let t = 0; t < 60; t++) {
          const t = (n + e) / 2;
          if ($(t) > b) {
            n = t;
          } else {
            e = t;
          }
        }
        w = e;
        t.note(
          `Both limits are close to each other, so their risks add up: the guard band was widened from ${t.fmt(l * i)} to ${t.fmt(w)} to keep the chosen risk.`,
          `Hai giới hạn gần nhau nên rủi ro hai phía cộng lại: vùng bảo vệ được nới từ ${t.fmt(l * i)} lên ${t.fmt(w)} để giữ đúng mức rủi ro đã chọn.`,
        );
      }
      const S = a.lsl === null ? null : a.lsl + w;
      const E = a.usl === null ? null : a.usl - w;
      if (S !== null && E !== null && S >= E) {
        t.fail(
          `U is too large: nothing is left of the tolerance after the guard bands (2w = ${t.fmt(w * 2)}, tolerance = ${t.fmt(a.usl - a.lsl)}). Use a better device.`,
          `U quá lớn: trừ vùng bảo vệ thì không còn dung sai (2w = ${t.fmt(w * 2)}, dung sai = ${t.fmt(a.usl - a.lsl)}). Cần thiết bị tốt hơn.`,
        );
      }
      f.forEach((t) => {
        t.p =
          (a.lsl === null ? 0 : Spc.normCdf((a.lsl - t.v) / k)) +
          (a.usl === null ? 0 : Spc.normCdf((t.v - a.usl) / k));
        const e = Math.min(a.lsl === null ? Infinity : t.v - a.lsl, a.usl === null ? Infinity : a.usl - t.v);
        const i = Math.max(1, Math.abs(t.v)) * 1e-9;
        t.z = e >= w - i ? 0 : e >= -i ? 1 : e > -w + i ? 2 : 3;
        t.e = e;
      });
      const K = f.filter((t) => t.z === 0);
      const N = f.filter((t) => t.z === 1 || t.z === 2);
      const R = f.filter((t) => t.z === 3);
      const L = Math.max(places(f.map((t) => t.v)), places([i]));
      const F = (t, n = L) => t.toFixed(n);
      const D = a.lsl !== null && a.usl !== null ? a.usl - a.lsl : null;
      const level = R.length ? "bad" : N.length ? "warn" : "ok";
      const O = K.reduce((t, n) => Math.max(t, n.p), 0);
      const P = sheet(t, 1300);
      const q = "right";
      let z = P.header(
        t.title || e("CONFORMITY REPORT", "BÁO CÁO KẾT LUẬN ĐẠT / KHÔNG ĐẠT"),
        `${e("with measurement uncertainty", "có tính sai số đo")} · U = ${t.v.U} (k = 2) · w = ${F(w, L + 1)} · ${e("normal errors assumed", "giả định sai số phân bố chuẩn")}`,
        {
          level,
          text: R.length
            ? e(`${R.length} REJECT`, `${R.length} KHÔNG ĐẠT`)
            : N.length
              ? e(`${N.length} UNCERTAIN`, `${N.length} CHƯA CHẮC`)
              : e("ALL ACCEPTED", "ĐẠT TẤT CẢ"),
        },
        [
          [e("Part", "Chi tiết"), t.v.part],
          [e("Characteristic", "Đặc tính"), t.head[t.v.c]],
          [e("Specification", "Giới hạn kỹ thuật"), spec(a)],
          [
            e("Acceptance limits", "Giới hạn chấp nhận"),
            S === null
              ? `≤ ${F(E, L + 1)}`
              : E === null
                ? `≥ ${F(S, L + 1)}`
                : `${F(S, L + 1)} … ${F(E, L + 1)}`,
          ],
          [e("Measuring device", "Thiết bị đo"), t.v.gauge],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      z = P.tiles(z, [
        [
          e("Accepted", "Đạt"),
          `${K.length} / ${f.length}`,
          e("inside the acceptance limits", "trong giới hạn chấp nhận"),
          "ok",
        ],
        [
          e("Uncertain", "Chưa chắc"),
          String(N.length),
          e("within w of a limit", "cách giới hạn dưới w"),
          N.length ? "warn" : "ok",
        ],
        [
          e("Rejected", "Không đạt"),
          String(R.length),
          e("outside beyond doubt", "chắc chắn ngoài giới hạn"),
          R.length ? "bad" : "ok",
        ],
        [
          e("Highest risk accepted", "Rủi ro nhận nhầm cao nhất"),
          K.length ? M(O) : "—",
          e("of an accepted part", "của hàng được nhận"),
          "",
        ],
        [
          e("Tolerance / U", "Dung sai / U"),
          D === null ? "—" : (D / i).toFixed(1),
          D === null ? "" : `${e("left to use", "còn dùng được")} ${(((D - w * 2) * 100) / D).toFixed(0)}%`,
          D === null ? "" : D / i >= 9.999999999 ? "ok" : "warn",
        ],
      ]);
      P.panel(
        0.016,
        0.984,
        z,
        z + 330,
        e("Every value with its uncertainty ± U", "Từng số đo kèm sai số ± U"),
        e("green = accept, amber = uncertain", "xanh = nhận, vàng = chưa chắc"),
      );
      const range = span(
        f.flatMap((t) => [t.v - i, t.v + i]),
        {
          lsl: a.lsl === null ? null : a.lsl - w,
          usl: a.usl === null ? null : a.usl + w,
        },
        0.08,
      );
      const I = P.axis(
        0.085,
        0.972,
        z + 36,
        z + 302,
        {
          range: [0, f.length + 1],
          tickvals: f.map((t, n) => n + 1).filter((t, n) => n % Math.ceil(f.length / 14) === 0),
          ticktext: f.map((n) => t.safe(U(n.n, 8))).filter((t, n) => n % Math.ceil(f.length / 14) === 0),
        },
        {
          range,
          nticks: 8,
          tickformat: `.${Math.max(0, L - 1)}f`,
        },
      );
      const j = [x, WARN, WARN, BAD];
      P.area(I, 0, 1, S ?? range[0], E ?? range[1], "rgba(21,128,61,0.08)", {
        px: true,
      });
      [
        [a.lsl, w],
        [a.usl, w],
      ].forEach(
        ([t]) =>
          t !== null &&
          w > 0 &&
          P.area(I, 0, 1, t - w, t + w, "rgba(252,191,29,0.16)", {
            px: true,
          }),
      );
      h.specLines(P, I, a, "y");
      P.put(I, {
        type: "scatter",
        mode: "lines",
        x: f.flatMap((t, n) => [n + 1, n + 1, null]),
        y: f.flatMap((t) => [t.v - i, t.v + i, null]),
        line: {
          color: "#8F8F8F",
          width: 1.4,
        },
        hoverinfo: "skip",
      });
      P.put(I, {
        type: "scatter",
        mode: "markers",
        x: f.map((t, n) => n + 1),
        y: f.map((t) => t.v),
        marker: {
          size: f.length > 120 ? 5 : 8,
          color: f.map((t) => j[t.z]),
          line: {
            color: "#fff",
            width: 1,
          },
        },
        customdata: f.map((n) => t.safe(n.n)),
        hovertemplate: "%{customdata}: %{y}<extra></extra>",
      });
      z += 342;
      const B = [...R, ...N].sort((t, n) => t.e - n.e).slice(0, 12);
      if (B.length) {
        z = P.table(
          z,
          [
            [e("Part (closest cases first)", "Chi tiết (đáng lo nhất ở trên)"), 0.026],
            [e("Value", "Số đo"), 0.4, q],
            [e("Distance to limit", "Cách giới hạn"), 0.57, q],
            [e("Chance out of spec", "Khả năng ngoài giới hạn"), 0.77, q],
            [e("Decision", "Kết luận"), 0.974, q],
          ],
          B.map((t) => [
            [U(t.n, 30), null, true],
            F(t.v),
            (t.e > 0 ? "+" : "") + F(t.e, L + 1),
            M(t.p),
            [
              t.z === 3
                ? "✘ " + e("reject", "không đạt")
                : t.z === 1
                  ? "▲ " + e("inside, uncertain", "trong giới hạn, chưa chắc")
                  : "▲ " + e("outside, uncertain", "ngoài giới hạn, chưa chắc"),
              j[t.z],
              true,
            ],
          ]),
        );
      }
      const W = [];
      const Y = (t) =>
        t
          .slice(0, 6)
          .map((t) => t.n)
          .join(", ") + (t.length > 6 ? "…" : "");
      if (R.length) {
        W.push(e(`Reject or rework: ${Y(R)}.`, `Loại hoặc sửa: ${Y(R)}.`));
      }
      if (N.length) {
        W.push(
          e(
            `Uncertain: ${Y(N)}. Measure again with a better device or average several readings; do not decide on this single value.`,
            `Chưa chắc: ${Y(N)}. Đo lại bằng thiết bị tốt hơn hoặc lấy trung bình nhiều lần đo; chưa kết luận bằng một số đo này.`,
          ),
        );
      }
      if (D !== null && D / i < 9.999999999) {
        W.push(
          e(
            `U takes ${((i * 100) / D).toFixed(0)}% of the tolerance. To lose less tolerance, bring U down to ${F(D / 10, L + 1)} (one tenth of the tolerance).`,
            `U chiếm ${((i * 100) / D).toFixed(0)}% dung sai. Muốn ít mất dung sai hơn, giảm U xuống ${F(D / 10, L + 1)} (một phần mười dung sai).`,
          ),
        );
      }
      if (l === 0) {
        W.push(
          e(
            "No guard band is used: a part measured exactly at the limit has a 50% chance of being bad. Agree on this rule with the customer.",
            "Đang không dùng vùng bảo vệ: chi tiết đo đúng tại giới hạn có 50% khả năng là hàng lỗi. Cần thống nhất quy tắc này với khách.",
          ),
        );
      }
      if (!R.length && !N.length) {
        W.push(
          e(
            "All parts can be accepted with the chosen risk. Record U and the rule on the report.",
            "Mọi chi tiết đều nhận được với mức rủi ro đã chọn. Ghi U và quy tắc vào báo cáo.",
          ),
        );
      }
      t.stat(
        "Accepted / uncertain / rejected",
        "Đạt / chưa chắc / không đạt",
        `${K.length} / ${N.length} / ${R.length}`,
      );
      t.stat(
        "Acceptance limits",
        "Giới hạn chấp nhận",
        `${S === null ? "—" : F(S, L + 1)} … ${E === null ? "—" : F(E, L + 1)}`,
      );
      t.note(
        "Decide the rule before measuring and agree it with the customer. The supplier proves conformity inside the limits; a customer who rejects proves nonconformity outside them.",
        "Chọn quy tắc trước khi đo và thống nhất với khách. Bên giao hàng phải chứng minh đạt (thu vào trong); bên nhận muốn trả hàng phải chứng minh không đạt (nới ra ngoài).",
      );
      return A(t, P, z, e, W, level, e("Conformity with uncertainty", "Kết luận có tính sai số đo"), [
        `v = np.array(${T(f.map((t) => t.v))}); U, w = ${i}, ${w}`,
        'fig, ax = plt.subplots(figsize=(10, 5)); ax.errorbar(range(1, len(v) + 1), v, yerr=U, fmt="o")',
        ...[a.lsl, a.usl]
          .filter((t) => t !== null)
          .map(
            (t) =>
              `ax.axhline(${t}, color="red", ls="--"); ax.axhspan(${t} - w, ${t} + w, color="orange", alpha=0.15)`,
          ),
      ]);
    },
  });
  Extra.add("tolstack", {
    group: "spc",
    name: [
      "Tolerance stack-up: worst case and statistical (RSS)",
      "Chuỗi dung sai: trường hợp xấu nhất và thống kê (RSS)",
    ],
    fn: "tolerance stack-up assembly gap rss worst case",
    controls: [
      col("n", "Dimension name column", "Cột tên kích thước", {
        any: true,
        id_ok: true,
      }),
      col("a", "Nominal column", "Cột kích thước danh nghĩa", {
        pick: 0,
        loose: true,
      }),
      col("u", "Tolerance ± (or upper deviation)", "Cột dung sai ± (hoặc sai lệch trên)", {
        pick: 1,
      }),
      col("l", "Lower deviation, optional", "Cột sai lệch dưới, tuỳ chọn", {
        optional: true,
      }),
      col("d", "Direction +1 / −1 (or factor), optional", "Cột chiều +1 / −1 (hoặc hệ số), tuỳ chọn", {
        optional: true,
      }),
      text("lsl", "Smallest allowed gap (may be empty)", "Khe hở nhỏ nhất cho phép (có thể trống)", ""),
      text("usl", "Largest allowed gap (may be empty)", "Khe hở lớn nhất cho phép (có thể trống)", ""),
      num("k", "Cpk of each part", "Cpk của từng chi tiết", 1),
      num("b", "Safety factor on RSS (1 to 1.5)", "Hệ số an toàn cho RSS (1 đến 1,5)", 1),
      ...HEAD.filter((t) => t.id === "part" || t.id === "who"),
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const a = limits(t);
      const i = t.n("k");
      const l = t.n("b");
      const s = t.text(t.v.n);
      const c = t.num(t.v.a);
      const w = t.num(t.v.u);
      const C = t.v.l >= 0 ? t.num(t.v.l) : null;
      const S = t.v.d >= 0 ? t.num(t.v.d) : null;
      if (!(i > 0)) {
        t.fail("Cpk must be positive.", "Cpk phải là số dương.");
      }
      if (!(l >= 1) || !(l <= 3)) {
        t.fail("The safety factor must be 1 to 3.", "Hệ số an toàn phải từ 1 đến 3.");
      }
      const M = c
        .map((t, n) => ({
          i: n,
          a: t,
          n: s[n] || "#" + (n + 1),
          u: w[n],
          l: C ? C[n] : w[n] === null ? null : -w[n],
          c: S ? S[n] : 1,
        }))
        .filter((t) => t.a !== null || t.u !== null);
      if (M.length < 2 || M.length > 25) {
        t.fail("Needs 2 to 25 dimensions.", "Cần 2 đến 25 kích thước.");
      }
      const E = M.find((t) => [t.a, t.u, t.l, t.c].some((t) => t === null));
      if (E) {
        t.fail(`"${E.n}": a number is missing.`, `"${E.n}": thiếu số.`);
      }
      if (M.some((t) => t.c === 0)) {
        t.fail("Direction cannot be 0.", "Chiều không được bằng 0.");
      }
      const K = M.find((t) => t.u <= t.l);
      if (K) {
        t.fail(
          `"${K.n}": the tolerance must be above 0 (upper deviation above lower).`,
          `"${K.n}": dung sai phải lớn hơn 0 (sai lệch trên lớn hơn sai lệch dưới).`,
        );
      }
      M.forEach((t) => {
        t.t = (t.u - t.l) / 2;
        t.mid = t.a + (t.u + t.l) / 2;
        t.w = Math.abs(t.c) * t.t;
      });
      const N = sum(M.map((t) => t.c * t.mid));
      const R = sum(M.map((t) => t.w));
      const L = Math.sqrt(sum(M.map((t) => t.w ** 2)));
      const F = l * L;
      const D = F / (i * 3);
      const H = Math.min(a.lsl === null ? Infinity : N - a.lsl, a.usl === null ? Infinity : a.usl - N);
      const O = H >= R - 1e-12;
      const P = H >= F - 1e-12;
      const q = H / (D * 3);
      const z = Spc.ppm(N, D, a.lsl, a.usl);
      const G = Math.min(
        6,
        Math.max(...[M.map((t) => t.a), M.map((t) => t.u), M.map((t) => t.l)].map(places)) + 1,
      );
      const I = (t) => t.toFixed(G);
      const level = O ? "ok" : P ? "warn" : "bad";
      const B = sheet(t, 1300);
      const W = "right";
      const Y = M.slice().sort((t, n) => n.w - t.w);
      const V = z >= 1 ? String(Math.round(z)) : z.toFixed(2);
      let _ = B.header(
        t.title || e("TOLERANCE CHAIN REPORT", "BÁO CÁO CHUỖI DUNG SAI"),
        `${M.length} ${e("dimensions", "kích thước")} · ${e("worst case and statistical (RSS)", "xấu nhất và thống kê (RSS)")}`,
        {
          level,
          text: O
            ? e("ALWAYS FITS", "LUÔN LẮP ĐƯỢC")
            : P
              ? e("OK STATISTICALLY", "ĐẠT THEO THỐNG KÊ")
              : e("NOT OK", "CHƯA ĐẠT"),
        },
        [
          [e("Assembly", "Cụm lắp"), t.v.part],
          [e("Allowed result", "Kết quả cho phép"), spec(a)],
          [e("Prepared by", "Người lập"), t.v.who],
          [e("Report date", "Ngày lập"), today()],
        ],
      );
      _ = B.tiles(_, [
        [
          e("Mean result", "Kết quả trung bình"),
          I(N),
          e("all parts mid-tolerance", "mọi chi tiết ở giữa dung sai"),
          "",
        ],
        [e("Worst case", "Xấu nhất"), "± " + I(R), `${I(N - R)} … ${I(N + R)}`, O ? "ok" : "bad"],
        [
          e("Statistical", "Thống kê") + (l > 1 ? ` × ${l}` : " (RSS)"),
          "± " + I(F),
          `${I(N - F)} … ${I(N + F)}`,
          P ? "ok" : "bad",
        ],
        [
          e("Assembly Cpk", "Cpk khi lắp"),
          two(q),
          `${e("parts with Cpk", "chi tiết có Cpk")} ${i}`,
          q >= 1.33 ? "ok" : q >= 1 ? "warn" : "bad",
        ],
        [
          e("Expected bad assemblies", "Dự kiến cụm lỗi"),
          V,
          "ppm",
          z > 2700 ? "bad" : z > 63 ? "warn" : "ok",
        ],
      ]);
      B.panel(
        0.016,
        0.555,
        _,
        _ + 260,
        e("Result against the allowed range", "Kết quả so với khoảng cho phép"),
      );
      const range = span([N - R, N + R, N - D * 4, N + D * 4], a, 0.1);
      const J = B.axis(
        0.12,
        0.54,
        _ + 48,
        _ + 232,
        {
          range,
          nticks: 6,
          tickformat: `.${Math.max(0, G - 1)}f`,
        },
        {
          range: [-0.7, 2.7],
          tickvals: [2, 1, 0],
          ticktext: [e("Worst", "Xấu nhất"), e("Statistical", "Thống kê"), e("Distribution", "Phân bố")],
          showgrid: false,
        },
      );
      B.area(J, a.lsl ?? range[0], a.usl ?? range[1], 0, 1, "rgba(21,128,61,0.07)", {
        py: true,
      });
      [
        [R, 2, O],
        [F, 1, P],
      ].forEach(([t, n, e]) => {
        B.put(J, {
          type: "scatter",
          mode: "lines",
          x: [N - t, N + t],
          y: [n, n],
          line: {
            color: e ? x : BAD,
            width: 14,
          },
        });
      });
      const Q = Array.from(
        {
          length: 81,
        },
        (t, n) => N - D * 4 + (D * 8 * n) / 80,
      );
      B.put(J, {
        type: "scatter",
        mode: "lines",
        x: Q,
        y: Q.map((t) => Math.exp(-((t - N) ** 2) / (D * 2 * D)) * 1 - 0.5),
        fill: "toself",
        fillcolor: rgba(BLUE, 0.2),
        line: {
          color: BLUE,
          width: 2,
        },
      });
      B.seg(J, N, N, 0, 1, NAVY, {
        py: true,
        dash: "dot",
      });
      h.specLines(B, J, a, "x");
      B.panel(
        0.567,
        0.984,
        _,
        _ + 260,
        e("Who uses the tolerance (share of variance)", "Kích thước nào chiếm nhiều nhất (theo phương sai)"),
      );
      const Z = Y.slice(0, 8);
      const tt = B.axis(
        0.7,
        0.955,
        _ + 36,
        _ + 232,
        {
          rangemode: "tozero",
          ticksuffix: "%",
          nticks: 5,
        },
        {
          range: [Z.length - 0.4, -0.6],
          tickvals: Z.map((t, n) => n),
          ticktext: Z.map((n) => t.safe(U(n.n, 15))),
          showgrid: false,
        },
      );
      B.put(tt, {
        type: "bar",
        orientation: "h",
        x: Z.map((t) => (t.w ** 2 * 100) / L ** 2),
        y: Z.map((t, n) => n),
        width: 0.62,
        marker: {
          color: Z.map((t, n) => (n ? "#7B9FC3" : NAVY)),
        },
      });
      Z.forEach((t, n) =>
        B.mark(tt, (t.w ** 2 * 100) / L ** 2, n, ((t.w ** 2 * 100) / L ** 2).toFixed(0) + "%", {
          at: "left",
          dx: 4,
          color: NAVY,
        }),
      );
      _ += 272;
      _ = B.table(
        _,
        [
          [e("Dimension", "Kích thước"), 0.026],
          [e("Factor", "Hệ số"), 0.36, W],
          [e("Mid value", "Giá trị giữa"), 0.5, W],
          [e("Tolerance ±", "Dung sai ±"), 0.64, W],
          [e("Worst-case share", "Phần xấu nhất"), 0.81, W],
          [e("Variance share", "Phần phương sai"), 0.974, W],
        ],
        M.map((t) => [
          [U(t.n, 32), null, true],
          (t.c > 0 ? "+" : "") + t.c,
          I(t.mid),
          I(t.t),
          ((t.w * 100) / R).toFixed(0) + "%",
          ((t.w ** 2 * 100) / L ** 2).toFixed(0) + "%",
        ]),
        22,
      );
      const nt = [];
      const et = a.lsl !== null && a.usl !== null ? (a.lsl + a.usl) / 2 : null;
      const at = et === null ? null : (a.usl - a.lsl) / 2;
      if (O) {
        nt.push(
          e(
            "Even the worst combination fits. " +
              (R < H * 0.7
                ? "There is room to loosen the cheapest-to-gain tolerance."
                : "Keep the tolerances."),
            "Kể cả tổ hợp xấu nhất vẫn lắp được. " +
              (R < H * 0.7 ? "Còn dư, có thể nới dung sai nào khó gia công nhất." : "Giữ nguyên dung sai."),
          ),
        );
      } else if (P) {
        nt.push(
          e(
            `Accept statistically only if every part keeps Cpk ≥ ${i}, is centred and comes from independent production. Expected ${V} ppm; worst case still exceeds the limit by ${I(R - H)}.`,
            `Chỉ nhận theo thống kê khi mọi chi tiết giữ Cpk ≥ ${i}, đúng tâm và sản xuất độc lập nhau. Dự kiến ${V} ppm; trường hợp xấu nhất vẫn vượt giới hạn ${I(R - H)}.`,
          ),
        );
      }
      if (et !== null && Math.abs(N - et) > at * 0.05) {
        nt.push(
          e(
            `Mean result ${I(N)} is off the middle ${I(et)}: change one nominal by ${I(Math.abs(et - N) / Math.abs(Y[Y.length - 1].c))} to centre it, this costs nothing in tolerance.`,
            `Kết quả trung bình ${I(N)} lệch khỏi giữa ${I(et)}: đổi một kích thước danh nghĩa ${I(Math.abs(et - N) / Math.abs(Y[Y.length - 1].c))} để về giữa, không tốn thêm dung sai.`,
          ),
        );
      }
      if (!P) {
        const t = Y[0];
        const n = (H / l) ** 2 - (L ** 2 - t.w ** 2);
        nt.push(
          H <= 0
            ? e(
                "The mean result is already outside the allowed range: correct the nominals first.",
                "Kết quả trung bình đã nằm ngoài khoảng cho phép: sửa kích thước danh nghĩa trước.",
              )
            : n > 0
              ? e(
                  `Tighten "${t.n}" first: from ±${I(t.t)} to ±${I(Math.sqrt(n) / Math.abs(t.c))} makes the statistical result fit.`,
                  `Siết "${t.n}" trước: từ ±${I(t.t)} xuống ±${I(Math.sqrt(n) / Math.abs(t.c))} thì đạt theo thống kê.`,
                )
              : e(
                  `Tightening one dimension is not enough: reduce all tolerances to about ${((H * 100) / F).toFixed(0)}% or remove a part from the chain.`,
                  `Siết một kích thước không đủ: giảm mọi dung sai còn khoảng ${((H * 100) / F).toFixed(0)}%, hoặc bớt một chi tiết khỏi chuỗi.`,
                ),
        );
      }
      if (l === 1 && !O) {
        nt.push(
          e(
            "If parts may drift off centre, set the safety factor to 1.5 and check again.",
            "Nếu chi tiết có thể trôi khỏi tâm, đặt hệ số an toàn 1,5 rồi kiểm lại.",
          ),
        );
      }
      t.stat(
        "Mean / worst case / statistical",
        "Trung bình / xấu nhất / thống kê",
        `${I(N)} / ±${I(R)} / ±${I(F)}`,
      );
      t.stat("Assembly Cpk / ppm", "Cpk khi lắp / ppm", `${q.toFixed(3)} / ${V}`);
      t.note(
        "RSS assumes independent, centred, roughly normal parts. It does not hold for a few parts from one batch or for sorted parts.",
        "RSS giả định các chi tiết độc lập, đúng tâm, gần chuẩn. Không dùng được khi chỉ có vài chi tiết cùng lô hoặc hàng đã phân loại.",
      );
      return A(t, B, _, e, nt, level, e("Tolerance chain", "Chuỗi dung sai"), [
        `rng = np.random.default_rng(1); c, mid, t = map(np.array, (${T(M.map((t) => t.c))}, ${T(M.map((t) => t.mid))}, ${T(M.map((t) => t.t))}))`,
        `g = (c * rng.normal(mid, t / (3 * ${i}), (200000, len(c)))).sum(axis=1)`,
        "fig, ax = plt.subplots(figsize=(9, 5)); ax.hist(g, bins=80)",
        ...[a.lsl, a.usl].filter((t) => t !== null).map((t) => `ax.axvline(${t}, color="red", ls="--")`),
      ]);
    },
  });
})();
