/* SPC Tracker. Page shell: language switch, toolbar menus, stage title, licence dialog. */
(function () {
  "use strict";

  const byId = (e) => document.getElementById(e);
  const html = document.documentElement;
  const KEY = "spc-tracker-lang";
  const T = {
    open: ["Mở file", "Open file"],
    cases: ["Ví dụ theo ngành", "Examples by industry"],
    panel: ["Dữ liệu và thiết lập", "Data and setup"],
    repAdd: ["Thêm đồ thị này", "Add this chart"],
    report: ["Báo cáo", "Report"],
    repList: ["Xem và sắp xếp", "View and reorder"],
    repSave: ["Tải báo cáo (HTML, in được PDF)", "Download report (HTML, prints to PDF)"],
    export: ["Xuất", "Export"],
    gDoc: ["Tài liệu", "Documents"],
    gImg: ["Hình ảnh", "Images"],
    gData: ["Dữ liệu và mã", "Data and code"],
    exit: ["Thoát trình chiếu", "Exit presentation"],
    tData: ["Dữ liệu", "Data"],
    tSet: ["Thiết lập", "Setup"],
    tLook: ["Trình bày", "Appearance"],
    edit: ["Đổi", "Change"],
    sCol: ["Cột dữ liệu", "Data columns"],
    sSpec: ["Giới hạn và yêu cầu", "Limits and requirements"],
    sRule: ["Quy tắc", "Rules"],
    sOpt: ["Tuỳ chọn", "Options"],
    sRep: ["Thông tin trên báo cáo", "Report details"],
    lLabel: ["Tiêu đề, tên trục", "Title, axis names"],
    lStyle: ["Màu, kiểu đường", "Colour, line style"],
    lEach: ["Chuỗi dữ liệu, chữ, lưới, chú giải", "Series, text, grid, legend"],
    lAxis: ["Khoảng trục, đường tham chiếu, ghi chú", "Axis range, reference lines, notes"],
    lImg: ["Kích thước ảnh xuất", "Exported image size"],
    lTpl: ["Mẫu trình bày", "Saved style"],
    repT: ["Đồ thị trong báo cáo", "Charts in the report"],
    help: ["Trợ giúp", "Help"],
    lic: ["Giấy phép và thông báo", "Licences and notices"],
  };
  /* labels of icon buttons: tooltip and accessible name */
  const TIP = {
    sideHelp: ["Hướng dẫn cho tab này", "Help for this tab"],
    sideClose: ["Đóng khung thiết lập", "Close the panel"],
    chartHelp: ["Hướng dẫn cho đồ thị này", "Help for this chart"],
    toolHelp: ["Hướng dẫn", "Help"],
    present: ["Trình chiếu toàn màn hình", "Full-screen presentation"],
  };
  const TOOL = {
    viec: ["Chọn theo công việc", "Choose by task", "choose"],
    duan: ["Dự án máy mới", "New machine project", "project"],
    mau: ["Ví dụ theo ngành", "Examples by industry", "start"],
    profile: ["Gợi ý đồ thị theo CV", "Chart suggestions from a CV", "choose"],
    ai: ["Trợ lý AI", "AI assistant", "ai"],
  };
  /* the app cycles both -> vi -> en; its button text names the next step */
  byId("file").title = "Excel, CSV, TXT, TSV";
  const now = () =>
    ({
      VI: "both",
      EN: "vi",
      "EN+VI": "en",
    })[byId("lang").textContent];
  function setLang(l) {
    for (let i = 0; i < 3 && now() !== l; i++) {
      byId("lang").click();
    }
    try {
      localStorage.setItem(KEY, l);
    } catch (e) {}
    paint();
  }
  function paint() {
    const l = now();
    document
      .querySelectorAll("[data-lang]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
    byId("langNow").textContent = {
      vi: "VI",
      en: "EN",
      both: "VI + EN",
    }[l];
    document
      .querySelector("#langBox .menuBtn")
      .setAttribute("aria-label", say(["Ngôn ngữ", "Language"]) + ": " + byId("langNow").textContent);
    document.querySelectorAll("[data-ui]").forEach((e) => (e.textContent = tr(e.dataset.ui)));
    for (const [k, v] of Object.entries(TIP)) {
      byId(k).title = say(v);
      byId(k).setAttribute("aria-label", say(v));
    }
    if (openTool) {
      byId("toolTitle").textContent = say(TOOL[openTool]);
    }
    parts(true);
    sync();
    onPaint.forEach((f) => f());
  }
  const onPaint = [];
  let openTool = "";
  const say = (t) => {
    const l = now();
    if (l === "both" && t[0] !== t[1]) {
      return `${t[1]} · ${t[0]}`;
    } else {
      return t[l === "en" ? 1 : 0];
    }
  };
  const tr = (k) => say(T[k]);
  document.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => setLang(b.dataset.lang)));
  /* title and availability of the toolbar follow the chart */
  function sync() {
    const o = byId("type").selectedOptions[0];
    const has = !!byId("chart").data && !!byId("chart").data.length;
    const rep = !!byId("repCount").textContent;
    byId("stageTitle").textContent = o ? o.textContent : "";
    document.querySelector(".stage").classList.toggle("noChart", !has);
    byId("chartHelp").disabled = !o;
    byId("repList").disabled = !rep;
    byId("present").disabled = !has;
    for (const i of ["png", "repAdd", "svg", "copy", "py", "tblCopy"]) {
      byId(i).disabled = !has;
    }
    for (const i of ["xlsOut", "docOut", "pptOut"]) {
      byId(i).disabled = !has && !rep;
    }
    document
      .querySelector("#stats")
      .querySelectorAll("p")
      .forEach((p) => p.classList.toggle("caution", p.textContent.startsWith("⚠")));
  }
  let rz = 0;
  const KEYROW =
    /kết luận|conclusion|verdict|xếp hạng|grade|trạng thái|status|ngoài giới hạn \(|điểm ngoài giới hạn|out of limits|tín hiệu|signal|cùng một phía|on one side|điều kiện tốt nhất|best setting/i;
  document.addEventListener("venhanh:stats", () =>
    document
      .querySelectorAll("#stats > table tr")
      .forEach((r) => r.classList.toggle("key", r.cells.length === 2 && KEYROW.test(r.cells[0].textContent))),
  );
  /* scale: text, controls and charts grow with large screens. The chart is drawn at its normal size and
     enlarged as vectors, so exported images do not depend on the screen. */
  let F = 1;
  const presenting = () => document.body.classList.contains("presenting");
  function fit() {
    const W = innerWidth;
    const H = innerHeight;
    const f = presenting()
      ? Math.max(1, Math.min(W / 1280, H / 720))
      : Math.pow(Math.max(1, Math.min(W / 1920, H / 1080)), 0.6);
    F = Math.round(f * 100) / 100;
    html.style.fontSize = F * 16 + "px";
    html.style.setProperty("--f", F);
    html.classList.toggle("scaled", F > 1);
    size();
  }
  function size() {
    const p = document.querySelector(".plot");
    const c = byId("chart");
    p.style.height = F > 1 && c.data ? Math.ceil(c.offsetHeight * F) + "px" : "";
  }
  /* the result column and the scale change the chart width: let the chart follow */
  let cw = 0;
  let ch = 0;
  let seen = null;
  const ro = new ResizeObserver(() => {
    const c = byId("chart");
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (Math.abs(w - cw) < 2 && Math.abs(h - ch) < 2) {
      return;
    }
    cw = w;
    ch = h;
    size();
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (c.data && c.clientWidth) {
        window.dispatchEvent(
          new CustomEvent("resize", {
            detail: "chart",
          }),
        );
      }
    }, 60);
  });
  const watch = () => {
    if (seen !== byId("chart")) {
      if (seen) {
        ro.unobserve(seen);
      }
      seen = byId("chart");
      ro.observe(seen);
    }
  };
  watch();
  window.addEventListener("resize", (e) => {
    if (e.detail !== "chart") {
      fit();
    }
  });
  let q = 0;
  const later = () => {
    clearTimeout(q);
    q = setTimeout(() => {
      watch();
      sync();
      size();
    }, 40);
  };
  document.addEventListener("venhanh:stats", later);
  byId("type").addEventListener("change", later);
  new MutationObserver(later).observe(document.querySelector(".stage"), {
    childList: true,
    subtree: false,
  });
  new MutationObserver(later).observe(byId("chart").parentElement, {
    attributes: true,
    subtree: true,
    attributeFilter: ["class"],
  });
  let reps = 0;
  new MutationObserver(() => {
    later();
    const n = +byId("repCount").textContent || 0;
    if (n > reps) {
      toast(say([`Đã thêm vào báo cáo (${n} đồ thị)`, `Added to the report (${n} charts)`]));
    }
    reps = n;
    if (byId("repDlg").open) {
      repItems();
    }
  }).observe(byId("repCount"), {
    childList: true,
    characterData: true,
    subtree: true,
  });
  let tt = 0;
  function toast(m) {
    byId("toast").textContent = m;
    byId("toast").classList.add("on");
    clearTimeout(tt);
    tt = setTimeout(() => byId("toast").classList.remove("on"), 3000);
  }
  /* report list */
  function repItems() {
    const r = window.VeNhanhReport();
    const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    if (!r.length) {
      byId("repDlg").close();
      return;
    }
    byId("repItems").replaceChildren(
      ...r.map((x, i) => {
        const li = document.createElement("li");
        const im = new Image();
        const t = document.createElement("div");
        im.src = x.image;
        im.alt = "";
        t.textContent = x.title;
        const n = document.createElement("small");
        n.textContent = x.source;
        t.append(n);
        li.append(im, t);
        [
          ["m6 15 6-6 6 6", ["Đưa lên", "Move up"], () => window.VeNhanhReport.move(i, -1), i === 0],
          [
            "m6 9 6 6 6-6",
            ["Đưa xuống", "Move down"],
            () => window.VeNhanhReport.move(i, 1),
            i === r.length - 1,
          ],
          [
            "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
            ["Xoá khỏi báo cáo", "Remove from report"],
            () => window.VeNhanhReport.drop(i),
            false,
          ],
        ].forEach(([d, l, f, off], k) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "iconBtn";
          b.innerHTML = ic(d);
          b.title = say(l);
          b.setAttribute("aria-label", say(l) + ": " + x.title);
          b.disabled = off;
          b.onclick = () => {
            f();
            repItems();
            const y =
              byId("repItems").children[
                Math.max(0, Math.min(r.length - 1, k === 0 ? i - 1 : k === 1 ? i + 1 : i))
              ];
            if (y) {
              (y.querySelectorAll("button")[k].disabled
                ? y.querySelectorAll("button")[1 - k]
                : y.querySelectorAll("button")[k]
              )?.focus();
            }
          };
          li.append(b);
        });
        return li;
      }),
    );
  }
  byId("repList").onclick = () => {
    repItems();
    byId("repDlg").showModal();
  };
  /* menus */
  const menus = [...document.querySelectorAll(".menu")].map((m) => ({
    m,
    b: m.querySelector(".menuBtn"),
    p: m.querySelector(".pop"),
  }));
  const show = (x, on) => {
    x.p.hidden = !on;
    x.b.setAttribute("aria-expanded", String(on));
  };
  menus.forEach((x) => {
    x.b.onclick = () => {
      const on = x.p.hidden;
      menus.forEach((y) => show(y, false));
      show(x, on);
    };
    x.p.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b && !["copy", "tblCopy"].includes(b.id)) {
        show(x, false);
      }
    });
    x.m.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !x.p.hidden) {
        show(x, false);
        x.b.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (x.p.hidden) {
          show(x, true);
        }
        const k = [...x.p.querySelectorAll("button:not(:disabled),input")].filter((n) => n.offsetParent);
        const i = k.indexOf(document.activeElement);
        const d = e.key === "ArrowDown" ? 1 : -1;
        if (k.length) {
          k[i < 0 ? (d > 0 ? 0 : k.length - 1) : (i + d + k.length) % k.length].focus();
        }
      }
    });
    x.m.addEventListener("focusout", (e) => {
      if (e.relatedTarget && !x.m.contains(e.relatedTarget)) {
        show(x, false);
      }
    });
  });
  document.addEventListener("pointerdown", (e) =>
    menus.forEach((x) => {
      if (!x.m.contains(e.target)) {
        show(x, false);
      }
    }),
  );
  byId("py").addEventListener("click", () => {
    if (!byId("code").hidden) {
      byId("code").scrollIntoView({
        block: "nearest",
      });
    }
  });
  /* tabs */
  const tabs = ["tabData", "tabSet", "tabLook"].map(byId);
  const panel = (t) => byId(t.getAttribute("aria-controls"));
  function tab(t, f) {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
      panel(x).hidden = !on;
    });
    document.querySelector(".side").scrollTop = 0;
    if (f) {
      t.focus();
    }
  }
  tabs.forEach((t, i) => {
    t.onclick = () => tab(t);
    t.onkeydown = (e) => {
      const d = {
        ArrowRight: 1,
        ArrowLeft: -1,
      }[e.key];
      if (d) {
        e.preventDefault();
        tab(tabs[(i + d + 3) % 3], true);
      }
    };
  });
  tab(tabs[0]);
  const toSetup = () => {
    if (window.VeNhanh.hasData() && !panel(tabs[0]).hidden) {
      tab(tabs[1]);
    }
  };
  /* own data loaded: the input area folds to one line and the setup tab opens */
  let own = false;
  const fold = (on) => {
    byId("dataInput").hidden = on;
    byId("dataEdit").hidden = !on;
    byId("dataCard").classList.toggle("on", on);
  };
  byId("dataEdit").onclick = () => {
    fold(false);
    byId("file").focus();
  };
  byId("file").addEventListener("change", () => (own = true));
  byId("paste").addEventListener("paste", () => (own = true));
  byId("sample").addEventListener("click", () => {
    own = false;
    fold(false);
  });
  new MutationObserver(() => {
    if (!own) {
      return;
    }
    setTimeout(() => {
      if (!own || !window.VeNhanh.hasData()) {
        return;
      }
      own = false;
      fold(true);
      if (byId("chart").data && byId("chart").data.length && byId("sheetWrap").hidden) {
        toSetup();
      } else {
        tab(tabs[0]);
        side(true);
      }
    }, 80);
  }).observe(byId("dataInfo"), {
    childList: true,
    characterData: true,
    subtree: true,
  });
  byId("emptyOpen").onclick = () => byId("file").click();
  /* narrow screens: the panel is a drawer */
  const narrow = matchMedia("(max-width: 1000px)");
  function side(on) {
    on = on && narrow.matches;
    document.body.classList.toggle("sideOpen", on);
    document.querySelector(".side").inert = narrow.matches && !on;
    byId("sideOpen").setAttribute("aria-expanded", String(on));
  }
  byId("sideOpen").onclick = () => {
    side(true);
    tabs.find((t) => t.getAttribute("aria-selected") === "true").focus();
  };
  byId("sideClose").onclick = byId("sideBack").onclick = () => {
    side(false);
    byId("sideOpen").focus();
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      document.body.classList.contains("sideOpen") &&
      !document.querySelector("dialog[open]")
    ) {
      byId("sideClose").click();
    }
  });
  narrow.addEventListener("change", () => side(false));
  side(false);
  /* presentation: chart and result only */
  function present(on) {
    document.body.classList.toggle("presenting", on);
    fit();
    (on ? byId("presentExit") : byId("present")).focus();
  }
  byId("present").onclick = () => {
    present(true);
    html.requestFullscreen?.().catch(() => {});
  };
  byId("presentExit").onclick = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
    present(false);
  };
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && presenting()) {
      present(false);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && presenting()) {
      byId("presentExit").click();
    }
  });
  /* extra inputs of a chart, in one fixed order: columns, limits, rules, options, report details */
  const LIMIT = /^(lsl|usl|tol|target|need|cgk|ref|mpe|at|judge|level)$/;
  const RULE = /^(rules|base|wide|L|k|h|lambda|w|sigma|sg|n)$/;
  const REP = /^(who|mc|part|gauge|rl)$/;
  function parts(force) {
    const x = byId("extraCtl");
    const t = window.Extra.types[byId("type").value];
    if (!t || !x.children.length) {
      return;
    }
    if (x.querySelector("h3")) {
      if (!force) {
        return;
      }
      x.querySelectorAll("h3").forEach((h) => (h.textContent = tr(h.dataset.s)));
      return;
    }
    const kind = new Map(t.controls.map((c) => [c.id, c.kind]));
    const spc = t.group === "st_spc";
    const g = {
      sCol: [],
      sSpec: [],
      sRule: [],
      sOpt: [],
      sRep: [],
    };
    [...x.children].forEach((l) => {
      const c = l.querySelector("[data-k]");
      const k = c ? c.dataset.k : "";
      g[
        !c
          ? "sOpt"
          : kind.get(k) === "col"
            ? "sCol"
            : LIMIT.test(k) && byId("type").value !== "punchlist"
              ? "sSpec"
              : spc && RULE.test(k)
                ? "sRule"
                : REP.test(k)
                  ? "sRep"
                  : "sOpt"
      ].push(l);
    });
    const f = x.contains(document.activeElement) ? document.activeElement : null;
    const out = [];
    for (const [k, v] of Object.entries(g)) {
      if (v.length) {
        const h = document.createElement("h3");
        h.dataset.s = k;
        h.textContent = tr(k);
        out.push(h, ...v);
      }
    }
    x.append(...out);
    if (f) {
      f.focus();
    }
  }
  new MutationObserver(() => parts(false)).observe(byId("extraCtl"), {
    childList: true,
  });
  /* dialogs */
  const blocked = () => document.querySelector("main").hidden;
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-close]")) {
        d.close();
      }
    });
  });
  function tool(id) {
    if (blocked()) {
      return;
    }
    openTool = id;
    document.querySelectorAll("#help > details").forEach((d) => {
      d.hidden = d.id !== id;
      d.open = d.id === id;
    });
    byId("toolTitle").textContent = say(TOOL[id]);
    if (!byId("toolDlg").open) {
      byId("toolDlg").showModal();
    }
    byId("toolDlg").querySelector(".dlgBody").scrollTop = 0;
  }
  /* these sections redraw themselves; keep the shown one open */
  new MutationObserver(() => {
    const d = openTool && byId(openTool);
    if (d && !d.open) {
      d.open = true;
    }
  }).observe(byId("help"), {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
  byId("caseOpen").onclick = () => tool("mau");
  byId("toolHelp").onclick = () => {
    const t = TOOL[openTool][2];
    byId("toolDlg").close();
    window.SPCUI.help(t);
  };
  /* opening a chart or an example from a dialog returns to the workspace */
  for (const k of ["open", "sample"]) {
    const f = window.VeNhanh[k];
    window.VeNhanh[k] = function (...a) {
      for (const d of ["toolDlg", "helpDlg"]) {
        if (byId(d).open) {
          byId(d).close();
        }
      }
      if (k === "sample") {
        own = false;
        fold(false);
      }
      setTimeout(toSetup, 60);
      return f.apply(this, a);
    };
  }
  window.SPCUI = {
    now,
    tr,
    say,
    onPaint,
    toSetup,
    blocked,
    tool,
    help: () => {},
    currentTab: () =>
      ["data", "setup", "look"][tabs.findIndex((t) => t.getAttribute("aria-selected") === "true")],
  };
  let l = "vi";
  try {
    const s = localStorage.getItem(KEY);
    if (["vi", "en", "both"].includes(s)) {
      l = s;
    }
  } catch (e) {}
  fit();
  document.addEventListener("DOMContentLoaded", () => setLang(l));
})();
