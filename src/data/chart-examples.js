/* One example for every chart that needs data: dataset, inputs and caption. */
(function () {
  "use strict";

  const { dataset, localize } = window.SPCDatasets;
  const WIDTH = "@Bề rộng mạch (µm)";
  const HOLE = "@Đường kính lỗ (µm)";
  const COPPER = "@Chiều dày Cu (µm)";
  const CURRENT = "@Mật độ dòng (A/dm²)";
  const MINUTES = "@Thời gian mạ (phút)";
  const PEEL = "@Lực bóc (N/cm)";
  const RANGE = "@Chênh lệch dày (%)";

  /* dataset name -> [caption, { chart: inputs }] */
  const EXAMPLES = [
    [
      "lineWidth",
      ["Line width after etching, 25 subgroups of 5", "Bề rộng mạch sau ăn mòn, 25 nhóm con cỡ 5"],
      {
        hist: { y: WIDTH, lsl: "40", usl: "60" },
        capreport: {
          c: WIDTH,
          lsl: "40",
          usl: "60",
          target: "50",
          n: "5",
          how: "pooled",
          need: "1.33",
        },
        xbar: { c: WIDTH, n: "5", spread: "R", rules: "basic", base: "0" },
        describe: { c: WIDTH },
        qq: { c: WIDTH },
        distfit: { c: WIDTH },
        kde: { c: WIDTH },
        ecdf: { c: WIDTH },
        johnson: { c: WIDTH, lsl: "40", usl: "60" },
        var1: { c: WIDTH, s0: "2" },
      },
    ],
    [
      "lineWidthPanels",
      [
        "Mean line width of 25 panels: one outlier, then a drift",
        "Bề rộng mạch của 25 tấm: một điểm lạ, sau đó trôi",
      ],
      {
        imr: { x: "@Tấm", y: WIDTH },
        line: { x: "@Tấm", y: WIDTH },
        scatter: { x: "@Nhiệt độ dung dịch (°C)", y: WIDTH },
        grubbs: { c: WIDTH, alpha: "5" },
      },
    ],
    [
      "etchDrift",
      ["Line width slowly drifts after panel 32", "Bề rộng mạch trôi dần từ sau tấm 32"],
      {
        ewma: { c: "@Bề rộng mạch TB (µm)", lambda: "0.2", L: "3", target: "50", base: "30" },
        ma: { c: "@Bề rộng mạch TB (µm)", w: "3", base: "30" },
      },
    ],
    [
      "developSpeed",
      ["Conveyor speed: measured against set", "Tốc độ băng tải buồng hiện: số đo so với số cài"],
      { refcurve: { x: "@Tốc độ cài (m/phút)", y: "@Tốc độ đo (m/phút)", f: "x" } },
    ],
    [
      "cleanRoom",
      ["Particles in the exposure room", "Số hạt bụi trong phòng phơi"],
      { runchart: { c: "@Số hạt ≥ 0,5 µm (hạt/m³)" } },
    ],
    [
      "developedLots",
      [
        "Line width of three part numbers, only the summary is known",
        "Bề rộng mạch ba mã hàng, chỉ có số tóm tắt",
      ],
      {
        sumtest: {
          g: "@Mã hàng",
          n: "@Cỡ mẫu n",
          m: "@Trung bình (µm)",
          s: "@Độ lệch chuẩn (µm)",
        },
      },
    ],
    [
      "shortRuns",
      ["Small lots of three line widths on one line", "Lô nhỏ, ba cỡ bề rộng mạch chạy chung một chuyền"],
      { shortrun: { part: "@Mã hàng", x: WIDTH, target: "@Danh định (µm)" } },
    ],
    [
      "defects",
      ["Defects found by AOI in one week", "Lỗi AOI phát hiện trong một tuần"],
      {
        pareto: { x: "@Loại lỗi", y: "@Số lỗi", agg: "sum" },
        pie: { x: "@Loại lỗi", y: "@Số lỗi", agg: "sum" },
        donut: { l: "@Loại lỗi", val: "@Số lỗi" },
        wordcloud: { l: "@Loại lỗi", val: "@Số lỗi" },
        bubblecloud: { l: "@Loại lỗi", val: "@Số lỗi" },
      },
    ],
    [
      "defectLots",
      ["Share of bad pieces per lot, 30 lots", "Tỉ lệ pcs lỗi theo lô, 30 lô"],
      { attr: { kind: "p", d: "@Số pcs lỗi", s: "@Số pcs kiểm", wide: "std" } },
    ],
    [
      "defectsByShift",
      ["Does the kind of defect depend on the shift?", "Loại lỗi có phụ thuộc vào ca không?"],
      { chisq: { a: "@Ca", b: "@Loại lỗi", n: "@Số lỗi" } },
    ],
    [
      "defectsByPosition",
      ["Are defects spread evenly over the panel?", "Lỗi có chia đều trên tấm không?"],
      { gof: { o: "@Số lỗi" } },
    ],
    [
      "beforeAfter",
      ["Bad pieces before and after an improvement", "Tỉ lệ pcs lỗi trước và sau cải tiến"],
      { prop: { k1: "46", n1: "1200", k2: "21", n2: "1150" } },
    ],
    [
      "lineOutput",
      ["Good and bad panels of four AOI lines", "Tấm đạt và tấm lỗi của bốn chuyền AOI"],
      Object.fromEntries(
        ["barh", "barstack", "bar3", "bar3h"].map((type) => [
          type,
          { x: "@Chuyền AOI", y: "@Hàng đạt (tấm)", y2: "@Hàng lỗi (tấm)" },
        ]),
      ),
    ],
    [
      "dailyOutput",
      ["Twenty days: good panels rise, bad panels fall", "Hai mươi ngày: tấm đạt tăng, tấm lỗi giảm"],
      {
        area: { x: "@Ngày thứ", y: "@Hàng đạt (tấm)", y2: "@Hàng lỗi (tấm)" },
        comet: { x: "@Ngày thứ", y: "@Hàng đạt (tấm)" },
      },
    ],
    [
      "inspectors",
      ["Three inspectors judge 20 AOI images twice", "Ba người kiểm đánh giá 20 ảnh AOI, mỗi ảnh hai lần"],
      {
        agreement: {
          a: "@Người kiểm",
          s: "@Mã mẫu",
          r: "@Kết quả đánh giá",
          k: "@Đáp án chuẩn",
        },
        agreesheet: {
          s: "@Mã mẫu",
          a: "@Người kiểm",
          r: "@Kết quả đánh giá",
          k: "@Đáp án chuẩn",
          ng: "NG",
        },
      },
    ],
    [
      "laserRun",
      ["Fifty laser vias in a row", "50 lỗ laser liên tiếp"],
      { cmk: { c: HOLE, lsl: "68", usl: "82", need: "1.67" } },
    ],
    [
      "laserHeads",
      ["Via diameter of three laser heads", "Đường kính lỗ của ba đầu laser"],
      {
        swarm: { y: HOLE, g: "@Đầu laser" },
        raincloud: { y: HOLE, g: "@Đầu laser" },
        violin: { y: HOLE, g: "@Đầu laser" },
        variability: { y: HOLE, g1: "@Đầu laser", g2: "@Ca" },
        vartest: { y: HOLE, g: "@Đầu laser" },
      },
    ],
    [
      "machineOutput",
      ["Output of five drills in one shift", "Sản lượng năm máy khoan trong một ca"],
      { bar: { x: "@Máy khoan", y: "@Sản lượng (tấm)" } },
    ],
    [
      "downtime",
      ["Downtime by drill and shift", "Phút dừng theo máy khoan và ca"],
      { heatmap: { a: "@Máy khoan", b: "@Ca", val: "@Dừng (phút)" } },
    ],
    [
      "hourlyStops",
      ["Stops of the laser drill in each hour", "Số lần dừng của máy khoan laser theo giờ"],
      { stem: { x: "@Giờ", y: "@Số lần dừng máy" } },
    ],
    [
      "bufferStock",
      ["Panels waiting for plating", "Số tấm chờ trước công đoạn mạ"],
      { stairs: { x: "@Giờ", y: "@Tồn trước mạ (tấm)" } },
    ],
    [
      "spindle",
      [
        "Router spindle: 25 Hz is the rotation, 120 Hz needs a check",
        "Rung trục máy phay: 25 Hz do quay, 120 Hz cần kiểm tra",
      ],
      { fft: { y: "@Độ rung (mm/s)", fs: "512" } },
    ],
    [
      "routerPath",
      ["Router path around a round opening", "Đường chạy dao phay lỗ tròn trên board cứng"],
      {
        plot3: { x: "@X (mm)", y: "@Y (mm)", z: "@Z (mm)" },
        comet3: { x: "@X (mm)", y: "@Y (mm)", z: "@Z (mm)" },
      },
    ],
    [
      "alarms",
      ["Where alarms appear: 20 lots, 10 stations", "Báo lỗi nằm ở đâu: 20 lô, 10 trạm"],
      { spy: { max: "10" } },
    ],
    [
      "platingRuns",
      ["Copper plating: settings against thickness", "Mạ đồng: thông số với chiều dày và độ đồng đều"],
      {
        regress: { y: COPPER, a: CURRENT, b: MINUTES, c: "@Nhiệt độ (°C)" },
        corr: { a: CURRENT, b: MINUTES, c: "@Nhiệt độ (°C)", d: COPPER, e: RANGE },
        plotmatrix: { max: "5", g: "@Bể mạ" },
        biplot: { max: "5" },
        parallel: { max: "5" },
        andrews: { max: "5" },
        scatterhist: { x: CURRENT, y: COPPER },
        bivar: { a: CURRENT, b: COPPER, kind: "n" },
        hist2: { x: CURRENT, y: COPPER },
        binscatter: { x: CURRENT, y: COPPER },
        bubble: { x: CURRENT, y: COPPER, s: RANGE },
        gscatter: { x: CURRENT, y: RANGE, g: "@Bể mạ" },
        scatter3: { x: CURRENT, y: MINUTES, z: COPPER },
        swarm3: { x: CURRENT, y: MINUTES, z: COPPER },
        bubble3: { x: CURRENT, y: MINUTES, z: COPPER, s: RANGE },
        rsm: { y: RANGE, a: CURRENT, b: MINUTES },
        optimizer: { a: CURRENT, b: MINUTES, y1: RANGE, g1: "min", y2: COPPER, g2: "max" },
      },
    ],
    [
      "platingGrid",
      ["Copper thickness over one panel: thick at the edges", "Chiều dày đồng trên một tấm: dày ở mép"],
      Object.fromEntries(
        [
          "contour",
          "surf",
          "contourline",
          "mesh",
          "ribbon",
          "meshc",
          "contour3",
          "surfc",
          "meshz",
          "pcolor",
          "surfl",
          "waterfall",
        ].map((type) => [type, { x: "@X (mm)", y: "@Y (mm)", z: COPPER }]),
      ),
    ],
    [
      "platingPositions",
      ["Copper thickness at five points of each panel", "Chiều dày đồng tại năm điểm trên mỗi tấm"],
      { threeway: { c: COPPER, b: "@Tấm", q: "@Vị trí đo", lsl: "18", usl: "26" } },
    ],
    [
      "platingShifts",
      [
        "Copper thickness: position on the panel against shift",
        "Chiều dày đồng: khác nhau do vị trí trên tấm hay do ca",
      ],
      { multivari: { y: COPPER, a: "@Ca", b: "@Vị trí đo" } },
    ],
    [
      "rectifiers",
      ["Is the new rectifier different from the old one?", "Bộ nguồn mạ mới có khác bộ cũ không?"],
      { ttest2: { y: COPPER, g: "@Bộ nguồn" } },
    ],
    [
      "copperContent",
      ["CuSO₄ content: batch, bottle or test?", "Hàm lượng CuSO₄: dao động do mẻ, do mẫu hay do phép thử?"],
      { nestedanova: { y: "@CuSO₄ (g/L)", a: "@Mẻ dung dịch", b: "@Mẫu trong mẻ" } },
    ],
    [
      "tankFlow",
      ["Solution flow inside a plating tank", "Dòng dung dịch trong bể mạ"],
      Object.fromEntries(
        ["quiver3", "coneplot", "streamtube"].map((type) => [
          type,
          {
            x: "@X (cm)",
            y: "@Y (cm)",
            z: "@Z (cm)",
            u: "@Dòng X (cm/s)",
            v: "@Dòng Y (cm/s)",
            w: "@Dòng Z (cm/s)",
          },
        ]),
      ),
    ],
    [
      "tankSection",
      ["Solution flow in one section of the tank", "Dòng dung dịch trên một mặt cắt của bể"],
      Object.fromEntries(
        ["quiver", "streamline"].map((type) => [
          type,
          { x: "@X (cm)", y: "@Y (cm)", u: "@Dòng X (cm/s)", v: "@Dòng Y (cm/s)" },
        ]),
      ),
    ],
    [
      "peelFactorial",
      [
        "Coverlay peel strength: temperature, pressure, time at two levels",
        "Lực bóc coverlay: nhiệt độ, áp lực, thời gian, mỗi yếu tố hai mức",
      ],
      Object.assign(
        Object.fromEntries(
          ["doe", "maineffects", "glm"].map((type) => [
            type,
            Object.assign(
              { y: PEEL, a: "@Nhiệt độ ép (°C)", b: "@Áp lực (MPa)", c: "@Thời gian (phút)" },
              type === "glm" ? { i: "yes" } : {},
            ),
          ]),
        ),
        {
          anova2: { y: PEEL, a: "@Nhiệt độ ép (°C)", b: "@Áp lực (MPa)" },
          interaction: { y: PEEL, a: "@Nhiệt độ ép (°C)", b: "@Áp lực (MPa)" },
        },
      ),
    ],
    [
      "peelSplitPlot",
      ["Press temperature is hard to change, adhesive is easy", "Nhiệt độ ép khó đổi, loại keo dễ đổi"],
      { splitplot: { y: PEEL, k: "@Lô vật liệu", a: "@Nhiệt độ ép (°C)", b: "@Loại keo" } },
    ],
    [
      "adhesiveMix",
      ["Adhesive: two resins and a filler", "Keo dán: pha hai loại nhựa và chất độn"],
      { mixture: { y: PEEL, a: "@Nhựa A", b: "@Nhựa B", c: "@Chất độn" } },
    ],
    [
      "offsetSequence",
      ["Coverlay offset of sixteen panels in order", "Độ lệch coverlay của mười sáu tấm theo thứ tự"],
      { feather: { u: "@Lệch X (µm)", v: "@Lệch Y (µm)" } },
    ],
    [
      "offsetDirections",
      ["Direction and size of the coverlay offset", "Hướng và độ lớn lệch coverlay"],
      { compass: { a: "@Góc lệch (độ)", r: "@Độ lệch (µm)", unit: "deg" } },
    ],
    [
      "stiffenerAngle",
      ["Which way are the stiffeners offset?", "Stiffener hay lệch về hướng nào?"],
      { polarhist: { a: "@Góc lệch stiffener (độ)", unit: "deg", bins: "12" } },
    ],
    [
      "viaRoundness",
      ["Shape of a laser via: oval", "Hình dạng một lỗ laser: bị méo"],
      {
        polarplot: { a: "@Góc (độ)", r: "@Bán kính lỗ (µm)", unit: "deg" },
        polarscatter: { a: "@Góc (độ)", r: "@Bán kính lỗ (µm)", unit: "deg" },
        polarbubble: {
          a: "@Góc (độ)",
          r: "@Bán kính lỗ (µm)",
          unit: "deg",
          s: "@Độ nhám thành lỗ (µm)",
        },
      },
    ],
    [
      "shrinkage",
      ["Dimensional change (MD) before and after pressing", "Co giãn hướng MD trước và sau khi ép"],
      {
        paired: { a: "@MD trước ép (%)", b: "@MD sau ép (%)", alt: "two", conf: "95" },
        wilcoxon: { a: "@MD trước ép (%)", b: "@MD sau ép (%)" },
      },
    ],
    [
      "shrinkageLots",
      ["Dimensional change (TD) of four polyimide lots", "Co giãn hướng TD của bốn lô PI"],
      {
        box: { x: "@Lô PI", y: "@Co giãn TD (%)" },
        anova1: { y: "@Co giãn TD (%)", g: "@Lô PI", conf: "95" },
        nonpar: { y: "@Co giãn TD (%)", g: "@Lô PI" },
      },
    ],
    [
      "pressHeat",
      ["Temperature of a hot press plate, 10 × 10 points (°C)", "Nhiệt độ bàn ép nóng, 10 × 10 điểm (°C)"],
      { imagesc: { max: "10" } },
    ],
    [
      "ovenVolume",
      ["Temperature inside a curing oven", "Độ đồng đều nhiệt độ trong lò sấy keo"],
      { slice: { x: "@X (cm)", y: "@Y (cm)", z: "@Cao (cm)", v: "@Nhiệt độ lò (°C)" } },
    ],
    [
      "punchWear",
      ["Punch wear on the outline width", "Mòn khuôn đột nhìn qua bề rộng biên dạng"],
      { cusum: { c: "@Bề rộng biên dạng (mm)", target: "12", k: "0.5", h: "4", base: "25" } },
    ],
    [
      "goldThickness",
      ["Gold thickness (ENIG), not normal", "Chiều dày vàng ENIG, không phân bố chuẩn"],
      {
        boxcox: { c: "@Chiều dày Au (µm)", lsl: "0.03", usl: "0.15" },
        paretotails: { c: "@Chiều dày Au (µm)", t: "10" },
        distrank: { c: "@Chiều dày Au (µm)" },
      },
    ],
    [
      "nickelThickness",
      ["Nickel thickness (ENIG), 80 points", "Chiều dày niken ENIG, 80 điểm đo"],
      {
        tolint: { c: "@Chiều dày Ni (µm)", cover: "99", conf: "95" },
        ttest1: { c: "@Chiều dày Ni (µm)", mu: "4", alt: "two", conf: "95" },
      },
    ],
    [
      "nickelTwoBaths",
      ["Nickel thickness from two tanks, mixed", "Chiều dày niken trộn lẫn từ hai bể"],
      { gmm: { c: "@Chiều dày Ni (µm)", k: "2" } },
    ],
    [
      "warpage",
      ["Warpage of a rigid board at 25 points", "Độ vênh của board cứng tại 25 điểm"],
      { stem3: { x: "@X (mm)", y: "@Y (mm)", z: "@Độ vênh (µm)" } },
    ],
    [
      "suppliers",
      ["Six material suppliers scored on five points", "Sáu nhà cung cấp vật liệu chấm theo năm tiêu chí"],
      { glyph: { max: "5" } },
    ],
    [
      "yieldLots",
      ["Electrical yield of five lots", "Yield kiểm tra điện của năm lô"],
      {
        capbatch: {
          c: "@Yield điện (%)",
          g: "@Lô",
          lsl: "95",
          need: "1.33",
          judge: "lot",
          small: "same",
        },
      },
    ],
    [
      "viaResistance",
      ["Via chain resistance by month", "Điện trở chuỗi via theo tháng"],
      {
        cpkmonth: {
          c: "@Điện trở chuỗi via (mΩ)",
          g: "@Tháng",
          lsl: "85",
          usl: "115",
          index: "cpk",
          need: "1.33",
        },
      },
    ],
    [
      "bendLife",
      ["Dynamic bending, stopped at 200 thousand cycles", "Thử uốn động, dừng ở 200 nghìn chu kỳ"],
      { weibullan: { c: "@Số chu kỳ uốn (nghìn)", s: "@Hỏng = 1", at: "50" } },
    ],
    [
      "copperTypes",
      ["Bend life: ED copper against RA copper", "Tuổi thọ uốn: đồng ED so với đồng RA"],
      {
        lifesheet: {
          c: "@Số chu kỳ uốn (nghìn)",
          s: "@Hỏng = 1",
          g: "@Loại đồng",
          need: "40",
        },
      },
    ],
    [
      "insulationLife",
      [
        "Insulation life at three temperatures, used at 55 °C",
        "Tuổi thọ cách điện ở ba nhiệt độ, dùng thật ở 55 °C",
      ],
      {
        altplan: {
          c: "@Tuổi thọ cách điện (giờ)",
          x: "@Nhiệt độ thử (°C)",
          use: "55",
          model: "arr",
          dist: "wbl",
        },
      },
    ],
    [
      "noFailure",
      ["Twenty FPC bent, none failed", "Uốn hai mươi mẫu FPC, chưa mẫu nào hỏng"],
      {
        weibayes: {
          t: "@Số chu kỳ uốn (nghìn)",
          n: "@Số mẫu",
          beta: "2",
          r: "0",
          cl: "90",
          at: "50",
        },
      },
    ],
    [
      "microscopeGrr",
      ["Gage R&R of the line width microscope", "Gage R&R kính hiển vi đo bề rộng mạch"],
      {
        gage: {
          part: "@Mẫu",
          op: "@Người đo",
          y: WIDTH,
          alpha: "0.05",
          design: "crossed",
          tol: "20",
        },
      },
    ],
    [
      "microscopeMaster",
      ["Microscope on a 50 µm master, type 1", "Kính hiển vi đo mẫu chuẩn 50 µm, Type 1"],
      {
        gagetype1: {
          c: "@Số đo mẫu chuẩn (µm)",
          ref: "50",
          tol: "20",
          k: "20",
          sv: "6",
          need: "1.33",
          res: "0.01",
        },
      },
    ],
    [
      "aoiRepeat",
      ["Automatic line width gauge: 25 parts, three runs", "Máy đo mạch tự động: 25 mẫu, đo ba lần"],
      {
        gagetype3: {
          a: "@Lần 1 (µm)",
          b: "@Lần 2 (µm)",
          c: "@Lần 3 (µm)",
          tol: "20",
          layout: "wide",
        },
      },
    ],
    [
      "microscopeScale",
      [
        "Bias grows with line width: adjust the microscope",
        "Độ lệch tăng theo bề rộng mạch: cần chỉnh kính hiển vi",
      ],
      { linearity: { r: "@Giá trị chuẩn (µm)", y: "@Số đo (µm)" } },
    ],
    [
      "destructivePeel",
      [
        "Peel test destroys the part: each operator has other parts",
        "Thử bóc stiffener phá huỷ mẫu: mỗi người thử mẫu khác nhau",
      ],
      { gagenested: { y: PEEL, o: "@Người đo", p: "@Mẫu", tol: "8" } },
    ],
    [
      "xrfReadings",
      ["Uncertainty of an XRF nickel reading", "Độ không đảm bảo đo chiều dày Ni bằng XRF"],
      { uncert: { c: "@Số đọc (µm)", ucert: "0.03", kcert: "2", res: "0.001", mpe: "0.05" } },
    ],
    [
      "laboratories",
      ["Six laboratories measure one nickel foil", "Sáu phòng đo cùng đo một mẫu niken"],
      {
        enscore: {
          x: "@Kết quả (µm)",
          ux: "@U phòng đo",
          r: "@Giá trị chuẩn (µm)",
          ur: "@U chuẩn",
        },
      },
    ],
    [
      "proficiency",
      ["Ten laboratories test the same sample", "Mười phòng thử cùng đo một mẫu Ni"],
      { zscore: { c: "@Chiều dày Ni (µm)", g: "@Phòng thử", xa: "4.03", sp: "0.1" } },
    ],
    [
      "peelSensor",
      ["Force sensor of the peel tester", "Hiệu chuẩn cảm biến lực máy thử bóc"],
      { calib: { x: "@Lực chuẩn (N)", y: "@Tín hiệu (mV)", y0: "3.15", m: "1" } },
    ],
    [
      "uncertaintyBudget",
      [
        "Which source dominates the line width uncertainty?",
        "Nguồn nào gây sai số lớn nhất khi đo bề rộng mạch?",
      ],
      {
        gumbudget: {
          name: "@Thành phần",
          u: "@Giá trị (µm)",
          d: "@Số chia",
          c: "@Hệ số nhạy",
          df: "@Bậc tự do",
          mode: "abs",
          k: "two",
        },
      },
    ],
    [
      "training",
      ["Visual inspection training: before and after", "Đào tạo kiểm ngoại quan: trước và sau"],
      { trainsheet: { n: "@Học viên", a: "@Điểm trước", b: "@Điểm sau", need: "70" } },
    ],
    [
      "trainingMethods",
      [
        "Two training methods, allowing for the starting score",
        "So hai cách đào tạo, có tính điểm xuất phát",
      ],
      { ancova: { y: "@Điểm sau", g: "@Cách đào tạo", x: "@Điểm trước" } },
    ],
    [
      "shiftFatigue",
      ["Is coverlay bonding slower late in the shift?", "Cuối ca dán coverlay có chậm hơn đầu ca không?"],
      {
        rmanova: {
          shape: "long",
          s: "@Công nhân",
          t: "@Thời điểm trong ca",
          y: "@Thời gian dán (s)",
        },
      },
    ],
    [
      "impedance",
      ["Impedance of a rigid board, 50 Ω nominal", "Trở kháng board cứng, danh định 50 Ω"],
      {
        capsigma: { c: "@Trở kháng (Ω)", lsl: "45", usl: "55", level: "4" },
        concession: { c: "@Trở kháng (Ω)", lsl: "47", usl: "53", need: "1.33", ask: "0.8" },
      },
    ],
    [
      "impedanceCoupons",
      ["Impedance coupons with measurement uncertainty", "Trở kháng coupon có tính độ không đảm bảo đo"],
      {
        guardband: {
          c: "@Trở kháng (Ω)",
          n: "@Mã coupon",
          lsl: "45",
          usl: "55",
          U: "0.8",
          r: "1",
        },
      },
    ],
    [
      "solderPaste",
      ["Solder paste volume on FPC pads", "Thể tích kem hàn trên pad FPC"],
      {
        capsummary: {
          c: "@Thể tích kem hàn (%)",
          n: "5",
          lsl: "70",
          usl: "130",
          target: "100",
        },
      },
    ],
    [
      "reflow",
      ["Chance of a bad joint against reflow peak", "Khả năng mối hàn hỏng theo nhiệt độ đỉnh reflow"],
      { logistic: { y: "@Kết quả", a: "@Nhiệt độ đỉnh (°C)", event: "NG" } },
    ],
    [
      "shiftRelease",
      ["Three characteristics measured in three shifts", "Ba đặc tính đo ở ba ca"],
      {
        shiftreport: {
          a: "@Mẫu 1",
          b: "@Mẫu 5",
          l: "@LSL",
          u: "@USL",
          k: "@Đặc tính",
          d: "@Ngày",
          s: "@Ca",
        },
      },
    ],
    [
      "shortCauses",
      ["Why are there opens and shorts after etching?", "Vì sao hở, ngắn mạch sau ăn mòn?"],
      { fishbone: { g: "@Nhóm", c: "@Nguyên nhân", effect: "Hở, ngắn mạch sau ăn mòn" } },
    ],
  ];

  const PROJECT_CAPTION = ["New laser drill project", "Dự án máy khoan laser mới"];
  const byType = {};
  for (const [name, caption, charts] of EXAMPLES)
    for (const [type, inputs] of Object.entries(charts)) byType[type] = { name, caption, inputs };

  window.SPCExampleFor = (type) => {
    const own = byType[type];
    if (own) return localize({ csv: dataset(own.name), v: own.inputs, caption: own.caption });
    const project = window.SPCExamples.project[type];
    const match =
      project || Object.values(window.SPCExamples.project).find((example) => example.type === type);
    return match && match.csv ? localize({ csv: match.csv, v: match.v, caption: PROJECT_CAPTION }) : null;
  };
})();
