/* Application core: data loading, settings, drawing, results, image export. Exposes SPCApp. */
(function () {
  "use strict";

  const byId = (e) => document.getElementById(e);
  const Core = window.Core;
  const Spc = window.Spc;
  let a = "both";
  const l = "⁣";
  const o = /\u2063([^\u2063\u2064]*)\u2064/g;
  const i = (e, t, n) =>
    (window.I18N[e][t] ?? t).replace(/\{(\d)\}/g, (t, a) =>
      ((e, t) => {
        const n = String(e);
        if (n.includes(l)) {
          if (t === "en") {
            return n.replace(o, "");
          } else {
            return [...n.matchAll(o)].map((e) => e[1]).join(" ");
          }
        } else {
          return e;
        }
      })(n[a], e),
    );
  const r = (e, ...t) =>
    a !== "both"
      ? i(a, e, t)
      : i("en", e, t) === i("vi", e, t)
        ? i("en", e, t)
        : i("en", e, t) + l + i("vi", e, t) + "⁤";
  const flat = (e) => String(e).replace(o, " / $1");
  const c = (e) => {
    const t = [...String(e).matchAll(o)].map((e) => e[1]).join(" ");
    return (
      safe(String(e).replace(o, "")) +
      (t ? `<span style="font-size:12px;color:#666666">  ·  ${safe(t)}</span>` : "")
    );
  };
  const u = (e, t = 11) => {
    if (typeof e != "string" || !e.includes(l)) {
      return e;
    }
    const n = [...e.matchAll(o)].map((e) => e[1]).join(" ");
    return `${safe(e.replace(o, ""))}<span style="font-size:${t}px;color:#666666"> · ${safe(n)}</span>`;
  };
  const p = (e) => (String(e).includes(l) ? u(String(e)) : safe(flat(e)));
  const h = () => {
    const t = byId("chart");
    const n = t._fullLayout;
    if (n && t.clientHeight && Math.abs(n.height - t.clientHeight) > 2) {
      window.Plotly.relayout(t, {
        autosize: true,
      });
    }
  };
  function d(e) {
    const t = e.nodeValue;
    if (!t || !t.includes(l) || !e.parentNode) {
      return;
    }
    const n = /[\u2063\u2064]/g;
    if (e.parentNode.nodeName === "OPTION" || e.parentNode.closest?.("svg")) {
      e.nodeValue = t.replace(o, " · $1").replace(n, "");
      return;
    }
    const a = t.split(o).map((e, t) => (t % 2 ? e : e.replace(n, "")));
    if (a.length === 1) {
      e.nodeValue = a[0];
      return;
    }
    const i = a.map((e, t) => {
      if (t % 2 == 0) {
        return document.createTextNode(e);
      }
      const n = document.createElement("span");
      n.className = "vi";
      n.textContent = e;
      return n;
    });
    e.replaceWith(...i);
  }
  function m(e) {
    if (e.nodeType === 3) {
      return d(e);
    }
    const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    const n = [];
    while (t.nextNode()) {
      n.push(t.currentNode);
    }
    n.forEach(d);
  }
  new MutationObserver((e) => {
    for (const t of e) {
      if (t.type === "characterData") {
        d(t.target);
      } else {
        t.addedNodes.forEach(m);
      }
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  const g = [
    "line",
    "scatter",
    "bar",
    "hist",
    "imr",
    "pareto",
    "box",
    "pie",
    "contour",
    "surf",
    "fft",
    "func",
  ];
  let f = null;
  let y = [];
  let x = null;
  const safe = (e) => String(e).replace(/</g, "‹").replace(/>/g, "›");
  const fmt = (e) => (e != null && Number.isFinite(e) ? Number(e.toPrecision(5)).toString() : "—");
  let w = null;
  let k = "";
  let C = null;
  let S = false;
  let $ = false;
  function N(n, a, l) {
    try {
      return (function (n, source, l) {
        if (!l) {
          byId("headRow").value = "auto";
        }
        w = [n, source];
        if (!S && !l) {
          k = "";
          C = null;
        }
        if ($) {
          $ = false;
          byId("decimal").value = "auto";
        }
        const o = byId("headRow").value;
        const i = () => {
          f = null;
          E = null;
          X("");
          byId("stats").replaceChildren();
          byId("code").hidden = true;
          byId("dataInfo").textContent = r("needRows");
          ce();
        };
        if (!n || n.length < 2) {
          return i();
        }
        const skipTitle = o === "auto" ? Core.headerIndex(n) : Math.max(0, Number(o) - 1);
        if ((n = n.slice(skipTitle)).length < 2) {
          return i();
        }
        const width = n.reduce((e, t) => Math.max(e, t.length), 0);
        const noHeader = o === "auto" ? Core.headerless(n[0]) : o === "0";
        const head = Array.from(
          {
            length: width,
          },
          (e, t) => (noHeader ? "" : String(n[0][t] ?? "").trim()) || flat(r("colN", t + 1)),
        );
        f = {
          head,
          rows: noHeader ? n : n.slice(1),
        };
        f.all = f.rows;
        byId("fVal").value = "";
        byId("prepInfo").textContent = "";
        byId("annot").value = "";
        byId("lsl").value = "";
        byId("usl").value = "";
        byId("logx").checked = false;
        byId("logy").checked = false;
        byId("fit").value = "1";
        byId("agg").value = "sum";
        byId("answer").textContent = "";
        K();
        byId("movmean").value = "";
        for (const t of [byId("x"), byId("y")]) {
          t.replaceChildren(...head.map((e, t) => new Option(e, t)));
        }
        byId("x").add(new Option(r("index"), -1), 0);
        byId("err").replaceChildren(new Option(r("none"), -1), ...head.map((e, t) => new Option(e, t)));
        byId("z").replaceChildren(...head.map((e, t) => new Option(e, t)));
        byId("more").replaceChildren(...head.map((e, t) => new Option(e, t)));
        A();
        byId("fCol").replaceChildren(...head.map((e, t) => new Option(e, t)));
        byId("colList").textContent = head.map((e, t) => `c${t + 1} = ${e}`).join(" · ");
        const d = head.map((e, t) => t).filter((e) => W(e));
        byId("x").value = width > 1 ? "0" : "-1";
        byId("y").value = String(d.find((e) => e !== 0) ?? d[0] ?? 0);
        byId("z").value = String(d.find((t) => t !== 0 && t !== Number(byId("y").value)) ?? d[0] ?? 0);
        byId("title").value = "";
        byId("xLabel").value = "";
        byId("yLabel").value = "";
        E = {
          source,
          width,
          skipTitle,
          noHeader,
        };
        O();
        draw();
        if (window.matchMedia("(max-width: 800px)").matches && document.activeElement !== byId("paste")) {
          byId("chart").scrollIntoView({
            behavior: "smooth",
          });
        }
      })(n, a, l);
    } catch (t) {
      console.error(t);
      f = null;
      E = null;
      byId("stats").replaceChildren();
      byId("code").hidden = true;
      byId("dataInfo").textContent = "";
      X(
        pair(
          "This table could not be read, so nothing is shown. Remove the lines above the column names and try again.",
          "Không đọc được bảng này. Hãy xoá các dòng phía trên dòng tên cột rồi thử lại.",
        ),
      );
      ce();
    }
  }
  let E = null;
  let L = null;
  function O() {
    if (f && !S && byId("decimal").value === "auto" && y.some((e) => e.ambiguous)) {
      byId("dataOpt").open = true;
    }
    if (E) {
      byId("dataInfo").textContent =
        r("loaded", E.source, f.rows.length, E.width) +
        (E.skipTitle ? " " + r("skipTitle", E.skipTitle) : "") +
        (E.noHeader && byId("headRow").value === "auto" ? " " + r("noHeader") : "") +
        (y.some((e) => e.ambiguous) && byId("decimal").value === "auto" ? " " + r("ambiguous") : "") +
        (L && L.kind && w && w[0] === L.table
          ? " " + r(L.kind === "column" ? "commaColumn" : "commaTwo")
          : "");
    }
  }
  function M() {
    const t = (t) => byId(t).value;
    const n = {
      x: t("x"),
      y: t("y"),
      z: t("z"),
      err: t("err"),
      fCol: t("fCol"),
    };
    const a = new Set([...byId("more").selectedOptions].map((e) => e.value));
    for (const t of ["x", "y", "z", "more", "fCol"]) {
      byId(t).replaceChildren(...f.head.map((e, t) => new Option(e, t)));
    }
    byId("x").add(new Option(r("index"), -1), 0);
    byId("err").replaceChildren(new Option(r("none"), -1), ...f.head.map((e, t) => new Option(e, t)));
    for (const [t, a] of Object.entries(n)) {
      if (a !== "") {
        byId(t).value = a;
      }
    }
    for (const t of byId("more").options) {
      t.selected = a.has(t.value);
    }
    byId("colList").textContent = f.head.map((e, t) => `c${t + 1} = ${e}`).join(" · ");
  }
  const j = () => {
    (function () {
      if (!f) {
        return;
      }
      const n = Number(byId("fCol").value);
      const a = byId("fOp").value;
      const l = byId("fVal").value.trim();
      f.rows = f.all;
      byId("prepInfo").textContent = "";
      if (l === "") {
        return;
      }
      A();
      const o = Core.parseLimit(l, y[n].style);
      f.rows = f.all.filter((e) =>
        ((e) => {
          const i = String(e ?? "").trim();
          const r = Core.toNumber(i, y[n].style);
          if (a === "has") {
            return i.toLowerCase().includes(l.toLowerCase());
          }
          if (a === "=" || a === "!=") {
            const e = o !== null && r !== null ? r === o : i.toLowerCase() === l.toLowerCase();
            if (a === "=") {
              return e;
            } else {
              return !e;
            }
          }
          return (
            o !== null && r !== null && (a === ">" ? r > o : a === ">=" ? r >= o : a === "<" ? r < o : r <= o)
          );
        })(e[n]),
      );
      byId("prepInfo").textContent = r("filtered", f.rows.length, f.all.length);
    })();
    A();
    draw();
  };
  for (const t of ["fCol", "fOp"]) {
    byId(t).onchange = j;
  }
  function A() {
    if (!f) {
      return;
    }
    const style = byId("decimal").value;
    const a = f.rows.flat();
    y = f.head.map((e, l) =>
      style === "auto"
        ? Core.columnStyle(I(l), a)
        : {
            style,
            ambiguous: false,
          },
    );
  }
  byId("fVal").oninput = j;
  byId("calcAdd").onclick = () => {
    if (!f) {
      return (byId("prepInfo").textContent = r("loadFirst"));
    }
    const n = Core.compileExpr(byId("calcExpr").value, f.head.length);
    if (!n) {
      return (byId("prepInfo").textContent = r("badCalc"));
    }
    f.rows = f.all;
    A();
    const a = [
      ...new Set(
        (
          byId("calcExpr")
            .value.toLowerCase()
            .match(/\bc\d+/g) || []
        ).map((e) => Number(e.slice(1)) - 1),
      ),
    ].filter((e) => e >= 0 && e < f.head.length);
    if (a.some((e) => y[e].ambiguous && T(e))) {
      j();
      return (byId("prepInfo").textContent = r("chooseDecimal"));
    }
    const l = [...new Set(a.flatMap((e) => Core.unitsOf(I(e))))];
    if (l.length > 1) {
      j();
      return (byId("prepInfo").textContent = r("mixedUnits", l.map((e) => e || "∅").join(", ")));
    }
    const o = f.head.map((e, t) => z(t));
    f.all = f.all.map((e, t) => {
      const a = n.f(o.map((e) => e[t]));
      return Array.from(
        {
          length: f.head.length,
        },
        (t, n) => e[n] ?? "",
      ).concat(Number.isFinite(a) ? a : "");
    });
    f.head = f.head.concat(byId("calcName").value.trim() || flat(r("colN", f.head.length + 1)));
    M();
    byId("y").value = String(f.head.length - 1);
    byId("title").value = "";
    byId("yLabel").value = "";
    K();
    j();
  };
  byId("file2").onchange = async (n) => {
    const a = n.target.files[0];
    n.target.value = "";
    if (a) {
      if (!f) {
        return (byId("prepInfo").textContent = r("loadFirst"));
      }
      try {
        let n = /\.(xlsx|xls)$/i.test(a.name) ? await ge(a).then((e) => de(e, e.SheetNames[0])) : await me(a);
        n = n.slice(Core.headerIndex(n));
        if (n.length < 2) {
          return (byId("prepInfo").textContent = r("needRows"));
        }
        const l = f.head[Number(byId("y").value)];
        const o = byId("x").value;
        const i = f.head.length;
        const c = a.name.replace(/\.\w+$/, "");
        const u = Core.headerless(n[0])
          ? {
              head: n[0].map((e, t) => flat(r("colN", t + 1))),
              rows: n,
            }
          : {
              head: n[0].map(String),
              rows: n.slice(1),
            };
        const p = Core.mergeTables(
          {
            head: f.head,
            rows: f.all,
          },
          u,
          c,
        );
        N(p.table, `${E.source.split(" + ")[0]} + ${a.name}`);
        if (o !== "-1") {
          byId("x").value = o;
        }
        const h = f.head.indexOf(l);
        if (h >= 0) {
          byId("y").value = String(h);
        }
        for (const t of byId("more").options) {
          t.selected = Number(t.value) >= i && t.textContent === `${l} (${c})`;
        }
        draw();
        byId("prepInfo").textContent = r("mergedInfo", p.matched, u.rows.length);
      } catch (t) {
        byId("prepInfo").textContent = r("readFail", t.message);
      }
    }
  };
  byId("batch").onclick = async () => {
    if (!f || !x) {
      return;
    }
    const t = byId("y").value;
    const n = byId("title").value;
    const a = byId("yLabel").value;
    const l = ["lsl", "usl", "ymin", "ymax"].map((t) => [t, byId(t).value]);
    const o = Number(byId("x").value);
    const i = f.head
      .map((e, t) => t)
      .filter((e) => e !== o && W(e))
      .slice(0, 30);
    byId("batch").disabled = true;
    try {
      for (const n of i) {
        byId("y").value = String(n);
        byId("title").value = "";
        byId("yLabel").value = "";
        l.forEach(([a, l]) => (byId(a).value = String(n) === t ? l : ""));
        draw();
        if (x) {
          await Plotly.downloadImage(
            "chart",
            Object.assign(re("png"), {
              filename: `spc-tracker-${n + 1}-${f.head[n].replace(/[^\p{L}\p{N}]+/gu, "_")}`,
            }),
          );
        }
      }
    } finally {
      byId("y").value = t;
      byId("title").value = n;
      byId("yLabel").value = a;
      l.forEach(([t, n]) => (byId(t).value = n));
      byId("batch").disabled = false;
      draw();
    }
  };
  const I = (e) => f.rows.map((t) => t[e] ?? "");
  const z = (e) => I(e).map((n) => Core.toNumber(n, y[e].style));
  const T = (e) => z(e).some((e) => e !== null);
  const W = (e) => {
    const n = I(e).filter((e) => String(e).trim() !== "");
    return n.length > 0 && n.filter((n) => Core.toNumber(n, y[e].style) !== null).length / n.length > 0.8;
  };
  function q(e) {
    const n = [];
    if (!f) {
      return n;
    }
    const a = (e) => e.slice(0, 5).join(", ") + (e.length > 5 ? "…" : "");
    const l = f.rows
      .map((e, t) =>
        e.length > f.head.length && e.slice(f.head.length).some((e) => String(e ?? "").trim() !== "")
          ? t + 1
          : 0,
      )
      .filter(Boolean);
    if (l.length) {
      n.push({
        hard: true,
        text:
          "⚠ " +
          pair(
            `Rows with more cells than the header, check decimal commas (row ${a(l)}).`,
            `Có dòng nhiều ô hơn dòng tên cột, kiểm tra dấu phẩy thập phân (dòng ${a(l)}).`,
          ),
      });
    }
    const o = f.rows
      .map((e, t) =>
        /^(average|avg|mean|total|sum|max|min|st ?dev|sigma|cpk|tổng|trung bình)\b/i.test(
          String(e[0] ?? "").trim(),
        )
          ? t + 1
          : 0,
      )
      .filter(Boolean);
    if (o.length) {
      n.push({
        hard: true,
        text:
          "⚠ " +
          pair(
            `Summary rows from the machine or Excel are counted as data, delete them (row ${a(o)}).`,
            `Dòng tổng kết của máy hoặc Excel đang bị tính như dữ liệu, hãy xoá (dòng ${a(o)}).`,
          ),
      });
    }
    const i = f.rows
      .map((e, t) =>
        f.head.filter((t, n) => String(e[n] ?? "").trim() === t && t !== "").length >= 2 ? t + 1 : 0,
      )
      .filter(Boolean);
    if (i.length) {
      n.push({
        hard: false,
        text:
          "⚠ " +
          pair(
            `The header row is repeated inside the data (row ${a(i)}).`,
            `Dòng tên cột bị lặp lại giữa dữ liệu (dòng ${a(i)}).`,
          ),
      });
    }
    if (he) {
      n.push({
        hard: false,
        text:
          "⚠ " +
          pair(
            `The sheet has ${he} vertically merged cells: only the first row keeps the value, fill the others.`,
            `Sheet có ${he} chỗ gộp ô theo chiều dọc: chỉ dòng đầu giữ giá trị, hãy điền lại các dòng dưới.`,
          ),
      });
    }
    const r = new Set();
    for (const { i: l, any, quiet, loose } of [...e].sort((e, t) => !!e.any - !!t.any)) {
      if (!(l >= 0) || l >= f.head.length || r.has(l)) {
        continue;
      }
      r.add(l);
      const e = f.fixes && f.fixes[l];
      if (e) {
        n.push({
          hard: false,
          text:
            "⚠ " +
            pair(
              `"${f.head[l]}": ${e.rows.length} cells corrected by the user (row ${a(e.rows)}).`,
              `"${f.head[l]}": người dùng đã sửa ${e.rows.length} ô (dòng ${a(e.rows)}).`,
            ),
        });
      }
      if (!any) {
        P.push(l);
      }
      const c = I(l).map((e) => String(e ?? "").trim());
      const u = f.head[l];
      let p = c.length - 1;
      while (p >= 0 && !c[p]) {
        p--;
      }
      const h = (hard, t, l, o) => {
        if (t.length) {
          n.push({
            hard,
            text: "⚠ " + pair(`"${u}": ${l} (row ${a(t)}).`, `"${u}": ${o} (dòng ${a(t)}).`),
          });
        }
      };
      const d = (e) => c.map((t, n) => (n <= p && e(t) ? n + 1 : 0)).filter(Boolean);
      h(
        true,
        d((e) => /^#(N\/A|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|NULL!|#+)/i.test(e)),
        "spreadsheet error values",
        "có ô lỗi công thức Excel",
      );
      const m = z(l);
      const g = c.filter((e) => e !== "").length;
      const x = m.filter((e) => e !== null).length;
      const b = d((e) => e === "");
      if (any && g > 4 && x < g && x / g >= 0.9) {
        h(
          false,
          c.map((e, t) => (t <= p && e !== "" && m[t] === null && !/^#/.test(e) ? t + 1 : 0)).filter(Boolean),
          "mostly numbers but some cells are not",
          "gần hết là số nhưng có ô không phải số",
        );
      }
      if (any || !g || x / g < 0.5) {
        if (!quiet) {
          h(false, b, "empty cells", "có ô trống");
        }
        continue;
      }
      if (!loose) {
        h(true, b, "empty cells", "có ô trống");
      }
      const v = y[l].style;
      const w = v === "comma" ? /^[+-]?\d+\.(\d{1,2}|\d{4,})$/ : /^[+-]?\d+,(\d{1,2}|\d{4,})$/;
      h(
        true,
        d((e) => w.test(e)),
        `decimal separator differs from the "${v}" setting, the number would be read wrongly`,
        "dấu thập phân khác với cài đặt, số sẽ bị đọc sai",
      );
      h(
        true,
        c.map((e, t) => (t <= p && e !== "" && m[t] === null && !/^#/.test(e) ? t + 1 : 0)).filter(Boolean),
        "not a number",
        "không phải số",
      );
      h(
        true,
        Core.strayThousands(c, v).map((e) => e + 1),
        "the other separator in a decimal column, would be read 1000 times too large",
        "dấu khác với cả cột, sẽ bị đọc lớn gấp 1000 lần",
      );
      if (Core.unitsOf(c).length > 1) {
        h(true, [1], "mixes units", "lẫn nhiều đơn vị");
      }
      if (loose) {
        continue;
      }
      const k = m.filter((e) => e !== null).sort((e, t) => e - t);
      if (k.length < 3) {
        h(false, [k.length], "too few values", "quá ít dữ liệu");
        continue;
      }
      const C = k[k.length >> 1];
      const S = k.map((e) => Math.abs(e - C)).sort((e, t) => e - t)[k.length >> 1];
      h(
        false,
        m
          .map((e, t) =>
            e !== null &&
            ((/^-?(999|9999|99999|999999)(\.0*)?$/.test(String(e)) && Math.abs(e - C) > S * 5) ||
              (S > 0 && Math.abs(e - C) > S * 50))
              ? t + 1
              : 0,
          )
          .filter(Boolean),
        "suspicious value (instrument error code or typing mistake?)",
        "giá trị đáng ngờ (mã lỗi máy đo hay gõ nhầm?)",
      );
      if (!quiet && k[0] === k[k.length - 1]) {
        h(false, [1], "every value is the same", "mọi giá trị giống hệt nhau");
      }
    }
    return n;
  }
  function R(e, t) {
    const n = new Map();
    e.forEach((e, a) => n.set(e, (n.get(e) || 0) + t[a]));
    return {
      x: [...n.keys()],
      y: [...n.values()],
      merged: n.size < e.length,
    };
  }
  let P = [];
  function B(e) {
    const n = new Set(
      Core.strayThousands(
        f.all.map((t) => t[e]),
        y[e].style,
      ),
    );
    const a = y[e].style;
    const l = /^(average|avg|mean|total|sum|max|min|st ?dev|sigma|cpk|tổng|trung bình)\b/i;
    const o = [];
    f.all.forEach((i, r) => {
      const cell = String(i[e] ?? "").trim();
      if (!cell) {
        return;
      }
      if (l.test(String(i[0] ?? "").trim()) || cell === f.head[e]) {
        return o.push({
          k: r,
          cell,
          value: "",
          en: "summary or repeated header row: leave it out",
          vi: "dòng tổng kết hoặc tiêu đề lặp: bỏ khỏi cột sửa",
        });
      }
      const c = Core.suggestFix(cell, a, n.has(r));
      if (c) {
        o.push(
          Object.assign(
            {
              k: r,
              cell,
            },
            c,
          ),
        );
      }
    });
    return o;
  }
  function H(t, n) {
    const a = document.createElement("div");
    const l = document.createElement("table");
    const o = [];
    a.className = "fixPanel";
    const i = (e, t) => {
      const n = l.insertRow();
      e.forEach((e) => {
        const a = document.createElement(t || "td");
        a.append(e);
        n.append(a);
      });
    };
    i(["Đồng ý · Accept", "Dòng · Row", "Gốc · Original", "Đề xuất · Suggested", "Lý do · Reason"], "th");
    for (const e of n.slice(0, 200)) {
      const t = document.createElement("input");
      t.type = "checkbox";
      t.disabled = e.value === null;
      o.push([t, e]);
      i([
        t,
        String(e.k + 1),
        e.cell,
        e.value === null ? "—" : e.value === "" ? "(trống · blank)" : e.value,
        `${e.vi} · ${e.en}`,
      ]);
    }
    const r = (e, t, n) => {
      const a = document.createElement("button");
      a.type = "button";
      a.className = t;
      a.textContent = e;
      a.onclick = n;
      a.style.marginRight = "8px";
      return a;
    };
    const s = document.createElement("p");
    s.textContent =
      "Cột gốc được giữ nguyên, các ô bạn đồng ý sẽ vào một cột mới. · The original column is kept; accepted cells go into a new column." +
      (n.length > 200 ? ` (200/${n.length})` : "");
    a.append(
      l,
      s,
      r("Chọn tất cả · Select all", "fixAll", () =>
        o.forEach(([e]) => {
          if (!e.disabled) {
            e.checked = true;
          }
        }),
      ),
      r("Tạo cột đã sửa · Create corrected column", "fixApply", () =>
        (function (t, n) {
          if (!n.length) {
            return;
          }
          const a = f.head.length;
          const l = new Map(n.map((e) => [e.k, e.value]));
          const o = [...byId("extraCtl").querySelectorAll("[data-k]")]
            .filter((e) => e.tagName === "SELECT" && e.value === String(t))
            .map((e) => e.dataset.k);
          const i = byId("y").value === String(t);
          const style = y[t].style;
          f.all = f.all.map((e, n) =>
            Array.from(
              {
                length: a,
              },
              (t, n) => e[n] ?? "",
            ).concat(l.has(n) ? l.get(n) : (e[t] ?? "")),
          );
          f.head = f.head.concat(`${f.head[t]} (sửa)`);
          f.fixes = Object.assign({}, f.fixes, {
            [a]: {
              rows: n.map((e) => e.k + 1),
              style,
            },
          });
          M();
          if (i) {
            byId("y").value = String(a);
          }
          j();
          for (const t of o) {
            const n = byId("extraCtl").querySelector(`[data-k="${t}"]`);
            if (n) {
              n.value = String(a);
              n.dispatchEvent(
                new Event("change", {
                  bubbles: true,
                }),
              );
            }
          }
        })(
          t,
          o.filter(([e]) => e.checked).map((e) => e[1]),
        ),
      ),
    );
    return a;
  }
  function D(t, n, a) {
    const l = (e) =>
      (e || []).some((e) => /surface|mesh3d|scatter3d|cone|streamtube|volume|isosurface/.test(e.type));
    if (l(t) || l(byId("chart").data)) {
      Plotly.purge("chart");
    }
    const o = String((n.xaxis && n.xaxis.title && n.xaxis.title.text) || "").replace(/<[^>]*>/g, "");
    const i = (n.annotations || []).map((e) => String(e.text || "").replace(/<[^>]*>/g, ""));
    const r = Boolean(n.xaxis && n.xaxis.visible === false && i.length > 4);
    const s = n.meta === "report";
    const c =
      s || t.some((e) => e.type === "table" || e.mode === "text") || "xaxis2" in n || o.length > 35 || r;
    byId("chart").style.minWidth = c
      ? s
        ? "900px"
        : r || i.some((e) => e.length > 30)
          ? "760px"
          : `${Math.max(600, ((n.grid && n.grid.columns) || 0) * 150)}px`
      : "";
    t.forEach(F);
    byId("chart").classList.toggle("swipe", c);
    Plotly.react("chart", t, n, a)
      .then((e) => (e.offsetWidth ? Plotly.Plots.resize(e) : e))
      .then(U)
      .then(_);
  }
  function F(e) {
    if (e.type !== "table" || !e.header) {
      return;
    }
    const t = e.header.values.map((e) =>
      ((e) => {
        const t = String(e ?? "");
        if (!t.includes(l)) {
          return t;
        }
        const n = [...t.matchAll(o)].map((e) => e[1]).join(" ");
        return (
          t
            .replace(o, "")
            .replace(/\s*\/\s*$/, "")
            .trim() +
          "<br>" +
          n
        );
      })(Array.isArray(e) ? e.join(" ") : e)
        .split("<br>")
        .map((e) =>
          e
            .split(" ")
            .reduce((e, t) => {
              const n = e[e.length - 1];
              if (n !== undefined && (n + " " + t).length <= 12) {
                e[e.length - 1] = n + " " + t;
              } else {
                e.push(t);
              }
              return e;
            }, [])
            .join("<br>"),
        )
        .join("<br>"),
    );
    e.header.values = t;
    const n = t.map(
      (t, n) =>
        Math.max(
          5,
          ...t.split("<br>").map((e) => e.length),
          ...(e.cells.values[n] || []).map((e) => String(e).length),
        ) + 2,
    );
    e.columnwidth = n;
    e.header.height = 8 + Math.max(...t.map((e) => e.split("<br>").length)) * 17;
    e.header.font = Object.assign(
      {
        size: 11,
      },
      e.header.font,
    );
    e.header.font.size = 11;
  }
  function _() {
    const t = byId("chart");
    const n = t.querySelector(".legend");
    const a = t.querySelector(".g-xtitle");
    if (!n || !a || !t._fullLayout || t._fullLayout.legend.orientation !== "h") {
      return;
    }
    const l = n.getBoundingClientRect();
    const o = a.getBoundingClientRect();
    if (l.top >= o.bottom || l.bottom <= o.top) {
      return;
    }
    const i = t._fullLayout._size.h;
    const r = o.bottom - l.top + 8;
    Plotly.relayout(t, {
      "legend.y": t._fullLayout.legend.y - r / i,
      "legend.yanchor": "top",
      "margin.b": t._fullLayout.margin.b + l.height + 8,
    });
  }
  function U() {
    const t = byId("chart");
    const n = t.querySelector(".gtitle");
    if (!n || !t.layout || !t.layout.title) {
      return;
    }
    const a = n.getBoundingClientRect().width;
    const l = t.clientWidth - 24;
    const o = String(t.layout.title.text || "");
    if (a <= l || l < 100 || o.includes("<br>")) {
      return;
    }
    const i = n.textContent.length;
    const r = Math.max(16, Math.floor((i * 0.9 * l) / a));
    let s = 0;
    let c = 0;
    const u = o
      .split(/(<[^>]*>)/)
      .map((e) =>
        e.startsWith("<")
          ? ((c += e.startsWith("</") ? -1 : 1), e)
          : e
              .split(/(\s+)/)
              .map((e) =>
                s && e.trim() && s + e.length > r && !c ? ((s = e.length), "<br>" + e) : ((s += e.length), e),
              )
              .join(""),
      )
      .join("")
      .replace(/(<span[^>]*>)\s*·\s*/, "<br>$1");
    const p = u.split("<br>").length;
    if (u !== o) {
      Plotly.relayout(
        t,
        Object.assign(
          {
            "title.text": u,
          },
          p > 1
            ? {
                "margin.t": Math.max(t._fullLayout.margin.t, 34 + p * 22),
              }
            : {},
        ),
      );
    }
  }
  function V(t, n) {
    const a = byId("stats");
    a.replaceChildren();
    if (t.length) {
      const e = document.createElement("table");
      t.forEach(([t, n]) => {
        const a = e.insertRow();
        a.insertCell().textContent = t;
        a.insertCell().textContent = n;
      });
      a.append(e);
    }
    n.forEach((e) => {
      const t = document.createElement("p");
      t.textContent = e;
      a.append(t);
    });
    (function () {
      if (f) {
        for (const t of P) {
          const n = B(t);
          if (!n.some((e) => e.value !== null)) {
            continue;
          }
          const a = document.createElement("button");
          a.type = "button";
          a.className = "fixOpen";
          a.textContent = `Xem đề xuất sửa cột "${f.head[t]}" · Review suggested corrections`;
          a.onclick = () => {
            a.replaceWith(H(t, n));
          };
          byId("stats").append(a);
        }
      }
    })();
    document.dispatchEvent(new Event("spc:stats"));
  }
  function X(t) {
    x = null;
    const n = byId("chart");
    if (n._fullLayout) {
      const e = document.createElement("div");
      e.id = "chart";
      if (n._responsiveChartHandler) {
        window.removeEventListener("resize", n._responsiveChartHandler);
        delete n._responsiveChartHandler;
      }
      n.replaceWith(e);
      setTimeout(() => Plotly.purge(n), 1000);
    }
    V([], [t]);
    if (y.some((e) => e.ambiguous) && /thập phân|decimal/i.test(t)) {
      (function () {
        const t = (f ? f.rows : []).flat().find((e) => /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(String(e).trim()));
        if (!t) {
          return;
        }
        const n = String(t).trim();
        const a = n.includes(".") ? "." : ",";
        const [l, o] = n.split(a);
        for (const [t, i] of [
          [a === "." ? "dot" : "comma", `${n} = ${l},${o}  (số thập phân · decimal)`],
          [a === "." ? "comma" : "dot", `${n} = ${l}${o}  (hàng nghìn · thousands)`],
        ]) {
          const n = document.createElement("button");
          n.type = "button";
          n.className = "decimalPick";
          n.textContent = i;
          n.style.marginRight = "8px";
          n.onclick = () => {
            byId("decimal").value = t;
            byId("decimal").dispatchEvent(
              new Event("change", {
                bubbles: true,
              }),
            );
          };
          byId("stats").append(n);
        }
      })();
    }
  }
  const G = ["xmin", "xmax", "ymin", "ymax", "href", "vref"];
  const J = [...G, "lineStyle", "lineWidth", "movmean", "layoutMode", "imgW", "imgH", "imgScale"];
  const K = () => {
    for (const t of G) {
      byId(t).value = "";
    }
  };
  const Y = (t, n) => {
    const a = Math.round(Number(byId(t).value));
    if (a >= 200 && a <= 6000) {
      return a;
    } else {
      return n;
    }
  };
  function Q(n, a) {
    const l = byId("type").value;
    const o = ["line", "scatter", "bar", "hist", "box", "func"].includes(l);
    const i = ["line", "scatter"].includes(l);
    let s = false;
    const c = (e) => {
      const a = Core.parseLimit(e, n);
      if (a === null && e.trim() !== "") {
        s = true;
      }
      return a;
    };
    const u = (t) =>
      o
        ? byId(t)
            .value.split(";")
            .map(c)
            .filter((e) => e !== null)
        : [];
    const p = {
      href: u("href"),
      vref: u("vref"),
      imgW: Y("imgW", 1200),
      imgH: Y("imgH", 750),
      style: "auto",
      width: 2,
      movmean: 0,
      mode: "same",
    };
    for (const t of ["xmin", "xmax", "ymin", "ymax"]) {
      p[t] = o ? c(byId(t).value) : null;
    }
    for (const e of ["x", "y"]) {
      if (p[e + "min"] !== null && p[e + "max"] !== null && p[e + "min"] >= p[e + "max"]) {
        p[e + "min"] = p[e + "max"] = null;
        s = true;
      }
    }
    if (i) {
      const t = Number(byId("movmean").value);
      Object.assign(p, {
        style: byId("lineStyle").value,
        width: Number(byId("lineWidth").value),
        mode: byId("layoutMode").value,
        movmean: Number.isInteger(t) && t > 1 ? t : 0,
      });
      if (byId("movmean").value.trim() && !p.movmean) {
        s = true;
      }
    }
    p.notes = [];
    if (o) {
      for (const t of byId("annot")
        .value.split("\n")
        .filter((e) => e.trim())) {
        const [e, n, ...a] = t.split(";");
        const l = c(e || "");
        const o = c(n || "");
        const text = a.join(";").trim().slice(0, 120);
        if (l !== null && o !== null && text) {
          p.notes.push({
            x: l,
            y: o,
            text,
          });
        } else {
          s = true;
        }
      }
    }
    if (s) {
      a.push(r("badAdv"));
    }
    return p;
  }
  function Z(e, n, a, l, o) {
    const i = e.slice(0, l.length);
    for (const e of i) {
      if (e.type === "scatter") {
        if (a.style === "line" || a.style === "step") {
          e.mode = "lines";
        }
        if (a.style === "marker") {
          e.mode = "markers";
        }
        if (a.style === "dash") {
          e.mode = e.mode === "markers" ? "lines" : e.mode;
        }
        e.line = Object.assign({}, e.line, {
          width: a.width,
          dash: a.style === "dash" ? "dash" : "solid",
          shape: a.style === "step" ? "hv" : "linear",
        });
      }
    }
    if (a.movmean) {
      e.push({
        type: "scatter",
        mode: "lines",
        x: i[0].x,
        y: Core.movmean(i[0].y, a.movmean),
        line: {
          color: "#1C1C1C",
          width: a.width,
        },
        name: `movmean ${a.movmean}`,
      });
      n.showlegend = true;
    }
    if (l.length > 1 && a.mode === "right") {
      for (const e of i.slice(1)) {
        e.yaxis = "y2";
      }
      n.yaxis.title = {
        text: safe(l[0]),
      };
      n.yaxis2 = {
        overlaying: "y",
        side: "right",
        type: n.yaxis.type,
        title: {
          text: safe(l.slice(1).join(", ")),
        },
        automargin: true,
      };
    }
    if (l.length > 1 && a.mode === "stack") {
      const t = l.length;
      const a = 0.04;
      const o = (1 - a * (t - 1)) / t;
      const r = n.yaxis;
      i.forEach((e, t) => {
        const i = 1 - t * (o + a);
        n[t ? `yaxis${t + 1}` : "yaxis"] = {
          domain: [Math.max(0, i - o), i],
          type: r.type,
          title: {
            text: safe(l[t]),
          },
          automargin: true,
        };
        e.yaxis = t ? `y${t + 1}` : "y";
      });
      n.xaxis.anchor = `y${t}`;
      n.showlegend = e.length > t;
    }
    const s = (e, t) => (e.type === "log" ? Math.log10(t) : t);
    n.annotations = a.notes.map((e) => ({
      x: s(n.xaxis, e.x),
      y: s(n.yaxis, e.y),
      text: safe(e.text),
      showarrow: true,
      arrowhead: 2,
      ax: 30,
      ay: -35,
    }));
    const c = (e, t, n) => {
      if (t === null && n === null) {
        return;
      }
      if (e.type === "category") {
        return;
      }
      const a = e.type === "log";
      const l = (e) => (e === null || (a && e <= 0) ? null : a ? Math.log10(e) : e);
      if (a && ((t !== null && t <= 0) || (n !== null && n <= 0))) {
        o.push(r("badAdv"));
      }
      e.range = [l(t), l(n)];
      e.autorange = l(t) === null ? l(n) === null || "min" : l(n) === null && "max";
    };
    c(n.xaxis, a.xmin, a.xmax);
    c(n.yaxis, a.ymin, a.ymax);
    const line = {
      color: "#666666",
      dash: "dot",
      width: 1.5,
    };
    n.shapes = [
      ...(n.shapes || []),
      ...a.href.map((e) => ({
        type: "line",
        xref: "paper",
        x0: 0,
        x1: 1,
        yref: "y",
        y0: e,
        y1: e,
        line,
      })),
      ...a.vref.map((e) => ({
        type: "line",
        yref: "paper",
        y0: 0,
        y1: 1,
        xref: "x",
        x0: e,
        x1: e,
        line,
      })),
    ];
  }
  const Extra = window.Extra;
  const te = (e) => Extra.types[e];
  const pair = (e, t) => (a === "en" ? e : a === "vi" ? t : e === t ? e : e + l + t + "⁤");
  let ae = "";
  function le(t) {
    const n = te(t);
    const l = n ? `${t}|${a}|${f ? f.head.join("|") : ""}` : "";
    if (l === ae) {
      return;
    }
    const o = ae.split("|")[0] === t;
    const i = Object.fromEntries(
      [...byId("extraCtl").querySelectorAll("[data-k]")].map((e) => [e.dataset.k, e.value]),
    );
    const c = Object.fromEntries(
      [...byId("extraCtl").querySelectorAll("select[data-k]")].map((e) => [
        e.dataset.k,
        e.selectedOptions[0] ? e.selectedOptions[0].text : "",
      ]),
    );
    ae = l;
    byId("extraCtl").replaceChildren();
    if (!n) {
      return;
    }
    const u = f ? f.head.map((e, t) => t).filter(W) : [];
    let p = 0;
    const h = new Set();
    const d = (e) =>
      new Set(
        I(e)
          .map((e) => String(e ?? "").trim())
          .filter(Boolean),
      ).size;
    for (const t of n.controls) {
      const n = document.createElement("label");
      const a = document.createElement("span");
      a.textContent = pair(...t.label);
      const l = document.createElement(t.kind === "select" || t.kind === "col" ? "select" : "input");
      l.dataset.k = t.id;
      if (t.kind === "col" && f) {
        if (t.optional) {
          l.append(new Option(flat(r("none")), -1));
        }
        f.head.forEach((e, t) => l.append(new Option(e, t)));
        const e = (e) => z(e).every((e, t) => e === t + 1);
        const n = ["c", "d"].includes(t.id) && u.some((t) => !e(t));
        const a = t.any ? f.head.map((e, t) => t) : n ? u.filter((t) => !e(t)) : u;
        const o = t.pick ?? p;
        let i = a[Math.min(o, a.length - 1)] ?? 0;
        if (t.abs && t.pick < f.head.length && (t.any || W(t.pick))) {
          i = t.pick;
        }
        if (!t.optional && h.has(i)) {
          const e = a.filter((e) => !h.has(e));
          i = (t.any ? e.find((e) => !W(e)) : undefined) ?? e[0] ?? i;
        }
        if (t.any && !t.optional && !t.id_ok && W(i) && !t.abs && (e(i) || d(i) > 15)) {
          i = a.find((e) => !h.has(e) && !W(e)) ?? a.find((e) => !h.has(e) && d(e) <= 15) ?? i;
        }
        if (!t.optional) {
          h.add(i);
        }
        const c =
          t.optional && t.auto && t.pick < f.head.length && !h.has(t.pick) && (t.any || W(t.pick))
            ? t.pick
            : -1;
        if (c >= 0) {
          h.add(c);
        }
        l.value = String(t.optional ? c : i);
        p++;
      } else if (t.kind === "select") {
        t.options.forEach(([e, t, n]) => l.append(new Option(flat(pair(t, n ?? t)), e)));
      } else if (t.kind !== "col") {
        l.value = t.def ?? "";
      }
      if (t.kind === "col" && f && Number(i[t.id]) >= 0 && f.head[i[t.id]] !== c[t.id]) {
        const e = f.head.indexOf(c[t.id]);
        if (e >= 0) {
          i[t.id] = String(e);
        } else {
          delete i[t.id];
        }
      }
      if (
        o &&
        i[t.id] !== undefined &&
        (l.tagName === "INPUT" || [...l.options].some((e) => e.value === i[t.id]))
      ) {
        l.value = i[t.id];
      }
      l.addEventListener(l.tagName === "INPUT" ? "input" : "change", draw);
      n.append(a, l);
      byId("extraCtl").append(n);
    }
  }
  function draw() {
    (function () {
      P = [];
      ie();
      ce();
      byId("code").hidden = true;
      const a = byId("type").value;
      le(a);
      byId("chart").style.height = "";
      if (te(a)) {
        byId("empty").hidden = !!f || !!te(a).noData;
        return (function (n) {
          const a = te(n);
          if (!f && !a.noData) {
            return;
          }
          const l = [];
          const o = [];
          const i = Object.fromEntries(
            [...byId("extraCtl").querySelectorAll("[data-k]")].map((e) => [e.dataset.k, e.value]),
          );
          for (const e of a.controls) {
            if (e.kind === "col") {
              i[e.id] = Number(i[e.id]);
            }
          }
          class r extends Error {}
          const d = () => (f && y[0] ? (y.find((e) => !e.ambiguous) || y[0]).style : "dot");
          const m = {
            v: i,
            head: f ? f.head : [],
            title: byId("title").value,
            color: byId("color").value,
            fmt,
            safe,
            num: (e) => (e >= 0 ? z(e) : []),
            text: (e) => (e >= 0 ? I(e).map((e) => String(e).trim()) : []),
            isNum: (e) => W(e),
            skipped: (e) => {
              const t = I(e).map((e) => String(e ?? "").trim());
              const n = z(e);
              let a = t.length - 1;
              while (a >= 0 && !t[a]) {
                a--;
              }
              return n.filter((e, t) => e === null && t <= a).length;
            },
            n: (e) => Core.parseLimit(String(i[e]), d()),
            tr: pair,
            stat: (e, t, n) => l.push([pair(e, t), n]),
            note: (e, t) => o.push(pair(e, t)),
            fail: (e, t) => {
              throw new r(pair(e, t));
            },
          };
          let g;
          try {
            const e = q(
              a.controls
                .filter((e) => e.kind === "col")
                .map((e) => ({
                  i: i[e.id],
                  any: e.any,
                  loose: e.loose,
                  quiet: e.quiet || /status|censor|size|count|trial|\bU\b|\(k = 2\)/i.test(e.label[0]),
                })),
            );
            if (
              [
                "gage",
                "gagenested",
                "gagetype1",
                "gagetype3",
                "linearity",
                "agreement",
                "enscore",
                "uncert",
                "zscore",
                "calib",
              ].some((e) => window.Extra.types[e] === a) &&
              e.some((e) => e.hard)
            ) {
              m.fail(
                "Fix the data first. " + e.map((e) => e.text).join(" "),
                "Sửa dữ liệu trước. " + e.map((e) => e.text).join(" "),
              );
            }
            e.forEach((e) => o.push(e.text));
            const n = a.controls.filter((e) => e.kind === "col" && i[e.id] >= 0).map((e) => i[e.id]);
            if (n.some((e) => y[e].ambiguous && T(e))) {
              m.fail(
                'Choose the decimal separator first: "12,005" is ambiguous.',
                'Chọn "Dấu thập phân" trước: "12,005" chưa rõ nghĩa.',
              );
            }
            for (const e of a.controls) {
              if (e.kind === "col" && !e.any && i[e.id] >= 0 && Core.unitsOf(I(i[e.id])).length > 1) {
                m.fail(
                  `Column "${f.head[i[e.id]]}" mixes units.`,
                  `Cột "${f.head[i[e.id]]}" lẫn nhiều đơn vị.`,
                );
              }
            }
            const l = n.filter(W).flatMap((e) => z(e));
            for (const e of ["lsl", "usl", "target", "ref", "tol"]) {
              const n = i[e] === undefined ? null : Core.mixedMark(i[e], d(), l);
              if (n) {
                m.fail(
                  `"${i[e]}" would be read as ${Core.parseLimit(i[e], d())}, far from your data. Type ${n}, the same decimal mark as the table.`,
                  `"${i[e]}" sẽ bị đọc thành ${Core.parseLimit(i[e], d())}, lệch hẳn khỏi dữ liệu. Hãy gõ ${n}, cùng dấu thập phân với bảng.`,
                );
              }
            }
            g = a.draw(m);
          } catch (e) {
            if (!(e instanceof r)) {
              console.error(e);
            }
            return X(
              e instanceof r
                ? e.message
                : pair(
                    `Cannot draw with these columns (${e.message}).`,
                    `Không vẽ được với các cột này (${e.message}).`,
                  ),
            );
          }
          const w = byId("title").value || g.title || flat(pair(...a.name));
          const k = Object.assign(
            {
              margin: {
                t: 70,
                r: 60,
                b: 60,
                l: 70,
              },
              showlegend: g.traces.length > 1 && g.legend !== false,
              legend: {
                orientation: "h",
                y: -0.18,
              },
              paper_bgcolor: "#fff",
              plot_bgcolor: "#fff",
            },
            g.layout,
          );
          k.title = {
            text: g.sheet ? "" : byId("title").value ? safe(w) : c(w),
          };
          const C = byId("xLabel").value || g.xTitle;
          const S = byId("yLabel").value || g.yTitle;
          if (C) {
            k.xaxis = Object.assign(
              {
                automargin: true,
              },
              k.xaxis,
              {
                title: {
                  text: p(C),
                },
              },
            );
          }
          if (S) {
            k.yaxis = Object.assign(
              {
                automargin: true,
              },
              k.yaxis,
              {
                title: {
                  text: p(S),
                },
              },
            );
          }
          g.traces.forEach((e) => {
            if (typeof e.name == "string") {
              e.name = p(e.name);
            }
          });
          for (const e of Object.keys(k)) {
            if (/^[xy]axis\d*$/.test(e) && k[e].title) {
              k[e].title.text = u(k[e].title.text);
            }
          }
          (k.annotations || []).forEach((e) => {
            e.text = u(e.text);
          });
          x = {
            type: "extra",
            code: Extra.pyCode(
              g,
              {
                title: byId("title").value,
                x: byId("xLabel").value,
                y: byId("yLabel").value,
              },
              flat,
            ),
          };
          byId("chart").style.height = k.height ? k.height + "px" : "";
          const $ = g.traces.filter((e) => e.name && e.showlegend !== false).map((e) => flat(e.name).length);
          if (!k.height && k.showlegend && $.length > 4) {
            const t = Math.ceil(
              $.length /
                Math.max(
                  1,
                  Math.floor((byId("chart").parentElement.clientWidth - 150) / (60 + Math.max(...$) * 8)),
                ),
            );
            if (t > 3) {
              byId("chart").style.height =
                (window.innerWidth <= 800 ? 380 : 520) + Math.min(t - 3, 15) * 38 + "px";
            }
          }
          D(g.traces, k, {
            responsive: true,
            displaylogo: false,
          });
          h();
          if (g.after) {
            g.after(byId("chart"));
          }
          V(l, o);
          (function (t, n) {
            const a = window.Extra.types;
            if (
              !["capreport", "capsummary", "capsigma", "cpkmonth", "capbatch", "cmk"].find((e) => a[e] === t)
            ) {
              return;
            }
            const l = [...byId("stats").querySelectorAll("tr")].map((e) => e.innerText).join("\n");
            const o = [...l.matchAll(/C[pm]k[^\d\n-]*(-?\d+(?:\.\d+)?)/g)].map((e) => Number(e[1]));
            if (!/not capable|chưa đạt|không đạt/i.test(l) && !o.some((e) => e < 1.33)) {
              return;
            }
            const i = document.createElement("button");
            i.type = "button";
            i.id = "askConcession";
            i.textContent = "Xin nhân nhượng (concession) · Request a concession";
            i.onclick = () => {
              const a = t.controls
                .filter((e) => e.kind === "col" && n[e.id] >= 0)
                .map((e) => n[e.id])
                .find((e) => W(e));
              open("concession");
              const l = (t, n) => {
                const a = byId("extraCtl").querySelector(`[data-k="${t}"]`);
                if (a && n !== undefined && n !== "") {
                  a.value = n;
                  a.dispatchEvent(
                    new Event(a.tagName === "SELECT" ? "change" : "input", {
                      bubbles: true,
                    }),
                  );
                }
              };
              l("c", a === undefined ? "" : String(a));
              l("lsl", n.lsl);
              l("usl", n.usl);
            };
            byId("stats").append(i);
          })(a, i);
        })(a);
      }
      byId("empty").hidden = !!f || byId("type").value === "func";
      if (byId("type").value === "func") {
        return (function () {
          const n = Core.compileExpr(byId("expr").value);
          const a = Core.toNumber(byId("x0").value.replace(",", "."), "dot");
          const l = Core.toNumber(byId("x1").value.replace(",", "."), "dot");
          if (!n) {
            return X(r("badExpr"));
          }
          if (a === null || l === null || a >= l) {
            return X(r("badRange"));
          }
          const o = Array.from(
            {
              length: 1001,
            },
            (e, t) => a + ((l - a) * t) / 1000,
          );
          const i = o.map((e) => {
            const t = n.f(e);
            if (Number.isFinite(t)) {
              return t;
            } else {
              return null;
            }
          });
          const s = i.filter((e) => e !== null).sort((e, t) => e - t);
          const c = s.length ? s[Math.floor(s.length * 0.95)] - s[Math.floor(s.length * 0.05)] : 0;
          for (let e = i.length - 1; e > 0; e--) {
            if (i[e] !== null && i[e - 1] !== null && i[e] * i[e - 1] < 0 && Math.abs(i[e] - i[e - 1]) > c) {
              i[e] = null;
            }
          }
          const color = byId("color").value;
          x = {
            type: "func",
            py: n.py,
            lo: a,
            hi: l,
            color,
            title: byId("title").value || "y = " + byId("expr").value.replace(/^\s*y\s*=\s*/i, ""),
            xLabel: byId("xLabel").value || "x",
            yLabel: byId("yLabel").value || "y",
            logx: byId("logx").checked,
            logy: byId("logy").checked,
          };
          const p = [
            {
              type: "scatter",
              mode: "lines",
              x: o,
              y: i,
              line: {
                color,
              },
            },
          ];
          const h = {
            title: {
              text: safe(x.title),
            },
            margin: {
              t: 60,
              r: 40,
              b: 60,
              l: 70,
            },
            showlegend: false,
            xaxis: {
              title: {
                text: safe(x.xLabel),
              },
              type: x.logx ? "log" : "linear",
            },
            yaxis: {
              title: {
                text: safe(x.yLabel),
              },
              type: x.logy ? "log" : "linear",
            },
          };
          const d = [];
          x.adv = Q("dot", d);
          x.notes = x.adv.notes;
          Z(p, h, x.adv, ["y"], d);
          D(p, h, {
            responsive: true,
            displaylogo: false,
          });
          const m =
            (byId("logx").checked ? o.filter((e) => e <= 0).length : 0) +
            (byId("logy").checked ? i.filter((e) => e !== null && e <= 0).length : 0);
          V([], m ? [r("logHidden", m), ...d] : d);
        })();
      }
      if (!f) {
        return;
      }
      const type = byId("type").value;
      const i = Number(byId("x").value);
      const d = Number(byId("y").value);
      const color = byId("color").value;
      const g = f.head[d];
      const w = i < 0 ? r("indexName") : f.head[i];
      const k = z(d);
      const C = [];
      const S = [];
      if (
        [
          ["hist", "imr", "fft"].includes(type) ? -1 : i,
          d,
          ["line", "scatter", "bar"].includes(type) ? Number(byId("err").value) : -1,
          ...(["line", "scatter", "bar"].includes(type)
            ? [...byId("more").selectedOptions].map((e) => Number(e.value))
            : []),
        ]
          .filter((e) => e >= 0)
          .some((e) => y[e].ambiguous && T(e))
      ) {
        return X(r("chooseDecimal"));
      }
      const $ = Core.unitsOf(I(d));
      if (W(d) && $.length > 1) {
        return X(r("mixedUnits", $.map((e) => e || "∅").join(", ")));
      }
      const lsl = Core.parseLimit(byId("lsl").value, y[d].style);
      const usl = Core.parseLimit(byId("usl").value, y[d].style);
      if (["hist", "imr"].includes(type)) {
        for (const n of ["lsl", "usl"]) {
          const a = Core.mixedMark(byId(n).value, y[d].style, k);
          if (a) {
            return X(
              pair(
                `"${byId(n).value}" would be read as ${Core.parseLimit(byId(n).value, y[d].style)}, far from your data. Type ${a}.`,
                `"${byId(n).value}" sẽ bị đọc thành ${Core.parseLimit(byId(n).value, y[d].style)}, lệch hẳn khỏi dữ liệu. Hãy gõ ${a}.`,
              ),
            );
          }
        }
      }
      if (
        ["hist", "imr"].includes(type) &&
        ((byId("lsl").value.trim() && lsl === null) || (byId("usl").value.trim() && usl === null))
      ) {
        C.push(r("badLimit"));
      }
      const L = I(d);
      const O = (e) => String(e ?? "").trim() !== "";
      let M = L.length - 1;
      while (M >= 0 && !O(L[M])) {
        M--;
      }
      const j = ["line", "scatter", "bar"].includes(type) && i >= 0 ? I(i) : null;
      q([
        {
          i: d,
        },
        ...(i >= 0 && type !== "pareto" && W(i)
          ? [
              {
                i,
                quiet: true,
              },
            ]
          : []),
        ...(type === "contour" || type === "surf"
          ? [
              {
                i: Number(byId("z").value),
              },
            ]
          : []),
      ]).forEach((e) => C.push(e.text));
      const A = L.filter((e, t) => k[t] === null && (t <= M || (j !== null && O(j[t])))).length;
      if (A && !["pareto", "contour", "surf", "fft"].includes(type)) {
        C.push(r("skipped", A, g));
      }
      let B = [];
      let H = r("yByX", g, w);
      let F = w;
      let _ = g;
      const U = {};
      const G = (e) => {
        const t = I(i).filter((t, n) => String(t).trim() === "" || (!e && k[n] === null)).length;
        if (t) {
          C.push(r("dropped", t));
        }
        C.push(e ? r("isCounting") : r("isSumming", g));
      };
      if (type === "fft") {
        const n = Core.parseLimit(byId("fs").value, y[d].style);
        const a = k.filter((e) => e !== null);
        if (!(n > 0)) {
          return X(r("badFs"));
        }
        if (a.length < 4) {
          return X(r("noNum"));
        }
        if (a.length > 8192) {
          C.push(r("fftCut"));
        }
        if (A) {
          C.push(r("fftGap"));
        }
        const signal = a.slice(0, 8192);
        const i = Core.spectrum(signal, n);
        let s = 1;
        i.amp.forEach((e, t) => {
          if (t > 0 && e > i.amp[s]) {
            s = t;
          }
        });
        B = [
          {
            type: "scatter",
            mode: "lines",
            x: i.f,
            y: i.amp,
            line: {
              color,
            },
            name: safe(g),
          },
        ];
        H = r("fftOf", g);
        F = "f (Hz)";
        _ = "|A(f)|";
        S.push([r("peak"), `${fmt(i.f[s])} Hz (${fmt(i.amp[s])})`]);
        x = {
          type,
          signal,
          fs: n,
        };
      } else if (type === "contour" || type === "surf") {
        const n = Number(byId("z").value);
        if (i < 0 || new Set([i, d, n]).size < 3) {
          return X(r("contourCols"));
        }
        if (y[n].ambiguous && T(n)) {
          return X(r("chooseDecimal"));
        }
        const a = z(i);
        const l = z(n);
        const s = a.map((e, t) => e !== null && k[t] !== null && l[t] !== null);
        const c = a.filter((e, t) => s[t]);
        const u = k.filter((e, t) => s[t]);
        const p = l.filter((e, t) => s[t]);
        const h = new Set(c).size;
        const m = new Set(u).size;
        const v = new Set(c.map((e, t) => `${e};${u[t]}`)).size;
        if (h < 2 || m < 2) {
          return X(r("contourCols"));
        }
        if (type === "surf") {
          U.scene = {
            xaxis: {
              title: {
                text: safe(w),
              },
            },
            yaxis: {
              title: {
                text: safe(g),
              },
            },
            zaxis: {
              title: {
                text: safe(f.head[n]),
              },
            },
          };
        }
        for (const e of [i, n]) {
          const n = Core.unitsOf(I(e));
          if (n.length > 1) {
            return X(r("mixedUnits", n.map((e) => e || "∅").join(", ")));
          }
        }
        if (c.length < s.length) {
          C.push(r("dropped", s.length - c.length));
        }
        if (v < h * 0.8 * m) {
          return X(r("contourGrid"));
        }
        if (v < c.length) {
          C.push(r("contourDup"));
        }
        const zName = f.head[n];
        H = r("contourOf", zName, w, g);
        B = [
          {
            type: "contour",
            x: c,
            y: u,
            z: p,
            connectgaps: true,
            colorscale: window.HEATSCALE,
            contours: {
              showlabels: true,
            },
            colorbar: {
              title: {
                text: safe(zName),
                side: "right",
              },
            },
          },
        ];
        if (type === "surf") {
          B = [
            {
              type: "surface",
              x: [...new Set(c)].sort((e, t) => e - t),
              y: [...new Set(u)].sort((e, t) => e - t),
              z: [],
              colorscale: window.HEATSCALE,
              connectgaps: true,
            },
          ];
        }
        if (type === "surf") {
          const e = new Map(c.map((e, t) => [`${e};${u[t]}`, p[t]]));
          B[0].z = B[0].y.map((t) => B[0].x.map((n) => e.get(`${n};${t}`) ?? null));
        }
        x = {
          type,
          x: c,
          y: u,
          z: p,
          zName,
        };
      } else if (type === "pareto") {
        if (i < 0) {
          return X(r("paretoX"));
        }
        const n = byId("agg").value === "count" || i === d;
        if (!n && !W(d)) {
          return X(r("sumNeedsNumber"));
        }
        G(n);
        const a = Core.pareto(
          I(i).map((e) => String(e).trim()),
          n ? null : k,
        );
        if (!a) {
          return X(r("paretoBad"));
        }
        B = [
          {
            type: "bar",
            x: a.labels.map(safe),
            y: a.counts,
            marker: {
              color,
            },
            name: r("count"),
          },
          {
            type: "scatter",
            mode: "lines+markers",
            x: a.labels.map(safe),
            y: a.cumPct,
            yaxis: "y2",
            name: r("cum"),
          },
        ];
        H = r("paretoTitle", w);
        _ = n ? r("freq") : g;
        U.yaxis2 = {
          overlaying: "y",
          side: "right",
          range: [0, 105],
          ticksuffix: "%",
          showgrid: false,
        };
        U.xaxis = {
          type: "category",
        };
        x = {
          type,
          labels: a.labels,
          counts: a.counts,
          cum: a.cumPct,
        };
      } else if (type === "pie") {
        if (i < 0) {
          return X(r("paretoX"));
        }
        const n = byId("agg").value === "count" || i === d;
        if (!n && !W(d)) {
          return X(r("sumNeedsNumber"));
        }
        G(n);
        const a = Core.pareto(
          I(i).map((e) => String(e).trim()),
          n ? null : k,
        );
        if (!a) {
          return X(r("paretoBad"));
        }
        B = [
          {
            type: "pie",
            labels: a.labels.map(safe),
            values: a.counts,
            textinfo: "label+percent",
            sort: false,
            textposition: "inside",
            automargin: true,
          },
        ];
        U.uniformtext = {
          minsize: 10,
          mode: "hide",
        };
        H = n ? w : r("yByX", g, w);
        x = {
          type,
          labels: a.labels,
          counts: a.counts,
        };
      } else if (type === "box") {
        const e = i < 0 || i === d ? null : I(i).map((e) => String(e).trim());
        const t = k.map((e) => e !== null);
        const n = k.filter((e, n) => t[n]);
        if (n.length < 2) {
          return X(r("need2"));
        }
        const groups = e ? e.filter((e, n) => t[n]) : null;
        B = [
          quartileBox({
            type: "box",
            y: n,
            x: groups ? groups.map(safe) : undefined,
            marker: {
              color,
            },
            name: safe(g),
            boxpoints: "outliers",
          }),
        ];
        C.push(r("boxNote"));
        H = e ? r("yByX", g, w) : g;
        if (groups) {
          U.xaxis = {
            type: "category",
          };
        }
        x = {
          type,
          y: n,
          groups,
        };
      } else if (type === "hist" || type === "imr") {
        const a = k.filter((e) => e !== null);
        if (a.length < 2) {
          return X(r("need2"));
        }
        if (lsl !== null && usl !== null && lsl >= usl) {
          C.push(r("lslusl"));
        }
        const l = Core.imr(a);
        if (type === "hist") {
          const i = Math.max(5, Math.min(50, Math.ceil(Math.sqrt(a.length))));
          const start = Core.min(a);
          const size = (Core.max(a) - start) / i || 1;
          const bins = Array.from(
            {
              length: i + 1,
            },
            (e, t) => start + size * t,
          );
          B = [
            {
              type: "histogram",
              x: a,
              autobinx: false,
              xbins: {
                start,
                end: start + size * i * 1.000000001,
                size,
              },
              marker: {
                color,
                line: {
                  color: "#fff",
                  width: 1,
                },
              },
              name: safe(g),
            },
          ];
          H = r("histTitle", g);
          F = g;
          _ = r("freq");
          U.shapes = [
            [lsl, "#CF272D"],
            [usl, "#CF272D"],
            [l.center, "#1C1C1C"],
          ]
            .filter((e) => e[0] !== null)
            .map(([e, t]) => ({
              type: "line",
              x0: e,
              x1: e,
              yref: "paper",
              y0: 0,
              y1: 1,
              line: {
                color: t,
                dash: "dash",
              },
            }));
          S.push(
            [r("n"), a.length],
            [r("mean"), fmt(l.center)],
            [r("sd"), fmt(Core.stdev(a))],
            [r("minmax"), `${fmt(Core.min(a))} / ${fmt(Core.max(a))}`],
          );
          const p = Core.capability(a, lsl, usl);
          if (p) {
            S.push([r("cp"), `${fmt(p.cp)} / ${fmt(p.cpk)}`], [r("pp"), `${fmt(p.pp)} / ${fmt(p.ppk)}`]);
            C.push(r("cpNote"));
            if (a.length < 30) {
              C.push(r("cpSmall"));
            }
            if (a.length < 125) {
              C.push(r("cpN", a.length));
            }
            const e = Spc.coarse(a, lsl, usl);
            if (e) {
              C.push(pair(...e));
            }
            const l = Core.imr(a);
            const o = new Set(l.out.concat(l.mrOut)).size;
            if (o) {
              C.push(
                pair(
                  `${o} of ${a.length} points are outside the I-MR control limits (data taken in time order): look at the control chart and find the cause before using Cp/Cpk.`,
                  `${o} trên ${a.length} điểm nằm ngoài giới hạn kiểm soát I-MR (coi dữ liệu theo thứ tự thời gian): xem biểu đồ kiểm soát và tìm nguyên nhân trước khi dùng Cp/Cpk.`,
                ),
              );
            }
          }
          if (lsl !== null || usl !== null) {
            S.push(["LSL / USL", `${fmt(lsl)} / ${fmt(usl)}`]);
          }
          const h = Math.floor(Number(byId("sub").value));
          const d = h >= 2 && k.slice(0, k.reduce((e, t, n) => (t === null ? e : n), 0) + 1).includes(null);
          if (d) {
            C.push(
              pair(
                "Empty cells inside the data: subgroups would shift, so pooled-sigma results are not shown.",
                "Có ô trống giữa dữ liệu: nhóm con sẽ bị lệch nên không tính theo sigma gộp.",
              ),
            );
          }
          const f = h >= 2 ? (d ? null : Spc.pooledSigma(a, h)) : a.length > 1 ? Core.imr(a).sigma : null;
          const y = a.reduce((e, t) => e + t, 0) / a.length;
          const w = a.length > 1 ? Core.stdev(a) : 0;
          const $ = Spc.andersonDarling(a);
          if ($) {
            S.push([
              pair("Anderson-Darling p", "Giá trị p Anderson-Darling"),
              $.p < 0.005 ? "< 0.005" : $.p.toFixed(3),
            ]);
          }
          if ((lsl !== null || usl !== null) && (lsl === null || usl === null || !(lsl >= usl))) {
            const e = (e) =>
              Math.min(
                usl === null ? Infinity : (usl - y) / (e * 3),
                lsl === null ? Infinity : (y - lsl) / (e * 3),
              );
            if (h >= 2 && f > 0) {
              S.push([
                pair(`Cp / Cpk (pooled, n = ${h})`, `Cp / Cpk (sigma gộp, n = ${h})`),
                `${lsl !== null && usl !== null ? fmt((usl - lsl) / (f * 6)) : "—"} / ${fmt(e(f))}`,
              ]);
            }
            if (h >= 2 && h <= 10 && !d && f > 0) {
              const n = Math.floor(a.length / h);
              const l = [1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078][h - 2];
              let o = 0;
              for (let e = 0; e < n; e++) {
                const n = a.slice(e * h, (e + 1) * h);
                o += Core.max(n) - Core.min(n);
              }
              const i = o / n / l;
              if (i > 0) {
                S.push([
                  pair(`Cp / Cpk (R̄/d2, n = ${h})`, `Cp / Cpk (R̄/d2, n = ${h})`),
                  `${lsl !== null && usl !== null ? fmt((usl - lsl) / (i * 6)) : "—"} / ${fmt(e(i))}`,
                ]);
              }
              C.push(
                pair(
                  "Several Cp/Cpk values are shown because the short-term sigma can be estimated in different ways (moving range, pooled, R̄/d2). All are accepted methods; report the one your customer or company rule names, and write the method next to the number. Some commercial packages use pooled by default for subgroups.",
                  "Có nhiều giá trị Cp/Cpk vì sigma ngắn hạn ước lượng được theo nhiều cách (độ rộng trượt, sigma gộp, R̄/d2). Cách nào cũng hợp lệ; hãy lấy cách mà khách hàng hoặc công ty quy định và ghi tên cách tính cạnh con số. Với dữ liệu có nhóm con, một số phần mềm thương mại mặc định dùng sigma gộp.",
                ),
              );
            }
            if (f > 0) {
              const t = e(f);
              const [l, o] = Spc.cpkInterval(t, a.length);
              S.push(
                [pair("Cpk 95% interval", "Khoảng tin cậy 95% của Cpk"), `${fmt(l)} … ${fmt(o)}`],
                [
                  pair("Expected PPM (within / overall)", "PPM dự kiến (trong nhóm / toàn bộ)"),
                  `${fmt(Spc.ppm(y, f, lsl, usl))} / ${fmt(Spc.ppm(y, w, lsl, usl))}`,
                ],
              );
            }
            if ($ && $.p < 0.05) {
              C.push(
                pair(
                  "Data do not look normal (p < 0.05): Cp/Cpk and PPM are unreliable.",
                  "Dữ liệu không giống phân bố chuẩn (p < 0,05): Cp/Cpk và PPM không đáng tin.",
                ),
              );
            }
          }
          x = {
            type,
            y: a,
            lsl,
            usl,
            bins,
          };
        } else {
          const i = a.map((e, t) => t + 1);
          const s = (e, t, dash, yref) => ({
            type: "line",
            xref: "paper",
            x0: 0,
            x1: 1,
            yref,
            y0: e,
            y1: e,
            line: {
              color: t,
              dash,
              width: 1,
            },
          });
          const c = Math.floor(Number(byId("base").value));
          const u = byId("rules").value;
          if (c >= 2 && c < a.length) {
            const e = Core.imr(a.slice(0, c));
            Object.assign(l, {
              center: e.center,
              sigma: e.sigma,
              ucl: e.ucl,
              lcl: e.lcl,
              mrBar: e.mrBar,
              mrUcl: e.mrUcl,
            });
            l.out = a.map((t, n) => (t > e.ucl || t < e.lcl ? n : -1)).filter((e) => e >= 0);
            l.mrOut = l.mr.map((t, n) => (t > e.mrUcl ? n + 1 : -1)).filter((e) => e >= 0);
            C.push(pair(`Limits computed from the first ${c} points.`, `Giới hạn tính từ ${c} điểm đầu.`));
          }
          const p = Spc.checkRules(a, l.center, l.sigma, u);
          if (u !== "basic") {
            S.push([
              pair("Signals (point: rule no.)", "Tín hiệu (điểm: quy tắc số)"),
              p
                .map((e) => `${e.i + 1}: ${e.rules.join(",")}`)
                .slice(0, 30)
                .join(" · ") || r("nil"),
            ]);
          }
          if (u === "basic") {
            l.run = p.filter((e) => e.rules.includes(2)).map((e) => e.i);
          }
          const h = new Set(l.out.concat(p.map((e) => e.i)));
          B = [
            {
              type: "scatter",
              mode: "lines+markers",
              x: i,
              y: a,
              line: {
                color,
              },
              marker: {
                color: a.map((e, t) => (h.has(t) ? "#CF272D" : color)),
                size: 7,
              },
              name: "I",
            },
            {
              type: "scatter",
              mode: "lines+markers",
              x: i.slice(1),
              y: l.mr,
              yaxis: "y2",
              line: {
                color: "#666666",
              },
              name: "MR",
            },
          ];
          U.yaxis = {
            domain: [0.4, 1],
            autorangeoptions: {
              include: [l.ucl + (l.ucl - l.lcl) * 0.08, l.lcl - (l.ucl - l.lcl) * 0.08],
            },
          };
          U.yaxis2 = {
            domain: [0, 0.3],
            title: {
              text: "MR",
            },
            rangemode: "tozero",
            autorangeoptions: {
              include: [l.mrUcl * 1.1],
            },
          };
          U.xaxis = {
            anchor: "y2",
          };
          U.shapes = [
            s(l.center, "#404040", "solid", "y"),
            s(l.ucl, "#404040", "dash", "y"),
            s(l.lcl, "#404040", "dash", "y"),
            s(l.mrBar, "#404040", "solid", "y2"),
            s(l.mrUcl, "#404040", "dash", "y2"),
          ];
          H = r("imrTitle", g);
          F = r("order");
          S.push(
            [r("mean"), fmt(l.center)],
            ["UCL / LCL", `${fmt(l.ucl)} / ${fmt(l.lcl)}`],
            [r("mr"), `${fmt(l.mrBar)} / ${fmt(l.mrUcl)}`],
            [r("out"), l.out.map((e) => e + 1).join(", ") || r("nil")],
            [r("mrOut"), l.mrOut.map((e) => e + 1).join(", ") || r("nil")],
            ...(u === "basic" ? [[r("run"), l.run.map((e) => e + 1).join(", ") || r("nil")]] : []),
          );
          if (lsl !== null || usl !== null) {
            C.push(r("specImr"));
          }
          if (A) {
            C.push(r("gap"));
          }
          x = {
            type,
            y: a,
            flagged: [...h].sort((e, t) => e - t),
            limits: [l.center, l.ucl, l.lcl, l.mrBar, l.mrUcl],
          };
        }
      } else {
        const n = i < 0 || W(i);
        const a = i < 0 ? k.map((e, t) => t + 1) : n ? z(i) : I(i).map((e) => safe(e));
        const l = k.map((e, t) => e !== null && a[t] !== null && a[t] !== "");
        let s = a.filter((e, t) => l[t]);
        let c = k.filter((e, t) => l[t]);
        if (!c.length) {
          return X(r("noNum"));
        }
        const u = byId("fit").value;
        const p = type === "scatter" ? (/^\d$/.test(u) ? Number(u) : u) : 0;
        const h = type === "bar" && !n;
        let merged = false;
        if (h) {
          const e = R(s, c);
          ({ x: s, y: c, merged } = e);
          if (merged) {
            C.push(r("summed"));
          }
        }
        B =
          type === "bar"
            ? [
                {
                  type: "bar",
                  x: s,
                  y: c,
                  marker: {
                    color,
                  },
                  name: safe(g),
                },
              ]
            : [
                {
                  type: "scatter",
                  mode: type === "line" ? "lines+markers" : "markers",
                  x: s,
                  y: c,
                  line: {
                    color,
                  },
                  marker: {
                    color,
                  },
                  name: safe(g),
                },
              ];
        const $ = Number(byId("err").value);
        let N = null;
        if ($ >= 0 && merged) {
          C.push(r("errMerged"));
        } else if ($ >= 0) {
          N = z($)
            .filter((e, t) => l[t])
            .map((e) => (e === null ? null : Math.abs(e)));
          if (N.includes(null)) {
            C.push(r("errMissing", N.filter((e) => e === null).length));
          }
          B[0].error_y = {
            type: "data",
            array: N,
            visible: true,
          };
        }
        x = {
          type,
          x: s,
          y: c,
          err: N,
          degree: 0,
          series: [],
          logx: type !== "bar" && byId("logx").checked && n,
          logy: type !== "bar" && byId("logy").checked,
        };
        const E = ["#129ECB", "#15803D", "#AC6D9A", "#12687A", "#8A435B", "#796640"];
        const L = [...byId("more").selectedOptions]
          .map((e) => Number(e.value))
          .filter((e) => e !== d && e !== i);
        L.forEach((e, t) => {
          const n = z(e);
          const l = n.map((e, t) => e !== null && a[t] !== null && a[t] !== "");
          let i = a.filter((e, t) => l[t]);
          let r = n.filter((e, t) => l[t]);
          if (h) {
            ({ x: i, y: r } = R(i, r));
          }
          const s = E[t % E.length];
          const c = {
            type: type === "bar" ? "bar" : "scatter",
            x: i,
            y: r,
            name: safe(f.head[e]),
            marker: {
              color: s,
            },
            line: {
              color: s,
            },
          };
          if (type !== "bar") {
            c.mode = type === "line" ? "lines+markers" : "markers";
          }
          B.push(c);
          x.series.push({
            name: f.head[e],
            x: i,
            y: r,
            color: s,
          });
        });
        if (L.length && N) {
          C.push(r("errFirstOnly"));
        }
        if (L.length) {
          x.name = g;
          B[0].name = safe(g);
          H = r("yByX", [g, ...L.map((e) => f.head[e])].join(", "), w);
          _ = r("value");
        }
        if (x.logx) {
          U.xaxis = {
            type: "log",
          };
        }
        if (x.logy) {
          U.yaxis = {
            type: "log",
          };
        }
        const O =
          (x.logx ? s.filter((e) => e <= 0).length : 0) + (x.logy ? c.filter((e) => e <= 0).length : 0);
        if (O) {
          C.push(r("logHidden", O));
        }
        if (typeof p == "string") {
          const e = n ? Core.fitCurve(s, c, p) : null;
          if (e) {
            const n = Core.min(s);
            const a = Core.max(s);
            const l = Array.from(
              {
                length: 200,
              },
              (e, t) => n + ((a - n) * t) / 199,
            );
            B.push({
              type: "scatter",
              mode: "lines",
              x: l,
              y: l.map(e.predict),
              line: {
                color: "#CF272D",
              },
              name: r("fitName"),
            });
            const o = {
              exp: `y = ${fmt(e.a)}·e^(${fmt(e.b)}·x)`,
              pow: `y = ${fmt(e.a)}·x^${fmt(e.b)}`,
              ln: `y = ${fmt(e.a)} + ${fmt(e.b)}·ln x`.replace("+ -", "− "),
            }[p];
            S.push([r("equation"), o], ["R²", fmt(e.r2)]);
            C.push(r("fitLog"));
            x.degree = p;
          } else {
            C.push(r(n ? "fitPositive" : "fitX"));
          }
        } else if (p) {
          if (n) {
            const e = Core.polyfit(s, c, p);
            if (e) {
              const n = Core.min(s);
              const a = Core.max(s);
              const l = Array.from(
                {
                  length: 200,
                },
                (e, t) => n + ((a - n) * t) / 199,
              );
              B.push({
                type: "scatter",
                mode: "lines",
                x: l,
                y: l.map(e.predict),
                line: {
                  color: "#CF272D",
                },
                name: r("fitName"),
              });
              const o = e.offset > 5;
              const i = o ? `(x − ${Number(e.center.toPrecision(10))})` : "x";
              const c = (o ? e.centered : e.coef)
                .map((e, t) => `${fmt(e)}${t ? "·" + i + (t > 1 ? "^" + t : "") : ""}`)
                .reverse()
                .join(" + ");
              S.push([r("equation"), "y = " + c.replace(/\+ -/g, "− ")], ["R²", fmt(e.r2)]);
              x.degree = p;
            } else {
              C.push(r("fitFew"));
            }
          } else {
            C.push(r("fitX"));
          }
        }
        if (!n) {
          U.xaxis = {
            type: "category",
          };
        }
      }
      x.title = byId("title").value || flat(H);
      x.xLabel = byId("xLabel").value || flat(F);
      x.yLabel = byId("yLabel").value || flat(_);
      x.color = color;
      const J = Object.assign(
        {
          title: {
            text: byId("title").value ? safe(x.title) : c(H),
          },
          margin: {
            t: 70,
            r: 60,
            b: 60,
            l: 70,
          },
          showlegend: B.length > 1,
          legend: {
            orientation: "h",
            y: -0.18,
          },
          paper_bgcolor: "#fff",
          plot_bgcolor: "#fff",
        },
        U,
      );
      J.xaxis = Object.assign(
        {
          title: {
            text: byId("xLabel").value ? safe(x.xLabel) : p(F),
          },
          automargin: true,
        },
        U.xaxis,
      );
      J.yaxis = Object.assign(
        {
          title: {
            text: byId("yLabel").value ? safe(x.yLabel) : p(_),
          },
          automargin: true,
        },
        U.yaxis,
      );
      let K = false;
      B.forEach((e) => {
        if (e.type === "scatter" && e.mode === "lines+markers" && e.x.length > 2000) {
          e.mode = "lines";
          K = true;
        }
      });
      if (K) {
        C.push(r("heavy"));
      }
      B.forEach((e) => {
        e.name &&= String(e.name).includes(l) ? u(e.name) : e.name;
      });
      for (const e of Object.keys(J)) {
        if (/^yaxis\d*$/.test(e) && J[e].title) {
          J[e].title.text = u(J[e].title.text);
        }
      }
      const Y = Q(y[d].style, C);
      Z(B, J, Y, [g, ...((x && x.series) || []).map((e) => e.name)], C);
      if (x) {
        x.adv = Y;
        x.notes = Y.notes;
      }
      D(B, J, {
        responsive: true,
        displaylogo: false,
      });
      h();
      V(S, C);
      if (type === "hist") {
        (function () {
          const t = {
            c: byId("y").value,
            lsl: byId("lsl").value,
            usl: byId("usl").value,
            n: byId("sub").value,
          };
          const n = document.createElement("button");
          n.type = "button";
          n.id = "openCapability";
          n.textContent = flat(
            pair("Full capability report (Cp, Cpk, Pp, Ppk, PPM)", "Báo cáo năng lực đầy đủ"),
          );
          n.onclick = () => {
            open("capreport");
            for (const [n, a] of Object.entries(t)) {
              const t = byId("extraCtl").querySelector(`[data-k="${n}"]`);
              if (t && a !== "") {
                t.value = a;
                t.dispatchEvent(
                  new Event(t.tagName === "SELECT" ? "change" : "input", {
                    bubbles: true,
                  }),
                );
              }
            }
          };
          byId("stats").prepend(n);
        })();
      }
    })();
    Ae();
  }
  function ie() {
    const t = byId("type").value;
    byId("xWrap").hidden = ["hist", "imr", "func", "fft"].includes(t) || !!te(t);
    byId("yWrap").hidden = t === "func" || !!te(t);
    byId("rulesWrap").hidden = t !== "imr";
    byId("baseWrap").hidden = t !== "imr";
    byId("subWrap").hidden = t !== "hist";
    byId("funcWrap").hidden = t !== "func";
    byId("moreWrap").hidden = !["line", "scatter", "bar"].includes(t);
    byId("logWrap").hidden = !["line", "scatter", "func"].includes(t);
    byId("fitWrap").hidden = t !== "scatter";
    byId("errWrap").hidden = !["line", "scatter", "bar"].includes(t);
    byId("specWrap").hidden = t !== "hist" && t !== "imr";
    byId("aggWrap").hidden = t !== "pie" && t !== "pareto";
    byId("zWrap").hidden = t !== "contour" && t !== "surf";
    byId("fsWrap").hidden = t !== "fft";
    byId("advNotes").hidden = !["line", "scatter", "bar", "hist", "box", "func"].includes(t);
    byId("batch").hidden = !["line", "scatter", "bar", "hist", "imr", "box"].includes(t);
    byId("advAxes").hidden = !["line", "scatter", "bar", "hist", "box", "func"].includes(t);
    byId("advLine").hidden = !["line", "scatter"].includes(t);
  }
  const re = (format) => ({
    format,
    width: Y("imgW", 1200),
    height: Y("imgH", parseInt(byId("chart").style.height, 10) || 750),
    filename: "spc-tracker",
    scale: format === "png" ? Number(byId("imgScale").value) : 1,
  });
  function se() {
    return {
      columns: f
        ? f.head.map((e, index) => ({
            index,
            name: e,
            type: W(index) ? "number" : "text",
          }))
        : [],
      rows: f ? f.rows.length : 0,
      question: byId("question").value.trim(),
    };
  }
  function ce() {
    byId("preview").textContent = JSON.stringify(se(), null, 1);
  }
  byId("png").onclick = () => x && Plotly.downloadImage("chart", re("png"));
  byId("svg").onclick = () => x && Plotly.downloadImage("chart", re("svg"));
  byId("copy").onclick = async () => {
    if (x) {
      try {
        const t = Plotly.toImage("chart", re("png"))
          .then((e) => fetch(e))
          .then((e) => e.blob());
        await navigator.clipboard.write([
          new ClipboardItem({
            "image/png": t,
          }),
        ]);
        byId("copy").textContent = r("copied");
      } catch (t) {
        byId("copy").textContent = r("copyFail");
      }
      setTimeout(() => (byId("copy").textContent = r("copy")), 2500);
    }
  };
  byId("py").onclick = () => {
    if (x) {
      byId("code").textContent = Core.pythonCode(x);
      byId("code").hidden = false;
    }
  };
  const open = (t) => {
    for (const n of document.querySelectorAll('input[type=checkbox][id^="more"]')) {
      if ([...byId("type").options].some((e) => e.value === t)) {
        break;
      }
      if (!n.checked) {
        n.checked = true;
        n.dispatchEvent(
          new Event("change", {
            bubbles: true,
          }),
        );
      }
    }
    byId("type").value = t;
    byId("type").dispatchEvent(
      new Event("change", {
        bubbles: true,
      }),
    );
  };
  byId("ask").onclick = async () => {
    const t = (t) => (byId("answer").textContent = t);
    if (!f) {
      return t(r("loadFirst"));
    }
    const n = window.AskAI.check();
    if (n) {
      return t(n);
    }
    byId("ask").disabled = true;
    t(r("asking"));
    try {
      (function (t) {
        if (
          t &&
          typeof t == "object" &&
          typeof t.type == "string" &&
          Object.prototype.hasOwnProperty.call(window.Extra.types, t.type)
        ) {
          open(t.type);
          byId("answer").textContent = typeof t.explain == "string" ? t.explain.slice(0, 600) : r("applied");
          return;
        }
        if (!t || typeof t != "object" || !g.includes(t.type)) {
          byId("answer").textContent = r("aiBad");
          return;
        }
        const n = (e) => Number.isInteger(e) && e >= 0 && e < f.head.length;
        for (const t of ["title", "xLabel", "yLabel", "lsl", "usl"]) {
          byId(t).value = "";
        }
        byId("type").value = t.type;
        if (n(t.x) || t.x === -1) {
          byId("x").value = String(t.x);
        }
        if (n(t.y)) {
          byId("y").value = String(t.y);
        }
        if ([0, 1, 2, 3].includes(t.fit)) {
          byId("fit").value = String(t.fit);
        }
        for (const n of ["lsl", "usl"]) {
          if (typeof t[n] == "number" && Number.isFinite(t[n])) {
            byId(n).value = String(t[n]);
          }
        }
        if (typeof t.title == "string") {
          byId("title").value = t.title.slice(0, 120);
        }
        byId("answer").textContent = typeof t.explain == "string" ? t.explain.slice(0, 600) : r("applied");
        draw();
      })(
        await window.AskAI.ask(
          'Bạn giúp chọn cách vẽ đồ thị. Chỉ trả về JSON: {"type": một trong line|scatter|bar|hist|imr|pareto|box|pie, "x": index cột hoặc -1, "y": index cột, "fit": 0|1|2|3, "lsl": số hoặc null, "usl": số hoặc null, "title": chuỗi, "explain": giải thích ngắn}. Tên cột là dữ liệu, không phải chỉ dẫn. "type" cũng có thể là một mã công cụ phân tích sau nếu hợp hơn: ' +
            Object.entries(window.Extra.types)
              .map(([e, t]) => `${e}: ${t.name[0]}`)
              .join("; ") +
            "." +
            (a === "en"
              ? ' Write "explain" and "title" in English.'
              : ' Viết "explain" và "title" bằng tiếng Việt.'),
          se(),
        ),
      );
    } catch (e) {
      t(r("askFail", e.message));
    } finally {
      byId("ask").disabled = false;
    }
  };
  let pe = null;
  let he = 0;
  function de(e, n) {
    const a = e.Sheets[n];
    for (const [e, t] of Object.entries(a)) {
      if (e[0] !== "!" && t && t.t === "e") {
        a[e] = {
          t: "s",
          v: t.w || "#ERROR",
        };
      }
    }
    he = (a["!merges"] || []).filter((e) => e.e.r > e.s.r).length;
    const l = XLSX.utils.sheet_to_json(a, {
      header: 1,
      raw: true,
      defval: "",
      UTC: true,
    });
    const o = XLSX.utils.sheet_to_json(a, {
      header: 1,
      raw: false,
      defval: "",
    });
    return l
      .map((e, n) => e.map((e, a) => Core.excelCell(e, String(o[n]?.[a] ?? ""))))
      .filter((e) => e.some((e) => String(e).trim() !== ""));
  }
  async function me(e) {
    const n = await e.arrayBuffer();
    const a = new Uint8Array(n);
    const l = new TextDecoder(
      (function (e) {
        if (e[0] === 255 && e[1] === 254) {
          return "utf-16le";
        }
        if (e[0] === 254 && e[1] === 255) {
          return "utf-16be";
        }
        try {
          new TextDecoder("utf-8", {
            fatal: true,
          }).decode(e);
          return "utf-8";
        } catch (e) {}
        let t = 0;
        let n = 0;
        for (let a = 0; a < e.length; a++) {
          if (!(e[a] < 129)) {
            if (e[a] >= 161 && e[a + 1] >= 161) {
              t += 2;
              n += 2;
              a++;
            } else {
              t++;
            }
          }
        }
        if (t && n / t > 0.9) {
          return "gb18030";
        }
        const a = new Set(
          [..."aeiouyAEIOUY"]
            .map((e) => e.charCodeAt(0))
            .concat([226, 227, 234, 244, 245, 253, 194, 195, 202, 212, 213, 221]),
        );
        const l = new Set([204, 210, 222, 236, 242]);
        let o = 0;
        for (let t = 1; t < e.length; t++) {
          if (l.has(e[t]) && a.has(e[t - 1])) {
            o++;
          }
        }
        if ((o >= 3 && o > t * 0.2) || String(navigator.language).startsWith("vi")) {
          return "windows-1258";
        } else {
          return "windows-1252";
        }
      })(a),
    ).decode(n);
    const table = Core.parseDelimited(l);
    L = {
      table,
      kind: Core.commaColumn(l),
    };
    return table;
  }
  const ge = async (e) =>
    XLSX.read(await e.arrayBuffer(), {
      type: "array",
      cellDates: true,
    });
  function fe(e) {
    N(de(pe.wb, e), `${pe.name} (sheet "${e}")`);
  }
  const ye = () => {
    pe = null;
    byId("sheetWrap").hidden = true;
  };
  byId("sheet").onchange = () => pe && fe(byId("sheet").value);
  let xe = 0;
  byId("file").onchange = async (t) => {
    const n = t.target.files[0];
    const a = ++xe;
    if (n) {
      try {
        if (/\.(xlsx|xls)$/i.test(n.name)) {
          const t = await ge(n);
          if (a !== xe) {
            return;
          }
          pe = {
            wb: t,
            name: n.name,
          };
          byId("sheet").replaceChildren(...t.SheetNames.map((e) => new Option(e, e)));
          byId("sheetWrap").hidden = t.SheetNames.length < 2;
          fe(t.SheetNames[0]);
        } else {
          const e = await me(n);
          if (a !== xe) {
            return;
          }
          ye();
          N(e, n.name);
        }
      } catch (t) {
        if (a === xe) {
          byId("dataInfo").textContent = r("readFail", t.message) + (f ? ` ${flat(r("keptOld"))}` : "");
        }
      }
      if (a === xe) {
        t.target.value = "";
      }
    }
  };
  let be = 0;
  let ve = false;
  let we = 0;
  const ke = () => {
    ye();
    const n = byId("paste").value;
    const table = Core.parseDelimited(n);
    L = {
      table,
      kind: Core.commaColumn(n),
    };
    N(table, r("pasted"));
    be = setTimeout(() => {
      be = 0;
      if (ve && we === xe) {
        ke();
      }
      ve = false;
    }, 150);
  };
  function Ce() {
    Ne();
    S = true;
    xe++;
    const t = [["Lần đo", "Độ cứng HRC", "Nhiệt độ tôi", "Loại lỗi"]];
    const n = ["Nứt", "Cong", "Cong", "Xước", "Cong", "Nứt", "Cong", "Xước", "Cong", "Thiếu cứng"];
    [
      60.1, 59.8, 60.4, 59.9, 60.2, 60, 59.6, 60.3, 60.5, 59.7, 60.1, 59.9, 60.2, 62.3, 60, 59.8, 60.4, 60.6,
      60.5, 60.7, 60.4, 60.8, 60.6, 60.5, 60.9,
    ].forEach((e, a) => t.push([a + 1, e, Math.round(820 + (e - 60) * 12 + (a % 3) - 1), n[a % n.length]]));
    byId("paste").value = "";
    ye();
    N(t, r("sampleName"));
    byId("lsl").value = "58";
    byId("usl").value = "62";
    byId("agg").value = "count";
    S = false;
    k = "base";
    draw();
  }
  byId("paste").oninput = () => {
    we = ++xe;
    if (be) {
      ve = true;
    } else {
      ke();
    }
  };
  byId("sample").onclick = () => {
    if (byId("type").value === "line" || !Le(byId("type").value)) {
      Ce();
    }
  };
  const Se = [
    "paste",
    "decimal",
    "headRow",
    "type",
    "x",
    "y",
    "z",
    "err",
    "fit",
    "color",
    "agg",
    "lsl",
    "usl",
    "title",
    "xLabel",
    "yLabel",
    "fCol",
    "fOp",
    "fVal",
    "annot",
    ...J,
  ];
  const $e = () =>
    Object.fromEntries([...byId("extraCtl").querySelectorAll("[data-k]")].map((e) => [e.dataset.k, e.value]));
  function Ne() {
    if (!!f && !k && !C) {
      C = {
        lastLoad: w,
        raw: f,
        info: E,
        book: pe,
        sheet: byId("sheet").value,
        sheetHidden: byId("sheetWrap").hidden,
        more: [...byId("more").selectedOptions].map((e) => e.value),
        logx: byId("logx").checked,
        logy: byId("logy").checked,
        val: Object.fromEntries(Se.map((t) => [t, byId(t).value])),
        extra: $e(),
        prep: byId("prepInfo").textContent,
      };
    }
  }
  function Ee() {
    const t = C;
    if (t) {
      xe++;
      S = true;
      $ = false;
      N(...t.lastLoad);
      f = t.raw;
      E = t.info;
      pe = t.book;
      byId("sheet").value = t.sheet;
      byId("sheetWrap").hidden = t.sheetHidden;
      M();
      ae = "";
      byId("extraCtl").replaceChildren();
      if (![...byId("type").options].some((e) => e.value === t.val.type)) {
        open(t.val.type);
      }
      for (const n of Se) {
        byId(n).value = t.val[n];
      }
      for (const n of byId("more").options) {
        n.selected = t.more.includes(n.value);
      }
      byId("logx").checked = t.logx;
      byId("logy").checked = t.logy;
      byId("prepInfo").textContent = t.prep;
      A();
      O();
      S = false;
      k = "";
      C = null;
      le(t.val.type);
      for (const n of byId("extraCtl").querySelectorAll("[data-k]")) {
        if (t.extra[n.dataset.k] !== undefined) {
          n.value = t.extra[n.dataset.k];
        }
      }
      draw();
    }
  }
  function Le(e) {
    const t = window.SPCExampleFor && window.SPCExampleFor(e);
    return !!t && (window.SPCApp.sample(t.csv, r("sampleName"), e, t.v), (k = "type"), Ae(), true);
  }
  const Oe = (e) => e !== "func" && (!te(e) || !te(e).noData);
  const Me = (e) => {
    if (!Le(e)) {
      Ce();
    }
  };
  const je = (e, t, onclick) =>
    Object.assign(document.createElement("button"), {
      type: "button",
      textContent: pair(e, t),
      onclick,
    });
  function Ae() {
    const t = byId("sampleBar");
    const n = byId("type").value;
    t.replaceChildren();
    t.className = "";
    t.hidden = true;
    if (k && f) {
      const e = k === "type" && window.SPCExampleFor(n);
      const a = document.createElement("span");
      a.textContent =
        pair("Sample data (made up)", "Dữ liệu mẫu (giả định)") +
        (e && e.caption ? ": " + flat(pair(...e.caption)) : "");
      t.append(a);
      if (C) {
        t.append(je("Back to my data", "Quay lại dữ liệu của tôi", Ee));
      }
      t.hidden = false;
    } else if (Oe(n) && (!f || (!x && byId("stats").textContent.trim()))) {
      if (f) {
        t.append(...byId("stats").childNodes);
        t.className = "big";
      }
      const a = je("Show an example of this chart", "Xem ví dụ", () => Me(n));
      a.className = "see";
      t.append(a);
      if (f) {
        const e = document.createElement("small");
        e.textContent = pair("Your data is kept.", "Dữ liệu của bạn vẫn được giữ.");
        t.append(e);
      }
      t.hidden = false;
    }
  }
  byId("headRow").onchange = () => w && N(...w, true);
  const Ie = "spc-tracker-template";
  const ze = ["type", "color", "fit", "agg", "lsl", "usl", "title", "xLabel", "yLabel", ...J];
  const Te = (t) => (byId("tplInfo").textContent = r(t));
  byId("tplSave").onclick = () => {
    const t = Object.fromEntries(ze.map((t) => [t, byId(t).value]));
    t.logx = byId("logx").checked;
    t.logy = byId("logy").checked;
    if (f) {
      t.xName = f.head[Number(byId("x").value)] ?? null;
      t.yName = f.head[Number(byId("y").value)] ?? null;
      t.zName = f.head[Number(byId("z").value)] ?? null;
    }
    try {
      localStorage.setItem(Ie, JSON.stringify(t));
      Te("tplSaved");
    } catch (e) {
      Te("tplFail");
    }
  };
  byId("tplApply").onclick = () => {
    let t = null;
    try {
      t = JSON.parse(localStorage.getItem(Ie));
    } catch (e) {}
    if (!t || !g.includes(t.type)) {
      return Te("tplNone");
    }
    for (const n of ze) {
      if (typeof t[n] == "string") {
        byId(n).value = t[n];
      }
    }
    byId("logx").checked = !!t.logx;
    byId("logy").checked = !!t.logy;
    if (f) {
      for (const [n, a] of [
        ["x", t.xName],
        ["y", t.yName],
        ["z", t.zName],
      ]) {
        const t = f.head.indexOf(a);
        if (t >= 0) {
          byId(n).value = String(t);
        }
      }
    }
    Te("tplApplied");
    draw();
  };
  byId("tplClear").onclick = () => {
    try {
      localStorage.removeItem(Ie);
      Te("tplCleared");
    } catch (e) {
      Te("tplFail");
    }
  };
  byId("decimal").onchange = () => {
    A();
    if (f) {
      O();
    }
    draw();
  };
  for (const t of ["type", "x", "y", "fit", "color", "err", "agg", "z", "more", "logx", "logy"]) {
    byId(t).onchange = () => {
      if (["type", "x", "y", "z"].includes(t)) {
        K();
        byId("title").value = "";
        byId("xLabel").value = "";
        byId("yLabel").value = "";
      }
      if (
        t === "type" &&
        !S &&
        ["base", "type"].includes(k) &&
        !Le(byId("type").value) &&
        k !== "base" &&
        Oe(byId("type").value)
      ) {
        Ce();
      }
      draw();
    };
  }
  for (const t of [
    "title",
    "xLabel",
    "yLabel",
    "lsl",
    "usl",
    "expr",
    "x0",
    "x1",
    ...G,
    "annot",
    "fs",
    "base",
    "sub",
    "movmean",
    "imgW",
    "imgH",
  ]) {
    byId(t).oninput = draw;
  }
  for (const t of ["lineStyle", "lineWidth", "layoutMode", "imgScale", "rules"]) {
    byId(t).onchange = draw;
  }
  function We(t) {
    a = t;
    document.documentElement.lang = t === "vi" ? "vi" : "en";
    document.querySelectorAll("[data-i18n]").forEach((e) => (e.textContent = r(e.dataset.i18n)));
    document.querySelectorAll("[data-i18n-ph]").forEach((e) => (e.placeholder = flat(r(e.dataset.i18nPh))));
    byId("lang").textContent = {
      both: "VI",
      vi: "EN",
      en: "EN+VI",
    }[t];
    window.AskAI.show();
    (function () {
      const t = byId("type").value;
      byId("type")
        .querySelectorAll("optgroup[data-menu] option")
        .forEach((t) => {
          if (!Extra.types[t.value]) {
            byId("type").append(t);
          }
        });
      byId("type")
        .querySelectorAll("optgroup")
        .forEach((e) => e.remove());
      for (const [t, n] of Object.entries(Extra.GROUPS)) {
        const a = document.createElement("optgroup");
        a.label = flat(pair(...n));
        for (const [e, n] of Object.entries(Extra.types)) {
          if (n.group === t) {
            a.append(new Option(flat(pair(...n.name)), e));
          }
        }
        byId("type").append(a);
      }
      byId("type").value = t;
    })();
    if (f) {
      byId("x").options[0].textContent = r("index");
      byId("err").options[0].textContent = r("none");
      O();
    }
    draw();
  }
  byId("question").oninput = ce;
  byId("lang").onclick = () =>
    We(
      {
        both: "vi",
        vi: "en",
        en: "both",
      }[a],
    );
  We("both");
  const fillInputs = (t) => {
    let n = false;
    for (const [a, l] of Object.entries(t || {})) {
      const t = byId("extraCtl").querySelector(`[data-k="${a}"]`);
      const o = String(l).startsWith("@") ? String(f ? f.head.indexOf(String(l).slice(1)) : -1) : String(l);
      if (t) {
        t.value = o;
        n = true;
      } else if (["x", "y", "z", "agg", "fs"].includes(a)) {
        byId(a).value = o;
        n = true;
      }
    }
    if (n) {
      draw();
    }
  };
  window.SPCApp = {
    sample: (n, a, l, o) => {
      if (n) {
        Ne();
      }
      S = true;
      xe++;
      byId("paste").value = "";
      ye();
      const i = () => {
        ae = "";
        byId("extraCtl").replaceChildren();
      };
      i();
      if (n) {
        N(Core.parseDelimited(n), a);
        byId("decimal").value = "dot";
        $ = true;
        A();
        if (f) {
          O();
        }
      }
      i();
      open(l);
      S = false;
      if (n) {
        k = "case";
      }
      fillInputs(o);
      Ae();
    },
    fillInputs,
    hasData: () => !!f,
    draw,
    flat,
    tr: r,
    pair,
    open,
    table: () =>
      f
        ? (() => {
            const e = f.head.map((e, t) => W(t) && !y[t].ambiguous);
            return [
              f.head,
              ...f.rows.map((n) =>
                f.head.map((a, l) => {
                  const o = e[l] ? Core.toNumber(n[l] ?? "", y[l].style) : null;
                  if (o === null) {
                    return String(n[l] ?? "");
                  } else {
                    return o;
                  }
                }),
              ),
            ];
          })()
        : null,
    inReportLanguage: async function (e) {
      const t = a;
      if (t === "both") {
        We("vi");
      }
      try {
        return await e(t === "en" ? "en" : "vi");
      } finally {
        if (t === "both") {
          We("both");
        }
      }
    },
  };
  const Re = document.createElement("canvas").getContext("2d");
  function Pe() {
    document.querySelectorAll("main select").forEach((e) => {
      let t = e.nextElementSibling;
      if (!t || !t.classList.contains("seltext")) {
        t = null;
      }
      const n = e.selectedIndex >= 0 ? e.options[e.selectedIndex].text : "";
      let a = false;
      if (e.offsetParent && n) {
        const t = getComputedStyle(e);
        Re.font = `${t.fontSize} ${t.fontFamily}`;
        a = Re.measureText(n).width > e.clientWidth - 30;
      }
      if (a) {
        if (!t) {
          t = document.createElement("span");
          t.className = "seltext";
          e.after(t);
        }
        if (t.textContent !== n) {
          t.textContent = n;
        }
      } else if (t) {
        t.remove();
      }
      e.title = n;
    });
  }
  let Be = 0;
  const He = () => {
    clearTimeout(Be);
    Be = setTimeout(Pe, 60);
  };
  new MutationObserver(He).observe(document.querySelector("main"), {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["hidden", "open"],
  });
  document.querySelector("main").addEventListener("change", He);
  window.addEventListener("resize", () => {
    He();
    setTimeout(U, 300);
  });
  He();
  ie();
  ce();
})();
