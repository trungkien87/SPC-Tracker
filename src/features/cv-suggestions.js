/* Chart suggestions from a CV, processed locally. */
(function () {
  "use strict";

  const byId = (t) => document.getElementById(t);
  const e = (t, e) => (document.documentElement.lang === "en" ? e : t);
  const n = "spc-tracker-core-charts";
  const i = byId("profile");
  const o = [
    ["", "Không nói", "Not stated"],
    ["18-20", "18–20", "18–20"],
    ["21-25", "21–25", "21–25"],
    ["26-35", "26–35", "26–35"],
    ["36-45", "36–45", "36–45"],
    ["46+", "Từ 46", "46 or over"],
  ];
  const a = [
    ["student", "Sinh viên", "Undergraduate"],
    ["grad", "Cao học / nghiên cứu sinh", "Postgraduate"],
    ["teacher", "Giảng viên / giáo viên", "Lecturer / teacher"],
    ["industry", "Đi làm", "Working in industry"],
  ];
  const s = [
    ["quality", "Chất lượng / sản xuất", "Quality / manufacturing"],
    ["engineering", "Kỹ thuật", "Engineering"],
    ["business", "Kinh tế / quản trị", "Business / economics"],
    ["science", "Khoa học / y sinh", "Science / biomedical"],
    ["it", "CNTT / dữ liệu", "IT / data"],
    ["other", "Khác", "Other"],
  ];
  const c = [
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
  const r = {
    student: ["bar", "line", "hist", "scatter", "pie", "ttest2", "regress"],
    grad: ["scatter", "regress", "anova1", "ttest2", "box", "hist", "chisq", "line"],
    teacher: ["hist", "bar", "box", "line", "ttest2", "anova1", "scatter"],
    industry: ["pareto", "imr", "hist", "line", "bar", "capsummary"],
  };
  const h = {
    age: "",
    role: "student",
    field: "other",
    skills: [],
    picks: null,
    note: "",
  };
  const l = () => new Map([...byId("type").querySelectorAll("option")].map((t) => [t.value, t.textContent]));
  function u() {
    const t = new Map();
    const n = (e, n) => {
      if (!t.has(e)) {
        t.set(e, n);
      }
    };
    c.filter((t) => h.skills.includes(t[0])).forEach((t) => t[3].forEach((e) => n(e, t[1])));
    const i = a.find((t) => t[0] === h.role);
    r[h.role].forEach((t) => n(t, e(i[1], i[2])));
    const o = l();
    h.picks = [...t]
      .filter(([t]) => o.has(t))
      .slice(0, 14)
      .map(([t, reason]) => ({
        id: t,
        reason,
        on: true,
      }));
  }
  const d = () => ({
    ageBand: h.age || null,
    role: h.role,
    field: h.field,
    skills: h.skills.slice(),
  });
  const g = (t, e, ...n) => {
    const i = Object.assign(document.createElement(t), e);
    i.append(...n);
    return i;
  };
  function p(t, n, i) {
    const o = g("select", {}, ...t.map((t) => new Option(e(t[1], t[2]), t[0])));
    o.value = n;
    o.onchange = () => {
      i(o.value);
      u();
      y();
    };
    return o;
  }
  const m = (checked, e, n) => {
    const i = g("input", {
      type: "checkbox",
      checked,
    });
    i.onchange = () => n(i.checked);
    return g(
      "label",
      {
        className: "check",
      },
      i,
      " " + e,
    );
  };
  let b = "";
  function y() {
    const t = i.open;
    const r = g("textarea", {
      rows: 4,
      value: b,
      id: "cvText",
      placeholder: e(
        "Dán chữ trong CV vào đây (không bắt buộc)",
        "Paste the text of your CV here (optional)",
      ),
    });
    r.oninput = () => {
      b = r.value;
    };
    const k = g("button", {
      type: "button",
      id: "cvRead",
      textContent: e("Đọc CV ngay trên máy", "Read the CV on this device"),
    });
    k.onclick = () => {
      (function (t) {
        const e = String(t).toLowerCase().normalize("NFC");
        const n = e.match(
          /(?:year of birth|date of birth|\bdob\b|sinh năm|năm sinh|ngày sinh)[^\n]{0,20}?((?:19|20)\d\d)/,
        );
        const i = n ? new Date().getFullYear() - Number(n[1]) : null;
        h.age =
          i === null || i < 18
            ? ""
            : i <= 20
              ? "18-20"
              : i <= 25
                ? "21-25"
                : i <= 35
                  ? "26-35"
                  : i <= 45
                    ? "36-45"
                    : "46+";
        h.role = /giảng viên|giáo viên|lecturer|professor|teacher/.test(e)
          ? "teacher"
          : /nghiên cứu sinh|học viên cao học|phd (student|candidate)|master'?s (student|candidate)/.test(e)
            ? "grad"
            : /engineer|manager|supervisor|technician|kỹ sư|quản lý|giám sát|trưởng (ca|phòng|nhóm)|chuyên viên/.test(
                  e,
                )
              ? "industry"
              : "student";
        h.field = /iatf|\bspc\b|quality|manufactur|production|chất lượng|sản xuất/.test(e)
          ? "quality"
          : /mechanic|electri|automation|civil|cơ khí|điện|tự động|xây dựng/.test(e)
            ? "engineering"
            : /business|marketing|account|finance|kinh tế|quản trị|kế toán|tài chính/.test(e)
              ? "business"
              : /biolog|chemi|medic|pharma|sinh học|hoá|hóa|dược|y khoa/.test(e)
                ? "science"
                : /software|computer|công nghệ thông tin|lập trình|data scien/.test(e)
                  ? "it"
                  : "other";
        h.skills = c.filter((t) => t[2].test(e)).map((t) => t[0]);
      })(b);
      h.note = "";
      u();
      y();
    };
    const f = [
      g("summary", {
        textContent: e("Gợi ý đồ thị theo CV", "Suggest charts from your CV"),
      }),
      g("p", {
        className: "info",
        id: "cvSafe",
        textContent: e(
          'Yên tâm: CV được đọc ngay trên máy bạn, không lưu lại và không gửi đi đâu. Máy chỉ nhớ danh sách loại đồ thị bạn chọn. Nếu bấm "Hỏi AI", chỉ các mục chung ở khung bên dưới được gửi cho Google, không có tên, điện thoại, email, trường, công ty hay câu chữ nào trong CV. Không muốn dùng AI thì bỏ qua nút đó.',
          'Your CV is read on this device, not stored and not sent anywhere. Only your chosen chart list is remembered. If you press "Ask AI", only the general items in the box below go to Google: no name, phone, email, school, company or any CV text. Skip that button if you prefer not to use AI.',
        ),
      }),
      r,
      k,
      g(
        "label",
        {},
        e("Bạn là ", "You are "),
        p(a, h.role, (t) => (h.role = t)),
      ),
      g(
        "label",
        {},
        e("Lĩnh vực ", "Field "),
        p(s, h.field, (t) => (h.field = t)),
      ),
      g(
        "label",
        {},
        e("Nhóm tuổi ", "Age group "),
        p(o, h.age, (t) => (h.age = t)),
      ),
      ...c.map((t) =>
        m(h.skills.includes(t[0]), t[1], (e) => {
          h.skills = e ? [...h.skills, t[0]] : h.skills.filter((e) => e !== t[0]);
          u();
          y();
        }),
      ),
    ];
    if (h.picks) {
      const t = l();
      f.push(
        g("p", {
          className: "info",
          textContent: e("Đề xuất (bỏ dấu loại không cần):", "Suggestions (untick what you do not need):"),
        }),
        g(
          "div",
          {
            id: "cvPicks",
          },
          ...h.picks.map((e) => m(e.on, `${t.get(e.id) || e.id} — ${e.reason}`, (t) => (e.on = t))),
        ),
      );
      const i = g("button", {
        type: "button",
        id: "cvApply",
        textContent: e("Đưa lên danh sách chính", "Use as my main list"),
      });
      i.onclick = () => {
        const t = h.picks.filter((t) => t.on).map((t) => t.id);
        if (t.length) {
          window.SPCApp.setCore(t);
          try {
            localStorage.setItem(n, JSON.stringify(t));
          } catch (t) {}
          h.note = e(
            "Đã đổi danh sách chính. Các loại khác nằm trong mục nâng cao.",
            "Main list updated. Other charts are under the advanced boxes.",
          );
          y();
        }
      };
      f.push(i);
    }
    const v = g("button", {
      type: "button",
      id: "cvReset",
      textContent: e("Về danh sách mặc định", "Back to the default list"),
    });
    v.onclick = () => {
      window.SPCApp.setCore(null);
      try {
        localStorage.removeItem(n);
      } catch (t) {}
      h.note = e("Đã về mặc định.", "Default list restored.");
      y();
    };
    const C = g("button", {
      type: "button",
      id: "cvAsk",
      textContent: e("Hỏi AI (chỉ gửi đoạn dưới)", "Ask AI (sends only the text below)"),
    });
    C.onclick = () =>
      (async function (t) {
        const n = (t) => {
          h.note = t;
          y();
        };
        const i = window.AskAI.check();
        if (i) {
          return n(i);
        }
        t.disabled = true;
        const o = l();
        const a = [...o.keys()];
        try {
          const t =
            (await window.AskAI.ask(
              'Suggest up to 12 chart/analysis ids this user probably needs. Return JSON {"charts":[{"id":..., "reason": short text}]}. Allowed ids: ' +
                a.join(",") +
                e(". Viết reason bằng tiếng Việt.", ". Write reasons in English."),
              d(),
            )) || {};
          const i = (Array.isArray(t.charts) ? t.charts : []).filter((t) => t && o.has(t.id)).slice(0, 12);
          if (!i.length) {
            throw new Error("empty");
          }
          h.picks = i.map((t) => ({
            id: t.id,
            reason: "AI: " + String(t.reason || "").slice(0, 160),
            on: true,
          }));
          n(
            e(
              "AI có thể chọn sai. Bỏ dấu những loại không cần rồi mới áp dụng.",
              "AI can be wrong. Untick what you do not need before applying.",
            ),
          );
        } catch (t) {
          n(e("Không dùng được trả lời của AI: ", "Could not use the AI reply: ") + t.message);
        } finally {
          t.disabled = false;
        }
      })(C);
    f.push(
      v,
      g("pre", {
        id: "cvSend",
        textContent: JSON.stringify(d()),
      }),
      C,
      g("p", {
        className: "info",
        id: "cvNote",
        textContent: h.note,
      }),
    );
    i.replaceChildren(...f);
    i.open = t;
  }
  try {
    const t = JSON.parse(localStorage.getItem(n) || "null");
    if (Array.isArray(t) && t.length) {
      window.SPCApp.setCore(t.filter((t) => typeof t == "string"));
    }
  } catch (t) {}
  y();
  new MutationObserver(y).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
})();
