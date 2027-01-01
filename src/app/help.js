/* SPC Tracker. Help window: topics, search, help for the open chart, catalogue of charts, about. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCMenu = window.SPCMenu;
  const say = (left, top) => SPCUI.say([left, top]);
  const VERSION = "@@VERSION@@";
  const LIBS = [
    [
      "Plotly.js",
      "2.35.2",
      "MIT",
      "© 2012–2024 Plotly, Inc.",
      "https://plotly.com/javascript/",
      ["Vẽ đồ thị", "Charts"],
    ],
    [
      "SheetJS Community Edition",
      "0.20.3",
      "Apache-2.0",
      "© SheetJS LLC",
      "https://sheetjs.com/",
      ["Đọc file Excel, CSV", "Reads Excel and CSV files"],
    ],
  ];
  /* id, [vi, en] title, vi html, en html */
  const TOPICS = [
    [
      "start",
      ["Bắt đầu nhanh", "Quick start"],
      `
<ol><li><b>Nạp dữ liệu.</b> Tab Dữ liệu: mở file Excel/CSV hoặc dán bảng từ Excel. Dòng đầu là tên cột.</li>
<li><b>Chọn đồ thị.</b> Chọn tab theo mục đích ở thanh menu, hoặc gõ tên vào ô tìm.</li>
<li><b>Thiết lập.</b> Chọn cột dữ liệu, nhập LSL/USL nếu có. Kết quả cập nhật ngay.</li>
<li><b>Đọc kết quả.</b> Kết luận và điểm bất thường nằm đầu bảng kết quả.</li>
<li><b>Lưu lại.</b> Thêm vào Báo cáo hoặc Xuất sang ảnh, Excel, Word, PowerPoint.</li></ol>
<p>Chưa có dữ liệu: chọn một đồ thị để xem ví dụ, hoặc mở <button type="button" class="linkBtn" data-tool="examples">Ví dụ theo công đoạn</button>.</p>`,
      `
<ol><li><b>Load data.</b> Data tab: open an Excel/CSV file or paste a table from Excel. The first row holds column names.</li>
<li><b>Choose a chart.</b> Pick a tab by purpose in the menu, or type a name in the search box.</li>
<li><b>Set up.</b> Choose the data columns and enter LSL/USL if you have them. Results update at once.</li>
<li><b>Read the result.</b> The conclusion and abnormal points come first.</li>
<li><b>Keep it.</b> Add to the Report, or Export to an image, Excel, Word or PowerPoint.</li></ol>
<p>No data yet: choose any chart to see an example, or open <button type="button" class="linkBtn" data-tool="examples">Examples by process</button>.</p>`,
    ],
    [
      "data",
      ["Nạp dữ liệu", "Loading data"],
      `
<h4>Định dạng hỗ trợ</h4><p>.xlsx, .xls, .csv, .txt, .tsv, hoặc bảng sao chép từ Excel. File nhiều sheet: chọn ở ô Chọn sheet.</p>
<h4>Dấu thập phân</h4><p>Phần mềm tự nhận dấu chấm hoặc dấu phẩy. Với số như 12.005, phần mềm hỏi lại vì có thể là 12,005 hoặc 12005. Thay đổi ở mục Định dạng dữ liệu.</p>
<h4>Bảng nên có dạng</h4><ul><li>Mỗi cột một đại lượng, mỗi dòng một lần đo.</li><li>Giữ đúng thứ tự thời gian khi dùng biểu đồ kiểm soát hoặc Cp/Cpk.</li><li>Bỏ dòng tổng, ô gộp và đơn vị trong ô số.</li></ul>
<h4>Ghép, tính cột mới, lọc</h4><p>Ghép file thứ hai theo cột đầu tiên, tạo cột bằng công thức (<code>c2*1.8+32</code>, với c2 là cột thứ hai), hoặc lọc theo điều kiện. File gốc không bị thay đổi.</p>`,
      `
<h4>Supported formats</h4><p>.xlsx, .xls, .csv, .txt, .tsv, or a table copied from Excel. For a file with several sheets, choose one under Sheet.</p>
<h4>Decimal separator</h4><p>Dots and commas are detected automatically. For values such as 12.005 the software asks, because it could mean 12.005 or 12005. Change it under Data format.</p>
<h4>Recommended layout</h4><ul><li>One quantity per column, one measurement per row.</li><li>Keep the time order for control charts and Cp/Cpk.</li><li>Remove total rows, merged cells and units inside number cells.</li></ul>
<h4>Join, add a column, filter</h4><p>Join a second file on the first column, create a column from a formula (<code>c2*1.8+32</code>, where c2 is the second column), or filter by a condition. The source file is never changed.</p>`,
    ],
    [
      "choose",
      ["Chọn đồ thị", "Choosing a chart"],
      `
<table><tr><th>Câu hỏi</th><th>Dùng</th></tr>
<tr><td>Quá trình có ổn định không?</td><td><a data-go="imr">I-MR</a>, <a data-go="xbar">Xbar-R / Xbar-S</a></td></tr>
<tr><td>Có đáp ứng dung sai không?</td><td><a data-go="capreport">Báo cáo Cpk</a>, <a data-go="cmk">Cmk máy</a></td></tr>
<tr><td>Thiết bị đo có đủ tin cậy không?</td><td><a data-go="gagetype1">Cg / Cgk</a>, <a data-go="gage">Gage R&amp;R</a></td></tr>
<tr><td>Hai nhóm có khác nhau không?</td><td><a data-go="ttest2">Kiểm định t</a>, <a data-go="anova1">ANOVA</a> (từ 3 nhóm)</td></tr>
<tr><td>Lỗi nào cần xử lý trước?</td><td><a data-go="pareto">Pareto</a></td></tr>
<tr><td>Yếu tố nào ảnh hưởng đến kết quả?</td><td><a data-go="regress">Hồi quy</a>, <a data-go="doe">DOE</a></td></tr>
<tr><td>Sản phẩm bền bao lâu?</td><td><a data-go="weibullan">Weibull</a></td></tr></table>
<p>Cần gợi ý thêm: <button type="button" class="linkBtn" data-tool="tasks">Chọn theo công việc</button> · <button type="button" class="linkBtn" data-tool="profile">Gợi ý theo CV</button></p>`,
      `
<table><tr><th>Question</th><th>Use</th></tr>
<tr><td>Is the process stable?</td><td><a data-go="imr">I-MR</a>, <a data-go="xbar">Xbar-R / Xbar-S</a></td></tr>
<tr><td>Does it meet the tolerance?</td><td><a data-go="capreport">Cpk report</a>, <a data-go="cmk">Machine Cmk</a></td></tr>
<tr><td>Can the gauge be trusted?</td><td><a data-go="gagetype1">Cg / Cgk</a>, <a data-go="gage">Gage R&amp;R</a></td></tr>
<tr><td>Do two groups differ?</td><td><a data-go="ttest2">t-test</a>, <a data-go="anova1">ANOVA</a> (3 groups or more)</td></tr>
<tr><td>Which defect comes first?</td><td><a data-go="pareto">Pareto</a></td></tr>
<tr><td>Which factors affect the result?</td><td><a data-go="regress">Regression</a>, <a data-go="doe">DOE</a></td></tr>
<tr><td>How long does the product last?</td><td><a data-go="weibullan">Weibull</a></td></tr></table>
<p>More guidance: <button type="button" class="linkBtn" data-tool="tasks">Choose by task</button> · <button type="button" class="linkBtn" data-tool="profile">Suggestions from a CV</button></p>`,
    ],
    [
      "setup",
      ["Thiết lập phân tích", "Setting up an analysis"],
      `
<p>Tab Thiết lập chỉ hiện các ô cần cho đồ thị đang mở, theo thứ tự:</p><ul>
<li><b>Cột dữ liệu:</b> cột đo, cột nhóm, cột thời gian.</li>
<li><b>Giới hạn và yêu cầu:</b> LSL, USL, giá trị đích, chỉ số yêu cầu. Dung sai một phía: để trống phía không có.</li>
<li><b>Quy tắc:</b> quy tắc phát hiện bất thường, số điểm đầu dùng để tính giới hạn.</li>
<li><b>Tuỳ chọn:</b> các thông số ít thay đổi.</li></ul>
<p class="note"><b>UCL/LCL khác LSL/USL.</b> UCL/LCL tính từ dữ liệu, cho biết quá trình có ổn định không. LSL/USL do bản vẽ hoặc khách hàng quy định, cho biết sản phẩm có đạt không.</p>`,
      `
<p>The Setup tab shows only the inputs the open chart needs, in this order:</p><ul>
<li><b>Data columns:</b> measurement, group and time columns.</li>
<li><b>Limits and requirements:</b> LSL, USL, target, required index. For a one-sided tolerance leave the other side empty.</li>
<li><b>Rules:</b> tests for abnormal points, number of first points used for the limits.</li>
<li><b>Options:</b> settings that rarely change.</li></ul>
<p class="note"><b>UCL/LCL are not LSL/USL.</b> UCL/LCL are calculated from the data and show whether the process is stable. LSL/USL come from the drawing or the customer and show whether the product conforms.</p>`,
    ],
    [
      "look",
      ["Trình bày đồ thị", "Chart appearance"],
      `
<ul><li><b>Sửa chữ:</b> bấm vào tiêu đề, tên trục hoặc chú giải trên đồ thị.</li><li><b>Từng chuỗi:</b> đổi màu, độ dày, kiểu nét, kiểu điểm.</li><li><b>Trục:</b> đặt khoảng hiển thị, thêm đường tham chiếu và ghi chú.</li><li><b>Ảnh xuất:</b> đặt chiều rộng, chiều cao (px) và độ phân giải PNG.</li><li><b>Mẫu trình bày:</b> lưu cách trình bày và tên cột trên trình duyệt để dùng lại. Dữ liệu không được lưu.</li></ul>
<p>Các chỉnh sửa trên đồ thị không đi kèm mã Python.</p>`,
      `
<ul><li><b>Text:</b> click the title, axis names or legend on the chart.</li><li><b>Series:</b> change colour, width, line style and marker.</li><li><b>Axes:</b> set the visible range, add reference lines and notes.</li><li><b>Exported image:</b> set the width, height (px) and PNG resolution.</li><li><b>Saved style:</b> keep the style and column names in this browser for reuse. Data is not saved.</li></ul>
<p>Edits made on the chart are not included in the Python code.</p>`,
    ],
    [
      "result",
      ["Đọc kết quả", "Reading results"],
      `
<table><tr><th>Chỉ số</th><th>Ý nghĩa</th><th>Mức thường gặp</th></tr>
<tr><td>Cp, Cpk</td><td>Năng lực ngắn hạn, theo độ phân tán trong nhóm</td><td>≥ 1,33</td></tr>
<tr><td>Pp, Ppk</td><td>Hiệu năng dài hạn, theo toàn bộ dữ liệu</td><td>Theo khách hàng</td></tr>
<tr><td>Cm, Cmk</td><td>Năng lực máy, khoảng 50 chi tiết liên tiếp</td><td>≥ 1,67</td></tr>
<tr><td>Cg, Cgk</td><td>Năng lực thiết bị đo trên mẫu chuẩn</td><td>≥ 1,33</td></tr>
<tr><td>%GRR</td><td>Phần biến động do hệ thống đo</td><td>≤ 10%: tốt; 10–30%: có điều kiện</td></tr>
<tr><td>p</td><td>Xác suất gặp kết quả như vậy (hoặc lệch hơn) khi thực tế không có khác biệt</td><td>&lt; 0,05: có ý nghĩa thống kê</td></tr></table>
<p>Đây là thông lệ. Yêu cầu của khách hàng hoặc công ty luôn được ưu tiên.</p>
<p class="note">Cp/Cpk chỉ có ý nghĩa khi quá trình ổn định, dữ liệu đúng thứ tự thời gian và gần phân bố chuẩn. Kiểm tra I-MR trước. Với quyết định chất lượng quan trọng, hãy đối chiếu bằng phần mềm đã được thẩm định.</p>
<p>Mục Công thức và nguồn dưới đồ thị ghi phương pháp tính và tài liệu tham khảo.</p>`,
      `
<table><tr><th>Index</th><th>Meaning</th><th>Common level</th></tr>
<tr><td>Cp, Cpk</td><td>Short-term capability from the within-subgroup spread</td><td>≥ 1.33</td></tr>
<tr><td>Pp, Ppk</td><td>Long-term performance from all data</td><td>Set by the customer</td></tr>
<tr><td>Cm, Cmk</td><td>Machine capability, about 50 consecutive parts</td><td>≥ 1.67</td></tr>
<tr><td>Cg, Cgk</td><td>Gauge capability on a reference part</td><td>≥ 1.33</td></tr>
<tr><td>%GRR</td><td>Share of variation caused by the measurement system</td><td>≤ 10%: good; 10–30%: conditional</td></tr>
<tr><td>p</td><td>Probability of a result at least this extreme when there is no real difference</td><td>&lt; 0.05: statistically significant</td></tr></table>
<p>These are common practice. Customer or company requirements always take priority.</p>
<p class="note">Cp/Cpk are meaningful only when the process is stable, the data is in time order and roughly normal. Check I-MR first. For important quality decisions, confirm with validated software.</p>
<p>Formula &amp; sources below the chart lists the method and references.</p>`,
    ],
    [
      "export",
      ["Báo cáo và xuất", "Report and export"],
      `
<h4>Báo cáo</h4><p>Gom nhiều đồ thị (tối đa 30) vào một file HTML, mở bằng trình duyệt và in ra PDF. Mục Xem và sắp xếp dùng để đổi thứ tự hoặc xoá. Danh sách mất khi đóng trang.</p>
<h4>Xuất</h4><ul><li><b>Hình ảnh:</b> PNG cho văn bản, SVG khi cần phóng to.</li><li><b>Tài liệu:</b> Excel, Word, PowerPoint. Nếu báo cáo có đồ thị, file gồm toàn bộ báo cáo; nếu không, chỉ gồm đồ thị đang mở. Đồ thị trong file là ảnh.</li><li><b>Dữ liệu và mã:</b> sao chép bảng kết quả để dán vào Word, hoặc lấy mã Python (matplotlib, numpy).</li></ul>`,
      `
<h4>Report</h4><p>Collects up to 30 charts in one HTML file that opens in a browser and prints to PDF. Use View and reorder to change the order or remove items. The list is lost when the page closes.</p>
<h4>Export</h4><ul><li><b>Images:</b> PNG for documents, SVG when the image will be enlarged.</li><li><b>Documents:</b> Excel, Word, PowerPoint. If the report has charts, the file contains the whole report; otherwise only the open chart. Charts in the file are images.</li><li><b>Data and code:</b> copy the result table for Word, or get Python code (matplotlib, numpy).</li></ul>`,
    ],
    [
      "project",
      ["Dự án máy mới", "New machine project"],
      `
<p>Dành cho nhóm quy trình, chất lượng, bảo trì và sản phẩm khi mua máy mới. Mở ở <button type="button" class="linkBtn" data-tool="project">Chất lượng, dự án → Dự án</button>.</p>
<ol><li>Nhập một lần thông tin máy, chi tiết, LSL/USL. Thông tin tự điền vào các báo cáo mở từ đây.</li><li>Chọn chặng, từ ý tưởng đến SOP, và đánh dấu việc đã xong. Dấu ● là bắt buộc.</li><li>Mở công cụ của chặng với dữ liệu của bạn hoặc dữ liệu mẫu.</li><li>Chuyển việc chưa xong thành danh sách việc tồn để giao người và hạn.</li></ol><p>Tiến độ chỉ lưu trong trình duyệt này.</p>`,
      `
<p>For process, quality, maintenance and product engineers buying a new machine. Open it from <button type="button" class="linkBtn" data-tool="project">Quality, projects → Project</button>.</p>
<ol><li>Enter the machine, part and LSL/USL once. They fill the reports opened from there.</li><li>Choose a stage, from idea to SOP, and tick finished work. ● marks mandatory items.</li><li>Open the tools of that stage with your own or sample data.</li><li>Turn unfinished items into a punch list with owners and due dates.</li></ol><p>Progress is stored only in this browser.</p>`,
    ],
    [
      "screen",
      ["Màn hình, trình chiếu", "Screens, presentation"],
      `
<ul><li><b>Máy tính:</b> chữ, khung và đồ thị tự tăng theo màn hình lớn (2K, 4K). Chỉnh thêm bằng Ctrl và phím + hoặc −.</li><li><b>Máy tính bảng, điện thoại:</b> trên màn hình hẹp, khung thiết lập mở bằng nút Dữ liệu và thiết lập.</li><li><b>TV, máy chiếu:</b> bấm nút Trình chiếu cạnh nút Xuất. Màn hình chỉ còn đồ thị và kết quả, cỡ chữ lớn. Bấm Esc để thoát.</li></ul>`,
      `
<ul><li><b>Computer:</b> text, panels and charts grow on large screens (2K, 4K). Fine-tune with Ctrl and + or −.</li><li><b>Tablet, phone:</b> on narrow screens the panel opens with the Data and setup button.</li><li><b>TV, projector:</b> press Presentation next to Export. Only the chart and result stay, in large type. Press Esc to leave.</li></ul>`,
    ],
    [
      "ai",
      ["Trợ lý AI và riêng tư", "AI assistant and privacy"],
      `
<p>Dữ liệu được xử lý trong trình duyệt, không gửi đến máy chủ nào. Trợ lý AI là tuỳ chọn, cần mạng và API key của bạn.</p>
<ol><li>Nạp dữ liệu, mở <button type="button" class="linkBtn" data-tool="ai">Trợ lý AI</button>.</li><li>Chọn nhà cung cấp, dán API key. Key không được lưu.</li><li>Nhập yêu cầu, xem khung nội dung sẽ gửi, rồi bấm Gửi.</li></ol>
<p class="note">Chỉ tên cột, kiểu dữ liệu, số dòng và yêu cầu được gửi; số đo không được gửi. Không đặt tên khách hàng hoặc thông tin mật trong tên cột. Với gói miễn phí của Google Gemini, Google có thể dùng nội dung gửi và người duyệt có thể đọc.</p>`,
      `
<p>Data is processed in the browser and is not sent to any server. The AI assistant is optional and needs an internet connection and your own API key.</p>
<ol><li>Load data and open the <button type="button" class="linkBtn" data-tool="ai">AI assistant</button>.</li><li>Choose a provider and paste an API key. The key is not saved.</li><li>Enter a request, check the content to be sent, then press Send.</li></ol>
<p class="note">Only column names, data types, the row count and your request are sent; measured values are not. Do not put customer names or confidential information in column names. On the free Google Gemini plan, Google may use the content and reviewers may read it.</p>`,
    ],
    [
      "faq",
      ["Câu hỏi thường gặp", "Questions"],
      `
<h4>Không thấy đồ thị?</h4><p>Đọc thông báo ở vùng đồ thị. Nguyên nhân thường gặp: chọn cột chữ thay vì cột số, sai dấu thập phân, thiếu dữ liệu.</p>
<h4>Vì sao có nhiều giá trị Cpk?</h4><p>Độ phân tán ngắn hạn có nhiều cách ước lượng. Dùng cách khách hàng hoặc công ty quy định và ghi tên cách tính cạnh con số.</p>
<h4>Vì sao kết quả khác phần mềm khác?</h4><p>Thường do quy ước tứ phân vị, cách ước lượng sigma hoặc quy tắc bỏ ô trống. So sánh theo mục Công thức và nguồn.</p>
<h4>Dùng khi không có mạng được không?</h4><p>Được, trừ Trợ lý AI và các liên kết tài liệu.</p>`,
      `
<h4>No chart?</h4><p>Read the message in the chart area. Common causes: a text column instead of a numeric one, a wrong decimal separator, too little data.</p>
<h4>Why are there several Cpk values?</h4><p>Short-term spread can be estimated in several ways. Use the method your customer or company requires and name it next to the number.</p>
<h4>Why do results differ from other software?</h4><p>Usually because of quartile conventions, the sigma estimate or the handling of empty cells. Compare using Formula &amp; sources.</p>
<h4>Does it work offline?</h4><p>Yes, except for the AI assistant and links to references.</p>`,
    ],
  ];
  const TITLES = {
    chart: ["Đồ thị đang mở", "This chart"],
    catalog: ["Danh mục đồ thị", "Chart catalogue"],
    about: ["Giới thiệu", "About"],
  };
  const ORDER = [
    "start",
    "data",
    "choose",
    "setup",
    "look",
    "result",
    "export",
    "chart",
    "catalog",
    "project",
    "screen",
    "ai",
    "faq",
    "about",
  ];
  const createElement = (tag, properties, ...children) => {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  };
  const title = (topic) => SPCUI.say(TITLES[topic] || TOPICS.find((topic2) => topic2[0] === topic)[1]);
  const plain = (text) =>
    String(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  let cur = "start";
  const text = (innerHTML, labelEn) => {
    const nowResult = SPCUI.now();
    const container = createElement("div", {});
    if (nowResult !== "en") {
      container.append(
        createElement("div", {
          innerHTML,
          lang: "vi",
        }),
      );
    }
    if (nowResult !== "vi") {
      container.append(
        createElement("div", {
          innerHTML: labelEn,
          lang: "en",
          className: nowResult === "both" ? "second" : "",
        }),
      );
    }
    return container;
  };
  /* help for the open chart comes from the chart itself: inputs on the Setup tab, method and sources */
  function chartHelp() {
    const typeValue = document.getElementById("type").value;
    const placeEntry = SPCMenu.place[typeValue];
    const container = createElement("div", {});
    container.append(
      createElement("h4", {
        textContent: SPCMenu.nameOf(typeValue),
      }),
    );
    if (!placeEntry) {
      return container;
    }
    const [values, values2] = placeEntry;
    container.append(
      createElement("p", {
        textContent: say(values[5], values[4]),
      }),
      createElement("p", {
        className: "info",
        textContent:
          say("Vị trí: ", "Menu: ") + say(values[2], values[1]) + " → " + say(values2[1], values2[0]),
      }),
    );
    const hidden = (node) => {
      for (; node && node.id !== "pSet"; node = node.parentElement) {
        if (node.hidden) {
          return true;
        }
      }
      return false;
    };
    const rows = [];
    document.querySelectorAll("#pSet label").forEach((label) => {
      if (hidden(label) || !label.querySelector("input,select,textarea")) {
        return;
      }
      const copy = label.cloneNode(true);
      copy.querySelectorAll("select,input,textarea,option,.seltext").forEach((seltext) => seltext.remove());
      const text = copy.textContent.trim().replace(/\s+/g, " ");
      if (text) {
        rows.push(text);
      }
    });
    if (rows.length) {
      container.append(
        createElement("h4", {
          textContent: say("Các ô cần thiết lập", "Inputs"),
        }),
        createElement(
          "ul",
          {},
          ...[...new Set(rows)].map((textContent) =>
            createElement("li", {
              textContent,
            }),
          ),
        ),
      );
    }
    const see = document.querySelector("#sampleBar button.see");
    const button = createElement("button", {
      type: "button",
      textContent: say("Xem ví dụ", "View an example"),
      onclick: () => {
        if (see && see.isConnected) {
          byId("helpDlg").close();
          see.click();
        }
      },
    });
    if (see) {
      container.append(button);
    }
    const sourcesElement = byId("sources");
    if (!sourcesElement.hidden && sourcesElement.children.length) {
      const copy = sourcesElement.cloneNode(true);
      copy.querySelector("summary")?.remove();
      container.append(
        createElement("h4", {
          textContent: say("Công thức và nguồn", "Formula & sources"),
        }),
        createElement("div", {}, ...copy.childNodes),
      );
    } else {
      container.append(
        createElement("p", {
          className: "info",
          textContent: say(
            "Mở đồ thị với dữ liệu để xem công thức và nguồn tham khảo.",
            "Open the chart with data to see its formula and sources.",
          ),
        }),
      );
    }
    return container;
  }
  function catalog() {
    const container = createElement("div", {});
    SPCMenu.TABS.slice(1).forEach((row) => {
      const total = row[3].reduce(
        (total, row) => total + row[2].filter((row) => row[0][0] !== "@").length + row[3].length,
        0,
      );
      container.append(
        createElement("h4", {
          textContent: `${say(row[2], row[1])} (${total})`,
        }),
        createElement("p", {
          textContent: say(row[5], row[4]),
        }),
      );
      row[3].forEach((row) =>
        container.append(
          createElement(
            "p",
            {
              className: "cat",
            },
            createElement("b", {
              textContent: say(row[1], row[0]) + ": ",
            }),
            ...[...row[2].map((row) => row[0]), ...row[3]]
              .filter((item) => item[0] !== "@")
              .flatMap((validItem, index) => {
                const link = createElement("a", {
                  textContent: SPCMenu.nameOf(validItem),
                });
                link.dataset.go = validItem;
                if (index) {
                  return [" · ", link];
                } else {
                  return [link];
                }
              }),
          ),
        ),
      );
    });
    return container;
  }
  function about() {
    const container = createElement("div", {});
    container.append(
      createElement("h4", {
        textContent: "SPC Tracker",
      }),
      createElement("p", {
        textContent: say(
          "Phần mềm phân tích thống kê và kiểm soát chất lượng, chạy trong trình duyệt.",
          "Statistical analysis and quality control software that runs in the browser.",
        ),
      }),
      createElement(
        "dl",
        {},
        createElement("dt", {
          textContent: say("Phiên bản", "Version"),
        }),
        createElement("dd", {
          textContent: VERSION,
        }),
        createElement("dt", {
          textContent: say("Bản quyền", "Copyright"),
        }),
        createElement("dd", {
          textContent: say(
            "© 2026 Nhóm tác giả SPC Tracker. Bảo lưu mọi quyền.",
            "© 2026 SPC Tracker authors. All rights reserved.",
          ),
        }),
      ),
      createElement("h4", {
        textContent: say("Thư viện sử dụng", "Open-source components"),
      }),
      createElement("p", {
        textContent: say(
          "SPC Tracker sử dụng các thư viện mã nguồn mở dưới đây. Cảm ơn tác giả và những người đóng góp.",
          "SPC Tracker uses the open-source components below. We thank their authors and contributors.",
        ),
      }),
    );
    const table = createElement(
      "table",
      {},
      createElement(
        "tr",
        {},
        ...[
          ["Thư viện", "Component"],
          ["Phiên bản", "Version"],
          ["Giấy phép", "Licence"],
          ["Mục đích", "Purpose"],
        ].map((item) =>
          createElement("th", {
            textContent: SPCUI.say(item),
          }),
        ),
      ),
    );
    LIBS.forEach((lib) =>
      table.append(
        createElement(
          "tr",
          {},
          createElement(
            "td",
            {},
            createElement("a", {
              href: lib[4],
              target: "_blank",
              rel: "noopener noreferrer",
              textContent: lib[0],
            }),
            createElement("small", {
              textContent: lib[3],
            }),
          ),
          createElement("td", {
            textContent: lib[1],
          }),
          createElement("td", {
            textContent: lib[2],
          }),
          createElement("td", {
            textContent: SPCUI.say(lib[5]),
          }),
        ),
      ),
    );
    container.append(
      table,
      createElement("button", {
        type: "button",
        id: "licOpen",
        textContent: say("Xem toàn văn giấy phép", "View full licence texts"),
        onclick: () => byId("licDlg").showModal(),
      }),
      createElement("h4", {
        textContent: say("Miễn trừ trách nhiệm", "Disclaimer"),
      }),
      createElement("p", {
        textContent: say(
          "Kết quả hỗ trợ phân tích, không thay thế đánh giá của kỹ sư. SPC Tracker là dự án độc lập, không liên kết với hãng phần mềm nào.",
          "Results support analysis and do not replace engineering judgement. SPC Tracker is an independent project and is not affiliated with any software vendor.",
        ),
      }),
    );
    return container;
  }
  const body = (topic) =>
    topic === "chart"
      ? chartHelp()
      : topic === "catalog"
        ? catalog()
        : topic === "about"
          ? about()
          : ((match) => text(match[2], match[3]))(TOPICS.find((topic2) => topic2[0] === topic));
  function show(topic, keep) {
    cur = topic;
    byId("helpText").replaceChildren(
      createElement("h3", {
        textContent: title(topic),
      }),
      body(topic),
    );
    if (!keep) {
      byId("helpText").scrollTop = 0;
    }
    nav();
  }
  function nav() {
    const validParts = plain(byId("helpFind").value).split(/\s+/).filter(Boolean);
    const hit = ORDER.filter((item) => {
      if (!validParts.length) {
        return true;
      }
      const plainResult = plain(title(item) + " " + body(item).textContent);
      return validParts.every((validPart) => plainResult.includes(validPart));
    });
    byId("helpNav").replaceChildren(
      ...hit.map((value) => {
        const button = createElement("button", {
          type: "button",
          textContent: title(value),
          onclick: () => show(value),
        });
        button.dataset.topic = value;
        if (value === cur) {
          button.setAttribute("aria-current", "true");
        }
        return button;
      }),
      ...(hit.length
        ? []
        : [
            createElement("p", {
              className: "info",
              textContent: say("Không tìm thấy nội dung.", "Nothing found."),
            }),
          ]),
    );
    return hit;
  }
  byId("helpFind").oninput = () => {
    const navResult = nav();
    if (navResult.length && !navResult.includes(cur)) {
      show(navResult[0]);
    }
  };
  byId("helpText").addEventListener("click", (event) => {
    const element = event.target.closest("[data-go],[data-tool]");
    if (!element) {
      return;
    }
    event.preventDefault();
    byId("helpDlg").close();
    if (element.dataset.go) {
      SPCMenu.go(element.dataset.go);
    } else {
      SPCUI.tool(element.dataset.tool);
    }
  });
  byId("helpText").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.matches("a[data-go]")) {
      event.target.click();
    }
  });
  new MutationObserver(() =>
    byId("helpText")
      .querySelectorAll("a[data-go]:not([tabindex])")
      .forEach((element) => {
        element.tabIndex = 0;
        element.setAttribute("role", "link");
      }),
  ).observe(byId("helpText"), {
    childList: true,
    subtree: true,
  });
  SPCUI.help = (topic) => {
    byId("helpFind").value = "";
    if (!byId("helpDlg").open) {
      byId("helpDlg").showModal();
    }
    show(topic);
    byId("helpText").focus();
  };
  byId("helpOpen").onclick = () => SPCUI.help(cur === "chart" ? "start" : cur);
  byId("sideHelp").onclick = () => SPCUI.help(SPCUI.currentTab());
  byId("chartHelp").onclick = () => SPCUI.help("chart");
  SPCUI.onPaint.push(() => {
    const sayResult = say("Tìm trong hướng dẫn", "Search help");
    byId("helpFind").placeholder = sayResult;
    byId("helpFind").setAttribute("aria-label", sayResult);
    byId("helpNav").setAttribute("aria-label", say("Mục lục", "Contents"));
    if (byId("helpDlg").open) {
      show(cur, true);
    }
  });
})();
