/* One-page reports: monthly capability, shift release, gauge, inspectors, life test, training. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text, sel } = Extra;
  const r = Extra.sheetKit;
  const {
    conclude,
    trust,
    judge,
    sheet,
    HEAD,
    LANG,
    speak,
    today,
    limits,
    spec,
    cap,
    specLines,
    span,
    histogram,
    advice,
    places,
    pText,
    two,
    vs: M,
    rgba,
    mean,
    sd: L,
    sum,
  } = r;
  const { NAVY, BLUE, TEAL, GREY, OK: F, BAD, WARN, MUTED, LINE } = r.C;
  const z = Extra.py;
  const K = [BLUE, TEAL, "#F57000", "#80529A", "#E3769B", "#666666"];
  const U = (t) => [...new Set(t)];
  const H = (t, e) => (String(t).length > e ? String(t).slice(0, e - 1) + "…" : String(t));
  const j = (t) => {
    const e = String(t ?? "").trim();
    if (e === "") {
      return null;
    } else {
      return Number(e.replace(",", "."));
    }
  };
  const D = (t, e, n = 12) => ({
    range: [-0.6, e.length - 0.4],
    tickvals: e.map((t, e) => e),
    ticktext: e.map((e) => t.safe(H(e, n))),
  });
  const V = (t, e, n) => [
    ...n,
    [e("Prepared by", "Người lập"), t.v.who],
    [e("Report date", "Ngày lập"), today()],
  ];
  const W = (t, e, n, a, i, o, l, r) => {
    n = e.actions(n, a("Suggested actions", "Đề xuất hành động"), i, o);
    n = e.sign(
      n,
      ((t) => [t("Prepared", "Người lập"), t("Checked", "Kiểm tra"), t("Approved", "Phê duyệt")])(a),
    );
    i.forEach((e, n) => t.stat(`Action ${n + 1}`, `Hành động ${n + 1}`, e));
    return e.done(n, l, r);
  };
  const Y = (...t) => HEAD.filter((e) => t.includes(e.id));
  function Q(t, e, n, a, color, o) {
    if (o) {
      t.put(e, {
        type: "scatter",
        mode: "markers",
        x: a.map((t, e) => n - 0.27 + ((((e * 7) % a.length) + 0.5) * 0.54) / a.length),
        y: a,
        marker: {
          size: 4,
          color: rgba(color, 0.4),
        },
        hoverinfo: "y",
      });
    }
    const [l, r, s] = [0.25, 0.5, 0.75].map((t) =>
      ((t, e) => {
        const n = t.slice().sort((t, e) => t - e);
        const a = (n.length - 1) * e;
        const i = Math.floor(a);
        return n[i] + (a - i) * ((n[i + 1] ?? n[i]) - n[i]);
      })(a, t),
    );
    t.put(e, {
      type: "scatter",
      mode: "lines",
      x: [n, n],
      y: [Math.min(...a), Math.max(...a)],
      line: {
        color,
        width: 1.2,
      },
      hoverinfo: "skip",
    });
    t.put(e, {
      type: "scatter",
      mode: "lines",
      fill: "toself",
      fillcolor: rgba(color, 0.25),
      x: [n - 0.3, n + 0.3, n + 0.3, n - 0.3, n - 0.3],
      y: [l, l, s, s, l],
      line: {
        color,
        width: 1.4,
      },
      hoverinfo: "skip",
    });
    t.put(e, {
      type: "scatter",
      mode: "lines",
      x: [n - 0.3, n + 0.3],
      y: [r, r],
      line: {
        color,
        width: 2.4,
      },
      hoverinfo: "skip",
    });
  }
  Extra.add("procreport", {
    group: "spc",
    name: ["Monthly process capability report: Cpk, Ppk", "Báo cáo năng lực quá trình theo tháng: Cpk, Ppk"],
    fn: "monthly capability report cpk ppk",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thời gian)", {
        pick: 2,
      }),
      col("g", "Month / period column, optional", "Cột tháng / kỳ, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      num("n", "Subgroup size (1 = single values)", "Cỡ nhóm con (1 = đo từng cái)", 5),
      col(
        "b",
        "Subgroup number column, optional (replaces the size)",
        "Cột số nhóm con, tuỳ chọn (thay cho cỡ nhóm)",
        {
          optional: true,
          any: true,
          id_ok: true,
          quiet: true,
        },
      ),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      num("need", "Required Cpk", "Cpk yêu cầu", 1.33),
      text("grr", "%GRR of the gauge, optional", "%GRR của thiết bị đo, tuỳ chọn", ""),
      ...HEAD,
      LANG,
    ],
    draw(n) {
      const a = speak(n);
      const i = limits(n);
      const o = n.n("need");
      const l = Math.round(n.n("n"));
      const s = n.num(n.v.c);
      const h = n.v.g >= 0 ? n.text(n.v.g) : s.map(() => a("All data", "Toàn bộ"));
      if (!(o > 0)) {
        n.fail("Required Cpk must be positive.", "Cpk yêu cầu phải là số dương.");
      }
      if (!(l >= 1) || !(l <= 25)) {
        n.fail("Subgroup size must be 1 to 25.", "Cỡ nhóm con từ 1 đến 25.");
      }
      const c = U(h.filter((t, e) => s[e] !== null && t));
      if (!c.length) {
        n.fail(
          "No usable data row: check the chosen columns and the decimal mark.",
          "Không có dòng nào dùng được: kiểm lại cột đã chọn và dấu thập phân.",
        );
      }
      if (c.length > 13) {
        n.fail("At most 13 periods in one report.", "Tối đa 13 kỳ trong một báo cáo.");
      }
      const g = n.v.b >= 0 ? n.text(n.v.b) : null;
      if (g && n.v.b === n.v.c) {
        n.fail(
          "The subgroup column cannot be the measurement column.",
          "Cột nhóm con không được trùng cột số đo.",
        );
      }
      const m = l === 1 && !g;
      const d = c.map((a) => {
        const o = s.filter((t, e) => t !== null && h[e] === a);
        const r = ((t) => {
          const e = s.map((t, e) => e).filter((e) => h[e] === t);
          while (e.length && s[e[e.length - 1]] === null) {
            e.pop();
          }
          return (
            g
              ? U(e.map((t) => g[t]))
                  .filter(Boolean)
                  .map((t) => ({
                    name: t,
                    id: e.filter((e) => g[e] === t),
                  }))
              : Array.from(
                  {
                    length: Math.floor(e.length / l),
                  },
                  (t, n) => ({
                    name: "#" + (n + 1),
                    id: e.slice(n * l, n * l + l),
                  }),
                )
          )
            .map((t) => ({
              name: t.name,
              v: t.id.map((t) => s[t]).filter((t) => t !== null),
            }))
            .filter((t) => t.v.length);
        })(a);
        if (g && !r.some((t) => t.v.length > 1)) {
          n.fail(
            `Period "${a}": every subgroup has one value. Leave the subgroup column empty and set the size to 1.`,
            `Kỳ "${a}": mỗi nhóm con chỉ có một số đo. Bỏ trống cột nhóm con và đặt cỡ nhóm bằng 1.`,
          );
        }
        const c =
          o.length >= Math.max(10, g ? 0 : l * 2)
            ? m
              ? Extra.cap.within(o, 1)
              : ((t) => {
                  const n = t.filter((t) => t.v.length > 1);
                  const a = sum(n.map((t) => t.v.length - 1));
                  if (n.length < 2 || a < 2) {
                    return null;
                  } else {
                    return (
                      Math.sqrt(
                        sum(
                          n.map((t) => {
                            const e = mean(t.v);
                            return sum(t.v.map((t) => (t - e) ** 2));
                          }),
                        ) / a,
                      ) / Spc.c4(a + 1)
                    );
                  }
                })(r)
            : null;
        if (!(c > 0)) {
          n.fail(
            `Period "${a}" needs at least ${Math.max(10, l * 2)} values that are not all equal.`,
            `Kỳ "${a}" cần ít nhất ${Math.max(10, l * 2)} số đo không bằng nhau hết.`,
          );
        }
        const p = cap(o, i);
        const u = cap(o, i, c);
        return {
          g: a,
          v: o,
          G: r,
          n: o.length,
          m: p.m,
          s: p.s,
          sw: c,
          cp: u.both,
          k: u.k,
          ci: u.ci,
          pp: p.both,
          pk: p.k,
          q: u,
          ppm: Spc.ppm(p.m, p.s, i.lsl, i.usl),
          out: o.filter((t) => (i.lsl !== null && t < i.lsl) || (i.usl !== null && t > i.usl)).length,
        };
      });
      d.forEach((t) => {
        t.c0 = mean(t.G.flatMap((t) => t.v));
        t.pt = t.G.map((n, a) => {
          const i = n.v.length;
          const o = mean(n.v);
          const l = i > 1 ? Spc.c4(i) : 0;
          return {
            name: n.name,
            k: i,
            m: o,
            h: (t.sw * 3) / Math.sqrt(i),
            r: m ? (a ? Math.abs(o - mean(t.G[a - 1].v)) : null) : i > 1 ? L(n.v) : null,
            rc: m ? t.sw * 1.128 : l * t.sw,
            ru: m ? t.sw * 3.6851759999999993 : l * t.sw + t.sw * 3 * Math.sqrt(1 - l * l),
          };
        });
        const n = Spc.checkRules(
          t.pt.map((e) => ((e.m - t.c0) * 3) / e.h),
          0,
          1,
          "nelson",
        );
        const a = (t) => n.filter((e) => e.rules.includes(t)).map((t) => t.i);
        t.far = a(1);
        t.run = a(2);
        t.tr = a(3);
        t.wide = t.pt.map((t, e) => (t.r !== null && t.r > t.ru ? e : -1)).filter((t) => t >= 0);
        t.sig = U([...t.far, ...t.run, ...t.wide])
          .sort((t, e) => t - e)
          .map((e) => t.pt[e].name);
        t.ad = Spc.andersonDarling(t.v);
        t.skew = Boolean(t.ad && t.ad.p < 0.005);
        t.off =
          i.lsl !== null && i.usl !== null ? ((t.m - (i.lsl + i.usl) / 2) * 200) / (i.usl - i.lsl) : null;
      });
      const C = d[d.length - 1];
      const A = d.reduce((t, e) => (e.k < t.k ? e : t));
      const K = places(C.v);
      const Y = (t, e = K) => t.toFixed(e);
      const _ = d.filter((t) => t.k < o);
      const X = d.length === 1;
      const J = n.head[n.v.c];
      const Z = j(n.v.grr);
      if (Z !== null && (!(Z >= 0) || !(Z <= 1000))) {
        n.fail("%GRR must be a number, 0 or more.", "%GRR phải là số, từ 0 trở lên.");
      }
      const tt = (t) =>
        t
          .slice(0, 6)
          .map((t) => C.pt[t].name)
          .join(", ") + (t.length > 6 ? "…" : "");
      const et = C.n < 100 || (!m && C.G.length < 25);
      const nt = Z !== null && Z > 30;
      const at = Z !== null && Z > 10;
      const it = C.sig.length > 0;
      const ot = C.sig.length;
      const lt = et || at || C.skew || C.tr.length || C.ci[0] < o || C.pk < o;
      const level = C.k < o || nt ? "bad" : _.length || it || lt || Z === null ? "warn" : "ok";
      const st = sheet(n, 2000);
      const ht = m
        ? `${C.n} ${a("single values", "số đo đơn")}`
        : `${C.G.length} ${a("subgroups", "nhóm")} · n = ${C.n}`;
      let ct = st.header(
        n.title || a("PROCESS CAPABILITY REPORT", "BÁO CÁO NĂNG LỰC QUÁ TRÌNH"),
        X ? `Cp, Cpk, Pp, Ppk · n = ${C.n}` : `Cp, Cpk, Pp, Ppk · ${d[0].g} → ${C.g}`,
        {
          level,
          text:
            C.k < o
              ? a("NOT CAPABLE", "CHƯA ĐẠT")
              : nt
                ? a("GAUGE NOT FIT", "ĐO CHƯA TIN ĐƯỢC")
                : it
                  ? a("NOT STABLE YET", "CHƯA ỔN ĐỊNH")
                  : lt
                    ? a("CONDITIONAL", "ĐẠT CÓ ĐIỀU KIỆN")
                    : _.length
                      ? a("CAPABLE, WATCH", "ĐẠT, CẦN THEO DÕI")
                      : Z === null
                        ? a("CAPABLE, GAUGE UNKNOWN", "ĐẠT, CHƯA KIỂM ĐO")
                        : a("CAPABLE", "ĐẠT"),
        },
        V(n, a, [
          [a("Part", "Chi tiết"), n.v.part],
          [a("Characteristic", "Đặc tính"), J],
          [a("Specification", "Giới hạn kỹ thuật"), spec(i)],
          [a("Requirement", "Yêu cầu"), `Cpk ≥ ${o}`],
          [a("Machine / line", "Máy / dây chuyền"), n.v.mc],
          [a("Measuring device", "Thiết bị đo"), n.v.gauge],
        ]),
      );
      const pt = (t) => (t.ppm >= 1 ? String(Math.round(t.ppm)) : t.ppm.toFixed(2));
      const gt = sum(d.map((t) => t.out));
      const mt = C.off !== null && Math.abs(C.off) > 25;
      ct = st.tiles(ct, [
        [
          X ? "Cpk" : "Cpk " + C.g,
          M(C.k, o),
          `95%: ${two(C.ci[0])} … ${two(C.ci[1])}`,
          C.k >= o ? "ok" : "bad",
        ],
        ["Ppk", M(C.pk, o), a("overall spread", "phân tán toàn bộ"), C.pk >= o ? "ok" : "warn"],
        X
          ? ["Cp", two(C.cp), a("if perfectly centred", "nếu chỉnh đúng tâm"), ""]
          : [a("Lowest Cpk", "Cpk thấp nhất"), M(A.k, o), A.g, A.k >= o ? "ok" : "bad"],
        [
          a("Off centre", "Lệch tâm"),
          C.off === null ? "—" : `${Math.abs(C.off).toFixed(0)}%`,
          C.off === null
            ? a("one limit only", "chỉ có một giới hạn")
            : Math.abs(C.off) < 0.5
              ? a("on target", "đúng tâm")
              : `${a("of half tolerance, to", "nửa dung sai, về")} ${C.off > 0 ? "USL" : "LSL"}`,
          mt ? "warn" : "",
        ],
        [
          a("Stability", "Độ ổn định") + (X ? "" : " " + C.g),
          ot ? String(ot) : "OK",
          ot ? a("points with a signal", "điểm bất thường") : a("no signal", "không có bất thường"),
          ot ? "warn" : "ok",
        ],
        [
          a("Measured out of spec", "Đo thấy ngoài giới hạn"),
          `${gt} / ${sum(d.map((t) => t.n))}`,
          `${a("expected", "dự kiến")}${X ? "" : " " + C.g} ${pt(C)} ppm`,
          gt ? "bad" : "ok",
        ],
      ]);
      const ut = [
        nt ? a(`the gauge takes ${Z}% of the tolerance`, `thiết bị đo chiếm ${Z}% dung sai`) : "",
        it ? a("the process is not stable", "quá trình chưa ổn định") : "",
        et ? a(`there is little data (${ht})`, `dữ liệu còn ít (${ht})`) : "",
        C.skew ? a("the values are not normally distributed", "số đo không theo phân bố chuẩn") : "",
        at && !nt
          ? a(
              `the gauge is only conditionally accepted (%GRR ${Z})`,
              `thiết bị đo chỉ đạt có điều kiện (%GRR ${Z})`,
            )
          : "",
        C.tr.length && !it ? a("the mean may be drifting", "trung bình có thể đang trôi") : "",
        C.k >= o && C.pk < o ? a(`Ppk ${M(C.pk, o)} is below ${o}`, `Ppk ${M(C.pk, o)} còn dưới ${o}`) : "",
        C.k >= o && C.ci[0] < o
          ? a(
              `the lower 95% limit ${M(C.ci[0], o)} is below ${o}`,
              `cận dưới 95% là ${M(C.ci[0], o)}, còn dưới ${o}`,
            )
          : "",
      ].filter(Boolean);
      const dt =
        C.k < o
          ? a(
              `Cpk ${M(C.k, o)} is below the required ${o}: ${C.cp === null ? "the mean is too close to the limit for this spread" : C.cp >= o ? "the spread is fine, the mean is off centre" : mt ? "the mean is off centre and the spread is too large" : "the spread is too large"}.`,
              `Cpk ${M(C.k, o)} thấp hơn mức yêu cầu ${o}: ${C.cp === null ? "trung bình quá gần giới hạn so với độ phân tán" : C.cp >= o ? "phân tán đủ tốt, nhưng trung bình bị lệch tâm" : mt ? "trung bình lệch tâm và độ phân tán cũng quá lớn" : "độ phân tán quá lớn"}.`,
            ) + (ut.length ? a(` Also note: ${ut.join("; ")}.`, ` Lưu ý thêm: ${ut.join("; ")}.`) : "")
          : ut.length
            ? a(
                `Cpk ${M(C.k, o)} reaches ${o}, but it cannot be confirmed yet: ${ut.join("; ")}.`,
                `Cpk ${M(C.k, o)} đạt mức ${o}, nhưng chưa thể khẳng định vì: ${ut.join("; ")}.`,
              )
            : a(
                `Cpk ${M(C.k, o)} reaches ${o}; the process is stable, with enough data and a normal distribution.`,
                `Cpk ${M(C.k, o)} đạt mức ${o}; quá trình ổn định, đủ dữ liệu, phân bố chuẩn.`,
              ) +
              (_.length
                ? a(
                    ` Not capable earlier: ${_.map((t) => t.g).join(", ")}.`,
                    ` Kỳ chưa đạt trước đó: ${_.map((t) => t.g).join(", ")}.`,
                  )
                : "") +
              (Z === null ? a(" %GRR of the gauge is not recorded.", " Chưa ghi %GRR của thiết bị đo.") : "");
      const color = level === "ok" ? F : level === "warn" ? WARN : BAD;
      const kt = r.wrap((X ? "" : C.g + ": ") + dt, 112);
      const $t = 16 + kt.length * 19;
      st.rect(
        0.016,
        0.984,
        ct,
        ct + $t,
        level === "ok" ? "#F0FBF3" : level === "warn" ? "#FFFDEB" : "#FFF2F0",
        LINE,
      );
      st.rect(0.016, 0.021, ct, ct + $t, color);
      st.say(0.034, ct + 17, a("Conclusion", "Kết luận"), {
        size: 13,
        bold: true,
        color,
      });
      kt.forEach((t, e) =>
        st.say(0.115, ct + 17 + e * 19, t, {
          size: 13,
        }),
      );
      ct += $t + 12;
      const bt = a("met", "đạt");
      const vt = (t, e) => [
        `${t === "ok" ? "✔" : t === "bad" ? "✘" : t === "none" ? "–" : "▲"} ${e}`,
        t === "ok" ? F : t === "bad" ? BAD : t === "none" ? MUTED : WARN,
        true,
      ];
      const yt = [
        C.far.length ? `${a("beyond ±3σ", "ngoài ±3σ")}: ${tt(C.far)}` : "",
        C.run.length
          ? `${C.run.length} ${a("point(s) of a run of 9 on one side, up to", "điểm báo lệch một phía (từ 9 liền), tới")} ${tt(C.run.slice(-1))}`
          : "",
        C.tr.length
          ? `${a("6 rising / falling, up to", "6 điểm tăng / giảm liền, tới")} ${tt(C.tr.slice(-1))}`
          : "",
      ]
        .filter(Boolean)
        .join(" · ");
      ct = st.table(
        ct,
        [
          [a("Can this Cpk be trusted?", "Cpk này có đáng tin không?") + (X ? "" : ` (${C.g})`), 0.026],
          [a("Found", "Thực tế"), 0.3],
          [a("Usual requirement", "Mức thường yêu cầu"), 0.63],
          [a("Judgement", "Đánh giá"), 0.974, "right"],
        ],
        [
          [
            ["1. " + a("Measuring system", "Hệ thống đo"), null, true],
            Z === null ? a("not recorded", "chưa ghi") : `%GRR = ${Z}`,
            a("%GRR ≤ 10; 10–30 conditional", "%GRR ≤ 10; từ 10 đến 30 là có điều kiện"),
            Z === null
              ? vt("none", a("not checked", "chưa kiểm"))
              : nt
                ? vt("bad", a("not met", "không đạt"))
                : at
                  ? vt("warn", a("conditional", "có điều kiện"))
                  : vt("ok", bt),
          ],
          [
            ["2. " + a("Amount of data", "Lượng dữ liệu"), null, true],
            ht,
            m
              ? a("100 values or more", "từ 100 số đo")
              : a("25 subgroups and 100 values or more", "từ 25 nhóm và 100 số đo"),
            et ? vt("warn", a("little", "còn ít")) : vt("ok", bt),
          ],
          [
            ["3. " + a("Stable mean", "Trung bình ổn định"), null, true],
            H(yt || a("no signal", "không có bất thường"), 52),
            a("no point beyond ±3σ, no long run", "không điểm ngoài ±3σ, không lệch một phía"),
            C.far.length || C.run.length
              ? vt("warn", a("not stable", "chưa ổn định"))
              : C.tr.length
                ? vt("warn", a("look closer", "cần xem"))
                : vt("ok", bt),
          ],
          [
            ["4. " + a("Stable spread", "Phân tán ổn định"), null, true],
            C.wide.length
              ? H(`${a("above UCL", "vượt UCL")}: ${tt(C.wide)}`, 52)
              : a("no signal", "không có bất thường"),
            a("no point above UCL", "không điểm vượt UCL"),
            C.wide.length ? vt("warn", a("not stable", "chưa ổn định")) : vt("ok", bt),
          ],
          [
            ["5. " + a("Normal distribution", "Phân bố chuẩn"), null, true],
            C.ad ? "Anderson–Darling p " + (C.ad.p < 0.001 ? "< 0.001" : "= " + C.ad.p.toFixed(3)) : "—",
            "p ≥ 0.005",
            C.ad ? (C.skew ? vt("warn", a("not normal", "không chuẩn")) : vt("ok", bt)) : vt("none", "—"),
          ],
        ],
        23,
      );
      const xt = C.pt.length;
      const wt = C.pt.map((t, e) => e + 1);
      const Ct = (t, e, n, dash) => {
        const i = [];
        const o = [];
        e.forEach((t, e) => {
          i.push(e + 0.5, e + 1.5);
          o.push(t, t);
        });
        st.put(t, {
          type: "scatter",
          mode: "lines",
          x: i,
          y: o,
          line: {
            color: n,
            width: 1.4,
            dash,
          },
          hoverinfo: "skip",
        });
      };
      const Tt = (t, e, n, i, o) => {
        const l = C.pt.map((t) => (o ? t.r : t.m));
        const r = C.pt.map((t) => (o ? t.ru : C.c0 + t.h));
        const s = C.pt.map((t) => (o ? Math.max(0, t.rc * 2 - t.ru) : C.c0 - t.h));
        const h = (t) => (o ? C.wide : [...C.far, ...C.run]).includes(t);
        const c = [...l, ...r, ...s].filter(Number.isFinite);
        const p = Math.min(...c);
        const g = Math.max(...c);
        const u = (g - p) * 0.1 || 1;
        const d = st.axis(
          t + 0.062,
          e - 0.048,
          n + 34,
          n + i - 26,
          {
            range: [0.4, xt + 0.6],
            nticks: 9,
          },
          {
            range: [o ? Math.max(0, p - u) : p - u, g + u],
            nticks: 5,
            tickformat: `.${Math.max(1, K)}f`,
          },
        );
        st.panel(
          t,
          e,
          n,
          n + i,
          (o
            ? m
              ? a("Difference between neighbours (MR)", "Chênh giữa hai lần đo liền nhau (MR)")
              : a("Spread within subgroups (s)", "Phân tán trong nhóm (s)")
            : m
              ? a("Values in time order", "Số đo theo thời gian")
              : a("Subgroup means (x̄)", "Trung bình nhóm (x̄)")) + (X ? "" : ` · ${C.g}`),
          o ? "UCL" : "±3σ",
        );
        Ct(d, r, WARN, "dash");
        if (!o || Math.max(...s) > 0) {
          Ct(d, s, WARN, "dash");
        }
        Ct(
          d,
          C.pt.map((t) => (o ? t.rc : C.c0)),
          F,
          "solid",
        );
        st.put(d, {
          type: "scatter",
          mode: "lines+markers",
          x: wt,
          y: l,
          customdata: C.pt.map((t) => t.name),
          hovertemplate: "%{customdata}: %{y}<extra></extra>",
          line: {
            color: rgba(BLUE, 0.7),
            width: 1.3,
          },
          marker: {
            size: l.map((t, e) => (h(e) ? 9 : xt > 80 ? 4 : 6)),
            color: l.map((t, e) => (h(e) ? BAD : BLUE)),
          },
        });
        const f = xt - 1;
        [
          [r[f], "UCL", WARN],
          [o ? C.pt[f].rc : C.c0, o ? (m ? "MR̄" : "s̄") : "x̄", F],
          ...(!o || s[f] > 0 ? [[s[f], "LCL", WARN]] : []),
        ].forEach(([t, e, n]) =>
          st.mark(d, 1, t, e, {
            px: true,
            at: "left",
            dx: 4,
            color: n,
          }),
        );
      };
      const Mt = (t, e, n, l) => {
        st.panel(
          t,
          e,
          n,
          n + l,
          a("Distribution", "Phân bố") + (X ? "" : ` · ${A === C ? C.g : `${A.g} / ${C.g}`}`),
          X || A === C ? "" : a("lowest / latest", "thấp nhất / mới nhất"),
        );
        const r = st.axis(
          t + 0.038,
          e - 0.012,
          n + 48,
          n + l - 26,
          {
            range: span([...A.v, ...C.v], i, 0.09),
            nticks: 5,
            tickformat: `.${Math.max(0, K - 1)}f`,
          },
          {
            rangemode: "tozero",
            nticks: 5,
          },
        );
        if (A !== C) {
          histogram(st, r, A.v, A.m, A.s, A.k < o ? BAD : GREY);
        }
        histogram(st, r, C.v, C.m, C.s, BLUE);
        if (i.lsl !== null && i.usl !== null) {
          st.seg(r, (i.lsl + i.usl) / 2, (i.lsl + i.usl) / 2, 0, 1, F, {
            py: true,
            dash: "dot",
            width: 1.2,
          });
        }
        specLines(st, r, i, "x");
      };
      const Rt = (t, n, i, o) => {
        const l = Spc.qq(C.v);
        const r = [0.01, 0.1, 0.5, 0.9, 0.99];
        const s = st.axis(
          t + 0.045,
          n - 0.012,
          i + 34,
          i + o - 26,
          {
            nticks: 5,
            tickformat: `.${Math.max(0, K - 1)}f`,
          },
          {
            range: [-3.1, 3.1],
            tickvals: r.map(Spc.normInv),
            ticktext: r.map((t) => `${Math.round(t * 100)}%`),
          },
        );
        st.panel(
          t,
          n,
          i,
          i + o,
          a("Normal probability plot", "Giấy xác suất chuẩn") + (X ? "" : ` · ${C.g}`),
          a("on the line = normal", "bám đường thẳng = chuẩn"),
        );
        st.put(s, {
          type: "scatter",
          mode: "lines",
          x: [-3, 3].map((t) => l.mean + t * l.sd),
          y: [-3, 3],
          line: {
            color: GREY,
            width: 1.4,
          },
          hoverinfo: "skip",
        });
        st.put(s, {
          type: "scatter",
          mode: "markers",
          x: l.x,
          y: l.z,
          marker: {
            size: 4.5,
            color: C.skew ? WARN : BLUE,
          },
          hoverinfo: "x",
        });
      };
      if (!X) {
        st.panel(
          0.016,
          0.984,
          ct,
          ct + 236,
          a("Values by period", "Số đo theo kỳ"),
          a("box 25–75%, line = median, whiskers min–max", "hộp 25–75%, vạch = trung vị, râu min–max"),
        );
        const t = st.axis(0.078, 0.972, ct + 34, ct + 208, D(n, c), {
          range: span(
            d.flatMap((t) => t.v),
            i,
            0.12,
          ),
          tickformat: `.${Math.max(0, K - 1)}f`,
          nticks: 7,
        });
        d.forEach((e, n) => Q(st, t, n, e.v, e.k >= o ? BLUE : BAD, true));
        st.put(t, {
          type: "scatter",
          mode: "lines",
          x: d.map((t, e) => e),
          y: d.map((t) => t.m),
          line: {
            color: NAVY,
            width: 1.4,
            dash: "dot",
          },
        });
        specLines(st, t, i, "y");
        ct += 248;
        st.panel(
          0.016,
          0.61,
          ct,
          ct + 226,
          a("Cpk and Ppk trend", "Diễn biến Cpk và Ppk"),
          `● Cpk   ○ Ppk   ${a("band", "vạch")} 95%`,
        );
        const e = Math.max(o * 1.2, ...d.map((t) => t.ci[1])) * 1.12;
        const l = st.axis(
          0.06,
          0.6,
          ct + 34,
          ct + 200,
          {
            ...D(n, c, 8),
            range: [-0.75, d.length - 0.3],
          },
          {
            range: [Math.min(0, ...d.map((t) => t.ci[0])), e],
            nticks: 6,
          },
        );
        st.area(l, 0, 1, o, e, "rgba(21,128,61,0.07)", {
          px: true,
        });
        st.seg(l, 0, 1, o, o, F, {
          px: true,
          dash: "dash",
        });
        st.mark(l, 0, o, `≥ ${o}`, {
          px: true,
          at: "left",
          v: "top",
          color: F,
          dx: 3,
        });
        d.forEach((t, e) =>
          st.put(l, {
            type: "scatter",
            mode: "lines",
            x: [e, e],
            y: t.ci,
            line: {
              color: rgba(t.k >= o ? F : BAD, 0.3),
              width: 7,
            },
          }),
        );
        st.put(l, {
          type: "scatter",
          mode: "lines+markers",
          x: d.map((t, e) => e),
          y: d.map((t) => t.pk),
          line: {
            color: GREY,
            width: 1.3,
            dash: "dot",
          },
          marker: {
            size: 7,
            color: "#fff",
            line: {
              color: GREY,
              width: 1.6,
            },
          },
        });
        st.put(l, {
          type: "scatter",
          mode: "lines+markers",
          x: d.map((t, e) => e),
          y: d.map((t) => t.k),
          line: {
            color: NAVY,
            width: 1.8,
          },
          marker: {
            size: 9,
            color: d.map((t) => (t.k >= o ? F : BAD)),
          },
        });
        d.forEach((t, e) =>
          st.mark(l, e, t.ci[1], M(t.k, o), {
            v: "bottom",
            dy: 3,
            color: t.k >= o ? F : BAD,
          }),
        );
        Mt(0.622, 0.984, ct, 226);
        ct += 238;
      }
      const St = X ? 206 : 186;
      Tt(0.016, 0.61, ct, St, false);
      if (X) {
        Mt(0.622, 0.984, ct, St);
      } else {
        Rt(0.622, 0.984, ct, St * 2 + 12);
      }
      ct += St + 12;
      Tt(0.016, 0.61, ct, St, true);
      if (X) {
        Rt(0.622, 0.984, ct, St);
      }
      ct += St + 12;
      const Lt = "right";
      ct = st.table(
        ct,
        [
          [a("Period", "Kỳ"), 0.026],
          ["n", 0.17, Lt],
          [a("Mean", "Trung bình"), 0.265, Lt],
          [a("Off centre", "Lệch tâm"), 0.345, Lt],
          [a("s within", "s trong nhóm"), 0.445, Lt],
          [a("s overall", "s toàn bộ"), 0.535, Lt],
          ["Cp", 0.592, Lt],
          ["Cpk", 0.65, Lt],
          ["Pp", 0.706, Lt],
          ["Ppk", 0.762, Lt],
          ["ppm", 0.835, Lt],
          [a("Result", "Kết quả"), 0.974, Lt],
        ],
        d.map((t) => [
          [H(t.g, 14), null, true],
          String(t.n),
          Y(t.m, K + 1),
          t.off === null ? "—" : `${t.off > 0 ? "+" : t.off < 0 ? "−" : ""}${Math.abs(t.off).toFixed(0)}%`,
          Y(t.sw, K + 2),
          Y(t.s, K + 2),
          two(t.cp),
          [M(t.k, o), t.k >= o ? F : BAD, true],
          two(t.pp),
          [M(t.pk, o), t.pk >= o ? null : WARN],
          pt(t),
          t.k >= o && t.sig.length
            ? ["▲ " + a("not stable", "chưa ổn định"), WARN, true]
            : [
                t.k >= o ? "✔ " + a("capable", "đạt") : "✘ " + a("not capable", "chưa đạt"),
                t.k >= o ? F : BAD,
                true,
              ],
        ]),
        23,
      );
      const Et = [];
      const Ot = d.find((t) => t.out);
      if (Ot) {
        Et.push(
          a(
            `${Ot.g}: ${Ot.out} of ${Ot.n} values out of spec. Contain that production, check every part and agree with the customer before release.`,
            `${Ot.g}: ${Ot.out} / ${Ot.n} số đo ngoài giới hạn. Cách ly lô của kỳ đó, kiểm 100% và thống nhất với khách trước khi giao.`,
          ),
        );
      }
      if (nt) {
        Et.push(
          a(
            `%GRR ${Z} is above 30: repair or replace the measuring device, then measure again before using this Cpk.`,
            `%GRR ${Z} vượt 30: sửa hoặc thay thiết bị đo rồi đo lại trước khi dùng Cpk này.`,
          ),
        );
      }
      d.filter((t) => t.sig.length)
        .slice(-2)
        .forEach((t) =>
          Et.push(
            a(
              `${X ? "Not stable" : `${t.g}: not stable`}, ${m ? "value" : "subgroup"} ${t.sig.slice(0, 5).join(", ")}${t.sig.length > 5 ? ` and ${t.sig.length - 5} more` : ""}. Find the cause first (set-up, tool, batch, shift); until then Cpk does not predict future output, quote Ppk.`,
              `${X ? "Chưa ổn định" : `${t.g}: chưa ổn định`}, ${m ? "số đo" : "nhóm"} ${t.sig.slice(0, 5).join(", ")}${t.sig.length > 5 ? ` và ${t.sig.length - 5} điểm nữa` : ""}. Tìm nguyên nhân trước (set-up, dao, lô, ca); khi chưa xong thì Cpk không dự báo được, chỉ nên báo Ppk.`,
            ),
          ),
        );
      if (C.skew) {
        Et.push(
          a(
            'Not normal: Cpk, ppm and the shift or spread figures below are only approximate. First check for mixed batches or a natural limit such as zero, then use "Capability by sigma level (3σ–6σ), choose distribution" before adjusting the machine.',
            'Không chuẩn: Cpk, ppm và các con số dời tâm, giảm phân tán bên dưới chỉ là gần đúng. Xem có trộn lô hoặc có giới hạn tự nhiên (như số 0) không, rồi dùng công cụ "Năng lực theo mức sigma (3σ–6σ), chọn phân bố" trước khi chỉnh máy.',
          ),
        );
      }
      if (!!mt && (!(C.k < o) || !(C.cp >= o))) {
        Et.push(
          a(
            `The mean is ${Math.abs(C.off).toFixed(0)}% of the half tolerance off centre: centring it raises Cpk from ${two(C.k)} to ${two(C.cp)}.`,
            `Trung bình lệch ${Math.abs(C.off).toFixed(0)}% nửa dung sai: chỉnh về tâm thì Cpk tăng từ ${two(C.k)} lên ${two(C.cp)}.`,
          ),
        );
      }
      _.slice()
        .sort((t, e) => t.k - e.k)
        .slice(0, 2)
        .forEach((t) =>
          advice(
            t.q,
            i,
            o,
            {
              p: "Cp",
              k: "Cpk",
            },
            K + 1,
            a,
          ).forEach((e) => Et.push(X ? e : `${t.g} (Cpk ${M(t.k, o)}): ${e}`)),
        );
      if (C.k - C.pk > 0.2) {
        Et.push(
          a(
            `Cpk is ${two(C.k - C.pk)} above Ppk: subgroups drift apart. Look for set-up, shift, tool or batch differences.`,
            `Cpk cao hơn Ppk ${two(C.k - C.pk)}: các nhóm trôi khác nhau. Tìm khác biệt do set-up, ca, dao hoặc lô.`,
          ),
        );
      }
      if (et) {
        Et.push(
          a(
            `Only ${ht}: collect up to ${m ? "100 values" : "25 subgroups and 100 values"} over several shifts, then report again.`,
            `Mới có ${ht}: lấy thêm cho đủ ${m ? "100 số đo" : "25 nhóm và 100 số đo"}, trải qua nhiều ca, rồi báo cáo lại.`,
          ),
        );
      } else if (C.k >= o && C.ci[0] < o) {
        Et.push(
          a(
            `Lower 95% limit is ${M(C.ci[0], o)}, below ${o}: collect more values before promising the figure to a customer.`,
            `Cận dưới 95% là ${M(C.ci[0], o)}, thấp hơn ${o}: lấy thêm số đo trước khi cam kết với khách.`,
          ),
        );
      }
      if (!X && C.k >= o && _.length) {
        Et.push(
          a(
            `Now capable again (${C.g}: ${M(C.k, o)}). Write down what was changed and add it to the control plan so it does not come back.`,
            `Hiện đã đạt lại (${C.g}: ${M(C.k, o)}). Ghi rõ đã thay đổi gì và đưa vào control plan để không tái diễn.`,
          ),
        );
      }
      if (Z === null) {
        Et.push(
          a(
            "Add the %GRR of the measuring device: without it nobody can tell part variation from measuring error.",
            "Bổ sung %GRR của thiết bị đo: thiếu số này thì không tách được dao động chi tiết với sai số đo.",
          ),
        );
      }
      if (level === "ok") {
        Et.push(
          a(
            "Keep the current settings and control chart; report again next period.",
            "Giữ thông số và biểu đồ kiểm soát hiện tại; báo cáo lại ở kỳ sau.",
          ),
        );
      }
      if (d.some((t) => t.sig.length === 1)) {
        n.note(
          "A single signal can be chance: in simulation about 1 in 7 stable processes with 25 subgroups shows one. Look for a cause before changing the process.",
          "Chỉ một tín hiệu thì có thể là ngẫu nhiên: thử mô phỏng, khoảng 1 trong 7 quá trình ổn định với 25 nhóm vẫn có. Tìm nguyên nhân trước khi chỉnh quá trình.",
        );
      }
      d.forEach((t) =>
        n.stat(
          `${t.g}: Cp / Cpk / Ppk`,
          `${t.g}: Cp / Cpk / Ppk`,
          `${two(t.cp)} / ${M(t.k, o)} / ${M(t.pk, o)}  (n = ${t.n})`,
        ),
      );
      const Pt = Spc.coarse(C.v, i.lsl, i.usl);
      if (Pt) {
        n.note(...Pt);
      }
      return W(n, st, ct, a, Et, level, `${a("Process capability", "Năng lực quá trình")}: ${J}`, [
        `data = ${z(Object.fromEntries(d.map((t) => [t.g, t.v])))}`,
        "fig, ax = plt.subplots(figsize=(11, 5))",
        "ax.boxplot(list(data.values())); ax.set_xticks(range(1, len(data) + 1), list(data))",
        ...[i.lsl, i.usl].filter((t) => t !== null).map((t) => `ax.axhline(${t}, color="red", ls="--")`),
      ]);
    },
  });
  const _ = [1, 2, 3, 4, 5, 6];
  Extra.add("charreport", {
    group: "spc",
    name: ["Capability overview of several characteristics", "Tổng hợp năng lực nhiều đặc tính"],
    fn: "overview summary characteristics cmk cpk",
    controls: [
      ..._.flatMap((t) => [
        col("c" + t, `Characteristic ${t}`, `Đặc tính ${t}`, {
          pick: t - 1,
          optional: t > 1,
        }),
        text(
          "s" + t,
          `Limits ${t}: LSL ; USL (one may be empty)`,
          `Giới hạn ${t}: LSL ; USL (có thể trống một bên)`,
          "",
        ),
      ]),
      col("g", "Group column, optional", "Cột nhóm, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("gv", "Only this group", "Chỉ lấy nhóm này", ""),
      sel("ix", "Index", "Chỉ số", [
        ["mk", "Cm / Cmk", "Cm / Cmk"],
        ["pk", "Pp / Ppk", "Pp / Ppk"],
      ]),
      num("need", "Requirement", "Yêu cầu", 1.67),
      text(
        "cgk",
        "Cgk of the gauge (lower of Cg, Cgk), optional",
        "Cgk của thiết bị đo (số nhỏ hơn giữa Cg, Cgk), tuỳ chọn",
        "",
      ),
      ...HEAD,
      LANG,
    ],
    draw(t) {
      const a = speak(t);
      const i = t.n("need");
      const o = t.v.ix !== "pk";
      const l = o ? "Cm" : "Pp";
      const s = o ? "Cmk" : "Ppk";
      const h = t.v.g >= 0 ? t.text(t.v.g) : null;
      const c = String(t.v.gv || "").trim();
      if (!(i > 0)) {
        t.fail("The requirement must be positive.", "Mức yêu cầu phải là số dương.");
      }
      if (!!c && (!h || !h.includes(c))) {
        t.fail(`Group "${c}" was not found.`, `Không thấy nhóm "${c}".`);
      }
      const g = _.filter((e) => t.v["c" + e] >= 0)
        .map((a) => {
          const i = t.head[t.v["c" + a]];
          const o = String(t.v["s" + a] || "")
            .split(";")
            .map((t) => t.trim());
          const [lsl, usl] = [j(o[0]), j(o[1])];
          if (
            o.length !== 2 ||
            [lsl, usl].some((t) => t !== null && !Number.isFinite(t)) ||
            (lsl === null && usl === null) ||
            (lsl !== null && usl !== null && lsl >= usl)
          ) {
            t.fail(
              `Limits of "${i}": type LSL ; USL, for example 9 ; 11.2 or  ; 0.02`,
              `Giới hạn của "${i}": gõ LSL ; USL, ví dụ 9 ; 11.2 hoặc  ; 0.02`,
            );
          }
          const s = t.num(t.v["c" + a]).filter((t, e) => t !== null && (!c || h[e] === c));
          if (s.length < 10 || new Set(s).size < 2) {
            t.fail(
              `"${i}" needs at least 10 values that are not all equal.`,
              `"${i}" cần ít nhất 10 số đo không bằng nhau hết.`,
            );
          }
          const p = {
            lsl,
            usl,
            tl: o[0],
            tu: o[1],
          };
          return Object.assign(cap(s, p), {
            name: i,
            v: s,
            L: p,
            d: places(s),
            im: Core.imr(s),
            ad: Spc.andersonDarling(s),
          });
        })
        .sort((t, e) => t.k - e.k);
      const m = g.filter((t) => t.k < i);
      const d = r.gauge(t);
      const f = g.filter((t) => t.im.out.length || (t.ad && t.ad.p < 0.05));
      const level = m.length || d.bad ? "bad" : f.length ? "warn" : "ok";
      const y = sheet(t, 1200);
      const S = "right";
      let L = y.header(
        t.title || a("CAPABILITY OVERVIEW", "TỔNG HỢP NĂNG LỰC"),
        `${l} / ${s} · ${g.length} ${a("characteristics, worst first", "đặc tính, kém nhất xếp trên")}${c ? " · " + c : ""}`,
        {
          level,
          text: d.bad
            ? a("GAUGE NOT CAPABLE", "THIẾT BỊ ĐO CHƯA ĐẠT")
            : m.length
              ? a(`${m.length} NOT CAPABLE`, `${m.length} CHƯA ĐẠT`)
              : f.length
                ? a(`CAPABLE, CHECK ${f.length}`, `ĐẠT, KIỂM THÊM ${f.length}`)
                : a("ALL CAPABLE", "ĐẠT TẤT CẢ"),
        },
        V(t, a, [
          [a("Part", "Chi tiết"), t.v.part],
          [a("Machine / line", "Máy / dây chuyền"), t.v.mc],
          [a("Measuring device", "Thiết bị đo"), t.v.gauge],
          [a("Requirement", "Yêu cầu"), `${s} ≥ ${i}`],
        ]),
      );
      const E = Math.max(i * 1.5, ...g.map((t) => Math.min(t.ci[1], i * 2.2))) * 1.05;
      const A = 86;
      y.rect(0.016, 0.984, L, L + 24, NAVY);
      [
        [a("Characteristic / limits", "Đặc tính / giới hạn"), 0.026],
        [a("Values in order", "Số đo theo thứ tự"), 0.235],
        [a("Mean / s", "Trung bình / s"), 0.62, S],
        [l, 0.675, S],
        [`${s} (95%)`, 0.7],
        [a("Result", "Kết quả"), 0.974, S],
      ].forEach(([t, e, n]) =>
        y.say(e, L + 12, t, {
          size: 11,
          bold: true,
          color: "#fff",
          at: n,
        }),
      );
      L += 24;
      g.forEach((t, e) => {
        const color = t.k >= i ? F : BAD;
        const o = (e, n = t.d) => e.toFixed(n);
        y.rect(0.016, 0.984, L, L + A, e % 2 ? "#F5F5F5" : "#fff");
        y.rule(0.016, 0.984, L + A);
        y.rect(0.016, 0.02, L, L + A, color);
        y.say(0.028, L + 24, H(t.name, 24), {
          size: 13,
          bold: true,
        });
        y.say(0.028, L + 44, spec(t.L), {
          size: 11.5,
          color: MUTED,
        });
        y.say(0.028, L + 62, `n = ${t.n}`, {
          size: 11,
          color: MUTED,
        });
        const l = y.axis(
          0.235,
          0.525,
          L + 8,
          L + A - 8,
          {
            visible: false,
            range: [0, t.n + 1],
          },
          {
            visible: false,
            range: span(t.v, t.L, 0.08),
          },
        );
        y.put(l, {
          type: "scatter",
          mode: "lines+markers",
          x: t.v.map((t, e) => e + 1),
          y: t.v,
          line: {
            color: rgba(BLUE, 0.5),
            width: 1,
          },
          marker: {
            size: 3.5,
            color: t.v.map((e, n) => (t.im.out.includes(n) ? BAD : BLUE)),
          },
        });
        [t.L.lsl, t.L.usl].forEach(
          (t) =>
            t !== null &&
            y.seg(l, 0, 1, t, t, BAD, {
              px: true,
              dash: "dash",
              width: 1.2,
            }),
        );
        y.seg(l, 0, 1, t.m, t.m, F, {
          px: true,
          width: 1.2,
        });
        y.say(0.62, L + 34, o(t.m, t.d + 1), {
          at: S,
        });
        y.say(0.62, L + 54, o(t.s, t.d + 2), {
          at: S,
          size: 11.5,
          color: MUTED,
        });
        y.say(0.675, L + 43, two(t.both), {
          at: S,
          size: 13,
        });
        const r = y.axis(
          0.7,
          0.865,
          L + 12,
          L + A - 12,
          {
            visible: false,
            range: [0, E],
          },
          {
            visible: false,
            range: [-1, 1],
          },
        );
        y.area(r, i, E, 0, 1, "rgba(21,128,61,0.08)", {
          py: true,
        });
        y.seg(r, i, i, 0, 1, F, {
          py: true,
          dash: "dash",
        });
        y.put(r, {
          type: "scatter",
          mode: "lines",
          x: t.ci.map((t) => Math.min(E, t)),
          y: [0, 0],
          line: {
            color: rgba(color, 0.35),
            width: 9,
          },
        });
        y.put(r, {
          type: "scatter",
          mode: "markers",
          x: [Math.min(E, t.k)],
          y: [0],
          marker: {
            size: 11,
            color,
            line: {
              color: "#fff",
              width: 1.5,
            },
          },
        });
        y.say(0.974, L + 34, M(t.k, i), {
          at: S,
          size: 18,
          bold: true,
          color,
        });
        y.say(0.974, L + 58, t.k >= i ? "✔ " + a("capable", "đạt") : "✘ " + a("not capable", "chưa đạt"), {
          at: S,
          size: 11.5,
          bold: true,
          color,
        });
        L += A;
      });
      L += 12;
      const N = m.slice(0, 3).flatMap((t) =>
        advice(
          t,
          t.L,
          i,
          {
            p: l,
            k: s,
          },
          t.d + 1,
          a,
        ).map((e) => `${t.name}: ${e}`),
      );
      g.filter((t) => t.im.out.length)
        .slice(0, 2)
        .forEach((t) =>
          N.push(
            a(
              `${t.name}: part ${t.im.out
                .slice(0, 5)
                .map((t) => "#" + (t + 1))
                .join(", ")} outside the control limits, re-measure and find the cause.`,
              `${t.name}: chi tiết ${t.im.out
                .slice(0, 5)
                .map((t) => "#" + (t + 1))
                .join(", ")} vượt giới hạn kiểm soát, đo lại và tìm nguyên nhân.`,
            ),
          ),
        );
      g.filter((t) => t.ad && t.ad.p < 0.05)
        .slice(0, 2)
        .forEach((t) =>
          N.push(
            a(
              `${t.name}: not normal (p ${pText(t.ad.p)}), confirm the index with another distribution.`,
              `${t.name}: không theo phân bố chuẩn (p ${pText(t.ad.p)}), kiểm lại chỉ số bằng phân bố khác.`,
            ),
          ),
        );
      if (!N.length) {
        N.push(
          a(
            "All characteristics meet the requirement. Freeze the parameters and monitor the lowest one first.",
            "Mọi đặc tính đều đạt. Khoá thông số và ưu tiên theo dõi đặc tính thấp nhất.",
          ),
        );
      }
      if (d.bad) {
        N.splice(0, N.length, ...d.say(a));
      }
      if (g.some((t) => t.both === null)) {
        t.note(
          `One-sided limits have no ${l}: only ${s} applies.`,
          `Đặc tính chỉ có một giới hạn thì không có ${l}, chỉ xét ${s}.`,
        );
      }
      g.forEach((e) =>
        t.stat(
          `${e.name}: ${l} / ${s}`,
          `${e.name}: ${l} / ${s}`,
          `${two(e.both)} / ${M(e.k, i)}  (${two(e.ci[0])} … ${two(e.ci[1])})`,
        ),
      );
      return W(t, y, L, a, N, level, a("Capability overview", "Tổng hợp năng lực"), [
        `names, k = ${z(g.map((t) => t.name))}, ${z(g.map((t) => t.k))}`,
        "fig, ax = plt.subplots(figsize=(9, 5))",
        "ax.barh(names, k); ax.invert_yaxis()",
        `ax.axvline(${i}, color="green", ls="--")`,
      ]);
    },
  });
  Extra.add("shiftreport", {
    group: "spc",
    name: ["Start-of-shift release report", "Báo cáo release đầu ca"],
    fn: "shift line release first piece start",
    controls: [
      col("a", "First sample column", "Cột mẫu đầu tiên", {
        pick: 2,
      }),
      col("b", "Last sample column", "Cột mẫu cuối cùng", {
        pick: 6,
      }),
      col("l", "LSL column", "Cột LSL", {
        pick: 0,
        optional: true,
      }),
      col("u", "USL column", "Cột USL", {
        pick: 1,
        optional: true,
      }),
      col("k", "Characteristic column", "Cột đặc tính", {
        any: true,
      }),
      col("d", "Date column", "Cột ngày", {
        any: true,
      }),
      col("s", "Shift column", "Cột ca", {
        any: true,
      }),
      ...Y("part", "mc", "who"),
      LANG,
    ],
    draw(t) {
      const e = speak(t);
      const { a: n, b: a, l: i, u: o } = t.v;
      if (!(a >= n) || !!(a - n > 24)) {
        t.fail(
          "Sample columns must sit next to each other, first before last (up to 25).",
          "Các cột mẫu phải nằm cạnh nhau, cột đầu trước cột cuối (tối đa 25).",
        );
      }
      if (i < 0 && o < 0) {
        t.fail("Choose the LSL and/or USL column.", "Hãy chọn cột LSL và/hoặc USL.");
      }
      const l = Array.from(
        {
          length: a - n + 1,
        },
        (e, a) => t.num(n + a),
      );
      const r = t.num(i);
      const s = t.num(o);
      const h = t.text(t.v.k);
      const c = t.text(t.v.d);
      const g = t.text(t.v.s);
      const m = h
        .map((t, e) => ({
          c: t,
          slot: `${c[e]} · ${g[e]}`,
          d: c[e],
          s: g[e],
          v: l.map((t) => t[e]).filter((t) => t !== null),
          lo: r[e] ?? null,
          hi: s[e] ?? null,
        }))
        .filter((t) => t.c && t.v.length && (t.lo !== null || t.hi !== null));
      if (m.length < 2) {
        t.fail("No complete rows.", "Không có dòng đủ dữ liệu.");
      }
      m.forEach((t) => {
        t.ng = t.v.filter((e) => (t.lo !== null && e < t.lo) || (t.hi !== null && e > t.hi)).length;
        const e = Math.min(
          ...t.v.flatMap((e) => [t.lo === null ? Infinity : e - t.lo, t.hi === null ? Infinity : t.hi - e]),
        );
        const n = t.lo !== null && t.hi !== null ? (t.hi - t.lo) / 2 : Math.abs(t.hi ?? t.lo);
        t.use = (1 - e / n) * 100;
        t.near = !t.ng && t.use > 75;
      });
      const d = U(m.map((t) => t.c));
      const f = U(m.map((t) => t.slot));
      if (d.length > 6 || f.length > 62) {
        t.fail(
          "At most 6 characteristics and 62 shifts in one report.",
          "Tối đa 6 đặc tính và 62 ca trong một báo cáo.",
        );
      }
      const $ = m.filter((t) => t.ng);
      const y = m.filter((t) => t.near);
      const x = m.filter((t) => t.slot === f[f.length - 1]).every((t) => !t.ng);
      const C = U($.map((t) => t.slot));
      const level = x ? ($.length ? "warn" : "ok") : "bad";
      const M = sheet(t, 1500);
      let L = M.header(
        t.title || e("START-OF-SHIFT RELEASE", "BÁO CÁO RELEASE ĐẦU CA"),
        `${f[0]} → ${f[f.length - 1]}`,
        {
          level,
          text: x ? e("LAST SHIFT: OK", "CA CUỐI: ĐẠT") : e("LAST SHIFT: STOP", "CA CUỐI: DỪNG"),
        },
        V(t, e, [
          [e("Part", "Chi tiết"), t.v.part],
          [e("Line", "Dây chuyền"), t.v.mc],
        ]),
      );
      L = M.tiles(L, [
        [
          e("Shifts released first time", "Ca đạt ngay lần đầu"),
          `${(((f.length - C.length) * 100) / f.length).toFixed(1)}%`,
          `${f.length - C.length} / ${f.length}`,
          C.length ? "warn" : "ok",
        ],
        [e("Shifts stopped", "Ca phải dừng"), String(C.length), C[0] || "—", C.length ? "bad" : "ok"],
        [
          e("Parts out of spec", "Mẫu ngoài giới hạn"),
          String(sum($.map((t) => t.ng))),
          `/ ${sum(m.map((t) => t.v.length))}`,
          $.length ? "bad" : "ok",
        ],
        [
          e("Close to a limit", "Sát giới hạn"),
          String(y.length),
          e("uses over 75% of tolerance", "dùng quá 75% dung sai"),
          y.length ? "warn" : "ok",
        ],
      ]);
      const O = 34 + d.length * 26 + 30;
      M.panel(
        0.016,
        0.984,
        L,
        L + O,
        e("Release matrix", "Bảng trạng thái release"),
        `■ ${e("ok", "đạt")}   ▲ ${e("close", "sát")}   ✘ ${e("stop", "dừng")}`,
      );
      const P = Math.ceil(f.length / 6);
      const A = M.axis(
        0.19,
        0.974,
        L + 32,
        L + O - 26,
        Object.assign({}, D(t, f), {
          tickvals: f.map((t, e) => e).filter((t) => t % P === 0),
          ticktext: f.filter((t, e) => e % P === 0).map(t.safe),
          tickangle: 0,
          showline: false,
        }),
        {
          range: [d.length - 0.5, -0.5],
          tickvals: d.map((t, e) => e),
          ticktext: d.map((e) => t.safe(H(e, 22))),
          showgrid: false,
          showline: false,
        },
      );
      M.put(A, {
        type: "heatmap",
        x: f.map((t, e) => e),
        y: d.map((t, e) => e),
        z: d.map((t) =>
          f.map((e) => {
            const n = m.filter((n) => n.c === t && n.slot === e);
            if (n.length) {
              return Math.max(...n.map((t) => (t.ng ? 2 : t.near ? 1 : 0)));
            } else {
              return null;
            }
          }),
        ),
        zmin: 0,
        zmax: 2,
        xgap: 2,
        ygap: 3,
        showscale: false,
        colorscale: [
          [0, "#B7F3C2"],
          [0.33, "#B7F3C2"],
          [0.34, "#FFE270"],
          [0.66, "#FFE270"],
          [0.67, BAD],
          [1, BAD],
        ],
        hovertemplate: "%{x} · %{y}<extra></extra>",
      });
      const N = (t) => `${t.slot}\0${t.c}`;
      const F = new Set($.map(N));
      const q = (t) => [...new Map(t.map((t) => [N(t), t])).values()];
      q($).forEach((t) =>
        M.mark(A, f.indexOf(t.slot), d.indexOf(t.c), "✘", {
          color: "#fff",
          size: 12,
        }),
      );
      q(y.filter((t) => !F.has(N(t)))).forEach((t) =>
        M.mark(A, f.indexOf(t.slot), d.indexOf(t.c), "▲", {
          color: WARN,
          size: 9,
        }),
      );
      L += O + 12;
      d.forEach((t, n) => {
        const a = m.filter((e) => e.c === t);
        const i = {
          lsl: a[0].lo,
          usl: a[0].hi,
        };
        const o = a.every((t) => t.lo === i.lsl && t.hi === i.usl);
        places(a.flatMap((t) => t.v));
        M.panel(
          0.016,
          0.984,
          L,
          L + 150,
          t,
          o ? spec(i) : e("limits differ by row", "giới hạn khác nhau theo dòng"),
        );
        const l = M.axis(
          0.078,
          0.974,
          L + 32,
          L + 138,
          {
            range: [-0.8, f.length - 0.2],
            showticklabels: false,
          },
          {
            range: span(
              a.flatMap((t) => t.v),
              i,
              0.14,
            ),
            nticks: 4,
          },
        );
        M.put(l, {
          type: "scatter",
          mode: "lines",
          x: a.flatMap((t) => {
            const e = f.indexOf(t.slot);
            return [e, e, null];
          }),
          y: a.flatMap((t) => [Math.min(...t.v), Math.max(...t.v), null]),
          line: {
            color: rgba(K[n], 0.35),
            width: 5,
          },
        });
        M.put(l, {
          type: "scatter",
          mode: "lines+markers",
          x: a.map((t) => f.indexOf(t.slot)),
          y: a.map((t) => mean(t.v)),
          line: {
            color: K[n],
            width: 1.3,
          },
          marker: {
            size: 6,
            color: a.map((t) => (t.ng ? BAD : K[n])),
          },
        });
        if (o) {
          specLines(M, l, i, "y");
        }
        a.filter((t) => t.ng)
          .slice(0, 3)
          .forEach((t) =>
            M.mark(l, f.indexOf(t.slot), mean(t.v), t.slot, {
              color: BAD,
              arrow: [54, 14],
              bg: "rgba(255,255,255,0.85)",
            }),
          );
        L += 160;
      });
      const I = (t) => {
        const n = m.filter((e) => N(e) === N(t));
        if (n.length > 1) {
          return e(` (check ${n.indexOf(t) + 1})`, ` (lần kiểm ${n.indexOf(t) + 1})`);
        } else {
          return "";
        }
      };
      const j = $.slice(0, 8).map((t) => {
        const n = mean(t.v);
        const a = t.lo !== null && t.hi !== null ? (t.lo + t.hi) / 2 : null;
        const i = m.filter((e) => e.c === t.c && f.indexOf(e.slot) < f.indexOf(t.slot)).pop();
        const o = places(t.v);
        return e(
          `${t.slot}, ${t.c}${I(t)}: ${t.ng}/${t.v.length} parts out of spec (mean ${n.toFixed(o)}). Stop, ${a !== null ? `correct by ${(a - n).toFixed(o)}, ` : ""}measure 5 new parts, then release. Sort everything made since ${i ? i.slot : "the last good release"}.`,
          `${t.slot}, ${t.c}${I(t)}: ${t.ng}/${t.v.length} mẫu ngoài giới hạn (trung bình ${n.toFixed(o)}). Dừng, ${a !== null ? `chỉnh ${(a - n).toFixed(o)}, ` : ""}đo lại 5 mẫu mới rồi mới release. Lọc hàng làm từ ${i ? i.slot : "lần release đạt gần nhất"}.`,
        );
      });
      if ($.length > 8) {
        const t = [...new Set($.slice(8).map((t) => `${t.slot}, ${t.c}`))];
        const n = t.slice(0, 6).join("; ") + (t.length > 6 ? "…" : "");
        j.push(
          e(
            `${$.length - 8} more checks out of spec: ${n}. Handle them the same way.`,
            `Còn ${$.length - 8} lần kiểm nữa có mẫu ngoài giới hạn: ${n}. Xử lý như trên.`,
          ),
        );
      }
      y.sort((t, e) => e.use - t.use)
        .slice(0, 2)
        .forEach((t) =>
          j.push(
            e(
              `${t.slot}, ${t.c}${I(t)}: still OK but uses ${t.use.toFixed(0)}% of the tolerance, check the setting before it goes out.`,
              `${t.slot}, ${t.c}${I(t)}: vẫn đạt nhưng đã dùng ${t.use.toFixed(0)}% dung sai, kiểm lại thông số trước khi vượt.`,
            ),
          ),
        );
      if (!j.length) {
        j.push(
          e(
            "Every shift released first time. Keep the current start-up check.",
            "Mọi ca đều đạt ngay lần đầu. Giữ cách kiểm đầu ca hiện tại.",
          ),
        );
      }
      if (m.length < d.length * f.length) {
        j.push(
          e(
            d.length * f.length - m.length + " checks are missing in the table.",
            `Thiếu ${d.length * f.length - m.length} lần kiểm trong bảng.`,
          ),
        );
      }
      t.stat("Shifts released first time", "Ca đạt ngay lần đầu", `${f.length - C.length} / ${f.length}`);
      t.stat("Shifts stopped", "Ca phải dừng", C.join(", ") || "0");
      return W(t, M, L, e, j, level, e("Start-of-shift release", "Release đầu ca"), [
        `m = ${z(d.map((t) => m.filter((e) => e.c === t).map((t) => mean(t.v))))}`,
        `fig, ax = plt.subplots(${d.length}, 1, figsize=(10, ${d.length * 2.4}), squeeze=False)`,
        'for a, v in zip(ax[:, 0], m): a.plot(v, "o-")',
      ]);
    },
  });
  Extra.add("gaugesheet", {
    group: "spc",
    name: ["Gauge capability report: Cg, Cgk", "Báo cáo năng lực thiết bị đo: Cg, Cgk"],
    fn: "gauge type 1 report cg cgk",
    controls: [
      col("c", "Repeated readings of one reference part", "Cột số đo lặp trên 1 mẫu chuẩn", {
        pick: 1,
      }),
      text("ref", "Reference value", "Giá trị chuẩn của mẫu", ""),
      text("tol", "Tolerance (USL − LSL)", "Dung sai (USL − LSL)", ""),
      num("need", "Required Cg, Cgk", "Cg, Cgk yêu cầu", 1.33),
      text("res", "Resolution (optional)", "Độ phân giải (tuỳ chọn)", ""),
      ...Y("part", "gauge", "who"),
      LANG,
    ],
    draw(e) {
      const a = speak(e);
      const i = e.num(e.v.c).filter((t) => t !== null);
      const o = j(e.v.ref);
      const l = j(e.v.tol);
      const r = e.n("need");
      const s = j(e.v.res);
      if (o === null || !Number.isFinite(o)) {
        e.fail("Enter the reference value.", "Hãy nhập giá trị chuẩn của mẫu.");
      }
      if (!(l > 0)) {
        e.fail("Enter the tolerance (a positive number).", "Hãy nhập dung sai (số dương).");
      }
      if (!(r > 0)) {
        e.fail("The requirement must be positive.", "Mức yêu cầu phải là số dương.");
      }
      if (i.length < 10 || new Set(i).size < 2) {
        e.fail(
          "Needs at least 10 readings that are not all equal.",
          "Cần ít nhất 10 lần đo không bằng nhau hết.",
        );
      }
      const h = mean(i);
      const c = L(i);
      const g = h - o;
      const m = (l * 0.2) / (c * 6);
      const d = (l * 0.1 - Math.abs(g)) / (c * 3);
      const f = Extra.stats.ttest1(i, o, "two", 0.95);
      const k = Math.max(places(i), places([o]));
      const $ = (t, e = k) => t.toFixed(e);
      const b = m >= r && d >= r;
      const x = s === null || s <= l * 0.05 * 1.000000001;
      const M = Core.imr(i);
      const E = i.length < 25;
      const level = b && x ? (M.out.length || E ? "warn" : "ok") : "bad";
      const N = sheet(e, 1200);
      const B = l * 0.1;
      const q = Math.max((c * 6 * r) / 0.2, (c * 3 * r + Math.abs(g)) / 0.1);
      let I = N.header(
        e.title || a("GAUGE CAPABILITY REPORT", "BÁO CÁO NĂNG LỰC THIẾT BỊ ĐO"),
        `Cg / Cgk · ${i.length} ${a("repeated readings on one reference part", "lần đo lặp trên một mẫu chuẩn")}`,
        {
          level,
          text:
            level === "bad"
              ? a("NOT CAPABLE", "CHƯA ĐẠT")
              : level === "warn"
                ? E
                  ? a("PRELIMINARY, MEASURE MORE", "SƠ BỘ, CẦN ĐO THÊM")
                  : a("CAPABLE, CHECK", "ĐẠT, CẦN XEM LẠI")
                : a("CAPABLE", "ĐẠT"),
        },
        V(e, a, [
          [a("Measuring device", "Thiết bị đo"), e.v.gauge],
          [a("Part / characteristic", "Chi tiết / đặc tính"), e.v.part || e.head[e.v.c]],
          [a("Reference value", "Giá trị chuẩn"), String(e.v.ref)],
          [a("Tolerance", "Dung sai"), String(e.v.tol)],
          [a("Resolution", "Độ phân giải"), s === null ? "" : String(s)],
          [a("Requirement", "Yêu cầu"), `Cg, Cgk ≥ ${r}`],
        ]),
      );
      I = N.tiles(I, [
        ["Cg", two(m), a("repeatability", "độ lặp lại"), m >= r ? "ok" : "bad"],
        ["Cgk", two(d), a("with bias", "gồm độ chệch"), d >= r ? "ok" : "bad"],
        [
          a("Bias", "Độ chệch"),
          `${g > 0 ? "+" : ""}${$(g, k + 1)}`,
          `${((Math.abs(g) * 100) / l).toFixed(2)}% ${a("of tolerance", "dung sai")}`,
          "",
        ],
        [
          a("Bias, p", "Độ chệch, p"),
          pText(f.p),
          f.p < 0.05 ? a("significant", "có ý nghĩa thống kê") : a("not significant", "không có ý nghĩa"),
          f.p < 0.05 ? "warn" : "ok",
        ],
        [
          a("Resolution", "Độ phân giải"),
          s === null ? "—" : `${((s * 100) / l).toFixed(2)}%`,
          a("of tolerance, max 5%", "của dung sai, tối đa 5%"),
          s === null ? "" : x ? "ok" : "bad",
        ],
        [
          a("Smallest tolerance", "Dung sai nhỏ nhất"),
          $(q),
          a("this gauge can serve", "thiết bị này dùng được"),
        ],
      ]);
      N.panel(
        0.016,
        0.984,
        I,
        I + 250,
        a("Readings in order", "Số đo theo thứ tự"),
        a("dashed: reference ± 10% tolerance", "nét đứt: giá trị chuẩn ± 10% dung sai"),
      );
      const K = N.axis(
        0.085,
        0.972,
        I + 34,
        I + 222,
        {
          range: [0, i.length + 1],
          nticks: 11,
        },
        {
          range: span(
            i,
            {
              lsl: o - B,
              usl: o + B,
            },
            0.14,
          ),
          nticks: 7,
          tickformat: `.${Math.max(0, k - 1)}f`,
        },
      );
      N.area(K, 0, 1, o - B, o + B, "rgba(21,128,61,0.05)", {
        px: true,
      });
      [
        [o + B, "+10% T", "bottom"],
        [o - B, "−10% T", "top"],
      ].forEach(([t, e, n]) => {
        N.seg(K, 0, 1, t, t, BAD, {
          px: true,
          dash: "dash",
          above: true,
        });
        N.mark(K, 1, t, `${e} ${$(t)}`, {
          px: true,
          at: "right",
          v: n,
          color: BAD,
          dx: -3,
        });
      });
      N.seg(K, 0, 1, o, o, F, {
        px: true,
      });
      N.mark(K, 0, o, a("reference", "giá trị chuẩn"), {
        px: true,
        at: "left",
        v: "top",
        color: F,
        dx: 3,
        dy: -8,
      });
      N.seg(K, 0, 1, h, h, BLUE, {
        px: true,
        dash: "dot",
      });
      N.put(K, {
        type: "scatter",
        mode: "lines+markers",
        x: i.map((t, e) => e + 1),
        y: i,
        line: {
          color: rgba(BLUE, 0.5),
          width: 1.2,
        },
        marker: {
          size: 5.5,
          color: i.map((t, e) => (M.out.includes(e) ? BAD : BLUE)),
        },
      });
      I += 262;
      N.panel(0.016, 0.46, I, I + 220, a("Distribution", "Phân bố"), `s = ${$(c, k + 2)}`);
      N.panel(0.472, 0.984, I, I + 220, a("Result against requirement", "Kết quả so với yêu cầu"), `≥ ${r}`);
      const U = N.axis(
        0.05,
        0.45,
        I + 34,
        I + 192,
        {
          nticks: 5,
          tickformat: `.${k}f`,
        },
        {
          nticks: 5,
          rangemode: "tozero",
        },
      );
      histogram(N, U, i, h, c, BLUE);
      N.seg(U, o, o, 0, 1, F, {
        py: true,
      });
      N.seg(U, h, h, 0, 1, BLUE, {
        py: true,
        dash: "dot",
      });
      const H = N.axis(
        0.52,
        0.972,
        I + 34,
        I + 192,
        {
          range: [Math.min(0, d), Math.max(m, r) * 1.2],
          nticks: 6,
        },
        {
          range: [-0.6, 1.6],
          tickvals: [1, 0],
          ticktext: ["Cg", "Cgk"],
          showgrid: false,
        },
      );
      [m, d].forEach((t, e) => {
        N.put(H, {
          type: "bar",
          orientation: "h",
          y: [1 - e],
          x: [t],
          width: 0.45,
          marker: {
            color: rgba(t >= r ? F : BAD, 0.75),
          },
        });
        N.mark(H, Math.max(t, 0), 1 - e, two(t), {
          at: "left",
          dx: 6,
          size: 13,
          color: t >= r ? F : BAD,
        });
      });
      N.seg(H, r, r, 0, 1, NAVY, {
        py: true,
        dash: "dash",
        above: true,
      });
      I += 232;
      const D = [];
      if (!x) {
        D.push(
          a(
            "Resolution is coarser than 5% of the tolerance: choose a finer device.",
            "Độ phân giải thô hơn 5% dung sai: chọn thiết bị mịn hơn.",
          ),
        );
      }
      if (m < r) {
        D.push(
          a(
            `Repeatability too poor: s must drop from ${$(c, k + 2)} to ${$((l * 0.2) / 6 / r, k + 2)}. Check fixture, contact force, cleaning and temperature.`,
            `Độ lặp lại kém: s phải giảm từ ${$(c, k + 2)} xuống ${$((l * 0.2) / 6 / r, k + 2)}. Kiểm đồ gá, lực đo, vệ sinh và nhiệt độ.`,
          ),
        );
      } else if (d < r) {
        D.push(
          a(
            `Repeatability is fine, bias is too large: adjust by ${$(-g, k + 1)} and calibrate again.`,
            `Độ lặp lại tốt nhưng độ chệch lớn: chỉnh ${$(-g, k + 1)} và hiệu chuẩn lại.`,
          ),
        );
      }
      if (f.p < 0.05 && d >= r) {
        D.push(
          a(
            `Bias ${$(g, k + 1)} is statistically real but small (${((Math.abs(g) * 100) / l).toFixed(2)}% of tolerance): no correction needed, watch it in the stability check.`,
            `Độ chệch ${$(g, k + 1)} là có thật nhưng nhỏ (${((Math.abs(g) * 100) / l).toFixed(2)}% dung sai): chưa cần chỉnh, theo dõi ở phép kiểm ổn định.`,
          ),
        );
      }
      if (M.out.length) {
        D.push(
          a(
            `Reading ${M.out
              .slice(0, 5)
              .map((t) => "#" + (t + 1))
              .join(", ")} is outside the control limits: check for dirt or a handling error.`,
            `Lần đo ${M.out
              .slice(0, 5)
              .map((t) => "#" + (t + 1))
              .join(", ")} vượt giới hạn kiểm soát: kiểm bụi bẩn hoặc lỗi thao tác.`,
          ),
        );
      }
      if (b && x && 20 / m > 10) {
        D.push(
          a(
            `Repeatability alone already uses ${(20 / m).toFixed(1)}% of the tolerance (6s): Gage R&R cannot be lower than that, so it may end up conditional although Cg passes.`,
            `Riêng độ lặp lại đã chiếm ${(20 / m).toFixed(1)}% dung sai (6s): Gage R&R không thể nhỏ hơn mức này, nên có thể chỉ đạt có điều kiện dù Cg đạt.`,
          ),
        );
      }
      if (b && x) {
        D.push(
          a(
            "Next: Gage R&R with real parts and operators, then set the stability check interval.",
            "Bước tiếp: làm Gage R&R với chi tiết và người đo thật, rồi đặt chu kỳ kiểm ổn định.",
          ),
        );
      }
      if (E) {
        D.unshift(
          a(
            `Only ${i.length} readings: this result is preliminary. Take 50 readings before declaring the gauge capable.`,
            `Mới có ${i.length} lần đo: kết quả chỉ là sơ bộ. Đo đủ 50 lần rồi mới kết luận thiết bị đo đạt.`,
          ),
        );
      } else if (i.length < 50) {
        D.push(
          a(
            `${i.length} readings: usable, but the usual Type 1 study has 50. Check what the customer requires.`,
            `${i.length} lần đo: dùng được, nhưng Type 1 thường đo 50 lần. Xem lại yêu cầu của khách.`,
          ),
        );
      }
      e.stat("Cg / Cgk", "Cg / Cgk", `${m.toFixed(3)} / ${d.toFixed(3)}`);
      e.stat("Mean / s", "Trung bình / s", `${$(h, k + 1)} / ${$(c, k + 2)}`);
      e.stat("Bias / p", "Độ chệch / p", `${$(g, k + 1)} / ${pText(f.p)}`);
      e.note(
        "Cg uses 20% of the tolerance over 6s; Cgk uses 10% of the tolerance over 3s.",
        "Cg dùng 20% dung sai chia 6s; Cgk dùng 10% dung sai chia 3s.",
      );
      return W(e, N, I, a, D, level, a("Gauge capability", "Năng lực thiết bị đo"), [
        `v = np.array(${z(i)}); ref, T = ${o}, ${l}`,
        'fig, ax = plt.subplots(figsize=(10, 5)); ax.plot(v, "o-")',
        'for q, c in ((ref, "green"), (ref + 0.1 * T, "red"), (ref - 0.1 * T, "red")): ax.axhline(q, color=c)',
      ]);
    },
  });
  Extra.add("grrsheet", {
    group: "spc",
    name: ["Gage R&R report (6 panels)", "Báo cáo Gage R&R (6 hình)"],
    fn: "gage r&r report msa",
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
      text("tol", "Tolerance (USL − LSL), optional", "Dung sai (USL − LSL), tuỳ chọn", ""),
      num("alpha", "Alpha to remove interaction", "Ngưỡng gộp tương tác", 0.05),
      text("cg", "Cg of the same device, optional", "Cg của cùng thiết bị, tuỳ chọn", ""),
      ...Y("gauge", "who"),
      LANG,
    ],
    draw(e) {
      const n = speak(e);
      const a = e.num(e.v.y);
      const i = a.map((t) => t !== null);
      const o = (t) => t.filter((t, e) => i[e]);
      const l = o(e.text(e.v.part));
      const r = o(e.text(e.v.op));
      const g = o(a);
      const m = j(e.v.tol);
      const d = e.n("alpha");
      if (m !== null && !(m > 0)) {
        e.fail("Tolerance must be a positive number or empty.", "Dung sai phải là số dương hoặc để trống.");
      }
      if (!(d >= 0) || !(d <= 1)) {
        e.fail("Alpha must be between 0 and 1.", "Ngưỡng alpha phải từ 0 đến 1.");
      }
      const f = Extra.gage(l, r, g, d);
      if (!f) {
        e.fail(
          "Needs a balanced study: every operator measures every part the same number (≥ 2) of times.",
          "Cần thiết kế cân bằng: mỗi người đo mọi chi tiết cùng số lần (≥ 2).",
        );
      }
      if (f.O.length > 6 || f.P.length > 30) {
        e.fail("At most 6 operators and 30 parts.", "Tối đa 6 người đo và 30 chi tiết.");
      }
      if (!(f.total > 0)) {
        e.fail("All values are equal.", "Mọi số đo bằng nhau.");
      }
      const k = (t) => Math.sqrt(t / f.total) * 100;
      const $ = (t) => (m === null ? null : (Math.sqrt(t) * 600) / m);
      const b = (t) => (t === null ? "—" : t.toFixed(1) + "%");
      const v = m === null ? k(f.grr) : $(f.grr);
      const y = (t) => (t === null ? "" : t <= 10 ? "ok" : t <= 30 ? "warn" : "bad");
      const x = y(v);
      const T = places(g);
      const M = (t, e = T) => t.toFixed(e);
      const L = (t, e) => f.cells.get(`${e}\0${t}`);
      const E = f.O.map((t) => f.P.map((e) => Math.max(...L(t, e)) - Math.min(...L(t, e))));
      const A = f.O.map((t) => f.P.map((e) => mean(L(t, e))));
      const N = mean(E.flat());
      const B = [0, 0, 1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078][f.r];
      const q = [0, 0, 0.853, 0.888, 0.88, 0.864, 0.848, 0.833, 0.82, 0.808, 0.797][f.r];
      if (!B) {
        e.fail("At most 10 repeats.", "Tối đa 10 lần lặp.");
      }
      const I = mean(g);
      const Y = (N * 3) / B / Math.sqrt(f.r);
      const _ = I + Y;
      const X = I - Y;
      const J = N * (1 + (q * 3) / B);
      const Z = sheet(e, 1800);
      const tt = f.O.flatMap((t, e) =>
        f.P.map((n, a) => (E[e][a] > J * 1.000000001 ? `${H(n, 8)} (${H(t, 10)})` : "")).filter(Boolean),
      );
      const et = tt.length;
      const nt = A.flat().filter((t) => t > _ || t < X).length / A.flat().length;
      const at = U(g).sort((t, e) => t - e);
      const it = Math.min(...at.slice(1).map((t, e) => t - at[e]));
      const ot = m === null ? null : (it * 100) / m;
      const lt = f.P.length < 10 || f.O.length < 3;
      const rt = f.pInter !== null && !f.pooled;
      const level = x === "ok" && (lt || et > 1) ? "warn" : x;
      let ht = Z.header(
        e.title || n("GAGE R&R REPORT", "BÁO CÁO GAGE R&R"),
        `${f.P.length} ${n("parts", "chi tiết")} × ${f.O.length} ${n("operators", "người đo")} × ${f.r} ${n("repeats", "lần lặp")} · ANOVA, ${n(`interaction pooled when p > ${d}`, `gộp tương tác khi p > ${d}`)}`,
        {
          level,
          text:
            level === "ok"
              ? n("CAPABLE", "ĐẠT")
              : level === "warn"
                ? n("CONDITIONAL", "CÓ ĐIỀU KIỆN")
                : n("NOT CAPABLE", "CHƯA ĐẠT"),
        },
        V(e, n, [
          [n("Measuring device", "Thiết bị đo"), e.v.gauge],
          [n("Characteristic", "Đặc tính"), e.head[e.v.y]],
          [n("Tolerance", "Dung sai"), m === null ? n("not given", "không nhập") : String(e.v.tol)],
          [n("Judged by", "Kết luận theo"), m === null ? "%StudyVar" : "%Tolerance (6σ)"],
          [n("Guide", "Mốc"), "≤ 10% · 10–30% · > 30%"],
          [
            n("Interaction", "Tương tác"),
            f.pInter === null ? "—" : `p = ${pText(f.pInter)}${f.pooled ? n(", pooled", ", đã gộp") : ""}`,
          ],
        ]),
      );
      ht = Z.tiles(ht, [
        ["GRR %Tolerance", b($(f.grr)), "6σ", y($(f.grr))],
        ["GRR %StudyVar", b(k(f.grr)), n("of total variation", "của biến động tổng"), y(k(f.grr))],
        [
          "ndc",
          f.ndc === null ? "—" : String(f.ndc),
          n("needs ≥ 5", "cần ≥ 5"),
          f.ndc >= 5 ? "ok" : m === null ? "bad" : "warn",
        ],
        [
          n("Repeatability", "Độ lặp lại"),
          b(m === null ? k(f.repeat) : $(f.repeat)),
          n("device", "do thiết bị"),
        ],
        [
          n("Reproducibility", "Độ tái lập"),
          b(m === null ? k(f.reprod) : $(f.reprod)),
          n("operators", "do người đo"),
        ],
      ]);
      const ct =
        m === null ? n("of the total variation", "biến động tổng") : n("of the tolerance", "dung sai");
      const pt =
        f.repeat >= f.reprod
          ? n("mostly from the device", "phần lớn do thiết bị")
          : n("mostly from the operators", "phần lớn do người đo");
      const gt = [
        lt
          ? n(
              `the study is small (${f.P.length} parts, ${f.O.length} operators)`,
              `nghiên cứu còn nhỏ (${f.P.length} chi tiết, ${f.O.length} người)`,
            )
          : "",
        et > 1 ? n(`${et} repeat ranges are above the limit`, `có ${et} độ rộng R vượt giới hạn`) : "",
      ].filter(Boolean);
      const mt = [
        et === 1
          ? n(
              `the repeats of ${tt[0]} differ too much, measure that part again`,
              `các lần lặp ở ${tt[0]} chênh nhiều, nên đo lại chi tiết đó`,
            )
          : "",
        f.ndc < 5
          ? n(
              `ndc ${f.ndc} is below 5, so it cannot follow small process changes`,
              `ndc ${f.ndc} dưới 5 nên khó thấy thay đổi nhỏ của quá trình`,
            )
          : "",
        rt
          ? n("some operators measure certain parts differently", "có người đo khác hẳn ở vài chi tiết")
          : "",
      ].filter(Boolean);
      ht = conclude(
        Z,
        ht,
        n,
        level,
        (x === "ok"
          ? n(
              `Measuring error takes ${b(v)} ${ct}, within 10%`,
              `Sai số đo chiếm ${b(v)} ${ct}, trong mức 10%`,
            ) +
            (gt.length
              ? n(`, but this is not final: ${gt.join("; ")}.`, `, nhưng chưa thể chốt vì: ${gt.join("; ")}.`)
              : n(
                  ": the device can be used for this characteristic.",
                  ": dùng được thiết bị cho đặc tính này.",
                ))
          : (x === "warn"
              ? n(
                  `Measuring error takes ${b(v)} ${ct} (10 to 30%), ${pt}: use only under agreed conditions.`,
                  `Sai số đo chiếm ${b(v)} ${ct} (mức 10 đến 30%), ${pt}: chỉ dùng khi đã thống nhất điều kiện.`,
                )
              : n(
                  `Measuring error takes ${b(v)} ${ct}, above 30%, ${pt}: do not use this device to accept parts or to calculate Cpk.`,
                  `Sai số đo chiếm ${b(v)} ${ct}, vượt 30%, ${pt}: không dùng thiết bị này để nhận hàng hay tính Cpk.`,
                )) +
            (gt.length ? n(` Also note: ${gt.join("; ")}.`, ` Lưu ý thêm: ${gt.join("; ")}.`) : "")) +
          (mt.length ? n(` Note: ${mt.join("; ")}.`, ` Chú ý: ${mt.join("; ")}.`) : ""),
      );
      const ut = n("met", "đạt");
      ht = trust(Z, ht, n, n("Can this result be trusted?", "Kết quả này có đáng tin không?"), [
        [
          n("Size of the study", "Quy mô nghiên cứu"),
          `${f.P.length} × ${f.O.length} × ${f.r}`,
          n("10 parts × 3 operators × 2 repeats or more", "từ 10 chi tiết × 3 người × 2 lần"),
          lt ? judge("warn", n("small", "còn nhỏ")) : judge("ok", ut),
        ],
        [
          n("Repeats consistent", "Các lần lặp ổn định"),
          et ? H(tt.join(", "), 44) : n("no range above UCL", "không R nào vượt UCL"),
          n("no range above UCL", "không R nào vượt UCL"),
          et ? judge("warn", n("measure again", "đo lại")) : judge("ok", ut),
        ],
        [
          n("Parts cover the range", "Chi tiết trải đủ rộng"),
          `${(nt * 100).toFixed(0)}% ${n("of averages outside the limits", "trung bình nằm ngoài giới hạn")}`,
          n("half or more", "từ một nửa trở lên"),
          nt >= 0.5 ? judge("ok", ut) : judge("warn", n("parts too alike", "chi tiết quá giống nhau")),
        ],
        [
          n("Operators agree on every part", "Mọi người đo giống nhau trên từng chi tiết"),
          f.pInter === null
            ? "—"
            : `${n("interaction", "tương tác")} p ${f.pInter < 0.001 ? "< 0.001" : "= " + pText(f.pInter)}`,
          `p ≥ ${d}`,
          f.pInter === null
            ? judge("none", "—")
            : rt
              ? judge("warn", n("they differ", "có khác nhau"))
              : judge("ok", ut),
        ],
        [
          n("Resolution", "Độ phân giải"),
          ot === null
            ? n("no tolerance given", "chưa nhập dung sai")
            : `${n("step", "bước")} ${Number(it.toPrecision(3))} = ${ot < 0.1 ? "< 0.1" : ot.toFixed(1)}% ${n("of tolerance", "dung sai")}`,
          n("at most 10% of the tolerance", "không quá 10% dung sai"),
          ot === null
            ? judge("none", n("not checked", "chưa kiểm"))
            : ot <= 10.0001
              ? judge("ok", ut)
              : judge("warn", n("too coarse", "quá thô")),
        ],
      ]);
      const dt = {
        "00": [0, 0],
        21: [0, 1],
        11: [1, 0],
        "01": [1, 1],
        20: [2, 0],
        10: [2, 1],
      };
      const ft = [0.016, 0.506];
      const kt = [0.494, 0.984];
      const $t = (t, e, n, a) => {
        const [i, o] = dt[`${t}${e}`];
        Z.panel(ft[o], kt[o], ht + i * 212, ht + i * 212 + 200, n, a);
      };
      const bt = (t, e, n, a, [i, o] = dt[`${t}${e}`]) =>
        Z.axis(ft[o] + 0.062, kt[o] - 0.01, ht + i * 212 + 34, ht + i * 212 + 200 - 26, n, a);
      const vt = {
        nticks: 5,
        tickformat: `.${Math.max(0, T - 1)}f`,
      };
      $t(
        0,
        0,
        n("Components of variation", "Thành phần biến động"),
        m === null
          ? "%StudyVar"
          : n("light = %StudyVar, dark = %Tolerance", "nhạt = %StudyVar, đậm = %Tolerance"),
      );
      const yt = ["GRR", n("Repeat", "Lặp lại"), n("Reprod", "Tái lập"), n("Part", "Chi tiết")];
      const xt = [f.grr, f.repeat, f.reprod, f.part];
      const wt = bt(0, 0, D(e, yt), {
        rangemode: "tozero",
        nticks: 6,
        ticksuffix: "%",
      });
      Z.put(wt, {
        type: "bar",
        x: [0, 1, 2, 3].map((t) => t - (m === null ? 0 : 0.19)),
        y: xt.map(k),
        width: 0.36,
        marker: {
          color: "#7B9FC3",
        },
      });
      if (m !== null) {
        Z.put(wt, {
          type: "bar",
          x: [0, 1, 2, 3].map((t) => t + 0.19),
          y: xt.map((t, e) => (e === 3 ? null : $(t))),
          width: 0.36,
          marker: {
            color: NAVY,
          },
        });
      }
      [10, 30].forEach((t, e) =>
        Z.seg(wt, 0, 1, t, t, e ? BAD : F, {
          px: true,
          dash: "dash",
        }),
      );
      $t(
        0,
        1,
        n("Measurement by part", "Số đo theo chi tiết"),
        n("dots = readings, line = mean", "chấm = số đo, đường = trung bình"),
      );
      const Ct = bt(0, 1, D(e, f.P, f.P.length > 12 ? 3 : 6), vt);
      Z.put(Ct, {
        type: "scatter",
        mode: "markers",
        x: l.map((t) => f.P.indexOf(t)),
        y: g,
        marker: {
          size: 5,
          color: rgba(BLUE, 0.4),
        },
      });
      Z.put(Ct, {
        type: "scatter",
        mode: "lines",
        x: f.P.map((t, e) => e),
        y: f.P.map((t) => mean(g.filter((e, n) => l[n] === t))),
        line: {
          color: NAVY,
          width: 1.8,
        },
      });
      const Tt = (t, n, a, i, o) => {
        $t(t, 0, a, i);
        const l = bt(
          t,
          0,
          {
            range: [-0.6, f.O.length * f.P.length - 0.4],
            tickvals: f.O.map((t, e) => (e + 0.5) * f.P.length - 0.5),
            ticktext: f.O.map((t) => e.safe(H(t, 14))),
          },
          Object.assign(
            {},
            vt,
            t === 1
              ? {
                  rangemode: "tozero",
                  tickformat: `.${T}f`,
                }
              : {},
          ),
        );
        f.O.forEach((e, a) => {
          Z.put(l, {
            type: "scatter",
            mode: "lines+markers",
            x: n[a].map((t, e) => a * f.P.length + e),
            y: n[a],
            line: {
              color: K[a],
              width: 1.3,
            },
            marker: {
              size: n[a].map((e) => (t === 1 && e > J * 1.000000001 ? 9 : 5)),
              color: n[a].map((e) => (t === 1 && e > J * 1.000000001 ? BAD : K[a])),
            },
          });
          if (a) {
            Z.seg(l, a * f.P.length - 0.5, a * f.P.length - 0.5, 0, 1, "#CFCFCF", {
              py: true,
              width: 1,
            });
          }
        });
        o.forEach(([t, e]) =>
          Z.seg(l, 0, 1, t, t, e, {
            px: true,
            dash: e === F ? "solid" : "dash",
          }),
        );
      };
      Tt(1, E, n("Range by operator", "Độ rộng R theo người đo"), `UCL ${M(J, T + 1)}`, [
        [N, F],
        [J, BAD],
      ]);
      Tt(
        2,
        A,
        n("Average by operator", "Trung bình theo người đo"),
        n("most points should be outside", "phần lớn điểm nên nằm ngoài"),
        [
          [I, F],
          [_, BAD],
          [X, BAD],
        ],
      );
      $t(1, 1, n("Measurement by operator", "Số đo theo người đo"));
      const Mt = bt(1, 1, D(e, f.O, 14), vt);
      f.O.forEach((t, e) =>
        Q(
          Z,
          Mt,
          e,
          g.filter((e, n) => r[n] === t),
          K[e],
          true,
        ),
      );
      Z.put(Mt, {
        type: "scatter",
        mode: "lines+markers",
        x: f.O.map((t, e) => e),
        y: f.O.map((t) => mean(g.filter((e, n) => r[n] === t))),
        line: {
          color: NAVY,
          width: 1.4,
          dash: "dot",
        },
        marker: {
          size: 7,
          color: NAVY,
        },
      });
      $t(2, 1, n("Part × operator", "Chi tiết × người đo"), f.O.map((t, e) => H(t, 10)).join(" · "));
      const Rt = bt(2, 1, D(e, f.P, f.P.length > 12 ? 3 : 6), vt);
      f.O.forEach((t, e) =>
        Z.put(Rt, {
          type: "scatter",
          mode: "lines+markers",
          x: f.P.map((t, e) => e),
          y: A[e],
          line: {
            color: K[e],
            width: 1.4,
          },
          marker: {
            size: 6,
            color: K[e],
          },
        }),
      );
      ht += 636;
      const St = "right";
      ht = Z.table(
        ht,
        [
          [n("Source", "Nguồn"), 0.026],
          ["σ", 0.42, St],
          ["6σ", 0.55, St],
          ["%Contribution", 0.69, St],
          ["%StudyVar", 0.83, St],
          ["%Tolerance", 0.974, St],
        ],
        [
          [n("Total Gage R&R", "Gage R&R tổng"), f.grr, 1],
          ["   " + n("Repeatability", "Độ lặp lại"), f.repeat],
          ["   " + n("Reproducibility", "Độ tái lập"), f.reprod],
          [n("Part-to-part", "Giữa các chi tiết"), f.part],
          [n("Total variation", "Biến động tổng"), f.total, 1],
        ].map(([t, e, n]) => [
          [t, null, n],
          M(Math.sqrt(e), T + 2),
          M(Math.sqrt(e) * 6, T + 1),
          b((e * 100) / f.total),
          b(k(e)),
          b($(e)),
        ]),
        22,
      );
      const Lt = f.O.map((t) => mean(g.filter((e, n) => r[n] === t)));
      const Et = Lt.indexOf(Math.max(...Lt));
      const Ot = Lt.indexOf(Math.min(...Lt));
      const Pt = [];
      if (et) {
        Pt.push(
          n(
            `Measure again: ${tt.slice(0, 5).join(", ")}${et > 5 ? "…" : ""}. Their repeats differ more than the limit; look for a wrong reading before changing the gauge.`,
            `Đo lại: ${tt.slice(0, 5).join(", ")}${et > 5 ? "…" : ""}. Các lần lặp chênh nhau quá giới hạn; tìm lỗi đọc nhầm trước khi sửa thiết bị.`,
          ),
        );
      }
      if (x !== "ok") {
        Pt.push(
          f.repeat >= f.reprod
            ? n(
                "Repeatability is the larger part of the measuring error: work on the device first (fixture, contact point, cleaning, resolution, maintenance).",
                "Độ lặp lại chiếm phần lớn sai số đo: xử lý thiết bị trước (đồ gá, điểm tiếp xúc, vệ sinh, độ phân giải, bảo trì).",
              )
            : n(
                "Reproducibility is the larger part of the measuring error: standardise the method and retrain the operators.",
                "Độ tái lập chiếm phần lớn sai số đo: chuẩn hoá thao tác đo và đào tạo lại người đo.",
              ),
        );
      }
      if (f.oper > 0 && (m === null ? k(f.reprod) : $(f.reprod)) > 5) {
        Pt.push(
          n(
            `${f.O[Et]} reads ${M(Lt[Et] - Lt[Ot], T + 1)} higher than ${f.O[Ot]} on average: watch both measure the same part and align the method.`,
            `${f.O[Et]} đo cao hơn ${f.O[Ot]} trung bình ${M(Lt[Et] - Lt[Ot], T + 1)}: cho hai người đo cùng một chi tiết để thống nhất thao tác.`,
          ),
        );
      }
      if (f.ndc < 5) {
        Pt.push(
          n(
            `ndc = ${f.ndc}: the gauge cannot separate the parts well, or the parts are too similar. Choose parts across the whole tolerance.`,
            `ndc = ${f.ndc}: thiết bị khó phân biệt các chi tiết, hoặc chi tiết quá giống nhau. Chọn chi tiết trải khắp dung sai.`,
          ),
        );
      }
      if (rt) {
        Pt.push(
          n(
            "Part × operator interaction: compare how each operator holds and locates the parts where the lines cross.",
            "Có tương tác chi tiết × người đo: so cách cầm, cách đặt của từng người ở những chi tiết có đường cắt nhau.",
          ),
        );
      }
      if (lt) {
        Pt.push(
          n(
            "Repeat with at least 10 parts and 3 operators before release.",
            "Làm lại với ít nhất 10 chi tiết và 3 người đo trước khi cho dùng.",
          ),
        );
      }
      if (ot !== null && ot > 10.0001) {
        Pt.push(
          n(
            "The gauge reads in steps above 10% of the tolerance: use a finer gauge.",
            "Bước đọc lớn hơn 10% dung sai: dùng thiết bị có độ phân giải tốt hơn.",
          ),
        );
      }
      if (x === "warn") {
        Pt.push(
          n(
            "Conditional use: agree with the customer and keep a safety margin at the limits.",
            "Dùng có điều kiện: thống nhất với khách và chừa biên an toàn ở sát giới hạn.",
          ),
        );
      }
      if (level === "ok") {
        Pt.push(
          n(
            "Release the gauge for this characteristic; repeat the study after repair or once a year.",
            "Cho dùng thiết bị với đặc tính này; làm lại sau sửa chữa hoặc mỗi năm.",
          ),
        );
      }
      const At = j(e.v.cg);
      if (At !== null && !(At > 0)) {
        e.fail("Cg must be a positive number or empty.", "Cg phải là số dương hoặc để trống.");
      }
      if (At !== null && m !== null && At >= 1.33 && x !== "ok") {
        Pt.push(
          n(
            `Cg = ${At} passes but Gage R&R does not. No contradiction: Cg is one master part under ideal conditions (${(20 / At).toFixed(1)}% of tolerance), while the real parts give ${b($(f.repeat))} repeatability plus ${b($(f.reprod))} from operators. Trust Gage R&R for daily use; look at part shape, surface, clamping and handling.`,
            `Cg = ${At} đạt nhưng Gage R&R chưa đạt. Không mâu thuẫn: Cg đo một mẫu chuẩn ở điều kiện tốt nhất (${(20 / At).toFixed(1)}% dung sai), còn trên chi tiết thật độ lặp lại là ${b($(f.repeat))} và người đo thêm ${b($(f.reprod))}. Khi dùng hằng ngày hãy tin Gage R&R; xem hình dạng, bề mặt chi tiết, cách kẹp và thao tác.`,
          ),
        );
      }
      if (m !== null && y(k(f.grr)) !== y($(f.grr))) {
        Pt.push(
          n(
            `%StudyVar (${b(k(f.grr))}) and %Tolerance (${b($(f.grr))}) give different grades: use %Tolerance for accept / reject, %StudyVar for process control.`,
            `%StudyVar (${b(k(f.grr))}) và %Tolerance (${b($(f.grr))}) xếp hạng khác nhau: dùng %Tolerance khi phân loại đạt / loại, %StudyVar khi kiểm soát quá trình.`,
          ),
        );
      }
      e.stat("GRR %StudyVar / %Tolerance", "GRR %StudyVar / %Dung sai", `${b(k(f.grr))} / ${b($(f.grr))}`);
      e.stat("ndc", "ndc", String(f.ndc));
      e.stat("Averages outside the limits", "Trung bình nằm ngoài giới hạn", `${(nt * 100).toFixed(0)}%`);
      return W(e, Z, ht, n, Pt, level, "Gage R&R", [
        "fig, ax = plt.subplots(figsize=(9, 5))",
        ...f.O.map((t, e) => `ax.plot(${z(f.P)}, ${z(A[e])}, "o-", label=${z(t)})`),
        "ax.legend()",
      ]);
    },
  });
  Extra.add("agreesheet", {
    group: "spc",
    name: ["Inspector assessment report (OK / NG)", "Báo cáo đánh giá người kiểm (OK / NG)"],
    fn: "attribute msa kappa inspector training report",
    controls: [
      col("s", "Sample column", "Cột mẫu", {
        pick: 0,
        any: true,
      }),
      col("a", "Inspector column", "Cột người kiểm", {
        pick: 1,
        any: true,
      }),
      col("r", "Rating column", "Cột đánh giá", {
        pick: 3,
        any: true,
      }),
      col("k", "Known answer column", "Cột đáp án chuẩn", {
        pick: 4,
        any: true,
      }),
      text("ng", "Word for a defect", "Chữ chỉ hàng lỗi", "NG"),
      Y("part")[0],
      Y("who")[0],
      LANG,
    ],
    draw(e) {
      const n = speak(e);
      const a = ["s", "a", "r", "k"].map((t) => e.text(e.v[t]));
      const i = String(e.v.ng).trim();
      const o = a[0].map((t, e) => a.map((t) => t[e])).filter((t) => t.every((t) => t !== ""));
      const l = U(o.map((t) => t[0]));
      const r = U(o.map((t) => t[1]));
      const s = U(o.flatMap((t) => [t[2], t[3]]));
      if (s.length !== 2 || !s.includes(i)) {
        e.fail(
          `Needs exactly two ratings, one of them "${i}". Found: ${s.slice(0, 5).join(", ")}.`,
          `Cần đúng hai loại đánh giá, trong đó có "${i}". Đang thấy: ${s.slice(0, 5).join(", ")}.`,
        );
      }
      if (r.length > 8 || l.length < 5 || l.length > 100) {
        e.fail(
          "Needs 5 to 100 samples and at most 8 inspectors.",
          "Cần 5 đến 100 mẫu và tối đa 8 người kiểm.",
        );
      }
      const h = new Map(o.map((t) => [t[0], t[3]]));
      if (o.some((t) => h.get(t[0]) !== t[3])) {
        e.fail(
          "The known answer differs between rows of the same sample.",
          "Đáp án chuẩn của cùng một mẫu không giống nhau giữa các dòng.",
        );
      }
      const c = r.map((t) => l.map((e) => o.filter((n) => n[0] === e && n[1] === t).map((t) => t[2])));
      const zmax = c[0][0].length;
      if (!zmax || !!c.flat().some((t) => t.length !== zmax)) {
        e.fail(
          "Every inspector must rate every sample the same number of times.",
          "Mỗi người phải đánh giá mọi mẫu với số lần bằng nhau.",
        );
      }
      const m = (t) => (t >= 0.9 ? "ok" : t >= 0.7 ? "warn" : "bad");
      const d = {
        ok: F,
        warn: WARN,
        bad: BAD,
      };
      const f = (t, e, n) => (t === null || t <= e ? "ok" : t <= n ? "warn" : "bad");
      const k = (...t) => (t.includes("bad") ? "bad" : t.includes("warn") ? "warn" : "ok");
      const $ = (t) =>
        [0.9, 0.7].some((e) => t < e && Number(t.toFixed(2)) >= e)
          ? (Math.floor(t * 1000) / 1000).toFixed(3)
          : two(t);
      const b = r
        .map((e, n) => {
          const a = c[n].flat();
          const o = c[n].flatMap((t, e) => t.map(() => h.get(l[e])));
          const r = o.filter((t) => t === i).length;
          const s = o.length - r;
          const p = l.map((e, n) =>
            ((e) =>
              Extra.kappa.cohen(
                a.filter((t, n) => Math.floor(n / zmax) !== e),
                o.filter((t, n) => Math.floor(n / zmax) !== e),
              ))(n),
          );
          const m = sum(p) / p.length;
          const u = Extra.kappa.cohen(a, o);
          const d = Math.sqrt(((l.length - 1) / l.length) * sum(p.map((t) => (t - m) ** 2)));
          return {
            w: e,
            c: c[n],
            ci: [Math.max(-1, u - d * 1.96), Math.min(1, u + d * 1.96)],
            self: (c[n].filter((t) => t.every((e) => e === t[0])).length * 100) / l.length,
            eff: (c[n].filter((t, e) => t.every((t) => t === h.get(l[e]))).length * 100) / l.length,
            miss: r ? (a.filter((t, e) => o[e] === i && t !== i).length * 100) / r : null,
            fa: s ? (a.filter((t, e) => o[e] !== i && t === i).length * 100) / s : null,
            k: u,
          };
        })
        .map((t) => ({
          ...t,
          lv: k(m(t.k), t.miss === null ? "warn" : f(t.miss, 2, 5), f(t.fa, 5, 10), f(100 - t.eff, 10, 20)),
        }));
      const v = l.filter((t) => h.get(t) === i).length;
      const y = b.reduce((t, e) => (e.k < t.k ? e : t));
      const x =
        r.length * zmax < 2
          ? null
          : Extra.kappa.fleiss(
              l.map((t, e) => s.map((t) => sum(c.map((n) => n[e].filter((e) => e === t).length)))),
            );
      const w =
        (l.filter((t, e) => c.every((n) => n[e].every((e) => e === h.get(t)))).length * 100) / l.length;
      const level = k(...b.map((t) => t.lv));
      const M = sheet(e, 1500);
      const S = (t) => (t === null ? "—" : t.toFixed(1) + "%");
      let L = M.header(
        e.title || n("INSPECTOR ASSESSMENT REPORT", "BÁO CÁO ĐÁNH GIÁ NGƯỜI KIỂM"),
        `${l.length} ${n("samples", "mẫu")} × ${r.length} ${n("inspectors", "người")} × ${zmax} ${n("rounds", "lần")}`,
        {
          level,
          text:
            level === "ok"
              ? n("ALL QUALIFIED", "ĐẠT TẤT CẢ")
              : level === "warn"
                ? n("CONDITIONAL", "CÓ ĐIỀU KIỆN")
                : n("TRAINING NEEDED", "CẦN ĐÀO TẠO LẠI"),
        },
        V(e, n, [
          [n("Part / defect", "Chi tiết / loại lỗi"), e.v.part],
          [n("Qualified when", "Đạt khi"), n("kappa ≥ 0.9 · missed ≤ 2%", "kappa ≥ 0.9 · bỏ sót ≤ 2%")],
          [
            n("and at the same time", "và đồng thời"),
            n("false alarm ≤ 5% · correct ≥ 90%", "báo nhầm ≤ 5% · đúng ≥ 90%"),
          ],
        ]),
      );
      L = M.tiles(L, [
        [n("Lowest kappa", "Kappa thấp nhất"), $(y.k), y.w, m(y.k)],
        [
          n("Fleiss' kappa", "Fleiss kappa"),
          x === null ? "—" : $(x),
          x === null ? n("needs 2 ratings", "cần từ 2 lượt chấm") : n("everyone together", "cả nhóm"),
          x === null ? "" : m(x),
        ],
        [
          n("All correct, every round", "Cả nhóm đúng mọi lần"),
          S(w),
          n("inspectors together", "tính chung mọi người"),
        ],
        [
          n("Worst miss rate", "Bỏ sót lỗi cao nhất"),
          v ? S(Math.max(...b.map((t) => t.miss ?? 0))) : "—",
          v ? n("bad part passed", "lỗi mà cho qua") : n("no defect sample", "không có mẫu lỗi"),
          v ? f(Math.max(...b.map((t) => t.miss ?? 0)), 2, 5) : "warn",
        ],
        [
          n("Worst false alarm", "Báo nhầm cao nhất"),
          S(Math.max(...b.map((t) => t.fa ?? 0))),
          n("good part rejected", "tốt mà loại"),
          f(Math.max(...b.map((t) => t.fa ?? 0)), 5, 10),
        ],
        [
          n("Samples", "Số mẫu"),
          String(l.length),
          `${v} ${n("defects", "mẫu lỗi")} · ${n("usual", "mốc")} 25 / 50`,
          l.length >= 50 ? "ok" : l.length >= 25 ? "" : "warn",
        ],
      ]);
      M.panel(0.016, 0.494, L, L + 220, n("Kappa against the known answer", "Kappa so với đáp án chuẩn"));
      M.panel(
        0.506,
        0.984,
        L,
        L + 220,
        n("Error rates", "Tỉ lệ sai"),
        `■ ${n("missed", "bỏ sót")}   □ ${n("false alarm", "báo nhầm")}`,
      );
      const P = M.axis(0.06, 0.484, L + 34, L + 194, D(e, r, 12), {
        range: [Math.min(0, y.k), 1.12],
        nticks: 6,
      });
      M.area(P, 0, 1, 0.9, 1.12, "rgba(21,128,61,0.08)", {
        px: true,
      });
      M.area(P, 0, 1, 0.7, 0.9, "rgba(245,112,0,0.08)", {
        px: true,
      });
      b.forEach((t, e) => {
        M.put(P, {
          type: "bar",
          x: [e],
          y: [t.k],
          width: 0.5,
          marker: {
            color: rgba(d[m(t.k)], 0.8),
          },
        });
        M.mark(P, e, Math.max(0, t.k), $(t.k), {
          v: "bottom",
          color: d[m(t.k)],
          size: 13,
        });
      });
      const A = M.axis(0.55, 0.974, L + 34, L + 194, D(e, r, 12), {
        rangemode: "tozero",
        ticksuffix: "%",
        nticks: 5,
      });
      M.put(A, {
        type: "bar",
        x: r.map((t, e) => e - 0.19),
        y: b.map((t) => t.miss),
        width: 0.36,
        marker: {
          color: rgba(BAD, 0.8),
        },
      });
      M.put(A, {
        type: "bar",
        x: r.map((t, e) => e + 0.19),
        y: b.map((t) => t.fa),
        width: 0.36,
        marker: {
          color: "#DCB87A",
        },
      });
      L += 232;
      const N = l.map((t, e) => e).sort((t, e) => (h.get(l[t]) === i) - (h.get(l[e]) === i) || t - e);
      const q = 60 + r.length * 28;
      M.panel(
        0.016,
        0.984,
        L,
        L + q,
        n("Every sample, every inspector", "Từng mẫu, từng người"),
        n("colour = number of wrong ratings", "màu = số lần chấm sai"),
      );
      const I = M.axis(
        0.1,
        0.974,
        L + 32,
        L + q - 28,
        {
          range: [-0.5, l.length - 0.5],
          tickvals: N.map((t, e) => e).filter((t) => t % Math.ceil(l.length / 15) === 0),
          ticktext: N.map((t) => e.safe(H(l[t], 6))).filter((t, e) => e % Math.ceil(l.length / 15) === 0),
          showline: false,
        },
        {
          range: [r.length - 0.5, -0.5],
          tickvals: r.map((t, e) => e),
          ticktext: r.map((t) => e.safe(H(t, 12))),
          showgrid: false,
          showline: false,
        },
      );
      M.put(I, {
        type: "heatmap",
        x: N.map((t, e) => e),
        y: r.map((t, e) => e),
        z: c.map((t) => N.map((e) => t[e].filter((t) => t !== h.get(l[e])).length)),
        zmin: 0,
        zmax,
        colorscale: [
          [0, "#DAF8DF"],
          [0.01, "#FFEE99"],
          [1, BAD],
        ],
        showscale: false,
        xgap: 2,
        ygap: 3,
      });
      const K = N.filter((t) => h.get(l[t]) !== i).length;
      M.seg(I, K - 0.5, K - 0.5, 0, 1, NAVY, {
        py: true,
        width: 2,
        above: true,
      });
      M.mark(I, K - 0.5, 1, `${s.find((t) => t !== i)} ← | → ${i}`, {
        py: true,
        v: "bottom",
        color: NAVY,
      });
      L += q + 12;
      const j = "right";
      L = M.table(
        L,
        [
          [n("Inspector", "Người kiểm"), 0.026],
          [n("Same every round", "Giống nhau mọi lần"), 0.33, j],
          [n("Correct every round", "Đúng mọi lần"), 0.46, j],
          [n("Missed", "Bỏ sót"), 0.55, j],
          [n("False alarm", "Báo nhầm"), 0.65, j],
          ["Kappa (95%)", 0.83, j],
          [n("Decision", "Kết luận"), 0.974, j],
        ],
        b.map((t) => [
          [H(t.w, 24), null, true],
          S(t.self),
          [S(t.eff), t.eff < 90 ? d[f(100 - t.eff, 10, 20)] : null],
          [S(t.miss), t.miss > 2 ? d[f(t.miss, 2, 5)] : null],
          [S(t.fa), t.fa > 5 ? d[f(t.fa, 5, 10)] : null],
          [`${$(t.k)} (${two(t.ci[0])}…${two(t.ci[1])})`, d[m(t.k)], true],
          [
            t.lv === "ok"
              ? "✔ " + n("qualified", "đạt")
              : t.lv === "warn"
                ? "▲ " + n("conditional", "có điều kiện")
                : "✘ " + n("retrain", "đào tạo lại"),
            d[t.lv],
            true,
          ],
        ]),
      );
      const Y = l
        .map((t, e) => [t, sum(c.map((n) => n[e].filter((e) => e !== h.get(t)).length))])
        .sort((t, e) => e[1] - t[1]);
      const Q = (t) =>
        [
          t.miss === null &&
            n("misses not tested, no defect sample", "chưa kiểm được bỏ sót vì không có mẫu lỗi"),
          m(t.k) !== "ok" && `kappa ${$(t.k)}`,
          t.miss > 2 && n(`missed ${S(t.miss)}`, `bỏ sót ${S(t.miss)}`),
          t.fa > 5 && n(`false alarm ${S(t.fa)}`, `báo nhầm ${S(t.fa)}`),
          t.eff < 90 && n(`correct every round ${S(t.eff)}`, `đúng mọi lần ${S(t.eff)}`),
        ]
          .filter(Boolean)
          .join(", ");
      const _ = b
        .filter((t) => t.lv === "bad")
        .map((t) =>
          n(
            `${t.w}: ${Q(t)}. Stop deciding alone. Retrain with boundary samples, then test again with new samples.`,
            `${t.w}: ${Q(t)}. Tạm không tự quyết định. Đào tạo lại bằng mẫu giới hạn, sau đó thi lại bằng mẫu mới.`,
          ),
        );
      b.filter((t) => t.lv === "warn").forEach((t) =>
        _.push(
          n(
            `${t.w}: conditional (${Q(t)}). Give extra practice on ${(t.miss ?? 0) >= (t.fa ?? 0) ? "missed defects" : "false alarms"} and test again.`,
            `${t.w}: có điều kiện (${Q(t)}). Luyện thêm phần ${(t.miss ?? 0) >= (t.fa ?? 0) ? "bỏ sót lỗi" : "báo nhầm"} rồi thi lại.`,
          ),
        ),
      );
      if (l.length < 50) {
        _.push(
          l.length < 25
            ? n(
                `Only ${l.length} samples: treat this as practice. Use at least 25 for a quick check and 50 to certify an inspector.`,
                `Mới có ${l.length} mẫu: chỉ nên coi là luyện tập. Kiểm nhanh cần từ 25 mẫu, chứng nhận người kiểm nên dùng 50 mẫu.`,
              )
            : n(
                `${l.length} samples are enough for a quick or periodic check; use 50 to certify a new inspector or a new defect mode.`,
                `${l.length} mẫu đủ để kiểm nhanh hoặc kiểm định kỳ; khi chứng nhận người mới hoặc mode lỗi mới thì nên dùng 50 mẫu.`,
              ),
        );
      }
      if (v) {
        if (v < 15) {
          _.push(
            n(
              `Only ${v} defect samples: even with no miss, the true miss rate could be up to ${((1 - 0.05 ** (1 / v)) * 100).toFixed(0)}% (95%). For a new defect mode, collect more defect samples, borderline ones included.`,
              `Chỉ có ${v} mẫu lỗi: dù không bỏ sót lần nào, tỉ lệ bỏ sót thật vẫn có thể tới ${((1 - 0.05 ** (1 / v)) * 100).toFixed(0)}% (mức tin 95%). Với mode lỗi mới, hãy gom thêm mẫu lỗi, gồm cả mẫu sát ranh giới.`,
            ),
          );
        }
      } else {
        _.push(
          n(
            "There is no defect sample, so nobody knows whether defects would be found. Add defect samples and repeat the test.",
            "Không có mẫu lỗi nào nên chưa biết người kiểm có bắt được lỗi hay không. Thêm mẫu lỗi rồi kiểm lại.",
          ),
        );
      }
      const X = b.reduce((t, e) => ((e.miss ?? 0) > (t.miss ?? 0) ? e : t));
      if (X.miss > 5) {
        _.push(
          n(
            `${X.w} passes ${S(X.miss)} of the defects: recheck recent lots inspected by this person.`,
            `${X.w} bỏ sót ${S(X.miss)} hàng lỗi: kiểm lại các lô gần đây do người này kiểm.`,
          ),
        );
      }
      if (Y[0][1]) {
        _.push(
          n(
            `Most confusing samples: ${Y.filter((t) => t[1])
              .slice(0, 3)
              .map((t) => `${t[0]} (${t[1]}×)`)
              .join(", ")}. Use them as training examples and make the criterion clearer.`,
            `Mẫu dễ nhầm nhất: ${Y.filter((t) => t[1])
              .slice(0, 3)
              .map((t) => `${t[0]} (${t[1]} lần)`)
              .join(", ")}. Dùng làm mẫu dạy và viết lại tiêu chí cho rõ.`,
          ),
        );
      }
      if (level === "ok") {
        _.push(
          n(
            "All inspectors qualified; plan the next refresh test.",
            "Mọi người đều đạt; đặt lịch kiểm tra lại định kỳ.",
          ),
        );
      }
      b.forEach((t) =>
        e.stat(
          `${t.w}: kappa / missed / false alarm`,
          `${t.w}: kappa / bỏ sót / báo nhầm`,
          `${t.k.toFixed(3)} / ${S(t.miss)} / ${S(t.fa)}`,
        ),
      );
      if (zmax > 1) {
        b.forEach((n) =>
          e.stat(
            `${n.w}: kappa between own rounds`,
            `${n.w}: kappa giữa các lần tự chấm`,
            Extra.kappa.fleiss(n.c.map((t) => s.map((e) => t.filter((t) => t === e).length))).toFixed(3),
          ),
        );
      }
      b.forEach((t) =>
        e.stat(`${t.w}: kappa 95%`, `${t.w}: kappa 95%`, `${t.ci[0].toFixed(3)} … ${t.ci[1].toFixed(3)}`),
      );
      e.stat("Fleiss' kappa", "Fleiss kappa", x === null ? "—" : x.toFixed(3));
      return W(e, M, L, n, _, level, n("Inspector assessment", "Đánh giá người kiểm"), [
        "fig, ax = plt.subplots(figsize=(8, 5))",
        `ax.bar(${z(r)}, ${z(b.map((t) => t.k))})`,
        'ax.axhline(0.9, color="green", ls="--"); ax.axhline(0.7, color="orange", ls="--")',
      ]);
    },
  });
  Extra.add("lifesheet", {
    group: "spc",
    name: [
      "Life test report (Weibull, design comparison)",
      "Báo cáo thử tuổi thọ (Weibull, so sánh thiết kế)",
    ],
    fn: "weibull reliability life report b10",
    controls: [
      col("c", "Life column (hours, cycles…)", "Cột tuổi thọ (giờ, chu kỳ…)"),
      col(
        "s",
        "Status: 1 = failed, 0 = running (optional)",
        "Trạng thái: 1 = hỏng, 0 = còn chạy (tuỳ chọn)",
        {
          pick: 1,
          optional: true,
        },
      ),
      col("g", "Design column, optional", "Cột thiết kế, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("need", "Required B10 life, optional", "B10 yêu cầu, tuỳ chọn", ""),
      Y("part")[0],
      Y("who")[0],
      LANG,
    ],
    draw(t) {
      const n = speak(t);
      const a = t.num(t.v.c);
      const i = t.v.s >= 0 ? t.num(t.v.s) : a.map(() => 1);
      const o = t.v.g >= 0 ? t.text(t.v.g) : a.map(() => n("Test", "Lô thử"));
      const l = j(t.v.need);
      if (l !== null && !(l > 0)) {
        t.fail(
          "Required life must be positive or empty.",
          "Tuổi thọ yêu cầu phải là số dương hoặc để trống.",
        );
      }
      if (i.some((t, e) => a[e] !== null && t !== 0 && t !== 1)) {
        t.fail("Status must be 1 or 0.", "Trạng thái chỉ được là 1 hoặc 0.");
      }
      const r = U(o.filter((t, e) => t && a[e] !== null));
      if (!r.length) {
        t.fail(
          "No usable data row: check the chosen columns and the decimal mark.",
          "Không có dòng nào dùng được: kiểm lại cột đã chọn và dấu thập phân.",
        );
      }
      if (r.length > 4) {
        t.fail("At most 4 designs.", "Tối đa 4 thiết kế.");
      }
      const s = r.map((n, l) => {
        const r = a.map((t, e) => e).filter((t) => a[t] !== null && o[t] === n);
        const s = r.map((t) => a[t]);
        const h = r.map((t) => i[t] === 1);
        const c = Spc.weibull(s, h);
        if (!c) {
          t.fail(
            `"${n}" needs at least 2 different failure times, all above 0. With few or no failures, use "Weibayes" (known β) or "Reliability test plan".`,
            `"${n}" cần ít nhất 2 thời điểm hỏng khác nhau, đều lớn hơn 0. Nếu ít hoặc chưa có mẫu hỏng, hãy dùng "Weibayes" (biết trước β) hoặc "Kế hoạch thử độ tin cậy".`,
          );
        }
        return {
          g: n,
          T: s,
          F: h,
          w: c,
          b: c.life(0.1),
          bi: c.lifeRange(0.1),
          color: K[l],
        };
      });
      const h = s.reduce((t, e) => (e.b > t.b ? e : t));
      const c = s[0];
      const g = (t) => (t >= 100 ? t.toFixed(0) : t.toPrecision(3));
      const m = (t) => l === null || t.bi[0] >= l;
      const level = l === null ? "none" : s.some(m) ? "ok" : h.b >= l ? "warn" : "bad";
      const f = sheet(t, 1300);
      const k = t.head[t.v.c];
      let $ = f.header(
        t.title || n("LIFE TEST REPORT", "BÁO CÁO THỬ TUỔI THỌ"),
        `Weibull · ${s.map((t) => `${t.g}: ${t.w.r}/${t.w.n} ${n("failed", "hỏng")}`).join(" · ")}`,
        {
          level,
          text:
            l === null
              ? n("RESULT", "KẾT QUẢ")
              : level === "ok"
                ? n("CONFIRMED", "ĐẠT, CÓ BẰNG CHỨNG")
                : level === "warn"
                  ? n("NOT PROVEN", "CHƯA ĐỦ BẰNG CHỨNG")
                  : n("NOT REACHED", "CHƯA ĐẠT"),
        },
        V(t, n, [
          [n("Product", "Sản phẩm"), t.v.part],
          [n("Requirement", "Yêu cầu"), l === null ? "" : `B10 ≥ ${l}`],
        ]),
      );
      $ = f.tiles(
        $,
        s
          .flatMap((t) => [
            [
              `B10 · ${H(t.g, 14)}`,
              g(t.b),
              `95%: ${g(t.bi[0])} … ${g(t.bi[1])}`,
              l === null ? "" : m(t) ? "ok" : t.b >= l ? "warn" : "bad",
            ],
            [
              `β · ${H(t.g, 14)}`,
              two(t.w.beta),
              t.w.betaRange[0] > 1
                ? n("wear-out", "hỏng do mòn")
                : t.w.betaRange[1] < 1
                  ? n("early failures", "hỏng sớm")
                  : n("no clear trend", "chưa rõ kiểu hỏng"),
            ],
          ])
          .slice(0, 6),
      );
      const b = Math.min(...s.flatMap((t) => [t.w.life(0.01), ...t.T])) * 0.8;
      const v = Math.max(...s.flatMap((t) => [t.w.life(0.99), ...t.T])) * 1.15;
      const y = Array.from(
        {
          length: 90,
        },
        (t, e) => b * (v / b) ** (e / 89),
      );
      const x = (t) => Math.log(-Math.log(1 - t));
      const w = [1, 2, 5]
        .flatMap((t) =>
          Array.from(
            {
              length: 19,
            },
            (e, n) => Number((t * 10 ** (n - 6)).toPrecision(1)),
          ),
        )
        .filter((t) => t >= b && t <= v)
        .sort((t, e) => t - e);
      const tickvals = w.length > 10 ? w.filter((t) => /^0*\.?0*1/.test(String(t))) : w;
      const M = [0.01, 0.05, 0.1, 0.2, 0.5, 0.8, 0.95, 0.99];
      f.panel(
        0.016,
        0.555,
        $,
        $ + 330,
        n("Weibull probability plot", "Đồ thị xác suất Weibull"),
        n("points on the line = good fit", "điểm nằm sát đường = khớp tốt"),
      );
      const R = f.axis(
        0.075,
        0.545,
        $ + 34,
        $ + 302,
        {
          type: "log",
          range: [Math.log10(b), Math.log10(v)],
          showgrid: true,
          tickvals,
          ticktext: tickvals.map(String),
        },
        {
          range: [x(0.008), x(0.994)],
          tickvals: M.map(x),
          ticktext: M.map((t) => t * 100 + "%"),
        },
      );
      s.forEach((t) => {
        f.put(R, {
          type: "scatter",
          mode: "lines",
          x: y,
          y: y.map((e) => t.w.beta * Math.log(e / t.w.eta)),
          line: {
            color: t.color,
            width: 2,
          },
        });
        f.put(R, {
          type: "scatter",
          mode: "markers",
          x: t.w.points.map((t) => t.t),
          y: t.w.points.map((t) => x(t.F)),
          marker: {
            size: 7,
            color: t.color,
            line: {
              color: "#fff",
              width: 1,
            },
          },
        });
      });
      f.seg(R, 0, 1, x(0.1), x(0.1), WARN, {
        px: true,
        dash: "dash",
      });
      f.mark(R, 0, x(0.1), "B10", {
        px: true,
        at: "left",
        v: "bottom",
        dx: 3,
        color: WARN,
      });
      s.forEach((t, e) =>
        f.mark(R, 1, 0.13 - e * 0.07, "● " + t.g, {
          px: true,
          py: true,
          at: "right",
          color: t.color,
          dx: -6,
        }),
      );
      f.panel(0.567, 0.984, $, $ + 330, n("Reliability over time", "Độ tin cậy theo thời gian"));
      const S = f.axis(
        0.625,
        0.972,
        $ + 34,
        $ + 302,
        {
          range: [0, v],
          nticks: 6,
        },
        {
          range: [0, 103],
          ticksuffix: "%",
          nticks: 6,
        },
      );
      const L = Array.from(
        {
          length: 100,
        },
        (t, e) => (v * e) / 99,
      );
      s.forEach((t) =>
        f.put(S, {
          type: "scatter",
          mode: "lines",
          x: L,
          y: L.map((e) => Math.exp(-((e / t.w.eta) ** t.w.beta)) * 100),
          line: {
            color: t.color,
            width: 2.4,
          },
        }),
      );
      f.seg(S, 0, 1, 90, 90, WARN, {
        px: true,
        dash: "dash",
      });
      f.mark(S, 1, 90, "90%", {
        px: true,
        at: "right",
        v: "top",
        color: WARN,
        dx: -3,
      });
      if (l !== null) {
        f.seg(S, l, l, 0, 1, BAD, {
          py: true,
          dash: "dash",
        });
        f.mark(S, l, 0, String(l), {
          py: true,
          at: "left",
          v: "bottom",
          dx: 4,
          color: BAD,
        });
      }
      $ += 342;
      const O = "right";
      $ = f.table(
        $,
        [
          [n("Design", "Thiết kế"), 0.026],
          [n("Failed / total", "Hỏng / tổng"), 0.33, O],
          ["β (95%)", 0.5, O],
          ["η", 0.6, O],
          ["B10 (95%)", 0.81, O],
          ["B50", 0.89, O],
          [n("Mean life", "Trung bình"), 0.974, O],
        ],
        s.map((t) => [
          [t.g, t.color, true],
          `${t.w.r} / ${t.w.n}`,
          `${two(t.w.beta)} (${two(t.w.betaRange[0])} … ${two(t.w.betaRange[1])})`,
          g(t.w.eta),
          [`${g(t.b)} (${g(t.bi[0])} … ${g(t.bi[1])})`, null, true],
          g(t.w.life(0.5)),
          g(t.w.mttf),
        ]),
      );
      const P = [];
      if (h !== c) {
        const t = h.bi[0] > c.bi[1];
        P.push(
          n(
            `${h.g} lasts longer: B10 ${g(h.b)} against ${g(c.b)} (×${(h.b / c.b).toFixed(2)}). ${t ? "The 95% intervals do not overlap: choose this design." : "The 95% intervals overlap: promising, not proven. Test more samples before deciding."}`,
            `${h.g} bền hơn: B10 ${g(h.b)} so với ${g(c.b)} (×${(h.b / c.b).toFixed(2)}). ${t ? "Hai khoảng 95% không chồng nhau: chọn thiết kế này." : "Hai khoảng 95% còn chồng nhau: có triển vọng nhưng chưa chắc chắn. Thử thêm mẫu trước khi quyết định."}`,
          ),
        );
      }
      s.filter((t) => t.w.betaRange[0] > 1)
        .slice(0, 1)
        .forEach((t) =>
          P.push(
            n(
              `β > 1 (${t.g}): failures come from wear or fatigue. Examine the failed parts and plan replacement before B10.`,
              `β > 1 (${t.g}): hỏng do mòn hoặc mỏi. Mổ xẻ mẫu hỏng và lập lịch thay trước mốc B10.`,
            ),
          ),
        );
      s.filter((t) => t.w.betaRange[1] < 1)
        .slice(0, 1)
        .forEach((t) =>
          P.push(
            n(
              `β < 1 (${t.g}): early failures. Look for assembly or material defects, consider burn-in.`,
              `β < 1 (${t.g}): hỏng sớm. Tìm lỗi lắp ráp hoặc vật liệu, cân nhắc chạy rà.`,
            ),
          ),
        );
      if (l !== null) {
        s.forEach((t) =>
          P.push(
            m(t)
              ? n(
                  `${t.g}: lower B10 limit ${g(t.bi[0])} ≥ ${l}, requirement met at 95% confidence.`,
                  `${t.g}: cận dưới B10 ${g(t.bi[0])} ≥ ${l}, đạt yêu cầu ở mức tin 95%.`,
                )
              : t.b >= l
                ? n(
                    `${t.g}: B10 estimate is enough, but the lower limit ${g(t.bi[0])} is below ${l}. Add samples or test longer.`,
                    `${t.g}: B10 ước lượng đủ, nhưng cận dưới ${g(t.bi[0])} thấp hơn ${l}. Thêm mẫu hoặc thử lâu hơn.`,
                  )
                : t.bi[1] >= l
                  ? n(
                      `${t.g}: B10 ${g(t.b)} is below ${l}, but the 95% interval still reaches ${g(t.bi[1])}. Too little evidence to reject the design: test more samples and study the failed parts first.`,
                      `${t.g}: B10 ${g(t.b)} thấp hơn ${l}, nhưng khoảng 95% còn tới ${g(t.bi[1])}. Chưa đủ bằng chứng để loại thiết kế: thử thêm mẫu và xem kỹ mẫu hỏng trước.`,
                    )
                  : n(
                      `${t.g}: B10 ${g(t.b)} is below ${l}. Improve the design.`,
                      `${t.g}: B10 ${g(t.b)} thấp hơn ${l}. Cần cải tiến thiết kế.`,
                    ),
          ),
        );
      }
      const A = s.filter((t) => t.w.r < t.w.n);
      if (A.length) {
        P.push(
          n(
            `${sum(A.map((t) => t.w.n - t.w.r))} samples were still running at the end; they are included as unfailed, not discarded.`,
            `${sum(A.map((t) => t.w.n - t.w.r))} mẫu còn chạy khi dừng thử; đã tính là chưa hỏng, không bỏ đi.`,
          ),
        );
      }
      s.forEach((e) =>
        t.stat(
          `${e.g}: β / η / B10`,
          `${e.g}: β / η / B10`,
          `${e.w.beta.toFixed(3)} / ${g(e.w.eta)} / ${g(e.b)}`,
        ),
      );
      return W(t, f, $, n, P, level, `${n("Life test", "Thử tuổi thọ")}: ${k}`, [
        "fig, ax = plt.subplots(figsize=(9, 5))",
        `x = np.linspace(0, ${v}, 200)`,
        ...s.map((t) => `ax.plot(x, np.exp(-(x / ${t.w.eta}) ** ${t.w.beta}), label=${z(t.g)})`),
        "ax.legend()",
      ]);
    },
  });
  Extra.add("trainsheet", {
    group: "tests",
    name: ["Training result report (before / after)", "Báo cáo hiệu quả đào tạo (trước / sau)"],
    fn: "training before after paired report",
    controls: [
      col("n", "Name / code column", "Cột tên / mã học viên", {
        any: true,
        id_ok: true,
      }),
      col("a", "Score before", "Điểm trước", {
        pick: 0,
      }),
      col("b", "Score after", "Điểm sau", {
        pick: 1,
      }),
      num("need", "Pass score", "Điểm đạt", 70),
      text("course", "Course name", "Tên khoá học", ""),
      Y("who")[0],
      LANG,
    ],
    draw(e) {
      const n = speak(e);
      const a = e.text(e.v.n);
      const i = e.num(e.v.a);
      const o = e.num(e.v.b);
      const l = e.n("need");
      const r = a.map((t, e) => e).filter((t) => i[t] !== null && o[t] !== null);
      if (e.v.a === e.v.b) {
        e.fail("Before and after must be different columns.", "Điểm trước và sau phải là hai cột khác nhau.");
      }
      if (r.length < 5 || r.length > 60) {
        e.fail("Needs 5 to 60 people with both scores.", "Cần 5 đến 60 người có đủ hai điểm.");
      }
      if (!Number.isFinite(l)) {
        e.fail("Enter the pass score.", "Hãy nhập điểm đạt.");
      }
      const s = r
        .map((t) => ({
          n: a[t] || "#" + (t + 1),
          a: i[t],
          b: o[t],
          d: o[t] - i[t],
        }))
        .sort((t, e) => t.b - e.b);
      const h = s.map((t) => t.d);
      if (new Set(h).size < 2) {
        e.fail(
          "Every person changed by the same amount: no test possible.",
          "Mọi người thay đổi như nhau: không kiểm định được.",
        );
      }
      const c = Extra.stats.ttest1(h, 0, "two", 0.95);
      const g = s.filter((t) => t.a >= l).length;
      const m = s.filter((t) => t.b >= l).length;
      const d = s.filter((t) => t.b < l);
      const f = s.filter((t) => t.d <= 0);
      const k = s.length;
      const $ = c.p < 0.05 && c.mean > 0;
      const level = $ ? (d.length ? "warn" : "ok") : "bad";
      const v = sheet(e, 1300);
      let y = v.header(
        e.title || n("TRAINING RESULT REPORT", "BÁO CÁO HIỆU QUẢ ĐÀO TẠO"),
        `${k} ${n("people, scores before and after", "học viên, điểm trước và sau")}`,
        {
          level,
          text: $
            ? d.length
              ? n(`${d.length} TO FOLLOW UP`, `CÒN ${d.length} CẦN KÈM`)
              : n("EFFECTIVE", "HIỆU QUẢ")
            : n("NO CLEAR EFFECT", "CHƯA THẤY HIỆU QUẢ"),
        },
        V(e, n, [
          [n("Course", "Khoá học"), e.v.course],
          [n("Pass score", "Điểm đạt"), `≥ ${l}`],
        ]),
      );
      y = v.tiles(y, [
        [
          n("Average gain", "Tăng trung bình"),
          `${c.mean > 0 ? "+" : ""}${c.mean.toFixed(1)}`,
          `95%: ${c.lo.toFixed(1)} … ${c.hi.toFixed(1)}`,
          $ ? "ok" : "bad",
        ],
        [
          n("Paired t-test, p", "Kiểm định t ghép cặp, p"),
          pText(c.p),
          `t = ${c.t.toFixed(2)}`,
          $ ? "ok" : "bad",
        ],
        [n("Pass rate before", "Tỉ lệ đạt trước"), `${((g * 100) / k).toFixed(0)}%`, `${g} / ${k}`],
        [
          n("Pass rate after", "Tỉ lệ đạt sau"),
          `${((m * 100) / k).toFixed(0)}%`,
          `${m} / ${k}`,
          d.length ? "warn" : "ok",
        ],
        [
          n("Did not improve", "Không tiến bộ"),
          String(f.length),
          n("people", "người"),
          f.length ? "warn" : "ok",
        ],
      ]);
      const x = Math.max(320, 62 + k * 15);
      const w = s.flatMap((t) => [t.a, t.b]);
      const T = (Math.max(...w) - Math.min(...w)) * 0.06;
      v.panel(
        0.016,
        0.6,
        y,
        y + x,
        n("Each person, lowest first", "Từng người, thấp nhất ở trên"),
        `○ ${n("before", "trước")}   ● ${n("after", "sau")}`,
      );
      const M = v.axis(
        0.1,
        0.59,
        y + 34,
        y + x - 26,
        {
          range: [Math.min(l, ...w) - T, Math.max(l, ...w) + T],
          showgrid: true,
        },
        {
          range: [k - 0.4, -0.6],
          tickvals: s.map((t, e) => e),
          ticktext: s.map((t) => e.safe(H(t.n, 10))),
          showgrid: false,
        },
      );
      v.put(M, {
        type: "scatter",
        mode: "lines",
        x: s.flatMap((t) => [t.a, t.b, null]),
        y: s.flatMap((t, e) => [e, e, null]),
        line: {
          color: "#C7CBD1",
          width: 3,
        },
      });
      v.put(M, {
        type: "scatter",
        mode: "markers",
        x: s.map((t) => t.a),
        y: s.map((t, e) => e),
        marker: {
          size: 8,
          color: "#fff",
          line: {
            color: GREY,
            width: 2,
          },
        },
      });
      v.put(M, {
        type: "scatter",
        mode: "markers",
        x: s.map((t) => t.b),
        y: s.map((t, e) => e),
        marker: {
          size: 10,
          color: s.map((t) => (t.b >= l ? F : BAD)),
        },
      });
      v.seg(M, l, l, 0, 1, NAVY, {
        py: true,
        dash: "dash",
      });
      v.mark(M, l, 1, String(l), {
        py: true,
        v: "bottom",
        color: NAVY,
      });
      const S = y + x / 2;
      v.panel(0.612, 0.984, y, S - 6, n("Score distribution", "Phân bố điểm"));
      v.panel(
        0.612,
        0.984,
        S + 6,
        y + x,
        n("Gain per person", "Mức tăng mỗi người"),
        n("dashed = average", "nét đứt = trung bình"),
      );
      const L = v.axis(0.655, 0.974, y + 34, S - 32, D(e, [n("Before", "Trước"), n("After", "Sau")]), {
        nticks: 5,
      });
      Q(
        v,
        L,
        0,
        s.map((t) => t.a),
        GREY,
        true,
      );
      Q(
        v,
        L,
        1,
        s.map((t) => t.b),
        BLUE,
        true,
      );
      v.seg(L, 0, 1, l, l, NAVY, {
        px: true,
        dash: "dash",
      });
      const E = v.axis(
        0.655,
        0.974,
        S + 40,
        y + x - 26,
        {
          showticklabels: false,
          range: [-0.6, k - 0.4],
        },
        {
          nticks: 5,
          zeroline: true,
          zerolinecolor: GREY,
        },
      );
      const A = s.slice().sort((t, e) => e.d - t.d);
      v.put(E, {
        type: "bar",
        x: A.map((t, e) => e),
        y: A.map((t) => t.d),
        width: 0.75,
        marker: {
          color: A.map((t) => (t.d > 0 ? rgba(F, 0.7) : BAD)),
        },
        customdata: A.map((t) => e.safe(t.n)),
        hovertemplate: "%{customdata}: %{y}<extra></extra>",
      });
      v.seg(E, 0, 1, c.mean, c.mean, NAVY, {
        px: true,
        dash: "dash",
      });
      y += x + 12;
      const B = (t) =>
        t
          .slice(0, 8)
          .map((t) => `${t.n} (${t.b})`)
          .join(", ") + (t.length > 8 ? "…" : "");
      const q = [
        $
          ? n(
              `The course raised scores by ${c.mean.toFixed(1)} on average (95%: ${c.lo.toFixed(1)} to ${c.hi.toFixed(1)}): keep the content.`,
              `Khoá học giúp tăng trung bình ${c.mean.toFixed(1)} điểm (95%: ${c.lo.toFixed(1)} đến ${c.hi.toFixed(1)}): giữ nội dung này.`,
            )
          : n(
              "No clear improvement: review the content, the trainer and the test itself.",
              "Chưa thấy tiến bộ rõ: xem lại nội dung, người dạy và chính bài kiểm tra.",
            ),
      ];
      if (d.length) {
        q.push(
          n(
            `Still below ${l}: ${B(d)}. Coach on the job and test again within 2 weeks.`,
            `Còn dưới ${l}: ${B(d)}. Kèm tại chỗ và kiểm tra lại trong 2 tuần.`,
          ),
        );
      }
      if (f.length) {
        q.push(
          n(
            `No gain: ${B(f)}. Talk to them to find the reason.`,
            `Không tiến bộ: ${B(f)}. Trao đổi riêng để tìm lý do.`,
          ),
        );
      }
      q.push(
        n(
          "Check real work after 1–3 months (defects, kappa): a test score alone does not prove skill.",
          "Sau 1–3 tháng kiểm trên việc thật (tỉ lệ lỗi, kappa): điểm thi chưa chứng minh được tay nghề.",
        ),
      );
      e.note(
        "No comparison group: part of the gain may come from seeing the test a second time.",
        "Không có nhóm đối chứng: một phần mức tăng có thể do đã làm bài kiểm tra một lần.",
      );
      e.stat(
        "Average gain / t / p",
        "Tăng trung bình / t / p",
        `${c.mean.toFixed(2)} / ${c.t.toFixed(3)} / ${c.p.toExponential(2)}`,
      );
      e.stat("Pass rate before → after", "Tỉ lệ đạt trước → sau", `${g}/${k} → ${m}/${k}`);
      return W(e, v, y, n, q, level, n("Training result", "Hiệu quả đào tạo"), [
        `a, b = np.array(${z(s.map((t) => t.a))}), np.array(${z(s.map((t) => t.b))})`,
        'fig, ax = plt.subplots(figsize=(8, 5)); ax.boxplot([a, b]); ax.set_xticks([1, 2], ["Before", "After"])',
      ]);
    },
  });
})();
