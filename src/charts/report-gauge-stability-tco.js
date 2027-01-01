/* One-page reports: gauge stability, total cost of ownership. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text } = Extra;
  const h = Extra.sheetKit;
  const { sheet, HEAD, LANG, speak, today, span, places, two, rgba, mean, sum } = h;
  const { INK, MUTED, NAVY, BLUE, GREY, OK: x, BAD, WARN } = h.C;
  const { close } = Extra.projectKit;
  const M = (t) => JSON.stringify(t);
  const S = (t) => {
    const e = String(t ?? "")
      .trim()
      .replace(",", ".");
    if (e) {
      return Number(e);
    } else {
      return null;
    }
  };
  Extra.add("gaugestable", {
    group: "spc",
    name: ["Gauge stability over time", "Độ ổn định thiết bị đo theo thời gian"],
    fn: "gauge stability drift calibration interval msa reference master",
    controls: [
      col("c", "Reading column", "Cột số đo mẫu chuẩn", {
        pick: 1,
      }),
      col(
        "t",
        "Date / check column (same value = same check)",
        "Cột ngày / lần kiểm (cùng giá trị = cùng một lần)",
        {
          pick: 0,
          any: true,
          id_ok: true,
        },
      ),
      text("ref", "Reference value", "Giá trị chuẩn của mẫu", ""),
      text("tol", "Tolerance (USL − LSL)", "Dung sai (USL − LSL)", ""),
      num("need", "Required Cgk", "Cgk yêu cầu", 1.33),
      ...["part", "gauge", "who"].map((t) => HEAD.find((e) => e.id === t)),
      LANG,
    ],
    draw(t) {
      const i = speak(t);
      const a = t.num(t.v.c);
      const r = t.text(t.v.t);
      const h = S(t.v.ref);
      const c = S(t.v.tol);
      const l = t.n("need");
      if (t.v.c === t.v.t) {
        t.fail("Choose a different column for the date.", "Cột ngày phải khác cột số đo.");
      }
      if (h === null || !Number.isFinite(h)) {
        t.fail("Enter the reference value.", "Hãy nhập giá trị chuẩn của mẫu.");
      }
      if (!(c > 0)) {
        t.fail("Enter the tolerance (a positive number).", "Hãy nhập dung sai (số dương).");
      }
      if (!(l > 0)) {
        t.fail("The requirement must be positive.", "Mức yêu cầu phải là số dương.");
      }
      const $ = a.findIndex((t, e) => t !== null && !r[e]);
      if ($ >= 0) {
        t.fail(
          `Data row ${$ + 1}: the reading has no date / check number.`,
          `Dòng dữ liệu ${$ + 1}: số đo chưa ghi ngày hoặc lần kiểm.`,
        );
      }
      const b = ((L = r.filter((t, e) => t && a[e] !== null)), [...new Set(L)]).map((t) => {
        const e = a.filter((e, n) => e !== null && r[n] === t);
        return {
          d: t,
          v: e,
          n: e.length,
          m: mean(e),
        };
      });
      const y = b.length;
      const E = b.flatMap((t) => t.v);
      var L;
      if (y < 6) {
        t.fail("Needs at least 6 checks on different dates.", "Cần ít nhất 6 lần kiểm khác ngày.");
      }
      if (y > 200) {
        t.fail("At most 200 checks.", "Tối đa 200 lần kiểm.");
      }
      if (new Set(E).size < 2) {
        t.fail(
          "All readings are equal: the resolution is too coarse to see drift.",
          "Mọi số đo bằng nhau: độ phân giải quá thô để thấy trôi.",
        );
      }
      const A = b.map((t) => t.m);
      const D = b.filter((t) => t.n > 1);
      const G = sum(D.map((t) => t.n - 1));
      const H = Core.imr(A);
      const q = G >= 5;
      const O = q
        ? Math.sqrt(sum(D.map((t) => sum(t.v.map((e) => (e - t.m) ** 2)))) / G) / Spc.c4(G + 1)
        : H.sigma;
      if (!(O > 0)) {
        t.fail(
          "No spread within the checks: use a finer resolution or more readings.",
          "Trong mỗi lần kiểm không có phân tán: dùng độ phân giải mịn hơn hoặc đo thêm.",
        );
      }
      const R = c * 0.1 - O * 3 * l;
      const F = b[y - 1];
      const I = F.m - h;
      const P = (t) => (c * 0.1 - Math.abs(t - h)) / (O * 3);
      const z = A.map((t, e) => e + 1);
      const K = mean(z);
      const U = mean(A);
      const Y = sum(z.map((t) => (t - K) ** 2));
      const B = sum(z.map((t, e) => (t - K) * (A[e] - U))) / Y;
      const W = (t) => U + B * (t - K);
      const j = Math.sqrt(sum(A.map((t, e) => (t - W(e + 1)) ** 2)) / (y - 2) / Y);
      const J = j > 0 ? (1 - window.Dist.D.t.cdf(Math.abs(B / j), y - 2)) * 2 : 0;
      const Q = J < 0.05;
      const V = b.filter((t) => Math.abs(t.m - h) > R);
      const X = Math.abs(I) > R;
      const _ = Q && R > 0 ? ((B > 0 ? h + R : h - R) - W(y)) / B : null;
      const Z = _ !== null && _ > 0 && _ <= 5;
      const tt = Q ? [] : H.out;
      const et = R <= 0;
      const level = et || X ? "bad" : Q || tt.length || V.length ? "warn" : "ok";
      const it = sheet(t, 1200);
      const at = Math.max(places(E), places([h]));
      const rt = (t, e = at + 1) => t.toFixed(e);
      const ht = (t) => (t > 0 ? "+" : "") + rt(t);
      let ot = it.header(
        t.title || i("GAUGE STABILITY REPORT", "ĐỘ ỔN ĐỊNH THIẾT BỊ ĐO"),
        `${y} ${i("checks", "lần kiểm")} · ${b[0].d} → ${F.d}`,
        {
          level,
          text: et
            ? i("REPEATABILITY TOO POOR", "ĐỘ LẶP LẠI KHÔNG ĐẠT")
            : X
              ? i("ADJUST NOW", "PHẢI CHỈNH NGAY")
              : Q
                ? i("DRIFTING", "ĐANG TRÔI")
                : level === "warn"
                  ? i("CHECK", "CẦN XEM LẠI")
                  : i("STABLE", "ỔN ĐỊNH"),
        },
        [
          [i("Measuring device", "Thiết bị đo"), t.v.gauge],
          [i("Reference value", "Giá trị chuẩn"), String(t.v.ref)],
          [i("Tolerance", "Dung sai"), String(t.v.tol)],
          [i("Requirement", "Yêu cầu"), `Cgk ≥ ${l}`],
          [i("Part", "Chi tiết"), t.v.part],
          [i("Prepared by", "Người lập"), t.v.who],
          [i("Report date", "Ngày lập"), today()],
        ],
      );
      ot = it.tiles(ot, [
        [
          i("Cgk now", "Cgk hiện tại"),
          two(P(F.m)),
          i("from the last check", "theo lần kiểm cuối"),
          P(F.m) >= l ? "ok" : "bad",
        ],
        [
          i("Bias now", "Độ chệch hiện tại"),
          ht(I),
          `${i("allowed", "cho phép")} ±${rt(Math.max(0, R))}`,
          X || et ? "bad" : "ok",
        ],
        [
          i("Drift per check", "Trôi mỗi lần kiểm"),
          Q ? ht(B) : "—",
          "p " + (J < 0.001 ? "< 0.001" : "= " + J.toFixed(3)),
          Q ? "warn" : "ok",
        ],
        [
          i("Checks left", "Còn mấy lần kiểm"),
          _ === null || _ <= 0 ? "—" : _ > 99 ? "> 99" : String(Math.floor(_)),
          i("before the limit, if it goes on", "tới giới hạn, nếu cứ trôi"),
          Z ? "bad" : "",
        ],
        [i("Checks beyond limit", "Lần kiểm vượt mức"), String(V.length), `/ ${y}`, V.length ? "warn" : "ok"],
      ]);
      const ct = Math.ceil(y / 12);
      it.panel(
        0.016,
        0.984,
        ot,
        ot + 330,
        i("Mean of each check", "Trung bình từng lần kiểm"),
        i("green band: bias that still keeps Cgk", "dải xanh: độ chệch vẫn giữ được Cgk"),
      );
      const lt = it.axis(
        0.085,
        0.972,
        ot + 38,
        ot + 296,
        {
          range: [0.4, y + 0.6],
          tickvals: z.filter((t, e) => e % ct === 0),
          ticktext: b.filter((t, e) => e % ct === 0).map((e) => t.safe(String(e.d).slice(0, 10))),
          tickangle: 0,
        },
        {
          range: span(
            [...E, H.lcl, H.ucl].filter(Number.isFinite),
            {
              lsl: h - c * 0.1,
              usl: h + c * 0.1,
            },
            0.12,
          ),
          nticks: 8,
          tickformat: `.${at}f`,
        },
      );
      if (R > 0) {
        it.area(lt, 0, 1, h - R, h + R, "rgba(21,128,61,0.10)", {
          px: true,
        });
      }
      [
        [h + c * 0.1, "+10% T", "bottom"],
        [h - c * 0.1, "−10% T", "top"],
      ].forEach(([t, e, n]) => {
        it.seg(lt, 0, 1, t, t, BAD, {
          px: true,
          dash: "dash",
        });
        it.mark(lt, 1, t, e, {
          px: true,
          at: "right",
          v: n,
          color: BAD,
          dx: -3,
        });
      });
      it.seg(lt, 0, 1, h, h, x, {
        px: true,
      });
      it.put(lt, {
        type: "scatter",
        mode: "markers",
        x: b.flatMap((t, e) => t.v.map(() => e + 1)),
        y: E,
        marker: {
          size: 4,
          color: rgba(GREY, 0.7),
        },
        hoverinfo: "skip",
      });
      it.put(lt, {
        type: "scatter",
        mode: "lines+markers",
        x: z,
        y: A,
        line: {
          color: rgba(BLUE, 0.6),
          width: 1.4,
        },
        marker: {
          size: 8,
          color: A.map((t, e) => (Math.abs(t - h) > R ? BAD : tt.includes(e) ? WARN : BLUE)),
        },
        customdata: b.map((t) => t.d),
        hovertemplate: "%{customdata}: %{y}<extra></extra>",
      });
      if (Q) {
        it.seg(lt, 1, y, W(1), W(y), WARN, {
          dash: "dot",
          width: 2,
        });
      }
      ot += 342;
      ot = it.table(
        ot,
        [
          [i("Check", "Lần kiểm"), 0.026],
          ["n", 0.3, "right"],
          [i("Mean", "Trung bình"), 0.46, "right"],
          [i("Bias", "Độ chệch"), 0.62, "right"],
          ["Cgk", 0.76, "right"],
          [i("Result", "Kết quả"), 0.974, "right"],
        ],
        b.slice(-10).map((t) => {
          const e = P(t.m) >= l;
          return [
            [String(t.d).slice(0, 18), null, true],
            String(t.n),
            rt(t.m),
            ht(t.m - h),
            [two(P(t.m)), e ? x : BAD, true],
            [
              e ? "✔ " + i("usable", "dùng được") : "✘ " + i("not usable", "không dùng được"),
              e ? x : BAD,
              true,
            ],
          ];
        }),
        23,
      );
      const st = [];
      if (et) {
        st.push(
          i(
            `Even without bias the gauge reaches only Cgk ${two((c * 0.1) / (O * 3))}: repair it or use a finer device before looking at drift.`,
            `Dù không chệch, thiết bị cũng chỉ đạt Cgk ${two((c * 0.1) / (O * 3))}: sửa hoặc đổi thiết bị mịn hơn trước khi xét trôi.`,
          ),
        );
      } else if (X) {
        st.push(
          i(
            `Stop using the gauge, clean and re-measure the reference; if it repeats, adjust by ${ht(-I)} and calibrate. Check parts measured since the last good check (${
              (
                b
                  .slice()
                  .reverse()
                  .find((t) => Math.abs(t.m - h) <= R) || {
                  d: "—",
                }
              ).d
            }).`,
            `Tạm ngừng dùng, lau sạch và đo lại mẫu chuẩn; nếu vẫn vậy thì chỉnh ${ht(-I)} rồi hiệu chuẩn. Kiểm lại chi tiết đã đo từ lần kiểm đạt gần nhất (${
              (
                b
                  .slice()
                  .reverse()
                  .find((t) => Math.abs(t.m - h) <= R) || {
                  d: "—",
                }
              ).d
            }).`,
          ),
        );
      }
      if (!et && Q) {
        st.push(
          !X && _ !== null && _ > 0
            ? i(
                `Drift ${ht(B)} per check. If it continues, the limit is reached in about ${Math.floor(_)} checks: calibrate before then and shorten the interval.`,
                `Trôi ${ht(B)} mỗi lần kiểm. Nếu cứ tiếp tục, khoảng ${Math.floor(_)} lần kiểm nữa sẽ chạm giới hạn: hiệu chuẩn trước lúc đó và rút ngắn chu kỳ.`,
              )
            : i(
                `Drift ${ht(B)} per check is real (p ${J < 0.001 ? "< 0.001" : "= " + J.toFixed(3)}): look for tip wear, temperature or a loose fixture.`,
                `Trôi ${ht(B)} mỗi lần kiểm là có thật (p ${J < 0.001 ? "< 0.001" : "= " + J.toFixed(3)}): kiểm mòn đầu đo, nhiệt độ, đồ gá lỏng.`,
              ),
        );
      }
      if (tt.length) {
        st.push(
          i(
            `Check ${tt
              .slice(0, 4)
              .map((t) => b[t].d)
              .join(", ")} is outside the control limits: look at what was different that day.`,
            `Lần kiểm ${tt
              .slice(0, 4)
              .map((t) => b[t].d)
              .join(", ")} vượt giới hạn kiểm soát: xem ngày đó có gì khác.`,
          ),
        );
      }
      if (!st.length) {
        st.push(
          i(
            "Keep the present check interval and the same reference part.",
            "Giữ chu kỳ kiểm và mẫu chuẩn hiện tại.",
          ),
        );
      }
      if (!q) {
        st.push(
          i(
            "Few repeats per check: read the reference 3 to 5 times each time so that repeatability and drift can be told apart.",
            "Mỗi lần kiểm có ít số đo: nên đo mẫu chuẩn 3 đến 5 lần để tách được độ lặp lại và độ trôi.",
          ),
        );
      }
      if (y < 20) {
        st.push(
          i(
            `${y} checks so far: 20 or more give a firmer judgement.`,
            `Mới có ${y} lần kiểm: từ 20 lần trở lên thì kết luận chắc hơn.`,
          ),
        );
      }
      t.stat("Cgk now / bias", "Cgk hiện tại / độ chệch", `${P(F.m).toFixed(3)} / ${ht(I)}`);
      t.stat("Repeatability s", "Độ lặp lại s", rt(O, at + 3));
      t.stat("Drift per check / p", "Trôi mỗi lần / p", `${B.toExponential(3)} / ${J.toFixed(4)}`);
      t.note(
        "Checks are taken in the order of the table and treated as evenly spaced.",
        "Các lần kiểm lấy theo thứ tự trong bảng và coi như cách đều nhau.",
      );
      return close(t, it, ot, i, st, level, i("Gauge stability", "Độ ổn định thiết bị đo"), [
        `m = ${M(A)}; ref, room = ${h}, ${R}`,
        'fig, ax = plt.subplots(figsize=(10, 5)); ax.plot(range(1, len(m) + 1), m, "o-"); ax.axhline(ref, color="green"); ax.axhspan(ref - max(room, 0), ref + max(room, 0), color="green", alpha=.1)',
      ]);
    },
  });
  const E = [1, 2, 3, 4, 5];
  Extra.add("tco", {
    group: "spc",
    name: [
      "Total cost of ownership (TCO): supplier comparison",
      "Tổng chi phí sở hữu (TCO): so sánh nhà thầu",
    ],
    fn: "tco life cycle cost lcc net present value supplier purchase break even",
    controls: [
      col("k", "Cost item column", "Cột khoản chi", {
        abs: true,
        pick: 0,
        any: true,
      }),
      col("w", "When column (once / year / end)", "Cột lúc chi (một lần / mỗi năm / cuối kỳ)", {
        abs: true,
        pick: 1,
        any: true,
      }),
      ...E.map((t) =>
        col(
          "v" + t,
          `Supplier ${t}${t > 2 ? ", optional" : ""}`,
          `Nhà thầu ${t}${t > 2 ? ", tuỳ chọn" : ""}`,
          {
            abs: true,
            pick: t + 1,
            optional: t > 2,
            auto: true,
            quiet: true,
            loose: true,
          },
        ),
      ),
      num("y", "Years of use", "Số năm sử dụng", 7),
      num("r", "Discount rate, % per year", "Lãi suất chiết khấu, % mỗi năm", 8),
      text("q", "Good parts per year, optional", "Số chi tiết đạt mỗi năm, tuỳ chọn", ""),
      text("cu", "Currency / unit", "Đơn vị tiền", ""),
      ...["mc", "who"].map((t) => HEAD.find((e) => e.id === t)),
      LANG,
    ],
    draw(e) {
      const n = speak(e);
      const i = E.filter((t) => e.v["v" + t] >= 0).map((t) => "v" + t);
      Extra.projectKit.distinct(e, ["k", "w", ...i]);
      if (i.length < 2) {
        e.fail("Needs at least 2 suppliers.", "Cần ít nhất 2 nhà thầu.");
      }
      const a = Extra.projectKit.rowsOf(e, i, ["k", "w"]);
      const r = Math.round(e.n("y"));
      const h = e.n("r") / 100;
      const c = S(e.v.q);
      const l = String(e.v.cu || "").trim();
      if (!(r >= 1) || !(r <= 40)) {
        e.fail("Years of use: 1 to 40.", "Số năm sử dụng từ 1 đến 40.");
      }
      if (!(h >= 0) || !(h < 1)) {
        e.fail("Discount rate: 0 to below 100%.", "Lãi suất từ 0 đến dưới 100%.");
      }
      if (c !== null && !(c > 0)) {
        e.fail("Parts per year must be positive.", "Số chi tiết mỗi năm phải là số dương.");
      }
      if (!a.length || a.length > 40) {
        e.fail("Needs 1 to 40 cost items.", "Cần 1 đến 40 khoản chi.");
      }
      a.forEach((t) => {
        const n = t.w.toLowerCase();
        t.t = /^(một lần|1 lần|once|one|ban đầu|initial)/.test(n)
          ? 0
          : /(năm|year|annual)/.test(n)
            ? 1
            : /^(cuối|end|thu hồi|residual)/.test(n)
              ? 2
              : -1;
        if (t.t < 0) {
          e.fail(
            `Data row ${t.row}: write "once", "year" or "end" in the When column.`,
            `Dòng dữ liệu ${t.row}: cột lúc chi phải là "một lần", "mỗi năm" hoặc "cuối kỳ".`,
          );
        }
      });
      const u = (t) => (h ? (1 - (1 + h) ** -t) / h : t);
      const p = (t, e) =>
        sum(a.filter((t) => t.t === 0).map((e) => e[t])) +
        u(e) * sum(a.filter((t) => t.t === 1).map((e) => e[t]));
      const g = i.map((t) => ({
        id: t,
        n: e.head[e.v[t]],
        once: sum(a.filter((t) => t.t === 0).map((e) => e[t])),
        year: sum(a.filter((t) => t.t === 1).map((e) => e[t])),
        end: sum(a.filter((t) => t.t === 2).map((e) => e[t])) / (1 + h) ** r,
      }));
      g.forEach((t) => {
        t.run = t.year * u(r);
        t.all = t.once + t.run + t.end;
      });
      if (g.some((t) => !(t.all > 0))) {
        e.fail(
          "A total cost is zero or negative: check the signs (only income at the end is negative).",
          "Có tổng chi phí bằng 0 hoặc âm: kiểm lại dấu (chỉ tiền thu hồi cuối kỳ mới ghi số âm).",
        );
      }
      const f = g.slice().sort((t, e) => t.all - e.all);
      const C = f[0];
      const T = f[1];
      const L = T.all / C.all - 1;
      const A = g.slice().sort((t, e) => t.once - e.once)[0];
      const D = L < 0.05;
      const G = Math.max(...g.map((t) => t.all));
      const minimumFractionDigits = G >= 1000 ? 0 : G >= 10 ? 1 : 2;
      const q = (t) =>
        t
          .toLocaleString("en-US", {
            minimumFractionDigits,
            maximumFractionDigits: minimumFractionDigits,
          })
          .replace(/,/g, " ");
      const O =
        (A !== C &&
          Array.from(
            {
              length: r,
            },
            (t, e) => e + 1,
          ).find((t) => p(C.id, t) < p(A.id, t))) ||
        null;
      const level = D ? "warn" : "ok";
      const F = sheet(e, 1300);
      const I = (t, e) => (String(t).length > e ? String(t).slice(0, e - 1) + "…" : String(t));
      let P = F.header(
        e.title || n("TOTAL COST OF OWNERSHIP", "TỔNG CHI PHÍ SỞ HỮU (TCO)"),
        `${g.length} ${n("suppliers", "nhà thầu")} · ${r} ${n("years", "năm")} · ${+(h * 100).toFixed(2)}%${l ? " · " + l : ""}`,
        {
          level,
          text: D ? n("ALMOST EQUAL", "GẦN NHƯ NGANG NHAU") : `${I(C.n, 16)}: ${n("LOWEST", "THẤP NHẤT")}`,
        },
        [
          [n("Machine / project", "Máy / dự án"), e.v.mc],
          [n("Unit", "Đơn vị"), l],
          [n("Prepared by", "Người lập"), e.v.who],
          [n("Report date", "Ngày lập"), today()],
        ],
      );
      P = F.tiles(P, [
        [n("Lowest total", "Tổng thấp nhất"), q(C.all), I(C.n, 22), "ok"],
        [
          n("Next one", "Đứng thứ hai"),
          `+${(L * 100).toFixed(1)}%`,
          `${I(T.n, 14)} · ${q(T.all)}`,
          D ? "warn" : "",
        ],
        [n("Lowest purchase price", "Giá mua thấp nhất"), q(A.once), I(A.n, 22), ""],
        [
          n("Extra price paid back", "Bù lại giá mua sau"),
          A === C ? "—" : O ? `${O} ${n("yr", "năm")}` : "—",
          A === C ? n("also the cheapest to buy", "giá mua cũng thấp nhất") : `${I(C.n, 10)} / ${I(A.n, 10)}`,
          "",
        ],
        [
          n("Cost per part", "Chi phí mỗi chi tiết"),
          c ? (C.all / (c * u(r))).toPrecision(3) : "—",
          c ? I(C.n, 22) : n("enter parts per year", "nhập số chi tiết mỗi năm"),
          "",
        ],
      ]);
      F.panel(
        0.016,
        0.5,
        P,
        P + 290,
        n("What the money is spent on", "Tiền chi vào đâu"),
        n("number on the bar: total after end value", "số trên cột: tổng đã trừ thu hồi"),
      );
      F.panel(
        0.512,
        0.984,
        P,
        P + 290,
        n("Total cost by year", "Chi phí cộng dồn theo năm"),
        n("without income at the end", "chưa trừ tiền thu hồi cuối kỳ"),
      );
      const z = F.axis(
        0.075,
        0.49,
        P + 62,
        P + 256,
        {
          range: [-0.6, g.length - 0.4],
          tickvals: g.map((t, e) => e),
          ticktext: g.map((t) => e.safe(I(t.n, 14))),
        },
        {
          rangemode: "tozero",
          nticks: 6,
        },
      );
      [
        ["once", NAVY, n("purchase", "mua ban đầu")],
        ["run", "#FCBF1D", n("running", "vận hành")],
      ].forEach(([t, color, n], i) => {
        F.put(z, {
          type: "bar",
          x: g.map((t, e) => e),
          y: g.map((e) => e[t]),
          base: g.map((t) => (i ? t.once : 0)),
          width: 0.55,
          marker: {
            color: rgba(color, 0.88),
          },
          hovertemplate: `${n}: %{y}<extra></extra>`,
        });
        F.say(0.075 + i * 0.13, P + 46, "■ " + n, {
          size: 11,
          color,
          bold: true,
        });
      });
      g.forEach((t, e) =>
        F.mark(z, e, t.once + t.run, q(t.all), {
          v: "bottom",
          size: 13,
          color: t === C ? x : INK,
        }),
      );
      const K = F.axis(
        0.57,
        0.955,
        P + 62,
        P + 256,
        {
          range: [0, r * 1.04],
          nticks: Math.min(8, r + 1),
        },
        {
          rangemode: "tozero",
          nticks: 6,
        },
      );
      const U = [BLUE, "#FCBF1D", "#08908C", "#80529A", GREY];
      g.forEach((t, e) => {
        const n = Array.from(
          {
            length: r + 1,
          },
          (t, e) => e,
        );
        F.put(K, {
          type: "scatter",
          mode: "lines+markers",
          x: n,
          y: n.map((e) => p(t.id, e)),
          line: {
            color: U[e],
            width: 2.2,
          },
          marker: {
            size: 5,
          },
          name: t.n,
        });
        F.say(0.57 + e * (0.4 / g.length), P + 46, "■ " + I(t.n, Math.floor(52 / g.length)), {
          size: 11,
          color: U[e],
          bold: true,
        });
      });
      P += 302;
      const Y = a
        .map((t) => {
          const e = t.t === 0 ? 1 : t.t === 1 ? u(r) : (1 + h) ** -r;
          const n = i.map((n) => t[n] * e);
          return {
            q: t,
            v: n,
            d: Math.max(...n) - Math.min(...n),
          };
        })
        .sort((t, e) => e.d - t.d);
      const B = (t) => 0.974 - (i.length - 1 - t) * (0.52 / i.length);
      const W = [n("once", "một lần"), n("each year", "mỗi năm"), n("at the end", "cuối kỳ")];
      P = F.table(
        P,
        [
          [n("Item (biggest difference first)", "Khoản chi (chênh nhiều nhất trước)"), 0.026],
          [n("When", "Lúc chi"), 0.35],
          ...g.map((t, e) => [I(t.n, 14), B(e), "right"]),
        ],
        [
          ...Y.slice(0, 14).map((t) => [[I(t.q.k, 40), null, true], W[t.q.t], ...t.v.map((t) => q(t))]),
          [[n("Total", "Cộng"), null, true], "", ...g.map((t) => [q(t.all), t === C ? x : INK, true])],
        ],
        23,
      );
      if (Y.length > 14) {
        F.say(
          0.026,
          P - 2,
          `… ${Y.length - 14} ${n("more items, included in the total", "khoản nữa, đã tính trong tổng")}`,
          {
            size: 11,
            color: MUTED,
          },
        );
        P += 12;
      }
      const j = [];
      [
        [Math.max(1, Math.round(r / 2)), h],
        [r * 2 > 40 ? 40 : r * 2, h],
      ].forEach(([t]) => {
        const e = g.slice().sort((e, n) => p(e.id, t) - p(n.id, t))[0];
        if (e !== C) {
          j.push([t, e.n]);
        }
      });
      const J = [
        D
          ? n(
              `${C.n} and ${T.n} differ by only ${(L * 100).toFixed(1)}%, less than the uncertainty of these estimates: decide on quality, service and delivery.`,
              `${C.n} và ${T.n} chỉ chênh ${(L * 100).toFixed(1)}%, nhỏ hơn sai số của các con số ước tính: hãy quyết định theo chất lượng, dịch vụ, tiến độ.`,
            )
          : n(
              `${C.n} costs least over ${r} years, ${q(T.all - C.all)} below ${T.n}.`,
              `${C.n} tốn ít nhất trong ${r} năm, thấp hơn ${T.n} ${q(T.all - C.all)}.`,
            ),
      ];
      if (A !== C) {
        J.push(
          n(
            `${A.n} is cheapest to buy but not to own. The dearer price of ${C.n} is paid back ${O ? `in year ${O}` : "only through the value at the end"}.`,
            `${A.n} có giá mua thấp nhất nhưng không rẻ nhất khi dùng. Phần giá mua cao hơn của ${C.n} được bù lại ${O ? `ở năm thứ ${O}` : "chỉ nhờ tiền thu hồi cuối kỳ"}.`,
          ),
        );
      }
      J.push(
        n(
          `Largest difference: "${Y[0].q.k}". Ask the suppliers to guarantee this figure in the contract.`,
          `Khoản chênh nhiều nhất: "${Y[0].q.k}". Yêu cầu nhà thầu cam kết con số này trong hợp đồng.`,
        ),
      );
      j.forEach(([t, e]) =>
        J.push(
          n(
            `With ${t} years of use, ${e} would be lowest: agree on the years first.`,
            `Nếu dùng ${t} năm thì ${e} lại thấp nhất: thống nhất số năm sử dụng trước.`,
          ),
        ),
      );
      g.forEach((t) =>
        e.stat(
          `${t.n}: once / running / total`,
          `${t.n}: ban đầu / vận hành / tổng`,
          `${q(t.once)} / ${q(t.run)} / ${q(t.all)}`,
        ),
      );
      e.note(
        "Yearly costs are counted at the end of each year. Prices are assumed constant. Cost per part discounts the parts as well as the money.",
        "Chi phí hằng năm tính vào cuối mỗi năm. Giả định giá không đổi. Chi phí mỗi chi tiết: cả tiền và số chi tiết đều chiết khấu.",
      );
      return close(e, F, P, n, J, level, n("Total cost of ownership", "Tổng chi phí sở hữu"), [
        `names, once, run = ${M(g.map((t) => t.n))}, ${M(g.map((t) => t.once))}, ${M(g.map((t) => t.run))}`,
        'fig, ax = plt.subplots(figsize=(8, 5)); ax.bar(names, once, label="purchase"); ax.bar(names, run, bottom=once, label="running"); ax.legend()',
      ]);
    },
  });
})();
