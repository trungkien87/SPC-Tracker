/* Registry of chart types. Every file in charts/ registers its types with Extra.add(id, definition). */
(function (e) {
  "use strict";

  const types = {};
  const GROUPS = {};
  e.Extra = {
    types,
    GROUPS,
    group(e, t, i) {
      GROUPS[e] = [t, i];
    },
    add(e, l) {
      types[e] = l;
    },
    col: (e, t, l, i) =>
      Object.assign(
        {
          id: e,
          label: [t, l],
          kind: "col",
        },
        i,
      ),
    num: (e, t, l, def, r) =>
      Object.assign(
        {
          id: e,
          label: [t, l],
          kind: "num",
          def,
        },
        r,
      ),
    text: (e, t, l, def, r) =>
      Object.assign(
        {
          id: e,
          label: [t, l],
          kind: "text",
          def,
        },
        r,
      ),
    sel: (e, t, l, options, r) =>
      Object.assign(
        {
          id: e,
          label: [t, l],
          kind: "select",
          options,
        },
        r,
      ),
    pair(e, t) {
      if (!(t > 0) || !Number.isFinite(t) || !Number.isFinite(e)) {
        return `${e} ± ${t}`;
      }
      const l = Number(t.toPrecision(2));
      const i = 1 - Math.floor(Math.log10(l));
      if (i > 12) {
        return `${Number(e.toPrecision(12))} ± ${l}`;
      }
      if (i >= 0) {
        return `${e.toFixed(i)} ± ${l.toFixed(i)}`;
      }
      const r = 10 ** -i;
      return `${Math.round(e / r) * r} ± ${l}`;
    },
    py: (e) =>
      JSON.stringify(e, (e, t) =>
        typeof t == "string"
          ? t.replace(/\u2063/g, " / ").replace(/\u2064/g, "")
          : typeof t != "number" || Number.isFinite(t)
            ? t
            : null,
      ).replace(
        /("(?:\\.|[^"\\])*")|\b(null|true|false)\b/g,
        (e, t, l) =>
          t ||
          {
            null: "np.nan",
            true: "True",
            false: "False",
          }[l],
      ),
  };
  const i = [
    "import matplotlib.pyplot as plt",
    "import numpy as np",
    "from cycler import cycler",
    "",
    'plt.rcParams.update({"axes.prop_cycle": cycler(color=["#2F6CB6", "#129ECB", "#464B7E", "#AC6D9A", "#54954F", "#12687A", "#A0745C"]), "image.cmap": "Blues"})',
  ];
  e.Extra.pyCode = (t, l, r) => {
    const a = [];
    const s = (t, l, i, s) => {
      if (t) {
        a.push(`plt.gcf().axes[0].${i}(${e.Extra.py(t)})`);
      } else if (l) {
        a.push(`plt.gcf().axes[0].${s}() or plt.gcf().axes[0].${i}(${e.Extra.py(r(l))})`);
      }
    };
    if (l.title) {
      a.push(`plt.gcf().axes[0].set_title(${e.Extra.py(l.title)})`);
    }
    s(l.x, t.xTitle, "set_xlabel", "get_xlabel");
    s(l.y, t.yTitle, "set_ylabel", "get_ylabel");
    return [...i, ...(t.py || []), ...a, "plt.tight_layout()", "plt.show()"].join("\n");
  };
})(window);
