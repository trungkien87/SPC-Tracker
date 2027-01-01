/* Looking at the chart: zoom, pan, step back and forward, Esc; and the small "back to the first name"
   buttons beside a title that was changed. Nothing here changes the chart itself. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCChartTools = window.SPCChartTools;
  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  const chart = () => byId("chart");
  const has3d = SPCChartTools.has3d;
  const plot = document.querySelector(".plot");

  /* ---- what is shown now: the range of each axis, or the camera of a 3D chart */
  const axisKeys = () =>
    Object.keys(chart()._fullLayout || {}).filter((key) => {
      const axis = chart()._fullLayout[key];
      return /^[xy]axis\d*$/.test(key) && axis && axis.range && !axis.fixedrange;
    });
  function readView() {
    if (has3d()) {
      return { "scene.camera": structuredClone(chart()._fullLayout.scene.camera) };
    }
    return Object.fromEntries(
      axisKeys().map((key) => [key + ".range", chart()._fullLayout[key].range.slice()]),
    );
  }
  let views = [];
  let place = 0;
  let isMoving = false;
  let keepViews = false;
  const same = (first, second) => JSON.stringify(first) === JSON.stringify(second);
  const isUsable = () =>
    SPCChartTools.hasChart() && !SPCChartTools.isSheet() && (has3d() || axisKeys().length);
  function start() {
    setTimeout(() => {
      if (!SPCChartTools.hasChart()) {
        views = [];
      } else if (keepViews) {
        keepViews = false;
      } else {
        views = [readView()];
        place = 0;
      }
      paint();
    }, 0);
  }
  function remember(event) {
    const isView = Object.keys(event.detail || {}).some((key) =>
      /^[xy]axis\d*\.(range|autorange)|^scene\.camera/.test(key),
    );
    if (!isView || isMoving || !views.length) {
      return;
    }
    const view = readView();
    if (!same(view, views[place])) {
      views = [...views.slice(0, place + 1).slice(-30), view];
      place = views.length - 1;
    }
    if (window.SPCView === "zoom") {
      /* one region for one press of the tool, so that the next drag does not zoom by mistake */
      setTool("");
    }
    paint();
  }
  async function show(index) {
    if (!views[index] || index === place) {
      return;
    }
    place = index;
    if (index === 0) {
      keepViews = true;
      window.SPCFormat.fullView();
    } else {
      isMoving = true;
      try {
        await window.Plotly.relayout(chart(), structuredClone(views[index]));
      } finally {
        isMoving = false;
      }
    }
    paint();
  }
  function scale(factor) {
    if (has3d()) {
      const camera = structuredClone(chart()._fullLayout.scene.camera);
      for (const letter of ["x", "y", "z"]) {
        camera.eye[letter] *= factor;
      }
      return window.Plotly.relayout(chart(), { "scene.camera": camera });
    }
    const changes = {};
    for (const key of axisKeys()) {
      const axis = chart()._fullLayout[key];
      const [first, second] = axis.range.map((item) => axis.r2l(item));
      const middle = (first + second) / 2;
      const half = ((second - first) / 2) * factor;
      changes[key + ".range"] = [axis.l2r(middle - half), axis.l2r(middle + half)];
    }
    return window.Plotly.relayout(chart(), changes);
  }

  /* ---- the tools */
  function setTool(name) {
    window.SPCView = name;
    isMoving = true;
    window.Plotly.relayout(
      chart(),
      has3d()
        ? { "scene.dragmode": name === "pan" ? "pan" : "turntable" }
        : { dragmode: name === "" ? false : name },
    ).finally(() => (isMoving = false));
    paint();
  }
  const ICONS = {
    zoom: '<path d="M4 9V4h5M15 4h5v5M4 15v5h5"/><circle cx="14" cy="14" r="4"/><path d="m17 17 4 4"/>',
    pan: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
    larger:
      '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5M10.500 7.500v6M7.500 10.500h6"/>',
    smaller: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5M7.500 10.500h6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    forward: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    home: '<path d="m4 11 8-7 8 7M6 9.500V20h12V9.500M10 20v-6h4v6"/>',
    reset: '<path d="M4 12a8 8 0 1 0 3-6M4 4v4h4"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  const TOOLS = [
    ["zoom", ["Phóng vùng", "Zoom to a region"], () => setTool(window.SPCView === "zoom" ? "" : "zoom")],
    ["pan", ["Di chuyển", "Pan"], () => setTool(window.SPCView === "pan" ? "" : "pan")],
    ["larger", ["Phóng to", "Zoom in"], () => scale(0.75)],
    ["smaller", ["Thu nhỏ", "Zoom out"], () => scale(1 / 0.75)],
    ["back", ["Khung nhìn trước", "Previous view"], () => show(place - 1)],
    ["forward", ["Khung nhìn sau", "Next view"], () => show(place + 1)],
    ["home", ["Xem toàn bộ", "Full view"], () => (place ? show(0) : window.SPCFormat.fullView())],
  ];
  const row = document.createElement("div");
  row.id = "viewRow";
  const bar = document.createElement("div");
  bar.id = "viewBar";
  bar.setAttribute("role", "toolbar");
  const hint = document.createElement("span");
  hint.id = "viewHint";
  hint.setAttribute("role", "status");
  const buttons = TOOLS.map(([name, , run]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "iconBtn";
    button.dataset.view = name;
    button.innerHTML = svg(name);
    button.onclick = run;
    return button;
  });
  bar.append(hint, ...buttons);
  byId("sampleBar").before(row);
  row.append(byId("sampleBar"), bar);
  function paint() {
    bar.hidden = !isUsable();
    bar.setAttribute("aria-label", say("Xem đồ thị", "View of the chart"));
    TOOLS.forEach(([name, label], index) => {
      const button = buttons[index];
      button.title = say(...label);
      button.setAttribute("aria-label", say(...label));
      if (name === "zoom" || name === "pan") {
        button.setAttribute("aria-pressed", String(window.SPCView === name));
      }
      button.disabled = (name === "back" && place < 1) || (name === "forward" && place >= views.length - 1);
    });
    buttons[0].hidden = has3d();
    hint.textContent =
      window.SPCView === "zoom"
        ? say("Kéo để chọn vùng. Esc để thoát.", "Drag to choose a region. Esc to leave.")
        : window.SPCView === "pan"
          ? say("Kéo để di chuyển. Esc để thoát.", "Drag to move. Esc to leave.")
          : place > 0 && !has3d()
            ? say("Esc để về khung nhìn trước.", "Esc for the previous view.")
            : "";
    setTimeout(placeResets, 0);
  }

  /* ---- Esc: ends a drag, then the tool, then goes one view back */
  let dragFrom = null;
  plot.addEventListener(
    "pointerdown",
    (event) => (dragFrom = event.button === 0 && window.SPCView ? [event.clientX, event.clientY] : null),
    true,
  );
  window.addEventListener("pointerup", () => (dragFrom = null), true);
  /* back to where the drag began, then released: Plotly takes this as no drag */
  function cancelDrag() {
    const cover = document.querySelector(".dragcover");
    const [clientX, clientY] = dragFrom;
    dragFrom = null;
    for (const name of ["mousemove", "mouseup"]) {
      (cover || document).dispatchEvent(new MouseEvent(name, { bubbles: true, clientX, clientY, button: 0 }));
    }
  }
  const isBusyElsewhere = () =>
    !!document.querySelector(
      "dialog[open], :popover-open, .pop:not([hidden]), .ctxMenu:not([hidden]), .edit:not([hidden]), .quick:not([hidden])",
    ) || !!document.activeElement?.closest("input, textarea, select, [contenteditable]");
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !isUsable()) {
        return;
      }
      const dragging = dragFrom && window.SPCView;
      if (!dragging && isBusyElsewhere()) {
        return;
      }
      if (dragging || window.SPCView) {
        if (dragging) {
          cancelDrag();
        }
        setTool("");
      } else if (place > 0 && !has3d() && !document.body.classList.contains("presenting")) {
        show(place - 1);
      } else {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );

  /* ---- a changed title or axis name has a button that brings the first name back */
  const RESETS = [
    ["title", "title", ".gtitle"],
    ["x", "xLabel", ".xtitle"],
    ["y", "yLabel", ".ytitle"],
  ].map(([key, id, selector]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "iconBtn nameReset";
    button.dataset.reset = key;
    button.hidden = true;
    button.innerHTML = svg("reset");
    button.onclick = () => SPCChartTools.resetText(key);
    plot.append(button);
    return { button, id, selector };
  });
  function placeResets() {
    const frame = plot.getBoundingClientRect();
    for (const { button, id, selector } of RESETS) {
      const text = chart().querySelector(selector);
      const shown = !!byId(id).value.trim() && !!text && !SPCChartTools.isSheet();
      button.hidden = !shown;
      if (shown) {
        const bounds = text.getBoundingClientRect();
        const isUpright = bounds.height > bounds.width && id === "yLabel";
        const left = isUpright ? bounds.left + bounds.width / 2 - 14 : bounds.right + 6;
        const top = isUpright ? bounds.top - 34 : bounds.top + bounds.height / 2 - 14;
        button.style.left = Math.max(0, Math.min(left - frame.left, frame.width - 28)) + "px";
        button.style.top = Math.max(0, top - frame.top) + "px";
        button.title = say("Trở về tên ban đầu", "Back to the first name");
        button.setAttribute("aria-label", button.title);
      }
    }
  }
  document.addEventListener("spc:drawn", () => {
    start();
  });
  document.addEventListener("spc:loaded", () => (window.SPCView = ""));
  let typeBefore = "";
  document.addEventListener("spc:stats", () => {
    if (byId("type").value !== typeBefore) {
      typeBefore = byId("type").value;
      window.SPCView = "";
    }
    setTimeout(paint, 60);
  });
  document.addEventListener("spc:plot", (event) => {
    remember(event);
    setTimeout(placeResets, 30);
  });
  new ResizeObserver(() => setTimeout(placeResets, 60)).observe(plot);
  SPCUI.onPaint.push(paint);
  window.SPCView = "";
  window.SPCViews = { paint };
})();
