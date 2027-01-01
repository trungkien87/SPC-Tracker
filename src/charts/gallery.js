/* General 2D, polar and 3D charts. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const { col, num, sel, text, py: callback } = Extra;
  const Core = window.Core;
  for (const [part, part2, part3] of [
    ["line", "Lines", "Đường"],
    ["scatter", "Scatter & bubble", "Phân tán & bong bóng"],
    ["data", "Data distribution", "Phân bố dữ liệu"],
    ["discrete", "Discrete data", "Dữ liệu rời rạc"],
    ["polar", "Polar", "Toạ độ cực"],
    ["contour", "Contour", "Đường mức"],
    ["vector", "Vector fields", "Trường vectơ"],
    ["surface", "Surface & mesh", "Mặt & lưới"],
    ["volume", "Volume & streams", "Khối & dòng chảy"],
    ["other", "Images & animation", "Ảnh & chuyển động"],
  ]) {
    Extra.group(part, part2, part3);
  }
  const linspace = (from, to, count) =>
    Array.from(
      {
        length: count,
      },
      (item, index) => from + ((to - from) * index) / (count - 1),
    );
  const SERIES_COLORS = [
    "#2F6CB6",
    "#129ECB",
    "#15803D",
    "#AC6D9A",
    "#12687A",
    "#A0745C",
    "#796640",
    "#545454",
  ];
  const unique = (values) => [...new Set(values)];
  const PYTHON_2D = "fig, ax = plt.subplots(figsize=(9, 6))";
  const fig = ["fig = plt.figure(figsize=(9, 7))", 'ax = fig.add_subplot(projection="3d")'];
  const PYTHON_POLAR = ["fig = plt.figure(figsize=(8, 8))", 'ax = fig.add_subplot(projection="polar")'];
  function readColumns(context, ...keys) {
    const numbers = keys.map((key) => context.num(context.v[key]));
    const allMatches = numbers[0].map((item, index) => numbers.every((number) => number[index] !== null));
    const validNumbers = numbers.map((number) => number.filter((item, index) => allMatches[index]));
    if (validNumbers[0].length < 2) {
      context.fail("Needs at least 2 complete numeric rows.", "Cần ít nhất 2 dòng đủ số.");
    }
    const validAllMatchCount = allMatches.filter((allMatch) => !allMatch).length;
    if (validAllMatchCount) {
      context.note(
        `${validAllMatchCount} incomplete rows skipped.`,
        `Bỏ qua ${validAllMatchCount} dòng thiếu số.`,
      );
    }
    validNumbers.keep = allMatches;
    return validNumbers;
  }
  const columnNames = (context, ...keys) => keys.map((key) => context.head[context.v[key]]);
  const limitPoints = (context, values, limit) => {
    if (values.length > limit) {
      context.fail(
        `Too many points for this chart (max ${limit}).`,
        `Quá nhiều điểm cho loại này (tối đa ${limit}).`,
      );
    }
  };
  const sceneAxes = (xTitle, yTitle, zTitle) => ({
    scene: {
      xaxis: {
        title: {
          text: xTitle,
        },
      },
      yaxis: {
        title: {
          text: yTitle,
        },
      },
      zaxis: {
        title: {
          text: zTitle,
        },
      },
    },
  });
  const addChart = (key, group, nameEn, nameVi, keywords, controls, draw, options) =>
    Extra.add(
      key,
      Object.assign(
        {
          group,
          name: [nameEn, nameVi],
          fn: keywords,
          controls,
          draw,
        },
        options,
      ),
    );
  const axisColumn = (key, pick, options) =>
    col(
      key,
      key.toUpperCase() + " column",
      "Cột " + key.toUpperCase(),
      Object.assign(
        {
          pick,
        },
        options,
      ),
    );
  const dataColumn = (key, labelEn, labelVi, pick, options) =>
    col(
      key,
      labelEn,
      labelVi,
      Object.assign(
        {
          pick,
        },
        options,
      ),
    );
  const XY_COLUMNS = [axisColumn("x", 0), axisColumn("y", 1)];
  const XYZ_COLUMNS = [...XY_COLUMNS, axisColumn("z", 2)];
  const figure = (context, title, traces, python, options) =>
    Object.assign(
      {
        title,
        traces,
        py: python.concat(`plt.gcf().suptitle(${callback(title)})`),
      },
      options,
    );
  addChart("stairs", "line", "Stairs", "Bậc thang", "step", XY_COLUMNS, (item) => {
    const [xValues, yValues] = readColumns(item, "x", "y");
    const [xTitle, yTitle] = columnNames(item, "x", "y");
    return figure(
      0,
      `${yTitle} / ${xTitle}`,
      [
        {
          type: "scatter",
          mode: "lines",
          x: xValues,
          y: yValues,
          line: {
            shape: "hv",
            color: item.color,
          },
        },
      ],
      [PYTHON_2D, `ax.step(${callback(xValues)}, ${callback(yValues)}, where="post")`],
      {
        xTitle,
        yTitle,
      },
    );
  });
  addChart(
    "area",
    "line",
    "Area (stacked)",
    "Miền (xếp chồng)",
    "area",
    [
      ...XY_COLUMNS,
      dataColumn("y2", "Second Y (optional)", "Cột Y thứ hai (tuỳ chọn)", 2, {
        optional: true,
      }),
    ],
    (item) => {
      const items = item.v.y2 >= 0 ? ["x", "y", "y2"] : ["x", "y"];
      const [x, ...columns] = readColumns(item, ...items);
      const names = columnNames(item, ...items);
      return figure(
        0,
        names.slice(1).join(" + "),
        columns.map((column, index) => ({
          type: "scatter",
          mode: "lines",
          x,
          y: column,
          name: names[index + 1],
          stackgroup: "a",
        })),
        [PYTHON_2D, `ax.stackplot(${callback(x)}, ${columns.map(callback).join(", ")})`],
        {
          xTitle: names[0],
        },
      );
    },
  );
  addChart("plot3", "line", "3D line", "Đường 3D", "line3d", XYZ_COLUMNS, (item) => {
    const [xValues, yValues, zValues] = readColumns(item, "x", "y", "z");
    const names = columnNames(item, "x", "y", "z");
    return figure(
      0,
      names.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "lines",
          x: xValues,
          y: yValues,
          z: zValues,
          line: {
            color: item.color,
            width: 4,
          },
        },
      ],
      [...fig, `ax.plot(${callback(xValues)}, ${callback(yValues)}, ${callback(zValues)})`],
      {
        layout: sceneAxes(...names),
      },
    );
  });
  addChart("scatter3", "scatter", "3D scatter", "Phân tán 3D", "scatter3d", XYZ_COLUMNS, (item) => {
    const [xValues, yValues, zValues] = readColumns(item, "x", "y", "z");
    const names = columnNames(item, "x", "y", "z");
    return figure(
      0,
      names.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "markers",
          x: xValues,
          y: yValues,
          z: zValues,
          marker: {
            color: item.color,
            size: 4,
          },
        },
      ],
      [...fig, `ax.scatter(${callback(xValues)}, ${callback(yValues)}, ${callback(zValues)})`],
      {
        layout: sceneAxes(...names),
      },
    );
  });
  const bubbleSizes = (values) => {
    const maximum = Math.max(...values.map(Math.abs)) || 1;
    return values.map((value) => 8 + Math.sqrt(Math.abs(value) / maximum) * 40);
  };
  function spreadPoints(values) {
    const ratio = (Math.max(...values) - Math.min(...values) || 1) / 40;
    const map = new Map();
    return values.map((value) => {
      const rounded = Math.round(value / ratio);
      const entry = map.get(rounded) || 0;
      map.set(rounded, entry + 1);
      return (entry % 2 ? 1 : -1) * Math.ceil(entry / 2) * 0.04;
    });
  }
  addChart(
    "bubble",
    "scatter",
    "Bubble",
    "Bong bóng",
    "bubble",
    [...XY_COLUMNS, dataColumn("s", "Size column", "Cột kích thước", 2)],
    (item) => {
      const [xValues, yValues, sValues] = readColumns(item, "x", "y", "s");
      const names = columnNames(item, "x", "y", "s");
      return figure(
        0,
        `${names[1]} / ${names[0]} (${names[2]})`,
        [
          {
            type: "scatter",
            mode: "markers",
            x: xValues,
            y: yValues,
            text: sValues,
            marker: {
              size: bubbleSizes(sValues),
              color: item.color,
              opacity: 0.55,
            },
          },
        ],
        [
          PYTHON_2D,
          `ax.scatter(${callback(xValues)}, ${callback(yValues)}, s=${callback(bubbleSizes(sValues).map((value) => value * value))}, alpha=0.55)`,
        ],
        {
          xTitle: names[0],
          yTitle: names[1],
        },
      );
    },
  );
  addChart(
    "bubble3",
    "scatter",
    "3D bubble",
    "Bong bóng 3D",
    "bubble3d",
    [...XYZ_COLUMNS, dataColumn("s", "Size column", "Cột kích thước", 3)],
    (item) => {
      const [xValues, yValues, zValues, sValues] = readColumns(item, "x", "y", "z", "s");
      const names = columnNames(item, "x", "y", "z");
      return figure(
        0,
        names.join(" – "),
        [
          {
            type: "scatter3d",
            mode: "markers",
            x: xValues,
            y: yValues,
            z: zValues,
            marker: {
              size: bubbleSizes(sValues).map((value) => value / 2),
              color: item.color,
              opacity: 0.55,
            },
          },
        ],
        [
          ...fig,
          `ax.scatter(${callback(xValues)}, ${callback(yValues)}, ${callback(zValues)}, s=${callback(bubbleSizes(sValues).map((value) => (value * value) / 4))}, alpha=0.55)`,
        ],
        {
          layout: sceneAxes(...names),
        },
      );
    },
  );
  const groupInput = dataColumn("g", "Group column (optional)", "Cột nhóm (tuỳ chọn)", 0, {
    optional: true,
    any: true,
  });
  function readGroups(context, kept) {
    const validLabels =
      context.v.g >= 0 ? context.text(context.v.g).filter((label, index) => kept[index]) : null;
    const list = validLabels ? unique(validLabels) : [""];
    return {
      g: validLabels,
      list,
      at: (index) => (validLabels ? list.indexOf(validLabels[index]) : 0),
    };
  }
  addChart(
    "swarm",
    "scatter",
    "Swarm chart",
    "Biểu đồ swarm",
    "swarm",
    [dataColumn("y", "Value column", "Cột giá trị", 0), groupInput],
    (context) => {
      const columns = readColumns(context, "y");
      const [y] = columns;
      const groups = readGroups(context, columns.keep);
      limitPoints(context, y, 5000);
      const arrayResult = Array(y.length);
      groups.list.forEach((item, index) => {
        const validIndexes = y
          .map((item, index) => index)
          .filter((position) => groups.at(position) === index);
        spreadPoints(validIndexes.map((validIndex) => y[validIndex])).forEach(
          (item, position) =>
            (arrayResult[validIndexes[position]] = index + Math.max(-0.45, Math.min(0.45, item))),
        );
      });
      return figure(
        0,
        columnNames(context, "y")[0],
        [
          {
            type: "scatter",
            mode: "markers",
            x: arrayResult,
            y,
            marker: {
              color: arrayResult.map((item, index) => SERIES_COLORS[groups.at(index) % 8]),
              size: 7,
            },
          },
        ],
        [PYTHON_2D, `ax.scatter(${callback(arrayResult)}, ${callback(y)}, s=14)`],
        {
          layout: {
            xaxis: {
              tickvals: groups.list.map((item, index) => index),
              ticktext: groups.list.map(context.safe),
            },
          },
        },
      );
    },
  );
  addChart("swarm3", "scatter", "3D swarm", "Biểu đồ swarm 3D", "swarm3d", XYZ_COLUMNS, (context) => {
    const [xValues, yValues, zValues] = readColumns(context, "x", "y", "z");
    const names = columnNames(context, "x", "y", "z");
    limitPoints(context, zValues, 5000);
    const sorted = unique(xValues)
      .map(Number)
      .sort((first, second) => first - second);
    const total = sorted
      .slice(1)
      .reduce((total, value, index) => Math.min(total, value - sorted[index]), Infinity);
    const total2 = Number.isFinite(total) ? total : 1;
    const spreadPointsResult = spreadPoints(zValues);
    const totals = xValues.map(
      (xValue, index) => xValue + Math.max(-0.4, Math.min(0.4, spreadPointsResult[index])) * total2,
    );
    context.note(
      "X positions are jittered sideways to show overlapping points.",
      "Vị trí X được xê dịch nhẹ để thấy các điểm trùng nhau.",
    );
    return figure(
      0,
      names.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "markers",
          x: totals,
          y: yValues,
          z: zValues,
          marker: {
            size: 3,
            color: context.color,
          },
        },
      ],
      [...fig, `ax.scatter(${callback(totals)}, ${callback(yValues)}, ${callback(zValues)})`],
      {
        layout: sceneAxes(...names),
      },
    );
  });
  addChart(
    "binscatter",
    "scatter",
    "Binned scatter",
    "Mật độ điểm theo ô (binned scatter)",
    "binned",
    XY_COLUMNS,
    (value) => {
      const [xValues, yValues] = readColumns(value, "x", "y");
      const [xTitle, yTitle] = columnNames(value, "x", "y");
      return figure(
        0,
        `${yTitle} / ${xTitle}`,
        [
          {
            type: "histogram2d",
            x: xValues,
            y: yValues,
            colorscale: window.HEATSCALE,
          },
        ],
        [
          PYTHON_2D,
          `im = ax.hist2d(${callback(xValues)}, ${callback(yValues)}, bins=30, cmin=1)`,
          "fig.colorbar(im[3])",
        ],
        {
          xTitle,
          yTitle,
        },
      );
    },
  );
  const matrixInputs = [
    num("max", "Columns used (numeric, from the left)", "Số cột dùng (cột số, từ trái sang)", 10),
  ];
  function readMatrix(context, limit) {
    const idx = context.head
      .map((item, index) => index)
      .filter((index) => context.isNum(index))
      .slice(0, limit || Math.max(2, Math.floor(Number(context.v.max)) || 10));
    if (idx.length < 2) {
      context.fail("Needs at least 2 numeric columns.", "Cần ít nhất 2 cột số.");
    }
    const numbers = idx.map((item) => context.num(item));
    const rows = numbers[0]
      .map((item, index) => numbers.map((number) => number[index]))
      .filter((numberEntry) => numberEntry.every((value) => value !== null));
    if (rows.length < 2) {
      context.fail("Needs at least 2 complete rows.", "Cần ít nhất 2 dòng đủ số.");
    }
    return {
      idx,
      rows,
      labels: idx.map((item) => context.safe(context.head[item])),
      cols: idx.map((item, index) => rows.map((row) => row[index])),
    };
  }
  addChart(
    "spy",
    "scatter",
    "Sparsity pattern",
    "Mẫu ô khác 0 (spy)",
    "sparsity",
    matrixInputs,
    (context) => {
      const matrix = readMatrix(context, 200);
      const x = [];
      const y = [];
      matrix.rows.forEach((row, index) =>
        row.forEach((value, position) => {
          if (value !== 0) {
            x.push(position + 1);
            y.push(index + 1);
          }
        }),
      );
      context.stat("Non-zero cells", "Số ô khác 0", String(x.length));
      return figure(
        0,
        context.tr("Sparsity pattern", "Mẫu ô khác 0"),
        [
          {
            type: "scatter",
            mode: "markers",
            x,
            y,
            marker: {
              symbol: "square",
              size: 7,
              color: context.color,
            },
          },
        ],
        [PYTHON_2D, `ax.spy(np.array(${callback(matrix.rows)}), aspect="auto")`],
        {
          layout: {
            yaxis: {
              autorange: "reversed",
            },
          },
          xTitle: context.tr("Column", "Cột"),
          yTitle: context.tr("Row", "Dòng"),
        },
      );
    },
  );
  addChart(
    "gscatter",
    "scatter",
    "Scatter by group",
    "Phân tán theo nhóm",
    "grouped",
    [
      ...XY_COLUMNS,
      dataColumn("g", "Group column", "Cột nhóm", 0, {
        any: true,
      }),
    ],
    (context) => {
      const columns = readColumns(context, "x", "y");
      const [values, values2] = columns;
      const groups = readGroups(context, columns.keep);
      const [xTitle, yTitle] = columnNames(context, "x", "y");
      if (groups.list.length > 30) {
        context.fail("Too many groups (max 30).", "Quá nhiều nhóm (tối đa 30).");
      }
      const records = groups.list.map((name, index) => ({
        type: "scatter",
        mode: "markers",
        name,
        x: values.filter((value, position) => groups.at(position) === index),
        y: values2.filter((value, position) => groups.at(position) === index),
        marker: {
          color: SERIES_COLORS[index % 8],
        },
      }));
      return figure(
        0,
        `${yTitle} / ${xTitle}`,
        records,
        [
          PYTHON_2D,
          ...records.map(
            (record) =>
              `ax.scatter(${callback(record.x)}, ${callback(record.y)}, label=${callback(String(record.name))})`,
          ),
          "ax.legend()",
        ],
        {
          xTitle,
          yTitle,
        },
      );
    },
  );
  addChart(
    "hist2",
    "data",
    "Bivariate histogram",
    "Histogram hai biến",
    "histogram2d",
    XY_COLUMNS,
    (value) => {
      const [xValues, yValues] = readColumns(value, "x", "y");
      const [xTitle, yTitle] = columnNames(value, "x", "y");
      const makeBins = (values) => {
        const minimum = Math.min(...values);
        const statistic = (Math.max(...values) - minimum) / 12 || 1;
        return {
          lo: minimum,
          w: statistic,
          bin: (value) => Math.min(11, Math.floor((value - minimum) / statistic)),
        };
      };
      const bins = makeBins(xValues);
      const yValuesBins = makeBins(yValues);
      const z = Array.from(
        {
          length: 12,
        },
        () => Array(12).fill(0),
      );
      xValues.forEach((xValue, index) => z[yValuesBins.bin(yValues[index])][bins.bin(xValue)]++);
      const totals = z[0].map((item, index) => bins.lo + bins.w * (index + 0.5));
      const totals2 = z.map((item, index) => yValuesBins.lo + yValuesBins.w * (index + 0.5));
      return figure(
        0,
        `${yTitle} × ${xTitle}`,
        [
          {
            type: "heatmap",
            x: totals,
            y: totals2,
            z,
            colorscale: window.HEATSCALE,
            texttemplate: "%{z}",
          },
        ],
        [PYTHON_2D, `ax.hist2d(${callback(xValues)}, ${callback(yValues)}, bins=12)`],
        {
          xTitle,
          yTitle,
        },
      );
    },
  );
  addChart(
    "scatterhist",
    "data",
    "Scatter with histograms",
    "Phân tán kèm histogram",
    "marginal",
    XY_COLUMNS,
    (item) => {
      const [xValues, yValues] = readColumns(item, "x", "y");
      const [xTitle, yTitle] = columnNames(item, "x", "y");
      const items = [
        {
          type: "scatter",
          mode: "markers",
          x: xValues,
          y: yValues,
          marker: {
            color: item.color,
          },
        },
        {
          type: "histogram",
          x: xValues,
          yaxis: "y2",
          marker: {
            color: "#9AC8EC",
          },
        },
        {
          type: "histogram",
          y: yValues,
          xaxis: "x2",
          marker: {
            color: "#9AC8EC",
          },
        },
      ];
      return figure(
        0,
        `${yTitle} / ${xTitle}`,
        items,
        [
          'fig, ax = plt.subplot_mosaic([["t", "."], ["m", "r"]], width_ratios=[4, 1], height_ratios=[1, 4], figsize=(8, 8))',
          `ax["m"].scatter(${callback(xValues)}, ${callback(yValues)})`,
          `ax["t"].hist(${callback(xValues)})`,
          `ax["r"].hist(${callback(yValues)}, orientation="horizontal")`,
        ],
        {
          legend: false,
          layout: {
            xaxis: {
              domain: [0, 0.82],
            },
            yaxis: {
              domain: [0, 0.78],
            },
            xaxis2: {
              domain: [0.85, 1],
              nticks: 3,
            },
            yaxis2: {
              domain: [0.84, 1],
              nticks: 3,
            },
            bargap: 0.05,
          },
          xTitle,
          yTitle,
        },
      );
    },
  );
  const drawViolin = (isSwarm) => (value) => {
    const columns = readColumns(value, "y");
    const [values] = columns;
    const groups = readGroups(value, columns.keep);
    const settings = groups.list.map((item, index) =>
      Object.assign(
        {
          type: "violin",
          name: item || columnNames(value, "y")[0],
          line: {
            color: SERIES_COLORS[index % 8],
          },
        },
        {
          y: values.filter((value, position) => groups.at(position) === index),
        },
        isSwarm
          ? {
              x: undefined,
              side: "positive",
              points: "all",
              pointpos: -0.6,
              jitter: 0.5,
              box: {
                visible: true,
              },
            }
          : {
              box: {
                visible: true,
              },
              points: false,
            },
      ),
    );
    return figure(
      0,
      columnNames(value, "y")[0],
      settings,
      [
        PYTHON_2D,
        `ax.violinplot([${settings.map((setting) => callback(setting.y)).join(", ")}], showmedians=True)`,
        ...(isSwarm
          ? settings.map(
              (setting, index) =>
                `ax.scatter(np.random.uniform(${index + 0.65}, ${index + 0.85}, ${setting.y.length}), ${callback(setting.y)}, s=8)`,
            )
          : []),
      ],
      {
        legend: false,
      },
    );
  };
  function countLabels(context) {
    const labels = context.text(context.v.l);
    const valValues = context.v.val >= 0 ? context.num(context.v.val) : null;
    const map = new Map();
    labels.forEach((label, index) => {
      if (label !== "" && (!valValues || valValues[index] !== null)) {
        map.set(label, (map.get(label) || 0) + (valValues ? valValues[index] : 1));
      }
    });
    const sortedItems = [...map].sort((first, second) => second[1] - first[1]);
    if (!sortedItems.length || !!sortedItems.some(([, value]) => value < 0)) {
      context.fail("Needs names and non-negative values.", "Cần cột tên và giá trị không âm.");
    }
    return {
      labels: sortedItems.map((sortedItem) => sortedItem[0]),
      values: sortedItems.map((sortedItem) => sortedItem[1]),
    };
  }
  addChart(
    "violin",
    "data",
    "Violin plot",
    "Biểu đồ violin",
    "violin",
    [dataColumn("y", "Value column", "Cột giá trị", 0), groupInput],
    drawViolin(false),
  );
  addChart(
    "raincloud",
    "data",
    "Raincloud plot",
    "Biểu đồ đám mây mưa",
    "raincloud",
    [dataColumn("y", "Value column", "Cột giá trị", 0), groupInput],
    drawViolin(true),
  );
  const labelInputs = [
    dataColumn("l", "Name column", "Cột tên", 0, {
      any: true,
    }),
    dataColumn("val", "Value column (none = count rows)", "Cột giá trị (không = đếm dòng)", 0, {
      optional: true,
    }),
  ];
  function placeCloud(words) {
    const list = [];
    for (const word of words) {
      let x = 0;
      let y = 0;
      for (let step = 0; step < 4000; step++) {
        const product = step * 0.3;
        const product2 = product * 1.2;
        x = product2 * Math.cos(product);
        y = product2 * Math.sin(product) * 0.6;
        if (
          !list.some((item) =>
            word.r
              ? Math.hypot(item.x - x, item.y - y) < item.r + word.r + 1
              : Math.abs(item.x - x) * 2 < item.w + word.w && Math.abs(item.y - y) * 2 < item.h + word.h,
          )
        ) {
          break;
        }
      }
      list.push(
        Object.assign(
          {
            x,
            y,
          },
          word,
        ),
      );
    }
    return list;
  }
  addChart("donut", "data", "Donut chart", "Biểu đồ vành khuyên", "donut", labelInputs, (context) => {
    const countLabelsResult = countLabels(context);
    return figure(
      0,
      columnNames(context, "l")[0],
      [
        {
          type: "pie",
          hole: 0.55,
          labels: countLabelsResult.labels.map(context.safe),
          values: countLabelsResult.values,
        },
      ],
      [
        PYTHON_2D,
        `ax.pie(${callback(countLabelsResult.values)}, labels=${callback(countLabelsResult.labels)}, autopct="%1.1f%%", wedgeprops={"width": 0.45})`,
      ],
      {
        legend: true,
      },
    );
  });
  const xaxis = {
    visible: false,
    scaleanchor: undefined,
  };
  addChart("wordcloud", "data", "Word cloud", "Đám mây chữ", "wordcloud", labelInputs, (context) => {
    const countLabelsResult = countLabels(context);
    const firstValue = countLabelsResult.values[0] || 1;
    const placeCloudResult = placeCloud(
      countLabelsResult.labels.slice(0, 80).map((row, index) => {
        const size = 12 + Math.sqrt(countLabelsResult.values[index] / firstValue) * 34;
        return {
          l: row,
          size,
          w: (row.length * size * 0.62) / 3,
          h: size / 2.2,
        };
      }),
    );
    return figure(
      0,
      columnNames(context, "l")[0],
      [
        {
          type: "scatter",
          mode: "text",
          x: placeCloudResult.map((item) => item.x),
          y: placeCloudResult.map((item) => item.y),
          text: placeCloudResult.map((item) => context.safe(item.l)),
          textfont: {
            size: placeCloudResult.map((item) => item.size),
            color: placeCloudResult.map((item, index) => SERIES_COLORS[index % 8]),
          },
          hovertext: countLabelsResult.values,
          hoverinfo: "text",
        },
      ],
      [
        PYTHON_2D,
        ...placeCloudResult.map(
          (item, index) =>
            `ax.text(${item.x}, ${item.y}, ${callback(item.l)}, fontsize=${item.size * 0.75}, ha="center", va="center", color="${SERIES_COLORS[index % 8]}")`,
        ),
        `ax.set_xlim(${Math.min(...placeCloudResult.map((item) => item.x - item.w))}, ${Math.max(...placeCloudResult.map((item) => item.x + item.w))})`,
        `ax.set_ylim(${Math.min(...placeCloudResult.map((item) => item.y - item.h))}, ${Math.max(...placeCloudResult.map((item) => item.y + item.h))})`,
        'ax.axis("off")',
      ],
      {
        layout: {
          xaxis,
          yaxis: xaxis,
        },
      },
    );
  });
  addChart(
    "bubblecloud",
    "data",
    "Bubble cloud",
    "Đám mây bong bóng",
    "bubblecloud",
    labelInputs,
    (context) => {
      const countLabelsResult = countLabels(context);
      const firstValue = countLabelsResult.values[0] || 1;
      const placeCloudResult = placeCloud(
        countLabelsResult.labels.slice(0, 80).map((item, index) => ({
          l: item,
          v: countLabelsResult.values[index],
          r: 6 + Math.sqrt(countLabelsResult.values[index] / firstValue) * 26,
        })),
      );
      const shapes = placeCloudResult.map((item, index) => ({
        type: "circle",
        x0: item.x - item.r,
        x1: item.x + item.r,
        y0: item.y - item.r,
        y1: item.y + item.r,
        fillcolor: SERIES_COLORS[index % 8],
        opacity: 0.35,
        line: {
          width: 0,
        },
      }));
      const maximum = Math.max(...placeCloudResult.map((item) => Math.hypot(item.x, item.y) + item.r));
      return figure(
        0,
        columnNames(context, "l")[0],
        [
          {
            type: "scatter",
            mode: "text",
            x: placeCloudResult.map((item) => item.x),
            y: placeCloudResult.map((item) => item.y),
            text: placeCloudResult.map((item) => context.safe(item.l)),
            hovertext: placeCloudResult.map((item) => String(item.v)),
            hoverinfo: "text",
          },
        ],
        [
          PYTHON_2D,
          ...placeCloudResult.flatMap((item, index) => [
            `ax.add_patch(plt.Circle((${item.x}, ${item.y}), ${item.r}, alpha=0.35, color="${SERIES_COLORS[index % 8]}"))`,
            `ax.text(${item.x}, ${item.y}, ${callback(item.l)}, ha="center")`,
          ]),
          `ax.set_xlim(${-maximum}, ${maximum}); ax.set_ylim(${-maximum}, ${maximum}); ax.set_aspect("equal"); ax.axis("off")`,
        ],
        {
          layout: {
            shapes,
            xaxis: {
              visible: false,
              range: [-maximum, maximum],
            },
            yaxis: {
              visible: false,
              range: [-maximum, maximum],
              scaleanchor: "x",
            },
          },
        },
      );
    },
  );
  addChart(
    "heatmap",
    "data",
    "Heatmap",
    "Bản đồ nhiệt",
    "heatmap",
    [
      dataColumn("a", "Column names (X)", "Cột làm trục X", 0, {
        any: true,
      }),
      dataColumn("b", "Row names (Y)", "Cột làm trục Y", 1, {
        any: true,
      }),
      dataColumn("val", "Value column (none = count)", "Cột giá trị (không = đếm)", 0, {
        optional: true,
      }),
    ],
    (context) => {
      const labels = context.text(context.v.a);
      const baseLabels = context.text(context.v.b);
      const valValues = context.v.val >= 0 ? context.num(context.v.val) : null;
      const uniqueLabels = unique(labels.filter(Boolean));
      const uniqueLabels2 = unique(baseLabels.filter(Boolean));
      if (uniqueLabels.length > 100 || uniqueLabels2.length > 100) {
        context.fail("Too many different names (max 100).", "Quá nhiều tên khác nhau (tối đa 100).");
      }
      const fillResults = uniqueLabels2.map(() => Array(uniqueLabels.length).fill(null));
      labels.forEach((label, index) => {
        const position = uniqueLabels.indexOf(label);
        const labelPosition = uniqueLabels2.indexOf(baseLabels[index]);
        if (position >= 0 && labelPosition >= 0 && (!valValues || valValues[index] !== null)) {
          fillResults[labelPosition][position] =
            (fillResults[labelPosition][position] || 0) + (valValues ? valValues[index] : 1);
        }
      });
      context.note("Rows with the same pair are added together.", "Các dòng trùng cặp được cộng lại.");
      return figure(
        0,
        columnNames(context, "a", "b").join(" × "),
        [
          {
            type: "heatmap",
            x: uniqueLabels.map(context.safe),
            y: uniqueLabels2.map(context.safe),
            z: fillResults,
            colorscale: window.HEATSCALE,
            texttemplate: "%{z}",
          },
        ],
        [
          PYTHON_2D,
          `im = ax.imshow(np.array(${callback(fillResults)}, dtype=float), aspect="auto")`,
          `ax.set_xticks(range(${uniqueLabels.length}), ${callback(uniqueLabels)})`,
          `ax.set_yticks(range(${uniqueLabels2.length}), ${callback(uniqueLabels2)})`,
          "fig.colorbar(im)",
        ],
        {
          layout: {
            xaxis: {
              type: "category",
            },
            yaxis: {
              type: "category",
            },
          },
        },
      );
    },
  );
  addChart(
    "parallel",
    "data",
    "Parallel coordinates",
    "Toạ độ song song",
    "parallel",
    matrixInputs,
    (context) => {
      const matrix = readMatrix(context);
      const items = matrix.cols.map((col) => [Math.min(...col), Math.max(...col)]);
      const tickvals = matrix.labels.map((label, index) => index);
      const difference = items[0][1] - items[0][0] || 1;
      const colorAt = (value) => {
        const HEATSCALE = window.HEATSCALE;
        const minimum = Math.min(
          HEATSCALE.length - 1,
          Math.max(0, Math.round(((value - items[0][0]) / difference) * (HEATSCALE.length - 1))),
        );
        if (Array.isArray(HEATSCALE[minimum])) {
          return HEATSCALE[minimum][1];
        } else {
          return HEATSCALE[minimum];
        }
      };
      const records = matrix.rows.slice(0, 500).map((row) => ({
        type: "scatter",
        mode: "lines",
        x: tickvals,
        y: row.map((value, index) => (value - items[index][0]) / (items[index][1] - items[index][0] || 1)),
        text: row.map(String),
        hoverinfo: "text",
        line: {
          color: colorAt(row[0]),
          width: 1,
        },
        showlegend: false,
      }));
      if (matrix.rows.length > 500) {
        context.note("Only the first 500 rows are drawn.", "Chỉ vẽ 500 dòng đầu.");
      }
      return figure(
        0,
        "Parallel coordinates",
        records,
        [
          PYTHON_2D,
          `M = np.array(${callback(matrix.rows)}, dtype=float)`,
          "Z = (M - M.min(0)) / np.where(np.ptp(M, 0) == 0, 1, np.ptp(M, 0))",
          "ax.plot(Z.T, alpha=0.5)",
          `ax.set_xticks(range(${matrix.idx.length}), ${callback(matrix.labels)})`,
        ],
        {
          legend: false,
          layout: {
            margin: {
              t: 110,
              r: 60,
              b: 90,
              l: 70,
            },
            xaxis: {
              tickvals,
              ticktext: matrix.labels.map(
                (label, index) =>
                  `${context.safe(label)}<br>${context.fmt(items[index][0])} … ${context.fmt(items[index][1])}`,
              ),
            },
            yaxis: {
              showticklabels: false,
            },
          },
        },
      );
    },
  );
  addChart(
    "plotmatrix",
    "data",
    "Scatter matrix",
    "Ma trận phân tán",
    "matrix",
    [...matrixInputs, groupInput],
    (context) => {
      const matrix = readMatrix(context, Math.min(8, Math.max(2, Number(context.v.max) || 6)));
      const values =
        context.v.g >= 0
          ? (() => {
              const numbers = matrix.idx.map((item) => context.num(item));
              return context
                .text(context.v.g)
                .filter((label, index) => numbers.every((number) => number[index] !== null));
            })()
          : null;
      const uniqueValues = values ? unique(values) : [];
      const rows = matrix.cols.length;
      const color = values
        ? values.map((value) => SERIES_COLORS[uniqueValues.indexOf(value) % 8])
        : context.color;
      const list = [];
      const layout = {
        grid: {
          rows,
          columns: rows,
          pattern: "independent",
        },
        height: Math.max(520, rows * 125),
        showlegend: false,
        margin: {
          t: 60,
          r: 20,
          b: 60,
          l: 70,
        },
      };
      for (let index = 0; index < rows; index++) {
        for (let index2 = 0; index2 < rows; index2++) {
          const total = index * rows + index2 + 1;
          const text = total === 1 ? "" : String(total);
          list.push(
            index === index2
              ? {
                  type: "histogram",
                  x: matrix.cols[index],
                  xaxis: "x" + text,
                  yaxis: "y" + text,
                  marker: {
                    color: "#9AC8EC",
                  },
                  hoverinfo: "x+y",
                }
              : {
                  type: "scatter",
                  mode: "markers",
                  x: matrix.cols[index2],
                  y: matrix.cols[index],
                  xaxis: "x" + text,
                  yaxis: "y" + text,
                  marker: {
                    size: 4,
                    color,
                  },
                  name: `${matrix.labels[index2]} / ${matrix.labels[index]}`,
                },
          );
          layout["xaxis" + text] = Object.assign(
            {
              nticks: 4,
            },
            index === rows - 1
              ? {
                  title: {
                    text: matrix.labels[index2],
                  },
                }
              : {},
          );
          layout["yaxis" + text] = {
            nticks: 3,
          };
          if (index2 === 0) {
            layout["yaxis" + text] = Object.assign(layout["yaxis" + text] || {}, {
              title: {
                text: matrix.labels[index],
              },
            });
          }
        }
      }
      return figure(
        0,
        context.tr("Scatter matrix", "Ma trận phân tán"),
        list,
        [
          `M = np.array(${callback(matrix.rows)}, dtype=float)`,
          `n = ${matrix.idx.length}`,
          "fig, axes = plt.subplots(n, n, figsize=(9, 9))",
          "for i in range(n):\n    for j in range(n):\n        axes[i][j].hist(M[:, i]) if i == j else axes[i][j].scatter(M[:, j], M[:, i], s=6)",
        ],
        {
          layout,
        },
      );
    },
  );
  addChart("andrews", "data", "Andrews curves", "Đường cong Andrews", "andrews", matrixInputs, (value) => {
    const matrix = readMatrix(value);
    limitPoints(value, matrix.rows, 500);
    const grid = linspace(0, 1, 101);
    const totals = matrix.rows.map((row) =>
      grid.map((value) =>
        row.reduce(
          (total, amount, index) =>
            total +
            amount *
              (index === 0
                ? Math.SQRT1_2
                : (index % 2 ? Math.sin : Math.cos)(Math.PI * 2 * Math.ceil(index / 2) * value)),
          0,
        ),
      ),
    );
    return figure(
      0,
      "Andrews plot",
      totals.map((total) => ({
        type: "scatter",
        mode: "lines",
        x: grid,
        y: total,
        line: {
          width: 1,
        },
        opacity: 0.6,
      })),
      [PYTHON_2D, `for y in ${callback(totals)}:\n    ax.plot(${callback(grid)}, y, lw=1, alpha=0.6)`],
      {
        legend: false,
        xTitle: "t",
      },
    );
  });
  addChart("glyph", "data", "Star glyphs", "Hình sao (glyph)", "glyph / star", matrixInputs, (context) => {
    const matrix = readMatrix(context);
    limitPoints(context, matrix.rows, 100);
    const mapped = matrix.cols.map((col) => {
      const minimum = Math.min(...col);
      const difference = Math.max(...col) - minimum || 1;
      return col.map((value) => 0.1 + ((value - minimum) * 0.9) / difference);
    });
    const upper = Math.ceil(Math.sqrt(matrix.rows.length));
    const idxCount = matrix.idx.length;
    const mapped2 = matrix.rows.map((row, index) => {
      const product = (index % upper) * 2.4;
      const lowerProduct = -Math.floor(index / upper) * 2.4;
      const grid = linspace(0, Math.PI * 2, idxCount + 1);
      return {
        type: "scatter",
        mode: "lines",
        fill: "toself",
        name: String(index + 1),
        x: grid.map((item, position) => product + mapped[position % idxCount][index] * Math.cos(item)),
        y: grid.map((item, position) => lowerProduct + mapped[position % idxCount][index] * Math.sin(item)),
      };
    });
    context.note(
      `Spokes, counter-clockwise from the right: ${matrix.idx.map((item) => context.head[item]).join(", ")}`,
      `Các cánh, ngược kim đồng hồ từ bên phải: ${matrix.idx.map((item) => context.head[item]).join(", ")}`,
    );
    return figure(
      0,
      "Glyph plot",
      mapped2,
      [
        PYTHON_2D,
        ...mapped2.map((item) => `ax.fill(${callback(item.x)}, ${callback(item.y)}, alpha=0.5)`),
        'ax.set_aspect("equal"); ax.axis("off")',
      ],
      {
        legend: false,
        layout: {
          xaxis: {
            visible: false,
          },
          yaxis: {
            visible: false,
            scaleanchor: "x",
          },
          annotations: matrix.rows.map((row, index) => ({
            x: (index % upper) * 2.4,
            y: -Math.floor(index / upper) * 2.4 - 1.15,
            text: String(index + 1),
            showarrow: false,
          })),
        },
      },
    );
  });
  addChart("biplot", "data", "PCA biplot", "Biplot (PCA)", "pca + biplot", matrixInputs, (context) => {
    const matrix = readMatrix(context);
    const mapped = matrix.cols.map((col) => {
      const ratio = col.reduce((total, value) => total + value, 0) / col.length;
      const root =
        Math.sqrt(col.reduce((total, value) => total + (value - ratio) ** 2, 0) / (col.length - 1)) || 1;
      return col.map((value) => (value - ratio) / root);
    });
    const rowCount = matrix.rows.length;
    const values = (function (ratios) {
      const ratioCount = ratios.length;
      const parts = ratios.map((ratio) => ratio.slice());
      const mapped = ratios.map((ratio, index) =>
        ratios.map((ratio, position) => (index === position ? 1 : 0)),
      );
      for (let step = 0; step < 60; step++) {
        for (let index = 0; index < ratioCount; index++) {
          for (let index2 = index + 1; index2 < ratioCount; index2++) {
            if (Math.abs(parts[index][index2]) < 1e-14) {
              continue;
            }
            const product =
              Math.atan2(parts[index][index2] * 2, parts[index2][index2] - parts[index][index]) * 0.5;
            const cosine = Math.cos(product);
            const sine = Math.sin(product);
            for (let index3 = 0; index3 < ratioCount; index3++) {
              const partEntry = parts[index3][index];
              const partEntry2 = parts[index3][index2];
              parts[index3][index] = cosine * partEntry - sine * partEntry2;
              parts[index3][index2] = sine * partEntry + cosine * partEntry2;
            }
            for (let index3 = 0; index3 < ratioCount; index3++) {
              const partEntry = parts[index][index3];
              const partEntry2 = parts[index2][index3];
              parts[index][index3] = cosine * partEntry - sine * partEntry2;
              parts[index2][index3] = sine * partEntry + cosine * partEntry2;
              const previous = mapped[index3][index];
              const current = mapped[index3][index2];
              mapped[index3][index] = cosine * previous - sine * current;
              mapped[index3][index2] = sine * previous + cosine * current;
            }
          }
        }
      }
      return parts
        .map((part, index) => ({
          value: part[index],
          vector: mapped.map((row) => row[index]),
        }))
        .sort((first, second) => second.value - first.value);
    })(
      mapped.map((row) =>
        mapped.map(
          (row2) => row.reduce((total, value, index) => total + value * row2[index], 0) / (rowCount - 1),
        ),
      ),
    );
    const total = values.reduce((total, value) => total + value.value, 0);
    if (!(total > 0)) {
      context.fail(
        "Every column is constant, so there is nothing to separate.",
        "Mọi cột đều là hằng số nên không có gì để phân tách.",
      );
    }
    const projectRow = (index) =>
      mapped[0].map((item, position) =>
        mapped.reduce((total, row, index2) => total + row[position] * values[index].vector[index2], 0),
      );
    const projectRowResult = projectRow(0);
    const projectRowResult2 = projectRow(1);
    const maximum = Math.max(...projectRowResult.map(Math.abs), ...projectRowResult2.map(Math.abs)) || 1;
    context.stat(
      "Variance explained PC1 / PC2",
      "Phương sai giải thích PC1 / PC2",
      `${((values[0].value * 100) / total).toFixed(1)}% / ${((values[1].value * 100) / total).toFixed(1)}%`,
    );
    context.note(
      "Columns are standardised (correlation PCA).",
      "Các cột đã chuẩn hoá (PCA theo tương quan).",
    );
    const records = matrix.labels.map((label, index) => ({
      l: label,
      x: values[0].vector[index] * maximum,
      y: values[1].vector[index] * maximum,
    }));
    const list = [];
    records.forEach((record) => {
      const product = maximum * 0.09 * (record.y < 0 ? -1 : 1);
      let y = record.y + product * 0.7;
      while (
        list.some(
          (item) =>
            Math.abs(item.x - record.x) < maximum * 0.45 && Math.abs(item.y - y) < Math.abs(product) * 0.95,
        )
      ) {
        y += product;
      }
      list.push({
        x: record.x,
        y,
        l: record.l,
      });
    });
    return figure(
      0,
      "PCA biplot",
      [
        {
          type: "scatter",
          mode: "markers",
          x: projectRowResult,
          y: projectRowResult2,
          marker: {
            color: "#9AC8EC",
          },
        },
        ...records.map((record) => ({
          type: "scatter",
          mode: "lines",
          x: [0, record.x],
          y: [0, record.y],
          line: {
            color: "#1C1C1C",
          },
        })),
        {
          type: "scatter",
          mode: "markers+text",
          marker: {
            opacity: 0,
          },
          x: list.map((item) => item.x),
          y: list.map((item) => item.y),
          text: list.map((item) => item.l),
          textposition: "middle center",
          hoverinfo: "skip",
        },
      ],
      [
        PYTHON_2D,
        `ax.scatter(${callback(projectRowResult)}, ${callback(projectRowResult2)})`,
        ...records.map(
          (record, index) =>
            `ax.plot([0, ${record.x}], [0, ${record.y}], color="red"); ax.text(${list[index].x}, ${list[index].y}, ${callback(record.l)}, ha="center", va="center")`,
        ),
      ],
      {
        legend: false,
        xTitle: "PC1",
        yTitle: "PC2",
      },
    );
  });
  addChart(
    "variability",
    "data",
    "Variability chart",
    "Biểu đồ biến thiên",
    "variability",
    [
      dataColumn("y", "Value column", "Cột giá trị", 2),
      dataColumn("g1", "Factor 1", "Yếu tố 1", 0, {
        any: true,
      }),
      dataColumn("g2", "Factor 2 (optional)", "Yếu tố 2 (tuỳ chọn)", 1, {
        optional: true,
        any: true,
      }),
    ],
    (context) => {
      const numbers = context.num(context.v.y);
      const labels = context.text(context.v.g1);
      const labels2 = context.v.g2 >= 0 ? context.text(context.v.g2) : labels.map(() => "");
      const mapped = labels.map((label, index) => (labels2[index] ? `${label} | ${labels2[index]}` : label));
      const uniqueKept = unique(mapped.filter((item, index) => numbers[index] !== null));
      if (uniqueKept.length > 100) {
        context.fail("Too many groups (max 100).", "Quá nhiều nhóm (tối đa 100).");
      }
      const y = uniqueKept.map((value) => {
        const validNumbers = numbers.filter((number, index) => number !== null && mapped[index] === value);
        return validNumbers.reduce((total, validNumber) => total + validNumber, 0) / validNumbers.length;
      });
      const validIndexes = mapped.map((item, index) => index).filter((index) => numbers[index] !== null);
      return figure(
        0,
        columnNames(context, "y")[0],
        [
          {
            type: "scatter",
            mode: "markers",
            name: "data",
            x: validIndexes.map((validIndex) => context.safe(mapped[validIndex])),
            y: validIndexes.map((validIndex) => numbers[validIndex]),
          },
          {
            type: "scatter",
            mode: "lines+markers",
            name: "mean",
            x: uniqueKept.map(context.safe),
            y,
            line: {
              color: "#1C1C1C",
            },
          },
        ],
        [
          PYTHON_2D,
          `ax.plot(${callback(validIndexes.map((validIndex) => mapped[validIndex]))}, ${callback(validIndexes.map((validIndex) => numbers[validIndex]))}, "o")`,
          `ax.plot(${callback(uniqueKept)}, ${callback(y)}, "s-", color="red")`,
        ],
        {
          layout: {
            xaxis: {
              type: "category",
            },
          },
        },
      );
    },
  );
  const barInputs = [
    dataColumn("x", "Name column", "Cột tên", 0, {
      any: true,
    }),
    dataColumn("y", "Value column", "Cột giá trị", 0),
    dataColumn("y2", "Second value (optional)", "Giá trị thứ hai (tuỳ chọn)", 1, {
      optional: true,
    }),
  ];
  function readBarSeries(context) {
    const xLabels = context.text(context.v.x);
    const numbers = context.num(context.v.y);
    const numbers2 = context.v.y2 >= 0 ? context.num(context.v.y2) : null;
    const labels = unique(xLabels.filter((label, index) => label !== "" && numbers[index] !== null));
    if (!labels.length) {
      context.fail("No data.", "Không có dữ liệu.");
    }
    if (labels.length > 200) {
      context.fail("Too many categories (max 200).", "Quá nhiều tên (tối đa 200).");
    }
    const sumByLabel = (numbers) =>
      labels.map((label) =>
        xLabels.reduce(
          (total, label2, index) =>
            total + (label2 === label && numbers[index] !== null ? numbers[index] : 0),
          0,
        ),
      );
    context.note("Rows with the same name are added together.", "Các dòng trùng tên được cộng lại.");
    const series = [
      {
        name: columnNames(context, "y")[0],
        v: sumByLabel(numbers),
      },
    ];
    if (numbers2) {
      series.push({
        name: columnNames(context, "y2")[0],
        v: sumByLabel(numbers2),
      });
    }
    return {
      labels,
      series,
    };
  }
  const drawGroupedBars = (isHorizontal, isStacked) => (context) => {
    const barSeries = readBarSeries(context);
    const mapped = barSeries.labels.map(context.safe);
    const records = barSeries.series.map((series, index) => ({
      type: "bar",
      name: series.name,
      orientation: isHorizontal ? "h" : "v",
      x: isHorizontal ? series.v : mapped,
      y: isHorizontal ? mapped : series.v,
      marker: {
        color: index ? SERIES_COLORS[index] : context.color,
      },
    }));
    const mapped2 = barSeries.series.map((series, index) => {
      const text =
        isStacked && index ? `, ${isHorizontal ? "left" : "bottom"}=${callback(barSeries.series[0].v)}` : "";
      const ratio = 0.8 / barSeries.series.length;
      const text2 =
        isStacked || barSeries.series.length === 1
          ? `np.arange(${barSeries.labels.length})`
          : `np.arange(${barSeries.labels.length}) + ${(index - 0.5) * ratio}`;
      return `ax.${isHorizontal ? "barh" : "bar"}(${text2}, ${callback(series.v)}, ${isStacked || barSeries.series.length === 1 ? 0.8 : ratio}, label=${callback(series.name)}${text})`;
    });
    return figure(
      0,
      barSeries.series.map((series) => series.name).join(" + "),
      records,
      [
        PYTHON_2D,
        ...mapped2,
        `ax.set_${isHorizontal ? "y" : "x"}ticks(range(${barSeries.labels.length}), ${callback(barSeries.labels)})`,
        "ax.legend()",
      ],
      {
        layout: {
          barmode: isStacked ? "stack" : "group",
          [isHorizontal ? "yaxis" : "xaxis"]: {
            type: "category",
            automargin: true,
          },
        },
      },
    );
  };
  addChart(
    "barh",
    "discrete",
    "Horizontal bar",
    "Cột ngang",
    "horizontal",
    barInputs,
    drawGroupedBars(true, false),
  );
  addChart(
    "barstack",
    "discrete",
    "Stacked bar",
    "Cột xếp chồng",
    "stacked",
    barInputs,
    drawGroupedBars(false, true),
  );
  const drawBars3d = (isHorizontal) => (context) => {
    const barSeries = readBarSeries(context);
    limitPoints(context, barSeries.labels, 60);
    const mapped = barSeries.series.map((series, index) =>
      (function (items2, color) {
        const x = [];
        const y = [];
        const z = [];
        const list = [];
        const list2 = [];
        const worst = [];
        const items = [
          [0, 1, 2],
          [0, 2, 3],
          [4, 5, 6],
          [4, 6, 7],
          [0, 1, 5],
          [0, 5, 4],
          [1, 2, 6],
          [1, 6, 5],
          [2, 3, 7],
          [2, 7, 6],
          [3, 0, 4],
          [3, 4, 7],
        ];
        items2.forEach(([part, part2, part3, part4, part5, part6], index) => {
          for (const item of [part5, part6]) {
            for (const [part5, part6] of [
              [part, part3],
              [part2, part3],
              [part2, part4],
              [part, part4],
            ]) {
              x.push(part5);
              y.push(part6);
              z.push(item);
            }
          }
          for (const item of items) {
            list.push(index * 8 + item[0]);
            list2.push(index * 8 + item[1]);
            worst.push(index * 8 + item[2]);
          }
        });
        return {
          type: "mesh3d",
          x,
          y,
          z,
          i: list,
          j: list2,
          k: worst,
          color,
          flatshading: true,
        };
      })(
        series.v.map((input, position) =>
          isHorizontal
            ? [Math.min(0, input), Math.max(0, input), position, position + 0.7, index, index + 0.5]
            : [position, position + 0.7, index, index + 0.5, Math.min(0, input), Math.max(0, input)],
        ),
        index ? SERIES_COLORS[index] : context.color,
      ),
    );
    const lines = barSeries.series.flatMap((series, index) => [
      isHorizontal
        ? `ax.bar3d(np.zeros(${series.v.length}), np.arange(${series.v.length}), ${index}, ${callback(series.v)}, 0.7, 0.5)`
        : `ax.bar3d(np.arange(${series.v.length}), ${index}, 0, 0.7, 0.5, ${callback(series.v)})`,
    ]);
    const settings = {
      tickvals: barSeries.labels.map((label, index) => index + 0.35),
      ticktext: barSeries.labels.map(context.safe),
      title: {
        text: "",
      },
    };
    const settings2 = {
      title: {
        text: columnNames(context, "y")[0],
      },
    };
    return figure(0, barSeries.series.map((series) => series.name).join(", "), mapped, [...fig, ...lines], {
      legend: false,
      layout: {
        scene: {
          xaxis: isHorizontal ? settings2 : settings,
          yaxis: isHorizontal
            ? settings
            : {
                title: {
                  text: "",
                },
              },
          zaxis: isHorizontal
            ? {
                title: {
                  text: "",
                },
              }
            : settings2,
        },
      },
    });
  };
  addChart("bar3", "discrete", "3D bar", "Cột 3D", "bar3d", barInputs, drawBars3d(false));
  addChart("bar3h", "discrete", "3D horizontal bar", "Cột ngang 3D", "barh3d", barInputs, drawBars3d(true));
  const stemLines = (x, y) => ({
    sx: x.flatMap((item) => [item, item, null]),
    sy: y.flatMap((item) => [0, item, null]),
  });
  addChart("stem", "discrete", "Stem", "Biểu đồ que", "stem", XY_COLUMNS, (item) => {
    const [xValues, yValues] = readColumns(item, "x", "y");
    const [xTitle, yTitle] = columnNames(item, "x", "y");
    const stemLinesResult = stemLines(xValues, yValues);
    return figure(
      0,
      `${yTitle} / ${xTitle}`,
      [
        {
          type: "scatter",
          mode: "lines",
          x: stemLinesResult.sx,
          y: stemLinesResult.sy,
          line: {
            color: item.color,
            width: 1,
          },
          hoverinfo: "skip",
        },
        {
          type: "scatter",
          mode: "markers",
          x: xValues,
          y: yValues,
          marker: {
            color: item.color,
          },
        },
      ],
      [PYTHON_2D, `ax.stem(${callback(xValues)}, ${callback(yValues)})`],
      {
        legend: false,
        xTitle,
        yTitle,
      },
    );
  });
  addChart("stem3", "discrete", "3D stem", "Que 3D", "stem3d", XYZ_COLUMNS, (item) => {
    const [xValues, yValues, zValues] = readColumns(item, "x", "y", "z");
    const names = columnNames(item, "x", "y", "z");
    const stemLinesResult = stemLines(xValues, zValues);
    return figure(
      0,
      names.join(" – "),
      [
        {
          type: "scatter3d",
          mode: "lines",
          x: stemLinesResult.sx,
          y: yValues.flatMap((yValue) => [yValue, yValue, null]),
          z: stemLinesResult.sy,
          line: {
            color: item.color,
            width: 3,
          },
        },
        {
          type: "scatter3d",
          mode: "markers",
          x: xValues,
          y: yValues,
          z: zValues,
          marker: {
            size: 4,
            color: item.color,
          },
        },
      ],
      [...fig, `ax.stem(${callback(xValues)}, ${callback(yValues)}, ${callback(zValues)})`],
      {
        legend: false,
        layout: sceneAxes(...names),
      },
    );
  });
  const angleUnitInput = sel("unit", "Angle unit", "Đơn vị góc", [
    ["deg", "Degrees", "Độ"],
    ["rad", "Radians", "Radian"],
  ]);
  const polarInputs = [
    dataColumn("a", "Angle column", "Cột góc", 0),
    dataColumn("r", "Radius column", "Cột bán kính", 1),
    angleUnitInput,
  ];
  const toRadians = (context, angles) =>
    context.v.unit === "rad" ? angles : angles.map((angle) => (angle * Math.PI) / 180);
  const polarFigure = (context, title, traces, python) => {
    ((context) => {
      if (
        context.v.unit !== "rad" &&
        context.v.a >= 0 &&
        context.num(context.v.a).every((number) => number === null || Math.abs(number) <= 6.3)
      ) {
        context.note(
          'Angles are read as degrees. If your data are in radians, change "Angle unit".',
          'Góc đang được đọc là độ. Nếu dữ liệu là radian, hãy đổi "Đơn vị góc".',
        );
      }
    })(context);
    return figure(0, python, title, [...PYTHON_POLAR, ...traces], {
      legend: false,
    });
  };
  const polarTrace = (context, theta, radii, options) =>
    Object.assign(
      {
        type: "scatterpolar",
        theta,
        r: radii,
        thetaunit: context.v.unit === "rad" ? "radians" : "degrees",
      },
      options,
    );
  addChart("polarplot", "polar", "Polar line", "Đường cực", "polar", polarInputs, (item) => {
    const [aValues, rValues] = readColumns(item, "a", "r");
    return polarFigure(
      item,
      [
        polarTrace(item, aValues, rValues, {
          mode: "lines+markers",
          line: {
            color: item.color,
          },
        }),
      ],
      [`ax.plot(${callback(toRadians(item, aValues))}, ${callback(rValues)})`],
      columnNames(item, "r")[0],
    );
  });
  addChart("polarscatter", "polar", "Polar scatter", "Phân tán cực", "polar", polarInputs, (item) => {
    const [aValues, rValues] = readColumns(item, "a", "r");
    return polarFigure(
      item,
      [
        polarTrace(item, aValues, rValues, {
          mode: "markers",
          marker: {
            color: item.color,
          },
        }),
      ],
      [`ax.scatter(${callback(toRadians(item, aValues))}, ${callback(rValues)})`],
      columnNames(item, "r")[0],
    );
  });
  addChart(
    "polarbubble",
    "polar",
    "Polar bubble",
    "Bong bóng cực",
    "polar",
    [...polarInputs, dataColumn("s", "Size column", "Cột kích thước", 2)],
    (item) => {
      const [aValues, rValues, sValues] = readColumns(item, "a", "r", "s");
      return polarFigure(
        item,
        [
          polarTrace(item, aValues, rValues, {
            mode: "markers",
            marker: {
              size: bubbleSizes(sValues),
              color: item.color,
              opacity: 0.55,
            },
          }),
        ],
        [
          `ax.scatter(${callback(toRadians(item, aValues))}, ${callback(rValues)}, s=${callback(bubbleSizes(sValues).map((value) => value * value))}, alpha=0.55)`,
        ],
        columnNames(item, "r")[0],
      );
    },
  );
  addChart(
    "polarhist",
    "polar",
    "Polar histogram",
    "Histogram cực",
    "rose",
    [
      dataColumn("a", "Angle column", "Cột góc", 0),
      angleUnitInput,
      num("bins", "Number of sectors", "Số hình quạt", 12),
    ],
    (item) => {
      const [aValues] = readColumns(item, "a");
      const maximum = Math.max(3, Math.min(72, Math.floor(Number(item.v.bins)) || 12));
      const product = Math.PI * 2;
      const fillResult = Array(maximum).fill(0);
      toRadians(item, aValues).forEach(
        (radian) =>
          fillResult[
            Math.min(
              maximum - 1,
              Math.floor(((((radian % product) + product) % product) / product) * maximum),
            )
          ]++,
      );
      const theta = fillResult.map((item, index) => ((index + 0.5) * 360) / maximum);
      return polarFigure(
        item,
        [
          {
            type: "barpolar",
            theta,
            r: fillResult,
            width: Array(maximum).fill(360 / maximum),
            marker: {
              color: item.color,
              line: {
                color: "#fff",
              },
            },
          },
        ],
        [
          `ax.bar(${callback(theta.map((value) => (value * Math.PI) / 180))}, ${callback(fillResult)}, width=${product / maximum}, edgecolor="white")`,
        ],
        columnNames(item, "a")[0],
      );
    },
  );
  addChart("compass", "polar", "Compass plot", "Biểu đồ la bàn", "compass", polarInputs, (item) => {
    const [aValues, rValues] = readColumns(item, "a", "r");
    limitPoints(item, aValues, 500);
    const polarTraceResults = aValues.map((aValue, index) =>
      polarTrace(item, [aValue, aValue], [0, rValues[index]], {
        mode: "lines+markers",
        line: {
          color: item.color,
        },
        marker: {
          symbol: ["circle", "triangle-up"],
          size: [0, 9],
        },
      }),
    );
    return polarFigure(
      item,
      polarTraceResults,
      toRadians(item, aValues).map(
        (radian, index) =>
          `ax.annotate("", xy=(${radian}, ${rValues[index]}), xytext=(0, 0), arrowprops={"arrowstyle": "->"}); ax.plot(${radian}, ${rValues[index]}, alpha=0)`,
      ),
      columnNames(item, "r")[0],
    );
  });
  const compileFormula = (context, key, variables) => {
    let text = String(context.v[key]).toLowerCase();
    variables.forEach(
      (variable, index) =>
        (text = text.replace(new RegExp(`(?<![a-z])${variable}(?![a-z])`, "g"), ` c${index + 1} `)),
    );
    const compileExprResult = Core.compileExpr(text, variables.length);
    if (!compileExprResult) {
      context.fail(
        `Invalid expression. Use ${variables.join(", ")} with + − * / ^ sin cos sqrt exp ln…`,
        `Biểu thức không hợp lệ. Dùng ${variables.join(", ")} với + − * / ^ sin cos sqrt exp ln…`,
      );
    }
    return {
      f: (...amount) => {
        const value = compileExprResult.f(amount);
        if (Number.isFinite(value)) {
          return value;
        } else {
          return null;
        }
      },
      py: variables.reduce(
        (total, variable, index) => total.split(`c[${index}]`).join(variable),
        compileExprResult.py,
      ),
    };
  };
  const readRange = (context, fromKey, toKey) => {
    const number = context.n(fromKey);
    const toKeyNumber = context.n(toKey);
    if (number === null || toKeyNumber === null || number >= toKeyNumber) {
      context.fail("Check the range.", "Kiểm tra khoảng giá trị.");
    }
    return [number, toKeyNumber];
  };
  function readSurface(context) {
    const [xValues, yValues, zValues] = readColumns(context, "x", "y", "z");
    const sortedXValues = unique(xValues).sort((first, second) => first - second);
    const sortedYValues = unique(yValues).sort((first, second) => first - second);
    if (
      sortedXValues.length < 2 ||
      sortedYValues.length < 2 ||
      sortedXValues.length * sortedYValues.length > 90000
    ) {
      context.fail(
        "Needs X and Y with at least 2 different values.",
        "Cần X, Y có ít nhất 2 giá trị khác nhau.",
      );
    }
    const map = new Map(xValues.map((xValue, index) => [`${xValue};${yValues[index]}`, zValues[index]]));
    if (map.size < sortedXValues.length * 0.8 * sortedYValues.length) {
      context.fail(
        "The data is not a grid: Z is needed at most (X, Y) pairs.",
        "Dữ liệu chưa thành lưới: cần Z ở hầu hết các cặp (X, Y).",
      );
    }
    return {
      x: sortedXValues,
      y: sortedYValues,
      z: sortedYValues.map((value) => sortedXValues.map((amount) => map.get(`${amount};${value}`) ?? null)),
      n: columnNames(context, "x", "y", "z"),
    };
  }
  addChart(
    "fpolar",
    "polar",
    "Polar function r(t)",
    "Hàm cực r(t)",
    "polar",
    [
      text("f", "r(t) =", "r(t) =", "1 + cos(t)"),
      num("a", "t from", "t từ", 0),
      num("b", "t to", "t đến", 6.2832),
    ],
    (item) => {
      const compileFormulaResult = compileFormula(item, "f", ["t"]);
      const theta = linspace(...readRange(item, "a", "b"), 500);
      const r = theta.map((item) => compileFormulaResult.f(item));
      return polarFigure(
        item,
        [
          {
            type: "scatterpolar",
            mode: "lines",
            theta,
            r,
            thetaunit: "radians",
            line: {
              color: item.color,
            },
          },
        ],
        [
          `t = np.linspace(${theta[0]}, ${theta[theta.length - 1]}, 500)`,
          `ax.plot(t, ${compileFormulaResult.py} * np.ones_like(t))`,
        ],
        `r = ${item.v.f}`,
      );
    },
    {
      noData: true,
    },
  );
  addChart(
    "fplot3",
    "line",
    "Parametric 3D curve",
    "Đường tham số 3D",
    "parametric",
    [
      text("x", "x(t) =", "x(t) =", "cos(t)"),
      text("y", "y(t) =", "y(t) =", "sin(t)"),
      text("z", "z(t) =", "z(t) =", "t/5"),
      num("a", "t from", "t từ", 0),
      num("b", "t to", "t đến", 20),
    ],
    (context) => {
      const compileFormulaResults = ["x", "y", "z"].map((item) => compileFormula(context, item, ["t"]));
      const grid = linspace(...readRange(context, "a", "b"), 600);
      const [x, y, z] = compileFormulaResults.map((item) => grid.map((entry) => item.f(entry)));
      return figure(
        0,
        context.tr("Parametric curve", "Đường tham số"),
        [
          {
            type: "scatter3d",
            mode: "lines",
            x,
            y,
            z,
            line: {
              color: context.color,
              width: 4,
            },
          },
        ],
        [
          ...fig,
          `t = np.linspace(${grid[0]}, ${grid[grid.length - 1]}, 600)`,
          `ax.plot(${compileFormulaResults.map((item) => `${item.py} * np.ones_like(t)`).join(", ")})`,
        ],
        {
          layout: sceneAxes("x", "y", "z"),
        },
      );
    },
    {
      noData: true,
    },
  );
  const meshgridPython = (surface) => [
    `X, Y = np.meshgrid(${callback(surface.x)}, ${callback(surface.y)})`,
    `Z = np.array(${callback(surface.z)}, dtype=float)`,
  ];
  const gridLines3d = (surface, color) => [
    ...surface.y.map((item, index) => ({
      type: "scatter3d",
      mode: "lines",
      x: surface.x,
      y: surface.x.map(() => item),
      z: surface.z[index],
      line: {
        color,
        width: 2,
      },
    })),
    ...surface.x.map((item, index) => ({
      type: "scatter3d",
      mode: "lines",
      x: surface.y.map(() => item),
      y: surface.y,
      z: surface.z.map((row) => row[index]),
      line: {
        color,
        width: 2,
      },
    })),
  ];
  const surfaceTrace = (surface, options) =>
    Object.assign(
      {
        type: "surface",
        x: surface.x,
        y: surface.y,
        z: surface.z,
        colorscale: window.HEATSCALE,
      },
      options,
    );
  const heightRange = (surface) => {
    const validPlainText = surface.z.flat().filter((value) => value !== null);
    return [Math.min(...validPlainText), Math.max(...validPlainText)];
  };
  const addSurfaceChart = (key, nameEn, nameVi, keywords, buildTraces) =>
    addChart(key, "surface", nameEn, nameVi, keywords, XYZ_COLUMNS, (value) => {
      const surface = readSurface(value);
      const traces = buildTraces(surface, value);
      return figure(
        0,
        surface.n.join(" – "),
        traces.traces,
        [...fig, ...meshgridPython(surface), ...traces.py],
        {
          legend: false,
          layout: sceneAxes(...surface.n),
        },
      );
    });
  const floorLevel = (surface) => {
    const [value, value2] = heightRange(surface);
    return value - (value2 - value) * 0.3;
  };
  addSurfaceChart("surfc", "Surface with contour below", "Mặt kèm đường mức đáy", "surface", (value) => ({
    traces: [
      surfaceTrace(value, {
        contours: {
          z: {
            show: true,
            usecolormap: true,
            project: {
              z: true,
            },
          },
        },
      }),
    ],
    py: [
      'ax.plot_surface(X, Y, Z, cmap="Blues")',
      `ax.contour(X, Y, Z, zdir="z", offset=${floorLevel(value)})`,
      `ax.set_zlim(${floorLevel(value)}, None)`,
    ],
  }));
  addSurfaceChart("surfl", "Surface with lighting", "Mặt có chiếu sáng", "lighting", (value) => ({
    traces: [
      surfaceTrace(value, {
        colorscale: "Greys",
        lighting: {
          ambient: 0.4,
          diffuse: 0.9,
          specular: 0.6,
          roughness: 0.3,
        },
        lightposition: {
          x: 1000,
          y: 1000,
          z: 1000,
        },
      }),
    ],
    py: ['ax.plot_surface(X, Y, Z, cmap="gray", shade=True)'],
  }));
  addSurfaceChart("mesh", "Mesh", "Lưới", "wireframe", (item, entry) => {
    limitPoints(entry, [...item.x, ...item.y], 160);
    return {
      traces: gridLines3d(item, entry.color),
      py: ["ax.plot_wireframe(X, Y, Z)"],
    };
  });
  addSurfaceChart(
    "meshc",
    "Mesh with contour below",
    "Lưới kèm đường mức đáy",
    "wireframe",
    (item, entry) => {
      limitPoints(entry, [...item.x, ...item.y], 160);
      return {
        traces: [
          ...gridLines3d(item, entry.color),
          surfaceTrace(item, {
            opacity: 0.05,
            showscale: false,
            contours: {
              z: {
                show: true,
                usecolormap: true,
                project: {
                  z: true,
                },
              },
            },
          }),
        ],
        py: [
          "ax.plot_wireframe(X, Y, Z)",
          `ax.contour(X, Y, Z, zdir="z", offset=${floorLevel(item)})`,
          `ax.set_zlim(${floorLevel(item)}, None)`,
        ],
      };
    },
  );
  addSurfaceChart("meshz", "Mesh with curtain", "Lưới có rèm", "curtain", (item, entry) => {
    limitPoints(entry, [...item.x, ...item.y], 160);
    const firstHeightRangeResult = heightRange(item)[0];
    const difference = item.y.length - 1;
    const xCountDifference = item.x.length - 1;
    const items = [
      ...item.x.map((entry, index) => [entry, item.y[0], item.z[0][index]]),
      ...item.x.map((entry, index) => [entry, item.y[difference], item.z[difference][index]]),
      ...item.y.map((entry, index) => [item.x[0], entry, item.z[index][0]]),
      ...item.y.map((entry, index) => [item.x[xCountDifference], entry, item.z[index][xCountDifference]]),
    ];
    return {
      traces: [
        ...gridLines3d(item, entry.color),
        {
          type: "scatter3d",
          mode: "lines",
          x: items.flatMap((item) => [item[0], item[0], null]),
          y: items.flatMap((item) => [item[1], item[1], null]),
          z: items.flatMap((item) => [firstHeightRangeResult, item[2], null]),
          line: {
            color: entry.color,
          },
        },
      ],
      py: [
        "ax.plot_wireframe(X, Y, Z)",
        ...items.map(
          (item) =>
            `ax.plot([${item[0]}, ${item[0]}], [${item[1]}, ${item[1]}], [${firstHeightRangeResult}, ${item[2] === null ? firstHeightRangeResult : item[2]}], color="C0", lw=0.5)`,
        ),
      ],
    };
  });
  addSurfaceChart("waterfall", "Waterfall", "Thác nước", "waterfall", (item, value) => {
    limitPoints(value, item.y, 200);
    const firstHeightRangeResult = heightRange(item)[0];
    return {
      traces: item.y.map((entry, index) => ({
        type: "scatter3d",
        mode: "lines",
        x: [item.x[0], ...item.x, item.x[item.x.length - 1]],
        y: Array(item.x.length + 2).fill(entry),
        z: [firstHeightRangeResult, ...item.z[index], firstHeightRangeResult],
        line: {
          color: SERIES_COLORS[index % 8],
          width: 4,
        },
      })),
      py: ["for j in range(len(Y)):\n    ax.plot(X[j], Y[j], Z[j])"],
    };
  });
  addSurfaceChart("ribbon", "Ribbon", "Dải băng", "ribbon", (item, value) => {
    limitPoints(value, item.x, 60);
    const product = (item.x[1] - item.x[0]) * 0.35;
    return {
      traces: item.x.map((value, index) => ({
        type: "surface",
        x: [value - product, value + product],
        y: item.y,
        z: item.z.map((row) => [row[index], row[index]]),
        showscale: false,
        colorscale: [
          [0, SERIES_COLORS[index % 8]],
          [1, SERIES_COLORS[index % 8]],
        ],
      })),
      py: [
        `for i in range(X.shape[1]):\n    ax.plot_surface(np.stack([X[:, i] - ${product}, X[:, i] + ${product}], 1), np.stack([Y[:, i]] * 2, 1), np.stack([Z[:, i]] * 2, 1))`,
      ],
    };
  });
  addSurfaceChart("contour3", "3D contour", "Đường mức 3D", "contour3d", (value) => {
    const [start, end] = heightRange(value);
    return {
      traces: [
        surfaceTrace(value, {
          hidesurface: true,
          showscale: false,
          contours: {
            z: {
              show: true,
              usecolormap: true,
              start,
              end,
              size: (end - start) / 12 || 1,
              width: 16,
            },
          },
        }),
      ],
      py: ["ax.contour(X, Y, Z, levels=12)"],
    };
  });
  addChart("pcolor", "surface", "Pseudocolor", "Màu giả (pcolor)", "pseudocolor", XYZ_COLUMNS, (value) => {
    const surface = readSurface(value);
    return figure(
      0,
      surface.n[2],
      [
        {
          type: "heatmap",
          x: surface.x,
          y: surface.y,
          z: surface.z,
          colorscale: window.HEATSCALE,
        },
      ],
      [PYTHON_2D, ...meshgridPython(surface), 'fig.colorbar(ax.pcolormesh(X, Y, Z, shading="auto"))'],
      {
        xTitle: surface.n[0],
        yTitle: surface.n[1],
      },
    );
  });
  addChart(
    "contourline",
    "contour",
    "Contour lines",
    "Đường mức (chỉ đường)",
    "isoline",
    XYZ_COLUMNS,
    (value) => {
      const surface = readSurface(value);
      return figure(
        0,
        surface.n[2],
        [
          {
            type: "contour",
            x: surface.x,
            y: surface.y,
            z: surface.z,
            contours: {
              coloring: "lines",
              showlabels: true,
            },
            line: {
              width: 2,
            },
            connectgaps: true,
          },
        ],
        [PYTHON_2D, ...meshgridPython(surface), "ax.clabel(ax.contour(X, Y, Z, levels=12))"],
        {
          xTitle: surface.n[0],
          yTitle: surface.n[1],
        },
      );
    },
  );
  const surfaceInputs = [
    text("f", "f(x, y) =", "f(x, y) =", "sin(x) + cos(y)"),
    num("a", "x, y from", "x, y từ", -5),
    num("b", "x, y to", "x, y đến", 5),
  ];
  const addFunctionSurface = (key, group, nameEn, nameVi, keywords, points, buildTraces) =>
    addChart(
      key,
      group,
      nameEn,
      nameVi,
      keywords,
      surfaceInputs,
      (item) => {
        const item2 = (function (item, points) {
          const compileFormulaResult = compileFormula(item, "f", ["x", "y"]);
          const grid = linspace(...readRange(item, "a", "b"), points);
          return {
            x: grid,
            y: grid,
            z: grid.map((item) => grid.map((entry) => compileFormulaResult.f(entry, item))),
            py: [
              `x = np.linspace(${grid[0]}, ${grid[points - 1]}, ${points})`,
              "x, y = np.meshgrid(x, x)",
              `Z = ${compileFormulaResult.py} * np.ones_like(x)`,
            ],
          };
        })(item, points);
        const traces = buildTraces(item2, item);
        return figure(
          0,
          `${keywords}: ${item.v.f}`,
          traces.traces,
          [...traces.fig, ...item2.py, ...traces.py],
          Object.assign(
            {
              legend: false,
            },
            traces.more,
          ),
        );
      },
      {
        noData: true,
      },
    );
  addFunctionSurface("fsurf", "surface", "Function surface", "Mặt của hàm số", "function", 60, (value) => ({
    traces: [surfaceTrace(value)],
    fig,
    py: ['ax.plot_surface(x, y, Z, cmap="Blues")'],
    more: {
      layout: sceneAxes("x", "y", "z"),
    },
  }));
  addFunctionSurface(
    "fmesh",
    "surface",
    "Function mesh",
    "Lưới của hàm số",
    "function",
    30,
    (value, item) => ({
      traces: gridLines3d(value, item.color),
      fig,
      py: ["ax.plot_wireframe(x, y, Z)"],
      more: {
        layout: sceneAxes("x", "y", "z"),
      },
    }),
  );
  addFunctionSurface(
    "fcontour",
    "contour",
    "Function contour",
    "Đường mức của hàm số",
    "function",
    100,
    (item) => ({
      traces: [
        {
          type: "contour",
          x: item.x,
          y: item.y,
          z: item.z,
          contours: {
            coloring: "lines",
            showlabels: true,
          },
          line: {
            width: 2,
          },
        },
      ],
      fig: [PYTHON_2D],
      py: ["ax.clabel(ax.contour(x, y, Z, levels=12))"],
    }),
  );
  addFunctionSurface(
    "fimplicit",
    "line",
    "Implicit curve f(x,y) = 0",
    "Đường ẩn f(x,y) = 0",
    "implicit",
    200,
    (item, entry) => ({
      traces: [
        {
          type: "contour",
          x: item.x,
          y: item.y,
          z: item.z,
          contours: {
            coloring: "lines",
            start: 0,
            end: 0,
            size: 1,
          },
          line: {
            color: entry.color,
            width: 2,
          },
          colorscale: [
            [0, entry.color],
            [1, entry.color],
          ],
          showscale: false,
        },
      ],
      fig: [PYTHON_2D],
      py: ["ax.contour(x, y, Z, levels=[0])", 'ax.set_aspect("equal")'],
    }),
  );
  addChart(
    "fimplicit3",
    "surface",
    "Implicit surface f(x,y,z) = 0",
    "Mặt ẩn f(x,y,z) = 0",
    "implicit3d",
    [
      text("f", "f(x, y, z) =", "f(x, y, z) =", "x^2 + y^2 - z^2 - 1"),
      num("a", "from", "từ", -3),
      num("b", "to", "đến", 3),
    ],
    (context) => {
      const compileFormulaResult = compileFormula(context, "f", ["x", "y", "z"]);
      const grid = linspace(...readRange(context, "a", "b"), 35);
      const x = [];
      const y = [];
      const z = [];
      const value = [];
      for (const item of grid) {
        for (const item2 of grid) {
          for (const item3 of grid) {
            x.push(item);
            y.push(item2);
            z.push(item3);
            value.push(compileFormulaResult.f(item, item2, item3) ?? 1e30);
          }
        }
      }
      context.note(
        "The Python export draws the zero points as a cloud, not a smooth surface.",
        "Code Python vẽ các điểm gần 0 dạng đám điểm, không phải mặt trơn.",
      );
      return figure(
        0,
        `f = ${context.v.f}`,
        [
          {
            type: "isosurface",
            x,
            y,
            z,
            value,
            isomin: 0,
            isomax: 0,
            surface: {
              count: 1,
            },
            caps: {
              x: {
                show: false,
              },
              y: {
                show: false,
              },
              z: {
                show: false,
              },
            },
            showscale: false,
            colorscale: [
              [0, context.color],
              [1, context.color],
            ],
          },
        ],
        [
          ...fig,
          `g = np.linspace(${grid[0]}, ${grid[34]}, 80)`,
          "x, y, z = np.meshgrid(g, g, g)",
          `v = ${compileFormulaResult.py}`,
          "m = np.abs(v) < np.abs(np.diff(g))[0]",
          "ax.scatter(x[m], y[m], z[m], s=1)",
        ],
        {
          layout: sceneAxes("x", "y", "z"),
        },
      );
    },
    {
      noData: true,
    },
  );
  const VECTOR_2D_COLUMNS = [...XY_COLUMNS, axisColumn("u", 2), axisColumn("v", 3)];
  function arrowHeads(x2, y2, u, v, scale) {
    const x = [];
    const y = [];
    x2.forEach((value, index) => {
      const total = value + u[index] * scale;
      const yEntryTotal = y2[index] + v[index] * scale;
      const atan2Result = Math.atan2(v[index], u[index]);
      const product = Math.hypot(u[index], v[index]) * scale * 0.28;
      x.push(
        value,
        total,
        total - product * Math.cos(atan2Result - 0.45),
        total,
        total - product * Math.cos(atan2Result + 0.45),
        null,
      );
      y.push(
        y2[index],
        yEntryTotal,
        yEntryTotal - product * Math.sin(atan2Result - 0.45),
        yEntryTotal,
        yEntryTotal - product * Math.sin(atan2Result + 0.45),
        null,
      );
    });
    return {
      x,
      y,
    };
  }
  addChart(
    "quiver",
    "vector",
    "Quiver (arrows)",
    "Trường mũi tên",
    "arrows / vector",
    VECTOR_2D_COLUMNS,
    (context) => {
      const [xValues, yValues, uValues, vValues] = readColumns(context, "x", "y", "u", "v");
      limitPoints(context, xValues, 3000);
      const maximum =
        Math.max(Math.max(...xValues) - Math.min(...xValues), Math.max(...yValues) - Math.min(...yValues)) ||
        1;
      const maximum2 = Math.max(...uValues.map((uValue, index) => Math.hypot(uValue, vValues[index]))) || 1;
      const arrowHeadsResult = arrowHeads(
        xValues,
        yValues,
        uValues,
        vValues,
        maximum / Math.sqrt(xValues.length) / maximum2,
      );
      context.note("Arrow lengths are rescaled to fit.", "Độ dài mũi tên được co cho vừa hình.");
      return figure(
        0,
        context.tr("Vector field", "Trường vectơ"),
        [
          {
            type: "scatter",
            mode: "lines",
            x: arrowHeadsResult.x,
            y: arrowHeadsResult.y,
            line: {
              color: context.color,
            },
          },
        ],
        [
          PYTHON_2D,
          `ax.quiver(${callback(xValues)}, ${callback(yValues)}, ${callback(uValues)}, ${callback(vValues)})`,
        ],
        {
          legend: false,
          xTitle: columnNames(context, "x")[0],
          yTitle: columnNames(context, "y")[0],
        },
      );
    },
  );
  addChart(
    "feather",
    "vector",
    "Feather plot",
    "Biểu đồ lông chim",
    "feather",
    [axisColumn("u", 0), axisColumn("v", 1)],
    (context) => {
      const [uValues, vValues] = readColumns(context, "u", "v");
      limitPoints(context, uValues, 1000);
      const totals = uValues.map((uValue, index) => index + 1);
      const arrowHeadsResult = arrowHeads(
        totals,
        totals.map(() => 0),
        uValues,
        vValues,
        1,
      );
      return figure(
        0,
        context.tr("Feather plot", "Biểu đồ lông vũ"),
        [
          {
            type: "scatter",
            mode: "lines",
            x: arrowHeadsResult.x,
            y: arrowHeadsResult.y,
            line: {
              color: context.color,
            },
          },
        ],
        [
          PYTHON_2D,
          `ax.quiver(${callback(totals)}, np.zeros(${totals.length}), ${callback(uValues)}, ${callback(vValues)}, angles="xy", scale_units="xy", scale=1)`,
        ],
        {
          legend: false,
          layout: {
            yaxis: {
              scaleanchor: "x",
            },
          },
        },
      );
    },
  );
  const VECTOR_3D_COLUMNS = [...XYZ_COLUMNS, axisColumn("u", 3), axisColumn("v", 4), axisColumn("w", 5)];
  const addVectorField = (key, group, nameEn, nameVi, keywords, buildTraces, options) =>
    addChart(key, group, nameEn, nameVi, keywords, VECTOR_3D_COLUMNS, (value) => {
      const [xValues, yValues, zValues, uValues, vValues, wValues] = readColumns(
        value,
        "x",
        "y",
        "z",
        "u",
        "v",
        "w",
      );
      const names = columnNames(value, "x", "y", "z");
      limitPoints(value, xValues, 20000);
      return figure(
        0,
        keywords,
        [
          Object.assign(
            {
              x: xValues,
              y: yValues,
              z: zValues,
              u: uValues,
              v: vValues,
              w: wValues,
              colorscale: window.HEATSCALE,
            },
            buildTraces,
          ),
        ],
        [
          ...fig,
          options(
            callback(xValues),
            callback(yValues),
            callback(zValues),
            callback(uValues),
            callback(vValues),
            callback(wValues),
          ),
        ],
        {
          legend: false,
          layout: sceneAxes(...names),
        },
      );
    });
  addVectorField(
    "quiver3",
    "vector",
    "3D quiver",
    "Mũi tên 3D",
    "arrows3d",
    {
      type: "cone",
      sizemode: "scaled",
      sizeref: 0.8,
      anchor: "tail",
    },
    (...values) =>
      `ax.quiver(${values.join(", ")}, length=0.8 / (np.sqrt(sum(np.square(c) for c in (${values.slice(3).join(", ")},))).max() or 1))`,
  );
  addVectorField(
    "coneplot",
    "volume",
    "Cone plot",
    "Biểu đồ hình nón",
    "cones",
    {
      type: "cone",
      sizemode: "scaled",
      sizeref: 0.8,
    },
    (...item) => `ax.quiver(${item.join(", ")}, length=0.5, normalize=True)`,
  );
  addVectorField(
    "streamtube",
    "volume",
    "Stream tube",
    "Ống dòng",
    "streamtube",
    {
      type: "streamtube",
    },
    (...values) =>
      `ax.quiver(${values.join(", ")}, length=0.8 / (np.sqrt(sum(np.square(c) for c in (${values.slice(3).join(", ")},))).max() or 1))`,
  );
  addChart(
    "streamline",
    "volume",
    "Streamlines (2-D field)",
    "Đường dòng (trường 2D)",
    "streamlines",
    VECTOR_2D_COLUMNS,
    (context) => {
      const [xValues, yValues, uValues, vValues] = readColumns(context, "x", "y", "u", "v");
      const sortedXValues = unique(xValues).sort((first, second) => first - second);
      const sortedYValues = unique(yValues).sort((first, second) => first - second);
      const map = new Map(
        xValues.map((xValue, index) => [`${xValue};${yValues[index]}`, [uValues[index], vValues[index]]]),
      );
      if (
        sortedXValues.length < 2 ||
        sortedYValues.length < 2 ||
        map.size < sortedXValues.length * sortedYValues.length
      ) {
        context.fail(
          "Streamlines need U, V on a complete X × Y grid.",
          "Đường dòng cần U, V trên lưới X × Y đầy đủ.",
        );
      }
      const locateInterval = (grid, value) => {
        let counter = 0;
        while (counter < grid.length - 2 && grid[counter + 1] < value) {
          counter++;
        }
        return [counter, (value - grid[counter]) / (grid[counter + 1] - grid[counter])];
      };
      const interpolateField = (x, y) => {
        if (
          x < sortedXValues[0] ||
          x > sortedXValues[sortedXValues.length - 1] ||
          y < sortedYValues[0] ||
          y > sortedYValues[sortedYValues.length - 1]
        ) {
          return null;
        }
        const [index, value] = locateInterval(sortedXValues, x);
        const [index2, value2] = locateInterval(sortedYValues, y);
        const items = [
          map.get(`${sortedXValues[index]};${sortedYValues[index2]}`),
          map.get(`${sortedXValues[index + 1]};${sortedYValues[index2]}`),
          map.get(`${sortedXValues[index]};${sortedYValues[index2 + 1]}`),
          map.get(`${sortedXValues[index + 1]};${sortedYValues[index2 + 1]}`),
        ];
        const items2 = [
          (1 - value) * (1 - value2),
          value * (1 - value2),
          (1 - value) * value2,
          value * value2,
        ];
        const totals = [0, 1].map((item) =>
          items.reduce((total, entry, index) => total + entry[item] * items2[index], 0),
        );
        const hypotResult = Math.hypot(...totals);
        if (hypotResult > 1e-12) {
          return [totals[0] / hypotResult, totals[1] / hypotResult];
        } else {
          return null;
        }
      };
      const ratio =
        Math.min(
          sortedXValues[sortedXValues.length - 1] - sortedXValues[0],
          sortedYValues[sortedYValues.length - 1] - sortedYValues[0],
        ) / 150;
      const x = [];
      const y = [];
      for (const item of linspace(sortedXValues[0], sortedXValues[sortedXValues.length - 1], 9)) {
        for (const item2 of linspace(sortedYValues[0], sortedYValues[sortedYValues.length - 1], 7)) {
          for (const item3 of [1, -1]) {
            let item4 = item;
            let item5 = item2;
            for (let step = 0; step < 120; step++) {
              x.push(item4);
              y.push(item5);
              const interpolateFieldResult = interpolateField(item4, item5);
              if (!interpolateFieldResult) {
                break;
              }
              const interpolateFieldResult2 = interpolateField(
                item4 + (item3 * ratio * interpolateFieldResult[0]) / 2,
                item5 + (item3 * ratio * interpolateFieldResult[1]) / 2,
              );
              if (!interpolateFieldResult2) {
                break;
              }
              item4 += item3 * ratio * interpolateFieldResult2[0];
              item5 += item3 * ratio * interpolateFieldResult2[1];
            }
            x.push(null);
            y.push(null);
          }
        }
      }
      return figure(
        0,
        context.tr("Streamlines", "Đường dòng"),
        [
          {
            type: "scatter",
            mode: "lines",
            x,
            y,
            line: {
              color: context.color,
              width: 1,
            },
          },
        ],
        [
          PYTHON_2D,
          `ax.streamplot(np.array(${callback(sortedXValues)}), np.array(${callback(sortedYValues)}), np.array(${callback(sortedYValues.map((value) => sortedXValues.map((amount) => map.get(`${amount};${value}`)[0])))}), np.array(${callback(sortedYValues.map((value) => sortedXValues.map((amount) => map.get(`${amount};${value}`)[1])))}))`,
        ],
        {
          legend: false,
        },
      );
    },
  );
  addChart(
    "slice",
    "volume",
    "Volume slices",
    "Lát cắt khối",
    "slice",
    [...XYZ_COLUMNS, dataColumn("v", "Value column", "Cột giá trị", 3)],
    (context) => {
      const [xValues, yValues, zValues, vValues] = readColumns(context, "x", "y", "z", "v");
      const names = columnNames(context, "x", "y", "z");
      const sorteds = [xValues, yValues, zValues].map((item) =>
        unique(item).sort((first, second) => first - second),
      );
      if (
        sorteds.some((sorted) => sorted.length < 2) ||
        xValues.length !== sorteds[0].length * sorteds[1].length * sorteds[2].length ||
        xValues.length > 60000
      ) {
        context.fail("Needs a complete X × Y × Z grid.", "Cần lưới X × Y × Z đầy đủ.");
      }
      const sortedIndexes = xValues
        .map((xValue, index) => index)
        .sort(
          (first, second) =>
            xValues[first] - xValues[second] ||
            yValues[first] - yValues[second] ||
            zValues[first] - zValues[second],
        );
      const middleOf = (values) => values[Math.floor(values.length / 2)];
      const atSlice = (slice) => sortedIndexes.map((sortedIndex) => slice[sortedIndex]);
      return figure(
        0,
        columnNames(context, "v")[0],
        [
          {
            type: "volume",
            x: atSlice(xValues),
            y: atSlice(yValues),
            z: atSlice(zValues),
            value: atSlice(vValues),
            isomin: Math.min(...vValues),
            isomax: Math.max(...vValues),
            surface: {
              show: false,
            },
            caps: {
              x: {
                show: false,
              },
              y: {
                show: false,
              },
              z: {
                show: false,
              },
            },
            slices: {
              x: {
                show: true,
                locations: [middleOf(sorteds[0])],
              },
              y: {
                show: true,
                locations: [middleOf(sorteds[1])],
              },
              z: {
                show: true,
                locations: [middleOf(sorteds[2])],
              },
            },
            colorscale: window.HEATSCALE,
          },
        ],
        [
          ...fig,
          `ax.scatter(${callback(xValues)}, ${callback(yValues)}, ${callback(zValues)}, c=${callback(vValues)})`,
        ],
        {
          legend: false,
          layout: sceneAxes(...names),
        },
      );
    },
  );
  addChart("imagesc", "other", "Matrix as image", "Ma trận dạng ảnh", "image", matrixInputs, (context) => {
    const matrix = readMatrix(context, 200);
    return figure(
      0,
      context.tr("Matrix as image", "Ma trận dạng ảnh"),
      [
        {
          type: "heatmap",
          z: matrix.rows,
          colorscale: window.HEATSCALE,
        },
      ],
      [PYTHON_2D, `fig.colorbar(ax.imshow(np.array(${callback(matrix.rows)}), aspect="auto"))`],
      {
        layout: {
          yaxis: {
            autorange: "reversed",
          },
        },
        xTitle: context.tr("Column", "Cột"),
        yTitle: context.tr("Row", "Dòng"),
      },
    );
  });
  let cometTimer = null;
  const addComet = (key, nameEn, nameVi, keywords, is3d) =>
    addChart(key, "other", nameEn, nameVi, keywords, is3d ? XYZ_COLUMNS : XY_COLUMNS, (context) => {
      const columns = readColumns(context, ...(is3d ? ["x", "y", "z"] : ["x", "y"]));
      const [x, y, z] = columns;
      const names = columnNames(context, ...(is3d ? ["x", "y", "z"] : ["x", "y"]));
      const paddedRange = (values) => {
        const minimum = Math.min(...values);
        const maximum = Math.max(...values);
        const product = (maximum - minimum) * 0.05 || 1;
        return [minimum - product, maximum + product];
      };
      const type = is3d ? "scatter3d" : "scatter";
      const settings = Object.assign(
        {
          type,
          mode: "lines",
          x: x.slice(),
          y: y.slice(),
          line: {
            color: context.color,
            width: 3,
          },
        },
        is3d
          ? {
              z: z.slice(),
            }
          : {},
      );
      context.note(
        "Change any option to replay. The exported image shows the whole path.",
        "Đổi một tuỳ chọn để chạy lại. Ảnh xuất ra là cả đường.",
      );
      return figure(
        0,
        names.join(" – "),
        [settings],
        is3d
          ? [...fig, `ax.plot(${callback(x)}, ${callback(y)}, ${callback(z)})`]
          : [PYTHON_2D, `ax.plot(${callback(x)}, ${callback(y)})`],
        {
          layout: is3d
            ? {
                scene: {
                  xaxis: {
                    range: paddedRange(x),
                  },
                  yaxis: {
                    range: paddedRange(y),
                  },
                  zaxis: {
                    range: paddedRange(z),
                  },
                },
              }
            : {
                xaxis: {
                  range: paddedRange(x),
                },
                yaxis: {
                  range: paddedRange(y),
                },
              },
          after: (value) =>
            (function (amount, settings, type) {
              clearInterval(cometTimer);
              let value = 2;
              const xCount = settings.x.length;
              const maximum = Math.max(1, Math.ceil(xCount / 120));
              const data = amount.data;
              cometTimer = setInterval(() => {
                if (amount.data !== data) {
                  return clearInterval(cometTimer);
                }
                value = Math.min(xCount, value + maximum);
                const settings2 = {
                  x: [settings.x.slice(0, value)],
                  y: [settings.y.slice(0, value)],
                };
                if (type === "scatter3d") {
                  settings2.z = [settings.z.slice(0, value)];
                }
                window.Plotly.restyle(amount, settings2, [0]);
                if (value >= xCount) {
                  clearInterval(cometTimer);
                }
              }, 30);
            })(
              value,
              {
                x,
                y,
                z,
              },
              type,
            ),
        },
      );
    });
  addComet("comet", "Comet / animated line", "Sao chổi / đường động", "animated", false);
  addComet("comet3", "3D comet", "Sao chổi 3D", "animated3d", true);
})();
