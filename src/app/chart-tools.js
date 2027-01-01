/* Commands for the open chart: the contextual ribbon tab, the context menu and its small editors.
   Every command writes to the input that already holds the option in the left panel. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCApp = window.SPCApp;
  const SPCEditor = window.SPCEditor;
  const SPCLook = window.SPCLook;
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
    elements:
      '<path d="m4 6 1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M11 6.500h9M11 12.500h9M11 18.500h9"/>',
    format:
      '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    template: '<path d="M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z"/>',
    reset: '<path d="M4 12a8 8 0 1 0 3-6M4 4v4h4"/>',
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
  const toggleGrid = () => setValue(byId("edGrid"), gridShown() ? "off" : "on");
  const toggleLegend = () => setValue(byId("edLegend"), legendShown() ? "off" : "on");
  const toggleLabels = () => setValue(byId("edLabels"), !byId("edLabels").checked);
  const has3d = () => !!(chart()._fullLayout && chart()._fullLayout.scene);

  /* ---- contextual ribbon tab */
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
  function group(name, large, small) {
    return window.SPCMenu.groupBox(name, large, small);
  }
  const openFormat = (part) => window.SPCFormat.open(part);
  function ribbonGroups() {
    if (isSheet()) {
      return [];
    }
    const groups = [];
    const elements = toolButton("elements", "elements", short("Thành phần", "Elements"), null, (button) =>
      toggleEditor(button, () => openElements(...under(button))),
    );
    elements.setAttribute("aria-haspopup", "menu");
    elements.setAttribute("aria-expanded", "false");
    const logs = ["logx", "logy"].filter((name) => canSetAxes() && input(name));
    groups.push(
      group(
        short("Hiển thị", "Show"),
        [elements],
        [
          toolButton("legend", "legend", short("Chú giải", "Legend"), legendShown(), toggleLegend),
          ...(hasAxes() ? [toolButton("grid", "grid", short("Lưới", "Grid"), gridShown(), toggleGrid)] : []),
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
          ...logs.map((name) =>
            toolButton(name, "auto", name === "logx" ? "log X" : "log Y", input(name).checked, () =>
              setValue(input(name), !input(name).checked),
            ),
          ),
        ],
      ),
    );
    if (canSetAxes()) {
      const opens = (button) => {
        button.setAttribute("aria-haspopup", "dialog");
        button.setAttribute("aria-expanded", "false");
        return button;
      };
      groups.push(
        group(
          short("Thêm", "Add"),
          [
            opens(
              toolButton("line", "line", short("Tham chiếu", "Reference"), null, (button) =>
                toggleEditor(button, () => editLine(null, under(button))),
              ),
            ),
            opens(
              toolButton("note", "note", short("Ghi chú", "Note"), null, (button) =>
                toggleEditor(button, () => editNote(null, under(button))),
              ),
            ),
          ],
          [],
        ),
      );
    }
    const template = toolButton("template", "template", short("Mẫu", "Style"), null, (button) =>
      toggleEditor(button, () => {
        returnTo = button;
        const bounds = button.getBoundingClientRect();
        openMenu(
          words("Mẫu trình bày", "Saved style"),
          ["tplSave", "tplApply", "tplClear"].map((id) => ({
            text: byId(id).textContent || id,
            run: () => byId(id).click(),
          })),
          bounds.left,
          bounds.bottom + 4,
        );
      }),
    );
    byId("tplSave").textContent = words("Lưu mẫu", "Save the style");
    byId("tplApply").textContent = words("Áp dụng mẫu", "Apply the style");
    byId("tplClear").textContent = words("Xoá mẫu", "Delete the style");
    template.setAttribute("aria-haspopup", "menu");
    template.setAttribute("aria-expanded", "false");
    groups.push(
      group(
        short("Trình bày", "Appearance"),
        [toolButton("format", "format", short("Định dạng", "Format"), null, () => openFormat("chart"))],
        [template, toolButton("reset", "reset", short("Đặt lại", "Reset"), null, resetLook)],
      ),
    );
    return groups;
  }

  /* ---- popups */
  const menu = element("div", { id: "chartMenu", className: "ctxMenu" });
  const submenu = element("div", { id: "chartSubmenu", className: "ctxMenu" });
  const editor = element("form", { id: "chartEdit", className: "edit", noValidate: true });
  /* the short row of commands beside an element that was clicked */
  const quick = element("div", { id: "chartQuick", className: "quick" });
  quick.setAttribute("role", "toolbar");
  for (const popup of [menu, submenu, editor, quick]) {
    popup.hidden = true;
    document.body.append(popup);
  }
  menu.setAttribute("role", "menu");
  submenu.setAttribute("role", "menu");
  editor.setAttribute("role", "dialog");
  editor.setAttribute("aria-labelledby", "chartEditTitle");
  let returnTo = null;
  let quickTimer = 0;
  let quickItems = [];
  let menuItems = [];
  let submenuItems = [];
  let spot = [0, 0];
  const under = (button) => {
    const bounds = button.getBoundingClientRect();
    returnTo = button;
    return [bounds.left, bounds.bottom + 6];
  };
  function hidePopups() {
    menu.hidden = submenu.hidden = editor.hidden = quick.hidden = true;
    clearTimeout(quickTimer);
    document
      .querySelectorAll('#ribbon .ticon[aria-expanded="true"]')
      .forEach((button) => button.setAttribute("aria-expanded", "false"));
    byId("chartMore").setAttribute("aria-expanded", "false");
  }
  /* second press on the same button closes what the first press opened */
  function toggleEditor(button, open) {
    if (SPCUI.closes(button)) {
      return hidePopups();
    }
    open();
    button.setAttribute("aria-expanded", "true");
  }
  function closePopups() {
    const wasOpen = !menu.hidden || !editor.hidden || !quick.hidden;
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
    if (item.stay) {
      /* a list of switches stays open: several can be set in one go */
      item.run();
      const index = button.dataset.index;
      const bounds = popup.getBoundingClientRect();
      setTimeout(() => {
        if (!popup.hidden) {
          menuItems = elementItems();
          fillMenu(menu, menu.querySelector("p").textContent, menuItems);
          put(menu, bounds.left, bounds.top);
          menu.querySelector(`[data-index="${index}"]`)?.focus({ preventScroll: true });
        }
      }, 120);
      return;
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
      if (![menu, submenu, editor, quick].some((popup) => popup.contains(event.target))) {
        /* what was typed is kept: a press elsewhere, also on Save, ends the editor like Enter */
        if (commitEditor() !== false) {
          hidePopups();
        }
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
  window.addEventListener("resize", (event) => {
    if (event.detail === "chart") {
      return;
    }
    /* the keyboard of a tablet makes the window smaller while a note is typed */
    if (!editor.hidden && editor.contains(document.activeElement)) {
      const bounds = editor.getBoundingClientRect();
      put(editor, bounds.left, bounds.top);
    } else {
      hidePopups();
    }
  });
  /* an input method (Vietnamese, Chinese, Japanese) uses Enter, Esc and the arrows for itself */
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.isComposing || event.keyCode === 229) {
        event.stopImmediatePropagation();
      }
    },
    true,
  );

  /* ---- values at a place on the main panel; without a place: its middle */
  const tidy = (value, axis) => {
    const [low, high] = axis.range.map((item) => axis.r2l(item));
    const digits = Math.max(0, Math.min(12, 2 - Math.floor(Math.log10(Math.abs(high - low) || 1))));
    return String(Number(value.toFixed(digits)));
  };
  function axisValue(axis, position) {
    const value = axis.p2d(position);
    if (axis.type === "category") {
      return axis._categories[
        Math.max(0, Math.min(axis._categories.length - 1, Math.round(axis.p2r(position))))
      ];
    }
    return typeof value === "number" ? tidy(value, axis) : String(value).slice(0, 10);
  }
  function valueAt(at) {
    const { xaxis, yaxis } = chart()._fullLayout || {};
    if (!xaxis || !yaxis || !xaxis.p2d) {
      return null;
    }
    const [x, y] = at
      ? toChart(...at)
      : [xaxis._offset + xaxis._length / 2, yaxis._offset + yaxis._length / 2];
    const [left, top] = [x - xaxis._offset, y - yaxis._offset];
    if (top < 0 || top > yaxis._length || left < 0 || left > xaxis._length) {
      return null;
    }
    return { x: axisValue(xaxis, left), y: axisValue(yaxis, top) };
  }
  /* beside an axis only one of the two values is known */
  function alongAxis(at, letter) {
    const axis = at && chart()._fullLayout[letter + "axis"];
    if (!axis || !axis.p2d) {
      return "";
    }
    const position = toChart(...at)[letter === "x" ? 0 : 1] - axis._offset;
    return position >= 0 && position <= axis._length && axis.type !== "category"
      ? axisValue(axis, position)
      : "";
  }

  /* ---- small editors */
  let save = null;
  let startText = "";
  const editorText = () => JSON.stringify([...new FormData(editor)]);
  function commitEditor() {
    if (editor.hidden || !save || !save.keeps || editorText() === startText) {
      return true;
    }
    if (save(Object.fromEntries(new FormData(editor))) === false) {
      return false;
    }
    hidePopups();
    return true;
  }
  /* an editor whose text is kept when the user presses elsewhere */
  const keeps = (action) => Object.assign(action, { keeps: true });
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
    startText = editorText();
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
  /* reference lines: one text input for each direction, "name = value; name = value" */
  const linesOf = (id) =>
    byId(id)
      .value.split(";")
      .map((part) => part.trim())
      .filter(Boolean);
  const splitLine = (source) => {
    const { text, style } = SPCLook.readStyle(source);
    const cut = text.lastIndexOf("=");
    return { name: text.slice(0, Math.max(0, cut)).trim(), value: text.slice(cut + 1).trim(), style };
  };
  /* ---- the look of a note or a line, set in the same small editor */
  const optionTags = (options, chosen, first) =>
    (first ? `<option value="">${first}</option>` : "") +
    options
      .map(
        ([value, vietnamese, english]) =>
          `<option value="${value}" ${value === chosen ? "selected" : ""}>${words(vietnamese, english)}</option>`,
      )
      .join("");
  const colorField = (name, text, value, start) =>
    `<label>${text}<input type="color" name="${name}" list="swatches" value="${value || start}"></label>`;
  const optionalColor = (name, text, value, start) =>
    `<span class="optColor"><label class="check"><input type="checkbox" name="has-${name}" ${value ? "checked" : ""}> ${text}</label><input type="color" name="${name}" list="swatches" aria-label="${text}" value="${value || start}"></span>`;
  const faceButton = (name, sign, text, on) =>
    `<label class="face ${name}" title="${text}"><input type="checkbox" name="${name}" aria-label="${text}" ${on ? "checked" : ""}><span aria-hidden="true">${sign}</span></label>`;
  const TEXT_COLOR = "#1c1c1c";
  const LINE_COLOR = "#666666";
  const fontSizeNow = () => (chart()._fullLayout.font || {}).size || 13;
  const noteStyleFields = (style) =>
    `<fieldset><legend>${words("Chữ", "Text")}</legend><div class="faces">` +
    faceButton("bold", "B", words("Đậm", "Bold"), style.bold) +
    faceButton("italic", "I", words("Nghiêng", "Italic"), style.italic) +
    faceButton("underline", "U", words("Gạch chân", "Underline"), style.underline) +
    `<label class="sizeBox">${words("Cỡ", "Size")}<input type="number" name="size" min="6" max="72" step="1" value="${style.size || fontSizeNow()}"></label>` +
    `<label>${words("Màu", "Colour")}<input type="color" name="color" list="swatches" value="${style.color || TEXT_COLOR}"></label></div>` +
    `<label>${words("Phông chữ", "Font")}<select name="font">${optionTags(SPCLook.FONTS, style.font || "sans")}</select></label></fieldset>` +
    `<fieldset><legend>${words("Khung và mũi tên", "Box and arrow")}</legend><div class="two2">` +
    optionalColor("fill", words("Nền", "Fill"), style.fill, "#fff4cc") +
    optionalColor("border", words("Viền", "Border"), style.border, "#666666") +
    `<label class="check"><input type="checkbox" name="arrow" ${style.noarrow ? "" : "checked"}> ${words("Mũi tên", "Arrow")}</label>` +
    "</div></fieldset>";
  /* only what differs from the chart is written, so a later change of the chart still reaches the note */
  const noteStyleFrom = (values) => ({
    size: Number(values.size) >= 6 && Number(values.size) !== fontSizeNow() ? Number(values.size) : undefined,
    color: values.color !== TEXT_COLOR ? values.color : undefined,
    font: values.font !== "sans" ? values.font : undefined,
    bold: !!values.bold,
    italic: !!values.italic,
    underline: !!values.underline,
    fill: values["has-fill"] ? values.fill : undefined,
    border: values["has-border"] ? values.border : undefined,
    noarrow: !values.arrow,
  });
  const lineStyleFields = (style) =>
    `<div class="three">${colorField("color", words("Màu", "Colour"), style.color, LINE_COLOR)}` +
    `<label>${words("Độ dày", "Width")}<input type="number" name="width" min="0.5" max="12" step="0.5" value="${style.width || 1.5}"></label>` +
    `<label>${words("Kiểu", "Style")}<select name="dash">${optionTags(SPCLook.DASHES, style.dash || "dot")}</select></label></div>`;
  const lineStyleFrom = (values) => ({
    color: values.color !== LINE_COLOR ? values.color : undefined,
    width: Number(values.width) > 0 && Number(values.width) !== 1.5 ? Number(values.width) : undefined,
    dash: values.dash !== "dot" ? values.dash : undefined,
  });
  function editLine(line, position, direction = "href", at = null) {
    const current = line
      ? splitLine(linesOf(line.id)[line.index])
      : { name: "Target", value: alongAxis(at, direction === "href" ? "y" : "x"), style: {} };
    openEditor(
      line
        ? words("Sửa đường tham chiếu", "Edit reference line")
        : words("Thêm đường tham chiếu", "Add a reference line"),
      (line
        ? ""
        : `<label>${words("Hướng", "Direction")}<select name="id"><option value="href">${words("Ngang", "Horizontal")}</option><option value="vref" ${direction === "vref" ? "selected" : ""}>${words("Dọc", "Vertical")}</option></select></label>`) +
        textField("name", words("Tên", "Name"), current.name, false, 24) +
        textField("value", words("Giá trị", "Value"), current.value, true) +
        lineStyleFields(current.style),
      keeps((values) => {
        const value = numberIn(values.value);
        const name = values.name.replace(/[;={}]/g, " ").trim();
        if (!name) {
          return refuse(words("Nhập tên đường.", "Enter a name."));
        }
        if (value === null || Number.isNaN(value)) {
          return refuse(wrongNumber());
        }
        const id = line ? line.id : values.id;
        const lines = linesOf(id);
        lines[line ? line.index : lines.length] = SPCLook.writeStyle(
          `${name} = ${values.value.trim()}`,
          lineStyleFrom(values),
        );
        setValue(byId(id), lines.join("; "));
      }),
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
  function editNote(point, position, at = null) {
    const spotValue = valueAt(at) || valueAt(null) || { x: "", y: "" };
    const rows = byId("annot")
      .value.split("\n")
      .filter((row) => row.trim());
    const head = point ? `${point.x}; ${point.y}; ` : "";
    const existing = point ? rows.findIndex((row) => row.startsWith(head)) : -1;
    if (existing >= 0) {
      return editNoteRow(existing, position);
    }
    openEditor(
      words("Ghi chú trên đồ thị", "Note on the chart"),
      textField("text", words("Nội dung", "Text"), "", false, 120) +
        (point
          ? ""
          : `<div class="two2">${textField("x", words("Tại X", "At X"), spotValue.x)}${textField("y", words("Tại Y", "At Y"), spotValue.y, true)}</div>`) +
        noteStyleFields({}),
      keeps((values) => {
        if (!values.text.trim()) {
          return refuse(words("Nhập nội dung ghi chú.", "Enter the note."));
        }
        const names = axisNames("y");
        const goodY = names
          ? names.includes(values.y?.trim())
          : Number.isFinite(numberIn(values.y ?? "") ?? NaN);
        if (!point && (!values.x.trim() || !goodY)) {
          return refuse(words("Nhập vị trí X và Y.", "Enter the X and Y position."));
        }
        const start = point ? head : `${values.x.trim()}; ${values.y.trim()}; `;
        rows.push(SPCLook.writeStyle(start + values.text.trim(), noteStyleFrom(values)));
        setValue(byId("annot"), rows.join("\n"));
      }),
      position,
    );
  }
  /* the names along an axis of names, null for an axis of numbers */
  function axisNames(letter) {
    const axis = (chart()._fullLayout || {})[letter + "axis"];
    return axis && axis.type === "category" ? axis._categories.map((name) => String(name).trim()) : null;
  }
  /* notes drawn on the chart stand in the order of their lines in the input */
  const noteRows = () =>
    byId("annot")
      .value.split("\n")
      .filter((row) => row.trim());
  const noteNumber = (index) =>
    chart()
      .layout.annotations.slice(0, index)
      .filter((note) => note.name === "spc-note").length;
  const rewriteNote = (index) => editNoteRow(noteNumber(index));
  const splitNote = (row) => {
    const { text: plainRow, style } = SPCLook.readStyle(row || "");
    const [x = "", y = "", ...text] = plainRow.split(";");
    return { x: x.trim(), y: y.trim(), text: text.join(";").trim(), style };
  };
  function editNoteRow(number, position) {
    const rows = noteRows();
    const { x, y, text, style } = splitNote(rows[number]);
    openEditor(
      words("Sửa ghi chú", "Edit the note"),
      textField("text", words("Nội dung", "Text"), text, false, 120) + noteStyleFields(style),
      keeps((values) => {
        if (!values.text.trim()) {
          return refuse(words("Nhập nội dung ghi chú.", "Enter the note."));
        }
        rows[number] = SPCLook.writeStyle(`${x}; ${y}; ${values.text.trim()}`, noteStyleFrom(values));
        setValue(byId("annot"), rows.join("\n"));
      }),
      position,
    );
  }
  const removeNote = (index) => removeNoteRow(noteNumber(index));
  function removeNoteRow(number) {
    setValue(
      byId("annot"),
      noteRows()
        .filter((row, position) => position !== number)
        .join("\n"),
    );
    SPCUI.toast(words("Đã xoá ghi chú", "Note removed"));
  }
  /* title and axis names: one small editor, also used from the keyboard and on a tablet */
  const TEXTS = {
    title: {
      id: "title",
      name: () => words("Tiêu đề", "Title"),
      text: () => chart()._fullLayout.title?.text,
    },
    x: {
      id: "xLabel",
      name: () => words("Tên trục X", "Name of the X axis"),
      text: () => nameOfAxis("x"),
    },
    y: {
      id: "yLabel",
      name: () => words("Tên trục Y", "Name of the Y axis"),
      text: () => nameOfAxis("y"),
    },
  };
  const nameOfAxis = (letter) => chart()._fullLayout[letter + "axis"]?.title?.text;
  const isPlaceholder = (text) => /^Click to enter/.test(text || "");
  const textShown = (key) => {
    const text = TEXTS[key].text();
    return isPlaceholder(text) ? "" : plainText(text);
  };
  function editText(key) {
    openEditor(
      TEXTS[key].name(),
      textField("text", words("Nội dung", "Text"), textShown(key), false, 160),
      keeps((values) => setValue(byId(TEXTS[key].id), values.text.trim().normalize("NFC"))),
    );
  }
  function resetText(key) {
    setValue(byId(TEXTS[key].id), "");
    SPCUI.toast(words("Đã trở về tên ban đầu", "Back to the first name"));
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
        best = {
          distance,
          value,
          horizontal,
          plain: /^[xy]$/.test(reference),
          part: SPCLook.kindOfLine(shape),
        };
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
  function textTarget(source) {
    const label = source.closest("#chart .annotation");
    if (label) {
      const index = Number(label.dataset.index);
      const name = (chart().layout.annotations || [])[index]?.name;
      if (name === "spc-line") {
        const note = chart().layout.annotations[index];
        const number = chart()
          .layout.annotations.slice(0, index)
          .filter((item) => item.name === name && item.xref === note.xref).length;
        const id = note.xref === "paper" ? "href" : "vref";
        const line = linesOf(id)[number];
        return line && { kind: "line", own: { id, index: number }, name: splitLine(line).name };
      }
      return { kind: name === "spc-note" ? "note" : "label", index };
    }
    const text = source.closest("#chart .infolayer text");
    const match = text && /(?:^| )(?:(g)title|([xy])\d*title)(?: |$)/.exec(text.getAttribute("class") || "");
    return match && { kind: "text", key: match[1] ? "title" : match[2] };
  }
  function targetAt(clientX, clientY, source) {
    const text = source && source.closest && !isSheet() && textTarget(source);
    if (text) {
      return text;
    }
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

  /* ---- commands for each target: what to do there; how it looks is set in the Format tab */
  const formatItem = (vietnamese, english, part) => ({
    brief: words("Định dạng", "Format"),
    text: words(`Định dạng ${vietnamese}…`, `Format ${english}…`),
    run: () => openFormat(part),
  });
  const addLine = (direction, at) => ({
    text: words("Thêm đường tham chiếu…", "Add a reference line…"),
    run: () => editLine(null, null, direction, at),
  });
  const hideItem = (name, vietnamese, english) => ({
    text: words(vietnamese, english),
    brief: words("Ẩn", "Hide"),
    remove: true,
    run: () => SPCEditor.hide(name, true),
  });
  const formatLine = (part) =>
    part === "limits"
      ? ["-", formatItem("đường giới hạn", "limit lines", part)]
      : part === "center"
        ? ["-", formatItem("đường tâm", "centre line", part)]
        : [];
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
            ? [
                {
                  text: words("Xem dòng dữ liệu", "View the data row"),
                  brief: words("Xem dòng", "View row"),
                  run: () => showRow(details),
                },
              ]
            : []),
          ...(canSetAxes() && (axisOf(chart()._fullData[target.trace], "y") || {})._name === "yaxis"
            ? [
                {
                  text: words("Ghi chú điểm…", "Note on this point…"),
                  brief: words("Ghi chú", "Note"),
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
                      brief: words("Khôi phục", "Restore"),
                      run: () => {
                        SPCApp.putBack(row);
                        SPCUI.toast(
                          words(`Đã khôi phục dòng ${details.number}`, `Row ${details.number} restored`),
                        );
                      },
                    }
                  : {
                      text: words("Loại khỏi tính toán…", "Leave out of calculation…"),
                      brief: words("Loại điểm", "Leave out"),
                      run: () => leaveOut(row, details),
                    },
              ]
            : []),
          "-",
          formatItem("chuỗi", "series", "series:" + target.trace),
        ],
      ];
    }
    if (target.kind === "series") {
      return [
        plainText(chart()._fullData[target.trace].name) || words("Chuỗi dữ liệu", "Series"),
        [
          ...((chart().data || []).length > 1
            ? [
                {
                  text: words("Ẩn chuỗi này", "Hide this series"),
                  brief: words("Ẩn", "Hide"),
                  remove: true,
                  run: () => SPCEditor.set(target.trace, "hidden", true),
                },
                "-",
              ]
            : []),
          formatItem("chuỗi", "series", "series:" + target.trace),
        ],
      ];
    }
    if (target.kind === "axis") {
      const axis = target.axis;
      const filled = byId(axis + "min").value.trim() || byId(axis + "max").value.trim();
      const category = (chart()._fullLayout[axis + "axis"] || {}).type === "category";
      return [
        words("Trục ", "Axis ") + axis.toUpperCase(),
        [
          ...(canSetAxes() && !category
            ? [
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
          ...(canSetAxes() && !category && input("log" + axis)
            ? [
                {
                  text: words("Thang log", "Log scale"),
                  on: input("log" + axis).checked,
                  run: () => setValue(input("log" + axis), !input("log" + axis).checked),
                },
              ]
            : []),
          ...(canSetAxes() && !category ? [addLine(axis === "y" ? "href" : "vref", target.at)] : []),
          "-",
          formatItem("trục " + axis.toUpperCase(), axis.toUpperCase() + " axis", axis),
        ],
      ];
    }
    if (target.kind === "line") {
      if (target.own) {
        return [
          target.name || words("Đường tham chiếu", "Reference line"),
          [
            {
              text: words("Sửa đường…", "Edit the line…"),
              brief: words("Sửa", "Edit"),
              run: () => editLine(target.own),
            },
            {
              text: words("Xoá đường", "Remove the line"),
              brief: words("Xoá", "Delete"),
              remove: true,
              run: () => removeLine(target.own),
            },
            "-",
            formatItem("đường tham chiếu", "reference lines", "lines"),
          ],
        ];
      }
      if (target.limit) {
        return [
          target.name,
          [
            {
              text: words("Sửa trong Thiết lập", "Edit in Setup"),
              brief: words("Sửa giá trị", "Edit the value"),
              run: () => SPCUI.showOption("limits"),
            },
            hideItem("limits", "Ẩn các đường giới hạn", "Hide the limit lines"),
            ...formatLine(target.part),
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
                  brief: words("Cách tính", "Method"),
                  run: () => SPCUI.showOption("rules"),
                },
              ]
            : []),
          ...(input("rules")
            ? [{ text: words("Chọn quy tắc", "Choose rules"), run: () => SPCUI.showOption("rules") }]
            : []),
          hideItem("limits", "Ẩn các đường giới hạn", "Hide the limit lines"),
          {
            text: words("Hướng dẫn đồ thị này", "Help for this chart"),
            brief: words("Trợ giúp", "Help"),
            run: () => byId("chartHelp").click(),
          },
          ...formatLine(target.part),
        ],
      ];
    }
    if (target.kind === "legend") {
      return [
        words("Chú giải", "Legend"),
        [
          {
            text: words("Phía dưới", "Below"),
            on: chart()._fullLayout.legend?.orientation === "h",
            run: legendPlace("bottom"),
          },
          {
            text: words("Bên phải", "On the right"),
            on: chart()._fullLayout.legend?.orientation !== "h",
            run: legendPlace("right"),
          },
          { text: words("Ẩn chú giải", "Hide the legend"), run: legendPlace("off") },
          "-",
          formatItem("chú giải", "legend", "legend"),
        ],
      ];
    }
    if (target.kind === "text") {
      const { key } = target;
      return [
        TEXTS[key].name(),
        [
          { text: words("Sửa chữ…", "Edit the text…"), run: () => editText(key) },
          {
            text: words("Trở về tên ban đầu", "Back to the first name"),
            off: !byId(TEXTS[key].id).value.trim(),
            run: () => resetText(key),
          },
          hideItem(key, "Ẩn", "Hide"),
          "-",
          ...(key === "title"
            ? [formatItem("tiêu đề", "title", "title")]
            : commandsFor({ kind: "axis", axis: key, at: target.at })[1]),
        ],
      ];
    }
    if (target.kind === "note") {
      return [
        words("Ghi chú", "Note"),
        [
          {
            text: words("Sửa ghi chú…", "Edit the note…"),
            brief: words("Sửa", "Edit"),
            run: () => rewriteNote(target.index),
          },
          {
            text: words("Xoá ghi chú", "Delete the note"),
            brief: words("Xoá", "Delete"),
            remove: true,
            run: () => removeNote(target.index),
          },
          "-",
          formatItem("ghi chú", "notes", "notes"),
        ],
      ];
    }
    if (target.kind === "label") {
      return [
        plainText(chart().layout.annotations[target.index].text).slice(0, 40),
        [
          {
            text: words("Ẩn nhãn này", "Hide this label"),
            brief: words("Ẩn", "Hide"),
            remove: true,
            run: () => SPCEditor.hideLabel(target.index),
          },
        ],
      ];
    }
    return [byId("stageTitle").textContent, backgroundItems(target.at)];
  }
  /* every part of the chart with a switch: what was hidden is found again here */
  const acrossLines = () =>
    (chart().layout.shapes || []).filter(
      (shape) =>
        shape.type === "line" &&
        shape.name !== "spc-line" &&
        ((shape.xref === "paper" && shape.y0 === shape.y1) ||
          (shape.yref === "paper" && shape.x0 === shape.x1)),
    );
  function elementItems() {
    const own = (name, vietnamese, english) => ({
      text: words(vietnamese, english),
      on: !SPCEditor.isHidden(name),
      stay: true,
      run: () => SPCEditor.hide(name, !SPCEditor.isHidden(name)),
    });
    const isThere = (key) => SPCEditor.isHidden(key) || !!textShown(key);
    const series = (chart().data || []).slice(0, 12);
    return [
      ...(isThere("title") ? [own("title", "Tiêu đề", "Title")] : []),
      ...(hasAxes() && isThere("x") ? [own("x", "Tên trục X", "X axis name")] : []),
      ...(hasAxes() && isThere("y") ? [own("y", "Tên trục Y", "Y axis name")] : []),
      { text: words("Chú giải", "Legend"), on: legendShown(), stay: true, run: toggleLegend },
      ...(hasAxes() ? [{ text: words("Lưới", "Grid"), on: gridShown(), stay: true, run: toggleGrid }] : []),
      ...(canLabel()
        ? [{ text: words("Nhãn số", "Values"), on: byId("edLabels").checked, stay: true, run: toggleLabels }]
        : []),
      ...(acrossLines().length ? [own("limits", "Đường giới hạn", "Limit lines")] : []),
      ...(byId("href").value.trim() || byId("vref").value.trim()
        ? [own("lines", "Đường tham chiếu", "Reference lines")]
        : []),
      ...(noteRows().length ? [own("notes", "Ghi chú", "Notes")] : []),
      ...(series.length > 1
        ? [
            "-",
            ...series.map((trace, index) => ({
              text: plainText(trace.name) || words("Chuỗi ", "Series ") + (index + 1),
              on: trace.visible !== "legendonly" && trace.visible !== false,
              stay: true,
              run: () => SPCEditor.set(index, "hidden", trace.visible !== "legendonly"),
            })),
          ]
        : []),
    ];
  }
  function openElements(left, top) {
    openMenu(words("Thành phần trên đồ thị", "Elements of the chart"), elementItems(), left, top);
  }
  /* ---- a click on an element shows its commands beside it */
  function openQuick(target, left, top) {
    const [title, items] = commandsFor(target);
    quickItems = items.filter((item) => item !== "-" && !item.off && !item.items).slice(0, 4);
    if (!quickItems.length) {
      return;
    }
    quick.setAttribute("aria-label", title);
    quick.replaceChildren(
      element("b", { textContent: title }),
      ...quickItems.map((item) => {
        const button = element("button", { type: "button", textContent: item.brief || item.text });
        button.title = item.text;
        button.onclick = () => {
          spot = [left, top];
          hidePopups();
          item.run();
        };
        return button;
      }),
    );
    put(quick, left, top);
  }
  document.addEventListener("keydown", (event) => {
    const isText = event.target.closest?.("input, textarea, select, [contenteditable]");
    const item = quickItems.find((entry) => entry.remove);
    if (event.key === "Delete" && !quick.hidden && !isText && item) {
      event.preventDefault();
      hidePopups();
      item.run();
    }
  });
  function backgroundItems(at) {
    const series = (chart().data || []).slice(0, 6);
    const look = (vietnamese, english, name) => ({
      text: words(vietnamese, english),
      run: () => openFormat(name),
    });
    return [
      ...(canSetAxes()
        ? [
            {
              text: words("Thêm", "Add"),
              items: [
                {
                  text: words("Ghi chú…", "Note…"),
                  off: !!at && !valueAt(at),
                  run: () => editNote(null, null, at),
                },
                {
                  text: words("Đường tham chiếu…", "Reference line…"),
                  run: () => editLine(null, null, "href", at),
                },
              ],
            },
          ]
        : []),
      ...(isSheet()
        ? []
        : [
            {
              text: words("Định dạng", "Format"),
              items: [
                look("Toàn đồ thị", "Whole chart", "chart"),
                look("Tiêu đề", "Title", "title"),
                ...(hasAxes() ? [look("Trục X", "X axis", "x"), look("Trục Y", "Y axis", "y")] : []),
                look("Chú giải", "Legend", "legend"),
                ...series.map((trace, index) => {
                  const name = plainText(trace.name) || String(index + 1);
                  return look("Chuỗi " + name, "Series " + name, "series:" + index);
                }),
              ],
            },
          ]),
      ...(SPCEditor.anyHidden()
        ? [{ text: words("Hiện lại phần đã ẩn", "Show what was hidden"), run: SPCEditor.showAll }]
        : []),
      "-",
      { text: words("Sao chép ảnh", "Copy the image"), run: () => byId("copy").click() },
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
    openMenu(
      ...commandsFor({ ...targetAt(clientX, clientY, source), at: [clientX, clientY] }),
      clientX,
      clientY,
    );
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
  let pressedOn = null;
  plot.addEventListener(
    "pointerdown",
    (event) => (pressedOn = event.button === 0 && !window.SPCView ? event.target : null),
    true,
  );
  window.addEventListener(
    "pointerup",
    (event) => {
      const source = pressedOn;
      pressedOn = null;
      if (!source || moved(event) || !hasChart() || !menu.hidden || !editor.hidden) {
        return;
      }
      const target = targetAt(event.clientX, event.clientY, source);
      /* a click on a text edits it in place, a click in the legend shows or hides the series */
      if (/^(point|series|line|note|label)$/.test(target.kind)) {
        quickTimer = setTimeout(() => openQuick(target, event.clientX + 12, event.clientY + 12), 60);
      }
    },
    true,
  );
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
      hidePopups();
      returnTo = plot;
      spot = [event.clientX, event.clientY];
      if (target.kind === "axis") {
        openFormat(target.axis);
      } else if (target.kind === "point") {
        const row = SPCApp.rowOfPoint(target.trace, target.index);
        row ? showRow(SPCApp.pointDetails(row)) : openFormat("series:" + target.trace);
      } else if (target.kind === "series") {
        openFormat("series:" + target.trace);
      } else if (target.kind === "line" && target.own) {
        editLine(target.own);
      } else if (target.kind === "note") {
        rewriteNote(target.index);
      } else if (target.kind === "line" && target.limit) {
        SPCUI.showOption("limits");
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
    if (SPCUI.closes(button)) {
      return hidePopups();
    }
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
  /* ---- Format tab: one picker, only the options of the picked part */
  const part = byId("fmtPart");
  const hasLine = (kind) =>
    ((chart().layout || {}).shapes || []).some((shape) => SPCLook.kindOfLine(shape) === kind && !isSheet());
  /* the lines and notes of the chart as a list: press one to edit it */
  function paintLists() {
    const row = (text, edit, remove) => {
      const name = element("button", { type: "button", className: "itemName", textContent: text });
      name.title = words("Sửa và định dạng", "Edit and format");
      name.onclick = () => {
        const bounds = name.getBoundingClientRect();
        returnTo = name;
        edit([bounds.right + 8, bounds.top]);
      };
      const drop = element("button", { type: "button", className: "iconBtn" });
      drop.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>';
      drop.title = words("Xoá", "Delete");
      drop.setAttribute("aria-label", drop.title + ": " + text);
      drop.onclick = remove;
      return element("div", {}, name, drop);
    };
    const add = (text, run) => {
      const button = element("button", { type: "button", textContent: text });
      button.onclick = () => {
        const bounds = button.getBoundingClientRect();
        returnTo = button;
        run([bounds.right + 8, bounds.top]);
      };
      return button;
    };
    byId("lineList").replaceChildren(
      ...["href", "vref"].flatMap((id) =>
        linesOf(id).map((line, index) => {
          const { name, value } = splitLine(line);
          return row(
            (name ? name + " = " : "") + value,
            (position) => editLine({ id, index }, position),
            () => removeLine({ id, index }),
          );
        }),
      ),
      add(words("Thêm đường…", "Add a line…"), (position) => editLine(null, position)),
    );
    byId("noteList").replaceChildren(
      ...noteRows().map((line, number) =>
        row(
          splitNote(line).text || line,
          (position) => editNoteRow(number, position),
          () => removeNoteRow(number),
        ),
      ),
      add(words("Thêm ghi chú…", "Add a note…"), (position) => editNote(null, position)),
    );
  }
  function paintFormat(wanted) {
    const keep = wanted || part.value || "chart";
    const series = (chart().data || []).slice(0, 40);
    const option = (value, text) => new Option(text, value);
    const seriesGroup = element("optgroup", { label: words("Chuỗi dữ liệu", "Series") });
    if (series.length > 1) {
      seriesGroup.append(option("series:all", words("Tất cả chuỗi", "All series")));
    }
    series.forEach((trace, index) =>
      seriesGroup.append(option("series:" + index, plainText(trace.name) || `${index + 1}`)),
    );
    part.replaceChildren(
      option("chart", words("Toàn đồ thị", "Whole chart")),
      option("title", words("Tiêu đề", "Title")),
      ...(hasAxes() ? [option("x", words("Trục X", "X axis")), option("y", words("Trục Y", "Y axis"))] : []),
      ...(hasLine("limits") ? [option("limits", words("Đường giới hạn", "Limit lines"))] : []),
      ...(hasLine("center") ? [option("center", words("Đường tâm", "Centre line"))] : []),
      option("legend", words("Chú giải", "Legend")),
      ...(canSetAxes()
        ? [
            option("lines", words("Đường tham chiếu", "Reference lines")),
            option("notes", words("Ghi chú", "Notes")),
          ]
        : []),
      ...(series.length && !isSheet() ? [seriesGroup] : []),
    );
    part.value = [...part.options].some((item) => item.value === keep) ? keep : "chart";
    const kind = part.value.split(":")[0];
    document.querySelectorAll(".fmt").forEach((section) => (section.hidden = section.dataset.part !== kind));
    byId("smoothRow").hidden = !(chart().data || []).some((trace) => trace.type === "surface");
    byId("fmtPick").textContent = words("Phần cần định dạng", "Part to format");
    byId("fmtPlace").textContent = words("Vị trí", "Position");
    if (kind === "series") {
      const number = part.value.split(":")[1];
      const isTyping =
        byId("edSeries").value === number &&
        document.activeElement?.matches('.fmt[data-part="series"] input') &&
        document.activeElement.dataset.peek === undefined;
      /* a late drawing must not wipe out what is being typed */
      if (!isTyping) {
        byId("edSeries").value = number;
        byId("edSeries").onchange();
      }
    }
    paintLists();
    paintValues();
  }
  /* each option shows what the chart uses now; an empty input still means "automatic" */
  const layoutNow = () => chart()._fullLayout || {};
  const seriesNow = () => (chart()._fullData || [])[Number(byId("edSeries").value) || 0] || {};
  const single = (value) => (Array.isArray(value) ? value[0] : value);
  const hex = (color) => {
    const parts = /^rgba?\((\d+), ?(\d+), ?(\d+)/.exec(color || "");
    return parts
      ? "#" +
          parts
            .slice(1)
            .map((item) => Number(item).toString(16).padStart(2, "0"))
            .join("")
      : /^#[0-9a-f]{6}$/i.test(color)
        ? color
        : /^#[0-9a-f]{3}$/i.test(color)
          ? color.replace(/[0-9a-f]/gi, "$&$&")
          : "";
  };
  const limitNow = (letter, end) => () => {
    const axis = layoutNow()[letter + "axis"];
    if (!axis || !axis.range || !/^(linear|log)$/.test(axis.type)) {
      return "";
    }
    const values = axis.range.map((item) => axis.r2c(item)).sort((first, second) => first - second);
    return tidy(values[end], { range: values, r2l: Number });
  };
  const titleNow = (letter) => () => plainText(((layoutNow()[letter + "axis"] || {}).title || {}).text);
  const look = (key) => ({
    automatic: () => (SPCEditor.get(byId("edSeries").value, key) ?? "") === "",
    clear: () => SPCEditor.set(byId("edSeries").value, key, undefined),
  });
  const usual = (value) => (Array.isArray(value) ? value.find((item) => typeof item === "string") : value);
  const isLineType = () => /^scatter(3d|gl)?$/.test(seriesNow().type || "");
  const hasBody = (mode) =>
    mode.includes("markers") || /^(bar|histogram|box|violin)$/.test(seriesNow().type || "");
  const edgeNow = () =>
    (/^(box|violin)$/.test(seriesNow().type) ? seriesNow().line : (seriesNow().marker || {}).line) || {};
  const FORMAT = {
    title: { now: () => plainText((layoutNow().title || {}).text) },
    xLabel: { now: titleNow("x") },
    yLabel: { now: titleNow("y") },
    xmin: { now: limitNow("x", 0), redraw: true },
    xmax: { now: limitNow("x", 1), redraw: true },
    ymin: { now: limitNow("y", 0), redraw: true },
    ymax: { now: limitNow("y", 1), redraw: true },
    edFont: { now: () => (layoutNow().font || {}).size },
    edColor: {
      now: () => hex(single((seriesNow().line || {}).color || (seriesNow().marker || {}).color)),
      ...look("color"),
    },
    edWidth: { now: () => (seriesNow().line || {}).width, ...look("width"), shown: "lines" },
    edDash: { now: () => (seriesNow().line || {}).dash, ...look("dash"), shown: "lines" },
    edSymbol: { now: () => single((seriesNow().marker || {}).symbol), ...look("symbol"), shown: "markers" },
    edSize: { now: () => single((seriesNow().marker || {}).size), ...look("size"), shown: "markers" },
    edName: { now: () => plainText(seriesNow().name), ...look("name") },
    edMode: { now: () => seriesNow().mode, ...look("mode"), shown: () => isLineType() },
    edShape: {
      now: () => (seriesNow().line || {}).shape,
      ...look("shape"),
      shown: (mode) => seriesNow().type === "scatter" && mode.includes("lines"),
    },
    edFill: {
      now: () =>
        hex(
          /^(box|violin)$/.test(seriesNow().type) ? seriesNow().fillcolor : usual(seriesNow().marker?.color),
        ),
      ...look("fill"),
      shown: (mode) => hasBody(mode),
    },
    edEdge: { now: () => hex(single(edgeNow().color)), ...look("edge"), shown: (mode) => hasBody(mode) },
    edEdgeWidth: {
      now: () => single(edgeNow().width),
      ...look("edgeWidth"),
      shown: (mode) => hasBody(mode),
    },
    edOpacity: { now: () => Math.round((seriesNow().opacity ?? 1) * 100), ...look("opacity") },
    edLegend: {
      now: () => {
        const legend = layoutNow().legend || {};
        return !legendShown() ? "off" : legend.orientation === "h" ? "bottom" : "right";
      },
    },
  };
  /* ---- the options of chart-look.js: inputs, what they show now, and their way back to automatic */
  const faceOf = (font = {}) => {
    const bold = font.weight === "bold" || Number(font.weight) >= 600;
    return bold
      ? font.style === "italic"
        ? "both"
        : "bold"
      : font.style === "italic"
        ? "italic"
        : "regular";
  };
  const familyOf = (font = {}) =>
    /times|^serif/i.test(font.family || "")
      ? "serif"
      : /mono|consol|courier/i.test(font.family)
        ? "mono"
        : "sans";
  const fontNow = (font, prefix) => ({
    [prefix + "Size"]: font.size,
    [prefix + "Color"]: hex(font.color),
    [prefix + "Face"]: faceOf(font),
    [prefix + "Font"]: familyOf(font),
  });
  const axisNow = (letter) => {
    const axis = (layoutNow().scene || layoutNow())[letter + "axis"] || {};
    return {
      ...fontNow((axis.title || {}).font || {}, "name"),
      step: typeof axis.dtick === "number" ? Number(axis.dtick.toPrecision(6)) : "",
      digits: "",
      tickSize: (axis.tickfont || {}).size,
      tickColor: hex((axis.tickfont || {}).color),
      angle: axis.tickangle === "auto" ? "" : axis.tickangle,
      lineColor: hex(axis.linecolor),
      lineWidth: axis.linewidth,
      grid: axis.showgrid ? "on" : "off",
      gridColor: hex(axis.gridcolor),
      gridWidth: axis.gridwidth,
    };
  };
  const acrossNow = (kind) => {
    const shape = (layoutNow().shapes || []).find((item) => SPCLook.kindOfLine(item) === kind);
    const line = (shape && shape.line) || {};
    return { color: hex(line.color), width: line.width, dash: line.dash };
  };
  const LOOK_NOW = {
    chart: () => ({
      font: familyOf(layoutNow().font),
      textColor: hex((layoutNow().font || {}).color),
      plotFill: hex(layoutNow().plot_bgcolor) || "#ffffff",
      paperFill: hex(layoutNow().paper_bgcolor) || "#ffffff",
      palette: "standard",
    }),
    title: () => ({
      ...fontNow((layoutNow().title || {}).font || {}, "text"),
      align: { 0: "left", 1: "right" }[(layoutNow().title || {}).x] || "center",
    }),
    x: () => axisNow("x"),
    y: () => axisNow("y"),
    legend: () => {
      const legend = layoutNow().legend || {};
      return {
        size: (legend.font || {}).size,
        color: hex((legend.font || {}).color),
        fill: hex(legend.bgcolor) || "#ffffff",
        border: hex(legend.bordercolor),
      };
    },
    limits: () => acrossNow("limits"),
    center: () => acrossNow("center"),
  };
  const isLinear = (letter) => ((layoutNow().scene || layoutNow())[letter + "axis"] || {}).type === "linear";
  const LABELS = [];
  function buildLooks() {
    const swatches = element("datalist", { id: "swatches" });
    swatches.append(...SPCLook.SWATCHES.map((value) => element("option", { value })));
    document.body.append(swatches);
    for (const [name, groups] of Object.entries(SPCLook.GROUPS)) {
      const section = document.querySelector(`.fmt[data-part="${name}"]`);
      for (const { title, fields } of groups) {
        if (title) {
          const heading = element("h4", {});
          LABELS.push([heading, title]);
          section.append(heading);
        }
        let row = null;
        for (const [index, field] of fields.entries()) {
          const id = `look-${name}-${field.key}`;
          const control = element(field.kind === "select" ? "select" : "input", { id });
          const text = element("span", {});
          const label = element("label", {}, text, " ", control);
          LABELS.push([text, field.label]);
          control.dataset.look = `${name}.${field.key}`;
          if (field.kind === "color") {
            control.type = "color";
            control.setAttribute("list", "swatches");
          } else if (field.kind === "number") {
            control.inputMode = "decimal";
          } else {
            control.append(
              new Option("", ""),
              ...field.options.map(([value, vietnamese, english]) => {
                const option = new Option("", value);
                LABELS.push([option, [vietnamese, english]]);
                return option;
              }),
            );
          }
          if (index % 2 === 0) {
            row = element("div", { className: "row" });
            section.append(row);
          }
          row.append(label);
          FORMAT[id] = lookRule(name, field, control);
        }
      }
    }
  }
  function lookRule(name, field, control) {
    const key = `${name}.${field.key}`;
    const write = () => {
      const typed = control.value.trim();
      if (field.kind !== "number") {
        return SPCEditor.setLook(key, typed);
      }
      const value = numberIn(typed);
      if (Number.isNaN(value)) {
        SPCUI.toast(wrongNumber());
        return paintValues();
      }
      if (value === null || (field.key === "step" && value <= 0)) {
        return SPCEditor.setLook(key, undefined);
      }
      const rounded = field.key === "digits" ? Math.round(value) : value;
      SPCEditor.setLook(key, Math.min(field.max, Math.max(field.min, rounded)));
    };
    control[field.kind === "color" ? "oninput" : "onchange"] = write;
    return {
      now: () => LOOK_NOW[name]()[field.key],
      automatic: () => SPCEditor.look(key) === undefined,
      clear: () => SPCEditor.setLook(key, undefined),
      set: () => SPCEditor.look(key),
      shown: field.linear ? () => isLinear(name) : undefined,
    };
  }
  buildLooks();
  SPCUI.onPaint.push(() => LABELS.forEach(([target, text]) => (target.textContent = words(...text))));
  for (const [id, rule] of Object.entries(FORMAT)) {
    const control = byId(id);
    rule.automatic ??= () => !control.value.trim() || control.dataset.peek === control.value;
    rule.clear ??= () => {
      control.value = "";
      delete control.dataset.peek;
      rule.redraw ? SPCApp.draw() : setValue(control, "");
    };
    const tag = element("button", { type: "button", className: "autoTag" });
    tag.onclick = (event) => {
      event.preventDefault();
      if (!rule.automatic()) {
        rule.clear();
        setTimeout(paintFormat, 80);
      }
    };
    control.parentElement.append(tag);
    rule.tag = tag;
    if (control.tagName === "INPUT" && control.type !== "color") {
      /* the current value can be edited from where it is; leaving it as it was keeps it automatic */
      control.addEventListener("focus", () => {
        if (!control.value && control.placeholder) {
          control.value = control.dataset.peek = control.placeholder;
          control.select();
        }
      });
      control.addEventListener("input", () => delete control.dataset.peek);
      control.addEventListener("blur", () => {
        if (control.dataset.peek !== undefined) {
          delete control.dataset.peek;
          control.value = "";
        }
      });
    }
  }
  function paintValues() {
    const mode =
      seriesNow().type === "scatter" || seriesNow().type === "scatter3d" ? seriesNow().mode || "" : "";
    for (const [id, rule] of Object.entries(FORMAT)) {
      const control = byId(id);
      const current = String(rule.now() ?? "");
      const automatic = rule.automatic();
      control.parentElement.hidden =
        !!rule.shown && !(typeof rule.shown === "function" ? rule.shown(mode) : mode.includes(rule.shown));
      if (rule.set && document.activeElement !== control && !automatic) {
        control.value = rule.set();
      } else if (rule.set && automatic && control.dataset.peek === undefined && control.type !== "color") {
        if (document.activeElement !== control) {
          control.value = "";
        }
      }
      if (control.type === "color") {
        if (current) {
          control.value = current;
        }
      } else if (control.tagName === "SELECT") {
        const match = [...control.options].find((option) => option.value && option.value === current);
        control.options[0].textContent = match
          ? `${match.textContent} ${words("(tự động)", "(auto)")}`
          : words("Tự động", "Automatic");
      } else {
        control.placeholder = current;
      }
      rule.tag.textContent = automatic ? words("Tự động", "Automatic") : "↺ " + words("Tự động", "Automatic");
      rule.tag.disabled = automatic;
      rule.tag.title = automatic ? "" : words("Trở về tự động", "Back to automatic");
    }
    byId("edNameWrap").hidden = byId("edSeries").value === "all";
    for (const letter of ["x", "y"]) {
      const row = byId(letter + "min").closest(".row");
      row.hidden = !/^(linear|log)$/.test((layoutNow()[letter + "axis"] || {}).type || "");
    }
  }
  document.addEventListener("spc:plot", () => setTimeout(paintValues, 0));
  part.onchange = () => paintFormat();
  document.addEventListener("spc:stats", () => setTimeout(() => paintFormat(), 50));
  SPCUI.onPaint.push(() => paintFormat());
  const HINTS = {
    part: ["FPC-A012", "FPC-A012"],
    mc: ["Máy số 02", "Machine 02"],
    gauge: ["Kính hiển vi 01", "Microscope 01"],
    who: ["Tên người lập", "Name"],
    project: ["Tên dự án", "Project name"],
    course: ["Tên khoá học", "Course name"],
    customer: ["Tên khách hàng", "Customer"],
    sg: ["Tính từ dữ liệu", "From the data"],
  };
  const LIMITS = { lsl: "40", usl: "60" };
  function paintHints() {
    const sample = SPCApp.isSample();
    for (const control of byId("pSet").querySelectorAll(
      'input:not([type="checkbox"]):not([type="file"]), textarea',
    )) {
      const key = control.dataset.k || control.id;
      if (!sample) {
        if (control.dataset.hint) {
          control.placeholder = "";
          delete control.dataset.hint;
        }
      } else if (!control.placeholder || control.dataset.hint) {
        const limit = ["imr", "xbar"].includes(typeNow()) && LIMITS[key];
        const hint = limit ? [limit, limit] : HINTS[key];
        control.placeholder = hint
          ? words("ví dụ: ", "e.g. ") + (SPCUI.now() === "en" ? hint[1] : hint[0])
          : words("Không bắt buộc", "Optional");
        control.dataset.hint = "1";
      }
    }
  }
  document.addEventListener("spc:stats", () => setTimeout(paintHints, 30));
  window.SPCFormat = {
    open(wanted) {
      paintFormat(wanted);
      SPCUI.showOption("format");
    },
    fullView() {
      if (has3d()) {
        const own = (chart().layout.scene || {}).camera0;
        window.Plotly.relayout(chart(), {
          "scene.camera": own || {
            eye: { x: 1.25, y: 1.25, z: 1.25 },
            center: { x: 0, y: 0, z: 0 },
            up: { x: 0, y: 0, z: 1 },
          },
        });
      }
      SPCApp.draw();
    },
  };
  window.SPCChartTools = {
    hasChart,
    canSetAxes,
    has3d,
    isSheet,
    commitEditor,
    resetText,
    ribbonGroups,
    commandsFor,
    openAt,
    LAUNCHER: svg("launcher"),
  };
})();
