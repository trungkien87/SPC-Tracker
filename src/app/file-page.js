/* The File tab of the ribbon, as in Microsoft Office: a page over the whole window with the commands that
   belong to the file and not to one chart, and what is known about the open project. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const { SPCApp, SPCSave, SPCReport, SPCUI, SPCProjectFile } = window;
  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  const page = byId("filePage");
  const opener = Object.assign(document.createElement("button"), { type: "button", id: "fileTab" });
  opener.setAttribute("aria-haspopup", "dialog");
  byId("ribbonTabs").before(opener);

  function facts() {
    const hasData = SPCApp.hasData();
    const isFile = SPCProjectFile.hasFile();
    return [
      [say("File dự án", "Project file"), byId("projectName").textContent || say("Chưa có", "None yet")],
      [
        say("Trạng thái", "State"),
        !hasData && !SPCReport().length
          ? say("Chưa có dữ liệu", "No data")
          : !isFile
            ? say("Chưa lưu thành file", "Not saved to a file")
            : SPCProjectFile.isChanged()
              ? say("Có thay đổi chưa lưu vào file", "Changes are not in the file yet")
              : say("Đã lưu", "Saved"),
      ],
      [say("Dữ liệu", "Data"), hasData ? byId("dataInfo").textContent : "—"],
      [
        say("Đồ thị đã thiết lập", "Charts with a setup"),
        hasData ? String(SPCSave.chartsOfTable().length) : "0",
      ],
      [say("Đồ thị trong báo cáo", "Charts in the report"), String(SPCReport().length)],
    ];
  }
  function paint() {
    byId("fileFacts").replaceChildren(
      ...facts().flatMap(([name, value]) => [
        Object.assign(document.createElement("dt"), { textContent: name }),
        Object.assign(document.createElement("dd"), { textContent: value }),
      ]),
    );
  }
  function open() {
    paint();
    page.showModal();
  }
  opener.onclick = open;
  byId("fileBack").onclick = () => page.close();
  byId("fileData").onclick = () => byId("file").click();
  /* each command runs on the page below */
  page
    .querySelector("nav")
    .addEventListener("click", (event) => event.target.closest("button") && page.close(), {
      capture: true,
    });
  /* for a computer that others use, too: everything this app keeps in the browser, except language and layout */
  const KEPT = new Set(["spc-tracker-lang", "spc-ribbon"]);
  byId("clearStored").onclick = () => {
    byId("clearDlg").showModal();
    byId("clearCancel").focus();
  };
  byId("clearCancel").onclick = () => byId("clearDlg").close();
  byId("clearYes").onclick = async () => {
    byId("clearDlg").close();
    SPCSave.forget();
    for (const key of Object.keys(localStorage)) {
      if (/^spc-/.test(key) && !KEPT.has(key)) localStorage.removeItem(key);
    }
    document.dispatchEvent(new Event("spc:forget"));
    byId("draftsOn").checked = false;
    await byId("draftsOn").onchange();
    paint();
    SPCUI.toast(say("Đã xoá dữ liệu trên máy này", "The data on this computer was deleted"));
  };
  byId("draftsOn").addEventListener("change", () => setTimeout(paint, 50));
  document.addEventListener("keydown", (event) => {
    /* without this the browser would open a file in place of the app */
    if (
      (event.ctrlKey || event.metaKey) &&
      !event.shiftKey &&
      !event.altKey &&
      event.key.toLowerCase() === "o"
    ) {
      event.preventDefault();
      if (!document.querySelector("dialog[open]")) open();
    }
  });
  const label = () => {
    opener.textContent = window.SPCLanguage.one(SPCUI.now(), "File", "Tệp");
    opener.title = say("Mở, lưu dự án (Ctrl + O)", "Open and save projects (Ctrl + O)");
    byId("fileBack").setAttribute("aria-label", say("Quay lại", "Back"));
  };
  SPCUI.onPaint.push(label);
  label();
  window.SPCFilePage = { open };
})();
