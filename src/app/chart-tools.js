/* Commands for the open chart: the contextual ribbon tab, the context menu and its small editors.
   Every command writes to the input that already holds the option in the left panel. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCApp = window.SPCApp;
  const SPCEditor = window.SPCEditor;
  const words = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  /* ribbon buttons have room for one language only */
  const short = (vietnamese, english) => (SPCUI.now() === "en" ? english : vietnamese);
  const element = (tag, properties, ...children) => {
    const created = Object.assign(document.createElement(tag), properties);
    created.append(...children);
    return created;
  };
  const escapeHtml = (text) =>
    String(text).replace(
      /[&<>"]/g,
      (sign) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[sign],
    );
  const plainText = (text) =>
    String(text || "")
      .replace(/<br>|<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const ICONS = {
    auto: '<path d="M4 20V4M4 20h16M8 15l4-5 3 3 5-7"/>',
    grid: '<path d="M4 4h16v16H4zM4 9.5h16M4 15h16M9.5 4v16M15 4v16"/>',
    legend: '<path d="M4 7h6M4 12h6M4 17h6M14 7h6M14 12h6M14 17h6"/>',
    label: '<path d="M4 17l5-6 4 3 7-8M7 20h10"/>',
    line: '<path d="M4 12h3M10.5 12h3M17 12h3M4 20V4M4 20h16"/>',
    note: '<path d="M4 5h16v11h-9l-4 4v-4H4z"/>',
    name: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    launcher: '<path d="M9 9l9 9M18 11v7h-7M5 15V5h10"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    arrow: '<path d="m9 6 6 6-6 6"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  const chart = () => byId("chart");
  const typeNow = () => byId("type").value;
  const hasChart = () => !!(chart()._fullLayout && chart().data && chart().data.length);

  /* ---- where each option lives */
  const extraInput = (key) => byId("extraCtl").querySelector(`[data-k="${key}"]`);
  const visible = (wrapId, id) => (byId(wrapId).hidden ? null : byId(id));
  const INPUTS = {
    lsl: () => visible("specWrap", "lsl") || extraInput("lsl"),
    usl: () => visible("specWrap", "usl") || extraInput("usl"),
    target: () => extraInput("target"),
    rules: () => visible("rulesWrap", "rules") || extraInput("rules"),
    base: () => visible("baseWrap", "base") || extraInput("base"),
    logx: () => visible("logWrap", "logx"),
    logy: () => visible("logWrap", "logy"),
  };
  const input = (name) => INPUTS[name]();
  function setValue(target, value) {
    if (target.type === "checkbox") {
      target.checked = value;
    } else {
      target.value = value;
    }
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const isSheet = () => {
    const layout = chart().layout || {};
    return layout.meta === "report" || (chart().data || []).some((trace) => trace.type === "table");
  };
  const canSetAxes = () => !byId("advAxes").hidden;
  /* pies, clouds and polar charts have no X and Y axis to name */
  const hasAxes = () =>
    !isSheet() &&
    !!(chart()._fullLayout && (chart()._fullLayout.scene || (chart()._fullLayout._plots || {}).xy)) &&
    !(chart().data || []).some((trace) => /^(pie|scatterpolar|barpolar)$/.test(trace.type || "")) &&
    (chart().layout.xaxis || {}).visible !== false;
  const canLabel = () =>
    !isSheet() &&
    (chart().data || []).some(
      (trace) =>
        trace.type === "bar" || ((trace.type || "scatter") === "scatter" && /markers/.test(trace.mode || "")),
    );
  const gridShown = () => {
    const layout = chart()._fullLayout || {};
    const axis = layout.scene ? layout.scene.xaxis : layout.yaxis;
    return !!axis && axis.showgrid !== false;
  };
  const legendShown = () => !!(chart()._fullLayout && chart()._fullLayout.showlegend);
  const axesAutomatic = () => ["xmin", "xmax", "ymin", "ymax"].every((id) => !byId(id).value.trim());
  const automaticAxes = () => {
    ["xmin", "xmax", "ymin", "ymax"].forEach((id) => (byId(id).value = ""));
    SPCApp.draw();
  };
  const toggleGrid = () => setValue(byId("edGrid"), gridShown() ? "off" : "on");
  const toggleLegend = () => setValue(byId("edLegend"), legendShown() ? "off" : "on");
  const toggleLabels = () => setValue(byId("edLabels"), !byId("edLabels").checked);
  const has3d = () => !!(chart()._fullLayout && chart()._fullLayout.scene);

  /* ---- contextual ribbon tab */
  function field(name, text) {
    const source = input(name);
    const control =
      source.tagName === "SELECT" ? source.cloneNode(true) : element("input", { inputMode: "decimal" });
    control.removeAttribute("id");
    control.removeAttribute("data-k");
    control.value = source.value;
    control.dataset.mirror = name;
    control.onchange = () => {
      setValue(input(name), control.value);
      if (name === "rules" && control.value === "custom") {
        SPCUI.showOption("rules");
      }
    };
    return element(
      "label",
      { className: name === "rules" ? "ruleSet" : "" },
      element("span", { textContent: text }),
      control,
    );
  }
  function toolButton(name, icon, text, pressed, run) {
    const button = element("button", { type: "button", className: "ticon" });
    button.innerHTML = svg(icon);
    button.append(element("span", { textContent: text }));
    button.dataset.command = name;
    if (pressed !== null) {
      button.setAttribute("aria-pressed", String(pressed));
    }
    button.onclick = () => run(button);
    return button;
  }
  function group(name, section, ...controls) {
    const launcher = element("button", { type: "button", className: "launch" });
    const text = `${words("Tuỳ chọn nâng cao", "Advanced options")}: ${name}`;
    launcher.innerHTML = svg("launcher");
    launcher.title = text;
    launcher.setAttribute("aria-label", text);
    launcher.dataset.section = section;
    launcher.onclick = () => SPCUI.showOption(section);
    return element(
      "div",
      { className: "rg" },
      element("div", { className: "rr" }, ...controls),
      element(
        "div",
        { className: "foot" },
        element("span", { className: "rc", textContent: name }),
        launcher,
      ),
    );
  }
  function ribbonGroups() {
    const groups = [];
    const limits = [
      ["lsl", "LSL"],
      ["usl", "USL"],
      ["target", "Target"],
    ].filter(([name]) => input(name));
    if (limits.length) {
      groups.push(
        group(
          short("Giới hạn", "Limits"),
          "limits",
          element("div", { className: "fields" }, ...limits.map(([name, text]) => field(name, text))),
        ),
      );
    }
    if (input("rules")) {
      groups.push(
        group(
          short("Quy tắc", "Rules"),
          "rules",
          element("div", { className: "fields" }, field("rules", short("Bộ quy tắc", "Rule set"))),
        ),
      );
    }
    const axes = [];
    if (canSetAxes()) {
      axes.push(toolButton("auto", "auto", short("Tự động", "Automatic"), axesAutomatic(), automaticAxes));
      for (const [name, text] of [
        ["logx", "log X"],
        ["logy", "log Y"],
      ]) {
        const source = input(name);
        if (source) {
          axes.push(toolButton(name, "auto", text, source.checked, () => setValue(source, !source.checked)));
        }
      }
    }
    if (!isSheet()) {
      if (hasAxes()) {
        axes.push(
          toolButton("names", "name", short("Tên trục", "Axis names"), null, () => SPCUI.showOption("axes")),
        );
        groups.push(group(short("Trục", "Axes"), "axes", ...axes));
      }
      groups.push(
        group(
          short("Hiển thị", "Display"),
          "show",
          ...(hasAxes() ? [toolButton("grid", "grid", short("Lưới", "Grid"), gridShown(), toggleGrid)] : []),
          toolButton("legend", "legend", short("Chú giải", "Legend"), legendShown(), toggleLegend),
          ...(canLabel()
            ? [
                toolButton(
                  "labels",
                  "label",
                  short("Nhãn số", "Values"),
                  byId("edLabels").checked,
                  toggleLabels,
                ),
              ]
            : []),
        ),
      );
    }
    if (canSetAxes()) {
      groups.push(
        group(
          short("Thêm", "Add"),
          "add",
          toolButton("line", "line", short("Đường tham chiếu", "Reference line"), null, (button) =>
            editLine(null, under(button)),
          ),
          toolButton("note", "note", short("Ghi chú", "Note"), null, (button) =>
            editNote(null, under(button)),
          ),
        ),
      );
    }
    return groups;
  }

  /* ---- popups */
  const menu = element("div", { id: "chartMenu", className: "ctxMenu" });
  const submenu = element("div", { id: "chartSubmenu", className: "ctxMenu" });
  const editor = element("form", { id: "chartEdit", className: "edit", noValidate: true });
  for (const popup of [menu, submenu, editor]) {
    popup.hidden = true;
    document.body.append(popup);
  }
  menu.setAttribute("role", "menu");
  submenu.setAttribute("role", "menu");
  editor.setAttribute("role", "dialog");
  editor.setAttribute("aria-labelledby", "chartEditTitle");
  let returnTo = null;
  let menuItems = [];
  let submenuItems = [];
  let spot = [0, 0];
  const under = (button) => {
    const bounds = button.getBoundingClientRect();
    returnTo = button;
    return [bounds.left, bounds.bottom + 6];
  };
  function hidePopups() {
    menu.hidden = submenu.hidden = editor.hidden = true;
    byId("chartMore").setAttribute("aria-expanded", "false");
  }
  function closePopups() {
    const wasOpen = !menu.hidden || !editor.hidden;
    hidePopups();
    if (wasOpen && returnTo && returnTo.isConnected) {
      returnTo.focus({ preventScroll: true });
    }
    return wasOpen;
  }
  function put(popup, left, top) {
    popup.hidden = false;
    popup.style.left = popup.style.top = "0px";
    const bounds = popup.getBoundingClientRect();
    popup.style.left = Math.max(8, Math.min(left, innerWidth - bounds.width - 8)) + "px";
    popup.style.top = Math.max(8, Math.min(top, innerHeight - bounds.height - 8)) + "px";
  }
  function fillMenu(popup, title, items) {
    popup.replaceChildren(
      element("p", { textContent: title }),
      ...items.map((item, index) => {
        if (item === "-") {
          return element("hr", {});
        }
        const button = element("button", { type: "button", tabIndex: -1, disabled: !!item.off });
        button.dataset.index = index;
        const checkable = item.on !== undefined;
        button.setAttribute("role", checkable ? "menuitemcheckbox" : "menuitem");
        if (checkable) {
          button.setAttribute("aria-checked", String(!!item.on));
        }
        if (item.items) {
          button.setAttribute("aria-haspopup", "menu");
        }
        button.innerHTML =
          `<i>${item.swatch ? `<b class="sw" style="background:${item.swatch}"></b>` : item.on ? svg("check") : ""}</i>` +
          `<span>${escapeHtml(item.text)}</span>${item.items ? svg("arrow") : ""}`;
        return button;
      }),
    );
  }
  function openMenu(title, items, left, top) {
    hidePopups();
    menuItems = items;
    spot = [left, top];
    fillMenu(menu, title, items);
    put(menu, left, top);
    menu.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  }
  function openSubmenu(item, button, focus) {
    submenuItems = item.items;
    fillMenu(submenu, item.text, item.items);
    const bounds = button.getBoundingClientRect();
    put(submenu, bounds.right + 4, bounds.top - 32);
    const own = submenu.getBoundingClientRect();
    if (own.left < bounds.right && bounds.left - own.width - 4 > 8) {
      submenu.style.left = bounds.left - own.width - 4 + "px";
    }
    if (focus) {
      submenu.querySelector("button").focus({ preventScroll: true });
    }
  }
  function runItem(popup, button, focus = true) {
    const item = (popup === menu ? menuItems : submenuItems)[Number(button.dataset.index)];
    if (item.items) {
      return openSubmenu(item, button, focus);
    }
    hidePopups();
    item.run();
    if (editor.hidden && returnTo && returnTo.isConnected && document.activeElement === document.body) {
      returnTo.focus({ preventScroll: true });
    }
  }
  for (const popup of [menu, submenu]) {
    popup.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (button) {
        runItem(popup, button);
      }
    });
    popup.addEventListener("contextmenu", (event) => event.preventDefault());
    popup.addEventListener("pointerover", (event) => {
      const button = event.target.closest("button");
      if (!button || button.disabled || event.pointerType === "touch") {
        return;
      }
      button.focus({ preventScroll: true });
      if (popup === menu) {
        submenu.hidden = true;
        if (menuItems[Number(button.dataset.index)].items) {
          runItem(menu, button, false);
        }
      }
    });
    popup.addEventListener("keydown", (event) => {
      const buttons = [...popup.querySelectorAll("button:not(:disabled)")];
      const position = buttons.indexOf(document.activeElement);
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (step) {
        event.preventDefault();
        buttons[(position + step + buttons.length) % buttons.length].focus();
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        buttons[event.key === "Home" ? 0 : buttons.length - 1].focus();
      } else if (event.key === "ArrowRight" && document.activeElement.hasAttribute("aria-haspopup")) {
        event.preventDefault();
        runItem(popup, document.activeElement);
      } else if (event.key === "ArrowLeft" && popup === submenu) {
        event.preventDefault();
        submenu.hidden = true;
        menu
          .querySelector(`[data-index="${menuItems.findIndex((item) => item.items === submenuItems)}"]`)
          .focus();
      } else if (event.key === "Tab") {
        event.preventDefault();
        closePopups();
      }
    });
  }
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (![menu, submenu, editor].some((popup) => popup.contains(event.target))) {
        hidePopups();
      }
    },
    true,
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && closePopups()) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
  window.addEventListener("resize", (event) => event.detail !== "chart" && hidePopups());

  /* ---- small editors */
  let save = null;
  const numberIn = (text) => {
    const cleaned = String(text).trim();
    return cleaned === ""
      ? null
      : (window.Core.parseLimit(cleaned, cleaned.includes(",") ? "comma" : "dot") ?? NaN);
  };
  const textField = (name, text, value, numeric, length = 60) =>
    `<label>${escapeHtml(text)}<input name="${name}" ${numeric ? 'inputmode="decimal"' : ""} maxlength="${length}" value="${escapeHtml(value ?? "")}"></label>`;
  function openEditor(title, body, onSave, position, button) {
    hidePopups();
    save = onSave;
    editor.innerHTML =
      `<h2 id="chartEditTitle">${escapeHtml(title)}</h2>${body}<p class="err" role="alert" hidden></p>` +
      `<div class="acts"><button type="button" data-cancel>${onSave ? words("Huỷ", "Cancel") : words("Đóng", "Close")}</button>` +
      (onSave
        ? `<button type="submit" class="primary">${escapeHtml(button || words("Lưu", "Save"))}</button>`
        : "") +
      "</div>";
    put(editor, ...(position || spot));
    (editor.querySelector("input, textarea, select") || editor.querySelector("button")).focus({
      preventScroll: true,
    });
  }
  const refuse = (text) => {
    const message = editor.querySelector(".err");
    message.textContent = text;
    message.hidden = false;
    editor.querySelector("input, textarea")?.focus();
    return false;
  };
  editor.addEventListener("submit", (event) => {
    event.preventDefault();
    if (save(Object.fromEntries(new FormData(editor))) !== false) {
      closePopups();
    }
  });
  editor.addEventListener("click", (event) => {
    if (event.target.closest("[data-cancel]")) {
      closePopups();
    }
  });
  const wrongNumber = () => words("Chỉ nhập số.", "Enter a number.");
  function editRange(axis, position) {
    const low = byId(axis + "min");
    const high = byId(axis + "max");
    openEditor(
      words(`Khoảng trục ${axis.toUpperCase()}`, `${axis.toUpperCase()} axis range`),
      `<div class="two2">${textField("low", "Min", low.value, true)}${textField("high", "Max", high.value, true)}</div>`,
      (values) => {
        const [first, second] = [numberIn(values.low), numberIn(values.high)];
        if (Number.isNaN(first) || Number.isNaN(second)) {
          return refuse(wrongNumber());
        }
        if (first !== null && second !== null && first >= second) {
          return refuse(words("Min phải nhỏ hơn max.", "Min must be below max."));
        }
        low.value = values.low.trim();
        high.value = values.high.trim();
        SPCApp.draw();
      },
      position,
    );
  }
  function editName(axis, position) {
    const target = byId(axis + "Label");
    const current = ((chart().layout[axis + "axis"] || {}).title || {}).text;
    openEditor(
      words(`Tên trục ${axis.toUpperCase()}`, `${axis.toUpperCase()} axis name`),
      textField("name", words("Tên (đơn vị)", "Name (unit)"), target.value || plainText(current)),
      (values) => {
        setValue(target, values.name.trim());
      },
      position,
    );
  }
  function editLimit(name, position) {
    const target = input(name);
    openEditor(
      words("Giới hạn ", "Limit ") + name.toUpperCase(),
      textField("value", words("Giá trị", "Value"), target.value, true),
      (values) => {
        const value = numberIn(values.value);
        if (value === null || Number.isNaN(value)) {
          return refuse(wrongNumber());
        }
        const other = input(name === "lsl" ? "usl" : "lsl");
        const bound = other ? numberIn(other.value) : null;
        if (bound !== null && (name === "lsl" ? value >= bound : value <= bound)) {
          return refuse(words("LSL phải nhỏ hơn USL.", "LSL must be below USL."));
        }
        setValue(target, values.value.trim());
      },
      position,
    );
  }
  /* reference lines: one text input for each direction, "name = value; name = value" */
  const linesOf = (id) =>
    byId(id)
      .value.split(";")
      .map((part) => part.trim())
      .filter(Boolean);
  const splitLine = (text) => {
    const cut = text.lastIndexOf("=");
    return { name: text.slice(0, Math.max(0, cut)).trim(), value: text.slice(cut + 1).trim() };
  };
  function editLine(line, position, direction = "href") {
    const current = line ? splitLine(linesOf(line.id)[line.index]) : { name: "Target", value: "" };
    openEditor(
      line
        ? words("Sửa đường tham chiếu", "Edit reference line")
        : words("Thêm đường tham chiếu", "Add a reference line"),
      (line
        ? ""
        : `<label>${words("Hướng", "Direction")}<select name="id"><option value="href">${words("Ngang", "Horizontal")}</option><option value="vref" ${direction === "vref" ? "selected" : ""}>${words("Dọc", "Vertical")}</option></select></label>`) +
        textField("name", words("Tên", "Name"), current.name, false, 24) +
        textField("value", words("Giá trị", "Value"), current.value, true),
      (values) => {
        const value = numberIn(values.value);
        const name = values.name.replace(/[;=]/g, " ").trim();
        if (!name) {
          return refuse(words("Nhập tên đường.", "Enter a name."));
        }
        if (value === null || Number.isNaN(value)) {
          return refuse(wrongNumber());
        }
        const id = line ? line.id : values.id;
        const lines = linesOf(id);
        lines[line ? line.index : lines.length] = `${name} = ${values.value.trim()}`;
        setValue(byId(id), lines.join("; "));
      },
      position,
    );
  }
  function removeLine(line) {
    setValue(
      byId(line.id),
      linesOf(line.id)
        .filter((item, index) => index !== line.index)
        .join("; "),
    );
    SPCUI.toast(words("Đã xoá đường", "Line removed"));
  }
  function editNote(point, position) {
    const rows = byId("annot")
      .value.split("\n")
      .filter((row) => row.trim());
    const head = point ? `${point.x}; ${point.y}; ` : "";
    const existing = point ? rows.findIndex((row) => row.startsWith(head)) : -1;
    openEditor(
      words("Ghi chú trên đồ thị", "Note on the chart"),
      (point ? "" : `<div class="two2">${textField("x", "X", "")}${textField("y", "Y", "", true)}</div>`) +
        textField(
          "text",
          words("Nội dung", "Text"),
          existing >= 0 ? rows[existing].slice(head.length) : "",
          false,
          120,
        ),
      (values) => {
        if (!values.text.trim()) {
          return refuse(words("Nhập nội dung ghi chú.", "Enter the note."));
        }
        if (!point && (!values.x.trim() || !Number.isFinite(numberIn(values.y) ?? NaN))) {
          return refuse(words("Nhập vị trí X và Y.", "Enter the X and Y position."));
        }
        const start = point ? head : `${values.x.trim()}; ${values.y.trim()}; `;
        rows[existing >= 0 ? existing : rows.length] = start + values.text.trim();
        setValue(byId("annot"), rows.join("\n"));
      },
      position,
    );
  }
  function showRow(details) {
    openEditor(
      words(`Dòng ${details.number}`, `Row ${details.number}`),
      `<dl class="rowList">${details.cells
        .map(([name, value]) => `<dt>${escapeHtml(name)}</dt><dd>${escapeHtml(value || "—")}</dd>`)
        .join("")}</dl>` +
        (details.reason
          ? `<p class="info">${words("Đã loại", "Left out")}: ${escapeHtml(details.reason)}</p>`
          : ""),
      null,
    );
  }
  function leaveOut(point, details) {
    openEditor(
      words(`Loại dòng ${details.number} khỏi tính toán`, `Leave row ${details.number} out`),
      `<p class="info">${escapeHtml(details.name)} = ${escapeHtml(details.value)}</p><label>${words("Lý do (bắt buộc)", "Reason (required)")}<textarea name="reason" rows="2" maxlength="120"></textarea></label>`,
      (values) => {
        const reason = values.reason.replace(/\s+/g, " ").trim();
        if (reason.length < 5) {
          return refuse(
            words(
              "Nhập nguyên nhân đã xác minh, ít nhất 5 ký tự.",
              "Enter the verified cause, 5 characters or more.",
            ),
          );
        }
        SPCApp.leaveOut(point, reason);
        SPCUI.toast(words(`Đã loại dòng ${details.number}`, `Row ${details.number} left out`));
      },
      null,
      words("Loại điểm", "Leave out"),
    );
  }

  /* ---- what lies under the pointer */
  function toChart(clientX, clientY) {
    const bounds = chart().getBoundingClientRect();
    const scale = bounds.width / chart().offsetWidth || 1;
    return [(clientX - bounds.left) / scale, (clientY - bounds.top) / scale];
  }
  const axisOf = (trace, letter) =>
    chart()._fullLayout[(trace[letter + "axis"] || letter).replace(letter, letter + "axis")];
  const pixel = (axis, value) => axis._offset + axis.d2p(value);
  function segmentDistance(x, y, x0, y0, x1, y1) {
    const length = (x1 - x0) ** 2 + (y1 - y0) ** 2;
    const share = length
      ? Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / length))
      : 0;
    return Math.hypot(x - x0 - share * (x1 - x0), y - y0 - share * (y1 - y0));
  }
  function nearestPoint(x, y) {
    let best = { distance: 11 };
    let series = { distance: 7 };
    chart()._fullData.forEach((trace) => {
      if (trace.type !== "scatter" || trace.visible !== true || !trace.x || !trace.y) {
        return;
      }
      const [xaxis, yaxis] = [axisOf(trace, "x"), axisOf(trace, "y")];
      if (!xaxis || !yaxis || !xaxis.d2p || trace.y.length > 20000) {
        return;
      }
      let previous = null;
      for (let index = 0; index < trace.y.length; index++) {
        const point = [pixel(xaxis, trace.x[index]), pixel(yaxis, trace.y[index])];
        if (!Number.isFinite(point[0]) || !Number.isFinite(point[1]) || trace.y[index] === null) {
          previous = null;
          continue;
        }
        const distance = Math.hypot(point[0] - x, point[1] - y);
        if (/markers/.test(trace.mode) && distance < best.distance) {
          best = { distance, trace: trace.index, index, x: trace.x[index], y: trace.y[index] };
        }
        if (previous && /lines/.test(trace.mode)) {
          const gap = segmentDistance(x, y, ...previous, ...point);
          if (gap < series.distance) {
            series = { distance: gap, trace: trace.index };
          }
        }
        previous = point;
      }
    });
    return [best.trace === undefined ? null : best, series.trace === undefined ? null : series];
  }
  /* straight lines drawn across the plot: own reference lines, LSL and USL, calculated limits */
  function nearestLine(x, y) {
    const layout = chart()._fullLayout;
    let best = null;
    for (const shape of layout.shapes || []) {
      if (shape.type !== "line") {
        continue;
      }
      const horizontal = shape.xref === "paper" && shape.y0 === shape.y1;
      const vertical = shape.yref === "paper" && shape.x0 === shape.x1;
      if (!horizontal && !vertical) {
        continue;
      }
      const reference = horizontal ? shape.yref : shape.xref;
      const axis = layout[reference.replace(/^([xy])/, "$1axis")];
      if (!axis || !axis.r2p) {
        continue;
      }
      const value = horizontal ? shape.y0 : shape.x0;
      const distance = Math.abs(axis._offset + axis.r2p(value) - (horizontal ? y : x));
      if (distance < 7 && (!best || distance < best.distance)) {
        best = { distance, value, horizontal, plain: /^[xy]$/.test(reference) };
      }
    }
    if (!best) {
      return null;
    }
    const same = (text) => {
      const value = numberIn(text);
      return value !== null && Math.abs(value - best.value) <= Math.abs(best.value) * 1e-9 + 1e-12;
    };
    if (best.plain) {
      const id = best.horizontal ? "href" : "vref";
      const index = linesOf(id).findIndex((line) => same(splitLine(line).value));
      if (index >= 0) {
        return { ...best, own: { id, index }, name: splitLine(linesOf(id)[index]).name };
      }
      for (const name of ["lsl", "usl"]) {
        if (input(name) && same(input(name).value)) {
          return { ...best, limit: name, name: name.toUpperCase() };
        }
      }
    }
    return { ...best, name: words("Đường tính từ dữ liệu", "Calculated line") };
  }
  function targetAt(clientX, clientY, source) {
    if (source && source.closest && source.closest("#chart .legend")) {
      return { kind: "legend" };
    }
    const layout = chart()._fullLayout;
    if (!layout || isSheet() || layout.scene || layout.polar || !layout._plots || !layout._plots.xy) {
      return { kind: "background" };
    }
    const [x, y] = toChart(clientX, clientY);
    const size = layout._size;
    const inside = x >= size.l && x <= size.l + size.w && y >= size.t && y <= size.t + size.h;
    if (!inside) {
      if (x < size.l && y >= size.t && y <= size.t + size.h) {
        return { kind: "axis", axis: "y" };
      }
      if (y > size.t + size.h && y < size.t + size.h + 64 && x >= size.l && x <= size.l + size.w) {
        return { kind: "axis", axis: "x" };
      }
      return { kind: "background" };
    }
    const [point, series] = nearestPoint(x, y);
    if (point) {
      return { kind: "point", ...point };
    }
    const line = nearestLine(x, y);
    if (line) {
      return { kind: "line", ...line };
    }
    if (series) {
      return { kind: "series", trace: series.trace };
    }
    const hovered = (chart()._hoverdata || [])[0];
    if (hovered && /^(bar|histogram|box|violin)$/.test(hovered.fullData?.type)) {
      const box = hovered.bbox;
      if (!box || (x >= box.x0 - size.l * 0 - 40 && x <= box.x1 + 40)) {
        return { kind: "series", trace: hovered.curveNumber };
      }
    }
    return { kind: "background" };
  }

  /* ---- commands for each target: at most 12, one submenu level */
  const COLORS = [
    ["#2F6CB6", "Xanh dương", "Blue"],
    ["#12687A", "Xanh cổ vịt", "Teal"],
    ["#AC6D9A", "Tím hồng", "Mauve"],
    ["#796640", "Nâu", "Brown"],
    ["#545454", "Xám", "Grey"],
  ];
  const DASHES = [
    ["solid", "Liền", "Solid"],
    ["dash", "Gạch", "Dashed"],
    ["dot", "Chấm", "Dotted"],
  ];
  const SYMBOLS = [
    ["circle", "Tròn", "Circle"],
    ["square", "Vuông", "Square"],
    ["diamond", "Thoi", "Diamond"],
    ["circle-open", "Tròn rỗng", "Open circle"],
  ];
  function seriesItems(index) {
    const trace = chart()._fullData[index] || {};
    const choose = (key, options) =>
      options.map(([value, vietnamese, english]) => ({
        text: words(vietnamese, english),
        on: SPCEditor.get(index, key) === value,
        run: () => SPCEditor.set(index, key, value),
      }));
    return [
      {
        text: words("Đổi màu", "Colour"),
        items: COLORS.map(([color, vietnamese, english]) => ({
          text: words(vietnamese, english),
          swatch: color,
          run: () => SPCEditor.set(index, "color", color),
        })),
      },
      ...(/lines/.test(trace.mode || "")
        ? [{ text: words("Kiểu đường", "Line style"), items: choose("dash", DASHES) }]
        : []),
      ...(/markers/.test(trace.mode || "")
        ? [{ text: words("Kiểu điểm", "Marker"), items: choose("symbol", SYMBOLS) }]
        : []),
      ...(canLabel()
        ? [{ text: words("Hiện nhãn số", "Show values"), on: byId("edLabels").checked, run: toggleLabels }]
        : []),
      ...((chart().data || []).length > 1
        ? [
            "-",
            {
              text: words("Ẩn chuỗi này", "Hide this series"),
              run: () => SPCEditor.set(index, "hidden", true),
            },
          ]
        : []),
    ];
  }
  const gridItem = () => ({ text: words("Hiện lưới", "Show grid"), on: gridShown(), run: toggleGrid });
  const legendPlace = (value) => () => setValue(byId("edLegend"), value);
  function commandsFor(target) {
    if (target.kind === "point") {
      const row = SPCApp.rowOfPoint(target.trace, target.index);
      const details = row && SPCApp.pointDetails(row);
      const name = plainText(chart()._fullData[target.trace].name);
      return [
        details
          ? words(`Dòng ${details.number}: ${details.value}`, `Row ${details.number}: ${details.value}`)
          : name,
        [
          ...(details
            ? [{ text: words("Xem dòng dữ liệu", "View the data row"), run: () => showRow(details) }]
            : []),
          ...(canSetAxes() && (axisOf(chart()._fullData[target.trace], "y") || {})._name === "yaxis"
            ? [
                {
                  text: words("Ghi chú điểm…", "Note on this point…"),
                  run: () => editNote({ x: target.x, y: target.y }),
                },
              ]
            : []),
          ...(details
            ? [
                "-",
                row.excluded
                  ? {
                      text: words("Khôi phục điểm", "Restore this point"),
                      run: () => {
                        SPCApp.putBack(row);
                        SPCUI.toast(
                          words(`Đã khôi phục dòng ${details.number}`, `Row ${details.number} restored`),
                        );
                      },
                    }
                  : {
                      text: words("Loại khỏi tính toán…", "Leave out of calculation…"),
                      run: () => leaveOut(row, details),
                    },
              ]
            : []),
          "-",
          ...seriesItems(target.trace).filter((item) => item !== "-"),
        ],
      ];
    }
    if (target.kind === "series") {
      return [
        plainText(chart()._fullData[target.trace].name) || words("Chuỗi dữ liệu", "Series"),
        seriesItems(target.trace),
      ];
    }
    if (target.kind === "axis") {
      const axis = target.axis;
      const log = canSetAxes() && input("log" + axis);
      const filled = byId(axis + "min").value.trim() || byId(axis + "max").value.trim();
      const category = (chart()._fullLayout[axis + "axis"] || {}).type === "category";
      return [
        words("Trục ", "Axis ") + axis.toUpperCase(),
        [
          ...(canSetAxes() && !category
            ? [
                { text: words("Đặt min, max…", "Set min, max…"), run: () => editRange(axis) },
                {
                  text: words("Khoảng tự động", "Automatic range"),
                  on: !filled,
                  run: () => {
                    byId(axis + "min").value = byId(axis + "max").value = "";
                    SPCApp.draw();
                  },
                },
              ]
            : []),
          ...(log
            ? [
                {
                  text: words("Thang log", "Log scale"),
                  on: log.checked,
                  run: () => setValue(log, !log.checked),
                },
              ]
            : []),
          gridItem(),
          "-",
          { text: words("Đổi tên trục…", "Rename the axis…"), run: () => editName(axis) },
          ...(canSetAxes() && !category
            ? [
                {
                  text: words("Thêm đường tham chiếu…", "Add a reference line…"),
                  run: () => editLine(null, null, axis === "y" ? "href" : "vref"),
                },
              ]
            : []),
        ],
      ];
    }
    if (target.kind === "line") {
      if (target.own) {
        return [
          target.name || words("Đường tham chiếu", "Reference line"),
          [
            { text: words("Sửa đường…", "Edit the line…"), run: () => editLine(target.own) },
            "-",
            { text: words("Xoá đường", "Remove the line"), run: () => removeLine(target.own) },
          ],
        ];
      }
      if (target.limit) {
        return [
          target.name,
          [
            { text: words("Sửa giá trị…", "Edit the value…"), run: () => editLimit(target.limit) },
            {
              text: words("Mở nhóm Giới hạn", "Open Limits"),
              run: () => SPCUI.showOption("limits"),
            },
            "-",
            {
              text: words("Xoá giới hạn ", "Remove ") + target.name,
              run: () => setValue(input(target.limit), ""),
            },
          ],
        ];
      }
      return [
        target.name,
        [
          ...(input("base")
            ? [
                {
                  text: words("Cách tính giới hạn", "How limits are set"),
                  run: () => SPCUI.showOption("rules"),
                },
              ]
            : []),
          ...(input("rules")
            ? [{ text: words("Chọn quy tắc", "Choose rules"), run: () => SPCUI.showOption("rules") }]
            : []),
          {
            text: words("Hướng dẫn đồ thị này", "Help for this chart"),
            run: () => byId("chartHelp").click(),
          },
        ],
      ];
    }
    if (target.kind === "legend") {
      const place = byId("edLegend").value;
      return [
        words("Chú giải", "Legend"),
        [
          { text: words("Phía dưới", "Below"), on: place === "bottom", run: legendPlace("bottom") },
          { text: words("Bên phải", "On the right"), on: place === "right", run: legendPlace("right") },
          "-",
          { text: words("Đổi tên chuỗi", "Rename a series"), run: () => SPCUI.showOption("show") },
          { text: words("Ẩn chú giải", "Hide the legend"), run: legendPlace("off") },
        ],
      ];
    }
    return [byId("stageTitle").textContent, backgroundItems()];
  }
  function backgroundItems() {
    const limits = input("lsl") || input("usl") || input("target");
    return [
      ...(canSetAxes()
        ? [
            {
              text: words("Thêm", "Add"),
              items: [
                { text: words("Đường tham chiếu…", "Reference line…"), run: () => editLine(null) },
                { text: words("Ghi chú…", "Note…"), run: () => editNote(null) },
              ],
            },
          ]
        : []),
      ...(limits ? [{ text: words("Giới hạn", "Limits"), run: () => SPCUI.showOption("limits") }] : []),
      ...(input("rules") ? [{ text: words("Quy tắc", "Rules"), run: () => SPCUI.showOption("rules") }] : []),
      ...(isSheet()
        ? []
        : [
            ...(hasAxes() ? [{ text: words("Trục", "Axes"), run: () => SPCUI.showOption("axes") }] : []),
            { text: words("Hiển thị", "Display"), run: () => SPCUI.showOption("show") },
            ...(legendShown()
              ? []
              : [{ text: words("Hiện chú giải", "Show the legend"), on: false, run: toggleLegend }]),
          ]),
      ...(SPCEditor.anyHidden()
        ? [{ text: words("Hiện lại mọi chuỗi", "Show all series"), run: SPCEditor.showAll }]
        : []),
      "-",
      { text: words("Sao chép ảnh", "Copy the image"), run: () => byId("copy").click() },
      { text: words("Xuất ảnh PNG", "Export as PNG"), run: () => byId("png").click() },
      { text: words("Thêm vào báo cáo", "Add to the report"), run: () => byId("repAdd").click() },
      "-",
      { text: words("Đặt lại trình bày", "Reset the appearance"), run: resetLook },
    ];
  }
  function resetLook() {
    for (const id of ["title", "xLabel", "yLabel", "xmin", "xmax", "ymin", "ymax", "href", "vref", "annot"]) {
      byId(id).value = "";
    }
    SPCEditor.reset();
    SPCUI.toast(words("Đã đặt lại trình bày", "Appearance reset"));
  }

  /* ---- opening the menu: right click, long press, keyboard, the "…" button */
  const plot = document.querySelector(".plot");
  plot.tabIndex = 0;
  plot.setAttribute("role", "group");
  let pressedAt = [0, 0];
  let pressTimer = 0;
  let cursor = null;
  function openAt(clientX, clientY, source) {
    if (!hasChart()) {
      return;
    }
    returnTo = plot;
    openMenu(...commandsFor(targetAt(clientX, clientY, source)), clientX, clientY);
  }
  plot.addEventListener(
    "pointerdown",
    (event) => {
      pressedAt = [event.clientX, event.clientY];
      clearTimeout(pressTimer);
      if (event.pointerType === "touch" && event.isPrimary) {
        const source = event.target;
        pressTimer = setTimeout(() => openAt(...pressedAt, source), 550);
      }
    },
    true,
  );
  const moved = (event) => Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > 8;
  window.addEventListener("pointermove", (event) => moved(event) && clearTimeout(pressTimer), true);
  for (const name of ["pointerup", "pointercancel"]) {
    window.addEventListener(name, () => clearTimeout(pressTimer), true);
  }
  /* dragging with the right button turns or moves a 3D chart: no menu after a drag */
  plot.addEventListener(
    "contextmenu",
    (event) => {
      if (!hasChart()) {
        return;
      }
      event.preventDefault();
      const source = event.target;
      if (has3d() && event.buttons & 2) {
        /* macOS and Linux send this event while the button is still down: wait for the release */
        window.addEventListener(
          "pointerup",
          (release) => moved(release) || setTimeout(() => openAt(release.clientX, release.clientY, source)),
          { capture: true, once: true },
        );
      } else if (!(has3d() && event.button === 2 && moved(event))) {
        openAt(event.clientX, event.clientY, source);
      }
    },
    true,
  );
  plot.addEventListener(
    "dblclick",
    (event) => {
      if (!hasChart() || event.target.closest("text, .legend, .modebar")) {
        return;
      }
      const target = targetAt(event.clientX, event.clientY, event.target);
      returnTo = plot;
      spot = [event.clientX, event.clientY];
      if (target.kind === "axis" && canSetAxes()) {
        const category = (chart()._fullLayout[target.axis + "axis"] || {}).type === "category";
        category ? editName(target.axis) : editRange(target.axis);
      } else if (target.kind === "point") {
        const row = SPCApp.rowOfPoint(target.trace, target.index);
        row ? showRow(SPCApp.pointDetails(row)) : SPCUI.showOption("show");
      } else if (target.kind === "series") {
        SPCUI.showOption("show");
      } else if (target.kind === "line" && target.own) {
        editLine(target.own);
      } else if (target.kind === "line" && target.limit) {
        editLimit(target.limit);
      }
    },
    true,
  );
  /* keyboard: arrows walk along the points of the first series, Shift+F10 opens the menu there */
  function pointPixels(trace, index) {
    const full = chart()._fullData[trace];
    const bounds = chart().getBoundingClientRect();
    const scale = bounds.width / chart().offsetWidth || 1;
    return [
      bounds.left + pixel(axisOf(full, "x"), full.x[index]) * scale,
      bounds.top + pixel(axisOf(full, "y"), full.y[index]) * scale,
    ];
  }
  plot.addEventListener("keydown", (event) => {
    if (!hasChart() || event.target !== plot) {
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const trace = chart()._fullData.findIndex(
      (item) => item.type === "scatter" && /markers/.test(item.mode || ""),
    );
    if (step && trace >= 0 && chart()._fullLayout._plots?.xy) {
      event.preventDefault();
      const count = chart()._fullData[trace].y.length;
      cursor = {
        trace,
        index: ((cursor && cursor.trace === trace ? cursor.index : step > 0 ? -1 : 0) + step + count) % count,
      };
      window.Plotly.Fx.hover(chart(), [{ curveNumber: trace, pointNumber: cursor.index }]);
    } else if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      returnTo = plot;
      if (cursor && chart()._fullData[cursor.trace]?.y?.[cursor.index] !== undefined) {
        openAt(...pointPixels(cursor.trace, cursor.index));
      } else {
        const bounds = plot.getBoundingClientRect();
        openMenu(byId("stageTitle").textContent, backgroundItems(), bounds.left + 80, bounds.top + 60);
      }
    }
  });
  plot.addEventListener("blur", () => (cursor = null));
  byId("chartMore").onclick = () => {
    const button = byId("chartMore");
    const bounds = button.getBoundingClientRect();
    returnTo = button;
    openMenu(byId("stageTitle").textContent, backgroundItems(), bounds.right - 240, bounds.bottom + 4);
    button.setAttribute("aria-expanded", "true");
  };
  SPCUI.onPaint.push(() =>
    plot.setAttribute(
      "aria-label",
      words("Đồ thị. Nhấn Shift + F10 để mở lệnh.", "Chart. Press Shift + F10 for commands."),
    ),
  );
  window.SPCChartTools = { hasChart, ribbonGroups, commandsFor, openAt, LAUNCHER: svg("launcher") };
})();
