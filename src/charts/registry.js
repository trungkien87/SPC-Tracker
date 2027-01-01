/* Registry of chart types. Every file in charts/ registers its types with Extra.add(id, definition). */
(function (window) {
  "use strict";

  const types = {};
  const GROUPS = {};
  window.Extra = {
    types,
    GROUPS,
    group(id, nameEn, nameVi) {
      GROUPS[id] = [nameEn, nameVi];
    },
    add(index, value) {
      types[index] = value;
    },
    col: (id, labelEn, labelVi, options) =>
      Object.assign(
        {
          id,
          label: [labelEn, labelVi],
          kind: "col",
        },
        options,
      ),
    num: (id, labelEn, labelVi, def, options) =>
      Object.assign(
        {
          id,
          label: [labelEn, labelVi],
          kind: "num",
          def,
        },
        options,
      ),
    text: (id, labelEn, labelVi, def, options) =>
      Object.assign(
        {
          id,
          label: [labelEn, labelVi],
          kind: "text",
          def,
        },
        options,
      ),
    sel: (id, labelEn, labelVi, options, options2) =>
      Object.assign(
        {
          id,
          label: [labelEn, labelVi],
          kind: "select",
          options,
        },
        options2,
      ),
    pair(english, vietnamese) {
      if (!(vietnamese > 0) || !Number.isFinite(vietnamese) || !Number.isFinite(english)) {
        return `${english} ± ${vietnamese}`;
      }
      const number = Number(vietnamese.toPrecision(2));
      const difference = 1 - Math.floor(Math.log10(number));
      if (difference > 12) {
        return `${Number(english.toPrecision(12))} ± ${number}`;
      }
      if (difference >= 0) {
        return `${english.toFixed(difference)} ± ${number.toFixed(difference)}`;
      }
      const power = 10 ** -difference;
      return `${Math.round(english / power) * power} ± ${number}`;
    },
    py: (value) =>
      JSON.stringify(value, (value, text) =>
        typeof text == "string"
          ? text.replace(/\u2063/g, " / ").replace(/\u2064/g, "")
          : typeof text != "number" || Number.isFinite(text)
            ? text
            : null,
      ).replace(
        /("(?:\\.|[^"\\])*")|\b(null|true|false)\b/g,
        (match, group, group2) =>
          group ||
          {
            null: "np.nan",
            true: "True",
            false: "False",
          }[group2],
      ),
  };
  const PYTHON_HEADER = [
    "import matplotlib.pyplot as plt",
    "import numpy as np",
    "from cycler import cycler",
    "",
    'plt.rcParams.update({"axes.prop_cycle": cycler(color=["#2F6CB6", "#129ECB", "#464B7E", "#AC6D9A", "#54954F", "#12687A", "#A0745C"]), "image.cmap": "Blues"})',
  ];
  window.Extra.pyCode = (title, xTitle, yTitle) => {
    const list = [];
    const addAxisPython = (title, fallback, setter, getter) => {
      if (title) {
        list.push(`plt.gcf().axes[0].${setter}(${window.Extra.py(title)})`);
      } else if (fallback) {
        list.push(
          `plt.gcf().axes[0].${getter}() or plt.gcf().axes[0].${setter}(${window.Extra.py(yTitle(fallback))})`,
        );
      }
    };
    if (xTitle.title) {
      list.push(`plt.gcf().axes[0].set_title(${window.Extra.py(xTitle.title)})`);
    }
    addAxisPython(xTitle.x, title.xTitle, "set_xlabel", "get_xlabel");
    addAxisPython(xTitle.y, title.yTitle, "set_ylabel", "get_ylabel");
    return [...PYTHON_HEADER, ...(title.py || []), ...list, "plt.tight_layout()", "plt.show()"].join("\n");
  };
})(window);
