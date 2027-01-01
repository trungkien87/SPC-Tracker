/* Numerical helpers for basic charts: quartiles, regression, number parsing. No DOM access. */
function quartileBox(trace) {
  const map = new Map();
  trace.y.forEach((item, index) => {
    const xEntry = trace.x ? trace.x[index] : trace.name;
    if (!map.has(xEntry)) {
      map.set(xEntry, []);
    }
    map.get(xEntry).push(item);
  });
  const q1 = [];
  const median = [];
  const q3 = [];
  const lowerfence = [];
  const upperfence = [];
  for (const value of map.values()) {
    const sorted = value.slice().sort((first, second) => first - second);
    const sortedCount = sorted.length;
    const quantileAt = (share) => {
      const minimum = Math.min(sortedCount, Math.max(1, (sortedCount + 1) * share));
      const lower = Math.floor(minimum);
      return (
        sorted[lower - 1] +
        (minimum - lower) *
          ((lower < sortedCount ? sorted[lower] : sorted[sortedCount - 1]) - sorted[lower - 1])
      );
    };
    const quantileAtResult = quantileAt(0.25);
    const quantileAtResult2 = quantileAt(0.75);
    const product = (quantileAtResult2 - quantileAtResult) * 1.5;
    q1.push(quantileAtResult);
    median.push(quantileAt(0.5));
    q3.push(quantileAtResult2);
    lowerfence.push(sorted.find((value) => value >= quantileAtResult - product));
    upperfence.push(sorted.filter((value) => value <= quantileAtResult2 + product).pop());
  }
  return Object.assign({}, trace, {
    x: [...map.keys()],
    y: [...map.values()],
    q1,
    median,
    q3,
    lowerfence,
    upperfence,
  });
}
(function (self) {
  "use strict";

  const UNIT_PATTERN =
    /^\s*([+-]?(?:\d{1,3}(?:[ \u00a0]\d{3})+(?:[.,]\d+)?|[\d.,]*\d))(\s*(%|°C|°F)|\s+(mm|cm|m|µm|um|kg|g|mg|N|kN|MPa|GPa|Pa|bar|V|mV|A|mA|W|kW|Hz|kHz|s|ms|min|h|K|HRC|HV|HB|rpm|pcs|VND|đ|USD))\s*$/;
  const cleanCell = (cell) =>
    String(cell)
      .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
      .trim()
      .replace(/^=?"(.*)"$/, "$1")
      .replace(/^'/, "")
      .replace(/^\u2212/, "-")
      .trim();
  const stripUnit = (text) => {
    const match = UNIT_PATTERN.exec(text);
    if (match) {
      return match[1];
    } else {
      return text;
    }
  };
  function toNumber(cell, style) {
    if (typeof cell == "number") {
      if (Number.isFinite(cell)) {
        return cell;
      } else {
        return null;
      }
    }
    if (cell == null) {
      return null;
    }
    const text2 = stripUnit(cleanCell(cell)).trim();
    if (style === "comma" ? /\s\.|\.\s/.test(text2) : /\s,|,\s/.test(text2)) {
      return null;
    }
    if (/\d\s+\d/.test(text2) && !/^[+-]?\d{1,3}([\s\u00a0]\d{3})+([.,]\d+)?$/.test(text2)) {
      return null;
    }
    let text = text2.replace(/[\s\u00a0]/g, "");
    if (text === "") {
      return null;
    }
    if (
      !(
        style === "comma"
          ? /^[+-]?(\d{1,3}(\.\d{3})+|\d+)?(,\d+)?([eE][+-]?\d+)?$/
          : /^[+-]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?([eE][+-]?\d+)?$/
      ).test(text) ||
      !/\d/.test(text)
    ) {
      return null;
    }
    text = style === "comma" ? text.replace(/\./g, "").replace(",", ".") : text.replace(/,/g, "");
    const number = Number(text);
    if (Number.isFinite(number)) {
      return number;
    } else {
      return null;
    }
  }
  function detectDecimal(cells) {
    let counter = 0;
    let counter2 = 0;
    let counter3 = 0;
    for (const cell of cells) {
      if (typeof cell != "string") {
        continue;
      }
      const text = stripUnit(cell).trim();
      if (!/^[+-]?[\d.,]+$/.test(text) || !/[.,]/.test(text)) {
        continue;
      }
      const lastIndexOfResult = text.lastIndexOf(".");
      const lastIndexOfResult2 = text.lastIndexOf(",");
      if (lastIndexOfResult >= 0 && lastIndexOfResult2 >= 0) {
        if (lastIndexOfResult > lastIndexOfResult2) {
          counter++;
        } else {
          counter2++;
        }
        continue;
      }
      const text2 = lastIndexOfResult >= 0 ? "." : ",";
      const parts = text.split(text2);
      if (parts.length > 2) {
        if (text2 === ".") {
          counter2++;
        } else {
          counter++;
        }
      } else if (parts[1].length === 3 && /^[+-]?[1-9]\d{0,2}$/.test(parts[0])) {
        counter3++;
      } else if (text2 === ".") {
        counter++;
      } else {
        counter2++;
      }
    }
    return {
      style: counter2 > counter ? "comma" : "dot",
      ambiguous: (counter === 0 && counter2 === 0 && counter3 > 0) || (counter > 0 && counter2 > 0),
    };
  }
  const headerless = (row) => {
    const validRow = row.filter((item) => String(item).trim() !== "");
    return (
      validRow.length > 0 &&
      validRow.every((item) => toNumber(item, "dot") !== null || toNumber(item, "comma") !== null)
    );
  };
  const normalizeExpression = (text) =>
    String(text)
      .replace(/^\ufeff/, "")
      .replace(/[\uff01-\uff5e]/g, (match) => String.fromCharCode(match.charCodeAt(0) - 65248))
      .replace(/\u3000/g, " ");
  function commaColumn(text) {
    const validParts = normalizeExpression(text)
      .split(/\r?\n/)
      .filter((part) => part.trim() !== "");
    if (validParts.some((validPart) => /[\t;"]/.test(validPart))) {
      return null;
    }
    const pattern = /^\s*[+-]?\d+,(\d+)\s*[^\d\s,.;][^\d,.;]{0,5}\s*$|^\s*[+-]?\d+,(\d+)\s*$/;
    let position = validParts.findIndex(
      (validPart) => /\d/.test(validPart) && (pattern.test(validPart) || /^\s*[+-]?\d+\s*$/.test(validPart)),
    );
    if (position < 0) {
      return null;
    }
    const part = validParts.slice(0, position);
    const positionPart = validParts.slice(position);
    const validPart = positionPart.filter((item) => item.includes(","));
    const kept = validPart.filter((item) => pattern.test(item));
    if (
      !kept.length ||
      (validPart.length - kept.length) * 2 > kept.length ||
      kept.length < positionPart.length * 0.5
    ) {
      return null;
    }
    const mapped = kept.map((item) => {
      const match = pattern.exec(item);
      return match[1] || match[2];
    });
    const numbers = kept.map((item) => parseInt(item, 10));
    const anyMatch = mapped.some((row) => row.length > 1 && row[0] === "0");
    const condition =
      numbers.length > 2 &&
      numbers.every((number, index) => index === 0 || number === numbers[index - 1] + 1);
    if (part.some((item) => item.includes(","))) {
      if (anyMatch && part.every((item) => !/,\S/.test(item))) {
        return "column";
      } else {
        return null;
      }
    } else if (condition && !anyMatch) {
      return "unsure";
    } else if (
      part.length ||
      anyMatch ||
      (mapped.length >= 5 && mapped[0].length > 1 && mapped.every((row) => row.length === mapped[0].length))
    ) {
      return "column";
    } else {
      return "unsure";
    }
  }
  const PYTHON_FUNCTIONS = {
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
  const MATH_FUNCTIONS = {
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
  const sumOf = (values) => values.reduce((total, value) => total + value, 0);
  const mean = (values) => sumOf(values) / values.length;
  function stdev(values) {
    if (values.length < 2) {
      return NaN;
    }
    const average = mean(values);
    return Math.sqrt(sumOf(values.map((value) => (value - average) ** 2)) / (values.length - 1));
  }
  function imr(values) {
    if (values.length < 2) {
      return null;
    }
    const magnitudes = values.slice(1).map((value, index) => Math.abs(value - values[index]));
    const mrBar = mean(magnitudes);
    const center = mean(values);
    const sigma = mrBar / 1.128;
    const ucl = center + sigma * 3;
    const lcl = center - sigma * 3;
    const mrUcl = mrBar * 3.267;
    const out = [];
    values.forEach((value, index) => {
      if (value > ucl || value < lcl) {
        out.push(index);
      }
    });
    const mrOut = [];
    magnitudes.forEach((magnitude, index) => {
      if (magnitude > mrUcl) {
        mrOut.push(index + 1);
      }
    });
    const run = [];
    let value2 = 0;
    let value = 0;
    values.forEach((amount, index) => {
      const signResult = Math.sign(amount - center);
      value = signResult !== 0 && signResult === value2 ? value + 1 : signResult !== 0 ? 1 : 0;
      value2 = signResult;
      if (value >= 8) {
        run.push(index);
      }
    });
    return {
      mr: magnitudes,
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
  function polyfit(x, y, degree) {
    if (x.length <= degree || new Set(x).size <= degree) {
      return null;
    }
    const center = mean(x);
    const stdevResult = stdev(x) || 1;
    const ratios = x.map((value) => (value - center) / stdevResult);
    const length = degree + 1;
    const values = (function (list2, list) {
      const listCount = list.length;
      const combineds = list2.map((row, index) => row.concat(list[index]));
      for (let index = 0; index < listCount; index++) {
        let index2 = index;
        for (let index3 = index + 1; index3 < listCount; index3++) {
          if (Math.abs(combineds[index3][index]) > Math.abs(combineds[index2][index])) {
            index2 = index3;
          }
        }
        if (Math.abs(combineds[index2][index]) < 1e-12) {
          return null;
        }
        [combineds[index], combineds[index2]] = [combineds[index2], combineds[index]];
        for (let index2 = 0; index2 < listCount; index2++) {
          if (index2 === index) {
            continue;
          }
          const ratio = combineds[index2][index] / combineds[index][index];
          for (let index3 = index; index3 <= listCount; index3++) {
            combineds[index2][index3] -= ratio * combineds[index][index3];
          }
        }
      }
      return combineds.map((combined, index) => combined[listCount] / combined[index]);
    })(
      Array.from(
        {
          length,
        },
        (item, index) =>
          Array.from(
            {
              length,
            },
            (item, position) => sumOf(ratios.map((ratio) => ratio ** (index + position))),
          ),
      ),
      Array.from(
        {
          length,
        },
        (item, index) => sumOf(ratios.map((ratio, position) => y[position] * ratio ** index)),
      ),
    );
    if (!values) {
      return null;
    }
    const coef = new Array(length).fill(0);
    values.forEach((amount, index) => {
      let value = 1;
      for (let index2 = 0; index2 <= index; index2++) {
        coef[index2] += (amount * value * (-center) ** (index - index2)) / stdevResult ** index;
        value = (value * (index - index2)) / (index2 + 1);
      }
    });
    const predict = (x) =>
      values.reduce((total, value, index) => total + value * ((x - center) / stdevResult) ** index, 0);
    const average = mean(y);
    const total = sumOf(y.map((value) => (value - average) ** 2));
    const powersTotal = sumOf(y.map((value, index) => (value - predict(x[index])) ** 2));
    return {
      coef,
      centered: values.map((value, index) => value / stdevResult ** index),
      center,
      offset: Math.abs(center) / stdevResult,
      predict,
      r2: total === 0 ? null : 1 - powersTotal / total,
    };
  }
  const toPython = (value) => JSON.stringify(value);
  const coreTools = {
    suggestFix: function (cell, style, median) {
      const text = String(cell ?? "").trim();
      if (text === "") {
        return null;
      }
      const pattern = style === "comma" ? /^[+-]?\d+\.(\d{1,2}|\d{4,})$/ : /^[+-]?\d+,(\d{1,2}|\d{4,})$/;
      if (!median && !pattern.test(text) && toNumber(text, style) !== null) {
        return null;
      }
      const failure = (messageEn, messageVi) => ({
        value: null,
        en: messageEn,
        vi: messageVi,
      });
      if (/^[<>≤≥]/.test(text)) {
        return failure(
          "below or above the measuring limit: decide how to treat it",
          "ngoài giới hạn đo: bạn quyết định cách xử lý",
        );
      }
      if (/^#|^(over|ovl|\+?ol|err(or)?|nan|null|n\/?a|-+)$/i.test(text)) {
        return failure(
          "no reading here: check the source file or measure again",
          "không có số đo: xem file gốc hoặc đo lại",
        );
      }
      if (/^\d{1,4}[-\/]\d{1,2}([-\/]\d{1,4})?$|^\d{1,2}[- ][A-Za-z]{3}/.test(text)) {
        return failure(
          "looks like Excel turned it into a date: check the source file",
          "có vẻ Excel đã đổi thành ngày: xem file gốc",
        );
      }
      const list = [];
      let cleanCellResult = cleanCell(text);
      const noteOnce = (value, amount, value2) => {
        if (value !== cleanCellResult) {
          cleanCellResult = value;
          list.push([amount, value2]);
        }
      };
      noteOnce(
        cleanCellResult.replace(/\s*\b(ok|ng|pass|fail)\s*$/i, ""),
        "remove OK/NG text",
        "bỏ chữ OK/NG",
      );
      noteOnce(cleanCellResult.replace(/[;:.,]+$/, ""), "remove trailing mark", "bỏ dấu thừa ở cuối");
      noteOnce(
        cleanCellResult.replace(/\s*([.,])\s*/g, "$1"),
        "remove space next to the separator",
        "bỏ khoảng trắng cạnh dấu",
      );
      noteOnce(cleanCellResult.replace(/([.,])[.,]*\1/g, "$1"), "remove doubled separator", "bỏ dấu bị lặp");
      if (/\d/.test(cleanCellResult) && /^[+-]?[\dOolI.,]+$/.test(cleanCellResult)) {
        noteOnce(
          cleanCellResult.replace(/[Oo]/g, "0").replace(/[lI]/g, "1"),
          "letter typed instead of a digit (O→0, l→1)",
          "gõ chữ thay số (O→0, l→1)",
        );
      }
      noteOnce(
        cleanCellResult.replace(/^\(([\d.,]+)\)$/, "-$1"),
        "brackets mean negative",
        "ngoặc đơn nghĩa là số âm",
      );
      noteOnce(
        cleanCellResult.replace(/^([+-]?[\d.,]*\d)\s*(mm|µm|um|cm|kg|g|N|MPa|V|A|°C)$/, "$1"),
        "remove unit: check it is the same unit as the column",
        "bỏ đơn vị: kiểm tra có cùng đơn vị với cột không",
      );
      if (median || pattern.test(cleanCellResult)) {
        noteOnce(
          style === "comma" ? cleanCellResult.replace(".", ",") : cleanCellResult.replace(",", "."),
          "use the decimal separator of the column",
          "đổi về dấu thập phân của cột",
        );
      }
      if (list.length && toNumber(cleanCellResult, style) !== null) {
        return {
          value: cleanCellResult,
          en: list.map((row) => row[0]).join("; "),
          vi: list.map((row) => row[1]).join("; "),
        };
      } else {
        return failure("cannot suggest a value", "không đề xuất được giá trị");
      }
    },
    strayThousands: function (cells, style) {
      const pattern2 = style === "comma" ? /^[+-]?\d{1,3},\d+$/ : /^[+-]?\d{1,3}\.\d+$/;
      const pattern = style === "comma" ? /^[+-]?[1-9]\d{0,2}\.\d{3}$/ : /^[+-]?[1-9]\d{0,2},\d{3}$/;
      const mapped = cells.map((cell) => String(cell ?? "").trim());
      mapped.filter(Boolean).length;
      const keptCount = mapped.filter((item) => pattern2.test(item)).length;
      if (keptCount < 3 || keptCount < mapped.filter((item) => pattern.test(item)).length * 3) {
        return [];
      } else {
        return mapped.map((item, index) => (pattern.test(item) ? index : -1)).filter((index) => index >= 0);
      }
    },
    fitCurve: function (x, y, model) {
      const modelCondition = model !== "exp";
      const condition = model !== "ln";
      if (
        x.length < 2 ||
        x.some((value, index) => (modelCondition && !(value > 0)) || (condition && !(y[index] > 0)))
      ) {
        return null;
      }
      const polyfitResult = polyfit(modelCondition ? x.map(Math.log) : x, condition ? y.map(Math.log) : y, 1);
      if (!polyfitResult) {
        return null;
      }
      const [part, value] = polyfitResult.coef;
      const exponential = condition ? Math.exp(part) : part;
      const predict =
        model === "exp"
          ? (amount) => exponential * Math.exp(value * amount)
          : model === "pow"
            ? (amount) => exponential * Math.pow(amount, value)
            : (amount) => exponential + value * Math.log(amount);
      const average = mean(y);
      const total = sumOf(y.map((value) => (value - average) ** 2));
      const powersTotal = sumOf(y.map((value, index) => (value - predict(x[index])) ** 2));
      return {
        a: exponential,
        b: value,
        predict,
        r2: total === 0 ? null : 1 - powersTotal / total,
      };
    },
    spectrum: function (samples, rate) {
      const sampleCount = samples.length;
      const lower = Math.floor(sampleCount / 2);
      const fRatio = [];
      const amp = [];
      const list = Array.from(
        {
          length: sampleCount,
        },
        (item, index) => Math.cos((Math.PI * 2 * index) / sampleCount),
      );
      const settingsList = Array.from(
        {
          length: sampleCount,
        },
        (item, index) => Math.sin((Math.PI * 2 * index) / sampleCount),
      );
      for (let step = 0; step <= lower; step++) {
        let total = 0;
        let value = 0;
        for (let index = 0; index < sampleCount; index++) {
          const remainder = (step * index) % sampleCount;
          total += samples[index] * list[remainder];
          value -= samples[index] * settingsList[remainder];
        }
        fRatio.push((step * rate) / sampleCount);
        amp.push((Math.hypot(total, value) / sampleCount) * (step === 0 || step * 2 === sampleCount ? 1 : 2));
      }
      return {
        f: fRatio,
        amp,
      };
    },
    mergeTables: function (left, right, options) {
      const keyOccurrences = (cells) => {
        const map = new Map();
        return cells.map((cell) => {
          const text = ((firstCell) => {
            const text = String(firstCell ?? "").trim();
            const number = toNumber(text, "dot");
            if (number === null) {
              return text;
            } else {
              return String(number);
            }
          })(cell[0]);
          const entry = map.get(text) || 0;
          map.set(text, entry + 1);
          return [text + "\0" + entry, cell];
        });
      };
      const map = new Map(keyOccurrences(left.rows));
      const map2 = new Map(keyOccurrences(right.rows));
      const items = [...map.keys()];
      let matched = 0;
      for (const key of map2.keys()) {
        if (map.has(key)) {
          matched++;
        } else {
          items.push(key);
        }
      }
      const keyToNumber = (key) => toNumber(key.split("\0")[0], "dot");
      if (items.every((item) => keyToNumber(item) !== null)) {
        items.sort((first, second) => keyToNumber(first) - keyToNumber(second));
      }
      const headCount = left.head.length;
      const length = right.head.length - 1;
      const mapped = items.map((item) => {
        const entry2 = map.get(item);
        const entry = map2.get(item);
        return Array.from(
          {
            length: headCount,
          },
          (item, index) => entry2?.[index] ?? (index === 0 ? entry[0] : ""),
        ).concat(
          Array.from(
            {
              length,
            },
            (item, index) => entry?.[index + 1] ?? "",
          ),
        );
      });
      return {
        table: [left.head.concat(right.head.slice(1).map((value) => `${value} (${options})`)), ...mapped],
        matched,
      };
    },
    movmean: function (values, window) {
      const lower = Math.floor(window / 2);
      const difference = Math.ceil(window / 2) - 1;
      return values.map((value, index) => {
        const validPart = values
          .slice(Math.max(0, index - lower), index + difference + 1)
          .filter((value) => value !== null);
        if (validPart.length) {
          return mean(validPart);
        } else {
          return null;
        }
      });
    },
    columnStyle: function (cells, allCells) {
      const detectDecimalResult = detectDecimal(cells);
      const hasClearDecimal = (cells) =>
        cells.some(
          (cell) => typeof cell == "string" && /[.,]/.test(cell) && !detectDecimal([cell]).ambiguous,
        );
      if (detectDecimalResult.ambiguous) {
        if (hasClearDecimal(cells)) {
          return detectDecimalResult;
        }
        const allCellsDetectDecimal = detectDecimal(allCells);
        return {
          style: allCellsDetectDecimal.style,
          ambiguous: !hasClearDecimal(allCells) || allCellsDetectDecimal.ambiguous,
        };
      }
      if (hasClearDecimal(cells)) {
        return detectDecimalResult;
      } else {
        return {
          style: detectDecimal(allCells).style,
          ambiguous: false,
        };
      }
    },
    parseLimit: function (text2, style) {
      const text = String(text2).trim();
      if (text === "") {
        return null;
      } else if (/^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(text) || (text.includes(".") && text.includes(","))) {
        return toNumber(text, style);
      } else {
        return toNumber(text.replace(",", "."), "dot");
      }
    },
    mixedMark: function (cell, style, median) {
      const text = String(cell ?? "").trim();
      if (!/^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(text)) {
        return null;
      }
      const number = toNumber(text, style);
      const number2 = toNumber(text, style === "comma" ? "dot" : "comma");
      const total = median.reduce(
        (total, value) => (value === null ? total : Math.max(total, Math.abs(value))),
        0,
      );
      if (number === null || number2 === null || Math.abs(number) <= Math.abs(number2) || !(total > 0)) {
        return null;
      } else if (Math.abs(number) > total * 50 && Math.abs(number2) <= total * 50) {
        if (style === "comma") {
          return text.replace(".", ",");
        } else {
          return text.replace(",", ".");
        }
      } else {
        return null;
      }
    },
    unitsOf: (cells) => [
      ...new Set(
        cells
          .map((cell) => {
            const match = UNIT_PATTERN.exec(String(cell));
            if (match) {
              return match[3] || match[4];
            } else if (/^\s*([+-]?[\d.,]+([eE][+-]?\d+)?)\s*$/.test(String(cell))) {
              return "";
            } else {
              return null;
            }
          })
          .filter((value) => value !== null),
      ),
    ],
    headerless,
    excelCell: function (cell, format) {
      if (cell instanceof Date) {
        const isoString = new Date(Math.round(cell.getTime() / 60000) * 60000).toISOString();
        if (isoString.slice(11, 16) === "00:00") {
          return isoString.slice(0, 10);
        } else {
          return isoString.slice(0, 16).replace("T", " ");
        }
      }
      if (typeof cell == "number" && /%\s*$/.test(format)) {
        return Number((cell * 100).toPrecision(12));
      } else {
        return typeof cell == "string" ? cell.normalize("NFC") : cell;
      }
    },
    pythonCode: function (spec) {
      if (spec.type === "extra") {
        return spec.code;
      }
      const items = ["import matplotlib.pyplot as plt", "import numpy as np", ""];
      if (spec.type === "func") {
        items.push(
          `x = np.linspace(${spec.lo}, ${spec.hi}, 1001)`,
          `y = ${spec.py} * np.ones_like(x)`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(x, y, color=${toPython(spec.color)})`,
        );
      } else if (spec.type === "pie") {
        items.push(
          `labels = ${toPython(spec.labels)}`,
          `counts = ${toPython(spec.counts)}`,
          "fig, ax = plt.subplots(figsize=(7, 7))",
          'ax.pie(counts, labels=labels, autopct="%1.1f%%")',
        );
      } else if (spec.type === "box") {
        items.push(`y = ${toPython(spec.y)}`, "fig, ax = plt.subplots(figsize=(9, 5))");
        if (spec.groups) {
          items.push(
            `groups = ${toPython(spec.groups)}`,
            "names = list(dict.fromkeys(groups))",
            "ax.boxplot([[v for v, g in zip(y, groups) if g == n] for n in names])",
            "ax.set_xticklabels(names)",
          );
        } else {
          items.push("ax.boxplot(y)");
        }
      } else if (spec.type === "surf") {
        items.push(
          `x = ${toPython(spec.x)}`,
          `y = ${toPython(spec.y)}`,
          `z = ${toPython(spec.z)}`,
          "fig = plt.figure(figsize=(9, 7))",
          'ax = fig.add_subplot(projection="3d")',
          'ax.plot_trisurf(x, y, z, cmap="Blues")',
          `ax.set_zlabel(${toPython(spec.zName)})`,
        );
      } else if (spec.type === "fft") {
        items.push(
          `v = np.array(${toPython(spec.signal)})`,
          "n = len(v)",
          "amp = np.abs(np.fft.rfft(v)) / n",
          "amp[1:(n + 1) // 2] *= 2",
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.plot(np.fft.rfftfreq(n, 1 / ${spec.fs}), amp, color=${toPython(spec.color)})`,
        );
      } else if (spec.type === "contour") {
        items.push(
          `x = ${toPython(spec.x)}`,
          `y = ${toPython(spec.y)}`,
          `z = ${toPython(spec.z)}`,
          "fig, ax = plt.subplots(figsize=(9, 6))",
          "filled = ax.tricontourf(x, y, z, levels=12)",
          'ax.clabel(ax.tricontour(x, y, z, levels=12, colors="black", linewidths=0.5))',
          `fig.colorbar(filled, label=${toPython(spec.zName)})`,
        );
      } else if (spec.type === "pareto") {
        items.push(
          `labels = ${toPython(spec.labels)}`,
          `counts = ${toPython(spec.counts)}`,
          `cum = ${toPython(spec.cum)}`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.bar(labels, counts, color=${toPython(spec.color)})`,
          "ax2 = ax.twinx()",
          'ax2.plot(labels, cum, "o-", color="tab:orange")',
          "ax2.set_ylim(0, 105)",
        );
      } else if (spec.type === "hist") {
        items.push(
          `y = ${toPython(spec.y)}`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
          `ax.hist(y, bins=${spec.bins ? toPython(spec.bins) : '"auto"'}, color=${toPython(spec.color)}, edgecolor="white")`,
          'ax.axvline(np.mean(y), color="black", ls="--")',
        );
        for (const item of [spec.lsl, spec.usl]) {
          if (item !== null) {
            items.push(`ax.axvline(${item}, color="red", ls="--")`);
          }
        }
      } else if (spec.type === "imr") {
        items.push(
          `y = np.array(${toPython(spec.y)})`,
          "mr = np.abs(np.diff(y))",
          "center, sigma = y.mean(), mr.mean() / 1.128",
          "fig, (ax, ax2) = plt.subplots(2, 1, figsize=(9, 7), sharex=True, height_ratios=[2, 1])",
          ...(spec.limits ? [`limits = ${toPython(spec.limits)}`] : []),
          `ax.plot(np.arange(1, len(y) + 1), y, "o-", color=${toPython(spec.color)})`,
          spec.limits
            ? 'for v, c, s in [(limits[0], "#404040", "-"), (limits[1], "#404040", "--"), (limits[2], "#404040", "--")]:'
            : 'for v, c, s in [(center, "#404040", "-"), (center + 3*sigma, "#404040", "--"), (center - 3*sigma, "#404040", "--")]:',
          "    ax.axhline(v, color=c, ls=s, lw=1)",
          'ax2.plot(np.arange(2, len(y) + 1), mr, "o-", color="gray")',
          spec.limits
            ? `ax2.axhline(${spec.limits[3]}, color="#404040", lw=1)`
            : 'ax2.axhline(mr.mean(), color="#404040", lw=1)',
          spec.limits
            ? `ax2.axhline(${spec.limits[4]}, color="#404040", ls="--", lw=1)`
            : 'ax2.axhline(3.267 * mr.mean(), color="#404040", ls="--", lw=1)',
          'ax2.set_ylabel("MR")',
        );
        if ((spec.flagged || []).length) {
          items.push(
            `ax.plot(${toPython(spec.flagged.map((value) => value + 1))}, y[${toPython(spec.flagged)}], "o", color="red")`,
          );
        }
      } else {
        items.push(
          `x = ${toPython(spec.x)}`,
          `y = ${toPython(spec.y)}`,
          "fig, ax = plt.subplots(figsize=(9, 5))",
        );
        const condition = spec.type === "bar" && (spec.series || []).length;
        const text = spec.name ? `, label=${toPython(spec.name)}` : "";
        if (condition) {
          const items2 = [
            {
              x: spec.x,
              y: spec.y,
              color: spec.color,
              name: spec.name || "",
            },
            ...spec.series,
          ];
          items.push(
            `cats = list(dict.fromkeys(${toPython(items2.flatMap((item) => item.x))}))`,
            `width = 0.8 / ${items2.length}`,
          );
          items2.forEach((item, index) =>
            items.push(
              `ax.bar([cats.index(v) - 0.4 + width * ${index + 0.5} for v in ${toPython(item.x)}], ${toPython(item.y)}, width, color=${toPython(item.color)}, label=${toPython(item.name)})`,
            ),
          );
          items.push("ax.set_xticks(range(len(cats)))", "ax.set_xticklabels(cats)");
        } else if (spec.type === "bar") {
          items.push(`ax.bar(x, y, color=${toPython(spec.color)})`);
        } else {
          items.push(
            `ax.plot(x, y, ${spec.type === "line" ? '"o-"' : '"o"'}, color=${toPython(spec.color)}${text})`,
          );
        }
        (condition ? [] : spec.series || []).forEach((item) =>
          items.push(
            spec.type === "bar"
              ? `ax.bar(${toPython(item.x)}, ${toPython(item.y)}, color=${toPython(item.color)}, alpha=0.6, label=${toPython(item.name)})`
              : `ax.plot(${toPython(item.x)}, ${toPython(item.y)}, ${spec.type === "line" ? '"o-"' : '"o"'}, color=${toPython(item.color)}, label=${toPython(item.name)})`,
          ),
        );
        if (!!spec.adv && (spec.type === "line" || spec.type === "scatter")) {
          items.push("data_lines = list(ax.get_lines())");
        }
        if ((spec.series || []).length) {
          items.push("ax.legend()");
        }
        if (spec.err) {
          items.push(
            `ax.errorbar(x, y, yerr=[${spec.err.map((value) => (value === null ? "np.nan" : value)).join(", ")}], fmt="none", capsize=3, color="black")`,
          );
        }
        if (typeof spec.degree == "string") {
          const text = spec.degree === "exp" ? "np.array(x)" : "np.log(x)";
          const text2 = spec.degree === "ln" ? "np.array(y)" : "np.log(y)";
          const setting = {
            exp: "np.exp(q) * np.exp(p * gx)",
            pow: "np.exp(q) * gx ** p",
            ln: "q + p * np.log(gx)",
          }[spec.degree];
          items.push(
            `p, q = np.polyfit(${text}, ${text2}, 1)`,
            "gx = np.linspace(min(x), max(x), 200)",
            `ax.plot(gx, ${setting}, color="red")`,
          );
        } else if (spec.degree) {
          items.push(
            `coef = np.polyfit(x, y, ${spec.degree})`,
            "gx = np.linspace(min(x), max(x), 200)",
            'ax.plot(gx, np.polyval(coef, gx), color="red")',
          );
        }
      }
      const adv = spec.adv;
      if (adv) {
        if (spec.type === "line" || spec.type === "scatter") {
          const setting =
            {
              auto: "",
              line: ', marker="", ls="-"',
              marker: ', ls="", marker="o"',
              dash: ', ls="--"',
              step: ', ls="-", drawstyle="steps-post"',
            }[adv.style] || "";
          items.push(`for ln in data_lines: ln.set(linewidth=${adv.width}${setting})`);
          if (adv.movmean > 1) {
            items.push(
              `k = ${adv.movmean}`,
              'ax.plot(x, [np.mean(y[max(0, i - k // 2):i + (k + 1) // 2]) for i in range(len(y))], color="black", label=f"movmean {k}")',
              "ax.legend()",
            );
          }
          const series = spec.series || [];
          if (series.length && adv.mode === "right") {
            items.push("axr = ax.twinx()", `for ln in ax.get_lines()[1:${series.length + 1}]: ln.remove()`);
            series.forEach((series) =>
              items.push(
                `axr.plot(${toPython(series.x)}, ${toPython(series.y)}, "o-", color=${toPython(series.color)}, label=${toPython(series.name)})`,
              ),
            );
            items.push('axr.legend(loc="upper right")');
          }
          if (series.length && adv.mode === "stack") {
            const items2 = [
              {
                x: spec.x,
                y: spec.y,
                color: spec.color,
                name: spec.name || spec.yLabel,
              },
              ...series,
            ];
            items.push(
              "plt.close(fig)",
              `fig, axes = plt.subplots(${items2.length}, 1, sharex=True, figsize=(9, ${items2.length * 3}))`,
            );
            items2.forEach((item, index) =>
              items.push(
                `axes[${index}].plot(${toPython(item.x)}, ${toPython(item.y)}, "o-", color=${toPython(item.color)})`,
                `axes[${index}].set_ylabel(${toPython(item.name)})`,
              ),
            );
            items.push(
              "ax = axes[0]",
              `for a in axes:\n    for ln in a.get_lines(): ln.set(linewidth=${adv.width}${setting})`,
            );
            if (adv.movmean > 1) {
              items.push(
                `ax.plot(x, [np.mean(y[max(0, i - ${adv.movmean} // 2):i + (${adv.movmean} + 1) // 2]) for i in range(len(y))], color="black", label="movmean ${adv.movmean}")`,
                "ax.legend()",
              );
            }
            if (typeof spec.degree == "number" && spec.degree) {
              items.push(
                `ax.plot(np.linspace(min(x), max(x), 200), np.polyval(np.polyfit(x, y, ${spec.degree}), np.linspace(min(x), max(x), 200)), color="red")`,
              );
            }
          }
        }
        if (adv.xmin !== null || adv.xmax !== null) {
          items.push(
            `ax.set_xlim(${adv.xmin === null ? "None" : adv.xmin}, ${adv.xmax === null ? "None" : adv.xmax})`,
          );
        }
        if (adv.ymin !== null || adv.ymax !== null) {
          items.push(
            `ax.set_ylim(${adv.ymin === null ? "None" : adv.ymin}, ${adv.ymax === null ? "None" : adv.ymax})`,
          );
        }
        adv.href.forEach((value) => items.push(`ax.axhline(${value}, color="gray", ls=":")`));
        adv.vref.forEach((value) => items.push(`ax.axvline(${value}, color="gray", ls=":")`));
        if (adv.imgW !== 1200 || adv.imgH !== 750) {
          items.push(`fig.set_size_inches(${adv.imgW / 96}, ${adv.imgH / 96})`);
        }
      }
      (spec.notes || []).forEach((note) =>
        items.push(
          `ax.annotate(${toPython(note.text)}, (${typeof note.x === "string" ? toPython(note.x) : note.x}, ${note.y}), xytext=(20, 25), textcoords="offset points", arrowprops={"arrowstyle": "->"})`,
        ),
      );
      if (spec.logx) {
        items.push('ax.set_xscale("log")');
      }
      if (spec.logy) {
        items.push('ax.set_yscale("log")');
      }
      if (spec.type === "pie") {
        items.push(`ax.set_title(${toPython(spec.title)})`, "plt.tight_layout()", "plt.show()");
        return items.join("\n");
      } else {
        items.push(
          `ax.set_title(${toPython(spec.title)})`,
          `ax.set_ylabel(${toPython(spec.yLabel)})`,
          spec.type === "imr"
            ? `ax2.set_xlabel(${toPython(spec.xLabel)})`
            : `ax.set_xlabel(${toPython(spec.xLabel)})`,
          "plt.tight_layout()",
          "plt.show()",
        );
        return items.join("\n");
      }
    },
    headerIndex: function (rows) {
      const filledCount = (row) => row.filter((item) => String(item).trim() !== "").length;
      if (!rows.some((row) => filledCount(row) >= 2)) {
        return 0;
      }
      let position = rows.slice(0, 100).findIndex((item) => filledCount(item) >= 2);
      if (position < 0 || rows.slice(0, position).filter((item) => headerless(item)).length >= 2) {
        return 0;
      }
      const isTextRow = (row) =>
        row.every(
          (item) =>
            String(item).trim() === "" ||
            (toNumber(item, "dot") === null && toNumber(item, "comma") === null),
        );
      for (let index = position + 1; index < rows.length && index < 100; index++) {
        if (filledCount(rows[index]) > filledCount(rows[position]) && isTextRow(rows[index])) {
          position = index;
        } else if (!isTextRow(rows[index])) {
          break;
        }
      }
      const isNumeric = (cell) => {
        const text = String(cell ?? "").trim();
        return text !== "" && (toNumber(text, "dot") !== null || toNumber(text, "comma") !== null);
      };
      const isDataCell = (cell) =>
        isNumeric(cell) || /^\d{1,4}[-/.:]\d{1,2}([-/.:]\d{1,4})?([ T].*)?$/.test(String(cell ?? "").trim());
      const isMissingMark = (cell) =>
        /^(n\/?a|nan|null|none|-+|\?+|lỗi|loi|err(or)?|ng|ok)$/i.test(String(cell ?? "").trim());
      for (
        let index = position + 1;
        index < rows.length - 2 &&
        index < 100 &&
        !isDataCell(rows[index - 1][0]) &&
        !isDataCell(rows[index][0]);
        index++
      ) {
        const part = rows.slice(index + 1, index + 4);
        const row = rows[index];
        if (
          !(filledCount(row) < 2) &&
          !(filledCount(row) < filledCount(rows[position])) &&
          !!isTextRow(row) &&
          !row.some(isMissingMark) &&
          part.every((row) => isDataCell(row[0])) &&
          row.some(
            (item, index) =>
              index > 0 && String(item).trim() !== "" && part.every((row) => isNumeric(row[index])),
          )
        ) {
          return index;
        }
      }
      if (position > 0) {
        return position;
      } else {
        return 0;
      }
    },
    compileExpr: function (source, columnCount) {
      const text = String(source)
        .replace(/^\s*y\s*=/i, "")
        .replace(/,/g, ".")
        .toLowerCase();
      if (text.length > 200) {
        return null;
      }
      const match = text.match(/c\d+|\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[a-z]+|\S/g) || [];
      let counter = 0;
      const makeNode = (evaluate, python) => ({
        f: evaluate,
        py: python,
      });
      const combine = (left, operator, right) =>
        makeNode(
          operator === "+"
            ? (value) => left.f(value) + right.f(value)
            : operator === "-"
              ? (value) => left.f(value) - right.f(value)
              : operator === "*"
                ? (value) => left.f(value) * right.f(value)
                : operator === "/"
                  ? (value) => left.f(value) / right.f(value)
                  : (value) => Math.pow(left.f(value), right.f(value)),
          `(${left.py} ${operator === "^" ? "**" : operator} ${right.py})`,
        );
      const failSyntax = () => {
        throw new Error("syntax");
      };
      function parsePower() {
        const value = (function () {
          const matchEntry = match[counter++];
          if (matchEntry === undefined) {
            failSyntax();
          }
          if (/^[\d.]/.test(matchEntry)) {
            const number = Number(matchEntry);
            if (!Number.isFinite(number)) {
              failSyntax();
            }
            return makeNode(() => number, String(number));
          }
          if (columnCount && /^c\d+$/.test(matchEntry)) {
            const difference = Number(matchEntry.slice(1)) - 1;
            if (difference < 0 || difference >= columnCount) {
              failSyntax();
            }
            return makeNode(
              (values) => (values[difference] === null ? NaN : values[difference]),
              `c[${difference}]`,
            );
          }
          if (matchEntry === "x" && !columnCount) {
            return makeNode((value) => value, "x");
          }
          if (matchEntry === "pi") {
            return makeNode(() => Math.PI, "np.pi");
          }
          if (matchEntry === "e") {
            return makeNode(() => Math.E, "np.e");
          }
          if (matchEntry === "(") {
            const sum = parseSum();
            if (match[counter++] !== ")") {
              failSyntax();
            }
            return sum;
          }
          if (Object.prototype.hasOwnProperty.call(PYTHON_FUNCTIONS, matchEntry)) {
            if (match[counter++] !== "(") {
              failSyntax();
            }
            const sum = parseSum();
            if (match[counter++] !== ")") {
              failSyntax();
            }
            return makeNode(
              (value) => MATH_FUNCTIONS[matchEntry](sum.f(value)),
              `${PYTHON_FUNCTIONS[matchEntry]}(${sum.py})`,
            );
          }
          return failSyntax();
        })();
        if (match[counter] !== "^") {
          return value;
        } else {
          counter++;
          return combine(value, "^", parseUnary());
        }
      }
      function parseUnary() {
        if (match[counter] === "-") {
          counter++;
          const unary = parseUnary();
          return makeNode((value) => -unary.f(value), `(-${unary.py})`);
        }
        if (match[counter] === "+") {
          counter++;
          return parseUnary();
        } else {
          return parsePower();
        }
      }
      function parseProduct() {
        let unary = parseUnary();
        while (true) {
          const matchEntry = match[counter];
          if (matchEntry === "*" || matchEntry === "/") {
            counter++;
            unary = combine(unary, matchEntry, parseUnary());
          } else {
            if (matchEntry === undefined || !/^([a-z]|\()/.test(matchEntry)) {
              return unary;
            }
            unary = combine(unary, "*", parsePower());
          }
        }
      }
      function parseSum() {
        let product = parseProduct();
        while (match[counter] === "+" || match[counter] === "-") {
          const matchEntry = match[counter++];
          product = combine(product, matchEntry, parseProduct());
        }
        return product;
      }
      try {
        const sum = parseSum();
        if (counter === match.length) {
          return sum;
        } else {
          return null;
        }
      } catch (error) {
        return null;
      }
    },
    toNumber,
    detectDecimal,
    parseDelimited: function (rawSource) {
      /* one code for each letter: a name typed as base letter and accent equals the same name from Excel */
      const source = String(rawSource).normalize("NFC");
      const normalizeExpressionResult = normalizeExpression(source);
      const mapped = normalizeExpressionResult
        .split(/\r?\n/)
        .filter((part) => part.trim() !== "")
        .map((validPart) => validPart.replace(/"[^"]*"/g, ""));
      let part = mapped.slice(0, 20);
      const rowsWithRule = (value) => part.filter((item) => item.includes(value)).length;
      if (!["\t", ";", ","].some(rowsWithRule)) {
        part = mapped.slice(-20);
      }
      const match =
        commaColumn(source) === "column"
          ? null
          : ["\t", ";", ","].find(
              (item) => rowsWithRule(item) * 2 >= part.length && rowsWithRule(item) > 0,
            ) || ["\t", ";", ","].sort((first, second) => rowsWithRule(second) - rowsWithRule(first))[0];
      const list2 = [];
      let list = [];
      let text = "";
      let flag = false;
      for (let index = 0; index < normalizeExpressionResult.length; index++) {
        const normalizeExpressionEntry = normalizeExpressionResult[index];
        if (flag) {
          if (normalizeExpressionEntry === '"') {
            if (normalizeExpressionResult[index + 1] === '"') {
              text += '"';
              index++;
            } else {
              flag = false;
            }
          } else {
            text += normalizeExpressionEntry;
          }
        } else if (normalizeExpressionEntry === '"' && text === "") {
          flag = true;
        } else if (normalizeExpressionEntry === match) {
          list.push(text);
          text = "";
        } else if (normalizeExpressionEntry === "\n" || normalizeExpressionEntry === "\r") {
          if (normalizeExpressionEntry === "\r" && normalizeExpressionResult[index + 1] === "\n") {
            index++;
          }
          list.push(text);
          list2.push(list);
          list = [];
          text = "";
        } else {
          text += normalizeExpressionEntry;
        }
      }
      if (text !== "" || list.length) {
        list.push(text);
        list2.push(list);
      }
      return list2.filter((row) => row.some((item) => String(item).trim() !== ""));
    },
    commaColumn,
    mean,
    stdev,
    min: (values) => values.reduce((total, value) => (value < total ? value : total), Infinity),
    max: (values) => values.reduce((total, value) => (value > total ? value : total), -Infinity),
    imr,
    capability: function (values, lsl, usl) {
      const chartLimits = imr(values);
      if (!chartLimits || (lsl === null && usl === null)) {
        return null;
      }
      if (lsl !== null && usl !== null && lsl >= usl) {
        return null;
      }
      const center = chartLimits.center;
      const sigmaOverall = stdev(values);
      const capabilityFor = (deviation) => {
        if (!(deviation > 0)) {
          return {
            both: null,
            k: null,
          };
        }
        const list = [];
        if (usl !== null) {
          list.push((usl - center) / (deviation * 3));
        }
        if (lsl !== null) {
          list.push((center - lsl) / (deviation * 3));
        }
        return {
          both: lsl !== null && usl !== null ? (usl - lsl) / (deviation * 6) : null,
          k: Math.min(...list),
        };
      };
      const capabilityForResult = capabilityFor(chartLimits.sigma);
      const capabilityForResult2 = capabilityFor(sigmaOverall);
      return {
        n: values.length,
        mean: center,
        sigmaWithin: chartLimits.sigma,
        sigmaOverall,
        cp: capabilityForResult.both,
        cpk: capabilityForResult.k,
        pp: capabilityForResult2.both,
        ppk: capabilityForResult2.k,
      };
    },
    polyfit,
    pareto: function (labels, amounts) {
      const map = new Map();
      labels.forEach((label, index) => {
        const amount = amounts ? amounts[index] : 1;
        if (label !== "" && label != null && amount !== null) {
          map.set(String(label), (map.get(String(label)) || 0) + amount);
        }
      });
      const sortedItems = [...map.entries()].sort((first, second) => second[1] - first[1]);
      const total = sumOf(sortedItems.map((sortedItem) => sortedItem[1]));
      if (!(total > 0) || sortedItems.some((sortedItem) => sortedItem[1] < 0)) {
        return null;
      }
      let total2 = 0;
      return {
        labels: sortedItems.map((sortedItem) => sortedItem[0]),
        counts: sortedItems.map((sortedItem) => sortedItem[1]),
        cumPct: sortedItems.map((sortedItem) => ((total2 += sortedItem[1]) / total) * 100),
      };
    },
    quartileBox,
  };
  if (typeof module != "undefined" && module.exports) {
    module.exports = coreTools;
  } else {
    self.Core = coreTools;
  }
})(typeof self != "undefined" ? self : this);
