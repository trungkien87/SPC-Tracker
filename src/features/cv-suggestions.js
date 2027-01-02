/* Chart suggestions from a CV, processed locally. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const localized = (vietnamese, english) =>
    window.SPCApp.language() === "both"
      ? english
      : window.SPCLanguage.one(window.SPCApp.language(), english, vietnamese);
  const storageKey = "spc-tracker-core-charts";
  const panel = byId("profile");
  const AGE_BANDS = [
    ["", "Không nói", "Not stated"],
    ["18-20", "18–20", "18–20"],
    ["21-25", "21–25", "21–25"],
    ["26-35", "26–35", "26–35"],
    ["36-45", "36–45", "36–45"],
    ["46+", "Từ 46", "46 or over"],
  ];
  const ROLES = [
    ["student", "Sinh viên", "Undergraduate"],
    ["grad", "Cao học / nghiên cứu sinh", "Postgraduate"],
    ["teacher", "Giảng viên / giáo viên", "Lecturer / teacher"],
    ["industry", "Đi làm", "Working in industry"],
  ];
  const FIELDS = [
    ["quality", "Chất lượng / sản xuất", "Quality / manufacturing"],
    ["engineering", "Kỹ thuật", "Engineering"],
    ["business", "Kinh tế / quản trị", "Business / economics"],
    ["science", "Khoa học / y sinh", "Science / biomedical"],
    ["it", "CNTT / dữ liệu", "IT / data"],
    ["other", "Khác", "Other"],
  ];
  const SKILLS = [
    [
      "spc",
      "SPC / IATF 16949",
      /\bspc\b|iatf|control plan|control chart|biểu đồ kiểm soát/,
      ["imr", "capsummary", "pareto", "hist"],
    ],
    ["msa", "MSA / Gage R&R", /\bmsa\b|gage|gauge r|r&r|hệ thống đo/, ["gage"]],
    ["capability", "Cp / Cpk", /\bcpk?\b|\bppk?\b|capability|năng lực quá trình/, ["capsummary", "hist"]],
    [
      "doe",
      "DOE / Taguchi",
      /\bdoe\b|taguchi|design of experiment|quy hoạch thực nghiệm/,
      ["doe", "doeplan", "anova1"],
    ],
    [
      "rca",
      "8D / 5 Why / Lean",
      /\b8d\b|5 ?why|ishikawa|six sigma|\blean\b|pareto|kaizen/,
      ["pareto", "box"],
    ],
    [
      "survey",
      "Khảo sát / SPSS",
      /spss|khảo sát|survey|cronbach|likert|bảng hỏi/,
      ["chisq", "regress", "anova1", "bar", "pie"],
    ],
    [
      "lab",
      "Thí nghiệm / đo đạc",
      /thí nghiệm|experiment|laboratory|\blab\b|đo đạc|measurement/,
      ["scatter", "line", "ttest2", "box"],
    ],
    [
      "data",
      "Python / R",
      /python|\bsql\b|power ?bi|data analy|phân tích dữ liệu/,
      ["scatter", "line", "hist", "regress"],
    ],
  ];
  const ROLE_CHARTS = {
    student: ["bar", "line", "hist", "scatter", "pie", "ttest2", "regress"],
    grad: ["scatter", "regress", "anova1", "ttest2", "box", "hist", "chisq", "line"],
    teacher: ["hist", "bar", "box", "line", "ttest2", "anova1", "scatter"],
    industry: ["pareto", "imr", "hist", "line", "bar", "capsummary"],
  };
  const profile = {
    age: "",
    role: "student",
    field: "other",
    skills: [],
    picks: null,
    note: "",
  };
  const chartNames = () =>
    new Map([...byId("type").querySelectorAll("option")].map((item) => [item.value, item.textContent]));
  function suggestCharts() {
    const map = new Map();
    const addSuggestion = (item, addSuggestion) => {
      if (!map.has(item)) {
        map.set(item, addSuggestion);
      }
    };
    SKILLS.filter((skill) => profile.skills.includes(skill[0])).forEach((validSkill) =>
      validSkill[3].forEach((item) => addSuggestion(item, validSkill[1])),
    );
    const match = ROLES.find((role) => role[0] === profile.role);
    ROLE_CHARTS[profile.role].forEach((item) => addSuggestion(item, localized(match[1], match[2])));
    const chartNamesResult = chartNames();
    profile.picks = [...map]
      .filter(([part]) => chartNamesResult.has(part))
      .slice(0, 14)
      .map(([id, reason]) => ({
        id,
        reason,
        on: true,
      }));
  }
  const profileSummary = () => ({
    ageBand: profile.age || null,
    role: profile.role,
    field: profile.field,
    skills: profile.skills.slice(),
  });
  const createElement = (tag, properties, ...children) => {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  };
  function createSelect(values, value, callback) {
    const select = createElement(
      "select",
      {},
      ...values.map((value) => new Option(localized(value[1], value[2]), value[0])),
    );
    select.value = value;
    select.onchange = () => {
      callback(select.value);
      suggestCharts();
      renderPanel();
    };
    return select;
  }
  const createCheckbox = (checked, text, callback) => {
    const input = createElement("input", {
      type: "checkbox",
      checked,
    });
    input.onchange = () => callback(input.checked);
    return createElement(
      "label",
      {
        className: "check",
      },
      input,
      " " + text,
    );
  };
  let cvText = "";
  function renderPanel() {
    const open = panel.open;
    const textarea = createElement("textarea", {
      rows: 4,
      value: cvText,
      id: "cvText",
      placeholder: localized(
        "Dán chữ trong CV vào đây (không bắt buộc)",
        "Paste the text of your CV here (optional)",
      ),
    });
    textarea.oninput = () => {
      cvText = textarea.value;
    };
    const button2 = createElement("button", {
      type: "button",
      id: "cvRead",
      textContent: localized("Đọc CV ngay trên máy", "Read the CV on this device"),
    });
    button2.onclick = () => {
      (function (cvText) {
        const normalizeResult = String(cvText).toLowerCase().normalize("NFC");
        const match = normalizeResult.match(
          /(?:year of birth|date of birth|\bdob\b|sinh năm|năm sinh|ngày sinh)[^\n]{0,20}?((?:19|20)\d\d)/,
        );
        const difference = match ? new Date().getFullYear() - Number(match[1]) : null;
        profile.age =
          difference === null || difference < 18
            ? ""
            : difference <= 20
              ? "18-20"
              : difference <= 25
                ? "21-25"
                : difference <= 35
                  ? "26-35"
                  : difference <= 45
                    ? "36-45"
                    : "46+";
        profile.role = /giảng viên|giáo viên|lecturer|professor|teacher/.test(normalizeResult)
          ? "teacher"
          : /nghiên cứu sinh|học viên cao học|phd (student|candidate)|master'?s (student|candidate)/.test(
                normalizeResult,
              )
            ? "grad"
            : /engineer|manager|supervisor|technician|kỹ sư|quản lý|giám sát|trưởng (ca|phòng|nhóm)|chuyên viên/.test(
                  normalizeResult,
                )
              ? "industry"
              : "student";
        profile.field = /iatf|\bspc\b|quality|manufactur|production|chất lượng|sản xuất/.test(normalizeResult)
          ? "quality"
          : /mechanic|electri|automation|civil|cơ khí|điện|tự động|xây dựng/.test(normalizeResult)
            ? "engineering"
            : /business|marketing|account|finance|kinh tế|quản trị|kế toán|tài chính/.test(normalizeResult)
              ? "business"
              : /biolog|chemi|medic|pharma|sinh học|hoá|hóa|dược|y khoa/.test(normalizeResult)
                ? "science"
                : /software|computer|công nghệ thông tin|lập trình|data scien/.test(normalizeResult)
                  ? "it"
                  : "other";
        profile.skills = SKILLS.filter((skill) => skill[2].test(normalizeResult)).map(
          (validSkill) => validSkill[0],
        );
      })(cvText);
      profile.note = "";
      suggestCharts();
      renderPanel();
    };
    const items = [
      createElement("summary", {
        textContent: localized("Gợi ý đồ thị theo CV", "Suggest charts from your CV"),
      }),
      createElement("p", {
        className: "info",
        id: "cvSafe",
        textContent: localized(
          'Yên tâm: CV được đọc ngay trên máy bạn, không lưu lại và không gửi đi đâu. Máy chỉ nhớ danh sách loại đồ thị bạn chọn. Nếu bấm "Hỏi AI", chỉ các mục chung ở khung bên dưới được gửi cho Google, không có tên, điện thoại, email, trường, công ty hay câu chữ nào trong CV. Không muốn dùng AI thì bỏ qua nút đó.',
          'Your CV is read on this device, not stored and not sent anywhere. Only your chosen chart list is remembered. If you press "Ask AI", only the general items in the box below go to Google: no name, phone, email, school, company or any CV text. Skip that button if you prefer not to use AI.',
        ),
      }),
      textarea,
      button2,
      createElement(
        "label",
        {},
        localized("Bạn là ", "You are "),
        createSelect(ROLES, profile.role, (value) => (profile.role = value)),
      ),
      createElement(
        "label",
        {},
        localized("Lĩnh vực ", "Field "),
        createSelect(FIELDS, profile.field, (value) => (profile.field = value)),
      ),
      createElement(
        "label",
        {},
        localized("Nhóm tuổi ", "Age group "),
        createSelect(AGE_BANDS, profile.age, (value) => (profile.age = value)),
      ),
      ...SKILLS.map((skill) =>
        createCheckbox(profile.skills.includes(skill[0]), skill[1], (value) => {
          profile.skills = value
            ? [...profile.skills, skill[0]]
            : profile.skills.filter((skill2) => skill2 !== skill[0]);
          suggestCharts();
          renderPanel();
        }),
      ),
    ];
    if (profile.picks) {
      const chartNamesResult = chartNames();
      items.push(
        createElement("p", {
          className: "info",
          textContent: localized(
            "Đề xuất (bỏ dấu loại không cần):",
            "Suggestions (untick what you do not need):",
          ),
        }),
        createElement(
          "div",
          {
            id: "cvPicks",
          },
          ...profile.picks.map((pick) =>
            createCheckbox(
              pick.on,
              `${chartNamesResult.get(pick.id) || pick.id} — ${pick.reason}`,
              (value) => (pick.on = value),
            ),
          ),
        ),
      );
      const button = createElement("button", {
        type: "button",
        id: "cvApply",
        textContent: localized("Đưa lên danh sách chính", "Use as my main list"),
      });
      button.onclick = () => {
        const ids = profile.picks.filter((pick) => pick.on).map((validPick) => validPick.id);
        if (ids.length) {
          window.SPCApp.setCore(ids);
          try {
            localStorage.setItem(storageKey, JSON.stringify(ids));
          } catch (error) {}
          profile.note = localized(
            "Đã đổi danh sách chính. Các loại khác nằm trong mục nâng cao.",
            "Main list updated. Other charts are under the advanced boxes.",
          );
          renderPanel();
        }
      };
      items.push(button);
    }
    const button3 = createElement("button", {
      type: "button",
      id: "cvReset",
      textContent: localized("Về danh sách mặc định", "Back to the default list"),
    });
    button3.onclick = () => {
      window.SPCApp.setCore(null);
      try {
        localStorage.removeItem(storageKey);
      } catch (error) {}
      profile.note = localized("Đã về mặc định.", "Default list restored.");
      renderPanel();
    };
    const button = createElement("button", {
      type: "button",
      id: "cvAsk",
      textContent: localized("Hỏi AI (chỉ gửi đoạn dưới)", "Ask AI (sends only the text below)"),
    });
    button.onclick = () =>
      (async function (button) {
        const showNote = (value) => {
          profile.note = value;
          renderPanel();
        };
        const checkResult = window.AskAI.check();
        if (checkResult) {
          return showNote(checkResult);
        }
        button.disabled = true;
        const chartNamesResult = chartNames();
        const items = [...chartNamesResult.keys()];
        try {
          const askResult =
            (await window.AskAI.ask(
              'Suggest up to 12 chart/analysis ids this user probably needs. Return JSON {"charts":[{"id":..., "reason": short text}]}. Allowed ids: ' +
                items.join(",") +
                localized(". Viết reason bằng tiếng Việt.", ". Write reasons in English."),
              profileSummary(),
            )) || {};
          const part = (Array.isArray(askResult.charts) ? askResult.charts : [])
            .filter((chart) => chart && chartNamesResult.has(chart.id))
            .slice(0, 12);
          if (!part.length) {
            throw new Error("empty");
          }
          profile.picks = part.map((item) => ({
            id: item.id,
            reason: "AI: " + String(item.reason || "").slice(0, 160),
            on: true,
          }));
          showNote(
            localized(
              "AI có thể chọn sai. Bỏ dấu những loại không cần rồi mới áp dụng.",
              "AI can be wrong. Untick what you do not need before applying.",
            ),
          );
        } catch (error) {
          showNote(
            localized("Không dùng được trả lời của AI: ", "Could not use the AI reply: ") + error.message,
          );
        } finally {
          button.disabled = false;
        }
      })(button);
    items.push(
      button3,
      createElement("pre", {
        id: "cvSend",
        textContent: JSON.stringify(profileSummary()),
      }),
      button,
      createElement("p", {
        className: "info",
        id: "cvNote",
        textContent: profile.note,
      }),
    );
    panel.replaceChildren(...items);
    panel.open = open;
  }
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (Array.isArray(parsed) && parsed.length) {
      window.SPCApp.setCore(parsed.filter((item) => typeof item == "string"));
    }
  } catch (error) {}
  renderPanel();
  new MutationObserver(renderPanel).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
})();
