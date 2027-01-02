/* One-page report: machine release. Also holds the shared report layout (Extra.sheetKit). */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Spc = window.Spc;
  const Core = window.Core;
  const { col, num, text, sel } = Extra;
  const INK = "#1C1C1C";
  const color = "#666666";
  const LINE = "#E6E6E6";
  const NAVY = "#404040";
  const BLUE = "#2F6CB6";
  const TEAL = "#12687A";
  const GREY = "#8F8F8F";
  const GOOD_COLOR = "#15803D";
  const BAD = "#CF272D";
  const WARN = "#A84100";
  /* narrowest width at which a one-page report is drawn, in px */
  const SHEET_WIDTH = 900;
  const sum = (values) => values.reduce((total, value) => total + value, 0);
  const mean = (values) => Linear.moments(values).mean;
  const deviationOf = (values) => {
    const average = mean(values);
    return Math.sqrt(sum(values.map((value) => (value - average) ** 2)) / (values.length - 1));
  };
  const two = (value) => (value != null && Number.isFinite(value) ? value.toFixed(2) : "—");
  const formatBelowLimit = (key, requiredCmk) =>
    Number.isFinite(key) && requiredCmk && key < requiredCmk && Number(key.toFixed(2)) >= requiredCmk
      ? (Math.floor(key * 1000) / 1000).toFixed(3)
      : two(key);
  const places = (values) =>
    Math.min(
      8,
      Math.max(
        0,
        ...values.slice(0, 400).map((item) => {
          const text = String(item);
          if (text.includes("e-")) {
            return 8;
          } else {
            return (text.split(".")[1] || "").length;
          }
        }),
      ),
    );
  const pText = (pValue) =>
    pValue != null && Number.isFinite(pValue) ? (pValue < 0.001 ? "< 0.001" : pValue.toFixed(3)) : "—";
  const rgba = (color, opacity) =>
    `rgba(${[1, 3, 5].map((item) => parseInt(color.slice(item, item + 2), 16)).join(",")},${opacity})`;
  const wrap = (text, limit) => {
    const items = [""];
    String(text)
      .split(" ")
      .forEach((part) => {
        if (items[items.length - 1].length + part.length + 1 > limit && items[items.length - 1]) {
          items.push(part);
        } else {
          items[items.length - 1] += (items[items.length - 1] ? " " : "") + part;
        }
      });
    return items;
  };
  function sheet(context, height) {
    const shapes = [];
    const annotations = [];
    const traces = [];
    const result = {};
    const exceedance = (top) => 1 - top / height;
    let counter = 0;
    const settings = {
      H: height,
      traces,
      rect(left, right, top, bottom, fill, border, width) {
        shapes.push({
          type: "rect",
          xref: "paper",
          yref: "paper",
          x0: left,
          x1: right,
          y0: exceedance(bottom),
          y1: exceedance(top),
          fillcolor: fill || "rgba(0,0,0,0)",
          line: {
            color: border || "rgba(0,0,0,0)",
            width: border ? width || 1 : 0,
          },
          layer: "below",
        });
      },
      rule(left, right, top, color, width) {
        shapes.push({
          type: "line",
          xref: "paper",
          yref: "paper",
          x0: left,
          x1: right,
          y0: exceedance(top),
          y1: exceedance(top),
          line: {
            color: color || LINE,
            width: width || 1,
          },
          layer: "below",
        });
      },
      say(left, top, text, style = {}) {
        annotations.push({
          xref: "paper",
          yref: "paper",
          x: left,
          y: exceedance(top),
          xanchor: style.at || "left",
          yanchor: style.v || "middle",
          align: style.at || "left",
          showarrow: false,
          text: context.safe(String(text)).replace(/\n/g, "<br>"),
          font: {
            size: Math.max(12, style.size || 13),
            color: style.color || INK,
            weight: style.bold ? 700 : 400,
          },
          borderpad: 0,
        });
      },
      axis(left, right, top, bottom, xOptions = {}, yOptions = {}) {
        const text = ++counter === 1 ? "" : String(counter);
        const settings = {
          automargin: false,
          showline: true,
          mirror: false,
          linecolor: "#8F8F8F",
          linewidth: 1,
          ticks: "",
          gridcolor: "#E6E6E6",
          zeroline: false,
          tickfont: {
            size: 12,
            color: "#545454",
          },
          separatethousands: false,
          exponentformat: "none",
        };
        result["xaxis" + text] = Object.assign(
          {},
          settings,
          {
            domain: [left, right],
            anchor: "y" + text,
            showgrid: false,
          },
          xOptions,
        );
        result["yaxis" + text] = Object.assign(
          {},
          settings,
          {
            domain: [exceedance(bottom), exceedance(top)],
            anchor: "x" + text,
          },
          yOptions,
        );
        return {
          x: "x" + text,
          y: "y" + text,
        };
      },
      put(popup, anchor) {
        traces.push(
          Object.assign(
            {
              meta: "sheet",
              xaxis: popup.x,
              yaxis: popup.y,
              showlegend: false,
            },
            anchor,
          ),
        );
      },
      seg(axes, x0, x1, y0, y1, color, options = {}) {
        shapes.push({
          type: "line",
          xref: options.px ? axes.x + " domain" : axes.x,
          yref: options.py ? axes.y + " domain" : axes.y,
          x0,
          x1,
          y0,
          y1,
          line: {
            color,
            width: options.width || 1.5,
            dash: options.dash || "solid",
          },
          layer: options.above || (options.dash && options.dash !== "solid") ? "above" : "below",
        });
      },
      area(axes, x0, x1, y0, y1, fillcolor, options = {}) {
        shapes.push({
          type: "rect",
          xref: options.px ? axes.x + " domain" : axes.x,
          yref: options.py ? axes.y + " domain" : axes.y,
          x0,
          x1,
          y0,
          y1,
          fillcolor,
          line: {
            width: 0,
          },
          layer: "below",
        });
      },
      mark(axes, x, y, text, options = {}) {
        annotations.push(
          Object.assign(
            {
              xref: options.px ? axes.x + " domain" : axes.x,
              yref: options.py ? axes.y + " domain" : axes.y,
              x,
              y,
              text: context.safe(text),
              showarrow: false,
              xanchor: options.at || "center",
              yanchor: options.v || "middle",
              xshift: options.dx || 0,
              yshift: options.dy || 0,
              font: {
                size: Math.max(12, options.size || 12),
                color: options.color || INK,
                weight: options.bold === false ? 400 : 700,
              },
              bgcolor: options.bg || "rgba(0,0,0,0)",
              borderpad: 1,
            },
            options.arrow
              ? {
                  showarrow: true,
                  ax: options.arrow[0],
                  ay: options.arrow[1],
                  arrowhead: 2,
                  arrowsize: 0.9,
                  arrowwidth: 1.2,
                  arrowcolor: options.color || INK,
                }
              : {},
          ),
        );
      },
      header(title, subtitle, verdict, status) {
        settings.rect(0, 1, 0, 62, "#ffffff");
        settings.rule(0, 1, 62, "#CFCFCF");
        settings.say(0.018, 23, title, {
          size: 20,
          bold: true,
        });
        settings.say(0.018, 46, subtitle, {
          size: 12,
          color,
        });
        const goodColor =
          verdict.level === "ok"
            ? GOOD_COLOR
            : verdict.level === "warn"
              ? WARN
              : verdict.level === "none"
                ? "#545454"
                : BAD;
        const left = Math.min(0.76, 0.985 - (verdict.text.length * 9 + 24) / SHEET_WIDTH);
        settings.rect(left, 0.985, 12, 50, goodColor);
        settings.say((left + 0.985) / 2, 31, verdict.text, {
          size: Math.min(15, Math.floor(330 / verdict.text.length)),
          bold: true,
          color: "#ffffff",
          at: "center",
        });
        settings.rect(0.016, 0.984, 72, 72 + Math.ceil(status.length / 4) * 38, "#F5F5F5", LINE);
        status.forEach(([part2, part], index) => {
          const total = 0.026 + (index % 4) * 0.242;
          const total2 = 72 + Math.floor(index / 4) * 38;
          settings.say(total, total2 + 11, part2, {
            size: 10,
            color,
          });
          settings.say(total, total2 + 27, part || "…………………", {
            size: 12,
            bold: Boolean(part),
            color: part ? INK : "#CFCFCF",
          });
        });
        return 72 + Math.ceil(status.length / 4) * 38 + 12;
      },
      tiles(top, items, columns = items.length) {
        /* text of 12 px must fit: too many tiles for the width go on two rows */
        const longest = Math.max(
          ...items.map(([part, , part3]) => Math.max(String(part).length, String(part3 || "").length)),
        );
        if (columns > 3 && (0.968 / columns - 0.022) * SHEET_WIDTH < longest * 6.4) {
          const half = Math.ceil(items.length / 2);
          return settings.tiles(settings.tiles(top, items.slice(0, half), half), items.slice(half), half);
        }
        const ratio = (0.968 - (columns - 1) * 0.012) / columns;
        items.forEach(([part, part2, part3, value], index) => {
          const total = 0.016 + index * (ratio + 0.012);
          const goodColor =
            value === "ok" ? GOOD_COLOR : value === "bad" ? BAD : value === "warn" ? WARN : NAVY;
          settings.rect(
            total,
            total + ratio,
            top,
            top + 70,
            value === "bad"
              ? "#FFF2F0"
              : value === "ok"
                ? "#F0FBF3"
                : value === "warn"
                  ? "#FFFDEB"
                  : "#F5F5F5",
            LINE,
          );
          settings.say(total + 0.01, top + 13, part, {
            size: 11,
            color,
          });
          settings.say(total + 0.01, top + 36, part2, {
            size: 21,
            bold: true,
            color: goodColor,
          });
          settings.say(total + 0.01, top + 59, part3 || "", {
            size: 10.5,
            color,
          });
        });
        return top + 82;
      },
      panel(tab, amount, value, value3, value4, value2) {
        settings.rect(tab, amount, value, value3, "#ffffff", LINE);
        settings.say(tab + 0.01, value + 14, value4, {
          size: 12.5,
          bold: true,
          color: NAVY,
        });
        if (value2 && (amount - tab) * SHEET_WIDTH > value4.length * 7.4 + value2.length * 6.4 + 24) {
          settings.say(amount - 0.01, value + 14, value2, {
            size: 11,
            color,
            at: "right",
          });
        }
      },
      table: (top, columns, rows, rowHeight = 24, left = 0.016, right = 0.984) => {
        settings.rect(left, right, top, top + 24, LINE);
        columns.forEach(([part, part2, part3]) =>
          settings.say(part2, top + 12, part, {
            size: 11,
            bold: true,
            at: part3,
          }),
        );
        rows.forEach((row, index) => {
          const total = top + 24 + index * rowHeight;
          settings.rect(left, right, total, total + rowHeight, index % 2 ? "#F5F5F5" : "#ffffff");
          settings.rule(left, right, total + rowHeight);
          row.forEach((value, index) => {
            if (value == null) {
              return;
            }
            const [part, color, bold] = Array.isArray(value) ? value : [value];
            settings.say(columns[index][1], total + rowHeight / 2, part, {
              size: 12,
              color,
              bold,
              at: columns[index][2],
            });
          });
        });
        return top + 24 + rows.length * rowHeight + 12;
      },
      actions(top, title, items, status) {
        const lines = items.flatMap((item, index) =>
          wrap(item, 128).map((value, position) => (position ? "     " : `${index + 1}.  `) + value),
        );
        const total = 30 + lines.length * 17 + 6;
        const goodColor =
          status === "ok" ? GOOD_COLOR : status === "warn" ? WARN : status === "none" ? NAVY : BAD;
        settings.rect(
          0.016,
          0.984,
          top,
          top + total,
          status === "ok"
            ? "#F0FBF3"
            : status === "warn"
              ? "#FFFDEB"
              : status === "none"
                ? "#F5F5F5"
                : "#FFF2F0",
          LINE,
        );
        settings.say(0.026, top + 16, title, {
          size: 13,
          bold: true,
          color: goodColor,
        });
        lines.forEach((text, index) =>
          settings.say(0.026, top + 38 + index * 17, text.replace(/ {2}/g, "\xA0\xA0"), {
            size: 12,
          }),
        );
        return top + total + 12;
      },
      sign(top, names) {
        const ratio = 0.968 / names.length;
        names.forEach((name, index) => {
          const total = 0.016 + index * ratio;
          settings.rect(total, total + ratio, top, top + 46, "#ffffff", LINE);
          settings.say(total + 0.01, top + 11, name, {
            size: 10.5,
            color,
          });
        });
        return top + 54;
      },
      done(height2, title, options) {
        const ratio = height / height2;
        const combinedConfidence = (value) => 1 - (1 - value) * ratio;
        shapes.forEach((shape) => {
          if (shape.yref === "paper") {
            shape.y0 = combinedConfidence(shape.y0);
            shape.y1 = combinedConfidence(shape.y1);
          }
        });
        annotations.forEach((annotation) => {
          if (annotation.yref === "paper") {
            annotation.y = combinedConfidence(annotation.y);
          }
        });
        Object.keys(result).forEach((key) => {
          if (key.startsWith("yaxis")) {
            result[key].domain = result[key].domain.map((item) =>
              Math.min(1, Math.max(0, combinedConfidence(item))),
            );
          }
        });
        if (!counter) {
          result.xaxis = {
            visible: false,
          };
          result.yaxis = {
            visible: false,
          };
        }
        return {
          traces,
          title,
          legend: false,
          sheet: true,
          layout: Object.assign(
            {
              height: Math.round(height2),
              meta: "report",
              margin: {
                t: 0,
                r: 0,
                b: 0,
                l: 0,
                pad: 0,
              },
              showlegend: false,
              bargap: 0.04,
              barmode: "overlay",
              shapes,
              annotations,
              font: {
                size: 12,
                color: INK,
              },
            },
            result,
          ),
          py: options,
        };
      },
    };
    return settings;
  }
  const HEAD = [
    text("part", "Part / product (shown on the report)", "Chi tiết / sản phẩm (in trên báo cáo)", ""),
    text("mc", "Machine / line", "Máy / dây chuyền", ""),
    text("gauge", "Measuring device", "Thiết bị đo", ""),
    text("who", "Prepared by", "Người lập", ""),
  ];
  const LANG = sel("rl", "Report language", "Ngôn ngữ trên báo cáo", [
    ["auto", "Same as the app (Vietnamese when bilingual)", "Theo app (song ngữ thì dùng tiếng Việt)"],
    ["vi", "Vietnamese", "Tiếng Việt"],
    ["en", "English", "Tiếng Anh"],
  ]);
  const speak = (context) => {
    const language = context.v.rl === "auto" || !context.v.rl ? context.language : context.v.rl;
    return (english, vietnamese) => SPCLanguage.one(language, english, vietnamese);
  };
  const today = () => {
    const date = new Date();
    const twoDigits = (value) => String(value).padStart(2, "0");
    /* 02/01 is the first of February for some readers; year first is what Japan, China and Korea write */
    if (SPCLanguage.now() in SPCLanguage.ADDED) {
      return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
    }
    return `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}/${date.getFullYear()}`;
  };
  const limits = (context) => {
    const lsl = context.n("lsl") ?? null;
    const usl = context.n("usl") ?? null;
    const isInvalidNumber = (value) => value !== null && !Number.isFinite(value);
    if (isInvalidNumber(lsl) || isInvalidNumber(usl)) {
      context.fail("LSL / USL must be numbers.", "LSL / USL phải là số.");
    }
    if (lsl === null && usl === null) {
      context.fail("Enter LSL and/or USL.", "Hãy nhập LSL và/hoặc USL.");
    }
    if (lsl !== null && usl !== null && lsl >= usl) {
      context.fail("LSL must be below USL.", "LSL phải nhỏ hơn USL.");
    }
    return {
      lsl,
      usl,
      tl: String(context.v.lsl ?? "").trim(),
      tu: String(context.v.usl ?? "").trim(),
    };
  };
  const gauge = (context) => {
    const text = String(context.v.cgk ?? "").trim();
    const cgk = text ? context.n("cgk") : null;
    if (text && !Number.isFinite(cgk)) {
      context.fail("Cgk must be a number.", "Cgk phải là số.");
    }
    return {
      k: cgk,
      bad: cgk !== null && cgk < 1.33,
      show: (topic) => [topic, cgk === null ? "" : `Cgk ${cgk}`].filter(Boolean).join(" · "),
      say: (left) =>
        cgk === null
          ? []
          : cgk < 1.33
            ? [
                left(
                  `Gauge first: Cgk ${cgk} is below 1.33, so the capability above cannot be trusted. Repair or replace the gauge, then measure the parts again.`,
                  `Xử lý thiết bị đo trước: Cgk ${cgk} dưới 1,33 nên chỉ số năng lực ở trên chưa đáng tin. Sửa hoặc thay thiết bị đo rồi đo lại các chi tiết.`,
                ),
              ]
            : [],
    };
  };
  const spec = (limits) =>
    limits.lsl === null
      ? `≤ ${limits.tu || limits.usl}`
      : limits.usl === null
        ? `≥ ${limits.tl || limits.lsl}`
        : `${limits.tl || limits.lsl} … ${limits.tu || limits.usl}`;
  const cap = (values, limits, withinSigma) => {
    const average = mean(values);
    const deviation = deviationOf(values);
    const indicesResult = Extra.cap.indices(average, withinSigma || deviation, limits.lsl, limits.usl);
    return Object.assign(indicesResult, {
      n: values.length,
      m: average,
      s: deviation,
      sw: withinSigma || deviation,
      min: Math.min(...values),
      max: Math.max(...values),
      ci: indicesResult.k === null ? null : Spc.cpkInterval(indicesResult.k, values.length),
    });
  };
  const specLines = (sheet, axes, limits, direction) =>
    [
      ["LSL", limits.lsl, limits.tl],
      ["USL", limits.usl, limits.tu],
    ].forEach(([amount, value, part]) => {
      if (value !== null) {
        if (direction === "y") {
          sheet.seg(axes, 0, 1, value, value, NAVY, {
            px: true,
            dash: "dash",
            above: true,
          });
          sheet.mark(axes, 1, value, `${amount} ${part || value}`, {
            px: true,
            at: "right",
            v: "bottom",
            color: NAVY,
            dx: -3,
          });
        } else {
          sheet.seg(axes, value, value, 0, 1, NAVY, {
            py: true,
            dash: "dash",
          });
          sheet.mark(axes, value, 1, `${amount} ${part || value}`, {
            py: true,
            v: "bottom",
            color: NAVY,
          });
        }
      }
    });
  const span = (values, limits, margin = 0.1) => {
    const items = [...values, ...[limits.lsl, limits.usl].filter((item) => item !== null)];
    const minimum = Math.min(...items);
    const maximum = Math.max(...items);
    const product = (maximum - minimum) * margin || 1;
    return [minimum - product, maximum + product];
  };
  function histogram(sheet, axes, values, limits, color, options) {
    const minimum = Math.min(...values);
    const maximum2 = Math.max(...values);
    const maximum = Math.max(6, Math.min(24, Math.ceil(Math.sqrt(values.length)) + 1));
    const width = (maximum2 - minimum) / maximum || 1;
    const fillResult = Array(maximum).fill(0);
    values.forEach((value) => fillResult[Math.min(maximum - 1, Math.floor((value - minimum) / width))]++);
    sheet.put(axes, {
      type: "bar",
      x: fillResult.map((item, index) => minimum + (index + 0.5) * width),
      y: fillResult,
      width,
      marker: {
        color: rgba(options, 0.35),
        line: {
          color: "#ffffff",
          width: 1,
        },
      },
    });
    const x = Array.from(
      {
        length: 121,
      },
      (item, index) => limits - color * 4.2 + (color * 8.4 * index) / 120,
    );
    const ratios = x.map(
      (value) =>
        (values.length * width * Math.exp(-((value - limits) ** 2) / (color * 2 * color))) /
        (color * Math.sqrt(Math.PI * 2)),
    );
    sheet.put(axes, {
      type: "scatter",
      mode: "lines",
      x,
      y: ratios,
      line: {
        color: options,
        width: 2.4,
      },
    });
    return Math.max(...fillResult, ...ratios);
  }
  function advice(capability, required, translateText, unitText, digits, limits) {
    const list = [];
    const formatValue = (value, digits2 = digits) => value.toFixed(digits2);
    if (capability.k >= translateText) {
      return list;
    }
    const condition =
      capability.upper !== null && (capability.lower === null || capability.upper < capability.lower);
    const difference = condition
      ? required.usl - translateText * 3 * capability.sw
      : required.lsl + translateText * 3 * capability.sw;
    const magnitude = Math.abs(difference - capability.m);
    const ratio = capability.both === null ? null : (required.lsl + required.usl) / 2;
    if (capability.both !== null && capability.both >= translateText) {
      list.push(
        limits(
          `Off centre: spread is good enough (${unitText.p} ${two(capability.both)}), the mean sits too close to ${condition ? "USL" : "LSL"}. Move the mean ${condition ? "down" : "up"} by at least ${formatValue(magnitude)} (to ${formatValue(difference)} or ${condition ? "below" : "above"}); the centre ${formatValue(ratio)} gives ${unitText.k} = ${two(capability.both)}.`,
          `Lệch tâm: độ phân tán đủ tốt (${unitText.p} ${two(capability.both)}) nhưng trung bình quá gần ${condition ? "USL" : "LSL"}. Dời trung bình ${condition ? "xuống" : "lên"} ít nhất ${formatValue(magnitude)} (về ${formatValue(difference)} hoặc ${condition ? "thấp" : "cao"} hơn); về đúng tâm ${formatValue(ratio)} thì ${unitText.k} = ${two(capability.both)}.`,
        ),
      );
    } else if (capability.both !== null) {
      const ratio = (required.usl - required.lsl) / (translateText * 6);
      list.push(
        limits(
          `Spread too large: even perfectly centred, ${unitText.k} only reaches ${two(capability.both)}. Standard deviation must drop from ${formatValue(capability.sw, digits + 1)} to ${formatValue(ratio, digits + 1)} (${Math.ceil((1 - ratio / capability.sw) * 100)}% less).`,
          `Độ phân tán quá lớn: dù chỉnh đúng tâm, ${unitText.k} cũng chỉ được ${two(capability.both)}. Độ lệch chuẩn phải giảm từ ${formatValue(capability.sw, digits + 1)} xuống ${formatValue(ratio, digits + 1)} (giảm ${Math.ceil((1 - ratio / capability.sw) * 100)}%).`,
        ),
      );
    } else {
      list.push(
        limits(
          `Move the mean ${condition ? "down" : "up"} by at least ${formatValue(magnitude)}, or reduce the spread by ${Math.ceil((1 - capability.k / translateText) * 100)}%.`,
          `Dời trung bình ${condition ? "xuống" : "lên"} ít nhất ${formatValue(magnitude)}, hoặc giảm độ phân tán ${Math.ceil((1 - capability.k / translateText) * 100)}%.`,
        ),
      );
    }
    return list;
  }
  function conclude(sheet, top, status, title, text) {
    const goodColor = title === "ok" ? GOOD_COLOR : title === "warn" ? WARN : BAD;
    const wrapResult = wrap(text, 132);
    const total = 16 + wrapResult.length * 19;
    sheet.rect(
      0.016,
      0.984,
      top,
      top + total,
      title === "ok" ? "#F0FBF3" : title === "warn" ? "#FFFDEB" : "#FFF2F0",
      LINE,
    );
    sheet.say(0.026, top + 17, status("Conclusion", "Kết luận"), {
      size: 13,
      bold: true,
      color: goodColor,
    });
    wrapResult.forEach((item, index) =>
      sheet.say(0.115, top + 17 + index * 19, item, {
        size: 13,
      }),
    );
    return top + total + 12;
  }
  const judge = (status, text) => [
    `${status === "ok" ? "✔" : status === "bad" ? "✘" : status === "none" ? "–" : "▲"} ${text}`,
    status === "ok" ? GOOD_COLOR : status === "bad" ? BAD : status === "none" ? color : WARN,
    true,
  ];
  const trust = (sheet, top, translateText, heading, rows) =>
    sheet.table(
      top,
      [
        [heading, 0.026],
        [translateText("Found", "Thực tế"), 0.3],
        [translateText("Usual requirement", "Mức thường yêu cầu"), 0.63],
        [translateText("Judgement", "Đánh giá"), 0.974, "right"],
      ],
      rows.map(([value, ...values], index) => [[`${index + 1}. ${value}`, null, true], ...values]),
      23,
    );
  Extra.sheetKit = {
    conclude,
    judge,
    trust,
    sheet,
    HEAD,
    LANG,
    speak,
    today,
    limits,
    gauge,
    spec,
    cap,
    specLines,
    span,
    histogram,
    advice,
    places,
    pText,
    two,
    vs: formatBelowLimit,
    rgba,
    mean,
    sd: deviationOf,
    sum,
    wrap,
    C: {
      INK,
      MUTED: color,
      LINE,
      NAVY,
      BLUE,
      TEAL,
      GREY,
      OK: GOOD_COLOR,
      BAD,
      WARN,
    },
  };
  Extra.add("relreport", {
    group: "spc",
    name: ["Machine release report (Cm/Cmk)", "Báo cáo release máy (Cm/Cmk)"],
    fn: "machine release acceptance cmk",
    controls: [
      col("c", "Measurement column (parts in order)", "Cột số đo (theo thứ tự làm)", {
        pick: 1,
      }),
      col("g", "Run / stage column, optional", "Cột lần chạy / giai đoạn, tuỳ chọn", {
        optional: true,
        any: true,
      }),
      text("lsl", "LSL (may be empty)", "LSL (có thể trống)", ""),
      text("usl", "USL (may be empty)", "USL (có thể trống)", ""),
      num("need", "Required Cmk", "Cmk yêu cầu", 1.67),
      text(
        "cgk",
        "Cgk of the gauge (lower of Cg, Cgk), optional",
        "Cgk của thiết bị đo (số nhỏ hơn giữa Cg, Cgk), tuỳ chọn",
        "",
      ),
      text(
        "grr",
        "%GRR of the gauge (Type 2 or 3, of tolerance), optional",
        "%GRR của thiết bị đo (Type 2 hoặc 3, theo dung sai), tuỳ chọn",
        "",
      ),
      ...HEAD,
      LANG,
    ],
    draw(context) {
      const say = speak(context);
      const contextLimits = limits(context);
      const requiredCmk = context.n("need");
      const measurementValues = context.num(context.v.c);
      const runLabels =
        context.v.g >= 0
          ? context.text(context.v.g)
          : measurementValues.map(() => say("This run", "Lần chạy này"));
      if (!(requiredCmk > 0)) {
        context.fail("Required Cmk must be positive.", "Cmk yêu cầu phải là số dương.");
      }
      const items2 = [
        ...new Set(runLabels.filter((runLabel, index) => measurementValues[index] !== null && runLabel)),
      ];
      if (!items2.length) {
        context.fail(
          "No usable data row: check the chosen columns and the decimal mark.",
          "Không có dòng nào dùng được: kiểm lại cột đã chọn và dấu thập phân.",
        );
      }
      if (items2.length > 4) {
        context.fail(
          "At most 4 stages. Check the stage column.",
          "Tối đa 4 giai đoạn. Kiểm tra lại cột giai đoạn.",
        );
      }
      const mapped = items2.map((item) => {
        const kept = measurementValues.filter(
          (measurementValue, index) => measurementValue !== null && runLabels[index] === item,
        );
        if (kept.length < 10 || new Set(kept).size < 2) {
          context.fail(
            `Stage "${item}" needs at least 10 values that are not all equal.`,
            `Giai đoạn "${item}" cần ít nhất 10 số đo không bằng nhau hết.`,
          );
        }
        return Object.assign(cap(kept, contextLimits), {
          g: item,
          v: kept,
          ad: Spc.andersonDarling(kept),
          im: Core.imr(kept),
        });
      });
      const lastMapped = mapped[mapped.length - 1];
      const lastMapped2 = mapped[mapped.length - 2];
      const placesResult = places(lastMapped.v);
      const formatValue = (value, digits = placesResult) => value.toFixed(digits);
      const keyConclusion = lastMapped.k >= requiredCmk;
      const requiredCmkCondition = lastMapped.ci[0] >= requiredCmk;
      const condition = lastMapped.im.out.length + lastMapped.im.mrOut.length > 0;
      const headEntry = context.head[context.v.c];
      const blues = mapped.map((item, index) =>
        index === mapped.length - 1
          ? BLUE
          : ["#8F8F8F", TEAL, "#AC6D9A"][index + (mapped.length < 3 ? 1 : 0)] || GREY,
      );
      const ratio3 =
        sum(
          lastMapped.v
            .slice(1)
            .map((value, index) => (value - lastMapped.m) * (lastMapped.v[index] - lastMapped.m)),
        ) / sum(lastMapped.v.map((input) => (input - lastMapped.m) ** 2));
      const ratio2 =
        sum(lastMapped.v.map((input, index) => (index - (lastMapped.n - 1) / 2) * (input - lastMapped.m))) /
        ((lastMapped.n ** 3 - lastMapped.n) / 12);
      const minimum = Math.min(
        0.999999999999,
        (ratio2 * ratio2 * ((lastMapped.n ** 3 - lastMapped.n) / 12)) /
          sum(lastMapped.v.map((input) => (input - lastMapped.m) ** 2)),
      );
      const pValue = Extra.stats.util.fTail(
        (minimum * (lastMapped.n - 2)) / (1 - minimum),
        1,
        lastMapped.n - 2,
      );
      const condition2 = lastMapped.n >= 20 && pValue < 0.005;
      const condition3 = lastMapped.n >= 20 && ratio3 > 2.33 / Math.sqrt(lastMapped.n);
      const _ = condition2 || condition3;
      const countCondition = lastMapped.n < 50;
      const conclusion = ((context) => {
        const gaugeResult = gauge(context);
        const text = String(context.v.grr ?? "")
          .trim()
          .replace(/\s*%$/, "")
          .replace(",", ".");
        const group = text === "" ? null : Number(text);
        if (group !== null && (!(group >= 0) || !(group <= 1000))) {
          context.fail(
            "%GRR must be a number, 0 or more (type 15 for 15%).",
            "%GRR phải là số, từ 0 trở lên (15% thì nhập 15).",
          );
        }
        if (group !== null && group > 0 && group < 1) {
          context.note(
            `%GRR is read as ${group}%. If you mean ${+(group * 100).toFixed(4)}%, type ${+(group * 100).toFixed(4)}.`,
            `%GRR đang được hiểu là ${group}%. Nếu ý bạn là ${+(group * 100).toFixed(4)}% thì nhập ${+(group * 100).toFixed(4)}.`,
          );
        }
        const condition = group !== null && group > 30;
        const condition2 = group !== null && group > 10 && !condition;
        const list = [
          gaugeResult.k === null ? "" : `Cgk = ${gaugeResult.k}`,
          group === null ? "" : `%GRR = ${group}`,
        ]
          .filter(Boolean)
          .join(" · ");
        return {
          k: gaugeResult.k,
          g: group,
          gw: condition2,
          none: gaugeResult.k === null && group === null,
          bad: gaugeResult.bad || condition,
          list,
          fault: [gaugeResult.bad ? `Cgk ${gaugeResult.k}` : "", condition ? `%GRR ${group}` : ""]
            .filter(Boolean)
            .join(", "),
          show: (topic) =>
            [
              topic,
              gaugeResult.k === null ? "" : `Cgk ${gaugeResult.k}`,
              group === null ? "" : `%GRR ${group}`,
            ]
              .filter(Boolean)
              .join(" · "),
          say: (left) => [
            ...gaugeResult.say(left),
            ...(condition
              ? [
                  left(
                    `%GRR ${group} is above 30: measuring error is too large, so this Cmk cannot be trusted. Improve or replace the measuring method, then measure the parts again.`,
                    `%GRR ${group} vượt 30: sai số đo quá lớn nên chưa tin được Cmk này. Cải thiện hoặc thay cách đo, rồi đo lại các chi tiết.`,
                  ),
                ]
              : []),
          ],
        };
      })(context);
      const level =
        !keyConclusion || conclusion.bad
          ? "bad"
          : conclusion.gw ||
              conclusion.none ||
              _ ||
              condition ||
              countCondition ||
              (lastMapped.ad && lastMapped.ad.p < 0.05)
            ? "warn"
            : "ok";
      const report = sheet(context, 1700);
      const validInputCount = lastMapped.v.filter(
        (input) =>
          (contextLimits.lsl !== null && input < contextLimits.lsl) ||
          (contextLimits.usl !== null && input > contextLimits.usl),
      ).length;
      const sortedItems = [...new Set([...lastMapped.im.out, ...lastMapped.im.mrOut])].sort(
        (first, second) => first - second,
      );
      const booleanResult = Boolean(lastMapped.ad && lastMapped.ad.p < 0.05);
      const condition6 = _ || condition || countCondition || booleanResult;
      let top = report.header(
        context.title || say("MACHINE RELEASE REPORT", "BÁO CÁO RELEASE MÁY"),
        `${say("Machine capability", "Năng lực máy")} Cm / Cmk (ISO 22514-3: Pm / Pmk) · ${items2.join(" → ")}`,
        {
          level,
          text: conclusion.bad
            ? say("GAUGE NOT CAPABLE", "THIẾT BỊ ĐO CHƯA ĐẠT")
            : keyConclusion
              ? level === "warn"
                ? conclusion.none && !condition6
                  ? say("CAPABLE, GAUGE UNKNOWN", "ĐẠT, CHƯA KIỂM ĐO")
                  : say("CONDITIONAL", "CÓ ĐIỀU KIỆN")
                : say("RELEASED", "ĐẠT, RELEASE")
              : say("NOT RELEASED", "CHƯA RELEASE"),
        },
        [
          [say("Part", "Chi tiết"), context.v.part],
          [say("Characteristic", "Đặc tính"), headEntry],
          [say("Specification", "Giới hạn kỹ thuật"), spec(contextLimits)],
          [say("Requirement", "Yêu cầu"), `Cmk ≥ ${requiredCmk}`],
          [say("Machine", "Máy"), context.v.mc],
          [say("Measuring device", "Thiết bị đo"), conclusion.show(context.v.gauge)],
          [say("Prepared by", "Người lập"), context.v.who],
          [say("Report date", "Ngày lập"), today()],
        ],
      );
      const ratio =
        lastMapped.both === null
          ? null
          : ((lastMapped.m - (contextLimits.lsl + contextLimits.usl) / 2) * 100) /
            ((contextLimits.usl - contextLimits.lsl) / 2);
      var ppmResult;
      top = report.tiles(top, [
        [
          "Cmk " + lastMapped.g,
          formatBelowLimit(lastMapped.k, requiredCmk),
          `95%: ${two(lastMapped.ci[0])} … ${two(lastMapped.ci[1])}`,
          keyConclusion ? (conclusion.bad ? "warn" : "ok") : "bad",
        ],
        [
          "Cm",
          two(lastMapped.both),
          say("spread only", "chỉ xét phân tán"),
          lastMapped.both === null ? "" : lastMapped.both >= requiredCmk ? "ok" : "bad",
        ],
        [
          say("Mean off centre", "Lệch tâm"),
          ratio === null ? "—" : `${Math.round(ratio) > 0 ? "+" : ""}${Math.round(ratio) || 0}%`,
          say("of half tolerance", "của nửa dung sai"),
          ratio === null ? "" : Math.abs(ratio) > 25 ? "bad" : Math.abs(ratio) > 10 ? "warn" : "ok",
        ],
        [
          say("Expected out of spec", "Dự kiến ngoài giới hạn"),
          ((ppmResult = Spc.ppm(lastMapped.m, lastMapped.s, contextLimits.lsl, contextLimits.usl)),
          ppmResult >= 100
            ? Math.round(ppmResult).toLocaleString("en-US").replace(/,/g, " ")
            : ppmResult >= 1
              ? ppmResult.toFixed(0)
              : ppmResult.toFixed(2)),
          "ppm",
        ],
        [
          say("Stability (I-MR)", "Độ ổn định (I-MR)"),
          condition
            ? new Set([...lastMapped.im.out, ...lastMapped.im.mrOut]).size
            : _
              ? say("Drift", "Trôi")
              : "OK",
          condition
            ? say("points out of limits", "điểm vượt giới hạn")
            : _
              ? condition2
                ? say("moves one way", "đi dần một chiều")
                : say("neighbours alike", "số đo liền nhau giống nhau")
              : say("no signal", "không có tín hiệu"),
          condition || _ ? "warn" : "ok",
        ],
        [
          say("Normality p", "Phân bố chuẩn, p"),
          lastMapped.ad ? pText(lastMapped.ad.p) : "—",
          "Anderson-Darling",
          lastMapped.ad && lastMapped.ad.p < 0.05 ? "warn" : "ok",
        ],
      ]);
      const condition4 = ratio !== null && Math.abs(ratio) > 25;
      const validItems = [
        conclusion.gw
          ? say(
              `the gauge is only conditionally acceptable (%GRR ${conclusion.g})`,
              `thiết bị đo chỉ đạt có điều kiện (%GRR ${conclusion.g})`,
            )
          : "",
        condition
          ? say(
              `${sortedItems.length} part(s) lie outside the I-MR control limits`,
              `có ${sortedItems.length} chi tiết vượt giới hạn kiểm soát I-MR`,
            )
          : "",
        _ ? say("the values drift during the run", "số đo trôi dần trong lúc chạy") : "",
        countCondition
          ? say(`only ${lastMapped.n} parts were measured`, `mới đo ${lastMapped.n} chi tiết`)
          : "",
        booleanResult ? say("the values do not look normal", "số đo không giống phân bố chuẩn") : "",
      ].filter(Boolean);
      const sayResult2 = conclusion.none
        ? say(" Cgk or %GRR of the gauge is not recorded.", " Chưa ghi Cgk hoặc %GRR của thiết bị đo.")
        : "";
      top = conclude(
        report,
        top,
        say,
        level,
        (mapped.length > 1 ? lastMapped.g + ": " : "") +
          (conclusion.bad
            ? say(
                `the gauge is not capable (${conclusion.fault}), so Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} says nothing about the machine yet.`,
                `thiết bị đo chưa đạt (${conclusion.fault}) nên Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} chưa nói được gì về máy.`,
              ).replace(/^./, (match) => (mapped.length > 1 ? match : match.toUpperCase()))
            : keyConclusion
              ? validItems.length
                ? say(
                    `Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} reaches ${requiredCmk}, but the machine cannot be released yet: ${validItems.join("; ")}.`,
                    `Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} đạt mức ${requiredCmk}, nhưng chưa nên release máy vì: ${validItems.join("; ")}.`,
                  ) + sayResult2
                : say(
                    `Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} reaches ${requiredCmk}; the run is stable, with enough parts and a normal distribution.`,
                    `Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} đạt mức ${requiredCmk}; lần chạy ổn định, đủ số chi tiết, phân bố chuẩn.`,
                  ) +
                  (requiredCmkCondition
                    ? ""
                    : say(
                        ` The lower 95% limit is ${two(lastMapped.ci[0])}, so confirm it in the pre-series.`,
                        ` Cận dưới 95% là ${two(lastMapped.ci[0])}, nên xác nhận lại ở loạt chạy thử.`,
                      )) +
                  sayResult2
              : say(
                  `Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} is below the required ${requiredCmk}: ${lastMapped.both === null ? "the mean is too close to the limit for this spread" : lastMapped.both >= requiredCmk ? "the spread is fine, the mean is off centre" : condition4 ? "the mean is off centre and the spread is too large" : "the spread is too large"}.`,
                  `Cmk ${formatBelowLimit(lastMapped.k, requiredCmk)} thấp hơn mức yêu cầu ${requiredCmk}: ${lastMapped.both === null ? "trung bình quá gần giới hạn so với độ phân tán" : lastMapped.both >= requiredCmk ? "phân tán đủ tốt, nhưng trung bình bị lệch tâm" : condition4 ? "trung bình lệch tâm và độ phân tán cũng quá lớn" : "độ phân tán quá lớn"}.`,
                ) +
                (validItems.length
                  ? say(` Also note: ${validItems.join("; ")}.`, ` Lưu ý thêm: ${validItems.join("; ")}.`)
                  : "") +
                sayResult2),
      );
      const sayResult = say("met", "đạt");
      top = trust(
        report,
        top,
        say,
        say("Can this Cmk be trusted?", "Cmk này có đáng tin không?") +
          (mapped.length > 1
            ? ` (${lastMapped.g.length > 10 ? lastMapped.g.slice(0, 9) + "…" : lastMapped.g})`
            : ""),
        [
          [
            say("Measuring device", "Thiết bị đo"),
            conclusion.none ? say("not recorded", "chưa ghi") : conclusion.list,
            conclusion.g === null
              ? "Cgk ≥ 1.33"
              : conclusion.k === null
                ? "%GRR ≤ 10"
                : "Cgk ≥ 1.33; %GRR ≤ 10",
            conclusion.none
              ? judge("none", say("not checked", "chưa kiểm"))
              : conclusion.bad
                ? judge("bad", say("not met", "không đạt"))
                : conclusion.gw
                  ? judge("warn", say("conditional", "có điều kiện"))
                  : judge("ok", sayResult),
          ],
          [
            say("Number of parts", "Số chi tiết"),
            `${lastMapped.n} ${say("parts in a row", "chi tiết liên tiếp")}`,
            say("50 parts or more", "từ 50 chi tiết"),
            countCondition ? judge("warn", say("little", "còn ít")) : judge("ok", sayResult),
          ],
          [
            say("Stable during the run", "Ổn định trong lúc chạy"),
            condition
              ? `${say("outside I-MR", "vượt I-MR")}: ${sortedItems
                  .slice(0, 6)
                  .map((value) => "#" + (value + 1))
                  .join(", ")}${sortedItems.length > 6 ? "…" : ""}`
              : say("no signal", "không có bất thường"),
            say("no part outside the I-MR control limits", "không điểm nào vượt giới hạn I-MR"),
            condition ? judge("warn", say("not stable", "chưa ổn định")) : judge("ok", sayResult),
          ],
          [
            say("No drift", "Không trôi dần"),
            lastMapped.n < 20
              ? say("fewer than 20 parts", "chưa đủ 20 chi tiết")
              : condition2
                ? say("moves one way", "đi dần một chiều") +
                  ", p " +
                  (pValue < 0.001 ? "< 0.001" : "= " + pText(pValue))
                : condition3
                  ? `${say("neighbours alike", "liền nhau giống nhau")}, r = ${ratio3.toFixed(2)}`
                  : say("no signal", "không có bất thường"),
            say("no trend, neighbours independent", "không xu hướng, số liền nhau độc lập"),
            lastMapped.n < 20
              ? judge("none", say("not checked", "chưa kiểm"))
              : _
                ? judge("warn", say("drifting", "có trôi"))
                : judge("ok", sayResult),
          ],
          [
            say("Normal distribution", "Phân bố chuẩn"),
            lastMapped.ad
              ? "Anderson–Darling p " + (lastMapped.ad.p < 0.001 ? "< 0.001" : "= " + pText(lastMapped.ad.p))
              : "—",
            "p ≥ 0.05",
            lastMapped.ad
              ? booleanResult
                ? judge("warn", say("not normal", "không chuẩn"))
                : judge("ok", sayResult)
              : judge("none", "—"),
          ],
        ],
      );
      report.panel(
        0.016,
        0.984,
        top,
        top + 236,
        say("Values in production order", "Số đo theo thứ tự làm"),
        mapped.map((item) => `${item.g}: n = ${item.n}`).join(" · ") +
          (sortedItems.length
            ? say(
                " · orange ring = outside the I-MR control limits",
                " · vòng cam = vượt giới hạn kiểm soát I-MR",
              )
            : ""),
      );
      const countsTotal = sum(mapped.map((item) => item.n));
      const range = span(
        mapped.flatMap((item) => item.v),
        contextLimits,
        0.12,
      );
      const axis = report.axis(
        0.078,
        0.972,
        top + 34,
        top + 210,
        {
          range: [0, countsTotal + 1],
          showticklabels: false,
        },
        {
          range,
          tickformat: `.${Math.max(0, placesResult - 1)}f`,
          nticks: 7,
        },
      );
      let total = 0;
      mapped.forEach((item, index) => {
        report.put(axis, {
          type: "scatter",
          mode: "lines+markers",
          x: item.v.map((input, index) => total + index + 1),
          y: item.v,
          line: {
            color: rgba(blues[index], 0.55),
            width: 1.2,
          },
          marker: {
            size: 5,
            color: item.v.map((input) =>
              (contextLimits.lsl !== null && input < contextLimits.lsl) ||
              (contextLimits.usl !== null && input > contextLimits.usl)
                ? BAD
                : blues[index],
            ),
          },
          hovertemplate: `${item.g} #%{customdata}: %{y}<extra></extra>`,
          customdata: item.v.map((input, index) => index + 1),
        });
        report.seg(axis, total + 0.5, total + item.n + 0.5, item.m, item.m, blues[index], {
          width: 2.2,
        });
        report.mark(axis, total + item.n / 2, 0, `${item.g}: x̄ = ${formatValue(item.m, placesResult + 1)}`, {
          py: true,
          v: "top",
          color: blues[index],
          dy: -3,
        });
        if (index) {
          report.seg(axis, total + 0.5, total + 0.5, 0, 1, "#CFCFCF", {
            py: true,
            width: 1,
          });
        }
        total += item.n;
      });
      if (sortedItems.length) {
        report.put(axis, {
          type: "scatter",
          mode: "markers",
          x: sortedItems.map((sortedItem) => countsTotal - lastMapped.n + sortedItem + 1),
          y: sortedItems.map((sortedItem) => lastMapped.v[sortedItem]),
          marker: {
            size: 13,
            color: "rgba(0,0,0,0)",
            line: {
              color: "#A84100",
              width: 2.2,
            },
          },
          customdata: sortedItems.map(
            (sortedItem) =>
              `#${sortedItem + 1}: ${[lastMapped.im.out.includes(sortedItem) ? "I" : "", lastMapped.im.mrOut.includes(sortedItem) ? "MR" : ""].filter(Boolean).join(" + ")}`,
          ),
          hovertemplate: "%{customdata}<extra></extra>",
        });
      }
      specLines(report, axis, contextLimits, "y");
      if (lastMapped.both !== null) {
        report.seg(
          axis,
          0,
          1,
          (contextLimits.lsl + contextLimits.usl) / 2,
          (contextLimits.lsl + contextLimits.usl) / 2,
          NAVY,
          {
            px: true,
            dash: "dot",
            width: 1.2,
          },
        );
      }
      const condition5 =
        lastMapped.upper !== null && (lastMapped.lower === null || lastMapped.upper <= lastMapped.lower);
      const max = condition5 ? lastMapped.max : lastMapped.min;
      const position = lastMapped.v.indexOf(max);
      report.mark(
        axis,
        countsTotal - lastMapped.n + position + 1,
        max,
        `#${position + 1}: ${formatValue(max)}`,
        {
          color: (
            condition5
              ? contextLimits.usl !== null && max > contextLimits.usl
              : contextLimits.lsl !== null && max < contextLimits.lsl
          )
            ? BAD
            : NAVY,
          arrow: [-46, condition5 ? -8 : 8],
          bg: "rgba(255,255,255,0.85)",
        },
      );
      top += 248;
      report.panel(0.016, 0.375, top, top + 244, `${say("Distribution", "Phân bố")} · ${lastMapped.g}`);
      report.panel(0.387, 0.66, top, top + 244, say("Normal probability plot", "Đồ thị xác suất chuẩn"));
      report.panel(
        0.672,
        0.984,
        top,
        top + 244,
        say("Cmk with 95% interval", "Cmk, khoảng tin cậy 95%"),
        `≥ ${requiredCmk}`,
      );
      const spanResult = span(
        [...lastMapped.v, lastMapped.m - lastMapped.s * 4, lastMapped.m + lastMapped.s * 4],
        contextLimits,
        0.07,
      );
      const axis3 = report.axis(
        0.05,
        0.365,
        top + 48,
        top + 218,
        {
          range: spanResult,
          nticks: 5,
          tickformat: `.${Math.max(0, placesResult - 1)}f`,
        },
        {
          rangemode: "tozero",
          nticks: 5,
        },
      );
      if (lastMapped2) {
        histogram(report, axis3, lastMapped2.v, lastMapped2.m, lastMapped2.s, blues[blues.length - 2]);
      }
      histogram(report, axis3, lastMapped.v, lastMapped.m, lastMapped.s, BLUE);
      specLines(report, axis3, contextLimits, "x");
      report.seg(axis3, lastMapped.m, lastMapped.m, 0, 1, BLUE, {
        py: true,
        dash: "dot",
      });
      const sorted = lastMapped.v.slice().sort((first, second) => first - second);
      const quantiles = sorted.map((item, index) => Spc.normInv((index + 0.7) / (lastMapped.n + 0.4)));
      const axis4 = report.axis(
        0.428,
        0.65,
        top + 34,
        top + 218,
        {
          nticks: 4,
          tickformat: `.${Math.max(0, placesResult - 1)}f`,
        },
        {
          range: [-3, 3],
          tickvals: [-2.326, -1.282, 0, 1.282, 2.326],
          ticktext: ["1%", "10%", "50%", "90%", "99%"],
        },
      );
      report.put(axis4, {
        type: "scatter",
        mode: "lines",
        x: [lastMapped.m - lastMapped.s * 2.9, lastMapped.m + lastMapped.s * 2.9],
        y: [-2.9, 2.9],
        line: {
          color: "#8F8F8F",
          width: 1.6,
        },
      });
      report.put(axis4, {
        type: "scatter",
        mode: "markers",
        x: sorted,
        y: quantiles,
        marker: {
          size: 5,
          color: BLUE,
          opacity: 0.85,
        },
      });
      const axis2 = report.axis(
        0.762,
        0.972,
        top + 34,
        top + 218,
        {
          range: [0, Math.max(requiredCmk * 1.15, ...mapped.map((item) => item.ci[1])) * 1.3],
          nticks: 5,
        },
        {
          range: [-0.6, mapped.length - 0.4],
          tickvals: mapped.map((item, index) => mapped.length - 1 - index),
          ticktext: mapped.map((item) =>
            context.safe(item.g.length > 12 ? item.g.slice(0, 11) + "…" : item.g),
          ),
          showgrid: false,
        },
      );
      report.area(axis2, requiredCmk, axisMaximum(mapped, requiredCmk), 0, 1, "rgba(21,128,61,0.07)", {
        py: true,
      });
      report.seg(axis2, requiredCmk, requiredCmk, 0, 1, NAVY, {
        py: true,
        dash: "dash",
      });
      mapped.forEach((item, index) => {
        const difference = mapped.length - 1 - index;
        const goodColor = item.k >= requiredCmk ? GOOD_COLOR : BAD;
        report.put(axis2, {
          type: "scatter",
          mode: "lines",
          x: item.ci,
          y: [difference, difference],
          line: {
            color: rgba(goodColor, 0.35),
            width: 9,
          },
        });
        report.put(axis2, {
          type: "scatter",
          mode: "markers",
          x: [item.k],
          y: [difference],
          marker: {
            size: 12,
            color: goodColor,
            line: {
              color: "#fff",
              width: 1.5,
            },
          },
        });
        report.mark(axis2, 1, difference, formatBelowLimit(item.k, requiredCmk), {
          px: true,
          at: "right",
          dx: -4,
          color: goodColor,
          size: 13,
        });
      });
      top += 256;
      const items = [0.026, 0.235, 0.355, 0.47, 0.57, 0.67, 0.75, 0.83, 0.974];
      top = report.table(
        top,
        [
          [say("Stage", "Giai đoạn"), items[0]],
          ["n", items[1] - 0.05, "right"],
          [say("Mean", "Trung bình"), items[2] - 0.03, "right"],
          ["s", items[3] - 0.03, "right"],
          ["Min", items[4] - 0.02, "right"],
          ["Max", items[5] - 0.02, "right"],
          ["Cm", items[6] - 0.02, "right"],
          ["Cmk", items[7] - 0.02, "right"],
          [say("Result", "Kết quả"), items[8], "right"],
        ],
        mapped.map((item, index) => [
          [item.g, blues[index], true],
          String(item.n),
          formatValue(item.m, placesResult + 1),
          formatValue(item.s, placesResult + 2),
          formatValue(item.min),
          formatValue(item.max),
          two(item.both),
          [formatBelowLimit(item.k, requiredCmk), item.k >= requiredCmk ? GOOD_COLOR : BAD, true],
          item === lastMapped && keyConclusion && conclusion.bad
            ? ["▲ " + say("not accepted yet", "chưa công nhận"), WARN, true]
            : item === lastMapped && keyConclusion && level !== "ok"
              ? ["▲ " + say("conditional", "có điều kiện"), WARN, true]
              : [
                  item.k >= requiredCmk
                    ? "✔ " + say("capable", "đạt")
                    : "✘ " + say("not capable", "chưa đạt"),
                  item.k >= requiredCmk ? GOOD_COLOR : BAD,
                  true,
                ],
        ]),
      );
      const list = [];
      if (conclusion.gw) {
        list.push(
          say(
            `%GRR ${conclusion.g} lies between 10 and 30: agree it with the customer before release, or reduce the measuring error (fixture, cleaning, operator method).`,
            `%GRR ${conclusion.g} nằm trong khoảng 10 đến 30: thống nhất với khách trước khi release, hoặc giảm sai số đo (đồ gá, vệ sinh, cách thao tác).`,
          ),
        );
      }
      if (validInputCount) {
        list.push(
          say(
            `${validInputCount} of ${lastMapped.n} parts are out of spec: keep them apart, they must not reach the customer.`,
            `${validInputCount} / ${lastMapped.n} chi tiết ngoài dung sai: tách riêng, không để lẫn vào hàng giao.`,
          ),
        );
      }
      if (condition) {
        list.push(
          say(
            `Check part ${[...new Set([...lastMapped.im.out, ...lastMapped.im.mrOut])]
              .slice(0, 6)
              .map((value) => "#" + (value + 1))
              .join(", ")}: outside the I-MR control limits. Re-measure first, then look for the cause.`,
            `Kiểm chi tiết ${[...new Set([...lastMapped.im.out, ...lastMapped.im.mrOut])]
              .slice(0, 6)
              .map((value) => "#" + (value + 1))
              .join(", ")}: vượt giới hạn kiểm soát I-MR. Đo lại trước, rồi tìm nguyên nhân.`,
          ),
        );
      }
      if (condition2) {
        list.push(
          say(
            `The values move steadily: about ${ratio2 > 0 ? "+" : ""}${formatValue(ratio2 * (lastMapped.n - 1), placesResult + 1)} from the first part to the last (p ${pValue < 0.001 ? "< 0.001" : "= " + pText(pValue)}). Look for warm-up or tool wear, and repeat the run at another time before release.`,
            `Số đo đi dần một chiều: khoảng ${ratio2 > 0 ? "+" : ""}${formatValue(ratio2 * (lastMapped.n - 1), placesResult + 1)} từ chi tiết đầu đến chi tiết cuối (p ${pValue < 0.001 ? "< 0.001" : "= " + pText(pValue)}). Kiểm làm nóng máy, mòn dao, và chạy lại vào lúc khác trước khi release.`,
          ),
        );
      } else if (condition3) {
        list.push(
          say(
            `Neighbouring parts are alike (lag-1 correlation ${ratio3.toFixed(2)}): the values drift during the run. Look for warm-up or tool wear, and repeat the run at another time before release.`,
            `Các chi tiết liền nhau giống nhau (tương quan bậc 1 = ${ratio3.toFixed(2)}): số đo trôi dần trong lúc chạy. Kiểm làm nóng máy, mòn dao, và chạy lại vào lúc khác trước khi release.`,
          ),
        );
      }
      list.push(
        ...advice(
          lastMapped,
          contextLimits,
          requiredCmk,
          {
            p: "Cm",
            k: "Cmk",
          },
          placesResult + 1,
          say,
        ),
      );
      if (lastMapped2) {
        const ttest2Result = Extra.stats.ttest2(lastMapped.v, lastMapped2.v, false);
        const power = (lastMapped.s / lastMapped2.s) ** 2;
        const items = [lastMapped.n - 1, lastMapped2.n - 1];
        const product =
          Extra.stats.util && Extra.stats.util.fTail
            ? Math.min(
                Extra.stats.util.fTail(power, items[0], items[1]),
                1 - Extra.stats.util.fTail(power, items[0], items[1]),
              ) * 2
            : null;
        if (ttest2Result.p < 0.05) {
          list.push(
            say(
              `Mean moved ${lastMapped.m - lastMapped2.m > 0 ? "+" : ""}${formatValue(lastMapped.m - lastMapped2.m, placesResult + 1)} from ${lastMapped2.g} to ${lastMapped.g} (p ${ttest2Result.p < 0.001 ? "< 0.001" : "= " + pText(ttest2Result.p)}): compare offset, warm-up, clamping, material and measuring device.`,
              `Trung bình dịch ${lastMapped.m - lastMapped2.m > 0 ? "+" : ""}${formatValue(lastMapped.m - lastMapped2.m, placesResult + 1)} từ ${lastMapped2.g} sang ${lastMapped.g} (p ${ttest2Result.p < 0.001 ? "< 0.001" : "= " + pText(ttest2Result.p)}): so lại offset, thời gian làm nóng máy, gá kẹp, vật liệu và thiết bị đo.`,
            ),
          );
        }
        if (product !== null) {
          list.push(
            product < 0.05
              ? say(
                  `Spread changed from ${lastMapped2.g} to ${lastMapped.g} (s ratio ${(lastMapped.s / lastMapped2.s).toFixed(2)}, p = ${pText(product)}): check vibration, tool condition and fixture.`,
                  `Độ phân tán thay đổi từ ${lastMapped2.g} sang ${lastMapped.g} (tỉ số s ${(lastMapped.s / lastMapped2.s).toFixed(2)}, p = ${pText(product)}): kiểm rung động, dao / đá, đồ gá.`,
                )
              : say(
                  `Spread is comparable to ${lastMapped2.g} (s ratio ${(lastMapped.s / lastMapped2.s).toFixed(2)}, p = ${pText(product)}): no clear increase in spread.`,
                  `Độ phân tán tương đương ${lastMapped2.g} (tỉ số s ${(lastMapped.s / lastMapped2.s).toFixed(2)}, p = ${pText(product)}): chưa thấy phân tán tăng rõ.`,
                ),
          );
        }
      }
      if (lastMapped.ad && lastMapped.ad.p < 0.05) {
        list.push(
          say(
            "Data do not look normal: check mixed streams or a natural limit before trusting Cmk.",
            "Dữ liệu không giống phân bố chuẩn: kiểm tra trộn nguồn hoặc giới hạn tự nhiên trước khi tin Cmk.",
          ),
        );
      }
      list.push(
        keyConclusion
          ? requiredCmkCondition && conclusion.none && !validItems.length
            ? say(
                "Cmk meets the requirement, including the lower 95% limit. Check the gauge (Cgk or %GRR) before freezing the parameters and releasing.",
                "Cmk đạt yêu cầu, kể cả cận dưới 95%. Kiểm thiết bị đo (Cgk hoặc %GRR) xong rồi mới khoá thông số và release.",
              )
            : requiredCmkCondition && conclusion.gw && validItems.length === 1
              ? say(
                  "Cmk meets the requirement, including the lower 95% limit. Settle the %GRR above, then freeze the parameters and release.",
                  "Cmk đạt yêu cầu, kể cả cận dưới 95%. Giải quyết xong %GRR ở trên rồi mới khoá thông số và release.",
                )
              : requiredCmkCondition && level !== "ok"
                ? say(
                    "Cmk meets the requirement, but do not freeze the parameters or release yet: clear every warning in this list first, then repeat the run.",
                    "Cmk đạt yêu cầu, nhưng chưa khoá thông số và chưa release: xử lý hết các cảnh báo trong danh sách này, rồi chạy lại.",
                  )
                : requiredCmkCondition
                  ? say(
                      "Requirement met, including the lower 95% limit. Freeze the parameters and continue with the process capability study.",
                      "Đạt yêu cầu, kể cả cận dưới 95%. Khoá thông số và chuyển sang đánh giá năng lực quá trình.",
                    )
                  : say(
                      `Requirement met, but the lower 95% limit (${two(lastMapped.ci[0])}) is below ${requiredCmk}: confirm with more parts in the pre-series.`,
                      `Đạt yêu cầu, nhưng cận dưới 95% (${two(lastMapped.ci[0])}) còn thấp hơn ${requiredCmk}: xác nhận thêm bằng loạt chạy thử.`,
                    )
          : say(
              `After the correction, run and measure ${Math.max(50, lastMapped.n)} consecutive parts again; release only when Cmk ≥ ${requiredCmk}.`,
              `Sau khi chỉnh, chạy và đo lại ${Math.max(50, lastMapped.n)} chi tiết liên tiếp; chỉ release khi Cmk ≥ ${requiredCmk}.`,
            ),
      );
      if (keyConclusion && mapped.slice(0, -1).some((item) => item.k < requiredCmk)) {
        list.push(
          say(
            "An earlier run did not pass. Write down what was changed; without a known change, repeat the run: one good run out of several proves little.",
            "Có lần chạy trước chưa đạt. Ghi rõ đã sửa gì; nếu không sửa gì mà lần này đạt thì phải chạy lại, vì một lần đạt trong nhiều lần chưa chứng minh được gì.",
          ),
        );
      }
      if (lastMapped.n < 50) {
        list.push(
          say(
            `Only ${lastMapped.n} parts: 50 is usual for machine capability, so this result is conditional.`,
            `Mới có ${lastMapped.n} chi tiết: đánh giá năng lực máy thường dùng 50, nên kết quả này chỉ là có điều kiện.`,
          ),
        );
      }
      if (conclusion.bad) {
        list.splice(0, list.length, ...conclusion.say(say));
      }
      if (conclusion.none) {
        list.push(
          say(
            "Cgk or %GRR of the gauge is not stated: check the gauge before relying on this Cmk.",
            "Chưa ghi Cgk hoặc %GRR của thiết bị đo: kiểm thiết bị đo trước khi tin vào Cmk này.",
          ),
        );
      }
      top = report.actions(top, say("Suggested actions", "Đề xuất hành động"), list, level);
      top = report.sign(top, [
        say("Prepared", "Người lập"),
        say("Quality", "Chất lượng"),
        say("Production", "Sản xuất"),
        say("Approved", "Phê duyệt"),
      ]);
      mapped.forEach((item) =>
        context.stat(
          `${item.g}: n / mean / s`,
          `${item.g}: n / trung bình / s`,
          `${item.n} / ${formatValue(item.m, placesResult + 1)} / ${formatValue(item.s, placesResult + 2)}`,
        ),
      );
      mapped.forEach((item) =>
        context.stat(
          `${item.g}: Cm / Cmk (95%)`,
          `${item.g}: Cm / Cmk (95%)`,
          `${two(item.both)} / ${formatBelowLimit(item.k, requiredCmk)}  (${two(item.ci[0])} … ${two(item.ci[1])})`,
        ),
      );
      context.stat(
        "Conclusion",
        "Kết luận",
        conclusion.bad
          ? context.tr("Gauge not capable: Cmk not accepted", "Thiết bị đo chưa đạt: chưa công nhận Cmk")
          : keyConclusion
            ? context.tr(`Cmk ≥ ${requiredCmk}: capable`, `Cmk ≥ ${requiredCmk}: đạt`)
            : context.tr(`Cmk < ${requiredCmk}: not capable`, `Cmk < ${requiredCmk}: chưa đạt`),
      );
      list.forEach((item, index) => context.stat(`Action ${index + 1}`, `Hành động ${index + 1}`, item));
      const coarseResult = Spc.coarse(lastMapped.v, contextLimits.lsl, contextLimits.usl);
      if (coarseResult) {
        context.note(...coarseResult);
      }
      const callback = Extra.py;
      return report.done(top, `${say("Machine release", "Release máy")}: ${headEntry}`, [
        `data = ${callback(Object.fromEntries(mapped.map((item) => [item.g, item.v])))}`,
        `lsl, usl = ${contextLimits.lsl ?? "None"}, ${contextLimits.usl ?? "None"}`,
        "fig, ax = plt.subplots(1, 2, figsize=(12, 5))",
        "for g, v in data.items():",
        "    v = np.array(v); m, s = v.mean(), v.std(ddof=1)",
        "    k = min(q for q in [(usl - m) / (3 * s) if usl is not None else None, (m - lsl) / (3 * s) if lsl is not None else None] if q is not None)",
        '    ax[0].plot(v, "o-", ms=3, label=g); ax[1].hist(v, bins=12, alpha=0.5, label=f"{g}: Cmk = {k:.2f}")',
        "for q in (lsl, usl):",
        '    if q is not None: ax[0].axhline(q, color="red", ls="--"); ax[1].axvline(q, color="red", ls="--")',
        "ax[0].legend(); ax[1].legend()",
      ]);
    },
  });
  const axisMaximum = (values, value) => Math.max(value * 1.15, ...values.map((value) => value.ci[1])) * 1.3;
})();
