/* Search (Ctrl + K). It reads what is on the screen: every chart, ribbon button, input, menu command and section of
   Help. Choosing a result goes to that place and marks it; nothing is switched on or off by the search itself. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCMenu = window.SPCMenu;
  const SPCChartTools = window.SPCChartTools;
  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  const plain = (text) =>
    String(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");

  /* ---- going to a place */
  const MARK_TIME = 2600;
  let markTimer = 0;
  function mark(target) {
    clearTimeout(markTimer);
    document.querySelectorAll(".found").forEach((element) => element.classList.remove("found"));
    if (!target) {
      return false;
    }
    target.scrollIntoView({ block: "center", inline: "nearest" });
    target.classList.add("found");
    markTimer = setTimeout(() => target.classList.remove("found"), MARK_TIME);
    const control = target.matches("button, input, select, textarea, a")
      ? target
      : target.querySelector("input:not([hidden]), select, textarea, button");
    (control || target).focus({ preventScroll: true });
    return true;
  }
  const visible = (element) => !!element && element.getClientRects().length > 0;
  /* the ribbon and the panels are painted anew after a drawing: wait until the place is there */
  function whenThere(find, done, tries = 30) {
    const target = find();
    if (visible(target)) {
      return done(target);
    }
    if (tries > 0) {
      setTimeout(() => whenThere(find, done, tries - 1), 50);
    }
  }
  const ribbon = (selector) => byId("ribbon").querySelector(selector);
  function goRibbon(tab, selector) {
    SPCMenu.show(tab);
    whenThere(() => ribbon(selector), mark);
  }
  /* a chart: open it, then mark its button, or the button of its group when the ribbon has no room for it */
  function goChart(type) {
    SPCMenu.go(type);
    window.SPCSave.then(() => {
      if (byId("type").value !== type) {
        return;
      }
      SPCMenu.show(SPCMenu.place[type][0][0]);
      setTimeout(
        () =>
          whenThere(
            () => ribbon(`[data-go="${type}"]`) || ribbon(`[data-more~="${type}"]`),
            (target) => {
              mark(target);
              SPCUI.toast(say("Đã mở: ", "Opened: ") + SPCMenu.nameOf(type));
            },
          ),
        80,
      );
    });
  }
  function goPanel(index, element) {
    SPCUI.panel(index);
    for (let node = element; node; node = node.parentElement) {
      if (node.tagName === "DETAILS") {
        node.open = true;
      }
    }
    whenThere(() => element, mark);
  }
  function goFormat(part, id) {
    window.SPCFormat.open(part);
    setTimeout(() => {
      const control = byId(id);
      goPanel(2, control.closest("label") || control.closest(".itemList") || control);
    }, 120);
  }
  function goMenu(button) {
    const popup = button.closest(".pop");
    const layer = button.closest(".popSub");
    const opener = document.querySelector(`[aria-controls="${popup.id}"]`);
    if (popup.hidden) {
      opener.click();
    }
    /* the pointer may rest on the menu that has just opened under it: open the second layer after that */
    setTimeout(() => {
      if (layer && layer.hidden) {
        document.querySelector(`[aria-controls="${layer.id}"]`).click();
      }
      whenThere(() => button, mark);
    }, 120);
  }
  const needsChart = () => {
    SPCUI.toast(say("Mở một đồ thị có dữ liệu trước", "Open a chart with data first"));
    mark([byId("emptyOpen"), byId("sample"), byId("file")].find(visible));
  };

  /* ---- what can be found */
  /* other words people use for a place: by command, by id of an input or of a button */
  const ALSO = {
    note: "them ghi chu chu thich annotation comment text note mau chu co chu dam",
    line: "them duong tham chieu target muc tieu reference line",
    title: "doi ten sua tieu de title",
    xLabel: "doi ten truc axis name",
    yLabel: "doi ten truc axis name",
    edName: "doi ten chuoi series name",
    legend: "an hien chu giai legend",
    grid: "luoi gridlines",
    labels: "nhan so gia tri data labels values",
    elements: "an hien thanh phan hide show elements",
    format: "mau sac do day duong kieu chu dinh dang color width font",
    template: "mau trinh bay style template luu mau",
    reset: "dat lai xoa dinh dang reset",
    logx: "thang log truc x logarit",
    logy: "thang log truc y logarit",
    file: "mo file open excel csv tai len import nhap du lieu",
    sample: "tai vi du mau sample example demo",
    paste: "dan du lieu paste clipboard",
    saveChart: "luu thay doi save ctrl s",
    undo: "hoan tac undo ctrl z",
    redo: "lam lai redo ctrl y",
    present: "trinh chieu toan man hinh fullscreen present tv",
    png: "png xuat anh hinh export image picture",
    svg: "xuat anh vector",
    xlsOut: "xuat excel export xlsx",
    docOut: "xuat word export docx",
    pptOut: "xuat powerpoint export slide pptx",
    repAdd: "them vao bao cao report",
    rules: "nelson western electric quy tac bat thuong run rules",
    lsl: "gioi han duoi lsl spec limit dung sai",
    usl: "gioi han tren usl spec limit dung sai",
    edWidth: "do day duong net line width thickness",
    edColor: "mau duong line color colour",
    edDash: "net dut dash style",
    "look-limits-color": "mau ucl lcl gioi han kiem soat",
    "look-limits-width": "do day ucl lcl gioi han kiem soat",
    "look-chart-font": "font phong chu",
    zoom: "phong to vung zoom",
    home: "xem toan bo reset zoom full view",
  };
  const textOf = (element) => {
    const copy = element.cloneNode(true);
    copy
      .querySelectorAll("select, input, textarea, datalist, .autoTag, svg")
      .forEach((node) => node.remove());
    return copy.textContent.trim().replace(/\s+/g, " ");
  };
  /* hidden on purpose (not for this chart), other than standing on a panel that is not open now */
  const isOff = (element, root) => {
    for (let node = element; node && node !== root; node = node.parentElement) {
      if (node.hidden) {
        return true;
      }
    }
    return false;
  };
  function panelEntries(panelId, index, place) {
    const root = byId(panelId);
    return [...root.querySelectorAll("label, button")]
      .filter((element) => !isOff(element, root) && !element.closest(".row label button"))
      .map((element) => {
        const control = element.matches("button")
          ? element
          : element.querySelector("input, select, textarea");
        const name = control && (textOf(element) || control.title || control.getAttribute("aria-label"));
        return (
          name && {
            name,
            place,
            also: [
              ALSO[control.id || control.dataset.k] || "",
              ...[...(control.options || [])].map((option) => option.text),
            ].join(" "),
            go: () => goPanel(index, element),
          }
        );
      })
      .filter(Boolean);
  }
  function formatEntries() {
    const parts = [...byId("fmtPart").options];
    const place = say("Định dạng", "Format");
    return [...document.querySelectorAll("#pLook .fmt")].flatMap((section) => {
      const kind = section.dataset.part;
      /* one result for an option of a series: it opens for all series when there are several */
      const option =
        parts.find((item) => item.value === (kind === "series" ? "series:all" : kind)) ||
        parts.find((item) => item.value.split(":")[0] === kind);
      if (!option) {
        return [];
      }
      const partName = kind === "series" ? say("Chuỗi dữ liệu", "Series") : option.textContent;
      return [
        {
          name: `${place}: ${partName}`,
          place,
          also: ALSO.format,
          go: () => {
            window.SPCFormat.open(option.value);
            whenThere(() => section, mark);
          },
        },
        ...[...section.querySelectorAll("label")]
          .filter((label) => !label.closest("details") && !isOff(label, section))
          .map((label) => {
            const control = label.querySelector("input, select");
            return (
              control && {
                name: `${partName}: ${textOf(label)}`,
                place,
                also: ALSO[control.id],
                go: () => goFormat(option.value, control.id),
              }
            );
          })
          .filter(Boolean),
      ];
    });
  }
  function ribbonEntries() {
    const place = say("Đồ thị", "Chart");
    return SPCChartTools.ribbonGroups().flatMap((group) =>
      [...group.querySelectorAll("button[data-command]")].map((button) => {
        const command = button.dataset.command;
        return {
          name: button.title || textOf(button),
          place,
          also: ALSO[command],
          go: () => goRibbon("chart", `[data-command="${command}"]`),
        };
      }),
    );
  }
  const menuEntries = () =>
    ["outMenu", "repMenu"].flatMap((id) => {
      const place = id === "outMenu" ? say("Xuất", "Export") : say("Báo cáo", "Report");
      return [...byId(id).querySelectorAll("button:not(.subBtn, .subBack)")].map((button) => ({
        name: textOf(button),
        place,
        also: ALSO[button.id],
        go: () => goMenu(button),
      }));
    });
  const fileEntries = () =>
    [...document.querySelectorAll("#filePage nav button:not(#fileBack), #draftsOn")].map((element) => ({
      name: textOf(element.id === "draftsOn" ? element.parentElement : element),
      place: say("Tệp", "File"),
      also: ALSO[element.id],
      go: () => {
        window.SPCFilePage.open();
        mark(element);
      },
    }));
  const headerEntries = () =>
    [
      ...["undo", "redo", "saveChart", "present", "chartMore"].map(byId),
      ...document.querySelectorAll("#viewBar button"),
    ].map((button) => ({
      name: textOf(button) || button.title || button.getAttribute("aria-label"),
      place: say("Trên đồ thị", "Above the chart"),
      also: ALSO[button.id || button.dataset.view],
      go: () => whenThere(() => button, mark),
    }));
  const toolEntries = () =>
    SPCMenu.TABS.flatMap((tab) =>
      tab[3].flatMap((group) =>
        group[2]
          .filter((item) => item[0][0] === "@")
          .map((item) => ({
            name: say(item[2], item[1]),
            place: say(tab[2], tab[1]),
            go: () => goRibbon(tab[0], `[data-tool="${item[0].slice(1)}"]`),
          })),
      ),
    );
  /* without a chart its commands are still found, with a word on what is missing */
  const WAITING = [
    ["note", "Thêm ghi chú", "Add a note"],
    ["line", "Thêm đường tham chiếu", "Add a reference line"],
    ["legend", "Chú giải", "Legend"],
    ["grid", "Lưới", "Grid"],
    ["labels", "Nhãn số", "Values"],
    ["format", "Định dạng đồ thị", "Format the chart"],
    ["edWidth", "Độ dày đường", "Line width"],
    ["edColor", "Màu đường", "Line colour"],
    ["png", "Xuất ảnh PNG", "Export as PNG"],
    ["xlsOut", "Xuất Excel", "Export to Excel"],
    ["pptOut", "Xuất PowerPoint", "Export to PowerPoint"],
    ["saveChart", "Lưu thay đổi", "Save changes"],
    ["present", "Trình chiếu", "Present"],
  ];
  function places() {
    const always = [
      ...panelEntries("pData", 0, say("Dữ liệu", "Data")),
      ...panelEntries("pSet", 1, say("Thiết lập", "Setup")),
      ...toolEntries(),
      ...fileEntries(),
    ];
    if (!SPCChartTools.hasChart()) {
      const place = say("Cần mở đồ thị", "Needs a chart");
      return [
        ...always,
        ...WAITING.map(([key, vietnamese, english]) => ({
          name: say(vietnamese, english),
          place,
          also: ALSO[key],
          go: needsChart,
        })),
      ];
    }
    return [
      ...ribbonEntries(),
      ...always,
      ...(SPCChartTools.isSheet() ? [] : formatEntries()),
      ...menuEntries(),
      ...headerEntries(),
    ].filter(
      (entry, index, all) =>
        all.findIndex((other) => other.name === entry.name && other.place === entry.place) === index,
    );
  }

  /* ---- finding: every word must begin a word of the entry; the name counts more than other words */
  const wordsOf = (text) =>
    plain(text)
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
  /* Japanese and Chinese put no space between words, and Korean adds endings: a part may stand anywhere */
  const NO_SPACES = /[\u1100-\u11ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/;
  const startsWord = (text, part) => {
    const words = ` ${wordsOf(text).join(" ")}`;
    return NO_SPACES.test(part) ? words.includes(part) : words.includes(" " + part);
  };
  function scoreOf(parts, name, others = "") {
    const phrase = parts.join(" ");
    const clean = wordsOf(name).join(" ");
    if (clean === phrase) {
      return 100;
    }
    if (clean.startsWith(phrase)) {
      return 90;
    }
    if (` ${clean}`.includes(" " + phrase)) {
      return 80;
    }
    if (parts.every((part) => startsWord(name, part))) {
      return 60;
    }
    if (startsWord(others, phrase)) {
      return 50;
    }
    return parts.every((part) => startsWord(name + " " + others, part)) ? 30 : 0;
  }
  /* "màu" asks for a colour and not for "mẫu": a name with the same marks on its letters goes first */
  const sameMarks = (name, typed) => name.toLowerCase().normalize("NFC").includes(typed);
  const rank = (list, parts, limit, typed) =>
    list
      .map((entry) => {
        const score = scoreOf(parts, entry.name, entry.also);
        const bonus =
          (sameMarks(entry.name, typed) ? 12 : typed !== plain(typed) ? -35 : 0) +
          (startsWord(entry.also || "", parts.join(" ")) ? 12 : 0);
        return { ...entry, score: score && score + bonus - entry.name.length / 50 };
      })
      .filter((entry) => entry.score > 0)
      .sort((first, second) => second.score - first.score)
      .slice(0, limit);
  function chartEntries() {
    return Object.keys(SPCMenu.place).map((type) => ({
      name: SPCMenu.nameOf(type),
      place: say(SPCMenu.place[type][0][2], SPCMenu.place[type][0][1]),
      also: SPCMenu.wordsFor(type),
      type,
      go: () => goChart(type),
    }));
  }
  /* sections of Help: the heading, or the words in its text */
  function helpEntries(parts) {
    return window
      .SPCHelpSections()
      .map((section) => {
        /* a section is found by its own heading, not only because its article is found */
        const own = section.heading || section.title;
        const inHeading = parts.some((part) => startsWord(own, part))
          ? scoreOf(parts, own, section.title)
          : 0;
        const isSource = /^(Nguồn|Sources?)$/.test(section.heading);
        const inText = parts.every((part) => startsWord(section.text, part))
          ? startsWord(section.text, parts.join(" "))
            ? 25
            : 10
          : 0;
        return {
          name: section.heading ? `${section.title} › ${section.heading}` : section.title,
          place: "",
          score: Math.max(inHeading, isSource ? inText / 5 : inText),
          go: () => SPCUI.help(section.topic, { section: section.index, words: parts }),
        };
      })
      .filter((entry) => entry.score > 0)
      .sort((first, second) => second.score - first.score)
      .slice(0, 6);
  }
  /* Help comes first only when it fits clearly better */
  const topOf = (group) => group.rows[0].score - (group.isHelp ? 30 : 0);
  window.SPCSearch = {
    plain,
    mark,
    /* groups of results, the best group first */
    find(text, recent) {
      const parts = wordsOf(text);
      if (!parts.length) {
        return [
          {
            title: say("Mở gần đây", "Recent"),
            rows: chartEntries()
              .filter((entry) => recent.includes(entry.type))
              .sort((first, second) => recent.indexOf(first.type) - recent.indexOf(second.type)),
          },
        ];
      }
      const typed = text.trim().toLowerCase().normalize("NFC");
      const exactType = chartEntries().filter((entry) => entry.type === parts.join(""));
      const charts = [
        ...exactType.map((entry) => ({ ...entry, score: 100 })),
        ...rank(chartEntries(), parts, 8, typed).filter((entry) => entry.type !== exactType[0]?.type),
      ];
      /* the same name twice ("Lưới" the gridlines, "Lưới" the chart): with a chart open its own tool goes first */
      const chartGroup = { title: say("Đồ thị", "Charts"), rows: charts };
      const tools = { title: say("Công cụ", "Tools"), rows: rank(places(), parts, 7, typed) };
      return [
        ...(SPCChartTools.hasChart() ? [tools, chartGroup] : [chartGroup, tools]),
        { title: say("Trợ giúp", "Help"), rows: helpEntries(parts), isHelp: true },
      ]
        .filter((group) => group.rows.length)
        .sort((first, second) => topOf(second) - topOf(first));
    },
  };
})();
