/* Chart suggestions by job task. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const tasksPanel = byId("tasks");
  const pairText = (english, vietnamese) => window.SPCApp.pair(english, vietnamese);
  const storageKey = "spc-tracker-task-role";
  const ROLES = {
    customer: [
      "Customer quality",
      "Chất lượng khách hàng",
      [
        [
          "Report capability to the customer",
          "Báo cáo năng lực quá trình cho khách hàng",
          "Cp, Cpk, Pp, Ppk, PPM with LSL/USL. Often 1.33 in series production and 1.67 for new or special characteristics, usually from 125 parts or more (25 groups of 5).",
          "Cp, Cpk, Pp, Ppk, PPM với LSL/USL. Thường gặp 1,33 khi chạy hàng loạt, 1,67 cho đặc tính mới hoặc đặc biệt, thường từ 125 chi tiết (25 nhóm × 5).",
          ["procreport", "capreport", "capsummary", "cpkmonth"],
        ],
        [
          "Prove the measuring system first",
          "Chứng minh hệ thống đo trước đã",
          "%GRR: up to 10% good, 10–30% conditional, above 30% not acceptable.",
          "%GRR: đến 10% tốt, 10–30% có điều kiện, trên 30% không đạt.",
          ["gage", "agreement"],
        ],
        [
          "Handle a complaint",
          "Xử lý khiếu nại",
          "Biggest causes, cause diagram, comparison before / after the fix.",
          "Nguyên nhân lớn nhất, sơ đồ nguyên nhân, so trước và sau khi khắc phục.",
          ["pareto", "fishbone", "ttest2", "prop"],
        ],
        [
          "Incoming or outgoing inspection",
          "Kiểm đầu vào hoặc đầu ra",
          "Sample size n and acceptance number c, producer and consumer risk.",
          "Cỡ mẫu n và số lỗi cho phép c, rủi ro người bán và người mua.",
          ["aql", "attr"],
        ],
        [
          "Ask for a concession",
          "Xin chấp nhận đặc biệt",
          "Capability not reached: data, risk, containment, signatures.",
          "Năng lực chưa đạt: dữ liệu, rủi ro, biện pháp chặn, chữ ký.",
          ["concession"],
        ],
      ],
    ],
    lab: [
      "Measurement lab",
      "Phòng đo",
      [
        [
          "Check one gauge on a reference part",
          "Kiểm một thiết bị đo trên mẫu chuẩn",
          "Cg, Cgk, often at least 1.33, about 50 repeats on one reference.",
          "Cg, Cgk, thường từ 1,33 trở lên, khoảng 50 lần đo lặp trên một mẫu chuẩn.",
          ["gaugesheet", "gagetype1"],
        ],
        [
          "Study the gauge with operators",
          "Đánh giá thiết bị đo cùng người đo",
          "%GRR and number of distinct categories; often 10 parts × 3 operators × 2–3 repeats.",
          "%GRR và số nhóm phân biệt được (ndc); thường 10 chi tiết × 3 người × 2–3 lần.",
          ["grrsheet", "gage", "gagetype3", "gagenested"],
        ],
        [
          "Bias over the measuring range",
          "Độ chệch trên cả dải đo",
          "Bias at each reference value and its slope.",
          "Độ chệch tại từng giá trị chuẩn và độ dốc.",
          ["linearity", "calib"],
        ],
        [
          "Measurement uncertainty",
          "Độ không đảm bảo đo",
          "u of each component, combined u, expanded U = k·u.",
          "u từng thành phần, u tổng hợp, U mở rộng = k·u.",
          ["uncert", "gumbudget"],
        ],
        [
          "Compare with other labs",
          "So với phòng đo khác",
          "En (up to 1 is satisfactory) and z (up to 2 is satisfactory).",
          "En (đến 1 là đạt) và z (đến 2 là đạt).",
          ["enscore", "zscore"],
        ],
        [
          "Watch the gauge over time",
          "Theo dõi thiết bị theo thời gian",
          "Measure the same check part daily; the chart shows drift.",
          "Đo cùng một mẫu kiểm mỗi ngày; biểu đồ cho thấy trôi số.",
          ["gaugestable", "imr", "ewma"],
        ],
      ],
    ],
    training: [
      "Training",
      "Đào tạo",
      [
        [
          "Explain mean, spread and shape",
          "Giải thích trung bình, độ phân tán, hình dạng",
          "Mean, median, standard deviation, histogram, normal curve.",
          "Trung bình, trung vị, độ lệch chuẩn, histogram, đường chuẩn.",
          ["hist", "describe", "distplot", "probcalc"],
        ],
        [
          "Common and special causes",
          "Nguyên nhân thường và nguyên nhân đặc biệt",
          "Control limits come from the data; spec limits come from the customer.",
          "Giới hạn kiểm soát tính từ dữ liệu; giới hạn kỹ thuật do khách hàng đặt.",
          ["imr", "xbar", "runchart"],
        ],
        [
          "Cp against Cpk",
          "Khác nhau giữa Cp và Cpk",
          "Move the mean or change the limits and see which number changes.",
          "Dời trung bình hoặc đổi giới hạn rồi xem số nào thay đổi.",
          ["capreport"],
        ],
        [
          "Certify inspectors who judge OK / NG",
          "Cấp chứng nhận người kiểm OK / NG",
          "Usually 25 samples for a quick check, 50 to certify, 2 to 3 rounds. Agreement with the standard and kappa; 0.9 and above is often called good, below 0.7 not acceptable.",
          "Thường 25 mẫu để kiểm nhanh, 50 mẫu để chứng nhận, chấm 2 đến 3 lần. Tỉ lệ khớp đáp án chuẩn và kappa; thường coi từ 0,9 là tốt, dưới 0,7 là không đạt.",
          ["agreesheet", "agreement"],
        ],
        [
          "Did the training help?",
          "Đào tạo có hiệu quả không?",
          "Same people, score before and after: paired test.",
          "Cùng một nhóm người, điểm trước và sau: kiểm định ghép cặp.",
          ["trainsheet", "paired", "wilcoxon"],
        ],
      ],
    ],
    rd: [
      "Product engineer / testing engineer (end product)",
      "Kỹ sư sản phẩm / thử nghiệm sản phẩm cuối",
      [
        [
          "How many samples?",
          "Cần bao nhiêu mẫu?",
          "Sample size to see a difference, or to prove reliability R with confidence C.",
          "Cỡ mẫu để thấy được chênh lệch, hoặc để chứng minh độ tin cậy R với mức tin cậy C.",
          ["power", "demoplan", "sprtplan"],
        ],
        [
          "Life of the product",
          "Tuổi thọ sản phẩm",
          "Weibull β, η, B10 with parts that have not failed; Weibayes when there are few failures.",
          "Weibull β, η, B10, tính cả mẫu chưa hỏng; ít mẫu hỏng thì dùng Weibayes.",
          ["lifesheet", "weibullan", "weibayes"],
        ],
        [
          "Shorten the test",
          "Rút ngắn thời gian thử",
          "Acceleration factor for temperature, humidity or load.",
          "Hệ số gia tốc theo nhiệt độ, độ ẩm hoặc tải.",
          ["accfactor", "altplan"],
        ],
        [
          "Find which factors matter",
          "Tìm yếu tố có ảnh hưởng",
          "Plan, run in random order, then effects and interactions; response surface for the best setting.",
          "Lập kế hoạch, chạy theo thứ tự ngẫu nhiên, rồi tính hiệu ứng và tương tác; mặt đáp ứng để tìm mức tốt nhất.",
          ["doeplan", "doe", "rsmplan", "rsm", "optimizer"],
        ],
        [
          "Compare designs or suppliers",
          "So thiết kế hoặc nhà cung cấp",
          "t test for 2 groups, ANOVA for 3 or more.",
          "Kiểm định t cho 2 nhóm, ANOVA từ 3 nhóm.",
          ["ttest2", "anova1", "vartest"],
        ],
        [
          "Set a tolerance from data",
          "Đặt dung sai từ dữ liệu",
          "Interval that holds 99% of the parts with 95% confidence.",
          "Khoảng chứa 99% chi tiết với độ tin cậy 95%.",
          ["tolint", "distrank"],
        ],
      ],
    ],
    maint: [
      "Maintenance engineer (PM)",
      "Kỹ sư bảo trì (PM)",
      [
        [
          "When to replace a spare part",
          "Thay phụ tùng sau bao lâu",
          "Weibull of the real life data, then the cheapest interval.",
          "Weibull từ dữ liệu tuổi thọ thật, rồi tính chu kỳ rẻ nhất.",
          ["lifesheet", "pminterval"],
        ],
        [
          "Where the machine time goes",
          "Giờ máy mất vào đâu",
          "OEE = availability × performance × quality.",
          "OEE = sẵn sàng × hiệu suất × chất lượng.",
          ["oee", "pareto"],
        ],
        [
          "Accept a machine: does it run without stopping?",
          "Nghiệm thu máy: chạy có dừng không?",
          "MTBF, MTTR, availability with a 90% limit.",
          "MTBF, MTTR, độ sẵn sàng, kèm cận tin cậy 90%.",
          ["runtest", "punchlist"],
        ],
        [
          "After a repair: is it as good as before?",
          "Sau sửa chữa: máy có tốt như cũ không?",
          "Cm, Cmk before and after; mean shift or wider spread.",
          "Cm, Cmk trước và sau; dịch tâm hay tăng phân tán.",
          ["relreport", "ttest2", "vartest"],
        ],
      ],
    ],
    process: [
      "Process engineer",
      "Kỹ sư quy trình",
      [
        [
          "Accept a new machine",
          "Nghiệm thu máy mới",
          "Cm, Cmk from about 50 parts made one after another; often at least 1.67.",
          "Cm, Cmk từ khoảng 50 chi tiết làm liên tiếp; thường từ 1,67 trở lên.",
          ["relreport", "charreport", "runtest", "gatereport", "cmk"],
        ],
        [
          "Several cavities or positions per sample",
          "Một lần lấy mẫu đo nhiều khoang, nhiều vị trí",
          "An ordinary X̄ chart gives many false alarms; three charts separate time from position.",
          "Biểu đồ X̄ thường hay báo động giả; three-way tách phần do thời gian và phần do vị trí.",
          ["threeway", "xbar"],
        ],
        [
          "Tool wear: when to adjust?",
          "Dao mòn: khi nào chỉnh?",
          "The mean may drift inside the acceptance limits.",
          "Trung bình được trôi trong giới hạn chấp nhận.",
          ["acceptchart", "ewma"],
        ],
        [
          "Plan a line",
          "Lập kế hoạch dây chuyền",
          "Number of machines, bottleneck, buffers.",
          "Số máy, điểm nghẽn, đệm.",
          ["machneed", "linesim", "fmeasheet"],
        ],
        [
          "Keep the process stable",
          "Giữ quá trình ổn định",
          "Control chart first; capability only means something when the process is stable.",
          "Làm biểu đồ kiểm soát trước; năng lực chỉ có nghĩa khi quá trình ổn định.",
          ["xbar", "imr", "attr", "shortrun", "cusum"],
        ],
        [
          "Capability of the process",
          "Năng lực của quá trình",
          "Cp, Cpk, Pp, Ppk; skewed data need another distribution or a transformation.",
          "Cp, Cpk, Pp, Ppk; dữ liệu lệch thì cần phân bố khác hoặc biến đổi.",
          ["capreport", "capbatch", "capsigma", "boxcox"],
        ],
        [
          "Find where the variation comes from",
          "Tìm nguồn gây biến động",
          "Between batches, machines, shifts or positions.",
          "Giữa lô, máy, ca hoặc vị trí.",
          ["multivari", "nestedanova", "box", "anova1"],
        ],
        [
          "Set the best parameters",
          "Chọn thông số cài đặt tốt nhất",
          "Two-level experiment first, then response surface.",
          "Thí nghiệm hai mức trước, sau đó mặt đáp ứng.",
          ["doeplan", "doe", "rsm"],
        ],
      ],
    ],
  };
  let selectedRole = "";
  try {
    selectedRole = localStorage.getItem(storageKey) || "";
  } catch (error) {}
  if (!ROLES[selectedRole]) {
    selectedRole = "";
  }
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
  function renderTasks() {
    const open = tasksPanel.open;
    tasksPanel.replaceChildren(
      createElement("summary", pairText("Guide by job: what to calculate", "Chọn theo công việc")),
    );
    const select = createElement("select", "", {
      id: "job",
    });
    select.setAttribute("aria-label", window.SPCApp.flat(pairText("Your job", "Vai trò của bạn")));
    select.append(
      new Option(window.SPCApp.flat(pairText("Choose your job…", "Chọn vai trò…")), ""),
      ...Object.entries(ROLES).map(
        ([key, entries]) => new Option(window.SPCApp.flat(pairText(entries[0], entries[1])), key),
      ),
    );
    select.value = selectedRole;
    select.onchange = () => {
      selectedRole = select.value;
      try {
        localStorage.setItem(storageKey, selectedRole);
      } catch (error) {}
      renderTasks();
    };
    tasksPanel.append(select);
    if (selectedRole) {
      tasksPanel.append(
        createElement(
          "p",
          pairText(
            "Levels below are common practice. Your customer or company requirement always comes first.",
            "Các mức dưới đây là thông lệ thường gặp. Yêu cầu của khách hàng hoặc công ty bạn luôn được ưu tiên.",
          ),
          {
            className: "info",
          },
        ),
      );
      ROLES[selectedRole][2].forEach(([part, part2, part3, part4, values]) => {
        const container = createElement("div", "", {
          className: "task",
        });
        container.append(
          createElement("b", pairText(part, part2)),
          createElement("p", pairText(part3, part4)),
        );
        values.forEach((value) => {
          const button = createElement(
            "button",
            ((value) => {
              const type = window.Extra.types[value];
              const element = byId("type").querySelector(`option[value="${value}"]`);
              if (type) {
                return pairText(type.name[0], type.name[1]);
              } else if (element) {
                return element.textContent;
              } else {
                return value;
              }
            })(value),
            {
              type: "button",
            },
          );
          button.dataset.open = value;
          button.onclick = () => {
            window.SPCApp.open(value);
            byId("type").scrollIntoView({
              block: "nearest",
            });
          };
          container.append(button);
        });
        tasksPanel.append(container);
      });
    }
    tasksPanel.open = open;
  }
  window.SPCTasks = ROLES;
  renderTasks();
  new MutationObserver(renderTasks).observe(byId("lang"), {
    childList: true,
    characterData: true,
    subtree: true,
  });
})();
