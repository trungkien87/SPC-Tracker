/* Three-way control chart. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const { col, num, text } = Extra;
  const i = Extra.sheetKit;
  const {
    sheet,
    HEAD,
    LANG,
    speak,
    today,
    spec,
    span,
    places,
    two,
    rgba,
    sum,
    mean,
    sd: $,
    conclude,
    trust,
    judge,
  } = i;
  const { NAVY, BLUE, TEAL, GREY, OK: S, BAD, WARN } = i.C;
  const A = Extra.py;
  const N = (n) => [...new Set(n)];
  Extra.add("threeway", {
    group: "spc",
    name: [
      "Three-way control chart (several positions per sample)",
      "Biểu đồ kiểm soát three-way (nhiều vị trí mỗi lần lấy mẫu)",
    ],
    fn: "three-way between within i-mr-s control chart cavity position khoang khuon vi tri",
    controls: [
      col("c", "Measurement column (in time order)", "Cột số đo (theo thời gian)", {
        pick: 2,
      }),
      col(
        "b",
        "Sample number column, optional (replaces the size)",
        "Cột số lần lấy mẫu, tuỳ chọn (thay cho số lượng)",
        {
          optional: true,
          any: true,
          id_ok: true,
          quiet: true,
        },
      ),
      num("n", "Values per sample", "Số đo trong một lần lấy mẫu", 5),
      col("q", "Position / cavity column, optional", "Cột vị trí / khoang khuôn, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("lsl", "LSL, optional", "LSL, tuỳ chọn", ""),
      text("usl", "USL, optional", "USL, tuỳ chọn", ""),
      ...HEAD,
      LANG,
    ],
    draw(e) {
      const a = speak(e);
      const l = e.num(e.v.c);
      const i = Math.round(e.n("n"));
      const h = e.v.b >= 0 ? e.text(e.v.b) : null;
      const o = e.v.q >= 0 ? e.text(e.v.q) : null;
      const g = (n) => {
        if (!String(e.v[n] ?? "").trim()) {
          return null;
        }
        const t = e.n(n);
        if (!Number.isFinite(t)) {
          e.fail("LSL / USL must be numbers.", "LSL / USL phải là số.");
        }
        return t;
      };
      const E = {
        lsl: g("lsl"),
        usl: g("usl"),
        tl: String(e.v.lsl ?? "").trim(),
        tu: String(e.v.usl ?? "").trim(),
      };
      const q = E.lsl !== null || E.usl !== null;
      if (E.lsl !== null && E.usl !== null && E.lsl >= E.usl) {
        e.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
      }
      if ((h && e.v.b === e.v.c) || (o && (e.v.q === e.v.c || e.v.q === e.v.b))) {
        e.fail(
          "Measurement, sample and position must be different columns.",
          "Cột số đo, lần lấy mẫu và vị trí phải khác nhau.",
        );
      }
      if (!h && (!(i >= 2) || !(i <= 50))) {
        e.fail("Values per sample must be 2 to 50.", "Số đo trong một lần lấy mẫu phải từ 2 đến 50.");
      }
      const U = h
        ? N(h.filter((n, t) => n && l[t] !== null)).map((n) => ({
            name: n,
            id: l.map((n, t) => t).filter((t) => h[t] === n && l[t] !== null),
          }))
        : Array.from(
            {
              length: Math.floor(l.length / i),
            },
            (n, t) => ({
              name: String(t + 1),
              id: Array.from(
                {
                  length: i,
                },
                (n, e) => t * i + e,
              ).filter((n) => l[n] !== null),
            }),
          );
      const R = new Map();
      U.forEach((n) => R.set(n.id.length, (R.get(n.id.length) || 0) + 1));
      const O = h ? [...R].sort((n, t) => t[1] - n[1] || t[0] - n[0])[0]?.[0] : i;
      const B = U.filter((n) => n.id.length === O).map((n) => ({
        name: n.name,
        id: n.id,
        v: n.id.map((n) => l[n]),
      }));
      const H = B.length;
      const X = U.length - H;
      if (!(O >= 2) || !(O <= 50)) {
        e.fail("Each sample needs 2 to 50 values.", "Mỗi lần lấy mẫu cần từ 2 đến 50 số đo.");
      }
      if (H < 8) {
        e.fail(
          `Needs at least 8 complete samples; found ${H}.`,
          `Cần ít nhất 8 lần lấy mẫu đủ số đo; đang có ${H}.`,
        );
      }
      if (H > 200) {
        e.fail("At most 200 samples.", "Tối đa 200 lần lấy mẫu.");
      }
      if (X) {
        e.note(
          `${X} sample(s) without exactly ${O} values were left out.`,
          `Đã bỏ ${X} lần lấy mẫu không có đúng ${O} số đo.`,
        );
      }
      const F = B.flatMap((n) => n.v);
      const P = B.map((n) => mean(n.v));
      const G = B.map((n) => $(n.v));
      const j = P.map((n, t) => (t ? Math.abs(n - P[t - 1]) : null));
      const I = mean(j.slice(1));
      const z = mean(P);
      const D = H * (O - 1);
      const K = Math.sqrt(sum(G.map((n) => n * n)) / H) / Spc.c4(D + 1);
      const V = I / 1.128;
      if (!(K > 0) || !(V > 0)) {
        e.fail(
          "The values do not vary inside or between the samples.",
          "Số đo không thay đổi trong một lần hoặc giữa các lần lấy mẫu.",
        );
      }
      const W = Math.sqrt(Math.max(0, V * V - (K * K) / O));
      const Y = Math.sqrt(W * W + K * K);
      const _ = (W * 100 * W) / (Y * Y);
      const Q = V * 3;
      const J = I * 3.267;
      const Z = Spc.c4(O);
      const nn = Z * K;
      const tn = nn + K * 3 * Math.sqrt(1 - Z * Z);
      const en = Math.max(0, nn - K * 3 * Math.sqrt(1 - Z * Z));
      const an = (K * 3) / Math.sqrt(O);
      const ln = Spc.checkRules(P, z, V, "nelson");
      const sn = (n) => ln.filter((t) => t.rules.includes(n)).map((n) => n.i);
      const hn = sn(1);
      const on = sn(2);
      const rn = sn(3);
      const mn = j.map((n, t) => (n !== null && n > J ? t : -1)).filter((n) => n >= 0);
      const cn = G.map((n, t) => (n > tn ? t : -1)).filter((n) => n >= 0);
      const gn = P.filter((n) => Math.abs(n - z) > an).length;
      const un = (O * sum(P.map((n) => (n - z) ** 2))) / (H - 1) / (sum(G.map((n) => n * n)) / H);
      const pn = Extra.stats.util.fTail(un, H - 1, D);
      const dn = pn < 0.01;
      const fn = H < 20;
      const vn = B.filter((n) =>
        n.v.some((n) => (E.lsl !== null && n < E.lsl) || (E.usl !== null && n > E.usl)),
      );
      const $n = F.filter((n) => (E.lsl !== null && n < E.lsl) || (E.usl !== null && n > E.usl)).length;
      const yn = q ? Extra.cap.indices(mean(F), Y, E.lsl, E.usl) : null;
      const bn = o ? N(F.map((n, t) => o[B[Math.floor(t / O)].id[t % O]])) : [];
      if (o && bn.length > 24) {
        e.fail("At most 24 positions.", "Tối đa 24 vị trí.");
      }
      const kn =
        o && bn.length === O && bn.length > 1 && B.every((n) => new Set(n.id.map((n) => o[n])).size === O);
      const xn = bn.map((n) =>
        B.flatMap((t, e) =>
          t.id.map((a, l) => (o[a] === n ? t.v[l] - P[e] : null)).filter((n) => n !== null),
        ),
      );
      const Ln = xn.map(mean);
      let wn = null;
      if (kn) {
        const t = H * sum(Ln.map((n) => n * n));
        const e = sum(xn.flatMap((n, t) => n.map((n) => (n - Ln[t]) ** 2)));
        const a = (H - 1) * (O - 1);
        wn = e > 0 ? Extra.stats.util.fTail(t / (O - 1) / (e / a), O - 1, a) : 0;
      }
      if (o && !kn) {
        e.note(
          "The position effect is shown but not tested: every sample must hold every position exactly once.",
          "Chỉ vẽ ảnh hưởng của vị trí, không kiểm định: mỗi lần lấy mẫu phải có đủ mọi vị trí, mỗi vị trí một số đo.",
        );
      }
      const Cn = wn !== null && wn < 0.01;
      const Sn = Ln.indexOf(Math.max(...Ln));
      const Mn = Ln.indexOf(Math.min(...Ln));
      const Tn = places(F);
      const An = (n, t = Tn + 1) => n.toFixed(t);
      const Nn = (n) =>
        N(n)
          .sort((n, t) => n - t)
          .slice(0, 6)
          .map((n) => B[n].name)
          .join(", ") + (N(n).length > 6 ? "…" : "");
      const En = N([...hn, ...on]);
      const qn = N([...En, ...mn, ...cn]);
      const Un = (n) => (n < 0.001 ? "< 0.001" : "= " + n.toFixed(3));
      const level = $n ? "bad" : qn.length || fn || rn.length || Cn ? "warn" : "ok";
      const On = sheet(e, 1800);
      let Bn = On.header(
        e.title || a("THREE-WAY CONTROL CHART", "BIỂU ĐỒ KIỂM SOÁT THREE-WAY"),
        `${H} ${a("samples", "lần lấy mẫu")} × ${O} ${a("values", "số đo")}`,
        {
          level,
          text: $n
            ? a("PARTS OUT OF SPEC", "CÓ HÀNG NGOÀI DUNG SAI")
            : qn.length
              ? a("NOT STABLE YET", "CHƯA ỔN ĐỊNH")
              : Cn
                ? a("POSITIONS DIFFER", "VỊ TRÍ LỆCH NHAU")
                : fn || rn.length
                  ? a("LOOK CLOSER", "CẦN THEO DÕI THÊM")
                  : a("STABLE", "ỔN ĐỊNH"),
        },
        [
          [a("Part", "Chi tiết"), e.v.part],
          [a("Characteristic", "Đặc tính"), e.head[e.v.c]],
          [a("Specification", "Giới hạn kỹ thuật"), q ? spec(E) : ""],
          [a("Machine / line", "Máy / dây chuyền"), e.v.mc],
          [a("Measuring device", "Thiết bị đo"), e.v.gauge],
          [a("Position", "Vị trí"), o ? `${e.head[e.v.q]} (${bn.length})` : ""],
          [a("Prepared by", "Người lập"), e.v.who],
          [a("Report date", "Ngày lập"), today()],
        ],
      );
      Bn = On.tiles(Bn, [
        [
          a("Signals: mean", "Bất thường: trung bình"),
          String(En.length),
          `/ ${H} ${a("samples", "lần")}`,
          En.length ? "warn" : "ok",
        ],
        [
          a("Signals: between", "Bất thường: giữa các lần"),
          String(mn.length),
          a("jumps between samples", "bước nhảy giữa hai lần"),
          mn.length ? "warn" : "ok",
        ],
        [
          a("Signals: within", "Bất thường: trong một lần"),
          String(cn.length),
          a("spread inside a sample", "phân tán trong một lần"),
          cn.length ? "warn" : "ok",
        ],
        [
          a("Variation between samples", "Biến động giữa các lần"),
          `${_.toFixed(0)}%`,
          a("of the total variance", "của phương sai tổng"),
          "",
        ],
        [
          a("An X̄ chart would alarm", "Nếu dùng X̄ thường sẽ báo"),
          String(gn),
          `/ ${H} ${a("samples", "lần")}`,
          "",
        ],
        ...(yn
          ? [
              [
                a("Cpk (between + within)", "Cpk (giữa + trong)"),
                two(yn.k),
                $n
                  ? `${$n} ${a("values out of spec", "số đo ngoài")}`
                  : qn.length
                    ? a("not stable: for reference", "chưa ổn định: tham khảo")
                    : a("no value out of spec", "không số đo nào ngoài"),
                $n ? "bad" : qn.length ? "warn" : "",
              ],
            ]
          : []),
      ]);
      const Hn = [
        En.length
          ? a(`the mean gives a signal at sample ${Nn(En)}`, `trung bình bất thường ở lần ${Nn(En)}`)
          : "",
        mn.length ? a(`a jump arrives at sample ${Nn(mn)}`, `có bước nhảy khi sang lần ${Nn(mn)}`) : "",
        cn.length
          ? a(`the spread inside sample ${Nn(cn)} is too large`, `phân tán trong lần ${Nn(cn)} quá lớn`)
          : "",
      ].filter(Boolean);
      Bn = conclude(
        On,
        Bn,
        a,
        level,
        ($n
          ? a(
              `${$n} value(s) are out of spec: hold those parts first. `,
              `Có ${$n} số đo ngoài dung sai: giữ lại các chi tiết đó trước. `,
            )
          : "") +
          (Hn.length
            ? a(`The process is not stable: ${Hn.join("; ")}.`, `Quá trình chưa ổn định: ${Hn.join("; ")}.`)
            : rn.length
              ? a(
                  `No point is beyond the limits, but the mean may be drifting up to sample ${Nn(rn.slice(-1))}.`,
                  `Không điểm nào vượt giới hạn, nhưng trung bình có thể đang trôi, tới lần ${Nn(rn.slice(-1))}.`,
                )
              : a(
                  "Mean, difference between samples and spread inside a sample show no signal.",
                  "Trung bình, chênh giữa các lần và phân tán trong một lần đều không có bất thường.",
                )) +
          (fn
            ? a(
                ` Only ${H} samples, so the limits are provisional.`,
                ` Mới có ${H} lần lấy mẫu nên giới hạn chỉ là tạm tính.`,
              )
            : "") +
          (Cn
            ? a(
                ` Positions differ: ${bn[Sn]} is ${An(Ln[Sn] - Ln[Mn])} above ${bn[Mn]}.`,
                ` Các vị trí khác nhau: ${bn[Sn]} cao hơn ${bn[Mn]} ${An(Ln[Sn] - Ln[Mn])}.`,
              )
            : ""),
      );
      Bn = trust(On, Bn, a, a("Is this the right chart?", "Dùng biểu đồ này có hợp không?"), [
        [
          a("Amount of data", "Lượng dữ liệu"),
          `${H} ${a("samples", "lần")} × ${O}`,
          a("20 to 25 samples or more", "từ 20 đến 25 lần trở lên"),
          fn ? judge("warn", a("little", "còn ít")) : judge("ok", a("met", "đạt")),
        ],
        [
          a("Samples really differ", "Các lần khác nhau thật"),
          `F = ${un.toFixed(1)}, p ${Un(pn)}`,
          a("p < 0.01, otherwise X̄–s is enough", "p < 0,01; nếu không thì X̄–s là đủ"),
          dn
            ? judge("ok", a("three-way fits", "hợp three-way"))
            : judge("none", a("X̄–s is enough", "X̄–s là đủ")),
        ],
        [
          a("Positions alike", "Các vị trí giống nhau"),
          wn === null
            ? o
              ? a("not tested", "không kiểm định")
              : a("no position column", "chưa có cột vị trí")
            : `p ${Un(wn)}`,
          "p ≥ 0.01",
          wn === null
            ? judge("none", a("not checked", "chưa kiểm"))
            : Cn
              ? judge("warn", a("they differ", "có khác nhau"))
              : judge("ok", a("met", "đạt")),
        ],
      ]);
      const Xn = P.map((n, t) => t + 1);
      const Fn = (n, t, e, a, l, i, s, h, o) => {
        On.panel(0.016, 0.984, Bn, Bn + n, t, e);
        const r = [...a.filter((n) => n !== null), i, ...(s === null ? [] : [s])];
        const m = (Math.max(...r) - Math.min(...r)) * 0.12 || 1;
        const c = On.axis(
          0.078,
          0.905,
          Bn + 34,
          Bn + n - 24,
          {
            range: [0.4, H + 0.6],
            nticks: 12,
          },
          {
            range: [o ? Math.min(...r) - m : 0, Math.max(...r) + m],
            nticks: 5,
            tickformat: `.${Math.max(1, Tn)}f`,
          },
        );
        if (o) {
          o(c);
        }
        [
          [i, "UCL", WARN],
          [l, "CL", S],
          ...(s === null || (!o && s === 0) ? [] : [[s, "LCL", WARN]]),
        ].forEach(([n, t, color]) => {
          On.seg(c, 0, 1, n, n, color, {
            px: true,
            dash: t === "CL" ? "solid" : "dash",
          });
          On.mark(c, 1, n, `${t} ${An(n)}`, {
            px: true,
            at: "left",
            dx: 4,
            color,
            size: 10,
          });
        });
        On.put(c, {
          type: "scatter",
          mode: "lines+markers",
          x: Xn,
          y: a,
          customdata: B.map((n) => n.name),
          hovertemplate: "%{customdata}: %{y}<extra></extra>",
          line: {
            color: rgba(BLUE, 0.7),
            width: 1.3,
          },
          marker: {
            size: a.map((n, t) => (h.includes(t) ? 9 : H > 80 ? 4 : 6)),
            color: a.map((n, t) => (h.includes(t) ? BAD : BLUE)),
          },
        });
        Bn += n + 12;
      };
      Fn(
        226,
        a("1. Sample means", "1. Trung bình từng lần lấy mẫu"),
        a("grey band = limits an X̄ chart would use", "dải xám = giới hạn nếu dùng biểu đồ X̄ thường"),
        P,
        z,
        z + Q,
        z - Q,
        En,
        (n) =>
          On.area(n, 0, 1, z - an, z + an, "rgba(102,102,102,0.14)", {
            px: true,
          }),
      );
      Fn(
        166,
        a(
          "2. Between samples: step from the previous one (MR)",
          "2. Giữa các lần: chênh so với lần trước (MR)",
        ),
        "UCL = 3.267·MR̄",
        j,
        I,
        J,
        null,
        mn,
      );
      Fn(
        166,
        a("3. Within a sample: standard deviation (s)", "3. Trong một lần: độ lệch chuẩn (s)"),
        "",
        G,
        nn,
        tn,
        en,
        cn,
      );
      if (o) {
        On.panel(
          0.016,
          0.984,
          Bn,
          Bn + 200,
          a(
            "Difference from the sample mean, by position",
            "Chênh so với trung bình của lần đó, theo vị trí",
          ),
          a("dot = one value, bar = mean", "chấm = một số đo, vạch = trung bình"),
        );
        const n = On.axis(
          0.078,
          0.972,
          Bn + 34,
          Bn + 174,
          {
            range: [-0.6, bn.length - 0.4],
            tickvals: bn.map((n, t) => t),
            ticktext: bn.map((n) =>
              e.safe(
                ((n, t) => (String(n).length > t ? String(n).slice(0, t - 1) + "…" : String(n)))(
                  n,
                  bn.length > 12 ? 5 : 12,
                ),
              ),
            ),
          },
          {
            nticks: 5,
            tickformat: `.${Math.max(1, Tn)}f`,
          },
        );
        On.seg(n, 0, 1, 0, 0, GREY, {
          px: true,
        });
        xn.forEach((t, e) => {
          On.put(n, {
            type: "scatter",
            mode: "markers",
            x: t.map((n, a) => e - 0.22 + ((((a * 7) % t.length) + 0.5) * 0.44) / t.length),
            y: t,
            marker: {
              size: 4,
              color: rgba(TEAL, 0.45),
            },
            hoverinfo: "y",
          });
          On.put(n, {
            type: "scatter",
            mode: "lines",
            x: [e - 0.3, e + 0.3],
            y: [Ln[e], Ln[e]],
            line: {
              color: !Cn || (e !== Sn && e !== Mn) ? NAVY : BAD,
              width: 3,
            },
          });
          On.mark(n, e + 0.31, Ln[e], `${Ln[e] >= 0 ? "+" : "−"}${An(Math.abs(Ln[e]))}`, {
            at: "left",
            size: 10,
            color: NAVY,
          });
        });
        Bn += 212;
      }
      const Pn = "right";
      const Gn = (n, t, e) => [[n, null, true], An(t, Tn + 2), `${((t * 100 * t) / (Y * Y)).toFixed(0)}%`, e];
      Bn = On.table(
        Bn,
        [
          [a("Source of variation", "Nguồn biến động"), 0.026],
          ["σ", 0.4, Pn],
          [a("Share of variance", "Tỉ trọng phương sai"), 0.58, Pn],
          [a("Where to look", "Tìm ở đâu"), 0.62],
        ],
        [
          Gn(
            a("Between samples", "Giữa các lần lấy mẫu"),
            W,
            a("time, batch, set-up, temperature, tool", "thời gian, lô, set-up, nhiệt độ, dao"),
          ),
          Gn(
            a("Within a sample", "Trong một lần lấy mẫu"),
            K,
            a("position, cavity, fixture, measuring", "vị trí, khoang, đồ gá, phép đo"),
          ),
          Gn(a("Together", "Gộp lại"), Y, yn ? `Cpk = ${two(yn.k)}` : ""),
        ],
      );
      const jn = [];
      if ($n) {
        jn.push(
          a(
            `${$n} value(s) out of spec in sample ${vn
              .slice(0, 6)
              .map((n) => n.name)
              .join(", ")}: hold those parts and sort the production around them.`,
            `${$n} số đo ngoài dung sai ở lần ${vn
              .slice(0, 6)
              .map((n) => n.name)
              .join(", ")}: giữ lại các chi tiết đó và lọc hàng làm quanh thời điểm ấy.`,
          ),
        );
      }
      if (En.length || mn.length) {
        jn.push(
          a(
            `Sample ${Nn([...En, ...mn])}: look for something that changed over time (batch, set-up, tool, temperature, shift).`,
            `Lần ${Nn([...En, ...mn])}: tìm thứ thay đổi theo thời gian (lô, set-up, dao, nhiệt độ, ca).`,
          ),
        );
      }
      if (cn.length) {
        jn.push(
          a(
            `Sample ${Nn(cn)}: look inside the sample (one position, clamping, a wrong reading). Measure again first.`,
            `Lần ${Nn(cn)}: tìm nguyên nhân bên trong lần đó (một vị trí, kẹp phôi, đọc nhầm). Đo lại trước.`,
          ),
        );
      }
      if (Cn) {
        jn.push(
          a(
            `${bn[Sn]} and ${bn[Mn]} differ by ${An(Ln[Sn] - Ln[Mn])} on average (p ${Un(wn)}): correct the position or cavity; adjusting the whole machine does not help.`,
            `${bn[Sn]} và ${bn[Mn]} chênh trung bình ${An(Ln[Sn] - Ln[Mn])} (p ${Un(wn)}): sửa đúng vị trí hoặc khoang đó; chỉnh cả máy không giải quyết được.`,
          ),
        );
      }
      if (dn) {
        if (gn > En.length) {
          jn.push(
            a(
              `An ordinary X̄ chart would alarm at ${gn} of ${H} samples because it ignores the normal difference between samples: use the limits of this chart.`,
              `Biểu đồ X̄ thường sẽ báo ở ${gn} / ${H} lần, vì nó bỏ qua chênh lệch bình thường giữa các lần: hãy dùng giới hạn của biểu đồ này.`,
            ),
          );
        }
      } else {
        jn.push(
          a(
            "The samples do not differ more than the values inside them: an ordinary X̄–s chart is enough and reacts faster.",
            "Các lần lấy mẫu không khác nhau nhiều hơn chênh lệch bên trong: dùng biểu đồ X̄–s thường là đủ và nhạy hơn.",
          ),
        );
      }
      if (fn) {
        jn.push(
          a(
            `Collect at least 20 to 25 samples (now ${H}), then fix the limits.`,
            `Lấy đủ từ 20 đến 25 lần (hiện có ${H}) rồi mới chốt giới hạn.`,
          ),
        );
      }
      if (level === "ok") {
        jn.push(
          a(
            "Keep the current settings and continue with these limits.",
            "Giữ thông số hiện tại và tiếp tục dùng các giới hạn này.",
          ),
        );
      }
      if (qn.length === 1) {
        e.note(
          "A single signal can be chance. Look for a cause before changing the process.",
          "Chỉ một tín hiệu thì có thể là ngẫu nhiên. Tìm nguyên nhân trước khi chỉnh quá trình.",
        );
      }
      e.stat(
        "Mean: CL / UCL / LCL",
        "Trung bình: CL / UCL / LCL",
        `${An(z, Tn + 2)} / ${An(z + Q, Tn + 2)} / ${An(z - Q, Tn + 2)}`,
      );
      e.stat("MR: CL / UCL", "MR: CL / UCL", `${An(I, Tn + 2)} / ${An(J, Tn + 2)}`);
      e.stat(
        "s: CL / UCL / LCL",
        "s: CL / UCL / LCL",
        `${An(nn, Tn + 2)} / ${An(tn, Tn + 2)} / ${An(en, Tn + 2)}`,
      );
      e.stat(
        "σ between / within / together",
        "σ giữa / trong / gộp",
        `${An(W, Tn + 3)} / ${An(K, Tn + 3)} / ${An(Y, Tn + 3)}`,
      );
      if (yn) {
        e.stat("Cpk (between + within)", "Cpk (giữa + trong)", yn.k.toFixed(3));
      }
      Bn = On.actions(Bn, a("Suggested actions", "Đề xuất hành động"), jn, level);
      Bn = On.sign(Bn, [a("Prepared", "Người lập"), a("Checked", "Kiểm tra"), a("Approved", "Phê duyệt")]);
      jn.forEach((n, t) => e.stat(`Action ${t + 1}`, `Hành động ${t + 1}`, n));
      return On.done(Bn, `Three-way: ${e.head[e.v.c]}`, [
        `g = np.array(${A(B.map((n) => n.v))})`,
        "m, s = g.mean(axis=1), g.std(axis=1, ddof=1); mr = np.abs(np.diff(m))",
        "fig, ax = plt.subplots(3, 1, figsize=(10, 9), sharex=True); x = np.arange(1, len(m) + 1)",
        'ax[0].plot(x, m, "o-"); [ax[0].axhline(q, color="red", ls="--") for q in (m.mean() - 3 * mr.mean() / 1.128, m.mean() + 3 * mr.mean() / 1.128)]',
        'ax[1].plot(x[1:], mr, "o-"); ax[1].axhline(3.267 * mr.mean(), color="red", ls="--")',
        `ax[2].plot(x, s, "o-"); ax[2].axhline(${tn}, color="red", ls="--")`,
        'ax[0].set_ylabel("mean"); ax[1].set_ylabel("MR"); ax[2].set_ylabel("s")',
      ]);
    },
  });
})();
