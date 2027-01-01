/* New machine project: stages, checklist, tools. */
(function () {
  "use strict";

  const byId = (e) => document.getElementById(e);
  const SPCApp = window.SPCApp;
  const SPCExamples = window.SPCExamples;
  const a = SPCApp.pair;
  const i = SPCApp.flat;
  const h = (e, textContent, n) =>
    Object.assign(
      document.createElement(e),
      textContent
        ? {
            textContent,
          }
        : {},
      n || {},
    );
  const r = (e, t) => {
    try {
      return JSON.parse(localStorage.getItem(e)) || t;
    } catch (e) {
      return t;
    }
  };
  const c = (e, t) => {
    try {
      localStorage.setItem(e, JSON.stringify(t));
    } catch (e) {}
  };
  const o = () =>
    byId("type").scrollIntoView({
      block: "nearest",
    });
  const s = (e, n) => {
    SPCApp.sample(e.csv, n, e.type, e.v);
  };
  const p = {
    pe: ["Process", "Quy trình"],
    qe: ["Quality", "Quality"],
    pm: ["Maintenance (PM)", "Bảo trì (PM)"],
    rd: ["Product / end-product testing", "Sản phẩm / thử nghiệm sản phẩm cuối"],
  };
  const l = [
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
  const m = Object.assign(
    {
      at: "idea",
      role: "",
      mc: "",
      part: "",
      who: "",
      lsl: "",
      usl: "",
      cyc: "",
      cgk: "",
      done: {},
    },
    r("spc-tracker-project", {}),
  );
  if (!m.done || typeof m.done != "object") {
    m.done = {};
  }
  if (!l.some((e) => e[0] === m.at)) {
    m.at = "idea";
  }
  const u = () => c("spc-tracker-project", m);
  const g = byId("project");
  const d = (e) => (String(e || "").trim() ? Number(String(e).trim().replace(",", ".")) : NaN);
  const y = () => {
    const e = d(m.usl) - d(m.lsl);
    if (e > 0) {
      return String(+e.toPrecision(10));
    } else {
      return "";
    }
  };
  const f = {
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
  const k = (e) =>
    SPCApp.fillInputs(
      Object.fromEntries(
        [
          ["mc", m.mc],
          ["part", m.part],
          ["who", m.who],
          ...(f[e] || []).map((e) => [e, e === "tol" ? y() : e === "c" ? m.cyc : m[e]]),
        ].filter((e) => e[1]),
      ),
    );
  const v = (t) => {
    const n = byId("type").querySelector(`option[value="${t}"]`);
    if (window.Extra.types[t]) {
      return ((e) => a(...window.Extra.types[e].name))(t);
    } else if (n) {
      return n.textContent;
    } else {
      return t;
    }
  };
  function b() {
    const e = g.open;
    g.replaceChildren(
      h("summary", a("New machine project: from idea to SOP", "Dự án máy mới: ý tưởng đến SOP")),
    );
    g.open = e;
    const r = h("div", "", {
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
    ].forEach(([e, t, n]) => {
      const i = h("label");
      const c = h("input", "", {
        value: m[e],
        maxLength: 60,
      });
      c.dataset.p = e;
      c.oninput = () => {
        m[e] = c.value;
        u();
      };
      i.append(h("span", a(t, n)), c);
      r.append(i);
    });
    g.append(
      r,
      h(
        "p",
        a(
          "Type once: filled into every report opened from here with your data. Kept on this computer only.",
          "Nhập một lần: tự điền vào mọi báo cáo mở từ đây bằng dữ liệu của bạn. Chỉ lưu trên máy này.",
        ),
        {
          className: "info",
        },
      ),
    );
    const c = h("div", "", {
      className: "stages",
    });
    l.forEach((e, t) => {
      const n = e[7].filter((t, n) => m.done[e[0] + n]).length;
      const i = h("button", `${t + 1}. ${a(e[1], e[2])} ${n}/${e[7].length}`, {
        type: "button",
        className: (e[0] === m.at ? "on" : "") + (n === e[7].length ? " full" : ""),
      });
      i.dataset.stage = e[0];
      i.setAttribute("aria-pressed", e[0] === m.at);
      i.onclick = () => {
        m.at = e[0];
        u();
        b();
        const t = g.querySelector(`[data-stage="${e[0]}"]`);
        if (t) {
          t.focus();
        }
      };
      c.append(i);
    });
    g.append(c);
    const d = l.find((e) => e[0] === m.at) || l[0];
    const y = h("div", "", {
      className: "task",
    });
    const f = h("select", "", {
      id: "projectRole",
    });
    f.setAttribute("aria-label", i(a("Role", "Vai trò")));
    f.append(
      new Option(i(a("All four engineers", "Cả bốn kỹ sư")), ""),
      ...Object.entries(p).map(([e, t]) => new Option(i(a(...t)), e)),
    );
    f.value = m.role;
    f.onchange = () => {
      m.role = f.value;
      u();
      b();
    };
    y.append(h("b", a(d[1], d[2])), h("p", a(d[3], d[4])), f);
    d[7].forEach(([e, t, n, i], r) => {
      if (m.role && e !== m.role) {
        return;
      }
      const c = h("label", "", {
        className: "check todo",
      });
      const o = h("input", "", {
        type: "checkbox",
        checked: !!m.done[d[0] + r],
      });
      o.onchange = () => {
        if (o.checked) {
          m.done[d[0] + r] = 1;
        } else {
          delete m.done[d[0] + r];
        }
        u();
        b();
      };
      const s = h("span", a(n, i));
      s.prepend(h("em", a(...p[e]) + (t ? " ●" : "")), " ");
      c.append(o, " ", s);
      y.append(c);
    });
    y.append(
      h("p", "✔ " + a("Go on when: ", "Qua chặng khi: ") + " " + a(d[5], d[6]), {
        className: "gate",
      }),
      h(
        "p",
        a(
          "Suggested checklist written for this app from general practice, not taken from a standard. Your company or customer procedure comes first.",
          "Danh mục gợi ý do ứng dụng tự soạn theo thực hành chung, không trích từ tiêu chuẩn nào. Quy trình của công ty hoặc khách hàng luôn được ưu tiên.",
        ),
        {
          className: "info",
        },
      ),
    );
    g.append(y);
    const w = h("div", "", {
      className: "task",
    });
    w.append(h("b", a("Tools for this stage", "Công cụ cho chặng này")));
    d[8].forEach(([e, r]) => {
      const c = h("div", "", {
        className: "tool",
      });
      const p = h("button", v(e), {
        type: "button",
        title: i(a("Open with the data loaded now", "Mở với dữ liệu đang có")),
      });
      p.dataset.open = e;
      p.onclick = () => {
        SPCApp.open(e);
        k(e);
        o();
      };
      c.append(p);
      if (r) {
        const e = h("button", "▶ " + a("sample", "mẫu"), {
          type: "button",
          className: "mini",
          title: i(
            a("Load sample data (replaces the table loaded now)", "Nạp dữ liệu mẫu (thay bảng đang mở)"),
          ),
        });
        e.dataset.example = r;
        e.onclick = () => {
          s(
            SPCExamples.project[r],
            i(
              a(
                "Sample: grinding machine project (assumed numbers)",
                "Mẫu: dự án máy mài trục (số giả định)",
              ),
            ),
          );
          k();
          o();
        };
        c.append(e);
      }
      w.append(c);
    });
    const C = d[7].filter((e, t) => !m.done[d[0] + t]);
    const S = h(
      "button",
      a("Turn unfinished checks into an open-item list", "Đưa mục chưa xong thành danh sách việc tồn"),
      {
        type: "button",
      },
    );
    S.id = "projectOpenItems";
    S.disabled = !C.length;
    S.onclick = () => {
      const e = a("en", "vi") !== "en";
      SPCApp.sample(
        [
          (e
            ? ["Nội dung", "Mức", "Phụ trách", "Hạn", "Trạng thái"]
            : ["Item", "Class", "Owner", "Due", "Status"]
          ).join("\t"),
          ...C.map((t) => {
            var n;
            return [
              ((n = e ? t[3] : t[2]), String(n).replace(/[\t\n]/g, " ")),
              t[1] ? "A" : "B",
              p[t[0]][e ? 1 : 0],
              "",
              e ? "chưa làm" : "open",
            ].join("\t");
          }),
        ].join("\n"),
        i(a(d[1], d[2])),
        "punchlist",
        {},
      );
      k();
      o();
    };
    w.append(
      S,
      h("p", a("▶ replaces the table loaded now. ● = must-have.", "▶ thay bảng đang mở. ● = bắt buộc."), {
        className: "info",
      }),
    );
    g.append(w);
  }
  const w = byId("examples");
  let C = r("spc-tracker-industry", "");
  function S() {
    const r = w.open;
    const p = [...new Map(SPCExamples.cases.map((e) => [e.g[0], e.g])).values()];
    if (!p.some((e) => e[0] === C)) {
      C = "";
    }
    w.replaceChildren(h("summary", a("Examples by industry", "Ví dụ theo ngành")));
    w.open = r;
    const l = h("select", "", {
      id: "industry",
    });
    l.setAttribute("aria-label", i(a("Industry", "Ngành")));
    l.append(
      new Option(i(a("Choose an industry…", "Chọn ngành…")), ""),
      ...p.map((e) => new Option(i(a(...e)), e[0])),
    );
    l.value = C;
    l.onchange = () => {
      C = l.value;
      c("spc-tracker-industry", C);
      S();
    };
    w.append(l);
    if (C) {
      w.append(
        h(
          "p",
          a(
            "Numbers and limits are assumed. Opening a case replaces the table loaded now.",
            "Dữ liệu và giới hạn là giả định. Mở tình huống sẽ thay bảng đang mở.",
          ),
          {
            className: "info",
          },
        ),
      );
      SPCExamples.cases
        .filter((e) => e.g[0] === C)
        .forEach((n) => {
          const r = h("div", "", {
            className: "task",
          });
          const c = h("button", "▶ " + a("Open with sample data", "Mở với dữ liệu mẫu"), {
            type: "button",
          });
          const p = h("details");
          const l = a("en", "vi") !== "en";
          c.dataset.case = n.id;
          c.onclick = () => {
            s(n, i(a(...n.name)));
            o();
          };
          r.append(h("b", a(...n.name)), h("p", a(...n.ask)), c);
          n.also
            .filter((t) => window.Extra.types[t] || byId("type").querySelector(`option[value="${t}"]`))
            .forEach((e) => {
              const n = h("button", v(e), {
                type: "button",
              });
              n.onclick = () => {
                SPCApp.open(e);
                o();
              };
              r.append(n);
            });
          p.append(h("summary", a("Show the answer", "Xem lời giải")), h("p", a(...n.ans)));
          if (l) {
            [
              ["Bối cảnh: ", n.why],
              ["Nên làm: ", n.act],
              ["Hay nhầm: ", n.trap],
            ].forEach(([e, t]) => {
              const n = h("p");
              n.append(h("b", e), t);
              p.append(n);
            });
          }
          r.append(p);
          w.append(r);
        });
    }
  }
  const T = () => {
    b();
    S();
  };
  T();
  window.SPCProject = l;
  new MutationObserver(T).observe(byId("lang"), {
    childList: true,
    characterData: true,
    subtree: true,
  });
})();
