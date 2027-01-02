/* The start, while there are no data: three questions, in the order they should be answered. Each opens its chart
   and says which data it needs. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const { SPCApp, SPCUI, SPCChartInfo, SPCIcons } = window;
  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  const QUESTIONS = [
    [
      "gage",
      "Hệ thống đo có tin được không?",
      "Can the gauge be trusted?",
      "Gage R&R cho biết bao nhiêu phần dao động là do thiết bị đo và người đo.",
      "Gage R&R tells how much of the variation comes from the gauge and the operators.",
    ],
    [
      "imr",
      "Quá trình có ổn định không?",
      "Is the process stable?",
      "Biểu đồ I-MR chỉ ra các điểm và xu hướng bất thường theo thời gian.",
      "The I-MR chart shows unusual points and trends over time.",
    ],
    [
      "capreport",
      "Có đạt giới hạn kỹ thuật không?",
      "Does it meet the specification?",
      "Báo cáo Cpk so sánh dao động với LSL và USL. Chỉ có nghĩa khi quá trình đã ổn định.",
      "The Cpk report compares the variation with LSL and USL. It only means something for a stable process.",
    ],
  ];
  const box = byId("startAsk");
  const isAsked = ([type]) => type === byId("type").value;
  function paint() {
    const chosen = QUESTIONS.find(isAsked);
    byId("startTitle").textContent = say("Bạn muốn biết điều gì?", "What do you want to know?");
    byId("startList").replaceChildren(
      ...QUESTIONS.map((row) => {
        const [type, vietnamese, english, noteVi, noteEn] = row;
        const button = document.createElement("button");
        button.type = "button";
        button.innerHTML = SPCIcons.svg(type);
        const name = document.createElement("b");
        name.textContent = say(vietnamese, english);
        const note = document.createElement("span");
        note.textContent = say(noteVi, noteEn);
        button.append(name, note);
        button.dataset.ask = type;
        button.setAttribute("aria-pressed", String(isAsked(row)));
        button.onclick = () => SPCApp.open(type);
        const item = document.createElement("li");
        item.append(button);
        return item;
      }),
    );
    const needs = chosen && SPCChartInfo.needs(chosen[0]);
    byId("startNeeds").textContent = needs
      ? say("Dữ liệu cần có: ", "Data needed: ") + SPCUI.say([needs[1], needs[0]])
      : "";
    byId("startTasks").textContent = say(
      "Câu hỏi khác: chọn theo công việc",
      "Other questions: choose by task",
    );
  }
  const show = () => {
    /* read again on each drawing: the line #empty knows whether a chart waits for data */
    const isWanted = !byId("empty").hidden && !SPCApp.hasData();
    if (isWanted) {
      const active = document.activeElement?.dataset.ask;
      paint();
      if (active) box.querySelector(`[data-ask="${active}"]`)?.focus();
    }
    box.hidden = !isWanted;
  };
  byId("startTasks").onclick = () => SPCUI.tool("tasks");
  new MutationObserver(show).observe(byId("empty"), { attributes: true, attributeFilter: ["hidden"] });
  for (const name of ["spc:stats", "spc:drawn"]) document.addEventListener(name, show);
  byId("type").addEventListener("change", show);
  SPCUI.onPaint.push(show);
  show();
})();
