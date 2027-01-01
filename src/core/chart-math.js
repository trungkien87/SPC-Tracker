/* Numerical helpers for basic charts: quartiles, regression, number parsing. No DOM access. */
function quartileBox(e) {
  const t = new Map();
  e.y.forEach((n, l) => {
    const r = e.x ? e.x[l] : e.name;
    if (!t.has(r)) {
      t.set(r, []);
    }
    t.get(r).push(n);
  });
  const n = [];
  const median = [];
  const r = [];
  const lowerfence = [];
  const upperfence = [];
  for (const e of t.values()) {
    const t = e.slice().sort((e, t) => e - t);
    const a = t.length;
    const i = (e) => {
      const n = Math.min(a, Math.max(1, (a + 1) * e));
      const l = Math.floor(n);
      return t[l - 1] + (n - l) * ((l < a ? t[l] : t[a - 1]) - t[l - 1]);
    };
    const c = i(0.25);
    const u = i(0.75);
    const p = (u - c) * 1.5;
    n.push(c);
    median.push(i(0.5));
    r.push(u);
    lowerfence.push(t.find((e) => e >= c - p));
    upperfence.push(t.filter((e) => e <= u + p).pop());
  }
  return Object.assign({}, e, {
    x: [...t.keys()],
    y: [...t.values()],
    q1: n,
    median,
    q3: r,
    lowerfence,
    upperfence,
  });
}
(function (e) {
  "use strict";

  const t =
    /^\s*([+-]?(?:\d{1,3}(?:[ \u00a0]\d{3})+(?:[.,]\d+)?|[\d.,]*\d))(\s*(%|°C|°F)|\s+(mm|cm|m|µm|um|kg|g|mg|N|kN|MPa|GPa|Pa|bar|V|mV|A|mA|W|kW|Hz|kHz|s|ms|min|h|K|HRC|HV|HB|rpm|pcs|VND|đ|USD))\s*$/;
  const n = (e) =>
    String(e)
      .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
      .trim()
      .replace(/^=?"(.*)"$/, "$1")
      .replace(/^'/, "")
      .replace(/^\u2212/, "-")
      .trim();
  const l = (e) => {
    const n = t.exec(e);
    if (n) {
      return n[1];
    } else {
      return e;
    }
  };
  function toNumber(e, t) {
    if (typeof e == "number") {
      if (Number.isFinite(e)) {
        return e;
      } else {
        return null;
      }
    }
    if (e == null) {
      return null;
    }
    const r = l(n(e)).trim();
    if (t === "comma" ? /\s\.|\.\s/.test(r) : /\s,|,\s/.test(r)) {
      return null;
    }
    if (/\d\s+\d/.test(r) && !/^[+-]?\d{1,3}([\s\u00a0]\d{3})+([.,]\d+)?$/.test(r)) {
      return null;
    }
    let s = r.replace(/[\s\u00a0]/g, "");
    if (s === "") {
      return null;
    }
    if (
      !(
        t === "comma"
          ? /^[+-]?(\d{1,3}(\.\d{3})+|\d+)?(,\d+)?([eE][+-]?\d+)?$/
          : /^[+-]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?([eE][+-]?\d+)?$/
      ).test(s) ||
      !/\d/.test(s)
    ) {
      return null;
    }
    s = t === "comma" ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    const o = Number(s);
    if (Number.isFinite(o)) {
      return o;
    } else {
      return null;
    }
  }
  function detectDecimal(e) {
    let t = 0;
    let n = 0;
    let r = 0;
    for (const s of e) {
      if (typeof s != "string") {
        continue;
      }
      const e = l(s).trim();
      if (!/^[+-]?[\d.,]+$/.test(e) || !/[.,]/.test(e)) {
        continue;
      }
      const o = e.lastIndexOf(".");
      const a = e.lastIndexOf(",");
      if (o >= 0 && a >= 0) {
        if (o > a) {
          t++;
        } else {
          n++;
        }
        continue;
      }
      const i = o >= 0 ? "." : ",";
      const c = e.split(i);
      if (c.length > 2) {
        if (i === ".") {
          n++;
        } else {
          t++;
        }
      } else if (c[1].length === 3 && /^[+-]?[1-9]\d{0,2}$/.test(c[0])) {
        r++;
      } else if (i === ".") {
        t++;
      } else {
        n++;
      }
    }
    return {
      style: n > t ? "comma" : "dot",
      ambiguous: (t === 0 && n === 0 && r > 0) || (t > 0 && n > 0),
    };
  }
  const headerless = (e) => {
    const t = e.filter((e) => String(e).trim() !== "");
    return t.length > 0 && t.every((e) => toNumber(e, "dot") !== null || toNumber(e, "comma") !== null);
  };
  const a = (e) =>
    String(e)
      .replace(/^\ufeff/, "")
      .replace(/[\uff01-\uff5e]/g, (e) => String.fromCharCode(e.charCodeAt(0) - 65248))
      .replace(/\u3000/g, " ");
  function commaColumn(e) {
    const t = a(e)
      .split(/\r?\n/)
      .filter((e) => e.trim() !== "");
    if (t.some((e) => /[\t;"]/.test(e))) {
      return null;
    }
    const n = /^\s*[+-]?\d+,(\d+)\s*[^\d\s,.;][^\d,.;]{0,5}\s*$|^\s*[+-]?\d+,(\d+)\s*$/;
    let l = t.findIndex((e) => /\d/.test(e) && (n.test(e) || /^\s*[+-]?\d+\s*$/.test(e)));
    if (l < 0) {
      return null;
    }
    const r = t.slice(0, l);
    const s = t.slice(l);
    const o = s.filter((e) => e.includes(","));
    const i = o.filter((e) => n.test(e));
    if (!i.length || (o.length - i.length) * 2 > i.length || i.length < s.length * 0.5) {
      return null;
    }
    const c = i.map((e) => {
      const t = n.exec(e);
      return t[1] || t[2];
    });
    const u = i.map((e) => parseInt(e, 10));
    const p = c.some((e) => e.length > 1 && e[0] === "0");
    const m = u.length > 2 && u.every((e, t) => t === 0 || e === u[t - 1] + 1);
    if (r.some((e) => e.includes(","))) {
      if (p && r.every((e) => !/,\S/.test(e))) {
        return "column";
      } else {
        return null;
      }
    } else if (m && !p) {
      return "unsure";
    } else if (
      r.length ||
      p ||
      (c.length >= 5 && c[0].length > 1 && c.every((e) => e.length === c[0].length))
    ) {
      return "column";
    } else {
      return "unsure";
    }
  }
  const c = {
    sin: "np.sin",
    cos: "np.cos",
    tan: "np.tan",
    asin: "np.arcsin",
    acos: "np.arccos",
    atan: "np.arctan",
    sqrt: "np.sqrt",
    abs: "np.abs",
    exp: "np.exp",
    ln: "np.log",
    log: "np.log10",
  };
  const u = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sqrt: Math.sqrt,
    abs: Math.abs,
    exp: Math.exp,
    ln: Math.log,
    log: Math.log10,
  };
  const p = (e) => e.reduce((e, t) => e + t, 0);
  const mean = (e) => p(e) / e.length;
  function stdev(e) {
    if (e.length < 2) {
      return NaN;
    }
    const t = mean(e);
    return Math.sqrt(p(e.map((e) => (e - t) ** 2)) / (e.length - 1));
  }
  function imr(e) {
    if (e.length < 2) {
      return null;
    }
    const t = e.slice(1).map((t, n) => Math.abs(t - e[n]));
    const mrBar = mean(t);
    const center = mean(e);
    const sigma = mrBar / 1.128;
    const ucl = center + sigma * 3;
    const lcl = center - sigma * 3;
    const mrUcl = mrBar * 3.267;
    const out = [];
    e.forEach((e, t) => {
      if (e > ucl || e < lcl) {
        out.push(t);
      }
    });
    const mrOut = [];
    t.forEach((e, t) => {
      if (e > mrUcl) {
        mrOut.push(t + 1);
      }
    });
    const run = [];
    let p = 0;
    let f = 0;
    e.forEach((e, t) => {
      const n = Math.sign(e - center);
      f = n !== 0 && n === p ? f + 1 : n !== 0 ? 1 : 0;
      p = n;
      if (f >= 8) {
        run.push(t);
      }
    });
    return {
      mr: t,
      mrBar,
      center,
      sigma,
      ucl,
      lcl,
      mrUcl,
      out,
      mrOut,
      run,
    };
  }
  function polyfit(e, t, n) {
    if (e.length <= n || new Set(e).size <= n) {
      return null;
    }
    const center = mean(e);
    const r = stdev(e) || 1;
    const s = e.map((e) => (e - center) / r);
    const o = n + 1;
    const a = (function (e, t) {
      const n = t.length;
      const l = e.map((e, n) => e.concat(t[n]));
      for (let e = 0; e < n; e++) {
        let t = e;
        for (let r = e + 1; r < n; r++) {
          if (Math.abs(l[r][e]) > Math.abs(l[t][e])) {
            t = r;
          }
        }
        if (Math.abs(l[t][e]) < 1e-12) {
          return null;
        }
        [l[e], l[t]] = [l[t], l[e]];
        for (let t = 0; t < n; t++) {
          if (t === e) {
            continue;
          }
          const r = l[t][e] / l[e][e];
          for (let s = e; s <= n; s++) {
            l[t][s] -= r * l[e][s];
          }
        }
      }
      return l.map((e, t) => e[n] / e[t]);
    })(
      Array.from(
        {
          length: o,
        },
        (e, t) =>
          Array.from(
            {
              length: o,
            },
            (e, n) => p(s.map((e) => e ** (t + n))),
          ),
      ),
      Array.from(
        {
          length: o,
        },
        (e, n) => p(s.map((e, l) => t[l] * e ** n)),
      ),
    );
    if (!a) {
      return null;
    }
    const coef = new Array(o).fill(0);
    a.forEach((e, t) => {
      let n = 1;
      for (let s = 0; s <= t; s++) {
        coef[s] += (e * n * (-center) ** (t - s)) / r ** t;
        n = (n * (t - s)) / (s + 1);
      }
    });
    const predict = (e) => a.reduce((t, n, s) => t + n * ((e - center) / r) ** s, 0);
    const u = mean(t);
    const h = p(t.map((e) => (e - u) ** 2));
    const g = p(t.map((t, n) => (t - predict(e[n])) ** 2));
    return {
      coef,
      centered: a.map((e, t) => e / r ** t),
      center,
      offset: Math.abs(center) / r,
      predict,
      r2: h === 0 ? null : 1 - g / h,
    };
  }
  const x = (e) => JSON.stringify(e);
  const d = {
    suggestFix: function (e, t, l) {
      const s = String(e ?? "").trim();
      if (s === "") {
        return null;
      }
      const o = t === "comma" ? /^[+-]?\d+\.(\d{1,2}|\d{4,})$/ : /^[+-]?\d+,(\d{1,2}|\d{4,})$/;
      if (!l && !o.test(s) && toNumber(s, t) !== null) {
        return null;
      }
      const a = (e, t) => ({
        value: null,
        en: e,
        vi: t,
      });
      if (/^[<>≤≥]/.test(s)) {
        return a(
          "below or above the measuring limit: decide how to treat it",
          "ngoài giới hạn đo: bạn quyết định cách xử lý",
        );
      }
      if (/^#|^(over|ovl|\+?ol|err(or)?|nan|null|n\/?a|-+)$/i.test(s)) {
        return a(
          "no reading here: check the source file or measure again",
          "không có số đo: xem file gốc hoặc đo lại",
        );
      }
      if (/^\d{1,4}[-\/]\d{1,2}([-\/]\d{1,4})?$|^\d{1,2}[- ][A-Za-z]{3}/.test(s)) {
        return a(
          "looks like Excel turned it into a date: check the source file",
          "có vẻ Excel đã đổi thành ngày: xem file gốc",
        );
      }
      const i = [];
      let c = n(s);
      const u = (e, t, n) => {
        if (e !== c) {
          c = e;
          i.push([t, n]);
        }
      };
      u(c.replace(/\s*\b(ok|ng|pass|fail)\s*$/i, ""), "remove OK/NG text", "bỏ chữ OK/NG");
      u(c.replace(/[;:.,]+$/, ""), "remove trailing mark", "bỏ dấu thừa ở cuối");
      u(c.replace(/\s*([.,])\s*/g, "$1"), "remove space next to the separator", "bỏ khoảng trắng cạnh dấu");
      u(c.replace(/([.,])[.,]*\1/g, "$1"), "remove doubled separator", "bỏ dấu bị lặp");
      if (/\d/.test(c) && /^[+-]?[\dOolI.,]+$/.test(c)) {
        u(
          c.replace(/[Oo]/g, "0").replace(/[lI]/g, "1"),
          "letter typed instead of a digit (O→0, l→1)",
          "gõ chữ thay số (O→0, l→1)",
        );
      }
      u(c.replace(/^\(([\d.,]+)\)$/, "-$1"), "brackets mean negative", "ngoặc đơn nghĩa là số âm");
      u(
        c.replace(/^([+-]?[\d.,]*\d)\s*(mm|µm|um|cm|kg|g|N|MPa|V|A|°C)$/, "$1"),
        "remove unit: check it is the same unit as the column",
        "bỏ đơn vị: kiểm tra có cùng đơn vị với cột không",
      );
      if (l || o.test(c)) {
        u(
          t === "comma" ? c.replace(".", ",") : c.replace(",", "."),
          "use the decimal separator of the column",
          "đổi về dấu thập phân của cột",
        );
      }
      if (i.length && toNumber(c, t) !== null) {
        return {
          value: c,
          en: i.map((e) => e[0]).join("; "),
          vi: i.map((e) => e[1]).join("; "),
        };
      } else {
        return a("cannot suggest a value", "không đề xuất được giá trị");
      }
    },
    strayThousands: function (e, t) {
      const n = t === "comma" ? /^[+-]?\d{1,3},\d+$/ : /^[+-]?\d{1,3}\.\d+$/;
      const l = t === "comma" ? /^[+-]?[1-9]\d{0,2}\.\d{3}$/ : /^[+-]?[1-9]\d{0,2},\d{3}$/;
      const r = e.map((e) => String(e ?? "").trim());
      r.filter(Boolean).length;
      const s = r.filter((e) => n.test(e)).length;
      if (s < 3 || s < r.filter((e) => l.test(e)).length * 3) {
        return [];
      } else {
        return r.map((e, t) => (l.test(e) ? t : -1)).filter((e) => e >= 0);
      }
    },
    fitCurve: function (e, t, n) {
      const l = n !== "exp";
      const r = n !== "ln";
      if (e.length < 2 || e.some((e, n) => (l && !(e > 0)) || (r && !(t[n] > 0)))) {
        return null;
      }
      const s = polyfit(l ? e.map(Math.log) : e, r ? t.map(Math.log) : t, 1);
      if (!s) {
        return null;
      }
      const [o, a] = s.coef;
      const i = r ? Math.exp(o) : o;
      const predict =
        n === "exp"
          ? (e) => i * Math.exp(a * e)
          : n === "pow"
            ? (e) => i * Math.pow(e, a)
            : (e) => i + a * Math.log(e);
      const u = mean(t);
      const f = p(t.map((e) => (e - u) ** 2));
      const h = p(t.map((t, n) => (t - predict(e[n])) ** 2));
      return {
        a: i,
        b: a,
        predict,
        r2: f === 0 ? null : 1 - h / f,
      };
    },
    spectrum: function (e, t) {
      const n = e.length;
      const l = Math.floor(n / 2);
      const r = [];
      const amp = [];
      const o = Array.from(
        {
          length: n,
        },
        (e, t) => Math.cos((Math.PI * 2 * t) / n),
      );
      const a = Array.from(
        {
          length: n,
        },
        (e, t) => Math.sin((Math.PI * 2 * t) / n),
      );
      for (let i = 0; i <= l; i++) {
        let l = 0;
        let c = 0;
        for (let t = 0; t < n; t++) {
          const r = (i * t) % n;
          l += e[t] * o[r];
          c -= e[t] * a[r];
        }
        r.push((i * t) / n);
        amp.push((Math.hypot(l, c) / n) * (i === 0 || i * 2 === n ? 1 : 2));
      }
      return {
        f: r,
        amp,
      };
    },
    mergeTables: function (e, t, n) {
      const l = (e) => {
        const t = new Map();
        return e.map((e) => {
          const n = ((e) => {
            const t = String(e ?? "").trim();
            const n = toNumber(t, "dot");
            if (n === null) {
              return t;
            } else {
              return String(n);
            }
          })(e[0]);
          const l = t.get(n) || 0;
          t.set(n, l + 1);
          return [n + "\0" + l, e];
        });
      };
      const s = new Map(l(e.rows));
      const o = new Map(l(t.rows));
      const a = [...s.keys()];
      let i = 0;
      for (const e of o.keys()) {
        if (s.has(e)) {
          i++;
        } else {
          a.push(e);
        }
      }
      const c = (e) => toNumber(e.split("\0")[0], "dot");
      if (a.every((e) => c(e) !== null)) {
        a.sort((e, t) => c(e) - c(t));
      }
      const u = e.head.length;
      const p = t.head.length - 1;
      const m = a.map((e) => {
        const t = s.get(e);
        const n = o.get(e);
        return Array.from(
          {
            length: u,
          },
          (e, l) => t?.[l] ?? (l === 0 ? n[0] : ""),
        ).concat(
          Array.from(
            {
              length: p,
            },
            (e, t) => n?.[t + 1] ?? "",
          ),
        );
      });
      return {
        table: [e.head.concat(t.head.slice(1).map((e) => `${e} (${n})`)), ...m],
        matched: i,
      };
    },
    movmean: function (e, t) {
      const n = Math.floor(t / 2);
      const l = Math.ceil(t / 2) - 1;
      return e.map((t, r) => {
        const s = e.slice(Math.max(0, r - n), r + l + 1).filter((e) => e !== null);
        if (s.length) {
          return mean(s);
        } else {
          return null;
        }
      });
    },
    columnStyle: function (e, t) {
      const n = detectDecimal(e);
      const l = (e) => e.some((e) => typeof e == "string" && /[.,]/.test(e) && !detectDecimal([e]).ambiguous);
      if (n.ambiguous) {
        if (l(e)) {
          return n;
        }
        const r = detectDecimal(t);
        return {
          style: r.style,
          ambiguous: !l(t) || r.ambiguous,
        };
      }
      if (l(e)) {
        return n;
      } else {
        return {
          style: detectDecimal(t).style,
          ambiguous: false,
        };
      }
    },
    parseLimit: function (e, t) {
      const n = String(e).trim();
      if (n === "") {
        return null;
      } else if (/^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(n) || (n.includes(".") && n.includes(","))) {
        return toNumber(n, t);
      } else {
        return toNumber(n.replace(",", "."), "dot");
      }
    },
    mixedMark: function (e, t, n) {
      const l = String(e ?? "").trim();
      if (!/^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(l)) {
        return null;
      }
      const s = toNumber(l, t);
      const o = toNumber(l, t === "comma" ? "dot" : "comma");
      const a = n.reduce((e, t) => (t === null ? e : Math.max(e, Math.abs(t))), 0);
      if (s === null || o === null || Math.abs(s) <= Math.abs(o) || !(a > 0)) {
        return null;
      } else if (Math.abs(s) > a * 50 && Math.abs(o) <= a * 50) {
        if (t === "comma") {
          return l.replace(".", ",");
        } else {
          return l.replace(",", ".");
        }
      } else {
        return null;
      }
    },
    unitsOf: (e) => [
      ...new Set(
        e
          .map((e) => {
            const n = t.exec(String(e));
            if (n) {
              return n[3] || n[4];
            } else if (/^\s*([+-]?[\d.,]+([eE][+-]?\d+)?)\s*$/.test(String(e))) {
              return "";
            } else {
              return null;
            }
          })
          .filter((e) => e !== null),
      ),
    ],
    headerless,
    excelCell: function (e, t) {
      if (e instanceof Date) {
        const t = new Date(Math.round(e.getTime() / 60000) * 60000).toISOString();
        if (t.slice(11, 16) === "00:00") {
          return t.slice(0, 10);
        } else {
          return t.slice(0, 16).replace("T", " ");
        }
      }
      if (typeof e == "number" && /%\s*$/.test(t)) {
        return Number((e * 100).toPrecision(12));
      } else {
        return e;
      }
    },
    pythonCode: function (e) {
      if (e.type === "extra") {
        return e.code;
      }
      const t = ["import matplotlib.pyplot as plt", "import numpy as np", ""];
      if (e.type === "func") {
        t.push(
          `x = np.linspace(${e.lo}, ${e.hi}, 1001)`,
          `y = ${e.py} * np.ones_like(x)`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(x, y, color=${x(e.color)})`,
        );
      } else if (e.type === "pie") {
        t.push(
          `labels = ${x(e.labels)}`,
          `counts = ${x(e.counts)}`,
          "fig, ax = plt.subplots(figsize=(7, 7))",
          'ax.pie(counts, labels=labels, autopct="%1.1f%%")',
        );
      } else if (e.type === "box") {
        t.push(`y = ${x(e.y)}`, "fig, ax = plt.subplots(figsize=(9, 5))");
        if (e.groups) {
          t.push(
            `groups = ${x(e.groups)}`,
            "names = list(dict.fromkeys(groups))",
            "ax.boxplot([[v for v, g in zip(y, groups) if g == n] for n in names])",
            "ax.set_xticklabels(names)",
          );
        } else {
          t.push("ax.boxplot(y)");
        }
      } else if (e.type === "surf") {
        t.push(
          `x = ${x(e.x)}`,
          `y = ${x(e.y)}`,
          `z = ${x(e.z)}`,
          "fig = plt.figure(figsize=(9, 7))",
          'ax = fig.add_subplot(projection="3d")',
          'ax.plot_trisurf(x, y, z, cmap="Blues")',
          `ax.set_zlabel(${x(e.zName)})`,
        );
      } else if (e.type === "fft") {
        t.push(
          `v = np.array(${x(e.signal)})`,
          "n = len(v)",
          "amp = np.abs(np.fft.rfft(v)) / n",
          "amp[1:(n + 1) // 2] *= 2",
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(np.fft.rfftfreq(n, 1 / ${e.fs}), amp, color=${x(e.color)})`,
        );
      } else if (e.type === "contour") {
        t.push(
          `x = ${x(e.x)}`,
          `y = ${x(e.y)}`,
          `z = ${x(e.z)}`,
          "fig, ax = plt.subplots(figsize=(9, 6))",
          "filled = ax.tricontourf(x, y, z, levels=12)",
          'ax.clabel(ax.tricontour(x, y, z, levels=12, colors="black", linewidths=0.5))',
          `fig.colorbar(filled, label=${x(e.zName)})`,
        );
      } else if (e.type === "pareto") {
        t.push(
          `labels = ${x(e.labels)}`,
          `counts = ${x(e.counts)}`,
          `cum = ${x(e.cum)}`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(labels, counts, color=${x(e.color)})`,
          "ax2 = ax.twinx()",
          'ax2.plot(labels, cum, "o-", color="tab:orange")',
          "ax2.set_ylim(0, 105)",
        );
      } else if (e.type === "hist") {
        t.push(
          `y = ${x(e.y)}`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(y, bins=${e.bins ? x(e.bins) : '"auto"'}, color=${x(e.color)}, edgecolor="white")`,
          'ax.axvline(np.mean(y), color="black", ls="--")',
        );
        for (const n of [e.lsl, e.usl]) {
          if (n !== null) {
            t.push(`ax.axvline(${n}, color="red", ls="--")`);
          }
        }
      } else if (e.type === "imr") {
        t.push(
          `y = np.array(${x(e.y)})`,
          "mr = np.abs(np.diff(y))",
          "center, sigma = y.mean(), mr.mean() / 1.128",
          "fig, (ax, ax2) = plt.subplots(2, 1, figsize=(9, 7), sharex=True, height_ratios=[2, 1])",
          ...(e.limits ? [`limits = ${x(e.limits)}`] : []),
          `ax.plot(np.arange(1, len(y) + 1), y, "o-", color=${x(e.color)})`,
          e.limits
            ? 'for v, c, s in [(limits[0], "#404040", "-"), (limits[1], "#404040", "--"), (limits[2], "#404040", "--")]:'
            : 'for v, c, s in [(center, "#404040", "-"), (center + 3*sigma, "#404040", "--"), (center - 3*sigma, "#404040", "--")]:',
          "    ax.axhline(v, color=c, ls=s, lw=1)",
          'ax2.plot(np.arange(2, len(y) + 1), mr, "o-", color="gray")',
          e.limits
            ? `ax2.axhline(${e.limits[3]}, color="#404040", lw=1)`
            : 'ax2.axhline(mr.mean(), color="#404040", lw=1)',
          e.limits
            ? `ax2.axhline(${e.limits[4]}, color="#404040", ls="--", lw=1)`
            : 'ax2.axhline(3.267 * mr.mean(), color="#404040", ls="--", lw=1)',
          'ax2.set_ylabel("MR")',
        );
        if ((e.flagged || []).length) {
          t.push(`ax.plot(${x(e.flagged.map((e) => e + 1))}, y[${x(e.flagged)}], "o", color="red")`);
        }
      } else {
        t.push(`x = ${x(e.x)}`, `y = ${x(e.y)}`, "fig, ax = plt.subplots(figsize=(9, 5))");
        const n = e.type === "bar" && (e.series || []).length;
        const l = e.name ? `, label=${x(e.name)}` : "";
        if (n) {
          const n = [
            {
              x: e.x,
              y: e.y,
              color: e.color,
              name: e.name || "",
            },
            ...e.series,
          ];
          t.push(`cats = list(dict.fromkeys(${x(n.flatMap((e) => e.x))}))`, `width = 0.8 / ${n.length}`);
          n.forEach((e, n) =>
            t.push(
              `ax.bar([cats.index(v) - 0.4 + width * ${n + 0.5} for v in ${x(e.x)}], ${x(e.y)}, width, color=${x(e.color)}, label=${x(e.name)})`,
            ),
          );
          t.push("ax.set_xticks(range(len(cats)))", "ax.set_xticklabels(cats)");
        } else if (e.type === "bar") {
          t.push(`ax.bar(x, y, color=${x(e.color)})`);
        } else {
          t.push(`ax.plot(x, y, ${e.type === "line" ? '"o-"' : '"o"'}, color=${x(e.color)}${l})`);
        }
        (n ? [] : e.series || []).forEach((n) =>
          t.push(
            e.type === "bar"
              ? `ax.bar(${x(n.x)}, ${x(n.y)}, color=${x(n.color)}, alpha=0.6, label=${x(n.name)})`
              : `ax.plot(${x(n.x)}, ${x(n.y)}, ${e.type === "line" ? '"o-"' : '"o"'}, color=${x(n.color)}, label=${x(n.name)})`,
          ),
        );
        if (!!e.adv && (e.type === "line" || e.type === "scatter")) {
          t.push("data_lines = list(ax.get_lines())");
        }
        if ((e.series || []).length) {
          t.push("ax.legend()");
        }
        if (e.err) {
          t.push(
            `ax.errorbar(x, y, yerr=[${e.err.map((e) => (e === null ? "np.nan" : e)).join(", ")}], fmt="none", capsize=3, color="black")`,
          );
        }
        if (typeof e.degree == "string") {
          const n = e.degree === "exp" ? "np.array(x)" : "np.log(x)";
          const l = e.degree === "ln" ? "np.array(y)" : "np.log(y)";
          const r = {
            exp: "np.exp(q) * np.exp(p * gx)",
            pow: "np.exp(q) * gx ** p",
            ln: "q + p * np.log(gx)",
          }[e.degree];
          t.push(
            `p, q = np.polyfit(${n}, ${l}, 1)`,
            "gx = np.linspace(min(x), max(x), 200)",
            `ax.plot(gx, ${r}, color="red")`,
          );
        } else if (e.degree) {
          t.push(
            `coef = np.polyfit(x, y, ${e.degree})`,
            "gx = np.linspace(min(x), max(x), 200)",
            'ax.plot(gx, np.polyval(coef, gx), color="red")',
          );
        }
      }
      const n = e.adv;
      if (n) {
        if (e.type === "line" || e.type === "scatter") {
          const l =
            {
              auto: "",
              line: ', marker="", ls="-"',
              marker: ', ls="", marker="o"',
              dash: ', ls="--"',
              step: ', ls="-", drawstyle="steps-post"',
            }[n.style] || "";
          t.push(`for ln in data_lines: ln.set(linewidth=${n.width}${l})`);
          if (n.movmean > 1) {
            t.push(
              `k = ${n.movmean}`,
              'ax.plot(x, [np.mean(y[max(0, i - k // 2):i + (k + 1) // 2]) for i in range(len(y))], color="black", label=f"movmean {k}")',
              "ax.legend()",
            );
          }
          const r = e.series || [];
          if (r.length && n.mode === "right") {
            t.push("axr = ax.twinx()", `for ln in ax.get_lines()[1:${r.length + 1}]: ln.remove()`);
            r.forEach((e) =>
              t.push(`axr.plot(${x(e.x)}, ${x(e.y)}, "o-", color=${x(e.color)}, label=${x(e.name)})`),
            );
            t.push('axr.legend(loc="upper right")');
          }
          if (r.length && n.mode === "stack") {
            const s = [
              {
                x: e.x,
                y: e.y,
                color: e.color,
                name: e.name || e.yLabel,
              },
              ...r,
            ];
            t.push(
              "plt.close(fig)",
              `fig, axes = plt.subplots(${s.length}, 1, sharex=True, figsize=(9, ${s.length * 3}))`,
            );
            s.forEach((e, n) =>
              t.push(
                `axes[${n}].plot(${x(e.x)}, ${x(e.y)}, "o-", color=${x(e.color)})`,
                `axes[${n}].set_ylabel(${x(e.name)})`,
              ),
            );
            t.push(
              "ax = axes[0]",
              `for a in axes:\n    for ln in a.get_lines(): ln.set(linewidth=${n.width}${l})`,
            );
            if (n.movmean > 1) {
              t.push(
                `ax.plot(x, [np.mean(y[max(0, i - ${n.movmean} // 2):i + (${n.movmean} + 1) // 2]) for i in range(len(y))], color="black", label="movmean ${n.movmean}")`,
                "ax.legend()",
              );
            }
            if (typeof e.degree == "number" && e.degree) {
              t.push(
                `ax.plot(np.linspace(min(x), max(x), 200), np.polyval(np.polyfit(x, y, ${e.degree}), np.linspace(min(x), max(x), 200)), color="red")`,
              );
            }
          }
        }
        if (n.xmin !== null || n.xmax !== null) {
          t.push(`ax.set_xlim(${n.xmin === null ? "None" : n.xmin}, ${n.xmax === null ? "None" : n.xmax})`);
        }
        if (n.ymin !== null || n.ymax !== null) {
          t.push(`ax.set_ylim(${n.ymin === null ? "None" : n.ymin}, ${n.ymax === null ? "None" : n.ymax})`);
        }
        n.href.forEach((e) => t.push(`ax.axhline(${e}, color="gray", ls=":")`));
        n.vref.forEach((e) => t.push(`ax.axvline(${e}, color="gray", ls=":")`));
        if (n.imgW !== 1200 || n.imgH !== 750) {
          t.push(`fig.set_size_inches(${n.imgW / 96}, ${n.imgH / 96})`);
        }
      }
      (e.notes || []).forEach((e) =>
        t.push(
          `ax.annotate(${x(e.text)}, (${e.x}, ${e.y}), xytext=(20, 25), textcoords="offset points", arrowprops={"arrowstyle": "->"})`,
        ),
      );
      if (e.logx) {
        t.push('ax.set_xscale("log")');
      }
      if (e.logy) {
        t.push('ax.set_yscale("log")');
      }
      if (e.type === "pie") {
        t.push(`ax.set_title(${x(e.title)})`, "plt.tight_layout()", "plt.show()");
        return t.join("\n");
      } else {
        t.push(
          `ax.set_title(${x(e.title)})`,
          `ax.set_ylabel(${x(e.yLabel)})`,
          e.type === "imr" ? `ax2.set_xlabel(${x(e.xLabel)})` : `ax.set_xlabel(${x(e.xLabel)})`,
          "plt.tight_layout()",
          "plt.show()",
        );
        return t.join("\n");
      }
    },
    headerIndex: function (e) {
      const t = (e) => e.filter((e) => String(e).trim() !== "").length;
      if (!e.some((e) => t(e) >= 2)) {
        return 0;
      }
      let n = e.slice(0, 100).findIndex((e) => t(e) >= 2);
      if (n < 0 || e.slice(0, n).filter((e) => headerless(e)).length >= 2) {
        return 0;
      }
      const l = (e) =>
        e.every(
          (e) => String(e).trim() === "" || (toNumber(e, "dot") === null && toNumber(e, "comma") === null),
        );
      for (let r = n + 1; r < e.length && r < 100; r++) {
        if (t(e[r]) > t(e[n]) && l(e[r])) {
          n = r;
        } else if (!l(e[r])) {
          break;
        }
      }
      const s = (e) => {
        const t = String(e ?? "").trim();
        return t !== "" && (toNumber(t, "dot") !== null || toNumber(t, "comma") !== null);
      };
      const a = (e) => s(e) || /^\d{1,4}[-/.:]\d{1,2}([-/.:]\d{1,4})?([ T].*)?$/.test(String(e ?? "").trim());
      const i = (e) => /^(n\/?a|nan|null|none|-+|\?+|lỗi|loi|err(or)?|ng|ok)$/i.test(String(e ?? "").trim());
      for (let r = n + 1; r < e.length - 2 && r < 100 && !a(e[r - 1][0]) && !a(e[r][0]); r++) {
        const o = e.slice(r + 1, r + 4);
        const c = e[r];
        if (
          !(t(c) < 2) &&
          !(t(c) < t(e[n])) &&
          !!l(c) &&
          !c.some(i) &&
          o.every((e) => a(e[0])) &&
          c.some((e, t) => t > 0 && String(e).trim() !== "" && o.every((e) => s(e[t])))
        ) {
          return r;
        }
      }
      if (n > 0) {
        return n;
      } else {
        return 0;
      }
    },
    compileExpr: function (e, t) {
      const n = String(e)
        .replace(/^\s*y\s*=/i, "")
        .replace(/,/g, ".")
        .toLowerCase();
      if (n.length > 200) {
        return null;
      }
      const l = n.match(/c\d+|\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[a-z]+|\S/g) || [];
      let r = 0;
      const s = (e, t) => ({
        f: e,
        py: t,
      });
      const o = (e, t, n) =>
        s(
          t === "+"
            ? (t) => e.f(t) + n.f(t)
            : t === "-"
              ? (t) => e.f(t) - n.f(t)
              : t === "*"
                ? (t) => e.f(t) * n.f(t)
                : t === "/"
                  ? (t) => e.f(t) / n.f(t)
                  : (t) => Math.pow(e.f(t), n.f(t)),
          `(${e.py} ${t === "^" ? "**" : t} ${n.py})`,
        );
      const a = () => {
        throw new Error("syntax");
      };
      function i() {
        const e = (function () {
          const e = l[r++];
          if (e === undefined) {
            a();
          }
          if (/^[\d.]/.test(e)) {
            const t = Number(e);
            if (!Number.isFinite(t)) {
              a();
            }
            return s(() => t, String(t));
          }
          if (t && /^c\d+$/.test(e)) {
            const n = Number(e.slice(1)) - 1;
            if (n < 0 || n >= t) {
              a();
            }
            return s((e) => (e[n] === null ? NaN : e[n]), `c[${n}]`);
          }
          if (e === "x" && !t) {
            return s((e) => e, "x");
          }
          if (e === "pi") {
            return s(() => Math.PI, "np.pi");
          }
          if (e === "e") {
            return s(() => Math.E, "np.e");
          }
          if (e === "(") {
            const e = f();
            if (l[r++] !== ")") {
              a();
            }
            return e;
          }
          if (Object.prototype.hasOwnProperty.call(c, e)) {
            if (l[r++] !== "(") {
              a();
            }
            const t = f();
            if (l[r++] !== ")") {
              a();
            }
            return s((n) => u[e](t.f(n)), `${c[e]}(${t.py})`);
          }
          return a();
        })();
        if (l[r] !== "^") {
          return e;
        } else {
          r++;
          return o(e, "^", p());
        }
      }
      function p() {
        if (l[r] === "-") {
          r++;
          const e = p();
          return s((t) => -e.f(t), `(-${e.py})`);
        }
        if (l[r] === "+") {
          r++;
          return p();
        } else {
          return i();
        }
      }
      function m() {
        let e = p();
        while (true) {
          const t = l[r];
          if (t === "*" || t === "/") {
            r++;
            e = o(e, t, p());
          } else {
            if (t === undefined || !/^([a-z]|\()/.test(t)) {
              return e;
            }
            e = o(e, "*", i());
          }
        }
      }
      function f() {
        let e = m();
        while (l[r] === "+" || l[r] === "-") {
          const t = l[r++];
          e = o(e, t, m());
        }
        return e;
      }
      try {
        const e = f();
        if (r === l.length) {
          return e;
        } else {
          return null;
        }
      } catch (e) {
        return null;
      }
    },
    toNumber,
    detectDecimal,
    parseDelimited: function (e) {
      const t = a(e);
      const n = t
        .split(/\r?\n/)
        .filter((e) => e.trim() !== "")
        .map((e) => e.replace(/"[^"]*"/g, ""));
      let l = n.slice(0, 20);
      const r = (e) => l.filter((t) => t.includes(e)).length;
      if (!["\t", ";", ","].some(r)) {
        l = n.slice(-20);
      }
      const s =
        commaColumn(e) === "column"
          ? null
          : ["\t", ";", ","].find((e) => r(e) * 2 >= l.length && r(e) > 0) ||
            ["\t", ";", ","].sort((e, t) => r(t) - r(e))[0];
      const o = [];
      let c = [];
      let u = "";
      let p = false;
      for (let e = 0; e < t.length; e++) {
        const n = t[e];
        if (p) {
          if (n === '"') {
            if (t[e + 1] === '"') {
              u += '"';
              e++;
            } else {
              p = false;
            }
          } else {
            u += n;
          }
        } else if (n === '"' && u === "") {
          p = true;
        } else if (n === s) {
          c.push(u);
          u = "";
        } else if (n === "\n" || n === "\r") {
          if (n === "\r" && t[e + 1] === "\n") {
            e++;
          }
          c.push(u);
          o.push(c);
          c = [];
          u = "";
        } else {
          u += n;
        }
      }
      if (u !== "" || c.length) {
        c.push(u);
        o.push(c);
      }
      return o.filter((e) => e.some((e) => String(e).trim() !== ""));
    },
    commaColumn,
    mean,
    stdev,
    min: (e) => e.reduce((e, t) => (t < e ? t : e), Infinity),
    max: (e) => e.reduce((e, t) => (t > e ? t : e), -Infinity),
    imr,
    capability: function (e, t, n) {
      const l = imr(e);
      if (!l || (t === null && n === null)) {
        return null;
      }
      if (t !== null && n !== null && t >= n) {
        return null;
      }
      const r = l.center;
      const sigmaOverall = stdev(e);
      const o = (e) => {
        if (!(e > 0)) {
          return {
            both: null,
            k: null,
          };
        }
        const l = [];
        if (n !== null) {
          l.push((n - r) / (e * 3));
        }
        if (t !== null) {
          l.push((r - t) / (e * 3));
        }
        return {
          both: t !== null && n !== null ? (n - t) / (e * 6) : null,
          k: Math.min(...l),
        };
      };
      const a = o(l.sigma);
      const i = o(sigmaOverall);
      return {
        n: e.length,
        mean: r,
        sigmaWithin: l.sigma,
        sigmaOverall,
        cp: a.both,
        cpk: a.k,
        pp: i.both,
        ppk: i.k,
      };
    },
    polyfit,
    pareto: function (e, t) {
      const n = new Map();
      e.forEach((e, l) => {
        const r = t ? t[l] : 1;
        if (e !== "" && e != null && r !== null) {
          n.set(String(e), (n.get(String(e)) || 0) + r);
        }
      });
      const l = [...n.entries()].sort((e, t) => t[1] - e[1]);
      const r = p(l.map((e) => e[1]));
      if (!(r > 0) || l.some((e) => e[1] < 0)) {
        return null;
      }
      let s = 0;
      return {
        labels: l.map((e) => e[0]),
        counts: l.map((e) => e[1]),
        cumPct: l.map((e) => ((s += e[1]) / r) * 100),
      };
    },
    quartileBox,
  };
  if (typeof module != "undefined" && module.exports) {
    module.exports = d;
  } else {
    e.Core = d;
  }
})(typeof self != "undefined" ? self : this);
