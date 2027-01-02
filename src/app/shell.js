/* SPC Tracker. Page shell: language switch, toolbar menus, stage title, licence dialog. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const html = document.documentElement;
  const KEY = "spc-tracker-lang";
  const TEXTS = {
    open: ["Mở file", "Open file"],
    skip: ["Tới đồ thị", "Skip to the chart"],
    cases: ["Ví dụ theo công đoạn", "Examples by process"],
    panel: ["Dữ liệu và thiết lập", "Data and setup"],
    repAdd: ["Thêm đồ thị này", "Add this chart"],
    report: ["Báo cáo", "Report"],
    repList: ["Xem và sắp xếp", "View and reorder"],
    repSave: ["Tải báo cáo (HTML, in được PDF)", "Download report (HTML, prints to PDF)"],
    export: ["Xuất", "Export"],
    oImg: ["Ảnh khác, kích thước", "Other images, size"],
    back: ["Quay lại", "Back"],
    save: ["Lưu", "Save"],
    fLine: ["Màu và đường", "Colour and line"],
    fWidth: ["Độ dày (px)", "Width (px)"],
    fShape: ["Cách nối", "Connection"],
    fStraight: ["Thẳng", "Straight"],
    fSmooth: ["Cong mềm", "Smooth"],
    fStep: ["Bậc thang", "Steps"],
    fMode: ["Hiển thị", "Show as"],
    fBoth: ["Đường và điểm", "Line and points"],
    fMark: ["Điểm và cột", "Points and bars"],
    fFill: ["Màu nền", "Fill colour"],
    fOpacity: ["Độ đậm (%)", "Opacity (%)"],
    fEdge: ["Màu viền", "Border colour"],
    fEdgeWidth: ["Nét viền (px)", "Border (px)"],
    lTop: ["Phía trên", "Above"],
    lTL: ["Trong, trên trái", "Inside, top left"],
    lTR: ["Trong, trên phải", "Inside, top right"],
    lBL: ["Trong, dưới trái", "Inside, bottom left"],
    lBR: ["Trong, dưới phải", "Inside, bottom right"],
    asText: ["Nhập dạng văn bản", "Type as text"],
    saveT: ["Lưu thay đổi?", "Save the changes?"],
    drop: ["Loại bỏ", "Discard"],
    cancel: ["Huỷ", "Cancel"],
    gDoc: ["Tài liệu", "Documents"],
    gImg: ["Hình ảnh", "Images"],
    gData: ["Dữ liệu và mã", "Data and code"],
    exit: ["Thoát trình chiếu", "Exit presentation"],
    busy: ["Đang tính…", "Calculating…"],
    fData: ["Mở bảng số liệu", "Open a data table"],
    fTitle: ["Dự án đang mở", "Open project"],
    fLog: ["Nhật ký thay đổi", "Change log"],
    fLogNote: [
      "Ghi lại khi bạn đổi số liệu hoặc lưu đồ thị: lúc nào, từ giá trị nào sang giá trị nào. Nhật ký nằm trong file dự án. Ai sửa được file cũng sửa được nhật ký, nên nó không thay cho chữ ký.",
      "Changes of the data and of saved charts, with the time and both values. The log is part of the project file. Who can edit the file can edit the log, so it does not replace a signature.",
    ],
    fLogBy: ["Người sửa (không bắt buộc)", "Changed by (optional)"],
    fLogOpen: ["Xem nhật ký", "Show the log"],
    fLogCsv: ["Tải CSV", "Download CSV"],
    repLog: ["Kèm nhật ký thay đổi (HTML, Word)", "Add the change log (HTML, Word)"],
    fDraft: ["Bản nháp", "Draft"],
    fDraftNote: [
      "Bản nháp chứa số đo, nằm trong trình duyệt của máy này tối đa 7 ngày. Tắt là xoá mọi bản nháp.",
      "A draft holds your measurements and stays in the browser of this computer for up to 7 days. Switching it off deletes all drafts.",
    ],
    fClear: ["Dữ liệu trong trình duyệt", "Data in the browser"],
    fClearNote: [
      "Thiết lập, tiêu đề và ghi chú bạn đã lưu nằm trong trình duyệt của máy này, không tự hết hạn.",
      "The setups, titles and notes you saved stay in the browser of this computer until you delete them.",
    ],
    fClearGo: ["Xoá dữ liệu trên máy này", "Delete the data on this computer"],
    clearT: ["Xoá dữ liệu trên máy này?", "Delete the data on this computer?"],
    clearText: [
      "Mọi đồ thị đã lưu, mẫu định dạng, tiến độ dự án máy và bản nháp trong trình duyệt sẽ bị xoá, không lấy lại được. Tự lưu bản nháp sẽ tắt. File dự án và việc đang mở vẫn còn.",
      "All saved charts, the saved style, the progress of machine projects and the drafts in the browser are deleted and cannot be restored. Drafts are switched off. Project files and the open work stay.",
    ],
    clearYes: ["Xoá tất cả", "Delete all"],
    versionT: ["Đồ thị đã lưu ở cửa sổ khác", "Chart saved in another window"],
    versionOther: ["Giữ bản kia", "Keep the other version"],
    versionThis: ["Thay bằng bản này", "Replace with this version"],
    pOpen: ["Mở dự án (.spct)", "Open a project (.spct)"],
    pSave: ["Lưu dự án (.spct)", "Save the project (.spct)"],
    pSaveAs: ["Lưu thành file khác", "Save as another file"],
    pDraft: ["Tự lưu bản nháp trên máy này", "Keep a draft on this computer"],
    stop: ["Dừng", "Stop"],
    tData: ["Dữ liệu", "Data"],
    tSet: ["Thiết lập", "Setup"],
    tLook: ["Định dạng", "Format"],
    edit: ["Đổi", "Change"],
    sCol: ["Cột dữ liệu", "Data columns"],
    sSpec: ["Giới hạn và yêu cầu", "Limits and requirements"],
    sRule: ["Quy tắc", "Rules"],
    sOpt: ["Tuỳ chọn", "Options"],
    sRep: ["Thông tin trên báo cáo", "Report details"],
    lStyle: ["Màu, kiểu đường", "Colour, line style"],
    lEach: ["Chuỗi dữ liệu, chữ, lưới, chú giải", "Series, text, grid, legend"],
    lAxis: ["Tiêu đề, trục", "Title, axes"],
    lAdd: ["Đường tham chiếu, ghi chú", "Reference lines, notes"],
    lImg: ["Kích thước ảnh xuất", "Exported image size"],
    lTpl: ["Mẫu trình bày", "Saved style"],
    repT: ["Đồ thị trong báo cáo", "Charts in the report"],
    help: ["Trợ giúp", "Help"],
    lic: ["Giấy phép và thông báo", "Licences and notices"],
  };
  /* labels of icon buttons: tooltip and accessible name */
  const TIP = {
    helpOpen: ["Trợ giúp", "Help"],
    sideClose: ["Đóng khung thiết lập", "Close the panel"],
    chartHelp: ["Hướng dẫn cho đồ thị này", "Help for this chart"],
    toolHelp: ["Hướng dẫn", "Help"],
    chartMore: ["Lệnh của đồ thị", "Chart commands"],
    present: ["Trình chiếu toàn màn hình", "Full-screen presentation"],
  };
  const TOOL = {
    tasks: ["Chọn theo công việc", "Choose by task", "choose"],
    project: ["Dự án máy mới", "New machine project", "project"],
    examples: ["Ví dụ theo công đoạn", "Examples by process", "start"],
    profile: ["Gợi ý đồ thị theo CV", "Chart suggestions from a CV", "choose"],
    ai: ["Trợ lý AI", "AI assistant", "ai"],
  };
  /* the app cycles both -> vi -> en; its button text names the next step */
  byId("file").title = "Excel, CSV, TXT, TSV";
  const now = () => window.SPCApp.language();
  const SPCLanguage = window.SPCLanguage;
  const { ADDED, one } = SPCLanguage;
  function setLang(code) {
    window.SPCApp.setLanguage(code);
    try {
      localStorage.setItem(KEY, code);
    } catch (error) {}
    paint();
  }
  function paint() {
    const nowResult = now();
    document
      .querySelectorAll("[data-lang]")
      .forEach((element) => element.setAttribute("aria-pressed", String(element.dataset.lang === nowResult)));
    byId("langNow").textContent = {
      vi: "VI",
      en: "EN",
      both: "VI + EN",
      ja: "日本語",
      zh: "中文",
      ko: "한국어",
    }[nowResult];
    document
      .querySelector("#langBox .menuBtn")
      .setAttribute("aria-label", say(["Ngôn ngữ", "Language"]) + ": " + byId("langNow").textContent);
    document
      .querySelectorAll("[data-ui]")
      .forEach((element) => (element.textContent = translate(element.dataset.ui)));
    for (const [key, entry] of Object.entries(TIP)) {
      byId(key).title = say(entry);
      byId(key).setAttribute("aria-label", say(entry));
    }
    if (openTool) {
      byId("toolTitle").textContent = say(TOOL[openTool]);
    }
    parts(true);
    sync();
    onPaint.forEach((callback) => callback());
  }
  const onPaint = [];
  let openTool = "";
  const say = (left) => {
    const nowResult = now();
    if (nowResult === "both" && left[0] !== left[1]) {
      return `${left[1]} · ${left[0]}`;
    } else {
      return one(nowResult, left[1], left[0]);
    }
  };
  const translate = (key) => say(TEXTS[key]);
  document
    .querySelectorAll("[data-lang]")
    .forEach((element) => (element.onclick = () => setLang(element.dataset.lang)));
  /* title and availability of the toolbar follow the chart */
  function sync() {
    const firstSelectedOption = byId("type").selectedOptions[0];
    const has = !!byId("chart").data && !!byId("chart").data.length;
    const rep = !!byId("repCount").textContent;
    byId("stageTitle").textContent = firstSelectedOption ? firstSelectedOption.textContent : "";
    document.querySelector(".stage").classList.toggle("noChart", !has);
    byId("chartHelp").disabled = !firstSelectedOption;
    byId("repList").disabled = !rep;
    byId("present").disabled = !has;
    byId("chartMore").disabled = !has;
    for (const item of ["png", "repAdd", "svg", "copy", "py", "tblCopy"]) {
      byId(item).disabled = !has;
    }
    for (const item of ["xlsOut", "docOut", "pptOut"]) {
      byId(item).disabled = !has && !rep;
    }
    document
      .querySelector("#stats")
      .querySelectorAll("p")
      .forEach((element) => element.classList.toggle("caution", element.textContent.startsWith("⚠")));
  }
  /* at once, so that no export button belongs to the chart before */
  document.addEventListener("spc:stats", sync);
  document.addEventListener("spc:plot", sync);
  let resizeTimer = 0;
  const KEYROW =
    /kết luận|conclusion|verdict|xếp hạng|grade|trạng thái|status|ngoài giới hạn \(|điểm ngoài giới hạn|out of limits|tín hiệu|signal|cùng một phía|on one side|điều kiện tốt nhất|best setting/i;
  document.addEventListener("spc:stats", () =>
    document
      .querySelectorAll("#stats > table tr")
      .forEach((value) =>
        value.classList.toggle(
          "key",
          value.cells.length === 2 && KEYROW.test(SPCLanguage.english(value.cells[0].textContent)),
        ),
      ),
  );
  /* scale: text, controls and charts grow with large screens. The chart is drawn at its normal size and
     enlarged as vectors, so exported images do not depend on the screen. */
  let scaleFactor = 1;
  const presenting = () => document.body.classList.contains("presenting");
  function fit() {
    const innerWidth2 = innerWidth;
    const innerHeight2 = innerHeight;
    const maximum = presenting()
      ? Math.max(1, Math.min(innerWidth2 / 1280, innerHeight2 / 720))
      : Math.pow(Math.max(1, Math.min(innerWidth2 / 1920, innerHeight2 / 1080)), 0.6);
    scaleFactor = Math.round(maximum * 100) / 100;
    html.style.fontSize = scaleFactor * 16 + "px";
    html.style.setProperty("--f", scaleFactor);
    html.classList.toggle("scaled", scaleFactor > 1);
    size();
  }
  function size() {
    const plotElement = document.querySelector(".plot");
    const chartElement = byId("chart");
    plotElement.style.height =
      scaleFactor > 1 && chartElement.data ? Math.ceil(chartElement.offsetHeight * scaleFactor) + "px" : "";
  }
  /* the result column and the scale change the chart width: let the chart follow */
  let chartWidth = 0;
  let chartHeight = 0;
  let seen = null;
  const chartObserver = new ResizeObserver(() => {
    const chartElement = byId("chart");
    const clientWidth = chartElement.clientWidth;
    const clientHeight = chartElement.clientHeight;
    if (Math.abs(clientWidth - chartWidth) < 2 && Math.abs(clientHeight - chartHeight) < 2) {
      return;
    }
    chartWidth = clientWidth;
    chartHeight = clientHeight;
    size();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (chartElement.data && chartElement.clientWidth) {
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
        chartObserver.unobserve(seen);
      }
      seen = byId("chart");
      chartObserver.observe(seen);
    }
  };
  watch();
  window.addEventListener("resize", (event) => {
    if (event.detail !== "chart") {
      fit();
    }
  });
  let syncTimer = 0;
  const later = () => {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      watch();
      sync();
      size();
    }, 40);
  };
  document.addEventListener("spc:stats", later);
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
    const text = +byId("repCount").textContent || 0;
    if (text > reps) {
      toast(say([`Đã thêm vào báo cáo (${text} đồ thị)`, `Added to the report (${text} charts)`]));
    }
    reps = text;
    if (byId("repDlg").open) {
      repItems();
    }
  }).observe(byId("repCount"), {
    childList: true,
    characterData: true,
    subtree: true,
  });
  let toastTimer = 0;
  function toast(message, isLong) {
    byId("toast").textContent = message;
    byId("toast").classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => byId("toast").classList.remove("on"), isLong ? 10000 : 3000);
  }
  /* report list */
  function repItems() {
    const spcReportResult = window.SPCReport();
    const iconSvg = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    if (!spcReportResult.length) {
      byId("repDlg").close();
      return;
    }
    byId("repItems").replaceChildren(
      ...spcReportResult.map((item, index) => {
        const listItem = document.createElement("li");
        const image = new Image();
        const container = document.createElement("div");
        image.src = item.image;
        image.alt = "";
        container.textContent = item.title;
        const element = document.createElement("small");
        element.textContent = item.source;
        container.append(element);
        listItem.append(image, container);
        [
          ["m6 15 6-6 6 6", ["Đưa lên", "Move up"], () => window.SPCReport.move(index, -1), index === 0],
          [
            "m6 9 6 6 6-6",
            ["Đưa xuống", "Move down"],
            () => window.SPCReport.move(index, 1),
            index === spcReportResult.length - 1,
          ],
          [
            "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
            ["Xoá khỏi báo cáo", "Remove from report"],
            () => window.SPCReport.drop(index),
            false,
          ],
        ].forEach(([part2, part, callback, off], position) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "iconBtn";
          button.innerHTML = iconSvg(part2);
          button.title = say(part);
          button.setAttribute("aria-label", say(part) + ": " + item.title);
          button.disabled = off;
          button.onclick = () => {
            callback();
            repItems();
            const childrenEntry =
              byId("repItems").children[
                Math.max(
                  0,
                  Math.min(
                    spcReportResult.length - 1,
                    position === 0 ? index - 1 : position === 1 ? index + 1 : index,
                  ),
                )
              ];
            if (childrenEntry) {
              (childrenEntry.querySelectorAll("button")[position].disabled
                ? childrenEntry.querySelectorAll("button")[1 - position]
                : childrenEntry.querySelectorAll("button")[position]
              )?.focus();
            }
          };
          listItem.append(button);
        });
        return listItem;
      }),
    );
  }
  byId("repList").onclick = () => {
    repItems();
    byId("repDlg").showModal();
  };
  /* second layer of a menu: beside the first one, or in its place on a narrow screen */
  function openLayer(popup, button) {
    popup.classList.toggle("inSub", !!button);
    popup.querySelectorAll(".subBtn").forEach((item) => {
      const on = item === button;
      item.setAttribute("aria-expanded", String(on));
      byId(item.getAttribute("aria-controls")).hidden = !on;
      if (on) {
        byId(item.getAttribute("aria-controls")).style.top = item.offsetTop - 4 + "px";
      }
    });
  }
  document.querySelectorAll(".pop:has(.subBtn)").forEach((popup) => {
    popup.addEventListener("pointerover", (event) => {
      if (event.pointerType !== "mouse" || matchMedia("(max-width: 700px)").matches) {
        return;
      }
      const button = event.target.closest(".pop > button");
      if (button) {
        openLayer(popup, button.matches(".subBtn") ? button : null);
      }
    });
    popup.addEventListener("click", (event) => {
      const button = event.target.closest(".subBtn");
      if (button) {
        openLayer(popup, button);
      } else if (event.target.closest(".subBack")) {
        openLayer(popup, null);
      }
    });
    popup.addEventListener("keydown", (event) => {
      const layer = event.target.closest(".popSub");
      const opener = event.target.closest(".subBtn");
      if (opener && ["ArrowLeft", "ArrowRight", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openLayer(popup, opener);
        byId(opener.getAttribute("aria-controls")).querySelector("button:not(.subBack)").focus();
      } else if (
        layer &&
        (event.key === "Escape" || (event.key === "ArrowRight" && event.target.tagName === "BUTTON"))
      ) {
        event.stopPropagation();
        const back = popup.querySelector(`[aria-controls="${layer.id}"]`);
        openLayer(popup, null);
        back.focus();
      } else if (layer && /^Arrow(Up|Down)$/.test(event.key) && event.target.tagName !== "SELECT") {
        event.preventDefault();
        event.stopPropagation();
        const items = [...layer.querySelectorAll("button:not(:disabled), input, select")].filter(
          (item) => item.offsetParent,
        );
        const step = event.key === "ArrowDown" ? 1 : -1;
        items[(items.indexOf(event.target) + step + items.length) % items.length].focus();
      }
    });
  });
  /* menus */
  const menus = [...document.querySelectorAll(".menu")].map((item) => ({
    m: item,
    b: item.querySelector(".menuBtn"),
    p: item.querySelector(".pop"),
  }));
  const show = (topic, keepScroll) => {
    topic.p.hidden = !keepScroll;
    topic.b.setAttribute("aria-expanded", String(keepScroll));
    openLayer(topic.p, null);
  };
  menus.forEach((item) => {
    item.b.onclick = () => {
      const hidden = item.p.hidden;
      menus.forEach((item) => show(item, false));
      show(item, hidden);
    };
    item.p.addEventListener("click", (event) => {
      const element = event.target.closest("button");
      if (element && !element.matches("#copy, #tblCopy, .subBtn, .subBack")) {
        show(item, false);
      }
    });
    item.m.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !item.p.hidden) {
        show(item, false);
        item.b.focus();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (item.p.hidden) {
          show(item, true);
        }
        const validItems = [...item.p.querySelectorAll("button:not(:disabled),input")].filter(
          (item) => item.offsetParent,
        );
        const position = validItems.indexOf(document.activeElement);
        const number = event.key === "ArrowDown" ? 1 : -1;
        if (validItems.length) {
          validItems[
            position < 0
              ? number > 0
                ? 0
                : validItems.length - 1
              : (position + number + validItems.length) % validItems.length
          ].focus();
        }
      }
    });
    item.m.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !item.m.contains(event.relatedTarget)) {
        show(item, false);
      }
    });
  });
  document.addEventListener("pointerdown", (event) =>
    menus.forEach((item) => {
      if (!item.m.contains(event.target)) {
        show(item, false);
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
  const panel = (tab) => byId(tab.getAttribute("aria-controls"));
  function tab(tab, shouldFocus) {
    tabs.forEach((tab2) => {
      const condition = tab2 === tab;
      tab2.setAttribute("aria-selected", String(condition));
      tab2.tabIndex = condition ? 0 : -1;
      panel(tab2).hidden = !condition;
    });
    document.querySelector(".side").scrollTop = 0;
    if (shouldFocus) {
      tab.focus();
    }
  }
  tabs.forEach((tab2, index) => {
    tab2.onclick = () => tab(tab2);
    tab2.onkeydown = (event) => {
      const setting = {
        ArrowRight: 1,
        ArrowLeft: -1,
      }[event.key];
      if (setting) {
        event.preventDefault();
        tab(tabs[(index + setting + 3) % 3], true);
      }
    };
  });
  tab(tabs[0]);
  const toSetup = () => {
    if (window.SPCApp.hasData() && !panel(tabs[0]).hidden) {
      tab(tabs[1]);
    }
  };
  /* own data loaded: the input area folds to one line and the setup tab opens */
  let own = false;
  const fold = (flag) => {
    byId("dataInput").hidden = flag;
    byId("dataEdit").hidden = !flag;
    byId("dataCard").classList.toggle("on", flag);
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
      if (!own || !window.SPCApp.hasData()) {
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
  /* past the tabs and the ribbon, to the chart */
  byId("skip").onclick = () => byId("stage").focus();
  byId("emptyOpen").onclick = () => byId("file").click();
  /* narrow screens: the panel is a drawer */
  const narrow = matchMedia("(max-width: 1000px)");
  function side(flag) {
    flag = flag && narrow.matches;
    document.body.classList.toggle("sideOpen", flag);
    document.querySelector(".side").inert = narrow.matches && !flag;
    byId("sideOpen").setAttribute("aria-expanded", String(flag));
  }
  byId("sideOpen").onclick = () => {
    side(true);
    tabs.find((tab) => tab.getAttribute("aria-selected") === "true").focus();
  };
  byId("sideClose").onclick = byId("sideBack").onclick = () => {
    side(false);
    byId("sideOpen").focus();
  };
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      document.body.classList.contains("sideOpen") &&
      !document.querySelector("dialog[open]")
    ) {
      byId("sideClose").click();
    }
  });
  narrow.addEventListener("change", () => side(false));
  side(false);
  /* presentation: chart and result only */
  function present(flag) {
    document.body.classList.toggle("presenting", flag);
    fit();
    (flag ? byId("presentExit") : byId("present")).focus();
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
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && presenting()) {
      byId("presentExit").click();
    }
  });
  /* extra inputs of a chart, in one fixed order: columns, limits, rules, options, report details */
  const LIMIT = /^(lsl|usl|tol|target|need|cgk|ref|mpe|at|judge|level)$/;
  const RULE = /^(rules|base|wide|L|k|h|lambda|w|sigma|sg|n)$/;
  const REP = /^(who|mc|part|gauge|rl)$/;
  function parts(force) {
    const extraCtlElement = byId("extraCtl");
    const type = window.Extra.types[byId("type").value];
    if (!type || !extraCtlElement.children.length) {
      return;
    }
    if (extraCtlElement.querySelector("h3")) {
      if (!force) {
        return;
      }
      extraCtlElement
        .querySelectorAll("h3")
        .forEach((value) => (value.textContent = translate(value.dataset.s)));
      return;
    }
    const kind = new Map(type.controls.map((control) => [control.id, control.kind]));
    const spc = type.group === "st_spc";
    const settings = {
      sCol: [],
      sSpec: [],
      sRule: [],
      sOpt: [],
      sRep: [],
    };
    [...extraCtlElement.children].forEach((item) => {
      const element = item.querySelector("[data-k]");
      const key = element ? element.dataset.k : "";
      settings[
        !element
          ? "sOpt"
          : kind.get(key) === "col"
            ? "sCol"
            : LIMIT.test(key) && byId("type").value !== "punchlist"
              ? "sSpec"
              : spc && RULE.test(key)
                ? "sRule"
                : REP.test(key)
                  ? "sRep"
                  : "sOpt"
      ].push(item);
    });
    const activeElement = extraCtlElement.contains(document.activeElement) ? document.activeElement : null;
    const out = [];
    for (const [key, entries] of Object.entries(settings)) {
      if (entries.length) {
        const element = document.createElement("h3");
        element.dataset.s = key;
        element.textContent = translate(key);
        out.push(element, ...entries);
      }
    }
    extraCtlElement.append(...out);
    if (activeElement) {
      activeElement.focus();
    }
  }
  new MutationObserver(() => parts(false)).observe(byId("extraCtl"), {
    childList: true,
  });
  /* dialogs */
  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog || event.target.closest("[data-close]")) {
        dialog.close();
      }
    });
  });
  function tool(value) {
    openTool = value;
    document.querySelectorAll("#help > details").forEach((detail) => {
      detail.hidden = detail.id !== value;
      detail.open = detail.id === value;
    });
    byId("toolTitle").textContent = say(TOOL[value]);
    if (!byId("toolDlg").open) {
      byId("toolDlg").showModal();
    }
    byId("toolDlg").querySelector(".dlgBody").scrollTop = 0;
  }
  /* these sections redraw themselves; keep the shown one open */
  new MutationObserver(() => {
    const openTool2 = openTool && byId(openTool);
    if (openTool2 && !openTool2.open) {
      openTool2.open = true;
    }
  }).observe(byId("help"), {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
  byId("caseOpen").onclick = () => tool("examples");
  byId("toolHelp").onclick = () => {
    const toolEntry = TOOL[openTool][2];
    byId("toolDlg").close();
    window.SPCUI.help(toolEntry);
  };
  /* opening a chart or an example from a dialog returns to the workspace */
  for (const item of ["open", "sample"]) {
    const spcAppEntry = window.SPCApp[item];
    window.SPCApp[item] = function (...value) {
      for (const item of ["toolDlg", "helpDlg"]) {
        if (byId(item).open) {
          byId(item).close();
        }
      }
      if (item === "sample") {
        own = false;
        fold(false);
      }
      setTimeout(toSetup, 60);
      return spcAppEntry.apply(this, value);
    };
  }
  /* opens the one place where an option lives and marks it for a moment */
  function showOption(name) {
    const header = (key) => byId("extraCtl").querySelector(`h3[data-s="${key}"]`);
    const shown = (element) => element && !element.hidden;
    const target = {
      limits: () =>
        shown(byId("specWrap")) ? byId("specWrap").closest(".part") : header("sSpec") || header("sOpt"),
      rules: () =>
        shown(byId("rulesWrap")) ? byId("rulesWrap").closest(".part") : header("sRule") || header("sOpt"),
      format: () => document.querySelector(".fmt:not([hidden])"),
    }[name]();
    side(true);
    tab(tabs[["limits", "rules"].includes(name) ? 1 : 2]);
    if (!target) {
      return;
    }
    if (target.tagName === "DETAILS") {
      target.open = true;
    }
    document.querySelectorAll(".found").forEach((element) => element.classList.remove("found"));
    target.classList.add("found");
    setTimeout(() => target.classList.remove("found"), 1800);
    target.scrollIntoView({ block: "nearest" });
    const scope = target.tagName === "H3" ? target.nextElementSibling : target;
    [...scope.querySelectorAll("input, select, textarea")]
      .find((element) => element.offsetParent)
      ?.focus({ preventScroll: true });
  }
  window.SPCUI = {
    now,
    toast,
    showOption,
    panel: (index) => {
      side(true);
      tab(tabs[index]);
    },
    tr: translate,
    say,
    /* dates and numbers of the browser */
    locale: () => ADDED[now()]?.tag || (now() === "en" ? "en-GB" : "vi-VN"),
    onPaint,
    toSetup,
    tool,
    help: () => {},
    currentTab: () =>
      ["data", "setup", "look"][tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true")],
  };
  /* a popup button works as a switch: the press that closes its popup must not open it again */
  let pressedOpen = null;
  window.addEventListener(
    "pointerdown",
    (event) => (pressedOpen = event.target.closest?.('[aria-expanded="true"]') || null),
    true,
  );
  window.SPCUI.closes = (button) => {
    const open = pressedOpen === button || button.getAttribute("aria-expanded") === "true";
    pressedOpen = null;
    return open;
  };
  let reportLanguage = "vi";
  try {
    const stored = localStorage.getItem(KEY);
    if (["vi", "en", "both"].includes(stored) || ADDED[stored]) {
      reportLanguage = stored;
    } else if (!stored) {
      const own = navigator.language.slice(0, 2);
      reportLanguage = ADDED[own] ? own : reportLanguage;
    }
  } catch (error) {}
  fit();
  document.addEventListener("DOMContentLoaded", () => setLang(reportLanguage));
})();
