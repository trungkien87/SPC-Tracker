/* Internal chart select box and optional settings. */
(function () {
  "use strict";

  const byId = (e) => document.getElementById(e);
  const t = "spc-tracker-more-charts";
  const n = byId("type");
  const o = byId("findType");
  const a = byId("fnList");
  const s = byId("findInfo");
  const r = {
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
  const c = new Map();
  const i = (e, t) =>
    String(t || "")
      .split(/[\/+,]/)
      .forEach((t) => {
        const n = t.trim().match(/^[A-Za-z]\w*/);
        if (n && !c.has(n[0].toLowerCase())) {
          c.set(n[0].toLowerCase(), {
            id: e,
            name: n[0],
          });
        }
      });
  Object.entries(r).forEach(([e, t]) => i(e, t));
  Object.entries(window.Extra.types).forEach(([e, t]) => i(e, t.fn));
  Object.entries(window.Extra.types).forEach(([e, t]) =>
    t.name.forEach((t) => {
      const n = t.replace(/\s*\(.*$/, "").trim();
      const o = n.toLowerCase();
      if (o && !c.has(o)) {
        c.set(o, {
          id: e,
          name: n,
        });
      }
    }),
  );
  a.replaceChildren(...[...c.values()].map((e) => new Option("", e.name)));
  const l = [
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
  let h = l;
  const u = new Set(["st_spc", "st_cap", "st_msa", "st_metro", "st_test", "st_doe", "st_life"]);
  const p = ["imr", "pareto"];
  const d = [...n.querySelectorAll(":scope > option")];
  const m = (e) => String(e || "").toLowerCase();
  const f = [];
  const b = new Map(d.map((e) => [e.value, e.textContent || ""]));
  Object.entries(r).forEach(([e, t]) =>
    f.push({
      id: e,
      blob: m(t + " " + (b.get(e) || "")),
    }),
  );
  Object.entries(window.Extra.types).forEach(([e, t]) =>
    f.push({
      id: e,
      blob: m((t.fn || "") + " " + t.name.join(" ")),
    }),
  );
  const w = (e) => (p.includes(e) || u.has(window.Extra.types[e]?.group) ? "stats" : "math");
  const g = {
    stats: byId("moreStats"),
    math: byId("moreMath"),
  };
  const v = (e) => {
    const t = document.createElement("optgroup");
    t.dataset.menu = e;
    t.label = window.SPCApp.flat(window.SPCApp.tr(e));
    return t;
  };
  let E = null;
  function y() {
    E?.disconnect();
    const e = n.value;
    n.querySelectorAll("optgroup[data-menu]").forEach((e) => {
      e.querySelectorAll("option").forEach((e) => {
        if (d.includes(e)) {
          n.append(e);
        } else if (e.home?.isConnected) {
          e.home.append(e);
        }
      });
      e.remove();
    });
    const t = new Map([...n.querySelectorAll("option")].map((e) => [e.value, e]));
    const o = v("common");
    const a = v("otherStats");
    const s = v("otherMath");
    h.forEach((e) => {
      const n = t.get(e);
      if (n) {
        if (!d.includes(n)) {
          n.home = n.parentElement;
        }
        o.append(n);
      }
    });
    d.filter((e) => !h.includes(e.value)).forEach((e) => (w(e.value) === "stats" ? a : s).append(e));
    n.prepend(o);
    n.append(a, s);
    n.querySelectorAll("optgroup").forEach((e) => {
      if (e === o) {
        return;
      }
      const t = e.querySelector("option");
      e.hidden = !t || !g[e === a ? "stats" : e === s ? "math" : w(t.value)].checked;
    });
    n.value = e || "line";
    E?.observe(n, {
      childList: true,
    });
  }
  function S() {
    try {
      localStorage.setItem(t, (g.stats.checked ? "s" : "") + (g.math.checked ? "m" : ""));
    } catch (e) {}
  }
  function C(e) {
    const t = o.value
      .trim()
      .toLowerCase()
      .replace(/\s*\(.*$/, "");
    s.textContent = "";
    let a = c.get(t);
    if (!a && e && t) {
      const e = t.split(/[^\p{L}\p{N}]+/u).filter((e) => e.length >= 2);
      let n = 0;
      let o = [];
      if (e.length) {
        for (const t of f) {
          let a = 0;
          for (const n of e) {
            if (t.blob.includes(n)) {
              a++;
            }
          }
          if (a > n) {
            n = a;
            o = [t];
          } else if (a === n && a > 0) {
            o.push(t);
          }
        }
      }
      if (n > 0) {
        o.sort((e, n) => n.blob.includes(t) - e.blob.includes(t) || e.blob.length - n.blob.length);
        a = o[0];
      }
    }
    if (!a) {
      if (e && t) {
        s.textContent = window.SPCApp.flat(window.SPCApp.tr("noFn"));
      }
      return;
    }
    const r = g[w(a.id)];
    if (!h.includes(a.id) && !r.checked) {
      r.checked = true;
      S();
      y();
    }
    if (n.value !== a.id) {
      n.value = a.id;
      n.dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
      n.dispatchEvent(
        new Event("change", {
          bubbles: true,
        }),
      );
    }
  }
  window.SPCApp.setCore = (e) => {
    h = e && e.length ? e : l;
    y();
  };
  try {
    const e = localStorage.getItem(t) || "";
    g.stats.checked = e.includes("s");
    g.math.checked = e.includes("m");
  } catch (e) {}
  g.stats.onchange = g.math.onchange = () => {
    S();
    y();
  };
  o.oninput = () => C(false);
  o.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      C(true);
    }
  };
  o.onchange = () => C(true);
  E = new MutationObserver(y);
  y();
  E.observe(n, {
    childList: true,
  });
  new MutationObserver(y).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
})();
