/* Report with several charts, saved as HTML. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const addButton = byId("repAdd");
  const saveButton = byId("repSave");
  const clearButton = byId("repClear");
  const countBadge = byId("repCount");
  const reportItems = [];
  let isBusy = false;
  const updateReportCount = () => {
    countBadge.textContent = reportItems.length ? String(reportItems.length) : "";
    saveButton.disabled = clearButton.disabled = !reportItems.length;
    document.dispatchEvent(new Event("spc:report"));
  };
  addButton.onclick = async () => {
    const chartElement = byId("chart");
    if (!isBusy && chartElement.data && chartElement.data.length && !(reportItems.length >= 30)) {
      isBusy = true;
      try {
        await window.SPCApp.inReportLanguage(async (lang) => {
          const attachResult = window.SPCSources.attach(byId("stats").cloneNode(true));
          const source = byId("dataInfo").textContent;
          const title = (byId("type").selectedOptions[0] || {}).text || "Chart";
          let top = window.SPCApp.table();
          const match = reportItems.find(
            (reportItem) => JSON.stringify(reportItem.table) === JSON.stringify(top),
          );
          if (match) {
            top = match.table;
          }
          const image = await window.Plotly.toImage(chartElement, {
            format: "png",
            width: 900,
            height: chartElement.style.height
              ? Math.max(540, Math.round((chartElement._fullLayout && chartElement._fullLayout.height) || 0))
              : 600,
            scale: 2,
          });
          reportItems.push({
            image,
            stats: attachResult.innerHTML,
            source,
            title,
            /* for a screen reader: the name of the chart and its points out of limits */
            alt: chartElement.parentElement.getAttribute("aria-label").replace(/<[^>]*>/g, ""),
            lang,
            table: top,
          });
        });
      } finally {
        isBusy = false;
        updateReportCount();
      }
    }
  };
  clearButton.onclick = () => {
    reportItems.length = 0;
    updateReportCount();
  };
  saveButton.onclick = () => {
    const htmlDocument = document.implementation.createHTMLDocument("SPC Tracker report");
    const element = htmlDocument.createElement("meta");
    element.setAttribute("charset", "utf-8");
    /* charts all made in one of the added languages: the page is in that language too */
    const [{ lang }] = reportItems;
    const local = SPCLanguage.ADDED[lang] && reportItems.every((item) => item.lang === lang);
    htmlDocument.documentElement.lang = local ? SPCLanguage.ADDED[lang].tag : lang;
    const date = new Date().toLocaleDateString(local ? SPCLanguage.ADDED[lang].tag : "vi-VN");
    const styleElement = htmlDocument.createElement("style");
    styleElement.textContent = `body{font:14px/1.4 ${SPCLanguage.sans(lang)};margin:24px auto;max-width:1000px;color:#1C1C1C}section{break-inside:avoid;margin:0 0 32px}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #CFCFCF;padding:3px 8px}th{text-align:left}.vi{color:#666666;font-size:calc(1em - 3px)}.vi::before{content:" · "}.src{color:#666666;font-size:12px}`;
    /* a report holds text of the user: no script runs in it, whatever it says */
    const policy = htmlDocument.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content =
      "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
    htmlDocument.head.prepend(element, policy);
    htmlDocument.head.append(styleElement);
    const element2 = htmlDocument.createElement("h1");
    element2.textContent = `SPC Tracker · ${local ? SPCLanguage.one(lang, "Analysis report") : "Báo cáo phân tích / Analysis report"} (${date})`;
    htmlDocument.body.append(element2);
    for (const reportItem of reportItems) {
      const element = htmlDocument.createElement("section");
      const element2 = htmlDocument.createElement("img");
      const container = htmlDocument.createElement("div");
      const paragraph = htmlDocument.createElement("p");
      element2.src = reportItem.image;
      element2.alt = reportItem.alt || reportItem.title;
      container.innerHTML = reportItem.stats;
      container.querySelectorAll("button, input, .fixPanel").forEach((fixPanel) => fixPanel.remove());
      const element3 = htmlDocument.createElement("h2");
      element3.textContent = reportItem.title;
      element.append(element3);
      paragraph.className = "src";
      paragraph.textContent = reportItem.source;
      element.append(element2, container, paragraph);
      htmlDocument.body.append(element);
    }
    const changes = window.SPCLog.table(htmlDocument);
    if (changes) {
      const element = htmlDocument.createElement("h2");
      element.textContent = window.SPCLog.title();
      htmlDocument.body.append(element, changes);
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["<!doctype html>", htmlDocument.documentElement.outerHTML], {
        type: "text/html",
      }),
    );
    link.download = "spc-tracker-bao-cao.html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  window.SPCReport = () => reportItems.slice();
  window.SPCReport.replace = (items) => {
    reportItems.splice(0, reportItems.length, ...items);
    updateReportCount();
  };
  window.SPCReport.drop = (index) => {
    reportItems.splice(index, 1);
    updateReportCount();
  };
  window.SPCReport.move = (index, step) => {
    const total = index + step;
    if (total >= 0 && total < reportItems.length) {
      reportItems.splice(total, 0, reportItems.splice(index, 1)[0]);
      updateReportCount();
    }
  };
  updateReportCount();
})();
