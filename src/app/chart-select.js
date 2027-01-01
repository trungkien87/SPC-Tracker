/* Internal chart select box and optional settings. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const storageKey = "spc-tracker-more-charts";
  const typeSelect = byId("type");
  const searchInput = byId("findType");
  const functionList = byId("fnList");
  const searchInfo = byId("findInfo");
  const basicTypes = {
    line: "line",
    scatter: "scatter / trend",
    bar: "bar",
    hist: "histogram / capability",
    imr: "imr",
    pareto: "pareto",
    box: "boxplot",
    pie: "pie",
    contour: "contour",
    surf: "surface",
    fft: "fft / spectrum",
    func: "function",
  };
  const aliases = new Map();
  const registerAlias = (id, names) =>
    String(names || "")
      .split(/[\/+,]/)
      .forEach((part) => {
        const match = part.trim().match(/^[A-Za-z]\w*/);
        if (match && !aliases.has(match[0].toLowerCase())) {
          aliases.set(match[0].toLowerCase(), {
            id,
            name: match[0],
          });
        }
      });
  Object.entries(basicTypes).forEach(([key, entry]) => registerAlias(key, entry));
  Object.entries(window.Extra.types).forEach(([key, entry]) => registerAlias(key, entry.fn));
  Object.entries(window.Extra.types).forEach(([key, entry]) =>
    entry.name.forEach((text3) => {
      const text2 = text3.replace(/\s*\(.*$/, "").trim();
      const text = text2.toLowerCase();
      if (text && !aliases.has(text)) {
        aliases.set(text, {
          id: key,
          name: text2,
        });
      }
    }),
  );
  functionList.replaceChildren(...[...aliases.values()].map((item) => new Option("", item.name)));
  const commonStatistics = [
    "bar",
    "line",
    "hist",
    "scatter",
    "ttest2",
    "regress",
    "box",
    "pareto",
    "pie",
    "anova1",
    "imr",
    "capsummary",
    "chisq",
  ];
  let commonTypes = commonStatistics;
  const statisticsGroups = new Set([
    "st_spc",
    "st_cap",
    "st_msa",
    "st_metro",
    "st_test",
    "st_doe",
    "st_life",
  ]);
  const basicStatistics = ["imr", "pareto"];
  const typeOptions = [...typeSelect.querySelectorAll(":scope > option")];
  const lowerCase = (text) => String(text || "").toLowerCase();
  const searchIndex = [];
  const optionLabels = new Map(
    typeOptions.map((typeOption) => [typeOption.value, typeOption.textContent || ""]),
  );
  Object.entries(basicTypes).forEach(([key, entry]) =>
    searchIndex.push({
      id: key,
      blob: lowerCase(entry + " " + (optionLabels.get(key) || "")),
    }),
  );
  Object.entries(window.Extra.types).forEach(([key, entry]) =>
    searchIndex.push({
      id: key,
      blob: lowerCase((entry.fn || "") + " " + entry.name.join(" ")),
    }),
  );
  const menuOf = (type) =>
    basicStatistics.includes(type) || statisticsGroups.has(window.Extra.types[type]?.group)
      ? "stats"
      : "math";
  const menuToggles = {
    stats: byId("moreStats"),
    math: byId("moreMath"),
  };
  const createMenuGroup = (menu) => {
    const group = document.createElement("optgroup");
    group.dataset.menu = menu;
    group.label = window.SPCApp.flat(window.SPCApp.tr(menu));
    return group;
  };
  let typeObserver = null;
  function rebuildMenus() {
    typeObserver?.disconnect();
    const typeSelectValue = typeSelect.value;
    typeSelect.querySelectorAll("optgroup[data-menu]").forEach((optgroup) => {
      optgroup.querySelectorAll("option").forEach((option) => {
        if (typeOptions.includes(option)) {
          typeSelect.append(option);
        } else if (option.home?.isConnected) {
          option.home.append(option);
        }
      });
      optgroup.remove();
    });
    const map = new Map([...typeSelect.querySelectorAll("option")].map((item) => [item.value, item]));
    const menuGroup = createMenuGroup("common");
    const menuGroup2 = createMenuGroup("otherStats");
    const menuGroup3 = createMenuGroup("otherMath");
    commonTypes.forEach((commonType) => {
      const entry = map.get(commonType);
      if (entry) {
        if (!typeOptions.includes(entry)) {
          entry.home = entry.parentElement;
        }
        menuGroup.append(entry);
      }
    });
    typeOptions
      .filter((typeOption) => !commonTypes.includes(typeOption.value))
      .forEach((validTypeOption) =>
        (menuOf(validTypeOption.value) === "stats" ? menuGroup2 : menuGroup3).append(validTypeOption),
      );
    typeSelect.prepend(menuGroup);
    typeSelect.append(menuGroup2, menuGroup3);
    typeSelect.querySelectorAll("optgroup").forEach((optgroup) => {
      if (optgroup === menuGroup) {
        return;
      }
      const optionElement = optgroup.querySelector("option");
      optgroup.hidden =
        !optionElement ||
        !menuToggles[
          optgroup === menuGroup2 ? "stats" : optgroup === menuGroup3 ? "math" : menuOf(optionElement.value)
        ].checked;
    });
    typeSelect.value = typeSelectValue || "line";
    typeObserver?.observe(typeSelect, {
      childList: true,
    });
  }
  function saveMenuChoice() {
    try {
      localStorage.setItem(
        storageKey,
        (menuToggles.stats.checked ? "s" : "") + (menuToggles.math.checked ? "m" : ""),
      );
    } catch (error) {}
  }
  function findChart(flag) {
    const text = searchInput.value
      .trim()
      .toLowerCase()
      .replace(/\s*\(.*$/, "");
    searchInfo.textContent = "";
    let entry = aliases.get(text);
    if (!entry && flag && text) {
      const validParts = text.split(/[^\p{L}\p{N}]+/u).filter((part) => part.length >= 2);
      let value = 0;
      let list = [];
      if (validParts.length) {
        for (const item of searchIndex) {
          let counter = 0;
          for (const validPart of validParts) {
            if (item.blob.includes(validPart)) {
              counter++;
            }
          }
          if (counter > value) {
            value = counter;
            list = [item];
          } else if (counter === value && counter > 0) {
            list.push(item);
          }
        }
      }
      if (value > 0) {
        list.sort(
          (first, second) =>
            second.blob.includes(text) - first.blob.includes(text) || first.blob.length - second.blob.length,
        );
        entry = list[0];
      }
    }
    if (!entry) {
      if (flag && text) {
        searchInfo.textContent = window.SPCApp.flat(window.SPCApp.tr("noFn"));
      }
      return;
    }
    const menuToggle = menuToggles[menuOf(entry.id)];
    if (!commonTypes.includes(entry.id) && !menuToggle.checked) {
      menuToggle.checked = true;
      saveMenuChoice();
      rebuildMenus();
    }
    if (typeSelect.value !== entry.id) {
      typeSelect.value = entry.id;
      typeSelect.dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
      typeSelect.dispatchEvent(
        new Event("change", {
          bubbles: true,
        }),
      );
    }
  }
  window.SPCApp.setCore = (types) => {
    commonTypes = types && types.length ? types : commonStatistics;
    rebuildMenus();
  };
  try {
    const stored = localStorage.getItem(storageKey) || "";
    menuToggles.stats.checked = stored.includes("s");
    menuToggles.math.checked = stored.includes("m");
  } catch (error) {}
  menuToggles.stats.onchange = menuToggles.math.onchange = () => {
    saveMenuChoice();
    rebuildMenus();
  };
  searchInput.oninput = () => findChart(false);
  searchInput.onkeydown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      findChart(true);
    }
  };
  searchInput.onchange = () => findChart(true);
  typeObserver = new MutationObserver(rebuildMenus);
  rebuildMenus();
  typeObserver.observe(typeSelect, {
    childList: true,
  });
  new MutationObserver(rebuildMenus).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
})();
