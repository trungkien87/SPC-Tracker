/* Worked cases by process step and the data of the new machine project. Numbers and limits are assumed. */
(function () {
  "use strict";

  const { dataset } = window.SPCDatasets;
  const withData = (name, example) =>
    Object.defineProperty(example, "csv", { get: () => dataset(name), enumerable: true });

  const project = {
    machneed: withData("machineDemand", {
      type: "machneed",
      v: {
        p: "@Sản phẩm",
        d: "@Sản lượng năm (tấm)",
        c: "@Chu kỳ (s)",
        u: "@Số lần đổi mã",
        m: "30",
        dy: "290",
        h: "21",
        o: "75",
        mx: "90",
      },
    }),
    tolstack: withData("registrationChain", {
      type: "tolstack",
      v: {
        n: "@Kích thước",
        a: "@Danh nghĩa (mm)",
        u: "@Sai lệch trên (mm)",
        l: "@Sai lệch dưới (mm)",
        d: "@Chiều",
        lsl: "0",
        usl: "0.15",
        k: "1",
        b: "1",
      },
    }),
    vendorscore: withData("vendors", {
      type: "vendorscore",
      v: {
        k: "@Tiêu chí",
        w: "@Trọng số",
        q: "@Tối thiểu",
        v1: "@Nhà thầu A",
        v2: "@Nhà thầu B",
        v3: "@Nhà thầu C",
        max: "5",
      },
    }),
    fmeasheet: withData("drillFmea", {
      type: "fmeasheet",
      v: {
        i: "@Trạm",
        f: "@Kiểu lỗi",
        S: "@S",
        O: "@O",
        D: "@D",
        a: "@Biện pháp",
        ss: "9",
        so: "40",
      },
    }),
    linesim: withData("drillLine", {
      type: "linesim",
      v: {
        s: "@Trạm",
        c: "@Chu kỳ (s)",
        v: "@Dao động (%)",
        f: "@MTBF (phút)",
        r: "@MTTR (phút)",
        b: "@Đệm",
        need: "35",
        h: "40",
        sd: "1",
      },
    }),
    fat: withData("fatHoles", {
      type: "relreport",
      v: { c: "@Đường kính lỗ FAT (µm)", need: "1.67", lsl: "68", usl: "82" },
    }),
    gaugesheet: withData("holeMaster", {
      type: "gaugesheet",
      v: { c: "@Số đo lỗ chuẩn (µm)", ref: "75", tol: "14" },
    }),
    sat: withData("satHoles", {
      type: "relreport",
      v: { c: "@Đường kính lỗ (µm)", g: "@Lần chạy", lsl: "68", usl: "82", need: "1.67" },
    }),
    charreport: withData("holeCharacteristics", {
      type: "charreport",
      v: {
        c1: "@Đường kính miệng lỗ (µm)",
        s1: "68 ; 82",
        c2: "@Đường kính đáy lỗ (µm)",
        s2: "57 ; 71",
        c3: "@Độ méo (µm)",
        s3: " ; 5",
        c4: "@Lệch vị trí (µm)",
        s4: " ; 15",
        c5: "@Lẹm keo (µm)",
        s5: " ; 5",
        ix: "mk",
        need: "1.67",
      },
    }),
    procreport: withData("holeProduction", {
      type: "procreport",
      v: { c: "@Đường kính lỗ (µm)", g: "@Ngày", n: "5", need: "1.33", lsl: "68", usl: "82" },
    }),
    oee: withData("drillOee", {
      type: "oee",
      v: {
        g: -1,
        d: "@Ngày",
        p: "@Kế hoạch (phút)",
        s: "@Dừng (phút)",
        i: "@Chu kỳ chuẩn (s)",
        t: "@Tổng làm ra",
        k: "@Hàng đạt",
        h1: "@Đổi mã",
        h2: "@Chờ tấm",
        need: 85,
      },
    }),
    acceptchart: withData("lensDrift", {
      type: "acceptchart",
      v: { c: "@Đường kính lỗ SOP (µm)", n: "5", lsl: "68", usl: "82", p1: "0.135", al: "5" },
    }),
    runfat: withData("fatStops", {
      type: "runtest",
      v: {
        t: "@Dừng (phút)",
        g: "@Nguyên nhân",
        p: 480,
        n: 312,
        ok: 310,
        c: 90,
        a: 95,
        q: 99,
        mb: 60,
        st: "FAT",
      },
    }),
    runsat: withData("satStops", {
      type: "runtest",
      v: {
        t: "@Dừng (phút)",
        g: "@Nguyên nhân",
        p: 480,
        n: 277,
        ok: 273,
        c: 90,
        a: 95,
        q: 99,
        mb: 60,
        st: "SAT",
      },
    }),
    gatereport: withData("requirements", { type: "gatereport", v: {} }),
    punchlist: withData("openItems", { type: "punchlist", v: {} }),
    pminterval: {
      type: "pminterval",
      v: { b: 2.6, e: 1800, cp: 1.5, cf: 14, hy: 6090, pt: "Nguồn laser" },
      csv: "",
    },
    grrsheet: withData("holeGrr", {
      type: "grrsheet",
      v: { part: "@Lỗ", op: "@Người đo", y: "@Số đo (µm)", tol: "14" },
    }),
    gaugestable: withData("holeMasterWeeks", {
      type: "gaugestable",
      v: { c: "@Số đo lỗ chuẩn (µm)", t: "@Tuần", ref: "75", tol: "14", gauge: "Thước đo trên máy" },
    }),
    tco: withData("ownership", { type: "tco", v: { y: 7, r: 8, q: 175000, cu: "triệu đồng" } }),
  };
  const FORMING = ["Circuit forming: exposure, etching, AOI", "Tạo mạch: phơi, ăn mòn, AOI"];
  const DRILLING = ["Drilling and copper plating", "Khoan, mạ đồng"];
  const PRESSING = ["Coverlay, pressing, punching", "Coverlay, ép, đột dập"];
  const FINISH = ["Surface finish, electrical test, reliability", "Bề mặt, kiểm tra điện, độ tin cậy"];
  const MEASURING = ["Measurement systems", "Hệ thống đo"];
  const ASSEMBLY = ["Rigid boards and SMT on FPC", "Board cứng và SMT trên FPC"];

  const cases = [
    {
      id: "01",
      g: FORMING,
      type: "capreport",
      also: ["xbar", "capsummary"],
      name: ["Line width after etching", "Năng lực bề rộng mạch sau ăn mòn"],
      ask: [
        "Can the etching line keep a 50 µm line inside 40–60 µm?",
        "Chuyền ăn mòn có giữ được mạch 50 µm trong khoảng 40–60 µm không?",
      ],
      ans: [
        "Yes. Cpk is 1.86 and Ppk 1.65, both above 1.33, and the mean of 50.5 µm is close to the target.",
        "Có. Cpk 1.86 và Ppk 1.65 đều trên 1.33, trung bình 50.5 µm gần sát đích.",
      ],
      why: [
        "Five points per panel, one panel per shift, 25 subgroups.",
        "Mỗi ca đo một tấm, mỗi tấm 5 điểm, tổng cộng 25 nhóm con.",
      ],
      act: [
        "Keep the settings. Watch the process on an Xbar-R chart. Ask why Ppk is lower than Cpk: the mean moves a little between shifts.",
        "Giữ thông số. Theo dõi bằng biểu đồ Xbar-R. Tìm hiểu vì sao Ppk thấp hơn Cpk: trung bình dịch nhẹ giữa các ca.",
      ],
      trap: [
        "Reading Cpk before checking stability. An unstable process has no Cpk that predicts anything.",
        "Đọc Cpk trước khi kiểm tra ổn định. Quá trình chưa ổn định thì Cpk không dự báo được gì.",
      ],
    },
    {
      id: "02",
      g: FORMING,
      type: "ewma",
      also: ["cusum", "imr"],
      name: ["Etching bath drifts slowly", "Bể ăn mòn trôi chậm"],
      ask: [
        "Is the line width drifting, although no panel is out of limits?",
        "Chưa tấm nào vượt giới hạn, vậy bề rộng mạch có đang trôi không?",
      ],
      ans: [
        "Yes. EWMA signals at panel 48 and stays outside. The drift itself starts after panel 32.",
        "Có. EWMA báo tại tấm 48 và nằm ngoài từ đó. Bản thân độ trôi bắt đầu từ sau tấm 32.",
      ],
      why: [
        "Mean line width of 60 panels; the first 30 set the limits.",
        "Bề rộng mạch trung bình của 60 tấm; 30 tấm đầu dùng để đặt giới hạn.",
      ],
      act: [
        "Check the etchant: specific gravity, acid, temperature, nozzle pressure. Correct it before the next lot.",
        "Kiểm dung dịch ăn mòn: tỷ trọng, axit, nhiệt độ, áp lực vòi phun. Chỉnh trước khi chạy lô tiếp.",
      ],
      trap: [
        "Looking only at single points. A small, lasting shift needs EWMA or CUSUM.",
        "Chỉ nhìn từng điểm. Độ lệch nhỏ nhưng kéo dài phải xem bằng EWMA hoặc CUSUM.",
      ],
    },
    {
      id: "03",
      g: FORMING,
      type: "attr",
      also: ["pareto", "chisq"],
      name: ["Share of bad pieces at AOI", "Tỉ lệ pcs lỗi tại AOI"],
      ask: ["Are the latest night lots really worse?", "Các lô ca đêm gần đây có thật sự xấu hơn không?"],
      ans: [
        "Yes. Lots 26, 28 and 30 are above the upper limit, and all three are night lots. The overall share is 1.485%.",
        "Có. Lô 26, 28 và 30 vượt giới hạn trên và cả ba đều là ca đêm. Tỉ lệ chung là 1.485%.",
      ],
      why: [
        "30 lots of different size; the limits therefore change from lot to lot.",
        "30 lô cỡ mẫu khác nhau nên giới hạn thay đổi theo từng lô.",
      ],
      act: [
        "Hold the three lots. Compare night and day: film change, exposure check, operators. Then draw a Pareto of the night defects.",
        "Giữ ba lô lại. So ca đêm với ca ngày: thay film, kiểm đèn phơi, người thao tác. Sau đó vẽ Pareto lỗi ca đêm.",
      ],
      trap: ["Using an np chart when the lot size changes.", "Dùng biểu đồ np khi cỡ lô thay đổi."],
    },
    {
      id: "04",
      g: DRILLING,
      type: "cmk",
      also: ["relreport", "imr"],
      name: ["Release of a laser drill after service", "Release máy khoan laser sau bảo trì"],
      ask: ["Is the machine capable: Cmk of at least 1.67?", "Máy có đạt Cmk tối thiểu 1.67 không?"],
      ans: [
        "Yes, with little margin: Cmk 1.87, but the lower 95% limit is 1.49.",
        "Đạt nhưng dư ít: Cmk 1.87, cận dưới 95% chỉ 1.49.",
      ],
      why: [
        "50 vias in a row, one material, one operator. Limits 68–82 µm.",
        "50 lỗ liên tiếp, một vật liệu, một người vận hành. Giới hạn 68–82 µm.",
      ],
      act: [
        "Release the machine and confirm with the first production lots. 100 holes would narrow the interval.",
        "Cho release và xác nhận bằng các lô sản xuất đầu tiên. Đo 100 lỗ sẽ thu hẹp khoảng tin cậy.",
      ],
      trap: [
        "Taking Cmk as Cpk. Cmk shows the machine only, not material, shifts and days.",
        "Coi Cmk là Cpk. Cmk chỉ nói về máy, chưa có vật liệu, ca và ngày.",
      ],
    },
    {
      id: "05",
      g: DRILLING,
      type: "vartest",
      also: ["violin", "variability"],
      name: ["Three laser heads", "So sánh ba đầu laser"],
      ask: ["Do the three heads drill with the same spread?", "Ba đầu laser có độ phân tán như nhau không?"],
      ans: [
        "No. Head C has a standard deviation of 2.84 µm, heads A and B 1.50 and 1.08 µm (Levene p < 0.001).",
        "Không. Đầu C có độ lệch chuẩn 2.84 µm, đầu A và B là 1.50 và 1.08 µm (Levene p < 0.001).",
      ],
      why: [
        "30 holes per head, half by day and half at night.",
        "Mỗi đầu 30 lỗ, một nửa ca ngày, một nửa ca đêm.",
      ],
      act: [
        "Service head C: focus, energy stability, suction. Keep critical parts off head C until then.",
        "Bảo trì đầu C: tiêu cự, độ ổn định năng lượng, hút bụi. Trong lúc chờ, không chạy mã khó trên đầu C.",
      ],
      trap: [
        "Comparing only the means. Head C looks fine on average.",
        "Chỉ so trung bình. Nhìn trung bình thì đầu C vẫn ổn.",
      ],
    },
    {
      id: "06",
      g: DRILLING,
      type: "optimizer",
      also: ["regress", "rsm"],
      name: ["Copper plating: thick but even", "Mạ đồng: dày mà vẫn đều"],
      ask: [
        "Which current density and time give thick copper with a small thickness range?",
        "Mật độ dòng và thời gian nào cho lớp đồng dày mà chênh lệch vẫn nhỏ?",
      ],
      ans: [
        "About 2.06 A/dm² for 68.7 minutes: predicted thickness 29.6 µm and range 7.73%.",
        "Khoảng 2.06 A/dm² trong 68.7 phút: dự đoán dày 29.6 µm, chênh lệch 7.73%.",
      ],
      why: ["60 runs in three tanks with different settings.", "60 lần mạ ở ba bể với thông số khác nhau."],
      act: [
        "Run three panels at this setting and compare with the prediction before changing the standard.",
        "Chạy thử ba tấm ở thông số này, so với dự đoán rồi mới đổi tiêu chuẩn.",
      ],
      trap: [
        "Raising the current alone to save time: the edges get thick and the range grows.",
        "Chỉ tăng dòng để rút ngắn thời gian: mép tấm dày lên và chênh lệch tăng.",
      ],
    },
    {
      id: "07",
      g: PRESSING,
      type: "doe",
      also: ["maineffects", "interaction"],
      name: ["Coverlay peel strength", "Lực bóc coverlay"],
      ask: ["Which press settings matter for the peel strength?", "Thông số ép nào ảnh hưởng tới lực bóc?"],
      ans: [
        "Temperature (+1.77 N/cm) and pressure (+1.45 N/cm) matter most, and they help each other (+0.60). Time adds only 0.38.",
        "Nhiệt độ (+1.77 N/cm) và áp lực (+1.45 N/cm) mạnh nhất, hai yếu tố còn hỗ trợ nhau (+0.60). Thời gian chỉ thêm 0.38.",
      ],
      why: ["2³ design with three replicates, 24 presses.", "Thiết kế 2³, lặp ba lần, tổng cộng 24 mẻ ép."],
      act: [
        "Use 180 °C with 3 MPa. Keep 60 minutes if the peel strength is enough: it saves press time.",
        "Dùng 180 °C với 3 MPa. Nếu lực bóc đã đủ thì giữ 60 phút để tiết kiệm giờ máy.",
      ],
      trap: [
        "Changing one setting at a time: the joint effect of temperature and pressure stays hidden.",
        "Đổi từng thông số một: sẽ không thấy tác động kết hợp của nhiệt độ và áp lực.",
      ],
    },
    {
      id: "08",
      g: PRESSING,
      type: "paired",
      also: ["wilcoxon", "anova1"],
      name: ["Panel shrinks in the press", "Tấm co lại khi ép"],
      ask: [
        "Does pressing change the length of the panel (MD)?",
        "Ép có làm thay đổi chiều dài tấm (hướng MD) không?",
      ],
      ans: [
        "Yes. The panel shrinks by 0.0174% on average (95%: 0.0123 to 0.0226), p < 0.001.",
        "Có. Tấm co thêm trung bình 0.0174% (95%: 0.0123 đến 0.0226), p < 0.001.",
      ],
      why: [
        "20 panels measured before and after the press. The same panel gives both values.",
        "20 tấm đo trước và sau khi ép. Cùng một tấm cho cả hai giá trị.",
      ],
      act: [
        "Scale the film by the mean shrinkage. On 400 mm this is about 70 µm.",
        "Bù tỉ lệ film theo độ co trung bình. Với 400 mm thì khoảng 70 µm.",
      ],
      trap: [
        "Using a 2-sample t-test: it ignores that the values belong in pairs.",
        "Dùng t-test hai mẫu: bỏ mất thông tin hai số đo thuộc cùng một tấm.",
      ],
    },
    {
      id: "09",
      g: FINISH,
      type: "boxcox",
      also: ["distrank", "paretotails"],
      name: ["Gold thickness is not normal", "Chiều dày vàng không theo phân bố chuẩn"],
      ask: [
        "How capable is the gold process when the data is skewed?",
        "Dữ liệu chiều dày vàng bị lệch, tính năng lực thế nào cho đúng?",
      ],
      ans: [
        "Transform first (λ = −0.5). Then Ppk is 1.22, below 1.33: not yet capable.",
        "Biến đổi trước (λ = −0.5). Khi đó Ppk là 1.22, dưới 1.33: chưa đạt.",
      ],
      why: [
        "90 XRF readings, assumed limits 0.03–0.15 µm. The Anderson-Darling p-value rises from 0.016 to 0.197.",
        "90 số đo XRF, giới hạn giả định 0.03–0.15 µm. Giá trị p Anderson-Darling tăng từ 0.016 lên 0.197.",
      ],
      act: [
        "Look at the thin side: bath temperature, immersion time, nickel surface.",
        "Xem phía mỏng: nhiệt độ bể, thời gian nhúng, bề mặt niken.",
      ],
      trap: [
        "Calculating Cpk straight from skewed data. The share outside the limit is then wrong.",
        "Tính Cpk thẳng từ dữ liệu lệch. Tỉ lệ vượt giới hạn khi đó sẽ sai.",
      ],
    },
    {
      id: "10",
      g: MEASURING,
      type: "gage",
      also: ["gagetype1", "linearity"],
      name: ["Microscope for line width", "Kính hiển vi đo bề rộng mạch"],
      ask: ["Can we trust the line width readings?", "Có tin được số đo bề rộng mạch không?"],
      ans: [
        "With conditions: Gage R&R takes 11.4% of the tolerance and 11.5% of the study variation; 12 categories can be told apart.",
        "Dùng có điều kiện: Gage R&R chiếm 11.4% dung sai và 11.5% biến động nghiên cứu; phân biệt được 12 nhóm.",
      ],
      why: [
        "10 samples, 3 operators, 2 readings each. Tolerance 20 µm.",
        "10 mẫu, 3 người đo, mỗi người đo 2 lần. Dung sai 20 µm.",
      ],
      act: [
        "Repeatability is the larger part: fix the focus and edge detection settings first.",
        "Độ lặp lại chiếm phần lớn hơn: cố định tiêu cự và cách dò cạnh trước.",
      ],
      trap: [
        "Choosing ten nearly equal samples. The gauge then looks worse than it is.",
        "Chọn mười mẫu gần giống nhau. Khi đó thiết bị trông kém hơn thực tế.",
      ],
    },
    {
      id: "11",
      g: MEASURING,
      type: "agreement",
      also: ["agreesheet"],
      name: ["Inspectors verifying AOI images", "Người kiểm xác nhận ảnh AOI"],
      ask: ["Can all three inspectors work alone?", "Cả ba người kiểm đã làm việc độc lập được chưa?"],
      ans: [
        "Not yet. Inspector 3 matches the reference in only 70.0% of the samples (kappa 0.609); the others reach 90.0% and 100.0%.",
        "Chưa. Người kiểm 3 chỉ khớp đáp án 70.0% số mẫu (kappa 0.609); hai người kia đạt 90.0% và 100.0%.",
      ],
      why: [
        "20 images with a known answer, judged twice by each person.",
        "20 ảnh đã có đáp án, mỗi người đánh giá hai lần.",
      ],
      act: [
        "Train inspector 3 with the images judged wrongly, then repeat the test with new images.",
        "Đào tạo lại người kiểm 3 bằng chính các ảnh chấm sai, rồi kiểm tra lại bằng ảnh mới.",
      ],
      trap: [
        "Looking only at the overall percentage. Passing a bad piece is worse than rejecting a good one.",
        "Chỉ nhìn tỉ lệ chung. Bỏ lọt hàng lỗi nghiêm trọng hơn loại nhầm hàng tốt.",
      ],
    },
    {
      id: "12",
      g: FINISH,
      type: "capbatch",
      also: ["cpkmonth", "box"],
      name: ["Electrical yield between lots", "Yield điện giữa các lô"],
      ask: [
        "Every lot passes. Is the process capable?",
        "Lô nào cũng đạt, vậy quá trình đã đủ năng lực chưa?",
      ],
      ans: [
        "Not quite. All five lots pass alone, but together Ppk is 1.316, just below 1.33: 80.7% of the variation lies between lots.",
        "Chưa hẳn. Cả năm lô đều tự đạt nhưng gộp lại Ppk là 1.316, thấp hơn 1.33: 80.7% biến động là do lệch giữa các lô.",
      ],
      why: [
        "12 panels from each of five lots, lower limit 95%.",
        "Mỗi lô 12 tấm, năm lô, giới hạn dưới 95%.",
      ],
      act: [
        "Ask what was different in lot 4 (mean 96.4%): material, plating bath, shift.",
        "Tìm điểm khác của lô 4 (trung bình 96.4%): vật liệu, bể mạ, ca.",
      ],
      trap: [
        "Judging lots one by one and never looking at them together.",
        "Chỉ đánh giá từng lô mà không bao giờ nhìn gộp.",
      ],
    },
    {
      id: "13",
      g: FINISH,
      type: "weibullan",
      also: ["lifesheet", "weibayes"],
      name: ["Dynamic bending life", "Tuổi thọ uốn động"],
      ask: [
        "Do 90% of the circuits survive 50 thousand bends?",
        "Có ít nhất 90% mạch chịu được 50 nghìn chu kỳ uốn không?",
      ],
      ans: [
        "Likely, not proven. Reliability at 50 thousand is 92.4% and B10 is 55.9 thousand, but the 95% interval starts at 41.8.",
        "Có khả năng nhưng chưa chắc. Độ tin cậy tại 50 nghìn là 92.4%, B10 là 55.9 nghìn, nhưng khoảng 95% bắt đầu từ 41.8.",
      ],
      why: [
        "40 samples; the test stopped at 200 thousand cycles with 3 samples still good.",
        "40 mẫu; dừng thử ở 200 nghìn chu kỳ khi còn 3 mẫu chưa hỏng.",
      ],
      act: [
        "Test more samples. β = 2.55 means wear or fatigue: look at the copper grain direction and the bend radius.",
        "Thử thêm mẫu. β = 2.55 nghĩa là mòn hoặc mỏi: xem hướng thớ đồng và bán kính uốn.",
      ],
      trap: [
        "Leaving out the samples that did not fail. They carry information too.",
        "Bỏ các mẫu chưa hỏng ra ngoài. Chúng cũng mang thông tin.",
      ],
    },
    {
      id: "14",
      g: PRESSING,
      type: "cusum",
      also: ["acceptchart", "imr"],
      name: ["Punch die wear", "Mòn khuôn đột"],
      ask: ["Since when has the die been wearing?", "Khuôn đột bắt đầu mòn từ lúc nào?"],
      ans: [
        "CUSUM signals at part 55 and stays above the limit from part 58. The curve leaves zero soon after part 45.",
        "CUSUM báo tại chi tiết 55 và nằm trên giới hạn từ chi tiết 58. Đường cộng dồn rời mức 0 ngay sau chi tiết 45.",
      ],
      why: [
        "Outline width of 70 parts, target 12.000 mm; the first 25 set the spread.",
        "Bề rộng biên dạng của 70 chi tiết, đích 12.000 mm; 25 chi tiết đầu dùng để ước lượng độ phân tán.",
      ],
      act: [
        "Plan the next grinding by the number of strokes, not by the first bad part.",
        "Lập lịch mài khuôn theo số nhát đột, không đợi tới khi có hàng lỗi.",
      ],
      trap: [
        "Restarting the sum after every small correction: the chart then never signals.",
        "Đặt lại tổng cộng dồn sau mỗi lần chỉnh nhỏ: biểu đồ sẽ không bao giờ báo.",
      ],
    },
    {
      id: "15",
      g: ASSEMBLY,
      type: "guardband",
      also: ["capsigma", "uncert"],
      name: ["Impedance close to the limit", "Trở kháng sát giới hạn"],
      ask: [
        "Which coupons can be accepted when the measurement has U = 0.8 Ω?",
        "Phép đo có U = 0.8 Ω, coupon nào được nhận?",
      ],
      ans: [
        "26 of 30 pass, 2 fail and 2 are undecided: they lie within 0.8 Ω of the limit.",
        "26 trên 30 đạt, 2 không đạt và 2 chưa kết luận được: chúng nằm trong vùng 0.8 Ω sát giới hạn.",
      ],
      why: [
        "Rigid board, 50 Ω nominal, assumed limits 45–55 Ω.",
        "Board cứng, danh định 50 Ω, giới hạn giả định 45–55 Ω.",
      ],
      act: [
        "Measure the two undecided coupons again with a better method or more readings.",
        "Đo lại hai coupon chưa kết luận bằng cách đo tốt hơn hoặc đo nhiều lần.",
      ],
      trap: [
        "Agreeing on the decision rule only after the measurement.",
        "Đo xong rồi mới thống nhất quy tắc kết luận.",
      ],
    },
    {
      id: "16",
      g: ASSEMBLY,
      type: "capsummary",
      also: ["xbar", "threeway"],
      name: ["Solder paste on FPC pads", "Kem hàn trên pad FPC"],
      ask: [
        "Is the printed paste volume stable and capable?",
        "Thể tích kem hàn sau in có ổn định và đủ năng lực không?",
      ],
      ans: [
        "Yes. No point is out of control, the mean is 102.1% and Cpk 1.55.",
        "Có. Không có điểm ngoài kiểm soát, trung bình 102.1%, Cpk 1.55.",
      ],
      why: [
        "Five pads per board, 20 boards, assumed limits 70–130%.",
        "Mỗi tấm 5 pad, 20 tấm, giới hạn giả định 70–130%.",
      ],
      act: [
        "Keep the printer settings. The FPC must lie flat on its carrier: check the vacuum every shift.",
        "Giữ thông số máy in. FPC phải phẳng trên carrier: kiểm chân không mỗi ca.",
      ],
      trap: [
        "Measuring always the same pad: the differences between pads stay hidden.",
        "Luôn đo cùng một pad: sẽ không thấy chênh lệch giữa các pad.",
      ],
    },
  ];
  /* a case uses the table and the inputs of its chart example */
  for (const item of cases)
    for (const key of ["csv", "v"])
      Object.defineProperty(item, key, { get: () => window.SPCExampleFor(item.type)[key], enumerable: true });
  window.SPCExamples = { cases, project };
})();
