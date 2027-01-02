/* SPC Tracker. Chart menu: tabs by purpose, groups inside each tab, search over every chart. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCApp = window.SPCApp;
  const TABS = [
    [
      "home",
      "Home",
      "Trang chủ",
      [
        [
          "Control charts",
          "Kiểm soát",
          [
            ["imr", "I-MR", "I-MR"],
            ["xbar", "Xbar-R", "Xbar-R"],
            ["attr", "p / np / c / u", "p / np / c / u"],
          ],
          [],
        ],
        [
          "Capability",
          "Năng lực",
          [
            ["capreport", "Cpk report", "Báo cáo Cpk"],
            ["capsummary", "Cpk summary", "Cpk tổng hợp"],
            ["cmk", "Machine Cmk", "Cmk máy"],
          ],
          [],
        ],
        [
          "Gauge",
          "Hệ thống đo",
          [
            ["gage", "Gage R&R", "Gage R&R"],
            ["gagetype1", "Cg / Cgk", "Cg / Cgk"],
          ],
          [],
        ],
        [
          "Charts",
          "Đồ thị",
          [
            ["line", "Line", "Đường"],
            ["bar", "Bar", "Cột"],
            ["hist", "Histogram", "Phân bố"],
            ["scatter", "Scatter", "Điểm"],
            ["box", "Boxplot", "Hộp"],
            ["pareto", "Pareto", "Pareto"],
          ],
          [],
        ],
        [
          "Compare",
          "So sánh",
          [
            ["ttest2", "t-test", "Hai mẫu"],
            ["anova1", "ANOVA", "ANOVA"],
            ["regress", "Regression", "Hồi quy"],
          ],
          [],
        ],
        [
          "Other",
          "Khác",
          [
            ["doe", "DOE", "DOE"],
            ["weibullan", "Weibull", "Weibull"],
            ["surf", "3D surface", "Mặt 3D"],
          ],
          [],
        ],
        [
          "Suggestions",
          "Gợi ý",
          [
            ["@tasks", "By task", "Công việc"],
            ["@ai", "AI", "AI"],
          ],
          [],
        ],
      ],
      "",
      "",
    ],
    [
      "spc",
      "Control",
      "Kiểm soát",
      [
        [
          "Measured data",
          "Dữ liệu đo",
          [
            ["imr", "I-MR", "I-MR"],
            ["xbar", "Xbar-R", "Xbar-R"],
            ["threeway", "Three-way", "Three-way"],
          ],
          [],
        ],
        [
          "Small shifts",
          "Độ lệch nhỏ",
          [
            ["ma", "Moving average", "Trung bình trượt"],
            ["ewma", "EWMA", "EWMA"],
            ["cusum", "CUSUM", "CUSUM"],
          ],
          [],
        ],
        ["Defects", "Dữ liệu lỗi", [["attr", "p / np / c / u", "p / np / c / u"]], []],
        [
          "Special cases",
          "Trường hợp riêng",
          [
            ["shortrun", "Short run", "Loạt ngắn"],
            ["acceptchart", "Acceptance", "Chấp nhận"],
            ["runchart", "Run chart", "Run chart"],
          ],
          [],
        ],
      ],
      "Monitor a process over time and separate special causes from normal variation.",
      "Theo dõi quá trình theo thời gian, tách nguyên nhân bất thường khỏi dao động thông thường.",
    ],
    [
      "cap",
      "Capability",
      "Năng lực",
      [
        [
          "Reports",
          "Báo cáo",
          [
            ["capreport", "Cpk report", "Báo cáo Cpk"],
            ["capsummary", "Cpk summary", "Cpk tổng hợp"],
            ["procreport", "Monthly report", "Báo cáo tháng"],
            ["charreport", "Multi-feature", "Nhiều đặc tính"],
          ],
          [],
        ],
        [
          "Machine",
          "Máy",
          [
            ["cmk", "Machine Cmk", "Cmk máy"],
            ["relreport", "Release", "Release máy"],
          ],
          [],
        ],
        [
          "Period & sigma",
          "Kỳ & mức sigma",
          [
            ["cpkmonth", "By period", "Theo kỳ"],
            ["capsigma", "Sigma level", "Mức sigma"],
          ],
          [],
        ],
        [
          "Special data",
          "Dữ liệu đặc biệt",
          [
            ["boxcox", "Box-Cox", "Box-Cox"],
            ["johnson", "Johnson", "Johnson"],
            ["capbatch", "Batches", "Nhiều lô"],
          ],
          [],
        ],
        [
          "Tolerance",
          "Dung sai",
          [
            ["tolstack", "Stack-up", "Chuỗi dung sai"],
            ["tolint", "Interval", "Khoảng dung sai"],
          ],
          [],
        ],
      ],
      "Compare the process or machine spread with its specification limits.",
      "So độ phân tán của quá trình hoặc máy với giới hạn kỹ thuật.",
    ],
    [
      "msa",
      "Measurement",
      "Hệ thống đo",
      [
        [
          "Gauge",
          "Thiết bị đo",
          [
            ["gagetype1", "Cg / Cgk", "Cg / Cgk"],
            ["gaugesheet", "Cgk report", "Báo cáo Cgk"],
            ["linearity", "Linearity", "Tuyến tính"],
            ["gaugestable", "Stability", "Độ ổn định"],
          ],
          [],
        ],
        [
          "Gage R&R",
          "Gage R&R",
          [
            ["gage", "Gage R&R", "Gage R&R"],
            ["grrsheet", "R&R report", "Báo cáo R&R"],
            ["gagetype3", "Type 3", "Type 3"],
            ["gagenested", "Nested", "Lồng"],
          ],
          [],
        ],
        [
          "Inspectors",
          "Người kiểm",
          [
            ["agreement", "Agreement", "Đồng thuận"],
            ["agreesheet", "Report", "Báo cáo"],
          ],
          [],
        ],
        [
          "Uncertainty",
          "Độ không đảm bảo",
          [
            ["uncert", "Budget", "Ngân sách U"],
            ["gumbudget", "GUM table", "Bảng GUM"],
            ["guardband", "Guard band", "Vùng bảo vệ"],
          ],
          [],
        ],
        [
          "Calibration & labs",
          "Hiệu chuẩn & liên phòng",
          [
            ["calib", "Calibration", "Hiệu chuẩn"],
            ["enscore", "En score", "Số En"],
            ["zscore", "z-score", "Điểm z"],
          ],
          [],
        ],
      ],
      "Prove that gauges and inspectors are good enough before trusting the data.",
      "Chứng minh thiết bị đo và người kiểm đủ tin cậy trước khi dùng dữ liệu.",
    ],
    [
      "test",
      "Tests & DOE",
      "Kiểm định & DOE",
      [
        [
          "Means",
          "Trung bình",
          [
            ["ttest1", "1 sample", "Một mẫu"],
            ["ttest2", "2 samples", "Hai mẫu"],
            ["paired", "Paired", "Ghép cặp"],
          ],
          ["sumtest"],
        ],
        [
          "ANOVA",
          "ANOVA",
          [
            ["anova1", "One-way", "Một yếu tố"],
            ["anova2", "Two-way", "Hai yếu tố"],
          ],
          ["nestedanova", "rmanova", "ancova", "glm"],
        ],
        [
          "Variance & proportion",
          "Phương sai & tỉ lệ",
          [
            ["vartest", "Variances", "Phương sai"],
            ["prop", "Proportions", "Tỉ lệ"],
            ["chisq", "Chi-square", "Khi bình phương"],
          ],
          ["var1", "gof"],
        ],
        [
          "Nonparametric",
          "Phi tham số",
          [
            ["nonpar", "Groups", "Nhiều nhóm"],
            ["wilcoxon", "Wilcoxon", "Wilcoxon"],
          ],
          [],
        ],
        [
          "Relation",
          "Mối liên hệ",
          [
            ["regress", "Regression", "Hồi quy"],
            ["corr", "Correlation", "Tương quan"],
          ],
          ["logistic", "refcurve"],
        ],
        [
          "Data",
          "Dữ liệu",
          [
            ["describe", "Summary", "Mô tả"],
            ["grubbs", "Outlier", "Ngoại lai"],
            ["power", "Sample size", "Cỡ mẫu"],
          ],
          [],
        ],
        [
          "DOE design",
          "Thiết kế DOE",
          [
            ["doeplan", "2-level", "2 mức"],
            ["rsmplan", "CCD / BBD", "CCD / BBD"],
            ["mixplan", "Mixture", "Hỗn hợp"],
          ],
          [],
        ],
        [
          "DOE analysis",
          "Phân tích DOE",
          [
            ["doe", "2-level", "2 mức"],
            ["rsm", "Response surface", "Mặt đáp ứng"],
            ["mixture", "Mixture", "Hỗn hợp"],
            ["splitplot", "Split-plot", "Split-plot"],
          ],
          [],
        ],
        [
          "DOE effects",
          "Hiệu ứng DOE",
          [
            ["maineffects", "Main effects", "Hiệu ứng chính"],
            ["interaction", "Interaction", "Tương tác"],
            ["multivari", "Multi-vari", "Multi-vari"],
          ],
          [],
        ],
        ["DOE optimisation", "Tối ưu DOE", [["optimizer", "Multi-response", "Nhiều đáp ứng"]], []],
      ],
      "Check whether a difference is real, and plan experiments to find the best settings.",
      "Kiểm tra khác biệt có thật hay không và lập thí nghiệm tìm điều kiện tốt nhất.",
    ],
    [
      "life",
      "Life & distributions",
      "Tuổi thọ & phân bố",
      [
        [
          "Life data",
          "Dữ liệu tuổi thọ",
          [
            ["weibullan", "Weibull", "Weibull"],
            ["weibayes", "Weibayes", "Weibayes"],
            ["lifesheet", "Life report", "Báo cáo tuổi thọ"],
          ],
          [],
        ],
        [
          "Accelerated test",
          "Thử gia tốc",
          [
            ["altplan", "Analysis", "Phân tích"],
            ["accfactor", "Factor", "Hệ số"],
          ],
          [],
        ],
        [
          "Test plan",
          "Kế hoạch thử",
          [
            ["demoplan", "Pass / fail", "Đạt / hỏng"],
            ["sprtplan", "SPRT", "SPRT"],
          ],
          [],
        ],
        [
          "Fit",
          "Khớp phân bố",
          [
            ["distfit", "Fit", "Khớp"],
            ["distrank", "Best fit", "Khớp nhất"],
            ["qq", "Q-Q", "Q-Q"],
            ["paretotails", "Pareto tails", "Đuôi Pareto"],
          ],
          [],
        ],
        [
          "Density",
          "Mật độ",
          [
            ["kde", "Kernel", "Hạt nhân"],
            ["ecdf", "ECDF", "ECDF"],
            ["gmm", "Gaussian mix", "Hỗn hợp Gauss"],
          ],
          [],
        ],
        [
          "Theory",
          "Lý thuyết",
          [
            ["distplot", "Curve", "Đường phân bố"],
            ["probcalc", "Probability", "Tính xác suất"],
            ["bivar", "Bivariate", "Hai biến"],
            ["copula", "Copula", "Copula"],
          ],
          [],
        ],
      ],
      "Estimate product life and find the distribution that fits the data.",
      "Ước lượng tuổi thọ sản phẩm và tìm phân bố phù hợp với dữ liệu.",
    ],
    [
      "qual",
      "Quality & projects",
      "Chất lượng & dự án",
      [
        [
          "Problem solving",
          "Phân tích lỗi",
          [
            ["pareto", "Pareto", "Pareto"],
            ["fishbone", "Fishbone", "Xương cá"],
          ],
          [],
        ],
        [
          "Production",
          "Sản xuất",
          [
            ["aql", "AQL", "AQL"],
            ["oee", "OEE", "OEE"],
            ["shiftreport", "Shift start", "Đầu ca"],
          ],
          ["concession", "trainsheet"],
        ],
        [
          "Machine planning",
          "Lập kế hoạch máy",
          [
            ["@project", "Project", "Dự án"],
            ["machneed", "Capacity", "Số máy"],
            ["vendorscore", "Suppliers", "Nhà thầu"],
            ["fmeasheet", "FMEA", "FMEA"],
          ],
          ["tco", "linesim"],
        ],
        [
          "Acceptance & release",
          "Nghiệm thu & release",
          [
            ["runtest", "FAT / SAT", "FAT / SAT"],
            ["gatereport", "Gates", "Theo chặng"],
            ["punchlist", "Open items", "Việc tồn"],
            ["pminterval", "PM interval", "Chu kỳ PM"],
          ],
          [],
        ],
      ],
      "Find main causes, control inspection and lead a new machine from idea to SOP.",
      "Tìm nguyên nhân chính, quản lý kiểm tra và dẫn dắt máy mới từ ý tưởng đến SOP.",
    ],
    [
      "plots",
      "2D & 3D charts",
      "Đồ thị 2D & 3D",
      [
        [
          "Line & point",
          "Đường & điểm",
          [
            ["line", "Line", "Đường"],
            ["scatter", "Scatter", "Điểm"],
            ["bubble", "Bubble", "Bong bóng"],
          ],
          ["stairs", "area", "stem", "gscatter", "swarm", "binscatter", "comet"],
        ],
        [
          "Bar & share",
          "Cột & tỉ trọng",
          [
            ["bar", "Bar", "Cột"],
            ["barh", "Bar (h)", "Cột ngang"],
            ["barstack", "Stacked", "Cột chồng"],
            ["pie", "Pie", "Tròn"],
          ],
          ["donut"],
        ],
        [
          "Spread",
          "Phân tán",
          [
            ["hist", "Histogram", "Histogram"],
            ["box", "Boxplot", "Hộp"],
            ["violin", "Violin", "Violin"],
          ],
          ["hist2", "scatterhist", "raincloud", "variability"],
        ],
        [
          "Many variables",
          "Nhiều biến",
          [
            ["heatmap", "Heatmap", "Heatmap"],
            ["plotmatrix", "Matrix", "Ma trận"],
            ["parallel", "Parallel", "Song song"],
          ],
          ["andrews", "glyph", "biplot", "wordcloud", "bubblecloud"],
        ],
        [
          "Contour & image",
          "Đường mức & ảnh",
          [
            ["contour", "Contour", "Đường mức"],
            ["imagesc", "Image", "Ảnh"],
          ],
          ["contourline", "fcontour", "pcolor", "spy", "quiver", "feather", "streamline"],
        ],
        [
          "Polar & function",
          "Toạ độ cực & hàm số",
          [
            ["polarplot", "Polar", "Cực"],
            ["func", "y = f(x)", "y = f(x)"],
            ["fft", "FFT", "FFT"],
          ],
          ["polarscatter", "polarbubble", "polarhist", "compass", "fpolar", "fimplicit"],
        ],
        [
          "3D surface & mesh",
          "Mặt & lưới 3D",
          [
            ["surf", "Surface", "Mặt"],
            ["mesh", "Mesh", "Lưới"],
            ["surfc", "With contour", "Kèm đường mức"],
          ],
          ["surfl", "fsurf", "fimplicit3", "waterfall", "ribbon", "contour3", "meshc", "meshz", "fmesh"],
        ],
        [
          "3D points & volume",
          "Điểm & khối 3D",
          [
            ["scatter3", "Scatter", "Phân tán"],
            ["plot3", "Line", "Đường"],
            ["bar3", "3D bar", "Cột 3D"],
            ["slice", "Slices", "Lát cắt"],
          ],
          ["bubble3", "swarm3", "fplot3", "comet3", "bar3h", "stem3", "quiver3", "coneplot", "streamtube"],
        ],
      ],
      "Show data as it is, without a statistical conclusion.",
      "Trình bày dữ liệu trực quan, không kèm kết luận thống kê.",
    ],
  ];
  const bilingual = (english, vietnamese) => {
    const nowResult = SPCUI.now();
    if (nowResult === "both") {
      if (english === vietnamese) {
        return english;
      } else {
        return english + " · " + vietnamese;
      }
    } else {
      return one(english, vietnamese);
    }
  };
  const one = (english, vietnamese) => window.SPCLanguage.one(SPCUI.now(), english, vietnamese);
  const createElement = (tag, properties, ...children) => {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  };
  const place = {};
  TABS.slice(1).forEach((row) =>
    row[3].forEach((row2) =>
      [...row2[2].map((row) => row[0]), ...row2[3]].forEach((item) => {
        if (item[0] !== "@") {
          place[item] = [row, row2];
        }
      }),
    ),
  );
  const nameOf = (type) => byId("type").querySelector(`option[value="${type}"]`)?.textContent || type;
  function openChart(type) {
    SPCSave.guard(
      () => {
        SPCApp.open(type);
        setTimeout(SPCUI.toSetup, 30);
        remember(type);
        mark();
      },
      null,
      type === byId("type").value,
    );
  }
  const wrap = createElement("div", {
    className: "picker",
  });
  const bar = createElement("div", {
    className: "rtop",
  });
  wrap.setAttribute("role", "navigation");
  const list = createElement("div", {
    id: "ribbonTabs",
  });
  const nav = createElement("div", {
    id: "ribbon",
  });
  const pop = createElement("div", {
    id: "ribbonPop",
  });
  list.setAttribute("role", "tablist");
  nav.setAttribute("role", "tabpanel");
  pop.popover = "auto";
  const finder = createElement("div", { id: "finder" });
  const findOpen = createElement("button", { type: "button", id: "findOpen", className: "iconBtn" });
  findOpen.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg>';
  findOpen.setAttribute("aria-haspopup", "dialog");
  findOpen.setAttribute("aria-expanded", "false");
  finder.hidden = true;
  const find = createElement("input", {
    id: "chartFind",
    type: "search",
    autocomplete: "off",
  });
  const hits = createElement("div", {
    id: "chartHits",
  });
  hits.setAttribute("role", "listbox");
  find.setAttribute("role", "combobox");
  find.setAttribute("aria-controls", "chartHits");
  find.setAttribute("aria-expanded", "false");
  const findClose = createElement("button", { type: "button", id: "findClose", className: "iconBtn" });
  findClose.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  bar.append(list, finder, findOpen);
  finder.append(find, findClose);
  hits.popover = "manual";
  byId("langBox").before(bar);
  wrap.append(nav);
  document.querySelector("main").before(wrap);
  document.body.append(pop, hits);
  const fold = createElement("button", { type: "button", id: "ribbonFold" });
  wrap.append(fold);
  let cur = "home";
  let last = "";
  function put(popup, anchor, right) {
    popup.showPopover();
    const bounds = anchor.getBoundingClientRect();
    const offsetWidth = popup.offsetWidth;
    popup.style.left =
      Math.max(8, Math.min(innerWidth - offsetWidth - 8, right ? bounds.right - offsetWidth : bounds.left)) +
      "px";
    popup.style.top = bounds.bottom + 4 + "px";
    popup.style.maxHeight = innerHeight - bounds.bottom - 16 + "px";
  }
  const SPCInfo = window.SPCChartInfo;
  const SPCChartTools = window.SPCChartTools;
  /* the tab of the open chart; it is there only while a chart is drawn */
  const CHART_TAB = ["chart", "Chart", "Đồ thị"];
  const hasChartTab = () => SPCChartTools.hasChart() && SPCChartTools.ribbonGroups().length > 0;
  const shownTabs = () => (hasChartTab() ? [...TABS, CHART_TAB] : TABS);
  let tabsFrame = 0;
  const tabsWatch = new ResizeObserver(() => {
    cancelAnimationFrame(tabsFrame);
    tabsFrame = requestAnimationFrame(fitTabs);
  });
  function tabs() {
    list.setAttribute("aria-label", bilingual("Chart groups", "Nhóm đồ thị"));
    wrap.setAttribute("aria-label", bilingual("Ribbon", "Ribbon"));
    list.replaceChildren(
      ...shownTabs().map((tab) => {
        const button = createElement("button", {
          type: "button",
          textContent: one(tab[1], tab[2]),
          title: bilingual(tab[1], tab[2]),
          className: tab === CHART_TAB ? "ctx" : "",
          onclick: () => pressTab(tab[0]),
        });
        button.setAttribute("role", "tab");
        button.dataset.tab = tab[0];
        button.setAttribute("aria-controls", "ribbon");
        return button;
      }),
    );
    fitTabs();
    tabsWatch.disconnect();
    for (const tab of list.children) tabsWatch.observe(tab);
    tabsWatch.observe(list);
  }
  /* wider letters, as some readers set them: the tabs give up their space before one is cut off */
  function fitTabs() {
    list.classList.remove("close");
    list.classList.toggle("close", list.scrollWidth > list.clientWidth + 1);
  }
  list.addEventListener("keydown", (event) => {
    const setting = {
      ArrowRight: 1,
      ArrowLeft: -1,
    }[event.key];
    if (!setting) {
      return;
    }
    event.preventDefault();
    const items = [...list.children];
    const lastItem = items[(items.indexOf(document.activeElement) + setting + items.length) % items.length];
    pick(lastItem.dataset.tab);
    lastItem.focus();
  });
  /* folding: double click on a tab, Ctrl + F1 or the arrow. While folded a tab shows the ribbon until a command runs */
  let folded = false;
  try {
    folded = localStorage.getItem("spc-ribbon") === "folded";
  } catch (error) {}
  const isPeeking = () => document.body.classList.contains("peek");
  function peek(on) {
    document.body.classList.toggle("peek", folded && on);
    list
      .querySelectorAll("button")
      .forEach((button) =>
        folded
          ? button.setAttribute("aria-expanded", String(on && button.dataset.tab === cur))
          : button.removeAttribute("aria-expanded"),
      );
  }
  function setFold(value) {
    folded = value;
    document.body.classList.toggle("folded", folded);
    try {
      localStorage.setItem("spc-ribbon", folded ? "folded" : "open");
    } catch (error) {}
    peek(false);
    labelFold();
    pick(cur);
    window.dispatchEvent(new Event("resize"));
  }
  function labelFold() {
    const text = folded
      ? bilingual("Keep the ribbon open (Ctrl + F1)", "Ghim ribbon (Ctrl + F1)")
      : bilingual("Collapse the ribbon (Ctrl + F1)", "Thu gọn ribbon (Ctrl + F1)");
    fold.title = text;
    fold.setAttribute("aria-label", text);
    fold.innerHTML = folded
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';
  }
  fold.onclick = () => setFold(!folded);
  function pressTab(name) {
    const again = folded && isPeeking() && cur === name;
    pick(name);
    peek(!again);
    if (folded && !again) {
      pick(name);
    }
  }
  list.addEventListener("dblclick", (event) => event.target.closest("button") && setFold(!folded));
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.key === "F1") {
      event.preventDefault();
      setFold(!folded);
    } else if (event.key === "Escape" && isPeeking() && !document.querySelector("dialog[open]")) {
      peek(false);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      finder.hidden ? openFinder() : closeFinder();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (isPeeking() && !event.target.closest(".picker, #ribbonTabs, #ribbonPop, #chartEdit, .ctxMenu")) {
      peek(false);
    }
  });
  nav.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button && !button.hasAttribute("aria-haspopup")) {
      peek(false);
    }
  });
  const pageIds = (row) => [...row[2].map((item) => item[0]), ...row[3]];
  function ribbonButton([id, english, vietnamese]) {
    const button = createElement("button", { type: "button" });
    button.innerHTML = window.SPCIcons.svg(id);
    button.append(createElement("span", { textContent: one(english, vietnamese) }));
    if (id[0] === "@") {
      button.dataset.tool = id.slice(1);
      button.onclick = () => SPCUI.tool(id.slice(1));
    } else {
      button.dataset.go = id;
      button.title = nameOf(id);
      button.onclick = () => openChart(id);
    }
    return button;
  }
  let dense = false;
  function ribbonGroup(row, count) {
    const [english, vietnamese, items] = row;
    const current = byId("type").value;
    let visible = items.slice(0, count);
    const open = items.find((item) => item[0] === current);
    if (open && !visible.includes(open)) {
      visible = [...visible.slice(0, -1), open];
    }
    const title = bilingual("All in group: ", "Xem tất cả: ") + bilingual(english, vietnamese);
    const launcher = createElement("button", { type: "button", className: "launch", title });
    launcher.innerHTML = SPCChartTools.LAUNCHER;
    launcher.setAttribute("aria-label", title);
    launcher.setAttribute("aria-haspopup", "dialog");
    launcher.dataset.more = pageIds(row).join(" ");
    launcher.onclick = () => {
      if (SPCUI.closes(launcher)) {
        return pop.matches(":popover-open") && pop.hidePopover();
      }
      openGallery(row, launcher);
      launcher.setAttribute("aria-expanded", "true");
    };
    launcher.setAttribute("aria-expanded", "false");
    const buttons = visible.map(ribbonButton);
    const largeCount = dense ? 0 : buttons.length < 3 ? buttons.length : buttons.length % 2 ? 1 : 2;
    return groupBox(
      one(english, vietnamese),
      buttons.slice(0, largeCount),
      buttons.slice(largeCount),
      launcher,
    );
  }
  /* large commands first, the others small in two rows */
  function groupBox(name, large, small, launcher) {
    const columns = [];
    for (let index = 0; index < small.length; index += 2) {
      columns.push(createElement("div", { className: "stackCol" }, ...small.slice(index, index + 2)));
    }
    return createElement(
      "div",
      { className: "rg" },
      createElement("div", { className: "rr" }, ...large, ...columns),
      createElement(
        "div",
        { className: "foot" },
        createElement("span", { className: "rc", textContent: name, title: name }),
        ...(launcher ? [launcher] : []),
      ),
    );
  }
  /* gallery: every chart of a group with the question it answers and the data it needs */
  function openGallery(row, anchor) {
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", bilingual(row[0], row[1]));
    pop.replaceChildren(
      createElement("h2", { textContent: bilingual(row[0], row[1]) }),
      createElement(
        "div",
        { className: "galGrid" },
        ...pageIds(row).map((id) => {
          const tool = id[0] === "@";
          const entry = row[2].find((item) => item[0] === id);
          const button = createElement("button", {
            type: "button",
            className: "galItem",
            onclick: () => {
              pop.hidePopover();
              peek(false);
              tool ? SPCUI.tool(id.slice(1)) : openChart(id);
            },
          });
          button.innerHTML = window.SPCIcons.svg(id);
          const question = tool ? null : SPCInfo.question(id);
          const needs = tool ? null : SPCInfo.needs(id);
          button.append(
            createElement(
              "span",
              {},
              createElement("b", { textContent: tool ? bilingual(entry[1], entry[2]) : nameOf(id) }),
              ...(question ? [createElement("small", { textContent: one(...question) })] : []),
              ...(needs
                ? [createElement("small", { textContent: one("Data: ", "Dữ liệu: ") + one(...needs) })]
                : []),
            ),
          );
          if (!tool) {
            button.dataset.go = id;
            button.setAttribute("aria-pressed", String(byId("type").value === id));
          }
          return button;
        }),
      ),
    );
    put(pop, anchor.closest(".rg"));
    pop.querySelector("button").focus();
  }
  pop.addEventListener("beforetoggle", (event) => {
    if (event.newState === "closed") {
      nav
        .querySelectorAll('.launch[aria-expanded="true"]')
        .forEach((button) => button.setAttribute("aria-expanded", "false"));
    }
  });
  /* large buttons come in three widths, so their centres stand on a grid */
  function sizeButtons() {
    const buttons = [...nav.querySelectorAll(".rr > button")];
    buttons.forEach((button) => button.classList.remove("wide", "widest"));
    const widths = buttons.map((button) => button.querySelector("span").getBoundingClientRect().width);
    buttons.forEach((button, index) => {
      if (widths[index] > 48) {
        button.classList.add(widths[index] > 74 ? "widest" : "wide");
      }
    });
  }
  /* Tab goes from group to group, the arrow keys go through the commands of one group */
  const commandsOf = (group) => [...group.querySelectorAll("button:not([disabled])")];
  function setStops() {
    for (const group of nav.children) {
      group.setAttribute("role", "toolbar");
      group.setAttribute("aria-label", group.querySelector(".rc")?.textContent || "");
      const commands = commandsOf(group);
      const first = commands.find((button) => button.getAttribute("aria-pressed") === "true") || commands[0];
      for (const button of commands) button.tabIndex = button === first ? 0 : -1;
    }
  }
  nav.addEventListener("focusin", ({ target }) => {
    if (target.tagName !== "BUTTON") return;
    for (const button of commandsOf(target.closest(".rg"))) button.tabIndex = button === target ? 0 : -1;
  });
  nav.addEventListener("keydown", (event) => {
    if (event.target.tagName !== "BUTTON" || event.ctrlKey || event.altKey || event.metaKey) return;
    const commands = commandsOf(event.target.closest(".rg"));
    const { length } = commands;
    const place = commands.indexOf(event.target);
    const next = {
      ArrowRight: place + 1,
      ArrowDown: place + 1,
      ArrowLeft: place - 1,
      ArrowUp: place - 1,
      Home: 0,
      End: length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    commands[(next + length) % length].focus();
  });
  /* a narrow window shows fewer buttons in the fullest groups; the launcher still holds all of them */
  function fitRibbon(rows) {
    const counts = rows.map((row) => row[2].length);
    const paintGroups = () => (
      nav.replaceChildren(...rows.map((row, index) => ribbonGroup(row, counts[index]))),
      sizeButtons()
    );
    nav.classList.remove("tight");
    dense = false;
    nav.classList.remove("dense");
    paintGroups();
    /* a full tab first turns every command into a small one, then hides the last ones */
    if (nav.scrollWidth > nav.clientWidth + 1 && !matchMedia("(max-width: 1000px)").matches) {
      dense = true;
      nav.classList.add("dense");
      paintGroups();
    }
    for (let step = 0; step < 60 && nav.scrollWidth > nav.clientWidth + 1; step++) {
      const largest = Math.max(...counts);
      if (largest <= 1 || matchMedia("(max-width: 1000px)").matches) {
        break;
      }
      counts[counts.lastIndexOf(largest)]--;
      paintGroups();
    }
    nav.classList.toggle("tight", nav.scrollWidth > nav.clientWidth + 1);
  }
  function pick(rows) {
    const match = shownTabs().find((tab) => tab[0] === rows) || TABS[0];
    cur = match[0];
    nav.setAttribute("aria-label", bilingual(match[1], match[2]));
    if (match === CHART_TAB) {
      nav.classList.remove("dense");
      nav.classList.remove("tight");
      nav.replaceChildren(...SPCChartTools.ribbonGroups());
      sizeButtons();
    } else {
      fitRibbon(match[3]);
    }
    nav.scrollLeft = 0;
    setStops();
    mark();
    /* not scrollIntoView: since Chrome 153 the next Tab key goes on from there, past the link to the chart */
    const selected = list.querySelector("[aria-selected=true]")?.getBoundingClientRect();
    const shown = list.getBoundingClientRect();
    if (selected?.left < shown.left) list.scrollLeft += selected.left - shown.left;
    else if (selected?.right > shown.right) list.scrollLeft += selected.right - shown.right;
  }
  /* after each drawing: show or remove the chart tab, refresh its buttons, keep the focus */
  function refreshChartTab() {
    const has = hasChartTab();
    if (has !== !!list.querySelector('[data-tab="chart"]')) {
      const wanted = cur === "chart" && !has ? (place[byId("type").value] || [TABS[0]])[0][0] : cur;
      tabs();
      if (wanted !== cur) {
        return pick(wanted);
      }
      mark();
    }
    if (cur !== "chart") {
      return;
    }
    const active = nav.contains(document.activeElement) ? document.activeElement : null;
    const key = active && (active.dataset.mirror ? "mirror" : active.dataset.command ? "command" : "section");
    const value = key && active.dataset[key];
    nav.replaceChildren(...SPCChartTools.ribbonGroups());
    sizeButtons();
    setStops();
    if (value) {
      nav.querySelector(`[data-${key}="${value}"]`)?.focus();
    }
  }
  let refreshTimer = 0;
  const refreshLater = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshChartTab, 60);
  };
  document.addEventListener("spc:stats", refreshLater);
  document.addEventListener("spc:view", refreshChartTab);
  byId("type").addEventListener("change", refreshLater);
  pop.addEventListener("keydown", (event) => {
    const buttons = [...pop.querySelectorAll("button")];
    const position = buttons.indexOf(document.activeElement);
    const columns = getComputedStyle(pop.querySelector(".galGrid")).gridTemplateColumns.split(" ").length;
    const step = { ArrowDown: columns, ArrowUp: -columns, ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || position < 0) {
      return;
    }
    event.preventDefault();
    buttons[Math.max(0, Math.min(buttons.length - 1, position + step))].focus();
  });
  let shown = byId("type").value;
  function mark() {
    last = byId("type").value;
    list.querySelectorAll("button").forEach((button) => {
      const condition = button.dataset.tab === cur;
      button.setAttribute("aria-selected", String(condition));
      button.tabIndex = condition ? 0 : -1;
    });
    nav
      .querySelectorAll("[data-go]")
      .forEach((element) => element.setAttribute("aria-pressed", String(element.dataset.go === last)));
    nav
      .querySelectorAll("[data-more]")
      .forEach((element) =>
        element.classList.toggle("holds", element.dataset.more.split(" ").includes(last)),
      );
  }
  /* a chart opened elsewhere: show the tab that holds it */
  function follow() {
    const typeValue = byId("type").value;
    if (typeValue === shown) {
      if (typeValue !== last) {
        mark();
      }
      return;
    }
    shown = typeValue;
    const match = TABS.find((tab) => tab[0] === cur);
    if (!match) {
      return mark();
    }
    const here = match[3].some(
      (row) => row[2].some((row) => row[0] === typeValue) || row[3].includes(typeValue),
    );
    if (!here && place[typeValue]) {
      pick(place[typeValue][0][0]);
    } else {
      mark();
    }
  }
  setInterval(follow, 300);
  /* search */
  let sel = 0;
  const wordsFor = (type) => {
    const type2 = window.Extra.types[type];
    const placeEntry = place[type];
    return [
      type,
      type2 ? type2.fn + " " + type2.name.join(" ") : "",
      SPCInfo.words(type),
      placeEntry
        ? placeEntry[0][1] + " " + placeEntry[0][2] + " " + placeEntry[1][0] + " " + placeEntry[1][1]
        : "",
    ].join(" ");
  };
  const RECENT = "spc-recent";
  const recent = () => {
    try {
      return JSON.parse(localStorage.getItem(RECENT) || "[]").filter((id) => place[id]);
    } catch (error) {
      return [];
    }
  };
  function remember(type) {
    try {
      localStorage.setItem(
        RECENT,
        JSON.stringify([type, ...recent().filter((id) => id !== type)].slice(0, 6)),
      );
    } catch (error) {}
  }
  function search() {
    const groups = window.SPCSearch.find(find.value, recent());
    sel = 0;
    let number = 0;
    const line = (entry) => {
      const button = createElement(
        "button",
        {
          type: "button",
          tabIndex: -1,
          id: "hit-" + number++,
          onclick: () => {
            closeFinder();
            entry.go();
          },
        },
        createElement("span", { textContent: entry.name }),
        createElement("small", { textContent: entry.place }),
      );
      button.setAttribute("role", "option");
      if (entry.type) {
        button.dataset.id = entry.type;
      }
      return button;
    };
    hits.replaceChildren(
      ...groups.flatMap(({ title, rows }) =>
        rows.length
          ? [createElement("p", { className: "hitHead", textContent: title }), ...rows.map(line)]
          : [],
      ),
      ...(number || !find.value.trim()
        ? []
        : [
            createElement("p", {
              className: "info",
              textContent: bilingual("Nothing found.", "Không tìm thấy kết quả phù hợp."),
            }),
          ]),
    );
    placeHits();
    highlightHit();
  }
  /* the button grows sideways into an input, in the free part of the tab row */
  function openFinder() {
    const used = [...list.children].reduce((total, tab) => total + tab.offsetWidth, 16);
    const free = list.clientWidth + findOpen.offsetWidth - used;
    finder.classList.toggle("over", free < 240);
    finder.style.width = Math.max(240, Math.min(420, free < 240 ? 360 : free)) + "px";
    find.value = "";
    finder.hidden = false;
    findOpen.hidden = true;
    // a tab that the field covers, also in part, can be neither read nor pressed
    const left = finder.getBoundingClientRect().left;
    for (const tab of list.children) {
      tab.classList.toggle(
        "covered",
        finder.classList.contains("over") &&
          finder.getBoundingClientRect().top < tab.getBoundingClientRect().bottom &&
          finder.getBoundingClientRect().bottom > tab.getBoundingClientRect().top &&
          tab.getBoundingClientRect().right > left,
      );
    }
    findOpen.setAttribute("aria-expanded", "true");
    search();
    find.focus();
  }
  function closeFinder(focus) {
    if (finder.hidden) {
      return;
    }
    finder.hidden = true;
    for (const tab of list.children) tab.classList.remove("covered");
    findOpen.hidden = false;
    findOpen.setAttribute("aria-expanded", "false");
    hits.hidePopover();
    if (focus) {
      findOpen.focus();
    }
  }
  function placeHits() {
    const show = hits.childElementCount > 0;
    find.setAttribute("aria-expanded", String(show));
    if (!show) {
      return hits.matches(":popover-open") && hits.hidePopover();
    }
    if (!hits.matches(":popover-open")) {
      hits.showPopover();
    }
    const bounds = finder.getBoundingClientRect();
    hits.style.top = bounds.bottom + 4 + "px";
    hits.style.right = innerWidth - bounds.right + "px";
    hits.style.minWidth = bounds.width + "px";
  }
  const highlightHit = () => {
    [...hits.querySelectorAll("button")].forEach((item, index) => {
      item.setAttribute("aria-selected", String(index === sel));
      if (index === sel) {
        item.scrollIntoView({ block: "nearest" });
        find.setAttribute("aria-activedescendant", item.id);
      }
    });
  };
  findOpen.onclick = openFinder;
  findClose.onclick = () => closeFinder(true);
  document.addEventListener("pointerdown", (event) => {
    if (!finder.hidden && !finder.contains(event.target) && !hits.contains(event.target)) {
      closeFinder();
    }
  });
  find.oninput = search;
  hits.addEventListener("pointerdown", (event) => event.preventDefault());
  find.onkeydown = (event) => {
    const buttons = hits.querySelectorAll("button");
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (buttons.length) {
        sel = (sel + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
        highlightHit();
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      buttons[sel]?.click();
    } else if (event.key === "Escape") {
      event.stopPropagation();
      closeFinder(true);
    }
  };
  let fittedWidth = innerWidth;
  window.addEventListener("resize", (event) => {
    if (innerWidth !== fittedWidth) {
      fittedWidth = innerWidth;
      pick(cur);
    }
    if (event.detail !== "chart" && pop.matches(":popover-open")) {
      pop.hidePopover();
    }
  });
  byId("brand").onclick = () => pressTab("home");
  window.addEventListener("resize", (event) => {
    /* a drawn chart and the keyboard of a tablet also send this event: typing goes on */
    if (!finder.hidden && finder.contains(document.activeElement)) {
      placeHits();
    } else if (event.detail !== "chart") {
      closeFinder();
    }
  });
  window.SPCMenu = {
    TABS,
    place,
    go: openChart,
    /* a tab of the ribbon, also while the ribbon is folded */
    show: (name) => {
      pick(name);
      peek(true);
    },
    wordsFor,
    nameOf,
    pick,
    groupBox,
  };
  document.body.classList.toggle("folded", folded);
  SPCUI.onPaint.push(() => {
    const bilingualResult = bilingual(
      `Search ${Object.keys(place).length} charts and tests`,
      `Tìm trong ${Object.keys(place).length} đồ thị, kiểm định`,
    );
    find.placeholder = one("Search charts, commands, help", "Tìm đồ thị, lệnh, bài trợ giúp");
    findOpen.title = bilingual("Search (Ctrl + K)", "Tìm kiếm (Ctrl + K)");
    findOpen.setAttribute("aria-label", findOpen.title);
    findClose.title = bilingual("Close the search", "Đóng tìm kiếm");
    findClose.setAttribute("aria-label", findClose.title);
    byId("brand").title = bilingual("Home", "Trang chủ");
    labelFold();
    find.setAttribute("aria-label", bilingualResult);
    tabs();
    pick(cur);
  });
})();
