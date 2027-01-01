/* Report with several charts, saved as HTML. */
(function () {
  "use strict";

  const byId = (e) => document.getElementById(e);
  const t = byId("repAdd");
  const n = byId("repSave");
  const a = byId("repClear");
  const o = byId("repCount");
  const c = [];
  let r = false;
  const l = () => {
    o.textContent = c.length ? String(c.length) : "";
    n.disabled = a.disabled = !c.length;
  };
  t.onclick = async () => {
    const t = byId("chart");
    if (!r && t.data && t.data.length && !(c.length >= 30)) {
      r = true;
      try {
        await window.VeNhanh.inReportLanguage(async (lang) => {
          const a = window.VeNhanhNguon.attach(byId("stats").cloneNode(true));
          const source = byId("dataInfo").textContent;
          const title = (byId("type").selectedOptions[0] || {}).text || "Chart";
          let l = window.VeNhanh.table();
          const i = c.find((e) => JSON.stringify(e.table) === JSON.stringify(l));
          if (i) {
            l = i.table;
          }
          const image = await window.Plotly.toImage(t, {
            format: "png",
            width: 900,
            height: t.style.height
              ? Math.max(540, Math.round((t._fullLayout && t._fullLayout.height) || 0))
              : 600,
            scale: 2,
          });
          c.push({
            image,
            stats: a.innerHTML,
            source,
            title,
            lang,
            table: l,
          });
        });
      } finally {
        r = false;
        l();
      }
    }
  };
  a.onclick = () => {
    c.length = 0;
    l();
  };
  n.onclick = () => {
    const e = document.implementation.createHTMLDocument("SPC Tracker report");
    const t = e.createElement("meta");
    t.setAttribute("charset", "utf-8");
    const n = e.createElement("style");
    n.textContent =
      'body{font:14px/1.4 "Segoe UI",sans-serif;margin:24px auto;max-width:1000px;color:#1C1C1C}section{break-inside:avoid;margin:0 0 32px}img{max-width:100%}table{border-collapse:collapse}td{border:1px solid #CFCFCF;padding:3px 8px}.vi{color:#666666;font-size:calc(1em - 3px)}.vi::before{content:" · "}.src{color:#666666;font-size:12px}';
    e.head.prepend(t);
    e.head.append(n);
    const a = e.createElement("h1");
    a.textContent = `SPC Tracker · Báo cáo phân tích / Analysis report (${new Date().toLocaleDateString("vi-VN")})`;
    e.body.append(a);
    for (const t of c) {
      const n = e.createElement("section");
      const a = e.createElement("img");
      const o = e.createElement("div");
      const c = e.createElement("p");
      a.src = t.image;
      a.alt = "chart";
      o.innerHTML = t.stats;
      o.querySelectorAll("button, input, .fixPanel").forEach((e) => e.remove());
      const r = e.createElement("h2");
      r.textContent = t.title;
      n.append(r);
      c.className = "src";
      c.textContent = t.source;
      n.append(a, o, c);
      e.body.append(n);
    }
    const o = document.createElement("a");
    o.href = URL.createObjectURL(
      new Blob(["<!doctype html>", e.documentElement.outerHTML], {
        type: "text/html",
      }),
    );
    o.download = "spc-tracker-bao-cao.html";
    o.click();
    setTimeout(() => URL.revokeObjectURL(o.href), 1000);
  };
  window.VeNhanhReport = () => c.slice();
  window.VeNhanhReport.drop = (e) => {
    c.splice(e, 1);
    l();
  };
  window.VeNhanhReport.move = (e, t) => {
    const n = e + t;
    if (n >= 0 && n < c.length) {
      c.splice(n, 0, c.splice(e, 1)[0]);
      l();
    }
  };
  l();
})();
