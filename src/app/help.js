/* SPC Tracker. Help window: topics, search, help for the open chart, catalogue of charts, about. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCMenu = window.SPCMenu;
  const SPCApp = window.SPCApp;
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
  const { PAGES, METHODS, GROUPS, articleOfType } = window.SPCHelp;
  const TITLES = {
    chart: ["Đồ thị đang mở", "This chart"],
    catalog: ["Danh mục đồ thị", "Chart catalogue"],
    verify: ["Kiểm tra độ chính xác", "Accuracy check"],
    about: ["Giới thiệu", "About"],
  };
  const ORDER = GROUPS.flatMap((group) => group[1]);
  const createElement = (tag, properties, ...children) => {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  };
  const pageOf = (topic) => PAGES.find((page) => page[0] === topic);
  const methodOf = (topic) => METHODS.find((method) => method.id === topic);
  const title = (topic) => SPCUI.say(TITLES[topic] || methodOf(topic)?.title || pageOf(topic)[1]);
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
    const added = window.SPCLanguage.ADDED[nowResult];
    if (nowResult !== "en" && !added) {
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
          lang: added ? added.tag : "en",
          className: nowResult === "both" ? "second" : "",
        }),
      );
    }
    return container;
  };
  /* ---- the small markup of help-articles.js */
  const escapeHtml = (text) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  /* Vietnamese text writes 1,5; text between two marks ’ is shown exactly as typed */
  const inline = (text, comma) =>
    escapeHtml(text)
      .split("’")
      .map((part, index) =>
        index % 2
          ? `<code>${part}</code>`
          : (comma ? part.replace(/(\d)\.(?=\d)/g, "$1,") : part)
              .replace(/\[\[(\w+)\|([^\]]+)\]\]/g, '<a data-go="$1">$2</a>')
              .replace(
                /\{\{(\w+)\|([^}]+)\}\}/g,
                '<button type="button" class="linkBtn" data-tool="$1">$2</button>',
              )
              .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
              .replace(/‹([^›]+)›/g, '<b class="uiName">$1</b>'),
      )
      .join("");
  const cellsOf = (line) => {
    // a bar inside [[type|text]] or {{tool|text}} does not end a cell
    const cells = line
      .replace(/(\[\[|\{\{)(\w+)\|/g, "$1$2\u0001")
      .split("|")
      .slice(1, -1);
    // eslint-disable-next-line no-control-regex -- the mark was put there by the line above
    return cells.map((cell) => cell.replace(/\u0001/g, "|").trim());
  };
  const KINDS = [
    ["table", /^\|/],
    ["ul", /^- /],
    ["ol", /^\d+\. /],
    ["formula", /^= /],
    ["note", /^! /],
    ["heading", /^\*\*[^*]+\*\*$/],
  ];
  function markup(source, comma, heading = "h4") {
    /* in an added language each line of the English text has its translation */
    const code = SPCUI.now();
    const text =
      !comma && window.SPCLanguage.ADDED[code]
        ? source
            .split("\n")
            .map((line) => window.SPCLanguage.translate(code, line))
            .join("\n")
        : source;
    const blocks = [];
    text.split("\n").forEach((line) => {
      const kind = (KINDS.find((entry) => entry[1].test(line)) || ["p"])[0];
      const last = blocks[blocks.length - 1];
      if (last && last.kind === kind && !["p", "note", "heading"].includes(kind)) {
        last.lines.push(line);
      } else {
        blocks.push({ kind, lines: [line] });
      }
    });
    return blocks
      .map(({ kind, lines }) => {
        const clean = (line) => inline(line.replace(/^(- |\d+\. |= |! )/, ""), comma);
        if (kind === "table") {
          const row = (line, tag) =>
            `<tr>${cellsOf(line)
              .map((cell) => `<${tag}>${inline(cell, comma)}</${tag}>`)
              .join("")}</tr>`;
          return `<table>${row(lines[0], "th")}${lines
            .slice(1)
            .map((line) => row(line, "td"))
            .join("")}</table>`;
        }
        if (kind === "ul" || kind === "ol") {
          return `<${kind}>${lines.map((line) => `<li>${clean(line)}</li>`).join("")}</${kind}>`;
        }
        if (kind === "formula") return `<div class="formula">${lines.map(clean).join("<br>")}</div>`;
        if (kind === "note") return `<p class="note">${clean(lines[0])}</p>`;
        if (kind === "heading") return `<${heading}>${clean(lines[0]).replace(/<\/?b>/g, "")}</${heading}>`;
        return `<p>${clean(lines[0])}</p>`;
      })
      .join("");
  }
  const exampleButton = (type, english) =>
    `<p><button type="button" class="try" data-example="${type}">${english ? "Load the example" : "Tải ví dụ"}</button></p>`;
  /* references come from the same list as "Formula & sources" below the chart */
  function referencesOf(method) {
    const { SRC, REF } = window.SPCSources;
    const keys = [...new Set(method.types.split(" ").flatMap((type) => (SRC[type] && SRC[type][2]) || []))];
    return keys
      .filter((key) => REF[key])
      .map(
        (key) =>
          `<li><a href="${REF[key][1]}" target="_blank" rel="noopener noreferrer">${escapeHtml(REF[key][0])}</a></li>`,
      )
      .join("");
  }
  const SECTIONS = [
    ["ask", "Câu hỏi trả lời được", "Question it answers"],
    ["use", "Khi nào dùng", "When to use it"],
    ["theory", "Lý thuyết", "Theory"],
    ["needs", "Điều kiện áp dụng", "Conditions"],
    ["example", "Ví dụ", "Example"],
    ["steps", "Các bước", "Steps"],
    ["read", "Đọc kết quả và quyết định", "Reading the result"],
    ["traps", "Sai lầm hay gặp", "Common mistakes"],
    ["sources", "Nguồn", "Sources"],
  ];
  function articleHtml(method, english) {
    const side = english ? 1 : 0;
    const example = () => {
      // the numbers are written as the chart shows them, with a dot
      const rows = method.rows
        .map(([vietnamese, englishName, value, how]) => {
          const calculation = Array.isArray(how) ? how[side] : how;
          return `<tr><td>${inline([vietnamese, englishName][side])}</td><td class="num">${escapeHtml(value)}</td><td>${escapeHtml(calculation)}</td></tr>`;
        })
        .join("");
      const head = english ? ["Quantity", "Result", "Calculation"] : ["Đại lượng", "Kết quả", "Cách tính"];
      return `<p>${inline(method.story[side])} ${english ? "Data and limits are made up." : "Dữ liệu và giới hạn là giả định."}</p>
<table class="numbers"><tr><th>${head[0]}</th><th class="num">${head[1]}</th><th>${head[2]}</th></tr>${rows}</table>
<p>${inline(method.lesson[side])}</p>${exampleButton(method.example, english)}`;
    };
    return SECTIONS.map(([key, vietnamese, englishName], index) => {
      const content =
        key === "example"
          ? example()
          : key === "sources"
            ? `<ul>${referencesOf(method)}</ul>`
            : markup(method[key][side], !english, "h5");
      return `<h4>${index + 1}. ${english ? englishName : vietnamese}</h4>${content}`;
    }).join("");
  }
  const pageHtml = (page, english) =>
    markup(page[english ? 3 : 2], !english) + (page[4] ? exampleButton(page[4], english) : "");
  /* help for the open chart comes from the chart itself: inputs on the Setup tab, method and sources */
  /* plain charts share the article on exploring data; project sheets have the page on projects */
  const articleFor = (type) =>
    articleOfType[type] || ((SPCMenu.place[type] || [[]])[0][0] === "plots" ? "explore" : null);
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
    if (window.SPCExampleFor(typeValue)) {
      const button = createElement("button", {
        type: "button",
        textContent: say("Tải ví dụ", "Load the example"),
      });
      button.dataset.example = typeValue;
      container.append(createElement("p", {}, button));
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
    const method = methodOf(articleFor(typeValue));
    if (method) {
      container.append(
        createElement("h3", { className: "family", textContent: SPCUI.say(method.title) }),
        text(articleHtml(method), articleHtml(method, true)),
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
          : topic === "verify"
            ? window.SPCValidation.page()
            : methodOf(topic)
              ? text(articleHtml(methodOf(topic)), articleHtml(methodOf(topic), true))
              : text(pageHtml(pageOf(topic)), pageHtml(pageOf(topic), true));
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
    byId("helpNav").querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }
  /* ---- sections of an article: what a search can point at */
  const headingsIn = (container) =>
    [...container.querySelectorAll("h3, h4, h5")].filter((heading) => !heading.closest("table"));
  function sectionsOf(topic) {
    const container = createElement("div", {});
    container.append(body(topic));
    const headings = headingsIn(container);
    const texts = headings.map(() => "");
    let start = "";
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let position = -1;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const heading = node.parentElement.closest("h3, h4, h5");
      if (heading && headings.includes(heading)) {
        position = headings.indexOf(heading);
      } else if (position < 0) {
        start += " " + node.data;
      } else {
        texts[position] += " " + node.data;
      }
    }
    return [
      { topic, title: title(topic), heading: "", index: -1, text: start },
      ...headings.map((heading, index) => ({
        topic,
        title: title(topic),
        heading: heading.textContent.replace(/^\d+\. /, ""),
        index,
        text: texts[index],
      })),
    ];
  }
  const sectionCache = {};
  /* the article on the open chart changes with it and the catalogue repeats the charts: both stay out */
  window.SPCHelpSections = () =>
    (sectionCache[SPCUI.now()] ??= ORDER.filter((topic) => !["chart", "catalog"].includes(topic)).flatMap(
      sectionsOf,
    ));
  /* the words looked for are marked without changing the page */
  function markWords(parts) {
    if (!window.Highlight || !CSS.highlights) {
      return null;
    }
    const ranges = [];
    const walker = document.createTreeWalker(byId("helpText"), NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const source = node.data.normalize("NFC");
      const text = plain(source);
      if (source !== node.data || text.length !== source.length) {
        continue;
      }
      for (const part of parts) {
        for (let at = text.indexOf(part); at >= 0; at = text.indexOf(part, at + part.length)) {
          if (at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1])) {
            const range = new Range();
            range.setStart(node, at);
            range.setEnd(node, at + part.length);
            ranges.push(range);
          }
        }
      }
    }
    CSS.highlights.set("help-hit", new Highlight(...ranges));
    return ranges;
  }
  function goTo({ section = -1, words: parts = [] }) {
    const ranges = markWords(parts);
    /* the title of the page is the first heading and not a section */
    const heading = section >= 0 ? headingsIn(byId("helpText"))[section + 1] : null;
    const box = byId("helpText");
    const place = heading || (ranges && ranges[0]);
    if (place) {
      box.scrollTop += place.getBoundingClientRect().top - box.getBoundingClientRect().top - 24;
    }
    if (heading) {
      heading.classList.add("found");
      setTimeout(() => heading.classList.remove("found"), 2600);
    }
  }
  const textCache = {};
  function plainBody(topic) {
    if (topic === "chart") return plain(body(topic).textContent);
    const key = SPCUI.now() + topic;
    return (textCache[key] ??= plain(title(topic) + " " + body(topic).textContent));
  }
  function nav() {
    const validParts = plain(byId("helpFind").value).split(/\s+/).filter(Boolean);
    const inTitle = (topic) => validParts.every((part) => plain(title(topic)).includes(part));
    const hit = ORDER.filter((topic) => {
      const text = validParts.length ? plainBody(topic) : "";
      return validParts.every((part) => text.includes(part));
    });
    const topicButton = (topic) => {
      const button = createElement("button", {
        type: "button",
        textContent: title(topic),
        onclick: () => {
          show(topic);
          goTo({ words: validParts });
        },
      });
      button.dataset.topic = topic;
      if (topic === cur) {
        button.setAttribute("aria-current", "true");
      }
      return button;
    };
    byId("helpNav").replaceChildren(
      ...GROUPS.flatMap(([name, topics]) => {
        const shown = topics.filter((topic) => hit.includes(topic));
        return shown.length
          ? [createElement("h3", { textContent: SPCUI.say(name) }), ...shown.map(topicButton)]
          : [];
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
    // first the pages with the words in the title, then those that use the whole phrase most often
    const phrase = validParts.join(" ");
    const rank = (topic) =>
      (inTitle(topic) ? 1000 : 0) + (phrase ? plainBody(topic).split(phrase).length - 1 : 0);
    return validParts.length ? [...hit].sort((first, second) => rank(second) - rank(first)) : hit;
  }
  byId("helpFind").oninput = () => {
    const navResult = nav();
    const parts = plain(byId("helpFind").value).split(/\s+/).filter(Boolean);
    if (navResult.length && parts.length && navResult[0] !== cur) {
      show(navResult[0]);
    }
    goTo(parts.length ? { words: parts } : {});
  };
  function loadExample(type) {
    SPCMenu.go(type);
    if (window.SPCExampleFor(type)) {
      SPCApp.showExample(type);
    }
  }
  byId("helpText").addEventListener("click", (event) => {
    const element = event.target.closest("[data-go],[data-tool],[data-example]");
    if (!element) {
      return;
    }
    event.preventDefault();
    byId("helpDlg").close();
    if (element.dataset.example) {
      loadExample(element.dataset.example);
    } else if (element.dataset.go) {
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
  SPCUI.help = (topic, place) => {
    byId("helpFind").value = "";
    if (!byId("helpDlg").open) {
      byId("helpDlg").showModal();
    }
    show(topic);
    byId("helpText").focus({ preventScroll: true });
    goTo(place || {});
  };
  byId("helpOpen").onclick = () => SPCUI.help(cur === "chart" ? "start" : cur);
  /* F1: the article of the panel in use, otherwise the article of the chart */
  document.addEventListener("keydown", (event) => {
    if (event.key !== "F1" || event.ctrlKey || document.querySelector("dialog[open]")) {
      return;
    }
    event.preventDefault();
    SPCUI.help(document.activeElement.closest(".side") ? SPCUI.currentTab() : "chart");
  });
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
