/* New machine project: stages, checklist, tools. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCApp = window.SPCApp;
  const SPCExamples = window.SPCExamples;
  const pairText = SPCApp.pair;
  const flatText = SPCApp.flat;
  const createElement = (tag, textContent, children) =>
    Object.assign(
      document.createElement(tag),
      textContent
        ? {
            textContent,
          }
        : {},
      children || {},
    );
  const readStored = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch (error) {
      return fallback;
    }
  };
  const writeStored = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {}
  };
  const showChart = () =>
    byId("type").scrollIntoView({
      block: "nearest",
    });
  const loadSample = (example, flatTextResult) => {
    const item = window.SPCDatasets.localize(example);
    SPCApp.sample(item.csv, flatTextResult, item.type, item.v);
  };
  const ROLES = {
    pe: ["Process", "Quy trình"],
    qe: ["Quality", "Quality"],
    pm: ["Maintenance (PM)", "Bảo trì (PM)"],
    rd: ["Product / end-product testing", "Sản phẩm / thử nghiệm sản phẩm cuối"],
  };
  const PHASES = [
    [
      "idea",
      "Idea",
      "Ý tưởng",
      "Do we need a machine, and how many?",
      "Có cần máy không, cần mấy máy?",
      "The number of machines and the target cycle time are agreed.",
      "Đã chốt số máy và chu kỳ mục tiêu.",
      [
        [
          "pe",
          1,
          "Demand for 3 years, product mix, number of change-overs",
          "Sản lượng 3 năm, cơ cấu mã hàng, số lần đổi mã",
        ],
        [
          "pe",
          0,
          "OEE of the present machine: can improvement replace the purchase?",
          "OEE máy hiện có: cải tiến có thay được việc mua mới không?",
        ],
        [
          "qe",
          0,
          "Biggest defects of the present process that the new machine must remove",
          "Lỗi lớn nhất hiện nay mà máy mới phải loại bỏ",
        ],
        [
          "pm",
          1,
          "Floor load, ceiling height, route into the plant; power, air, water, exhaust",
          "Tải trọng sàn, chiều cao trần, đường đưa máy vào; điện, khí, nước, hút thải",
        ],
        [
          "rd",
          0,
          "Coming products and sizes the machine must accept",
          "Sản phẩm và kích thước sắp có mà máy phải làm được",
        ],
      ],
      [
        ["machneed", "machneed"],
        ["oee", "oee"],
      ],
    ],
    [
      "spec",
      "Specification",
      "Spec mua máy (URS)",
      "Write what can be measured and accepted.",
      "Viết yêu cầu đo được, nghiệm thu được.",
      "Every requirement has a limit, a test method and a number of parts.",
      "Mỗi yêu cầu đều có giới hạn, cách thử và số chi tiết thử.",
      [
        [
          "qe",
          1,
          "Acceptance criteria: Cm / Cmk, number of parts, which gauge, who pays for a repeat",
          "Tiêu chí nghiệm thu: Cm / Cmk, số chi tiết, thiết bị đo nào, ai trả tiền khi thử lại",
        ],
        [
          "pe",
          1,
          "Cycle time with real parts, availability, how stops are counted",
          "Chu kỳ với chi tiết thật, độ sẵn sàng, cách tính lúc dừng",
        ],
        [
          "pm",
          1,
          "MTBF, MTTR, access for repair, standard components, documents and language",
          "MTBF, MTTR, chỗ thao tác sửa chữa, linh kiện thông dụng, tài liệu và ngôn ngữ",
        ],
        [
          "rd",
          1,
          "Critical characteristics of the product and tolerance chain",
          "Đặc tính tới hạn của sản phẩm và chuỗi dung sai",
        ],
        [
          "qe",
          0,
          "Data output: part record, alarm log, link to the plant system",
          "Xuất dữ liệu: hồ sơ từng chi tiết, nhật ký lỗi, kết nối hệ thống nhà máy",
        ],
        [
          "pm",
          1,
          "Safety: guards, interlocks, energy lock-out; check whether the machine needs a legal safety inspection",
          "An toàn: che chắn, khoá liên động, khoá nguồn năng lượng; kiểm xem máy có thuộc diện phải kiểm định an toàn không",
        ],
      ],
      [
        ["tolstack", "tolstack"],
        ["gatereport", "gatereport"],
        ["demoplan", null],
      ],
    ],
    [
      "vendor",
      "Suppliers",
      "Trao đổi, chọn nhà thầu",
      "Compare on the same criteria.",
      "So các nhà thầu trên cùng tiêu chí.",
      "All must-have criteria are met; the team agrees on the weights.",
      "Đạt mọi điều kiện bắt buộc; cả nhóm thống nhất trọng số.",
      [
        [
          "pe",
          1,
          "Answer to every line of the specification: yes / no / deviation, in writing",
          "Trả lời từng dòng spec: đạt / không / sai khác, bằng văn bản",
        ],
        [
          "rd",
          0,
          "Trial with your own parts on a similar machine",
          "Chạy thử chi tiết của mình trên máy tương tự",
        ],
        [
          "pm",
          1,
          "Spare part price and delivery time, local service, response time",
          "Giá và thời gian giao phụ tùng, dịch vụ tại chỗ, thời gian phản hồi",
        ],
        ["qe", 0, "Visit a factory that already uses this machine", "Thăm một nhà máy đang dùng máy này"],
        [
          "pe",
          1,
          "Contract: payment linked to FAT, SAT and release; penalty if capability or output is missed",
          "Hợp đồng: thanh toán gắn với FAT, SAT, release; phạt khi thiếu năng lực hoặc sản lượng",
        ],
      ],
      [
        ["vendorscore", "vendorscore"],
        ["tco", "tco"],
      ],
    ],
    [
      "design",
      "Design and simulation",
      "Thiết kế, mô phỏng",
      "Remove risks while they are still on paper.",
      "Loại rủi ro khi còn trên giấy.",
      "No high risk without action; the simulation reaches the output.",
      "Không còn rủi ro cao thiếu biện pháp; mô phỏng đủ sản lượng.",
      [
        [
          "qe",
          1,
          "FMEA with all four engineers; error-proofing at the high risks",
          "FMEA có đủ 4 kỹ sư; chống sai lỗi ở các rủi ro cao",
        ],
        [
          "pe",
          1,
          "Simulate the line with breakdowns and buffers",
          "Mô phỏng dây chuyền có tính máy hỏng và đệm",
        ],
        [
          "pm",
          0,
          "Repair access on the 3D model; list of wear parts with expected life",
          "Chỗ thao tác sửa chữa trên mô hình 3D; danh mục chi tiết mòn và tuổi thọ dự kiến",
        ],
        [
          "rd",
          0,
          "Clamping and force do not damage or deform the product",
          "Kẹp và lực ép không làm hỏng, biến dạng sản phẩm",
        ],
        [
          "qe",
          0,
          "Reference parts and limit samples (good, bad, borderline) ordered for FAT",
          "Đặt mẫu chuẩn và mẫu giới hạn (tốt, hỏng, sát ranh) để dùng ở FAT",
        ],
      ],
      [
        ["fmeasheet", "fmeasheet"],
        ["linesim", "linesim"],
        ["tolstack", "tolstack"],
      ],
    ],
    [
      "fat",
      "FAT",
      "FAT (nghiệm thu tại nhà thầu)",
      "Prove it before it ships.",
      "Chứng minh trước khi chở máy đi.",
      "Gauge, capability and run all pass; open items have owner and date.",
      "Thiết bị đo, năng lực, chạy thử đều đạt; việc tồn có người và hạn.",
      [
        [
          "qe",
          1,
          "Gauge first (Cg / Cgk), then Cmk with at least 50 parts in a row",
          "Kiểm thiết bị đo trước (Cg / Cgk), rồi mới tính Cmk với ít nhất 50 chi tiết liên tiếp",
        ],
        [
          "pe",
          1,
          "Continuous run with real parts, record every stop",
          "Chạy liên tục bằng chi tiết thật, ghi mọi lần dừng",
        ],
        [
          "rd",
          1,
          "Known bad parts are rejected; good parts are not damaged",
          "Mẫu hỏng biết trước phải bị loại; hàng tốt không bị làm hỏng",
        ],
        [
          "pm",
          1,
          "Emergency stop, interlocks, restart after power and air failure",
          "Dừng khẩn cấp, khoá liên động, khởi động lại sau mất điện, mất khí",
        ],
        [
          "pm",
          0,
          "Backup of PLC program and parameters; drawings as built",
          "Bản sao chương trình PLC và thông số; bản vẽ đúng như máy thật",
        ],
        [
          "qe",
          0,
          "Keep the 50 measured parts: measure the same parts again at SAT",
          "Giữ 50 chi tiết đã đo: đo lại chính các chi tiết này ở SAT",
        ],
        [
          "pm",
          1,
          "Write down software, PLC and parameter versions of the accepted run",
          "Ghi phiên bản phần mềm, PLC và bộ thông số của lần chạy được chấp nhận",
        ],
      ],
      [
        ["gaugesheet", "gaugesheet"],
        ["relreport", "fat"],
        ["runtest", "runfat"],
        ["punchlist", "punchlist"],
      ],
    ],
    [
      "sat",
      "SAT",
      "SAT (nghiệm thu tại nhà máy)",
      "Is it still as good after transport?",
      "Sau vận chuyển, lắp đặt, máy còn tốt như cũ không?",
      "No requirement that passed at FAT fails now.",
      "Không yêu cầu nào đạt ở FAT mà nay hỏng.",
      [
        [
          "pm",
          1,
          "Levelling, alignment, real power, air and water under load",
          "Cân máy, căn chỉnh, điện khí nước thật khi có tải",
        ],
        [
          "qe",
          1,
          "Repeat Cmk and compare with FAT: mean shift or wider spread?",
          "Làm lại Cmk, so với FAT: dịch tâm hay tăng phân tán?",
        ],
        [
          "pe",
          1,
          "Run with plant operators, real material, machines before and after connected",
          "Chạy với công nhân, vật liệu thật, nối với máy trước và sau",
        ],
        [
          "pm",
          1,
          "Test the safety functions again in the installed position",
          "Thử lại các chức năng an toàn ở vị trí đã lắp",
        ],
        ["pe", 0, "Time a real change-over", "Bấm giờ một lần đổi mã thật"],
        ["rd", 0, "Function test of the product made at SAT", "Thử chức năng sản phẩm làm ra ở SAT"],
        [
          "pm",
          1,
          "Compare software, PLC and parameters with FAT; every change is explained",
          "So phiên bản phần mềm, PLC, thông số với FAT; mọi thay đổi đều có giải thích",
        ],
      ],
      [
        ["relreport", "sat"],
        ["runtest", "runsat"],
        ["grrsheet", "grrsheet"],
        ["gatereport", "gatereport"],
      ],
    ],
    [
      "object",
      "Object release (machine)",
      "Object release (nhận máy)",
      "All characteristics, all papers.",
      "Đủ mọi đặc tính, đủ hồ sơ.",
      "No open A item; every critical characteristic is capable.",
      "Hết việc loại A; mọi đặc tính tới hạn đều đạt.",
      [
        [
          "qe",
          1,
          "All critical characteristics on one page, each capable",
          "Mọi đặc tính tới hạn trên một trang, đặc tính nào cũng đạt",
        ],
        [
          "pm",
          1,
          "Spare parts on the shelf, PM plan in the system, training done",
          "Phụ tùng đã có trong kho, kế hoạch PM đã vào hệ thống, đã đào tạo",
        ],
        [
          "qe",
          1,
          "Calibration plan for every gauge on the machine",
          "Kế hoạch hiệu chuẩn cho mọi thiết bị đo trên máy",
        ],
        ["pe", 1, "Freeze the parameters; who may change them", "Chốt thông số máy; ai được phép đổi"],
        [
          "rd",
          0,
          "Endurance or life test of parts made on this machine",
          "Thử bền hoặc tuổi thọ chi tiết làm trên máy này",
        ],
      ],
      [
        ["charreport", "charreport"],
        ["punchlist", "punchlist"],
        ["gatereport", "gatereport"],
        ["lifesheet", null],
        ["guardband", null],
      ],
    ],
    [
      "line",
      "Line release",
      "Line release (cả dây chuyền)",
      "Production conditions, several days.",
      "Điều kiện sản xuất thật, nhiều ngày.",
      "Cpk and output reached over several shifts.",
      "Đủ Cpk và sản lượng qua nhiều ca.",
      [
        [
          "qe",
          1,
          "Cpk from about 125 parts over several shifts; control plan and reaction plan",
          "Cpk từ khoảng 125 chi tiết qua nhiều ca; kế hoạch kiểm soát và cách phản ứng khi lỗi",
        ],
        [
          "pe",
          1,
          "Run at the planned rate for the agreed time; OEE",
          "Chạy đúng nhịp kế hoạch trong thời gian đã thống nhất; OEE",
        ],
        ["qe", 0, "Inspectors OK / NG tested", "Đánh giá người kiểm OK / NG"],
        [
          "pm",
          0,
          "Stops of the first weeks: Pareto and fixes",
          "Các lần dừng những tuần đầu: Pareto và khắc phục",
        ],
        [
          "rd",
          1,
          "Product approval by the customer or the design owner",
          "Khách hàng hoặc người phụ trách thiết kế duyệt sản phẩm",
        ],
      ],
      [
        ["procreport", "procreport"],
        ["oee", "oee"],
        ["shiftreport", null],
        ["agreesheet", null],
      ],
    ],
    [
      "sop",
      "SOP (start of production)",
      "SOP (chạy hàng loạt)",
      "Keep it good.",
      "Giữ cho máy luôn tốt.",
      "Charts, PM interval and owners are in daily use.",
      "Biểu đồ, chu kỳ PM, người phụ trách đã dùng hằng ngày.",
      [
        [
          "pe",
          1,
          "Control chart at the machine; rule for tool wear",
          "Biểu đồ kiểm soát tại máy; quy tắc khi dao, đá mòn",
        ],
        [
          "pm",
          1,
          "Replacement interval of wear parts from real life data",
          "Chu kỳ thay chi tiết mòn tính từ dữ liệu tuổi thọ thật",
        ],
        [
          "qe",
          1,
          "Check at start of shift; check the gauge regularly",
          "Kiểm đầu ca; kiểm thiết bị đo định kỳ",
        ],
        ["rd", 0, "Field returns linked to machine and date", "Hàng trả về truy được đến máy và ngày"],
        [
          "pe",
          0,
          "Lessons learned written into the next specification",
          "Bài học rút ra được ghi vào spec lần sau",
        ],
      ],
      [
        ["acceptchart", "acceptchart"],
        ["gaugestable", "gaugestable"],
        ["pminterval", "pminterval"],
        ["shiftreport", null],
        ["lifesheet", null],
        ["imr", null],
      ],
    ],
  ];
  const BLANK = {
    at: "idea",
    role: "",
    mc: "",
    part: "",
    who: "",
    lsl: "",
    usl: "",
    cyc: "",
    cgk: "",
  };
  const project = Object.assign({ ...BLANK, done: {} }, readStored("spc-tracker-project", {}));
  if (!project.done || typeof project.done != "object") {
    project.done = {};
  }
  if (!PHASES.some((phase) => phase[0] === project.at)) {
    project.at = "idea";
  }
  const saveProject = () => writeStored("spc-tracker-project", project);
  document.addEventListener("spc:forget", () => Object.assign(project, BLANK, { done: {} }));
  const projectPanel = byId("project");
  const parseNumber = (cell) =>
    String(cell || "").trim() ? Number(String(cell).trim().replace(",", ".")) : NaN;
  const toleranceWidth = () => {
    const difference = parseNumber(project.usl) - parseNumber(project.lsl);
    if (difference > 0) {
      return String(+difference.toPrecision(10));
    } else {
      return "";
    }
  };
  const REPORT_INPUTS = {
    relreport: ["lsl", "usl", "cgk"],
    procreport: ["lsl", "usl"],
    acceptchart: ["lsl", "usl"],
    guardband: ["lsl", "usl"],
    gaugesheet: ["tol"],
    gaugestable: ["tol"],
    grrsheet: ["tol"],
    runtest: ["c"],
    charreport: ["cgk"],
  };
  const fillProjectInputs = (index) =>
    SPCApp.fillInputs(
      Object.fromEntries(
        [
          ["mc", project.mc],
          ["part", project.part],
          ["who", project.who],
          ...(REPORT_INPUTS[index] || []).map((value) => [
            value,
            value === "tol" ? toleranceWidth() : value === "c" ? project.cyc : project[value],
          ]),
        ].filter((item) => item[1]),
      ),
    );
  const chartName = (type) => {
    const element = byId("type").querySelector(`option[value="${type}"]`);
    if (window.Extra.types[type]) {
      return ((type) => pairText(...window.Extra.types[type].name))(type);
    } else if (element) {
      return element.textContent;
    } else {
      return type;
    }
  };
  function renderProject() {
    const open = projectPanel.open;
    projectPanel.replaceChildren(
      createElement(
        "summary",
        pairText("New machine project: from idea to SOP", "Dự án máy mới: ý tưởng đến SOP"),
      ),
    );
    projectPanel.open = open;
    const container3 = createElement("div", "", {
      className: "row",
    });
    [
      ["mc", "Machine / project", "Máy / dự án"],
      ["part", "Part", "Chi tiết"],
      ["who", "Prepared by", "Người lập"],
      ["lsl", "LSL of the key characteristic", "LSL đặc tính chính"],
      ["usl", "USL", "USL"],
      ["cyc", "Specified cycle time (s)", "Chu kỳ trong spec (giây)"],
      ["cgk", "Cgk of the gauge", "Cgk thiết bị đo"],
    ].forEach(([index, part, part2]) => {
      const label = createElement("label");
      const input = createElement("input", "", {
        value: project[index],
        maxLength: 60,
      });
      input.dataset.p = index;
      input.oninput = () => {
        project[index] = input.value;
        saveProject();
      };
      label.append(createElement("span", pairText(part, part2)), input);
      container3.append(label);
    });
    projectPanel.append(
      container3,
      createElement(
        "p",
        pairText(
          "Type once: filled into every report opened from here with your data. Kept on this computer only.",
          "Nhập một lần: tự điền vào mọi báo cáo mở từ đây bằng dữ liệu của bạn. Chỉ lưu trên máy này.",
        ),
        {
          className: "info",
        },
      ),
    );
    const container4 = createElement("div", "", {
      className: "stages",
    });
    PHASES.forEach((phase, index) => {
      const validPhaseEntryCount = phase[7].filter((item, index) => project.done[phase[0] + index]).length;
      const button = createElement(
        "button",
        `${index + 1}. ${pairText(phase[1], phase[2])} ${validPhaseEntryCount}/${phase[7].length}`,
        {
          type: "button",
          className:
            (phase[0] === project.at ? "on" : "") + (validPhaseEntryCount === phase[7].length ? " full" : ""),
        },
      );
      button.dataset.stage = phase[0];
      button.setAttribute("aria-pressed", phase[0] === project.at);
      button.onclick = () => {
        project.at = phase[0];
        saveProject();
        renderProject();
        const element = projectPanel.querySelector(`[data-stage="${phase[0]}"]`);
        if (element) {
          element.focus();
        }
      };
      container4.append(button);
    });
    projectPanel.append(container4);
    const match = PHASES.find((phase) => phase[0] === project.at) || PHASES[0];
    const container = createElement("div", "", {
      className: "task",
    });
    const select = createElement("select", "", {
      id: "projectRole",
    });
    select.setAttribute("aria-label", flatText(pairText("Role", "Vai trò")));
    select.append(
      new Option(flatText(pairText("All four engineers", "Cả bốn kỹ sư")), ""),
      ...Object.entries(ROLES).map(([key, entries]) => new Option(flatText(pairText(...entries)), key)),
    );
    select.value = project.role;
    select.onchange = () => {
      project.role = select.value;
      saveProject();
      renderProject();
    };
    container.append(
      createElement("b", pairText(match[1], match[2])),
      createElement("p", pairText(match[3], match[4])),
      select,
    );
    match[7].forEach(([position, part, part2, part3], index) => {
      if (project.role && position !== project.role) {
        return;
      }
      const label = createElement("label", "", {
        className: "check todo",
      });
      const input = createElement("input", "", {
        type: "checkbox",
        checked: !!project.done[match[0] + index],
      });
      input.onchange = () => {
        if (input.checked) {
          project.done[match[0] + index] = 1;
        } else {
          delete project.done[match[0] + index];
        }
        saveProject();
        renderProject();
      };
      const span = createElement("span", pairText(part2, part3));
      span.prepend(createElement("em", pairText(...ROLES[position]) + (part ? " ●" : "")), " ");
      label.append(input, " ", span);
      container.append(label);
    });
    container.append(
      createElement(
        "p",
        "✔ " + pairText("Go on when: ", "Qua chặng khi: ") + " " + pairText(match[5], match[6]),
        {
          className: "gate",
        },
      ),
      createElement(
        "p",
        pairText(
          "Suggested checklist written for this app from general practice, not taken from a standard. Your company or customer procedure comes first.",
          "Danh mục gợi ý do ứng dụng tự soạn theo thực hành chung, không trích từ tiêu chuẩn nào. Quy trình của công ty hoặc khách hàng luôn được ưu tiên.",
        ),
        {
          className: "info",
        },
      ),
    );
    projectPanel.append(container);
    const container2 = createElement("div", "", {
      className: "task",
    });
    container2.append(createElement("b", pairText("Tools for this stage", "Công cụ cho chặng này")));
    match[8].forEach(([part, index]) => {
      const container = createElement("div", "", {
        className: "tool",
      });
      const button = createElement("button", chartName(part), {
        type: "button",
        title: flatText(pairText("Open with the data loaded now", "Mở với dữ liệu đang có")),
      });
      button.dataset.open = part;
      button.onclick = () => {
        SPCApp.open(part);
        fillProjectInputs(part);
        showChart();
      };
      container.append(button);
      if (index) {
        const button = createElement("button", "▶ " + pairText("sample", "mẫu"), {
          type: "button",
          className: "mini",
          title: flatText(
            pairText(
              "Load sample data (replaces the table loaded now)",
              "Nạp dữ liệu mẫu (thay bảng đang mở)",
            ),
          ),
        });
        button.dataset.example = index;
        button.onclick = () => {
          loadSample(
            SPCExamples.project[index],
            flatText(
              pairText(
                "Sample: laser drill project (assumed numbers)",
                "Mẫu: dự án máy khoan laser (số giả định)",
              ),
            ),
          );
          fillProjectInputs();
          showChart();
        };
        container.append(button);
      }
      container2.append(container);
    });
    const validMatchEntry = match[7].filter((item, index) => !project.done[match[0] + index]);
    const button = createElement(
      "button",
      pairText("Turn unfinished checks into an open-item list", "Đưa mục chưa xong thành danh sách việc tồn"),
      {
        type: "button",
      },
    );
    button.id = "projectOpenItems";
    button.disabled = !validMatchEntry.length;
    button.onclick = () => {
      const say = (english, vietnamese) =>
        SPCLanguage.one(SPCApp.language(), english, vietnamese).replace(/[\t\n]/g, " ");
      SPCApp.sample(
        [
          [
            say("Item", "Nội dung"),
            say("Class", "Mức"),
            say("Owner", "Phụ trách"),
            say("Due", "Hạn"),
            say("Status", "Trạng thái"),
          ].join("\t"),
          ...validMatchEntry.map((row) => {
            return [
              say(row[2], row[3]),
              row[1] ? "A" : "B",
              say(...ROLES[row[0]]),
              "",
              say("open", "chưa làm"),
            ].join("\t");
          }),
        ].join("\n"),
        flatText(pairText(match[1], match[2])),
        "punchlist",
        {},
      );
      fillProjectInputs();
      showChart();
    };
    container2.append(
      button,
      createElement(
        "p",
        pairText("▶ replaces the table loaded now. ● = must-have.", "▶ thay bảng đang mở. ● = bắt buộc."),
        {
          className: "info",
        },
      ),
    );
    projectPanel.append(container2);
  }
  const examplesPanel = byId("examples");
  let selectedIndustry = readStored("spc-tracker-industry", "");
  function renderExamples() {
    const open = examplesPanel.open;
    const items = [...new Map(SPCExamples.cases.map((value) => [value.g[0], value.g])).values()];
    if (!items.some((item) => item[0] === selectedIndustry)) {
      selectedIndustry = "";
    }
    examplesPanel.replaceChildren(
      createElement("summary", pairText("Examples by process", "Ví dụ theo công đoạn")),
    );
    examplesPanel.open = open;
    const select = createElement("select", "", {
      id: "industry",
    });
    select.setAttribute("aria-label", flatText(pairText("Process", "Công đoạn")));
    select.append(
      new Option(flatText(pairText("Choose a process…", "Chọn công đoạn…")), ""),
      ...items.map((item) => new Option(flatText(pairText(...item)), item[0])),
    );
    select.value = selectedIndustry;
    select.onchange = () => {
      selectedIndustry = select.value;
      writeStored("spc-tracker-industry", selectedIndustry);
      renderExamples();
    };
    examplesPanel.append(select);
    if (selectedIndustry) {
      examplesPanel.append(
        createElement(
          "p",
          pairText(
            "Numbers and limits are assumed. Opening a case replaces the table loaded now.",
            "Dữ liệu và giới hạn là giả định. Mở tình huống sẽ thay bảng đang mở.",
          ),
          {
            className: "info",
          },
        ),
      );
      SPCExamples.cases
        .filter((value) => value.g[0] === selectedIndustry)
        .forEach((validCase) => {
          const container = createElement("div", "", {
            className: "task",
          });
          const button = createElement(
            "button",
            "▶ " + pairText("Open with sample data", "Mở với dữ liệu mẫu"),
            {
              type: "button",
            },
          );
          const details = createElement("details");
          button.dataset.case = validCase.id;
          button.onclick = () => {
            loadSample(validCase, flatText(pairText(...validCase.name)));
            showChart();
          };
          container.append(
            createElement("b", pairText(...validCase.name)),
            createElement("p", pairText(...validCase.ask)),
            button,
          );
          validCase.also
            .filter(
              (item) => window.Extra.types[item] || byId("type").querySelector(`option[value="${item}"]`),
            )
            .forEach((item) => {
              const button = createElement("button", chartName(item), {
                type: "button",
              });
              button.onclick = () => {
                SPCApp.open(item);
                showChart();
              };
              container.append(button);
            });
          details.append(
            createElement("summary", pairText("Show the answer", "Xem lời giải")),
            createElement("p", pairText(...validCase.ans)),
          );
          [
            [["Background: ", "Bối cảnh: "], validCase.why],
            [["To do: ", "Nên làm: "], validCase.act],
            [["Common mistake: ", "Hay nhầm: "], validCase.trap],
          ].forEach(([heading, text]) => {
            const paragraph = createElement("p");
            paragraph.append(
              createElement("b", pairText(...heading)),
              pairText(...[].concat(text, text).slice(0, 2)),
            );
            details.append(paragraph);
          });
          container.append(details);
          examplesPanel.append(container);
        });
    }
  }
  const renderAll = () => {
    renderProject();
    renderExamples();
  };
  renderAll();
  window.SPCProject = PHASES;
  new MutationObserver(renderAll).observe(byId("lang"), {
    childList: true,
    characterData: true,
    subtree: true,
  });
})();
