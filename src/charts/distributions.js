/* Distribution plots and fitting. */
(function () {
  "use strict";

  const Extra = window.Extra;
  const Dist = window.Dist;
  const { col, num, sel, text, py: callback } = Extra;
  Extra.group("dist", "Probability distributions", "Phân bố xác suất");
  const DISTRIBUTION_CHOICES = Object.entries(Dist.D).map(([key, entry]) => [key, entry.name, entry.name]);
  const CURVE_COLORS = ["#1C1C1C", "#15803D", "#AC6D9A"];
  const linspace = (from, to, count) =>
    Array.from(
      {
        length: count,
      },
      (item, index) => from + ((to - from) * index) / (count - 1),
    );
  function readColumn(context) {
    const validNumbers = context.num(context.v.c).filter((number) => number !== null);
    if (validNumbers.length < 3) {
      context.fail("At least 3 numbers are needed.", "Cần ít nhất 3 số.");
    }
    return validNumbers;
  }
  function densityHistogram(values) {
    const minimum = Math.min(...values);
    const maximum2 = Math.max(...values);
    const maximum = Math.max(5, Math.min(40, Math.ceil(Math.sqrt(values.length))));
    const width = (maximum2 - minimum) / maximum || 1;
    const fillResult = Array(maximum).fill(0);
    values.forEach((value) => fillResult[Math.min(maximum - 1, Math.floor((value - minimum) / width))]++);
    return {
      x: fillResult.map((item, index) => minimum + width * (index + 0.5)),
      y: fillResult.map((value) => value / (values.length * width)),
      width,
    };
  }
  const histogramTrace = (histogram) => ({
    type: "bar",
    x: histogram.x,
    y: histogram.y,
    width: histogram.width,
    name: "data",
    marker: {
      color: "#9AC8EC",
      line: {
        color: "#fff",
        width: 1,
      },
    },
  });
  const curveTrace = (x, y, name, color, options) =>
    Object.assign(
      {
        type: "scatter",
        mode: "lines",
        x,
        y,
        name,
        line: {
          color,
        },
      },
      options,
    );
  const distributionFigure = (title, traces, options) =>
    Object.assign(
      {
        title,
        traces,
        py: [
          "fig, ax = plt.subplots(figsize=(9, 5))",
          ...traces.map((trace) => {
            var hist;
            if (trace.type === "bar") {
              hist = options.hist;
              return `ax.bar(${callback(hist.x)}, ${callback(hist.y)}, width=${hist.width}, color="#7B9FC3", label="data")`;
            } else if (trace.mode === "markers") {
              return `ax.plot(${callback(trace.x)}, ${callback(trace.y)}, "o", label=${callback(trace.name)})`;
            } else {
              return ((trace) =>
                trace.line.shape === "hv"
                  ? `ax.step(${callback(trace.x)}, ${callback(trace.y)}, where="post", color=${callback(trace.line.color)}, label=${callback(trace.name)})`
                  : `ax.plot(${callback(trace.x)}, ${callback(trace.y)}, color=${callback(trace.line.color)}, label=${callback(trace.name)})`)(
                trace,
              );
            }
          }),
          "ax.legend()",
          `ax.set_title(${callback(title)})`,
        ],
      },
      options,
    );
  function distributionCurve(distribution, params, value2, value, amount, color) {
    const item = Dist.D[distribution];
    const cdf = value2 === "cdf" ? item.cdf : item.pdf;
    if (item.discrete) {
      const grid = linspace(
        Math.max(0, Math.floor(value)),
        Math.ceil(amount),
        Math.ceil(amount) - Math.max(0, Math.floor(value)) + 1,
      );
      const cumulativeResult =
        value2 === "cdf" && grid.length ? Dist.cumulative(distribution, params, grid[grid.length - 1]) : null;
      return {
        type: "scatter",
        mode: "markers",
        x: grid,
        y: grid.map((item) => (cumulativeResult ? cumulativeResult[item] : cdf(item, ...params))),
        name: item.fn,
        marker: {
          color,
          size: 9,
        },
        line: {
          color,
        },
      };
    }
    const grid = linspace(value, amount, 300);
    return curveTrace(
      grid,
      grid.map((item) => {
        const cdfResult = cdf(item, ...params);
        if (Number.isFinite(cdfResult)) {
          return cdfResult;
        } else {
          return null;
        }
      }),
      item.fn,
      color,
    );
  }
  const parameterText = (distribution, values, fmt) =>
    Dist.D[distribution].params.map((param, index) => `${param} = ${fmt(values[index])}`).join(", ");
  Extra.add("distfit", {
    group: "dist",
    name: ["Fit a distribution to data", "Khớp phân bố vào dữ liệu"],
    fn: "distribution / probability",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      sel("dist", "Distribution", "Phân bố", DISTRIBUTION_CHOICES),
      sel("view", "View", "Cách xem", [
        ["pdf", "Histogram + density", "Histogram + mật độ"],
        ["cdf", "Cumulative (CDF)", "Tích luỹ (CDF)"],
        ["prob", "Probability plot (Q-Q)", "Đồ thị xác suất (Q-Q)"],
      ]),
      text(
        "trials",
        "Binomial only: number of trials n (empty = largest value)",
        "Chỉ cho nhị thức: số phép thử n (trống = giá trị lớn nhất)",
        "",
      ),
    ],
    draw(context) {
      const values = readColumn(context);
      const distribution = context.v.dist;
      const item = Dist.D[distribution];
      if (item.discrete && Math.max(...values) > 100000) {
        context.fail(
          "Values are too large for a discrete distribution (max 100 000).",
          "Giá trị quá lớn cho phân bố rời rạc (tối đa 100.000).",
        );
      }
      const fitResult = Dist.fit(distribution, values, Number(context.v.trials));
      if (distribution === "binomial" && fitResult && fitResult.params[0] !== Number(context.v.trials)) {
        context.note(
          "n was taken as the largest value; enter the true number of trials to get a meaningful p.",
          "n đang lấy bằng giá trị lớn nhất; hãy nhập đúng số phép thử để p có ý nghĩa.",
        );
      }
      if (!item.fit && !item.start) {
        context.fail(
          'This distribution has no data fit. Use "Distribution curve".',
          'Phân bố này không ước lượng từ dữ liệu. Hãy dùng "Đường phân bố".',
        );
      }
      if (!fitResult) {
        context.fail(
          "This distribution cannot describe these data (wrong range: e.g. needs positive, 0–1 or whole numbers).",
          "Phân bố này không hợp với dữ liệu (sai miền: cần số dương, trong 0–1, hoặc số nguyên).",
        );
      }
      const condition = distribution === "normal" || distribution === "lognormal";
      context.stat(
        condition ? "Parameters (σ with n − 1)" : "Parameters (MLE)",
        condition ? "Tham số (σ chia n − 1)" : "Tham số (hợp lý cực đại)",
        parameterText(distribution, fitResult.params, context.fmt),
      );
      if (condition) {
        context.note(
          "σ here is the usual sample standard deviation (divide by n − 1). Pure maximum likelihood divides by n and gives a slightly smaller σ, so log-likelihood, AIC and BIC can differ a little from other software.",
          "σ ở đây là độ lệch chuẩn mẫu thông thường (chia n − 1). Ước lượng hợp lý cực đại thuần chia cho n nên σ nhỏ hơn một chút; vì vậy log-likelihood, AIC, BIC có thể lệch nhẹ so với phần mềm khác.",
        );
      }
      context.stat(
        "Log-likelihood / AIC / BIC",
        "Log-likelihood / AIC / BIC",
        `${context.fmt(fitResult.logLik)} / ${context.fmt(fitResult.aic)} / ${context.fmt(fitResult.bic)}`,
      );
      const text = `${item.fn}: ${context.head[context.v.c]}`;
      const ecdfResult = Dist.ecdf(values);
      const difference = item.discrete
        ? 0
        : ecdfResult.x[0] - (ecdfResult.x[ecdfResult.x.length - 1] - ecdfResult.x[0]) * 0.1;
      const total =
        ecdfResult.x[ecdfResult.x.length - 1] +
        (ecdfResult.x[ecdfResult.x.length - 1] - ecdfResult.x[0]) * 0.1;
      if (context.v.view === "prob") {
        const maximum = Math.max(1, Math.ceil(values.length / 400));
        const validIndexes = ecdfResult.x
          .map((item, index) => index)
          .filter((index) => index % maximum === 0 || index === values.length - 1);
        if (maximum > 1) {
          context.note(
            `Probability plot shows ${validIndexes.length} of ${values.length} points.`,
            `Đồ thị xác suất hiện ${validIndexes.length} trên ${values.length} điểm.`,
          );
        }
        const cumulativeResult = item.discrete
          ? Dist.cumulative(
              distribution,
              fitResult.params,
              Math.ceil(Dist.quantile(distribution, 1 - 0.25 / values.length, fitResult.params)) + 2,
            )
          : null;
        const quantileOf = (values) => {
          if (!cumulativeResult) {
            return Dist.quantile(distribution, values, fitResult.params);
          }
          let value = 0;
          let difference = cumulativeResult.length - 1;
          while (value < difference) {
            const middle = (value + difference) >> 1;
            if (cumulativeResult[middle] < values) {
              value = middle + 1;
            } else {
              difference = middle;
            }
          }
          return value;
        };
        const quantileOfResults = validIndexes.map((validIndex) =>
          quantileOf((validIndex + 0.5) / values.length),
        );
        const items = [ecdfResult.x[0], ecdfResult.x[ecdfResult.x.length - 1]];
        const items2 = [
          {
            type: "scatter",
            mode: "markers",
            x: quantileOfResults,
            y: validIndexes.map((validIndex) => ecdfResult.x[validIndex]),
            name: "data",
          },
          curveTrace(items, items, "y = x", "#1C1C1C"),
        ];
        return distributionFigure(text, items2, {
          xTitle: context.tr("Theoretical quantile", "Phân vị lý thuyết"),
          yTitle: context.head[context.v.c],
        });
      }
      if (context.v.view === "cdf") {
        return distributionFigure(
          text,
          [
            curveTrace(ecdfResult.x, ecdfResult.F, "ECDF", "#2F6CB6", {
              line: {
                color: "#2F6CB6",
                shape: "hv",
              },
            }),
            distributionCurve(distribution, fitResult.params, "cdf", difference, total, CURVE_COLORS[0]),
          ],
          {
            yTitle: "F(x)",
          },
        );
      }
      const hist = item.discrete
        ? (() => {
            const grid = linspace(
              0,
              ecdfResult.x[ecdfResult.x.length - 1],
              ecdfResult.x[ecdfResult.x.length - 1] + 1,
            );
            const map = new Map();
            values.forEach((value) => map.set(value, (map.get(value) || 0) + 1));
            return {
              x: grid,
              y: grid.map((item) => (map.get(item) || 0) / values.length),
              width: 0.8,
            };
          })()
        : densityHistogram(values);
      return distributionFigure(
        text,
        [
          histogramTrace(hist),
          distributionCurve(distribution, fitResult.params, "pdf", difference, total, CURVE_COLORS[0]),
        ],
        {
          hist,
          yTitle: item.discrete ? "P(X = k)" : context.tr("Density", "Mật độ"),
        },
      );
    },
  });
  Extra.add("distrank", {
    group: "dist",
    name: ["Compare all distributions (best fit)", "So sánh mọi phân bố (khớp nhất)"],
    fn: "fitting",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      sel("kind", "These data are", "Dữ liệu này là", [
        ["cont", "Measurements (continuous)", "Số đo (liên tục)"],
        ["count", "Counts (0, 1, 2…)", "Số đếm (0, 1, 2…)"],
      ]),
    ],
    draw(context) {
      const values = readColumn(context);
      const condition = context.v.kind === "count";
      const allMatch = values.every((value) => value >= 0 && Number.isInteger(value));
      if (condition && !allMatch) {
        context.fail("Counts must be whole numbers 0, 1, 2…", "Số đếm phải là số nguyên 0, 1, 2…");
      }
      if (!condition && allMatch && new Set(values).size <= 30) {
        context.note(
          'All values are whole numbers: if they are counts, choose "Counts".',
          'Mọi giá trị là số nguyên: nếu là số đếm, hãy chọn "Số đếm".',
        );
      }
      const sortedRecords = Object.keys(Dist.D)
        .filter((key) => Dist.D[key].group === "data" || (condition && Dist.D[key].group === "discrete"))
        .filter(
          (validKey) =>
            !!Dist.D[validKey].discrete === condition &&
            !["gp", "uniform", "loguniform", "triangular", "bernoulli", "unid", "binomial"].includes(
              validKey,
            ),
        )
        .map((id) => ({
          id,
          f: Dist.fit(id, values),
        }))
        .filter((record) => record.f)
        .sort((first, second) => first.f.aic - second.f.aic);
      if (!sortedRecords.length) {
        context.fail("No distribution could be fitted.", "Không khớp được phân bố nào.");
      }
      sortedRecords
        .slice(0, 8)
        .forEach((item, index) =>
          context.stat(
            `${index + 1}. ${Dist.D[item.id].fn}`,
            `${index + 1}. ${Dist.D[item.id].fn}`,
            `AIC ${context.fmt(item.f.aic)} · ${parameterText(item.id, item.f.params, context.fmt)}`,
          ),
        );
      context.note(
        "Lowest AIC is only the best of this list; check the probability plot and the process knowledge.",
        "AIC thấp nhất chỉ là tốt nhất trong danh sách này; hãy xem đồ thị xác suất và hiểu biết về quá trình.",
      );
      const minimum = Math.min(...values);
      const maximum = Math.max(...values);
      const product = (maximum - minimum) * 0.1;
      const hist = densityHistogram(values);
      const distributionCurveResults = sortedRecords
        .slice(0, 3)
        .map((item, index) =>
          distributionCurve(
            item.id,
            item.f.params,
            "pdf",
            minimum - product,
            maximum + product,
            CURVE_COLORS[index],
          ),
        );
      return distributionFigure(
        `${context.head[context.v.c]}: top ${distributionCurveResults.length}`,
        condition ? distributionCurveResults : [histogramTrace(hist), ...distributionCurveResults],
        {
          hist,
        },
      );
    },
  });
  Extra.add("distplot", {
    group: "dist",
    name: ["Distribution curve (no data)", "Đường phân bố (không cần dữ liệu)"],
    fn: "pdf / cdf",
    noData: true,
    controls: [
      sel("dist", "Distribution", "Phân bố", DISTRIBUTION_CHOICES),
      sel("what", "Show", "Hiện", [
        ["pdf", "Density / probability", "Mật độ / xác suất"],
        ["cdf", "Cumulative (CDF)", "Tích luỹ (CDF)"],
      ]),
      text(
        "p",
        "Parameters, separated by ; (empty = example)",
        "Tham số, cách nhau bằng ; (trống = ví dụ)",
        "",
      ),
    ],
    draw(context) {
      const distribution = context.v.dist;
      const item = Dist.D[distribution];
      const parameters = context.v.p.trim()
        ? context.v.p.split(";").map((part) => Number(part.trim().replace(",", ".")))
        : item.d;
      context.note(
        `Parameters in order: ${item.params.join("; ")}`,
        `Thứ tự tham số: ${item.params.join("; ")}`,
      );
      if (!Dist.valid(item, parameters)) {
        context.fail(
          `Invalid parameters. ${item.fn} needs: ${item.params.join("; ")}`,
          `Tham số không hợp lệ. ${item.fn} cần: ${item.params.join("; ")}`,
        );
      }
      if (item.discrete && parameters.some((parameter) => parameter > 100000)) {
        context.fail(
          "Parameters too large (max 100 000 for discrete distributions).",
          "Tham số quá lớn (tối đa 100.000 với phân bố rời rạc).",
        );
      }
      let quantile = Dist.quantile(distribution, 0.001, parameters);
      let distributionQuantile = Dist.quantile(distribution, 0.999, parameters);
      if (item.discrete) {
        quantile = Math.max(0, Math.floor(quantile) - 1);
        distributionQuantile = Math.min(Math.ceil(distributionQuantile) + 1, quantile + 2000);
      }
      context.stat("Parameters", "Tham số", parameterText(distribution, parameters, context.fmt));
      return distributionFigure(
        `${item.fn}: ${parameterText(distribution, parameters, context.fmt)}`,
        [
          distributionCurve(
            distribution,
            parameters,
            context.v.what,
            quantile,
            distributionQuantile,
            "#2F6CB6",
          ),
        ],
        {
          xTitle: "x",
          yTitle: context.v.what,
        },
      );
    },
  });
  Extra.add("kde", {
    group: "dist",
    name: ["Kernel density (ksdensity)", "Mật độ hạt nhân (ksdensity)"],
    fn: "density / kde",
    controls: [col("c", "Data column", "Cột dữ liệu")],
    draw(context) {
      const values = readColumn(context);
      const kdeResult = Dist.kde(values);
      const hist = densityHistogram(values);
      context.stat("Bandwidth", "Độ rộng hạt nhân", context.fmt(kdeResult.h));
      return distributionFigure(
        `ksdensity: ${context.head[context.v.c]}`,
        [histogramTrace(hist), curveTrace(kdeResult.x, kdeResult.y, "KDE", "#1C1C1C")],
        {
          hist,
        },
      );
    },
  });
  Extra.add("ecdf", {
    group: "dist",
    name: ["Empirical CDF", "CDF thực nghiệm"],
    fn: "ecdf / empirical",
    controls: [
      col("c", "Data column", "Cột dữ liệu"),
      sel("shape", "Shape", "Dạng", [
        ["hv", "Steps (empirical)", "Bậc thang (thực nghiệm)"],
        ["linear", "Piecewise linear", "Tuyến tính từng đoạn"],
      ]),
    ],
    draw(context) {
      const ecdfResult = Dist.ecdf(readColumn(context));
      return distributionFigure(
        `ECDF: ${context.head[context.v.c]}`,
        [
          curveTrace(ecdfResult.x, ecdfResult.F, "ECDF", "#2F6CB6", {
            line: {
              color: "#2F6CB6",
              shape: context.v.shape,
            },
          }),
        ],
        {
          yTitle: "F(x)",
        },
      );
    },
  });
  Extra.add("gmm", {
    group: "dist",
    name: ["Gaussian mixture (1 variable)", "Hỗn hợp Gauss (1 biến)"],
    fn: "mixture / gmm",
    controls: [col("c", "Data column", "Cột dữ liệu"), num("k", "Number of components", "Số thành phần", 2)],
    draw(context) {
      const values = readColumn(context);
      if (values.every((value) => value === values[0])) {
        context.fail(
          "All values are identical, so there is no mixture to find.",
          "Mọi giá trị giống hệt nhau nên không có hỗn hợp nào để tách.",
        );
      }
      const lower = Math.floor(Number(context.v.k));
      const gmmResult = lower >= 1 && lower <= 5 ? Dist.gmm(values, lower) : null;
      if (!gmmResult) {
        context.fail(
          "Use 1–5 components and at least 3 values per component.",
          "Chọn 1–5 thành phần và ít nhất 3 giá trị cho mỗi thành phần.",
        );
      }
      gmmResult.forEach((item, index) =>
        context.stat(
          `Component ${index + 1}`,
          `Thành phần ${index + 1}`,
          `w = ${context.fmt(item.w)}, mu = ${context.fmt(item.mu)}, sigma = ${context.fmt(item.sigma)}`,
        ),
      );
      const hist = densityHistogram(values);
      const minimum = Math.min(...values);
      const maximum = Math.max(...values);
      const grid = linspace(minimum - hist.width * 2, maximum + hist.width * 2, 300);
      const totals = grid.map((item) =>
        gmmResult.reduce(
          (total, entry) => total + entry.w * Dist.D.normal.pdf(item, entry.mu, entry.sigma),
          0,
        ),
      );
      return distributionFigure(
        `GMM (${lower}): ${context.head[context.v.c]}`,
        [histogramTrace(hist), curveTrace(grid, totals, "GMM", "#1C1C1C")],
        {
          hist,
        },
      );
    },
  });
  const contourPython = (grid, grid2, value, title, item) => [
    "fig, ax = plt.subplots(figsize=(8, 6))",
    `ax.contour(${callback(grid)}, ${callback(grid2)}, ${callback(value)}, levels=12)`,
    ...(item ? [`ax.plot(${callback(item.x)}, ${callback(item.y)}, ".", color="black")`] : []),
    `ax.set_title(${callback(title)})`,
  ];
  Extra.add("bivar", {
    group: "dist",
    name: ["Bivariate normal / t", "Chuẩn / t hai biến"],
    fn: "bivariate",
    controls: [
      col("a", "Column X", "Cột X"),
      col("b", "Column Y", "Cột Y"),
      sel("kind", "Distribution", "Phân bố", [
        ["n", "Multivariate normal", "Chuẩn nhiều biến"],
        ["t", "Multivariate t (ν = 4)", "t nhiều biến (ν = 4)"],
      ]),
    ],
    draw(context) {
      const columnXValues = context.num(context.v.a);
      const columnYValues = context.num(context.v.b);
      const conditions = columnXValues.map(
        (columnXValue, index) => columnXValue !== null && columnYValues[index] !== null,
      );
      const validColumnXValues = columnXValues.filter((columnXValue, index) => conditions[index]);
      const validColumnYValues = columnYValues.filter((columnYValue, index) => conditions[index]);
      const validColumnXValueCount = validColumnXValues.length;
      const meanOf = (values) => values.reduce((total, value) => total + value, 0) / values.length;
      const average = meanOf(validColumnXValues);
      const average2 = meanOf(validColumnYValues);
      const root = Math.sqrt(
        validColumnXValues.reduce(
          (total, validColumnXValue) => total + (validColumnXValue - average) ** 2,
          0,
        ) /
          (validColumnXValueCount - 1),
      );
      const root2 = Math.sqrt(
        validColumnYValues.reduce(
          (total, validColumnYValue) => total + (validColumnYValue - average2) ** 2,
          0,
        ) /
          (validColumnXValueCount - 1),
      );
      const correlation =
        validColumnXValues.reduce(
          (total, validColumnXValue, index) =>
            total + (validColumnXValue - average) * (validColumnYValues[index] - average2),
          0,
        ) /
        ((validColumnXValueCount - 1) * root * root2);
      if (!!(validColumnXValueCount < 3) || !(Math.abs(correlation) < 0.999999)) {
        context.fail(
          "Needs 3+ pairs that are not on one line.",
          "Cần từ 3 cặp số không nằm trên một đường thẳng.",
        );
      }
      const grid = linspace(average - root * 3.5, average + root * 3.5, 70);
      const grid2 = linspace(average2 - root2 * 3.5, average2 + root2 * 3.5, 70);
      const bvnResults = grid2.map((item) =>
        grid.map((entry) =>
          Dist.bvn(entry, item, average, average2, root, root2, correlation, context.v.kind === "t" ? 4 : 0),
        ),
      );
      context.stat(
        "Means / SD",
        "Trung bình / độ lệch chuẩn",
        `${context.fmt(average)}, ${context.fmt(average2)} / ${context.fmt(root)}, ${context.fmt(root2)}`,
      );
      context.stat("Correlation ρ", "Hệ số tương quan ρ", context.fmt(correlation));
      const title = `${context.head[context.v.a]} × ${context.head[context.v.b]}`;
      return {
        title,
        traces: [
          {
            type: "contour",
            x: grid,
            y: grid2,
            z: bvnResults,
            contours: {
              coloring: "lines",
            },
            showscale: false,
          },
          {
            type: "scatter",
            mode: "markers",
            x: validColumnXValues,
            y: validColumnYValues,
            marker: {
              color: "#1C1C1C",
              size: 5,
            },
          },
        ],
        legend: false,
        xTitle: context.head[context.v.a],
        yTitle: context.head[context.v.b],
        py: contourPython(grid, grid2, bvnResults, title, {
          x: validColumnXValues,
          y: validColumnYValues,
        }),
      };
    },
  });
  Extra.add("copula", {
    group: "dist",
    name: ["Copula density", "Mật độ copula"],
    fn: "copula",
    noData: true,
    controls: [
      sel("kind", "Family", "Họ", [
        ["gaussian", "Gaussian"],
        ["t", "t (ν = 4)"],
        ["clayton", "Clayton"],
        ["frank", "Frank"],
        ["gumbel", "Gumbel"],
      ]),
      num("th", "Parameter (ρ or θ)", "Tham số (ρ hoặc θ)", ""),
    ],
    draw(context) {
      const family = context.v.kind;
      const setting = {
        gaussian: 0.6,
        t: 0.6,
        clayton: 2,
        frank: 5,
        gumbel: 2,
      }[family];
      const parameter = context.v.th.trim() ? context.n("th") : setting;
      if (
        !(family === "gaussian" || family === "t"
          ? parameter > -1 && parameter < 1
          : family === "clayton"
            ? parameter > 0
            : family === "frank"
              ? parameter !== 0 && parameter !== null
              : parameter >= 1)
      ) {
        context.fail(
          "Valid range: ρ in (−1, 1); Clayton θ > 0; Frank θ ≠ 0; Gumbel θ ≥ 1.",
          "Miền hợp lệ: ρ trong (−1, 1); Clayton θ > 0; Frank θ ≠ 0; Gumbel θ ≥ 1.",
        );
      }
      const grid = linspace(0.02, 0.98, 49);
      const copulaResults = grid.map((item) =>
        grid.map((entry) => Dist.copula(family, entry, item, parameter)),
      );
      const title = `${family} copula (${context.fmt(parameter)})`;
      return {
        title,
        traces: [
          {
            type: "contour",
            x: grid,
            y: grid,
            z: copulaResults,
            ncontours: 20,
            colorscale: window.HEATSCALE,
          },
        ],
        xTitle: "u",
        yTitle: "v",
        py: contourPython(grid, grid, copulaResults, title),
      };
    },
  });
})();
