/* The question each chart answers, [English, Vietnamese]. Shown in the gallery and in Help. */
(function () {
  "use strict";

  const QUESTIONS = {
    imr: ["Is each single measurement stable over time?", "Từng giá trị đo có ổn định theo thời gian không?"],
    xbar: [
      "Are the mean and spread of each subgroup stable?",
      "Trung bình và độ phân tán của nhóm con có ổn định không?",
    ],
    threeway: [
      "Are spread within a panel and between panels stable?",
      "Dao động trong panel và giữa các panel có ổn định không?",
    ],
    ma: ["Is the mean moving slightly?", "Trung bình có dịch nhẹ không?"],
    ewma: ["Is the mean drifting slowly?", "Trung bình có trôi chậm không?"],
    cusum: ["When did a small shift start?", "Độ lệch nhỏ bắt đầu từ khi nào?"],
    attr: ["Is the defect count or defect rate stable?", "Số lỗi hoặc tỉ lệ lỗi có ổn định không?"],
    shortrun: [
      "Many part numbers in short runs: is the process stable?",
      "Nhiều mã hàng, loạt ngắn: quá trình có ổn định không?",
    ],
    acceptchart: [
      "Is the mean still far enough from the specification limits?",
      "Trung bình còn đủ xa giới hạn kỹ thuật không?",
    ],
    runchart: [
      "Does the data trend, cluster or repeat?",
      "Dữ liệu có xu hướng, co cụm hoặc lặp chu kỳ không?",
    ],
    capreport: [
      "Does the process meet its specification limits?",
      "Quá trình có đạt giới hạn kỹ thuật không?",
    ],
    capsummary: [
      "Is it stable, normal and capable, on one page?",
      "Có ổn định, phân bố chuẩn và đủ năng lực không, trên một trang?",
    ],
    procreport: ["How did Cpk and Ppk do in each period?", "Cpk, Ppk của từng kỳ ra sao?"],
    charreport: ["Which characteristic has the lowest capability?", "Đặc tính nào có năng lực thấp nhất?"],
    cmk: ["Is the machine itself capable?", "Bản thân máy có đủ năng lực không?"],
    relreport: ["Can the machine be released?", "Máy đã đủ điều kiện release chưa?"],
    cpkmonth: ["Is capability getting better or worse by period?", "Năng lực theo kỳ tốt lên hay xấu đi?"],
    capsigma: [
      "Which limits are possible at a chosen sigma level?",
      "Ở mức sigma đã chọn thì giới hạn nào đạt được?",
    ],
    boxcox: [
      "Skewed, positive data: what is the capability?",
      "Dữ liệu dương, bị lệch: năng lực là bao nhiêu?",
    ],
    johnson: [
      "Strongly non-normal data: what is the capability?",
      "Dữ liệu rất khác phân bố chuẩn: năng lực là bao nhiêu?",
    ],
    capbatch: [
      "Does the spread come from inside the lots or between them?",
      "Dao động nằm trong lô hay giữa các lô?",
    ],
    tolstack: [
      "Will the stacked layers still fit their total tolerance?",
      "Nhiều lớp cộng lại có còn nằm trong dung sai tổng không?",
    ],
    tolint: ["Which range holds 99% of the product?", "Khoảng nào chứa 99% sản phẩm?"],
    gagetype1: [
      "Is the gauge accurate and repeatable on one reference?",
      "Thiết bị đo có đúng và lặp lại tốt trên một mẫu chuẩn không?",
    ],
    gaugesheet: ["Cg and Cgk of a gauge, as a one-page report", "Cg, Cgk của thiết bị đo, báo cáo một trang"],
    linearity: ["Is the bias the same over the whole range?", "Độ lệch có như nhau trên toàn dải đo không?"],
    gaugestable: [
      "Does the gauge stay the same from week to week?",
      "Thiết bị đo có giữ ổn định theo tuần không?",
    ],
    gage: ["How much of the spread comes from measuring?", "Bao nhiêu dao động là do việc đo?"],
    grrsheet: ["Gage R&R with six panels, as a one-page report", "Gage R&R sáu ô, báo cáo một trang"],
    gagetype3: [
      "Automatic gauge, no operator: is it repeatable?",
      "Máy đo tự động, không có người đo: có lặp lại tốt không?",
    ],
    gagenested: [
      "Destructive test: how large is the measuring error?",
      "Thử phá huỷ: sai số đo lớn bao nhiêu?",
    ],
    agreement: [
      "Do inspectors agree with each other and the reference?",
      "Người kiểm có thống nhất với nhau và với đáp án không?",
    ],
    agreesheet: ["Inspector assessment, as a one-page report", "Đánh giá người kiểm, báo cáo một trang"],
    uncert: ["How uncertain is this measurement?", "Kết quả đo này không chắc chắn bao nhiêu?"],
    gumbudget: ["Which source adds the most uncertainty?", "Nguồn nào gây độ không đảm bảo lớn nhất?"],
    guardband: [
      "Accept or reject, when the measurement is uncertain?",
      "Nhận hay loại khi kết quả đo có độ không đảm bảo?",
    ],
    calib: ["Which true value belongs to this reading?", "Số đọc này ứng với giá trị thật nào?"],
    enscore: [
      "Does our laboratory agree with the reference?",
      "Phòng đo của ta có khớp với giá trị chuẩn không?",
    ],
    zscore: ["Which laboratory is far from the others?", "Phòng thử nào lệch khỏi các phòng khác?"],
    ttest1: ["Is the mean different from the target?", "Trung bình có khác mục tiêu không?"],
    ttest2: ["Are two means different?", "Hai trung bình có khác nhau không?"],
    paired: ["Same samples measured twice: did they change?", "Cùng mẫu đo hai lần: có thay đổi không?"],
    sumtest: [
      "Only n, mean and SD are known: are the means different?",
      "Chỉ biết n, trung bình, độ lệch chuẩn: có khác nhau không?",
    ],
    anova1: ["Is any group mean different?", "Có nhóm nào khác trung bình không?"],
    anova2: ["Do two factors matter, and do they interact?", "Hai yếu tố có ảnh hưởng và tương tác không?"],
    nestedanova: [
      "Does the spread come from lots, panels or points?",
      "Dao động đến từ lô, panel hay điểm đo?",
    ],
    rmanova: [
      "Same samples over time: did the mean change?",
      "Cùng mẫu đo nhiều lần: trung bình có đổi không?",
    ],
    ancova: [
      "Groups with different starting values: are they different?",
      "Các nhóm có điểm xuất phát khác nhau: có khác thật không?",
    ],
    glm: [
      "Several factors, unequal group sizes: which ones matter?",
      "Nhiều yếu tố, cỡ nhóm không đều: yếu tố nào quan trọng?",
    ],
    vartest: ["Is the spread of the groups equal?", "Độ phân tán các nhóm có bằng nhau không?"],
    prop: ["Are two defect rates different?", "Hai tỉ lệ lỗi có khác nhau không?"],
    chisq: [
      "Does the kind of defect depend on line or shift?",
      "Loại lỗi có phụ thuộc vào line hoặc ca không?",
    ],
    var1: ["Is the spread within the required value?", "Độ phân tán có đạt mức yêu cầu không?"],
    gof: ["Do the counts follow the expected shares?", "Số đếm có đúng tỉ lệ kỳ vọng không?"],
    nonpar: [
      "Groups that are not normal: are they different?",
      "Các nhóm không theo phân bố chuẩn: có khác nhau không?",
    ],
    wilcoxon: [
      "Paired data that is not normal: did it change?",
      "Dữ liệu ghép cặp không chuẩn: có thay đổi không?",
    ],
    regress: [
      "Which settings change the result, and by how much?",
      "Thông số nào làm đổi kết quả, và đổi bao nhiêu?",
    ],
    corr: ["Which measurements move together?", "Những đại lượng nào thay đổi cùng nhau?"],
    logistic: ["How does a setting change the chance of NG?", "Thông số ảnh hưởng thế nào đến xác suất NG?"],
    refcurve: ["How far is the data from a known curve?", "Dữ liệu cách đường lý thuyết bao xa?"],
    describe: ["What are the mean, spread and shape?", "Trung bình, độ phân tán và hình dạng ra sao?"],
    grubbs: ["Is the farthest value an outlier?", "Giá trị xa nhất có phải ngoại lai không?"],
    power: ["How many samples are needed?", "Cần bao nhiêu mẫu?"],
    doeplan: [
      "Which runs are needed for 2-level factors?",
      "Cần chạy những thí nghiệm nào với yếu tố 2 mức?",
    ],
    rsmplan: [
      "Which runs find the best point on a curved surface?",
      "Cần chạy thí nghiệm nào để tìm điểm tốt nhất?",
    ],
    mixplan: ["Which blends should be tested?", "Cần thử những tỉ lệ pha trộn nào?"],
    doe: ["Which factor matters most?", "Yếu tố nào quan trọng nhất?"],
    rsm: ["Which settings give the best result?", "Cài đặt nào cho kết quả tốt nhất?"],
    mixture: ["Which blend gives the best result?", "Tỉ lệ pha trộn nào cho kết quả tốt nhất?"],
    splitplot: [
      "One factor is hard to change: does it matter?",
      "Một yếu tố khó thay đổi: nó có ảnh hưởng không?",
    ],
    maineffects: ["How does each factor move the mean?", "Mỗi yếu tố làm trung bình dịch thế nào?"],
    interaction: [
      "Does the effect of one factor depend on another?",
      "Ảnh hưởng của yếu tố này có phụ thuộc yếu tố kia không?",
    ],
    multivari: [
      "Is the spread by position, by panel or by time?",
      "Dao động theo vị trí, theo panel hay theo thời gian?",
    ],
    optimizer: [
      "Which settings satisfy several requirements together?",
      "Cài đặt nào thoả nhiều yêu cầu cùng lúc?",
    ],
    weibullan: ["How long does the product last?", "Sản phẩm bền bao lâu?"],
    weibayes: [
      "Few or no failures: what life can be claimed?",
      "Ít hoặc không hỏng: có thể khẳng định tuổi thọ nào?",
    ],
    lifesheet: ["Life of two designs, as a one-page report", "Tuổi thọ hai thiết kế, báo cáo một trang"],
    altplan: [
      "Tested under stress: what is the life in real use?",
      "Thử ở điều kiện khắc nghiệt: tuổi thọ khi dùng thật là bao nhiêu?",
    ],
    accfactor: [
      "How many hours of use equal the test hours?",
      "Số giờ thử tương đương bao nhiêu giờ sử dụng?",
    ],
    demoplan: ["How many samples prove the reliability?", "Cần bao nhiêu mẫu để chứng minh độ tin cậy?"],
    sprtplan: ["When can a pass/fail test stop early?", "Khi nào được dừng sớm phép thử đạt/hỏng?"],
    distfit: ["Does this distribution fit the data?", "Phân bố này có khớp dữ liệu không?"],
    distrank: ["Which distribution fits best?", "Phân bố nào khớp nhất?"],
    qq: ["Is the data normal?", "Dữ liệu có theo phân bố chuẩn không?"],
    paretotails: ["How far do the extreme values reach?", "Các giá trị cực đoan vươn xa đến đâu?"],
    kde: ["What is the smooth shape of the data?", "Hình dạng trơn của dữ liệu ra sao?"],
    ecdf: ["What share is below a given value?", "Bao nhiêu phần trăm nhỏ hơn một giá trị?"],
    gmm: ["Is the data a mix of two sources?", "Dữ liệu có phải trộn từ hai nguồn không?"],
    distplot: ["What does this distribution look like?", "Phân bố này có hình dạng thế nào?"],
    probcalc: [
      "What is the probability of a value or range?",
      "Xác suất của một giá trị hoặc khoảng là bao nhiêu?",
    ],
    bivar: [
      "Which X, Y pairs are normal, which are unusual?",
      "Cặp X, Y nào bình thường, cặp nào bất thường?",
    ],
    copula: [
      "How do two variables depend on each other at the extremes?",
      "Hai biến phụ thuộc nhau thế nào ở vùng cực đoan?",
    ],
    pareto: ["Which defects make up most of the total?", "Loại lỗi nào chiếm phần lớn?"],
    fishbone: ["What could cause this problem?", "Những nguyên nhân nào có thể gây ra lỗi này?"],
    aql: [
      "Which sample size and accept number protect both sides?",
      "Cỡ mẫu và số chấp nhận nào bảo vệ cả hai bên?",
    ],
    oee: ["Where does the machine lose time?", "Máy mất thời gian ở đâu?"],
    shiftreport: ["Can the shift start production?", "Ca này được phép bắt đầu sản xuất chưa?"],
    concession: [
      "Cpk is too low: what does a concession request need?",
      "Cpk thấp: đơn xin nhân nhượng cần những gì?",
    ],
    trainsheet: ["Did the training work?", "Đào tạo có hiệu quả không?"],
    machneed: ["How many machines are needed?", "Cần bao nhiêu máy?"],
    vendorscore: ["Which supplier scores best?", "Nhà thầu nào đạt điểm cao nhất?"],
    fmeasheet: ["Which failure mode must be handled first?", "Kiểu lỗi nào phải xử lý trước?"],
    tco: ["Which offer is cheapest over its whole life?", "Chào giá nào rẻ nhất tính cả vòng đời?"],
    linesim: ["Which station limits the line output?", "Trạm nào giới hạn sản lượng của line?"],
    runtest: ["Does the machine pass its FAT or SAT run?", "Máy có qua được lượt chạy FAT hoặc SAT không?"],
    gatereport: ["Is every requirement met at each gate?", "Mỗi chặng đã đạt đủ yêu cầu chưa?"],
    punchlist: ["Which open items block the release?", "Việc tồn nào đang chặn release?"],
    pminterval: ["When should a part be replaced?", "Nên thay linh kiện sau bao lâu?"],
    line: ["How does a value change?", "Giá trị thay đổi thế nào?"],
    scatter: ["Are two measurements related?", "Hai đại lượng có liên hệ không?"],
    bubble: [
      "Two measurements and a size: what is the pattern?",
      "Hai đại lượng kèm độ lớn: có quy luật gì?",
    ],
    stairs: ["When does a level change step by step?", "Mức thay đổi theo bậc vào lúc nào?"],
    area: ["How do parts add up to a total over time?", "Các phần cộng thành tổng thế nào theo thời gian?"],
    stem: ["What is the count at each point?", "Số đếm tại từng điểm là bao nhiêu?"],
    gscatter: ["Does the relation differ between groups?", "Mối liên hệ có khác nhau giữa các nhóm không?"],
    swarm: ["Where does every single value lie in each group?", "Từng giá trị nằm ở đâu trong mỗi nhóm?"],
    binscatter: ["Many points: where are most of them?", "Rất nhiều điểm: phần lớn nằm ở đâu?"],
    comet: ["In which order did the values appear?", "Các giá trị xuất hiện theo thứ tự nào?"],
    bar: ["How do groups compare?", "Các nhóm so với nhau thế nào?"],
    barh: ["How do groups with long names compare?", "So sánh các nhóm có tên dài"],
    barstack: ["How is each total made up?", "Mỗi tổng gồm những phần nào?"],
    pie: ["What is the share of each part?", "Mỗi phần chiếm bao nhiêu?"],
    donut: ["What is the share of each part, and the total?", "Mỗi phần chiếm bao nhiêu, tổng là bao nhiêu?"],
    hist: ["How is the data spread?", "Dữ liệu phân tán thế nào?"],
    box: [
      "How do the groups differ in level and spread?",
      "Các nhóm khác nhau về mức và độ phân tán ra sao?",
    ],
    violin: ["What shape does each group have?", "Mỗi nhóm có hình dạng phân bố thế nào?"],
    hist2: ["Which X, Y combinations are most frequent?", "Cặp X, Y nào xuất hiện nhiều nhất?"],
    scatterhist: [
      "Relation and spread of two measurements together",
      "Mối liên hệ và độ phân tán của hai đại lượng",
    ],
    raincloud: [
      "Shape, summary and every value of each group",
      "Hình dạng, tóm tắt và từng giá trị của mỗi nhóm",
    ],
    variability: ["Which grouping level holds the spread?", "Dao động nằm ở cấp nhóm nào?"],
    heatmap: ["Which combination of two groups stands out?", "Tổ hợp hai nhóm nào nổi bật?"],
    plotmatrix: ["Which pairs of measurements are related?", "Những cặp đại lượng nào có liên hệ?"],
    parallel: ["What do good and bad samples have in common?", "Mẫu tốt và mẫu xấu có điểm gì chung?"],
    andrews: ["Which samples behave alike?", "Những mẫu nào giống nhau?"],
    glyph: [
      "How do a few items compare on many points?",
      "Vài đối tượng khác nhau thế nào trên nhiều tiêu chí?",
    ],
    biplot: [
      "Which variables explain most of the differences?",
      "Biến nào giải thích phần lớn sự khác biệt?",
    ],
    wordcloud: ["Which words or defects appear most?", "Từ hoặc lỗi nào xuất hiện nhiều?"],
    bubblecloud: ["Which items are largest?", "Mục nào lớn nhất?"],
    contour: [
      "Where on the panel is the value high or low?",
      "Vị trí nào trên panel có giá trị cao hoặc thấp?",
    ],
    imagesc: ["What does a grid of values look like?", "Bảng lưới giá trị trông thế nào?"],
    contourline: ["Where do the lines of equal value run?", "Các đường đồng mức chạy thế nào?"],
    fcontour: ["What does f(x, y) look like from above?", "Hàm f(x, y) nhìn từ trên xuống ra sao?"],
    pcolor: ["Value of each cell on the panel", "Giá trị của từng ô trên panel"],
    spy: ["Where in the table are the non-zero cells?", "Ô khác 0 nằm ở đâu trong bảng?"],
    quiver: ["Which way and how far is each point shifted?", "Mỗi điểm lệch về hướng nào, bao nhiêu?"],
    feather: ["How does the shift change from one to the next?", "Độ lệch thay đổi thế nào theo thứ tự?"],
    streamline: ["Which path does the flow take?", "Dòng chảy đi theo đường nào?"],
    polarplot: ["How does a value change around a circle?", "Giá trị thay đổi thế nào quanh vòng tròn?"],
    polarscatter: ["Which points lie at which angle?", "Điểm nào nằm ở góc nào?"],
    polarbubble: ["Angle, radius and size of each point", "Góc, bán kính và độ lớn của từng điểm"],
    polarhist: ["Which directions are most frequent?", "Hướng nào xuất hiện nhiều nhất?"],
    compass: ["Direction and size of a few offsets", "Hướng và độ lớn của vài độ lệch"],
    fpolar: ["What does r(t) look like?", "Hàm r(t) có hình dạng gì?"],
    func: ["What does y = f(x) look like?", "Hàm y = f(x) có hình dạng gì?"],
    fft: ["Which frequencies are in the vibration?", "Rung động có những tần số nào?"],
    fimplicit: ["Which points satisfy f(x, y) = 0?", "Những điểm nào thoả f(x, y) = 0?"],
    surf: ["How does a value change over two variables?", "Giá trị thay đổi thế nào theo hai biến?"],
    surfc: ["Surface and its contour lines together", "Mặt 3D kèm đường mức"],
    surfl: ["Small bumps on a surface", "Chỗ lồi lõm nhỏ trên bề mặt"],
    fsurf: ["What does z = f(x, y) look like?", "Hàm z = f(x, y) có hình dạng gì?"],
    fimplicit3: ["Which surface satisfies f(x, y, z) = 0?", "Mặt nào thoả f(x, y, z) = 0?"],
    waterfall: ["How do sections change one after another?", "Các lát cắt thay đổi lần lượt thế nào?"],
    ribbon: ["Compare a few sections side by side", "So vài lát cắt cạnh nhau"],
    contour3: ["Lines of equal height in space", "Đường đồng mức trong không gian"],
    mesh: ["Surface as a grid, without fill", "Bề mặt dạng lưới, không tô"],
    meshc: ["Grid and its contour lines together", "Lưới kèm đường mức"],
    meshz: ["Grid with a curtain to the base", "Lưới có rèm xuống đáy"],
    fmesh: ["z = f(x, y) as a grid", "Hàm z = f(x, y) dạng lưới"],
    scatter3: ["Are three measurements related?", "Ba đại lượng có liên hệ không?"],
    plot3: ["Which path runs through space?", "Đường đi trong không gian ra sao?"],
    bubble3: ["Three measurements and a size", "Ba đại lượng kèm độ lớn"],
    swarm3: ["Every value over two groups", "Từng giá trị theo hai nhóm"],
    fplot3: ["Path given by x(t), y(t), z(t)", "Đường cho bởi x(t), y(t), z(t)"],
    comet3: ["In which order was the path travelled?", "Đường được đi theo thứ tự nào?"],
    bar3: ["Groups and series as 3D bars", "Nhóm và chuỗi dạng cột 3D"],
    bar3h: ["Groups and series as horizontal 3D bars", "Nhóm và chuỗi dạng cột 3D nằm ngang"],
    stem3: ["What is the value at each X, Y point?", "Giá trị tại từng điểm X, Y là bao nhiêu?"],
    slice: ["What is the value inside a volume?", "Giá trị bên trong khối là bao nhiêu?"],
    quiver3: ["Direction and speed in space", "Hướng và tốc độ trong không gian"],
    coneplot: ["Direction and speed as cones", "Hướng và tốc độ dạng hình nón"],
    streamtube: ["Path and speed of a flow in space", "Đường đi và tốc độ dòng chảy trong không gian"],
  };
  /* data of the basic charts; the others are read from their own input list */
  const BASIC_NEEDS = {
    line: ["1 or more number columns", "1 hoặc nhiều cột số"],
    scatter: ["2 number columns", "2 cột số"],
    bar: ["1 group column, 1 number column", "1 cột nhóm, 1 cột số"],
    hist: ["1 number column", "1 cột số"],
    imr: ["1 number column in time order", "1 cột số, đúng thứ tự thời gian"],
    pareto: ["1 name column, 1 count column", "1 cột tên, 1 cột số lượng"],
    box: ["1 number column, 1 group column", "1 cột số, 1 cột nhóm"],
    pie: ["1 name column, 1 number column", "1 cột tên, 1 cột số"],
    contour: ["3 number columns: X, Y, value", "3 cột số: X, Y, giá trị"],
    surf: ["3 number columns: X, Y, value", "3 cột số: X, Y, giá trị"],
    fft: ["1 number column, equal time steps", "1 cột số, bước thời gian đều"],
    func: ["No table needed", "Không cần bảng dữ liệu"],
  };
  function needs(id) {
    if (BASIC_NEEDS[id]) {
      return BASIC_NEEDS[id];
    }
    const type = window.Extra.types[id];
    if (!type || type.noData) {
      return ["No table needed", "Không cần bảng dữ liệu"];
    }
    const columns = type.controls.filter((control) => control.kind === "col");
    const required = columns.filter((control) => !control.optional);
    const numbers = required.filter((control) => !control.any).length;
    const names = required.length - numbers;
    const english = [];
    const vietnamese = [];
    if (numbers) {
      english.push(`${numbers} number column${numbers > 1 ? "s" : ""}`);
      vietnamese.push(`${numbers} cột số`);
    }
    if (names) {
      english.push(`${names} name or group column${names > 1 ? "s" : ""}`);
      vietnamese.push(`${names} cột tên hoặc nhóm`);
    }
    if (!columns.length) {
      return ["A table of number columns", "Bảng gồm nhiều cột số"];
    }
    if (type.controls.some((control) => control.id === "lsl" || control.id === "usl")) {
      english.push("LSL or USL");
      vietnamese.push("LSL hoặc USL");
    }
    return [english.join(", "), vietnamese.join(", ")];
  }
  /* words of the longer names used before: still found by the search */
  const WORDS = {
    scatter: "và",
    box: "hộp",
    capsummary: "report báo cáo",
    chisq: "mối liên hệ",
    relreport: "by run theo lần chạy",
    procreport: "process quá trình",
    charreport: "overview of several characteristics tổng hợp",
    grrsheet: "panels hình",
    agreesheet: "ok ng",
    lifesheet: "weibull design comparison so sánh thiết kế",
    trainsheet: "before after trước sau",
    guardband: "measurement uncertainty đạt không theo độ đảm đo",
    tolstack: "worst case and statistical rss trường hợp xấu nhất và thống kê",
    acceptchart: "tool wear batch shifts dao mòn đổi lô",
    oee: "time loss breakdown phân tích tổn thất thời gian",
    gaugestable: "over time theo thời gian",
    threeway: "several positions per sample nhiều vị trí mỗi lần lấy mẫu",
    machneed: "số cần theo tải",
    vendorscore: "with weighted criteria theo tiêu chí có trọng số",
    fmeasheet: "design priorities thứ tự thiết kế",
    linesim: "bottleneck buffers breakdowns điểm nghẽn bộ đệm sự cố máy",
    runtest: "stops mtbf mttr output dừng máy sản lượng",
    gatereport: "specification fat sat release spec",
    punchlist: "punch list danh sách khi",
    pminterval: "replacement pm thay phụ tùng",
    tco: "supplier comparison so sánh nhà thầu",
    ma: "ma",
    attr: "charts",
    shortrun: "z-mr dnom",
    cusum: "tổng tích luỹ",
    aql: "rql oc curve đường",
    runchart: "randomness tests kiểm tra tính ngẫu nhiên",
    fishbone: "cause and effect nhân quả",
    boxcox: "for non-normal data cho dữ liệu không chuẩn",
    qq: "anderson-darling",
    johnson: "transformation với biến đổi",
    capsigma: "3σ 6σ choose distribution chọn phân bố",
    cpkmonth: "month cpk ppk cmk tháng",
    capbatch: "between within giữa trong",
    concession: "form khi chưa đạt",
    capreport: "cp cpk pp ppk ppm",
    gagetype1: "nghiên cứu",
    gage: "anova",
    gagetype3: "no operator nghiên cứu không có người",
    gagenested: "destructive đo phá huỷ",
    linearity: "của",
    uncert: "gum",
    enscore: "laboratory against reference phòng đo so với chuẩn",
    zscore: "proficiency testing thử nghiệm liên phòng",
    calib: "and inverse prediction và suy ngược giá trị đo",
    gumbudget: "from sensitivity coefficients ngân sách dạng có hệ số nhạy",
    prop: "or proportions hoặc",
    anova2: "with interaction có tương tác",
    nonpar: "tests mann-whitney kruskal-wallis",
    wilcoxon: "sample or paired hạng có dấu một mẫu hoặc ghép cặp",
    var1: "chi-square khi bình",
    gof: "chi-square khi bình phương",
    corr: "pearson spearman",
    tolint: "normal data phân bố chuẩn",
    rmanova: "same subjects measured several times cùng đối tượng nhiều lần",
    ancova: "compare groups adjusted for covariate so nhóm đã hiệu chỉnh theo biến",
    sumtest: "compare mean sd dữ liệu",
    nestedanova: "inside with variance components nằm trong kèm thành phần phương sai",
    glm: "unbalanced allowed cho phép không cân bằng",
    refcurve: "user-defined tự nhập",
    maineffects: "doe",
    interaction: "doe",
    doe: "doe analyse 2-level",
    doeplan: "doe create 2-level tạo bảng thí nghiệm",
    rsm: "doe quadratic bậc hai",
    rsmplan: "doe create ccd box-behnken tạo bảng",
    splitplot: "hard-to-change factor kiểu chia chính phụ",
    optimizer: "doe",
    mixplan: "create simplex lattice tạo bảng mạng",
    mixture: "analyse scheffé quadratic bậc hai",
    weibullan: "life reliability tuổi thọ độ tin cậy",
    demoplan: "pass fail up to failures đạt hỏng cho phép tối đa mẫu",
    accfactor: "calculator arrhenius peck coffin-manson power law tính luỹ thừa",
    altplan: "arrhenius inverse power law luỹ thừa nghịch",
    sprtplan: "probability ratio pass fail theo tỉ số xác suất đạt hỏng",
    weibayes: "few or no failures known ít hoặc không có mẫu hỏng biết trước",
    distfit: "to data vào dữ liệu",
    distrank: "compare all distributions best fit mọi khớp nhất",
    distplot: "no data không cần dữ liệu",
    kde: "ksdensity",
    gmm: "variable biến",
    bivar: "normal chuẩn",
    binscatter: "mật độ điểm",
    spy: "spy",
    glyph: "glyph",
    contourline: "chỉ",
    quiver: "quiver arrows mũi tên",
    surfc: "below đáy",
    meshc: "below đáy",
    pcolor: "giả pcolor",
    streamline: "2-d field trường 2d",
    comet: "comet sao chổi",
    comet3: "comet sao chổi",
  };
  /* a chart whose own title is a result shows its name; the result stands beside the chart */
  const NAMED = new Set(
    (
      "capsigma concession enscore zscore uncert gumbudget calib var1 tolint gof grubbs agreement prop power " +
      "optimizer gagetype3 glyph andrews quiver3 coneplot streamtube feather parallel weibayes distrank"
    ).split(" "),
  );
  const STARTS = [
    [/^2-sample t: /, "Kiểm định t hai mẫu: "],
    [/^1-sample t: /, "Kiểm định t một mẫu: "],
    [/^Paired t: /, "Kiểm định t ghép cặp: "],
    [/^Regression: /, "Hồi quy: "],
    [/^Logistic regression: /, "Hồi quy logistic: "],
    [/^One-way ANOVA: /, "ANOVA một yếu tố: "],
    [/^Two-way ANOVA: /, "ANOVA hai yếu tố: "],
    [/^Nested ANOVA: /, "ANOVA lồng nhau: "],
    [/^Repeated measures: /, "ANOVA đo lặp: "],
    [/^Equal variances: /, "So sánh phương sai: "],
    [/^Gage R&R \(nested\): /, "Gage R&R lồng: "],
    [/^Gage linearity and bias: /, "Độ tuyến tính và độ chệch: "],
    [/^Main effects: /, "Hiệu ứng chính: "],
    [/^Interaction: /, "Tương tác: "],
    [/^Pareto of effects: /, "Pareto hiệu ứng: "],
    [/^Response surface: /, "Mặt đáp ứng: "],
    [/^Mixture surface: /, "Mặt hỗn hợp: "],
    [/^Pareto tails: /, "Đuôi Pareto: "],
    [/^ksdensity: /, "Mật độ hạt nhân: "],
  ];
  const nameNow = (type) => document.querySelector(`#type option[value="${type}"]`)?.textContent || type;
  /* text in the words of the language now; the start of a title is a text of the dictionary */
  const inWords = (english, vietnamese) =>
    window.SPCUI ? SPCLanguage.one(window.SPCUI.now(), english, vietnamese) : vietnamese;
  function title(type, text) {
    if (NAMED.has(type)) {
      const column = type === "capsigma" ? text.split(/: Ppk/)[0] : "";
      return nameNow(type) + (column ? ": " + column : "");
    }
    const probability = /^(.*): normal probability plot$/.exec(text);
    if (probability) {
      return inWords("Normal probability: ", "Xác suất chuẩn: ") + probability[1];
    }
    const start = STARTS.find(([pattern]) => pattern.test(text));
    if (!start) return text;
    const name = start[0].exec(text)[0];
    const english = name === "ksdensity: " ? "Kernel density: " : name;
    return inWords(english, start[1]) + text.slice(name.length);
  }
  window.SPCChartInfo = {
    title,
    words: (id) => WORDS[id] || "",
    question: (id) => QUESTIONS[id] || null,
    needs,
  };
})();
