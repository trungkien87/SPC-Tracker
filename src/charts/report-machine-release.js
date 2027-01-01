/* One-page report: machine release. Also holds the shared report layout (Extra.sheetKit). */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text, sel } = Extra;
  const INK = "#1C1C1C";
  const color = "#666666";
  const LINE = "#E6E6E6";
  const NAVY = "#333842";
  const BLUE = "#2F6CB6";
  const TEAL = "#08908C";
  const GREY = "#8F8F8F";
  const p = "#15803D";
  const BAD = "#CF272D";
  const WARN = "#A84100";
  const sum = (t) => t.reduce((t, e) => t + e, 0);
  const mean = (t) => sum(t) / t.length;
  const y = (t) => {
    const e = mean(t);
    return Math.sqrt(sum(t.map((t) => (t - e) ** 2)) / (t.length - 1));
  };
  const two = (t) => (t != null && Number.isFinite(t) ? t.toFixed(2) : "—");
  const x = (t, e) =>
    Number.isFinite(t) && e && t < e && Number(t.toFixed(2)) >= e
      ? (Math.floor(t * 1000) / 1000).toFixed(3)
      : two(t);
  const places = (t) =>
    Math.min(
      8,
      Math.max(
        0,
        ...t.slice(0, 400).map((t) => {
          const e = String(t);
          if (e.includes("e-")) {
            return 8;
          } else {
            return (e.split(".")[1] || "").length;
          }
        }),
      ),
    );
  const pText = (t) => (t != null && Number.isFinite(t) ? (t < 0.001 ? "< 0.001" : t.toFixed(3)) : "—");
  const rgba = (t, e) => `rgba(${[1, 3, 5].map((e) => parseInt(t.slice(e, e + 2), 16)).join(",")},${e})`;
  const wrap = (t, e) => {
    const n = [""];
    String(t)
      .split(" ")
      .forEach((t) => {
        if (n[n.length - 1].length + t.length + 1 > e && n[n.length - 1]) {
          n.push(t);
        } else {
          n[n.length - 1] += (n[n.length - 1] ? " " : "") + t;
        }
      });
    return n;
  };
  function sheet(t, e) {
    const shapes = [];
    const annotations = [];
    const traces = [];
    const i = {};
    const r = (t) => 1 - t / e;
    let g = 0;
    const u = {
      H: e,
      traces,
      rect(t, e, a, o, i, l, s) {
        shapes.push({
          type: "rect",
          xref: "paper",
          yref: "paper",
          x0: t,
          x1: e,
          y0: r(o),
          y1: r(a),
          fillcolor: i || "rgba(0,0,0,0)",
          line: {
            color: l || "rgba(0,0,0,0)",
            width: l ? s || 1 : 0,
          },
          layer: "below",
        });
      },
      rule(t, e, a, o, i) {
        shapes.push({
          type: "line",
          xref: "paper",
          yref: "paper",
          x0: t,
          x1: e,
          y0: r(a),
          y1: r(a),
          line: {
            color: o || LINE,
            width: i || 1,
          },
          layer: "below",
        });
      },
      say(e, n, o, i = {}) {
        annotations.push({
          xref: "paper",
          yref: "paper",
          x: e,
          y: r(n),
          xanchor: i.at || "left",
          yanchor: i.v || "middle",
          align: i.at || "left",
          showarrow: false,
          text: t.safe(String(o)).replace(/\n/g, "<br>"),
          font: {
            size: i.size || 12.5,
            color: i.color || INK,
            weight: i.bold ? 700 : 400,
          },
          borderpad: 0,
        });
      },
      axis(t, e, n, a, o = {}, l = {}) {
        const s = ++g === 1 ? "" : String(g);
        const h = {
          automargin: false,
          showline: true,
          mirror: false,
          linecolor: "#8F8F8F",
          linewidth: 1,
          ticks: "",
          gridcolor: "#F0F2F5",
          zeroline: false,
          tickfont: {
            size: 11,
            color: "#545454",
          },
          separatethousands: false,
          exponentformat: "none",
        };
        i["xaxis" + s] = Object.assign(
          {},
          h,
          {
            domain: [t, e],
            anchor: "y" + s,
            showgrid: false,
          },
          o,
        );
        i["yaxis" + s] = Object.assign(
          {},
          h,
          {
            domain: [r(a), r(n)],
            anchor: "x" + s,
          },
          l,
        );
        return {
          x: "x" + s,
          y: "y" + s,
        };
      },
      put(t, e) {
        traces.push(
          Object.assign(
            {
              meta: "sheet",
              xaxis: t.x,
              yaxis: t.y,
              showlegend: false,
            },
            e,
          ),
        );
      },
      seg(t, e, a, o, i, color, l = {}) {
        shapes.push({
          type: "line",
          xref: l.px ? t.x + " domain" : t.x,
          yref: l.py ? t.y + " domain" : t.y,
          x0: e,
          x1: a,
          y0: o,
          y1: i,
          line: {
            color,
            width: l.width || 1.5,
            dash: l.dash || "solid",
          },
          layer: l.above || (l.dash && l.dash !== "solid") ? "above" : "below",
        });
      },
      area(t, e, a, o, i, fillcolor, l = {}) {
        shapes.push({
          type: "rect",
          xref: l.px ? t.x + " domain" : t.x,
          yref: l.py ? t.y + " domain" : t.y,
          x0: e,
          x1: a,
          y0: o,
          y1: i,
          fillcolor,
          line: {
            width: 0,
          },
          layer: "below",
        });
      },
      mark(e, n, o, i, r = {}) {
        annotations.push(
          Object.assign(
            {
              xref: r.px ? e.x + " domain" : e.x,
              yref: r.py ? e.y + " domain" : e.y,
              x: n,
              y: o,
              text: t.safe(i),
              showarrow: false,
              xanchor: r.at || "center",
              yanchor: r.v || "middle",
              xshift: r.dx || 0,
              yshift: r.dy || 0,
              font: {
                size: r.size || 11,
                color: r.color || INK,
                weight: r.bold === false ? 400 : 700,
              },
              bgcolor: r.bg || "rgba(0,0,0,0)",
              borderpad: 1,
            },
            r.arrow
              ? {
                  showarrow: true,
                  ax: r.arrow[0],
                  ay: r.arrow[1],
                  arrowhead: 2,
                  arrowsize: 0.9,
                  arrowwidth: 1.2,
                  arrowcolor: r.color || INK,
                }
              : {},
          ),
        );
      },
      header(t, e, n, a) {
        u.rect(0, 1, 0, 62, NAVY);
        u.say(0.018, 23, t, {
          size: 19,
          bold: true,
          color: "#ffffff",
        });
        u.say(0.018, 46, e, {
          size: 12,
          color: "#C2E6FF",
        });
        const o = n.level === "ok" ? p : n.level === "warn" ? WARN : n.level === "none" ? "#545454" : BAD;
        u.rect(0.76, 0.985, 12, 50, o, "#ffffff", 1.5);
        u.say(0.8725, 31, n.text, {
          size: Math.min(15, Math.floor(330 / n.text.length)),
          bold: true,
          color: "#ffffff",
          at: "center",
        });
        u.rect(0.016, 0.984, 72, 72 + Math.ceil(a.length / 4) * 34, "#F5F5F5", LINE);
        a.forEach(([t, e], n) => {
          const a = 0.026 + (n % 4) * 0.242;
          const o = 72 + Math.floor(n / 4) * 34;
          u.say(a, o + 10, t, {
            size: 10,
            color,
          });
          u.say(a, o + 24, e || "…………………", {
            size: 12,
            bold: Boolean(e),
            color: e ? INK : "#CFCFCF",
          });
        });
        return 72 + Math.ceil(a.length / 4) * 34 + 12;
      },
      tiles(t, e) {
        const n = (0.968 - (e.length - 1) * 0.012) / e.length;
        e.forEach(([e, a, o, i], r) => {
          const l = 0.016 + r * (n + 0.012);
          const g = i === "ok" ? p : i === "bad" ? BAD : i === "warn" ? WARN : NAVY;
          u.rect(
            l,
            l + n,
            t,
            t + 70,
            i === "bad" ? "#FFF2F0" : i === "ok" ? "#F0FBF3" : i === "warn" ? "#FFFDEB" : "#F5F5F5",
            LINE,
          );
          u.rect(l, l + 0.004, t, t + 70, g);
          u.say(l + 0.014, t + 13, e, {
            size: 11,
            color,
          });
          u.say(l + 0.014, t + 36, a, {
            size: 21,
            bold: true,
            color: g,
          });
          u.say(l + 0.014, t + 59, o || "", {
            size: 10.5,
            color,
          });
        });
        return t + 82;
      },
      panel(t, e, n, a, o, i) {
        u.rect(t, e, n, a, "#ffffff", LINE);
        u.say(t + 0.01, n + 14, o, {
          size: 12.5,
          bold: true,
          color: NAVY,
        });
        if (i) {
          u.say(e - 0.01, n + 14, i, {
            size: 11,
            color,
            at: "right",
          });
        }
      },
      table: (t, e, n, a = 24, o = 0.016, i = 0.984) => {
        u.rect(o, i, t, t + 24, NAVY);
        e.forEach(([e, n, a]) =>
          u.say(n, t + 12, e, {
            size: 11,
            bold: true,
            color: "#ffffff",
            at: a,
          }),
        );
        n.forEach((n, r) => {
          const l = t + 24 + r * a;
          u.rect(o, i, l, l + a, r % 2 ? "#F5F5F5" : "#ffffff");
          u.rule(o, i, l + a);
          n.forEach((t, n) => {
            if (t == null) {
              return;
            }
            const [o, i, bold] = Array.isArray(t) ? t : [t];
            u.say(e[n][1], l + a / 2, o, {
              size: 12,
              color: i,
              bold,
              at: e[n][2],
            });
          });
        });
        return t + 24 + n.length * a + 12;
      },
      actions(t, e, n, a) {
        const o = n.flatMap((t, e) => wrap(t, 128).map((t, n) => (n ? "     " : `${e + 1}.  `) + t));
        const i = 30 + o.length * 17 + 6;
        const r = a === "ok" ? p : a === "warn" ? WARN : a === "none" ? NAVY : BAD;
        u.rect(
          0.016,
          0.984,
          t,
          t + i,
          a === "ok" ? "#F0FBF3" : a === "warn" ? "#FFFDEB" : a === "none" ? "#F5F5F5" : "#FFF2F0",
        );
        u.rect(0.016, 0.021, t, t + i, r);
        u.say(0.034, t + 16, e, {
          size: 13,
          bold: true,
          color: r,
        });
        o.forEach((e, n) =>
          u.say(0.034, t + 38 + n * 17, e.replace(/ {2}/g, "\xA0\xA0"), {
            size: 12,
          }),
        );
        return t + i + 12;
      },
      sign(t, e) {
        const n = 0.968 / e.length;
        e.forEach((e, a) => {
          const o = 0.016 + a * n;
          u.rect(o, o + n, t, t + 46, "#ffffff", LINE);
          u.say(o + 0.01, t + 11, e, {
            size: 10.5,
            color,
          });
        });
        return t + 54;
      },
      done(t, title, s) {
        const h = e / t;
        const c = (t) => 1 - (1 - t) * h;
        shapes.forEach((t) => {
          if (t.yref === "paper") {
            t.y0 = c(t.y0);
            t.y1 = c(t.y1);
          }
        });
        annotations.forEach((t) => {
          if (t.yref === "paper") {
            t.y = c(t.y);
          }
        });
        Object.keys(i).forEach((t) => {
          if (t.startsWith("yaxis")) {
            i[t].domain = i[t].domain.map((t) => Math.min(1, Math.max(0, c(t))));
          }
        });
        if (!g) {
          i.xaxis = {
            visible: false,
          };
          i.yaxis = {
            visible: false,
          };
        }
        return {
          traces,
          title,
          legend: false,
          sheet: true,
          layout: Object.assign(
            {
              height: Math.round(t),
              meta: "report",
              margin: {
                t: 0,
                r: 0,
                b: 0,
                l: 0,
                pad: 0,
              },
              showlegend: false,
              bargap: 0.04,
              barmode: "overlay",
              shapes,
              annotations,
              font: {
                family: '"Segoe UI", Roboto, Arial, sans-serif',
                size: 12,
                color: INK,
              },
            },
            i,
          ),
          py: s,
        };
      },
    };
    return u;
  }
  const HEAD = [
    text("part", "Part / product (shown on the report)", "Chi tiết / sản phẩm (in trên báo cáo)", ""),
    text("mc", "Machine / line", "Máy / dây chuyền", ""),
    text("gauge", "Measuring device", "Thiết bị đo", ""),
    text("who", "Prepared by", "Người lập", ""),
  ];
  const LANG = sel("rl", "Report language", "Ngôn ngữ trên báo cáo", [
    ["auto", "Same as the app (Vietnamese when bilingual)", "Theo app (song ngữ thì dùng tiếng Việt)"],
    ["vi", "Vietnamese", "Tiếng Việt"],
    ["en", "English", "Tiếng Anh"],
  ]);
  const speak = (t) => {
    const e = t.v.rl === "en" || (t.v.rl !== "vi" && t.tr("en", "vi") === "en");
    return (t, n) => (e ? t : n);
  };
  const today = () => {
    const t = new Date();
    const e = (t) => String(t).padStart(2, "0");
    return `${e(t.getDate())}/${e(t.getMonth() + 1)}/${t.getFullYear()}`;
  };
  const limits = (t) => {
    const lsl = t.n("lsl") ?? null;
    const usl = t.n("usl") ?? null;
    const a = (t) => t !== null && !Number.isFinite(t);
    if (a(lsl) || a(usl)) {
      t.fail("LSL / USL must be numbers.", "LSL / USL phải là số.");
    }
    if (lsl === null && usl === null) {
      t.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
    }
    if (lsl !== null && usl !== null && lsl >= usl) {
      t.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
    }
    return {
      lsl,
      usl,
      tl: String(t.v.lsl ?? "").trim(),
      tu: String(t.v.usl ?? "").trim(),
    };
  };
  const gauge = (t) => {
    const e = String(t.v.cgk ?? "").trim();
    const n = e ? t.n("cgk") : null;
    if (e && !Number.isFinite(n)) {
      t.fail("Cgk must be a number.", "Cgk phải là số.");
    }
    return {
      k: n,
      bad: n !== null && n < 1.33,
      show: (t) => [t, n === null ? "" : `Cgk ${n}`].filter(Boolean).join(" · "),
      say: (t) =>
        n === null
          ? []
          : n < 1.33
            ? [
                t(
                  `Gauge first: Cgk ${n} is below 1.33, so the capability above cannot be trusted. Repair or replace the gauge, then measure the parts again.`,
                  `Xử lý thiết bị đo trước: Cgk ${n} dưới 1,33 nên chỉ số năng lực ở trên chưa đáng tin. Sửa hoặc thay thiết bị đo rồi đo lại các chi tiết.`,
                ),
              ]
            : [],
    };
  };
  const spec = (t) =>
    t.lsl === null
      ? `≤ ${t.tu || t.usl}`
      : t.usl === null
        ? `≥ ${t.tl || t.lsl}`
        : `${t.tl || t.lsl} … ${t.tu || t.usl}`;
  const cap = (n, a, o) => {
    const i = mean(n);
    const r = y(n);
    const l = Extra.cap.indices(i, o || r, a.lsl, a.usl);
    return Object.assign(l, {
      n: n.length,
      m: i,
      s: r,
      sw: o || r,
      min: Math.min(...n),
      max: Math.max(...n),
      ci: l.k === null ? null : Spc.cpkInterval(l.k, n.length),
    });
  };
  const specLines = (t, e, n, a, o) =>
    [
      ["LSL", n.lsl, n.tl],
      ["USL", n.usl, n.tu],
    ].forEach(([n, o, i]) => {
      if (o !== null) {
        if (a === "y") {
          t.seg(e, 0, 1, o, o, BAD, {
            px: true,
            dash: "dash",
            above: true,
          });
          t.mark(e, 1, o, `${n} ${i || o}`, {
            px: true,
            at: "right",
            v: n === "USL" ? "bottom" : "top",
            color: BAD,
            dx: -3,
          });
        } else {
          t.seg(e, o, o, 0, 1, BAD, {
            py: true,
            dash: "dash",
          });
          t.mark(e, o, 1, `${n} ${i || o}`, {
            py: true,
            v: "bottom",
            color: BAD,
          });
        }
      }
    });
  const span = (t, e, n = 0.1) => {
    const a = [...t, ...[e.lsl, e.usl].filter((t) => t !== null)];
    const o = Math.min(...a);
    const i = Math.max(...a);
    const r = (i - o) * n || 1;
    return [o - r, i + r];
  };
  function histogram(t, e, n, a, o, i) {
    const r = Math.min(...n);
    const l = Math.max(...n);
    const s = Math.max(6, Math.min(24, Math.ceil(Math.sqrt(n.length)) + 1));
    const width = (l - r) / s || 1;
    const c = Array(s).fill(0);
    n.forEach((t) => c[Math.min(s - 1, Math.floor((t - r) / width))]++);
    t.put(e, {
      type: "bar",
      x: c.map((t, e) => r + (e + 0.5) * width),
      y: c,
      width,
      marker: {
        color: rgba(i, 0.35),
        line: {
          color: "#ffffff",
          width: 1,
        },
      },
    });
    const g = Array.from(
      {
        length: 121,
      },
      (t, e) => a - o * 4.2 + (o * 8.4 * e) / 120,
    );
    const u = g.map(
      (t) => (n.length * width * Math.exp(-((t - a) ** 2) / (o * 2 * o))) / (o * Math.sqrt(Math.PI * 2)),
    );
    t.put(e, {
      type: "scatter",
      mode: "lines",
      x: g,
      y: u,
      line: {
        color: i,
        width: 2.4,
      },
    });
    return Math.max(...c, ...u);
  }
  function advice(t, e, n, a, o, i) {
    const r = [];
    const l = (t, e = o) => t.toFixed(e);
    if (t.k >= n) {
      return r;
    }
    const s = t.upper !== null && (t.lower === null || t.upper < t.lower);
    const h = s ? e.usl - n * 3 * t.sw : e.lsl + n * 3 * t.sw;
    const c = Math.abs(h - t.m);
    const g = t.both === null ? null : (e.lsl + e.usl) / 2;
    if (t.both !== null && t.both >= n) {
      r.push(
        i(
          `Off centre: spread is good enough (${a.p} ${two(t.both)}), the mean sits too close to ${s ? "USL" : "LSL"}. Move the mean ${s ? "down" : "up"} by at least ${l(c)} (to ${l(h)} or ${s ? "below" : "above"}); the centre ${l(g)} gives ${a.k} = ${two(t.both)}.`,
          `Lệch tâm: độ phân tán đủ tốt (${a.p} ${two(t.both)}) nhưng trung bình quá gần ${s ? "USL" : "LSL"}. Dời trung bình ${s ? "xuống" : "lên"} ít nhất ${l(c)} (về ${l(h)} hoặc ${s ? "thấp" : "cao"} hơn); về đúng tâm ${l(g)} thì ${a.k} = ${two(t.both)}.`,
        ),
      );
    } else if (t.both !== null) {
      const s = (e.usl - e.lsl) / (n * 6);
      r.push(
        i(
          `Spread too large: even perfectly centred, ${a.k} only reaches ${two(t.both)}. Standard deviation must drop from ${l(t.sw, o + 1)} to ${l(s, o + 1)} (${Math.ceil((1 - s / t.sw) * 100)}% less).`,
          `Độ phân tán quá lớn: dù chỉnh đúng tâm, ${a.k} cũng chỉ được ${two(t.both)}. Độ lệch chuẩn phải giảm từ ${l(t.sw, o + 1)} xuống ${l(s, o + 1)} (giảm ${Math.ceil((1 - s / t.sw) * 100)}%).`,
        ),
      );
    } else {
      r.push(
        i(
          `Move the mean ${s ? "down" : "up"} by at least ${l(c)}, or reduce the spread by ${Math.ceil((1 - t.k / n) * 100)}%.`,
          `Dời trung bình ${s ? "xuống" : "lên"} ít nhất ${l(c)}, hoặc giảm độ phân tán ${Math.ceil((1 - t.k / n) * 100)}%.`,
        ),
      );
    }
    return r;
  }
  function conclude(t, e, n, a, o) {
    const i = a === "ok" ? p : a === "warn" ? WARN : BAD;
    const r = wrap(o, 132);
    const l = 16 + r.length * 19;
    t.rect(0.016, 0.984, e, e + l, a === "ok" ? "#F0FBF3" : a === "warn" ? "#FFFDEB" : "#FFF2F0", LINE);
    t.rect(0.016, 0.021, e, e + l, i);
    t.say(0.034, e + 17, n("Conclusion", "Kết luận"), {
      size: 13,
      bold: true,
      color: i,
    });
    r.forEach((n, a) =>
      t.say(0.115, e + 17 + a * 19, n, {
        size: 13,
      }),
    );
    return e + l + 12;
  }
  const judge = (t, e) => [
    `${t === "ok" ? "✔" : t === "bad" ? "✘" : t === "none" ? "–" : "▲"} ${e}`,
    t === "ok" ? p : t === "bad" ? BAD : t === "none" ? color : WARN,
    true,
  ];
  const trust = (t, e, n, a, o) =>
    t.table(
      e,
      [
        [a, 0.026],
        [n("Found", "Thực tế"), 0.3],
        [n("Usual requirement", "Mức thường yêu cầu"), 0.63],
        [n("Judgement", "Đánh giá"), 0.974, "right"],
      ],
      o.map(([t, ...e], n) => [[`${n + 1}. ${t}`, null, true], ...e]),
      23,
    );
  Extra.sheetKit = {
    conclude,
    judge,
    trust,
    sheet,
    HEAD,
    LANG,
    speak,
    today,
    limits,
    gauge,
    spec,
    cap,
    specLines,
    span,
    histogram,
    advice,
    places,
    pText,
    two,
    vs: x,
    rgba,
    mean,
    sd: y,
    sum,
    wrap,
    C: {
      INK,
      MUTED: color,
      LINE,
      NAVY,
      BLUE,
      TEAL,
      GREY,
      OK: p,
      BAD,
      WARN,
    },
  };
  Extra.add("relreport", {
    group: "spc",
    name: ["Machine release report: Cm, Cmk by run", "Báo cáo release máy: Cm, Cmk theo lần chạy"],
    fn: "machine release acceptance cmk",
    controls: [
      col("c", "Measurement column (parts in order)", "Cột số đo (theo thứ tự làm)", {
        pick: 1,
      }),
      col("g", "Run / stage column, optional", "Cột lần chạy / giai đoạn, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      num("need", "Required Cmk", "Cmk yêu cầu", 1.67),
      text(
        "cgk",
        "Cgk of the gauge (lower of Cg, Cgk), optional",
        "Cgk của thiết bị đo (số nhỏ hơn giữa Cg, Cgk), tuỳ chọn",
        "",
      ),
      text(
        "grr",
        "%GRR of the gauge (Type 2 or 3, of tolerance), optional",
        "%GRR của thiết bị đo (Type 2 hoặc 3, theo dung sai), tuỳ chọn",
        "",
      ),
      ...HEAD,
      LANG,
    ],
    draw(a) {
      const o = speak(a);
      const i = limits(a);
      const r = a.n("need");
      const l = a.num(a.v.c);
      const s = a.v.g >= 0 ? a.text(a.v.g) : l.map(() => o("This run", "Lần chạy này"));
      if (!(r > 0)) {
        a.fail("Required Cmk must be positive.", "Cmk yêu cầu phải là số dương.");
      }
      const h = [...new Set(s.filter((t, e) => l[e] !== null && t))];
      if (!h.length) {
        a.fail(
          "No usable data row: check the chosen columns and the decimal mark.",
          "Không có dòng nào dùng được: kiểm lại cột đã chọn và dấu thập phân.",
        );
      }
      if (h.length > 4) {
        a.fail(
          "At most 4 stages. Check the stage column.",
          "Tối đa 4 giai đoạn. Kiểm tra lại cột giai đoạn.",
        );
      }
      const c = h.map((t) => {
        const o = l.filter((e, n) => e !== null && s[n] === t);
        if (o.length < 10 || new Set(o).size < 2) {
          a.fail(
            `Stage "${t}" needs at least 10 values that are not all equal.`,
            `Giai đoạn "${t}" cần ít nhất 10 số đo không bằng nhau hết.`,
          );
        }
        return Object.assign(cap(o, i), {
          g: t,
          v: o,
          ad: Spc.andersonDarling(o),
          im: Core.imr(o),
        });
      });
      const k = c[c.length - 1];
      const y = c[c.length - 2];
      const M = places(k.v);
      const S = (t, e = M) => t.toFixed(e);
      const L = k.k >= r;
      const P = k.ci[0] >= r;
      const B = k.im.out.length + k.im.mrOut.length > 0;
      const H = a.head[a.v.c];
      const V = c.map((t, e) =>
        e === c.length - 1 ? BLUE : ["#8F8F8F", TEAL, "#80529A"][e + (c.length < 3 ? 1 : 0)] || GREY,
      );
      const Y =
        sum(k.v.slice(1).map((t, e) => (t - k.m) * (k.v[e] - k.m))) / sum(k.v.map((t) => (t - k.m) ** 2));
      const W = sum(k.v.map((t, e) => (e - (k.n - 1) / 2) * (t - k.m))) / ((k.n ** 3 - k.n) / 12);
      const J = Math.min(
        0.999999999999,
        (W * W * ((k.n ** 3 - k.n) / 12)) / sum(k.v.map((t) => (t - k.m) ** 2)),
      );
      const Q = Extra.stats.util.fTail((J * (k.n - 2)) / (1 - J), 1, k.n - 2);
      const X = k.n >= 20 && Q < 0.005;
      const Z = k.n >= 20 && Y > 2.33 / Math.sqrt(k.n);
      const _ = X || Z;
      const tt = k.n < 50;
      const et = ((t) => {
        const e = gauge(t);
        const n = String(t.v.grr ?? "")
          .trim()
          .replace(/\s*%$/, "")
          .replace(",", ".");
        const a = n === "" ? null : Number(n);
        if (a !== null && (!(a >= 0) || !(a <= 1000))) {
          t.fail(
            "%GRR must be a number, 0 or more (type 15 for 15%).",
            "%GRR phải là số, từ 0 trở lên (15% thì nhập 15).",
          );
        }
        if (a !== null && a > 0 && a < 1) {
          t.note(
            `%GRR is read as ${a}%. If you mean ${+(a * 100).toFixed(4)}%, type ${+(a * 100).toFixed(4)}.`,
            `%GRR đang được hiểu là ${a}%. Nếu ý bạn là ${+(a * 100).toFixed(4)}% thì nhập ${+(a * 100).toFixed(4)}.`,
          );
        }
        const o = a !== null && a > 30;
        const i = a !== null && a > 10 && !o;
        const list = [e.k === null ? "" : `Cgk = ${e.k}`, a === null ? "" : `%GRR = ${a}`]
          .filter(Boolean)
          .join(" · ");
        return {
          k: e.k,
          g: a,
          gw: i,
          none: e.k === null && a === null,
          bad: e.bad || o,
          list,
          fault: [e.bad ? `Cgk ${e.k}` : "", o ? `%GRR ${a}` : ""].filter(Boolean).join(", "),
          show: (t) =>
            [t, e.k === null ? "" : `Cgk ${e.k}`, a === null ? "" : `%GRR ${a}`].filter(Boolean).join(" · "),
          say: (t) => [
            ...e.say(t),
            ...(o
              ? [
                  t(
                    `%GRR ${a} is above 30: measuring error is too large, so this Cmk cannot be trusted. Improve or replace the measuring method, then measure the parts again.`,
                    `%GRR ${a} vượt 30: sai số đo quá lớn nên chưa tin được Cmk này. Cải thiện hoặc thay cách đo, rồi đo lại các chi tiết.`,
                  ),
                ]
              : []),
          ],
        };
      })(a);
      const level =
        !L || et.bad ? "bad" : et.gw || et.none || _ || B || tt || (k.ad && k.ad.p < 0.05) ? "warn" : "ok";
      const at = sheet(a, 1700);
      const ot = k.v.filter((t) => (i.lsl !== null && t < i.lsl) || (i.usl !== null && t > i.usl)).length;
      const it = [...new Set([...k.im.out, ...k.im.mrOut])].sort((t, e) => t - e);
      const rt = Boolean(k.ad && k.ad.p < 0.05);
      const lt = _ || B || tt || rt;
      let st = at.header(
        a.title || o("MACHINE RELEASE REPORT", "BÁO CÁO RELEASE MÁY"),
        `${o("Machine capability", "Năng lực máy")} Cm / Cmk (ISO 22514-3: Pm / Pmk) · ${h.join(" → ")}`,
        {
          level,
          text: et.bad
            ? o("GAUGE NOT CAPABLE", "THIẾT BỊ ĐO CHƯA ĐẠT")
            : L
              ? level === "warn"
                ? et.none && !lt
                  ? o("CAPABLE, GAUGE UNKNOWN", "ĐẠT, CHƯA KIỂM ĐO")
                  : o("CONDITIONAL", "CÓ ĐIỀU KIỆN")
                : o("RELEASED", "ĐẠT, RELEASE")
              : o("NOT RELEASED", "CHƯA RELEASE"),
        },
        [
          [o("Part", "Chi tiết"), a.v.part],
          [o("Characteristic", "Đặc tính"), H],
          [o("Specification", "Giới hạn kỹ thuật"), spec(i)],
          [o("Requirement", "Yêu cầu"), `Cmk ≥ ${r}`],
          [o("Machine", "Máy"), a.v.mc],
          [o("Measuring device", "Thiết bị đo"), et.show(a.v.gauge)],
          [o("Prepared by", "Người lập"), a.v.who],
          [o("Report date", "Ngày lập"), today()],
        ],
      );
      const ht = k.both === null ? null : ((k.m - (i.lsl + i.usl) / 2) * 100) / ((i.usl - i.lsl) / 2);
      var ct;
      st = at.tiles(st, [
        [
          "Cmk " + k.g,
          x(k.k, r),
          `95%: ${two(k.ci[0])} … ${two(k.ci[1])}`,
          L ? (et.bad ? "warn" : "ok") : "bad",
        ],
        [
          "Cm",
          two(k.both),
          o("spread only", "chỉ xét phân tán"),
          k.both === null ? "" : k.both >= r ? "ok" : "bad",
        ],
        [
          o("Mean off centre", "Lệch tâm"),
          ht === null ? "—" : `${Math.round(ht) > 0 ? "+" : ""}${Math.round(ht) || 0}%`,
          o("of half tolerance", "của nửa dung sai"),
          ht === null ? "" : Math.abs(ht) > 25 ? "bad" : Math.abs(ht) > 10 ? "warn" : "ok",
        ],
        [
          o("Expected out of spec", "Dự kiến ngoài giới hạn"),
          ((ct = Spc.ppm(k.m, k.s, i.lsl, i.usl)),
          ct >= 100
            ? Math.round(ct).toLocaleString("en-US").replace(/,/g, " ")
            : ct >= 1
              ? ct.toFixed(0)
              : ct.toFixed(2)),
          "ppm",
        ],
        [
          o("Stability (I-MR)", "Độ ổn định (I-MR)"),
          B ? new Set([...k.im.out, ...k.im.mrOut]).size : _ ? o("Drift", "Trôi") : "OK",
          B
            ? o("points out of limits", "điểm vượt giới hạn")
            : _
              ? X
                ? o("moves one way", "đi dần một chiều")
                : o("neighbours alike", "số đo liền nhau giống nhau")
              : o("no signal", "không có tín hiệu"),
          B || _ ? "warn" : "ok",
        ],
        [
          o("Normality p", "Phân bố chuẩn, p"),
          k.ad ? pText(k.ad.p) : "—",
          "Anderson-Darling",
          k.ad && k.ad.p < 0.05 ? "warn" : "ok",
        ],
      ]);
      const gt = ht !== null && Math.abs(ht) > 25;
      const ut = [
        et.gw
          ? o(
              `the gauge is only conditionally acceptable (%GRR ${et.g})`,
              `thiết bị đo chỉ đạt có điều kiện (%GRR ${et.g})`,
            )
          : "",
        B
          ? o(
              `${it.length} part(s) lie outside the I-MR control limits`,
              `có ${it.length} chi tiết vượt giới hạn kiểm soát I-MR`,
            )
          : "",
        _ ? o("the values drift during the run", "số đo trôi dần trong lúc chạy") : "",
        tt ? o(`only ${k.n} parts were measured`, `mới đo ${k.n} chi tiết`) : "",
        rt ? o("the values do not look normal", "số đo không giống phân bố chuẩn") : "",
      ].filter(Boolean);
      const mt = et.none
        ? o(" Cgk or %GRR of the gauge is not recorded.", " Chưa ghi Cgk hoặc %GRR của thiết bị đo.")
        : "";
      st = conclude(
        at,
        st,
        o,
        level,
        (c.length > 1 ? k.g + ": " : "") +
          (et.bad
            ? o(
                `the gauge is not capable (${et.fault}), so Cmk ${x(k.k, r)} says nothing about the machine yet.`,
                `thiết bị đo chưa đạt (${et.fault}) nên Cmk ${x(k.k, r)} chưa nói được gì về máy.`,
              ).replace(/^./, (t) => (c.length > 1 ? t : t.toUpperCase()))
            : L
              ? ut.length
                ? o(
                    `Cmk ${x(k.k, r)} reaches ${r}, but the machine cannot be released yet: ${ut.join("; ")}.`,
                    `Cmk ${x(k.k, r)} đạt mức ${r}, nhưng chưa nên release máy vì: ${ut.join("; ")}.`,
                  ) + mt
                : o(
                    `Cmk ${x(k.k, r)} reaches ${r}; the run is stable, with enough parts and a normal distribution.`,
                    `Cmk ${x(k.k, r)} đạt mức ${r}; lần chạy ổn định, đủ số chi tiết, phân bố chuẩn.`,
                  ) +
                  (P
                    ? ""
                    : o(
                        ` The lower 95% limit is ${two(k.ci[0])}, so confirm it in the pre-series.`,
                        ` Cận dưới 95% là ${two(k.ci[0])}, nên xác nhận lại ở loạt chạy thử.`,
                      )) +
                  mt
              : o(
                  `Cmk ${x(k.k, r)} is below the required ${r}: ${k.both === null ? "the mean is too close to the limit for this spread" : k.both >= r ? "the spread is fine, the mean is off centre" : gt ? "the mean is off centre and the spread is too large" : "the spread is too large"}.`,
                  `Cmk ${x(k.k, r)} thấp hơn mức yêu cầu ${r}: ${k.both === null ? "trung bình quá gần giới hạn so với độ phân tán" : k.both >= r ? "phân tán đủ tốt, nhưng trung bình bị lệch tâm" : gt ? "trung bình lệch tâm và độ phân tán cũng quá lớn" : "độ phân tán quá lớn"}.`,
                ) +
                (ut.length ? o(` Also note: ${ut.join("; ")}.`, ` Lưu ý thêm: ${ut.join("; ")}.`) : "") +
                mt),
      );
      const pt = o("met", "đạt");
      st = trust(
        at,
        st,
        o,
        o("Can this Cmk be trusted?", "Cmk này có đáng tin không?") +
          (c.length > 1 ? ` (${k.g.length > 10 ? k.g.slice(0, 9) + "…" : k.g})` : ""),
        [
          [
            o("Measuring device", "Thiết bị đo"),
            et.none ? o("not recorded", "chưa ghi") : et.list,
            et.g === null ? "Cgk ≥ 1.33" : et.k === null ? "%GRR ≤ 10" : "Cgk ≥ 1.33; %GRR ≤ 10",
            et.none
              ? judge("none", o("not checked", "chưa kiểm"))
              : et.bad
                ? judge("bad", o("not met", "không đạt"))
                : et.gw
                  ? judge("warn", o("conditional", "có điều kiện"))
                  : judge("ok", pt),
          ],
          [
            o("Number of parts", "Số chi tiết"),
            `${k.n} ${o("parts in a row", "chi tiết liên tiếp")}`,
            o("50 parts or more", "từ 50 chi tiết"),
            tt ? judge("warn", o("little", "còn ít")) : judge("ok", pt),
          ],
          [
            o("Stable during the run", "Ổn định trong lúc chạy"),
            B
              ? `${o("outside I-MR", "vượt I-MR")}: ${it
                  .slice(0, 6)
                  .map((t) => "#" + (t + 1))
                  .join(", ")}${it.length > 6 ? "…" : ""}`
              : o("no signal", "không có bất thường"),
            o("no part outside the I-MR control limits", "không chi tiết nào vượt giới hạn kiểm soát I-MR"),
            B ? judge("warn", o("not stable", "chưa ổn định")) : judge("ok", pt),
          ],
          [
            o("No drift", "Không trôi dần"),
            k.n < 20
              ? o("fewer than 20 parts", "chưa đủ 20 chi tiết")
              : X
                ? o("moves one way", "đi dần một chiều") + ", p " + (Q < 0.001 ? "< 0.001" : "= " + pText(Q))
                : Z
                  ? `${o("neighbours alike", "liền nhau giống nhau")}, r = ${Y.toFixed(2)}`
                  : o("no signal", "không có bất thường"),
            o("no trend, neighbours independent", "không xu hướng, số liền nhau độc lập"),
            k.n < 20
              ? judge("none", o("not checked", "chưa kiểm"))
              : _
                ? judge("warn", o("drifting", "có trôi"))
                : judge("ok", pt),
          ],
          [
            o("Normal distribution", "Phân bố chuẩn"),
            k.ad ? "Anderson–Darling p " + (k.ad.p < 0.001 ? "< 0.001" : "= " + pText(k.ad.p)) : "—",
            "p ≥ 0.05",
            k.ad
              ? rt
                ? judge("warn", o("not normal", "không chuẩn"))
                : judge("ok", pt)
              : judge("none", "—"),
          ],
        ],
      );
      at.panel(
        0.016,
        0.984,
        st,
        st + 236,
        o("Values in production order", "Số đo theo thứ tự làm"),
        c.map((t) => `${t.g}: n = ${t.n}`).join(" · ") +
          (it.length
            ? o(
                " · orange ring = outside the I-MR control limits",
                " · vòng cam = vượt giới hạn kiểm soát I-MR",
              )
            : ""),
      );
      const dt = sum(c.map((t) => t.n));
      const range = span(
        c.flatMap((t) => t.v),
        i,
        0.12,
      );
      const bt = at.axis(
        0.078,
        0.972,
        st + 34,
        st + 210,
        {
          range: [0, dt + 1],
          showticklabels: false,
        },
        {
          range,
          tickformat: `.${Math.max(0, M - 1)}f`,
          nticks: 7,
        },
      );
      let kt = 0;
      c.forEach((t, e) => {
        at.put(bt, {
          type: "scatter",
          mode: "lines+markers",
          x: t.v.map((t, e) => kt + e + 1),
          y: t.v,
          line: {
            color: rgba(V[e], 0.55),
            width: 1.2,
          },
          marker: {
            size: 5,
            color: t.v.map((t) =>
              (i.lsl !== null && t < i.lsl) || (i.usl !== null && t > i.usl) ? BAD : V[e],
            ),
          },
          hovertemplate: `${t.g} #%{customdata}: %{y}<extra></extra>`,
          customdata: t.v.map((t, e) => e + 1),
        });
        at.seg(bt, kt + 0.5, kt + t.n + 0.5, t.m, t.m, V[e], {
          width: 2.2,
        });
        at.mark(bt, kt + t.n / 2, 0, `${t.g}: x̄ = ${S(t.m, M + 1)}`, {
          py: true,
          v: "top",
          color: V[e],
          dy: -3,
        });
        if (e) {
          at.seg(bt, kt + 0.5, kt + 0.5, 0, 1, "#CFCFCF", {
            py: true,
            width: 1,
          });
        }
        kt += t.n;
      });
      if (it.length) {
        at.put(bt, {
          type: "scatter",
          mode: "markers",
          x: it.map((t) => dt - k.n + t + 1),
          y: it.map((t) => k.v[t]),
          marker: {
            size: 13,
            color: "rgba(0,0,0,0)",
            line: {
              color: "#F57000",
              width: 2.2,
            },
          },
          customdata: it.map(
            (t) =>
              `#${t + 1}: ${[k.im.out.includes(t) ? "I" : "", k.im.mrOut.includes(t) ? "MR" : ""].filter(Boolean).join(" + ")}`,
          ),
          hovertemplate: "%{customdata}<extra></extra>",
        });
      }
      specLines(at, bt, i, "y");
      if (k.both !== null) {
        at.seg(bt, 0, 1, (i.lsl + i.usl) / 2, (i.lsl + i.usl) / 2, "#83B77E", {
          px: true,
          dash: "dot",
          width: 1.2,
        });
      }
      const yt = k.upper !== null && (k.lower === null || k.upper <= k.lower);
      const $t = yt ? k.max : k.min;
      const xt = k.v.indexOf($t);
      at.mark(bt, dt - k.n + xt + 1, $t, `#${xt + 1}: ${S($t)}`, {
        color: BAD,
        arrow: [-46, yt ? -8 : 8],
        bg: "rgba(255,255,255,0.85)",
      });
      st += 248;
      at.panel(0.016, 0.375, st, st + 244, `${o("Distribution", "Phân bố")} · ${k.g}`);
      at.panel(0.387, 0.66, st, st + 244, o("Normal probability plot", "Đồ thị xác suất chuẩn"));
      at.panel(0.672, 0.984, st, st + 244, o("Cmk with 95% interval", "Cmk, khoảng tin cậy 95%"), `≥ ${r}`);
      const wt = span([...k.v, k.m - k.s * 4, k.m + k.s * 4], i, 0.07);
      const vt = at.axis(
        0.05,
        0.365,
        st + 48,
        st + 218,
        {
          range: wt,
          nticks: 5,
          tickformat: `.${Math.max(0, M - 1)}f`,
        },
        {
          rangemode: "tozero",
          nticks: 5,
        },
      );
      if (y) {
        histogram(at, vt, y.v, y.m, y.s, V[V.length - 2]);
      }
      histogram(at, vt, k.v, k.m, k.s, BLUE);
      specLines(at, vt, i, "x");
      at.seg(vt, k.m, k.m, 0, 1, BLUE, {
        py: true,
        dash: "dot",
      });
      const Ct = k.v.slice().sort((t, e) => t - e);
      const Mt = Ct.map((t, n) => Spc.normInv((n + 0.7) / (k.n + 0.4)));
      const Rt = at.axis(
        0.428,
        0.65,
        st + 34,
        st + 218,
        {
          nticks: 4,
          tickformat: `.${Math.max(0, M - 1)}f`,
        },
        {
          range: [-3, 3],
          tickvals: [-2.326, -1.282, 0, 1.282, 2.326],
          ticktext: ["1%", "10%", "50%", "90%", "99%"],
        },
      );
      at.put(Rt, {
        type: "scatter",
        mode: "lines",
        x: [k.m - k.s * 2.9, k.m + k.s * 2.9],
        y: [-2.9, 2.9],
        line: {
          color: "#8F8F8F",
          width: 1.6,
        },
      });
      at.put(Rt, {
        type: "scatter",
        mode: "markers",
        x: Ct,
        y: Mt,
        marker: {
          size: 5,
          color: BLUE,
          opacity: 0.85,
        },
      });
      const St = at.axis(
        0.762,
        0.972,
        st + 34,
        st + 218,
        {
          range: [0, Math.max(r * 1.15, ...c.map((t) => t.ci[1])) * 1.3],
          nticks: 5,
        },
        {
          range: [-0.6, c.length - 0.4],
          tickvals: c.map((t, e) => c.length - 1 - e),
          ticktext: c.map((t) => a.safe(t.g.length > 12 ? t.g.slice(0, 11) + "…" : t.g)),
          showgrid: false,
        },
      );
      at.area(St, r, D(c, r), 0, 1, "rgba(21,128,61,0.07)", {
        py: true,
      });
      at.seg(St, r, r, 0, 1, p, {
        py: true,
        dash: "dash",
      });
      c.forEach((t, e) => {
        const n = c.length - 1 - e;
        const a = t.k >= r ? p : BAD;
        at.put(St, {
          type: "scatter",
          mode: "lines",
          x: t.ci,
          y: [n, n],
          line: {
            color: rgba(a, 0.35),
            width: 9,
          },
        });
        at.put(St, {
          type: "scatter",
          mode: "markers",
          x: [t.k],
          y: [n],
          marker: {
            size: 12,
            color: a,
            line: {
              color: "#fff",
              width: 1.5,
            },
          },
        });
        at.mark(St, 1, n, x(t.k, r), {
          px: true,
          at: "right",
          dx: -4,
          color: a,
          size: 13,
        });
      });
      st += 256;
      const Lt = [0.026, 0.235, 0.355, 0.47, 0.57, 0.67, 0.75, 0.83, 0.974];
      st = at.table(
        st,
        [
          [o("Stage", "Giai đoạn"), Lt[0]],
          ["n", Lt[1] - 0.05, "right"],
          [o("Mean", "Trung bình"), Lt[2] - 0.03, "right"],
          ["s", Lt[3] - 0.03, "right"],
          ["Min", Lt[4] - 0.02, "right"],
          ["Max", Lt[5] - 0.02, "right"],
          ["Cm", Lt[6] - 0.02, "right"],
          ["Cmk", Lt[7] - 0.02, "right"],
          [o("Result", "Kết quả"), Lt[8], "right"],
        ],
        c.map((t, e) => [
          [t.g, V[e], true],
          String(t.n),
          S(t.m, M + 1),
          S(t.s, M + 2),
          S(t.min),
          S(t.max),
          two(t.both),
          [x(t.k, r), t.k >= r ? p : BAD, true],
          t === k && L && et.bad
            ? ["▲ " + o("not accepted yet", "chưa công nhận"), WARN, true]
            : t === k && L && level !== "ok"
              ? ["▲ " + o("conditional", "có điều kiện"), WARN, true]
              : [
                  t.k >= r ? "✔ " + o("capable", "đạt") : "✘ " + o("not capable", "chưa đạt"),
                  t.k >= r ? p : BAD,
                  true,
                ],
        ]),
      );
      const Et = [];
      if (et.gw) {
        Et.push(
          o(
            `%GRR ${et.g} lies between 10 and 30: agree it with the customer before release, or reduce the measuring error (fixture, cleaning, operator method).`,
            `%GRR ${et.g} nằm trong khoảng 10 đến 30: thống nhất với khách trước khi release, hoặc giảm sai số đo (đồ gá, vệ sinh, cách thao tác).`,
          ),
        );
      }
      if (ot) {
        Et.push(
          o(
            `${ot} of ${k.n} parts are out of spec: keep them apart, they must not reach the customer.`,
            `${ot} / ${k.n} chi tiết ngoài dung sai: tách riêng, không để lẫn vào hàng giao.`,
          ),
        );
      }
      if (B) {
        Et.push(
          o(
            `Check part ${[...new Set([...k.im.out, ...k.im.mrOut])]
              .slice(0, 6)
              .map((t) => "#" + (t + 1))
              .join(", ")}: outside the I-MR control limits. Re-measure first, then look for the cause.`,
            `Kiểm chi tiết ${[...new Set([...k.im.out, ...k.im.mrOut])]
              .slice(0, 6)
              .map((t) => "#" + (t + 1))
              .join(", ")}: vượt giới hạn kiểm soát I-MR. Đo lại trước, rồi tìm nguyên nhân.`,
          ),
        );
      }
      if (X) {
        Et.push(
          o(
            `The values move steadily: about ${W > 0 ? "+" : ""}${S(W * (k.n - 1), M + 1)} from the first part to the last (p ${Q < 0.001 ? "< 0.001" : "= " + pText(Q)}). Look for warm-up or tool wear, and repeat the run at another time before release.`,
            `Số đo đi dần một chiều: khoảng ${W > 0 ? "+" : ""}${S(W * (k.n - 1), M + 1)} từ chi tiết đầu đến chi tiết cuối (p ${Q < 0.001 ? "< 0.001" : "= " + pText(Q)}). Kiểm làm nóng máy, mòn dao, và chạy lại vào lúc khác trước khi release.`,
          ),
        );
      } else if (Z) {
        Et.push(
          o(
            `Neighbouring parts are alike (lag-1 correlation ${Y.toFixed(2)}): the values drift during the run. Look for warm-up or tool wear, and repeat the run at another time before release.`,
            `Các chi tiết liền nhau giống nhau (tương quan bậc 1 = ${Y.toFixed(2)}): số đo trôi dần trong lúc chạy. Kiểm làm nóng máy, mòn dao, và chạy lại vào lúc khác trước khi release.`,
          ),
        );
      }
      Et.push(
        ...advice(
          k,
          i,
          r,
          {
            p: "Cm",
            k: "Cmk",
          },
          M + 1,
          o,
        ),
      );
      if (y) {
        const e = Extra.stats.ttest2(k.v, y.v, false);
        const n = (k.s / y.s) ** 2;
        const a = [k.n - 1, y.n - 1];
        const i =
          Extra.stats.util && Extra.stats.util.fTail
            ? Math.min(Extra.stats.util.fTail(n, a[0], a[1]), 1 - Extra.stats.util.fTail(n, a[0], a[1])) * 2
            : null;
        if (e.p < 0.05) {
          Et.push(
            o(
              `Mean moved ${k.m - y.m > 0 ? "+" : ""}${S(k.m - y.m, M + 1)} from ${y.g} to ${k.g} (p ${e.p < 0.001 ? "< 0.001" : "= " + pText(e.p)}): compare offset, warm-up, clamping, material and measuring device.`,
              `Trung bình dịch ${k.m - y.m > 0 ? "+" : ""}${S(k.m - y.m, M + 1)} từ ${y.g} sang ${k.g} (p ${e.p < 0.001 ? "< 0.001" : "= " + pText(e.p)}): so lại offset, thời gian làm nóng máy, gá kẹp, vật liệu và thiết bị đo.`,
            ),
          );
        }
        if (i !== null) {
          Et.push(
            i < 0.05
              ? o(
                  `Spread changed from ${y.g} to ${k.g} (s ratio ${(k.s / y.s).toFixed(2)}, p = ${pText(i)}): check vibration, tool condition and fixture.`,
                  `Độ phân tán thay đổi từ ${y.g} sang ${k.g} (tỉ số s ${(k.s / y.s).toFixed(2)}, p = ${pText(i)}): kiểm rung động, dao / đá, đồ gá.`,
                )
              : o(
                  `Spread is comparable to ${y.g} (s ratio ${(k.s / y.s).toFixed(2)}, p = ${pText(i)}): no clear increase in spread.`,
                  `Độ phân tán tương đương ${y.g} (tỉ số s ${(k.s / y.s).toFixed(2)}, p = ${pText(i)}): chưa thấy phân tán tăng rõ.`,
                ),
          );
        }
      }
      if (k.ad && k.ad.p < 0.05) {
        Et.push(
          o(
            "Data do not look normal: check mixed streams or a natural limit before trusting Cmk.",
            "Dữ liệu không giống phân bố chuẩn: kiểm tra trộn nguồn hoặc giới hạn tự nhiên trước khi tin Cmk.",
          ),
        );
      }
      Et.push(
        L
          ? P && et.none && !ut.length
            ? o(
                "Cmk meets the requirement, including the lower 95% limit. Check the gauge (Cgk or %GRR) before freezing the parameters and releasing.",
                "Cmk đạt yêu cầu, kể cả cận dưới 95%. Kiểm thiết bị đo (Cgk hoặc %GRR) xong rồi mới khoá thông số và release.",
              )
            : P && et.gw && ut.length === 1
              ? o(
                  "Cmk meets the requirement, including the lower 95% limit. Settle the %GRR above, then freeze the parameters and release.",
                  "Cmk đạt yêu cầu, kể cả cận dưới 95%. Giải quyết xong %GRR ở trên rồi mới khoá thông số và release.",
                )
              : P && level !== "ok"
                ? o(
                    "Cmk meets the requirement, but do not freeze the parameters or release yet: clear every warning in this list first, then repeat the run.",
                    "Cmk đạt yêu cầu, nhưng chưa khoá thông số và chưa release: xử lý hết các cảnh báo trong danh sách này, rồi chạy lại.",
                  )
                : P
                  ? o(
                      "Requirement met, including the lower 95% limit. Freeze the parameters and continue with the process capability study.",
                      "Đạt yêu cầu, kể cả cận dưới 95%. Khoá thông số và chuyển sang đánh giá năng lực quá trình.",
                    )
                  : o(
                      `Requirement met, but the lower 95% limit (${two(k.ci[0])}) is below ${r}: confirm with more parts in the pre-series.`,
                      `Đạt yêu cầu, nhưng cận dưới 95% (${two(k.ci[0])}) còn thấp hơn ${r}: xác nhận thêm bằng loạt chạy thử.`,
                    )
          : o(
              `After the correction, run and measure ${Math.max(50, k.n)} consecutive parts again; release only when Cmk ≥ ${r}.`,
              `Sau khi chỉnh, chạy và đo lại ${Math.max(50, k.n)} chi tiết liên tiếp; chỉ release khi Cmk ≥ ${r}.`,
            ),
      );
      if (L && c.slice(0, -1).some((t) => t.k < r)) {
        Et.push(
          o(
            "An earlier run did not pass. Write down what was changed; without a known change, repeat the run: one good run out of several proves little.",
            "Có lần chạy trước chưa đạt. Ghi rõ đã sửa gì; nếu không sửa gì mà lần này đạt thì phải chạy lại, vì một lần đạt trong nhiều lần chưa chứng minh được gì.",
          ),
        );
      }
      if (k.n < 50) {
        Et.push(
          o(
            `Only ${k.n} parts: 50 is usual for machine capability, so this result is conditional.`,
            `Mới có ${k.n} chi tiết: đánh giá năng lực máy thường dùng 50, nên kết quả này chỉ là có điều kiện.`,
          ),
        );
      }
      if (et.bad) {
        Et.splice(0, Et.length, ...et.say(o));
      }
      if (et.none) {
        Et.push(
          o(
            "Cgk or %GRR of the gauge is not stated: check the gauge before relying on this Cmk.",
            "Chưa ghi Cgk hoặc %GRR của thiết bị đo: kiểm thiết bị đo trước khi tin vào Cmk này.",
          ),
        );
      }
      st = at.actions(st, o("Suggested actions", "Đề xuất hành động"), Et, level);
      st = at.sign(st, [
        o("Prepared", "Người lập"),
        o("Quality", "Chất lượng"),
        o("Production", "Sản xuất"),
        o("Approved", "Phê duyệt"),
      ]);
      c.forEach((t) =>
        a.stat(
          `${t.g}: n / mean / s`,
          `${t.g}: n / trung bình / s`,
          `${t.n} / ${S(t.m, M + 1)} / ${S(t.s, M + 2)}`,
        ),
      );
      c.forEach((t) =>
        a.stat(
          `${t.g}: Cm / Cmk (95%)`,
          `${t.g}: Cm / Cmk (95%)`,
          `${two(t.both)} / ${x(t.k, r)}  (${two(t.ci[0])} … ${two(t.ci[1])})`,
        ),
      );
      a.stat(
        "Conclusion",
        "Kết luận",
        et.bad
          ? a.tr("Gauge not capable: Cmk not accepted", "Thiết bị đo chưa đạt: chưa công nhận Cmk")
          : L
            ? a.tr(`Cmk ≥ ${r}: capable`, `Cmk ≥ ${r}: đạt`)
            : a.tr(`Cmk < ${r}: not capable`, `Cmk < ${r}: chưa đạt`),
      );
      Et.forEach((t, e) => a.stat(`Action ${e + 1}`, `Hành động ${e + 1}`, t));
      const Nt = Spc.coarse(k.v, i.lsl, i.usl);
      if (Nt) {
        a.note(...Nt);
      }
      const zt = Extra.py;
      return at.done(st, `${o("Machine release", "Release máy")}: ${H}`, [
        `data = ${zt(Object.fromEntries(c.map((t) => [t.g, t.v])))}`,
        `lsl, usl = ${i.lsl ?? "None"}, ${i.usl ?? "None"}`,
        "fig, ax = plt.subplots(1, 2, figsize=(12, 5))",
        "for g, v in data.items():",
        "    v = np.array(v); m, s = v.mean(), v.std(ddof=1)",
        "    k = min(q for q in [(usl - m) / (3 * s) if usl is not None else None, (m - lsl) / (3 * s) if lsl is not None else None] if q is not None)",
        '    ax[0].plot(v, "o-", ms=3, label=g); ax[1].hist(v, bins=12, alpha=0.5, label=f"{g}: Cmk = {k:.2f}")',
        "for q in (lsl, usl):",
        '    if q is not None: ax[0].axhline(q, color="red", ls="--"); ax[1].axvline(q, color="red", ls="--")',
        "ax[0].legend(); ax[1].legend()",
      ]);
    },
  });
  const D = (t, e) => Math.max(e * 1.15, ...t.map((t) => t.ci[1])) * 1.3;
})();
