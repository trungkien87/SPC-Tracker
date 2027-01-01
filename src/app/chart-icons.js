/* Icons of the charts. One drawing per chart, on a grid of 36 × 28 with a margin of 3.
   Rules of the set, so that icons differ in shape but look like one family:
   - one main shape that fills the grid and tells what the chart looks like or what it is for;
   - axes only where they are part of the picture (line, bar, scatter…);
   - one line weight with round ends; five roles of colour: ink (frame, axes), blue (data), orange (second group or
     the answer), grey (references), red (a point out of limits);
   - nothing smaller than 3 units, because the small ribbon buttons show 1 unit as 0.7 px. */
(function () {
  "use strict";

  const pathOf = (role) => (data) => `<path class="${role}" d="${data}"/>`;
  const ink = pathOf("icInk");
  const blue = pathOf("icBlue");
  const orange = pathOf("icOrange");
  const grey = pathOf("icGrey");
  const guide = pathOf("icGuide");
  const tint = pathOf("icTint");
  const warm = pathOf("icWarm");
  const solid = pathOf("icSolid");
  const solidWarm = pathOf("icSolidWarm");
  const solidInk = pathOf("icSolidInk");
  /* circles: a role, a radius and the places "x y, x y" */
  const circles = (role, radius, places) =>
    places
      .split(",")
      .map((place) => place.trim().split(" "))
      .map(([left, top, own]) => `<circle class="${role}" cx="${left}" cy="${top}" r="${own || radius}"/>`)
      .join("");
  const dots = (places, radius = 2.2) => circles("icSolid", radius, places);
  const warmDots = (places, radius = 2.2) => circles("icSolidWarm", radius, places);
  const inkDots = (places, radius = 2.2) => circles("icSolidInk", radius, places);
  const redDots = (places, radius = 2.6) => circles("icRed", radius, places);
  const turned = (role, width, height, angle = -28) =>
    `<ellipse class="${role}" cx="18" cy="14" rx="${width}" ry="${height}" transform="rotate(${angle} 18 14)"/>`;
  const oval = (role, left, top, width, height) =>
    `<ellipse class="${role}" cx="${left}" cy="${top}" rx="${width}" ry="${height}"/>`;

  /* shared parts */
  const AXES = ink("M4 3v22h28");
  const BASE = ink("M3 25h30");
  const AXES_3D = ink("M13 3v14l19 6M13 17l-9 8");
  const PAGE = ink("M8 3h14l6 6v16H8zM22 3v6h6");
  const DISC = circles("icGrey", 11, "18 14") + grey("M7 14h22M18 3v22");
  const HILL = "M3 19c8 0 9-15 15-15s7 15 15 15l-15 6z";
  const HILL_LINES = "M18 4v21M9 16c5 2 8 4 10.500 8.500M27 16c-5 2-8 4-10.500 8.500";
  const RINGS = "M6 21c0-3 24-3 24 0s-24 5-24 0zM13 21c0-1.500 10-1.500 10 0s-10 2-10 0z";
  const HELIX = "M14 22c16 2 20-5 9-6s-9-6 1-6 9-5 1-7";
  const ROSE = "M18 14c-2-12 12-10 0 0 13-1 9 12 0 0-1 13-13 8 0 0-12 2-10-12 0 0z";
  const gear = (left, top, size) =>
    circles("icTint", size, `${left} ${top}`) +
    ink(
      [0, 45, 90, 135, 180, 225, 270, 315]
        .map((angle) => (angle * Math.PI) / 180)
        .map((angle) =>
          [size + 0.5, size + 3]
            .map(
              (far) =>
                `${(left + far * Math.cos(angle)).toFixed(1)} ${(top + far * Math.sin(angle)).toFixed(1)}`,
            )
            .join("L"),
        )
        .map((line) => "M" + line)
        .join(""),
    ) +
    circles("icSolidInk", size / 3, `${left} ${top}`);
  /* charts of a formula: the picture of the chart, smaller, with the sign of a function */
  const formula = (picture) =>
    `<g transform="translate(-1 1) scale(.78)">${picture}</g>` +
    orange("M33 11c-3-1.500-5 0-5 3v11M24.500 17h7");
  /* reports: what is reported, smaller, with a sheet of paper */
  const report = (picture) =>
    `<g transform="translate(-1 1) scale(.78)">${picture}</g>` +
    `<path class="icInk icPaper" d="M23 11h6l4 4v10H23z"/>` +
    ink("M26 17.500h4M26 21h4");
  const interval = (draw, left, top, bottom) =>
    draw(`M${left} ${top}V${bottom}M${left - 2.5} ${top}h5M${left - 2.5} ${bottom}h5`);

  const ICONS = {
    /* ---- control charts */
    imr:
      guide("M3 9h30M3 24h30") +
      blue("M5 19l7-5 6 6 6-6 6-9") +
      dots("5 19, 12 14, 18 20, 24 14") +
      redDots("30 5"),
    xbar:
      blue("M5 9l8-4 8 5 9-6") +
      dots("5 9, 13 5, 21 10, 30 4") +
      grey("M3 14.500h30") +
      solid("M4 25v-5h4v5zM12 25v-7h4v7zM20 25v-4h4v4zM28 25v-6h4v6z"),
    threeway:
      guide("M3 10h30M3 18.500h30") +
      blue("M5 6l8-3 9 4 9-4") +
      orange("M5 15l8-2 9 2 9-2") +
      ink("M5 22l8 3 9-3 9 2") +
      dots("5 6, 13 3, 22 7, 31 3", 1.9) +
      warmDots("5 15, 13 13, 22 15, 31 13", 1.9) +
      inkDots("5 22, 13 25, 22 22, 31 24", 1.9),
    ma: grey("M3 17l4-11 5 15 5-14 5 13 5-14 4 9") + `<path class="icBlue icWide" d="M3 15c8-4 20 4 30-3"/>`,
    ewma: ink("M3 11h5V8h7V5h18M3 17h5v3h7v3h18") + blue("M4 14c11 1 16-1 26-5") + dots("31 9", 2.6),
    cusum: orange("M6 3l21 11L6 25") + blue("M4 17l5-3 5 2 5-3 6 1") + dots("30 14", 2.8),
    attr: circles("icTint", 3.2, "6 8, 14 8, 30 8, 6 20, 14 20, 22 20, 30 20") + redDots("22 8", 3.8),
    shortrun:
      guide("M13 3v22M23 3v22") +
      blue("M3 10l3-4 3 6 2-4") +
      orange("M15 20l2-5 3 6 1.500-4") +
      ink("M25 9l2.500 5 2.500-7 3 4"),
    acceptchart: tint("M3 8h30v12H3z") + ink("M3 4h30M3 24h30") + blue("M6 16l6-4 6 3 6-4 6 3"),
    runchart: ink("M3 14h30") + blue("M4 19L10 8l5 12 6-16 5 18 6-13") + dots("10 8, 15 20, 21 4, 26 22"),
    /* ---- capability */
    capreport:
      solid("M8 25v-6h5v6zM13.500 25V13h4v12zM18 25V7h4.500v18zM23 25V15h5v10z") + ink("M4 3v22h28V3"),
    capsummary:
      ink("M5 3v22M31 3v22") + solid("M9 4h14v5H9zM13 11.500h14v5H13z") + solidWarm("M8 19h12v5H8z"),
    procreport: ink("M4 6h28v19H4zM4 11h28M11 3v5M25 3v5") + tint("M8 22c7 0 6-8 10-8s3 8 10 8z"),
    charreport:
      ink("M18 3v22M4 14h28") +
      blue("M5 11c4 0 3-7 5.500-7s1.500 7 5 7M21 22.500c4 0 3-6 5-6s1.500 6 5 6") +
      orange("M21 11c4 0 3-6 5-6s1.500 6 5 6M5 22.500c4 0 3-6 5.500-6s1.500 6 5 6"),
    cmk: gear(11, 11, 4.5) + tint("M15 25c6 0 6-16 9-16s3 16 9 16z"),
    relreport: gear(13, 13, 6) + orange("M20 20l4 4 8-10"),
    cpkmonth:
      tint(
        "M3 20c4 0 3-7 6-7s2 7 6 7zM14 20c3 0 2.500-11 5-11s2 11 5 11zM23 20c3 0 2.500-16 4.500-16s1.500 16 4.500 16z",
      ) + ink("M3 24h29M29 21.500l3 2.500-3 2"),
    capsigma:
      ink("M4 4v20M32 4v20") +
      `<circle class="icBlue icWide" cx="16" cy="16" r="6"/>` +
      `<path class="icBlue icWide" d="M16 10h11"/>`,
    boxcox:
      tint("M3 24c1-24 5-19 12 0z") +
      ink("M15 8h7M19.500 5.500L22 8l-2.500 2.500") +
      blue("M19 24c5 0 4-13 7-13s2 13 7 13"),
    johnson: tint("M3 25c3-17 7-13 11-7 4 5 9 7 19 7z") + orange("M12 9c4-7 13-6 17 2M30 5l-1 6-6-1"),
    capbatch:
      blue("M3 24c4 0 3-13 6-13s2 13 6 13") +
      orange("M12 24c4 0 3-16 6-16s2 16 6 16") +
      ink("M21 24c4 0 3-10 6-10s2 10 6 10") +
      guide("M3 4h30"),
    tolstack:
      tint("M4 4h8v12H4z") +
      warm("M12 4h13v12H12z") +
      tint("M25 4h7v12h-7z") +
      ink("M4 20v5M32 20v5M4 22.500h28"),
    tolint: ink("M9 4H4v20h5M27 4h5v20h-5") + dots("11 17, 15 12, 18 17, 18 7, 21 12, 25 17"),
    /* ---- measurement systems */
    gagetype1:
      circles("icTint", 8, "18 11") + blue("M18 11l4-4") + inkDots("18 11", 1.8) + ink("M18 19v6M15 25h6"),
    gaugesheet: report(circles("icTint", 11, "15 13") + blue("M15 13l6-6") + inkDots("15 13", 2.4)),
    linearity:
      ink("M3 18h30v7H3zM9 18v3M15 18v4M21 18v3M27 18v4") +
      blue("M4 13L32 4") +
      dots("9 11, 18 8.500, 27 5.500"),
    gaugestable:
      circles("icTint", 7, "11 14") +
      ink("M11 14l3-3") +
      guide("M21 6h12M21 22h12") +
      blue("M20 14l3-3 3 6 3-6 4 3"),
    gage: tint("M3 4h30v6H3z") + ink("M6 10v15l6-8v-7M24 10v15l-6-8v-7M28 4v3"),
    grrsheet: report(tint("M3 3h28v7H3z") + ink("M5 10v16l7-8v-8M24 10v16l-7-8v-8")),
    gagetype3:
      tint("M13 9h10v10H13z") +
      blue("M6 15A12 11 0 0 1 27 6M27.500 2v5h-5M30 13A12 11 0 0 1 9 22M8.500 26v-5h5"),
    gagenested:
      ink("M18 9v5M7 18v-4h22v4M18 14v4") +
      solid("M13 3h10v6H13z") +
      tint("M3 18h8v7H3zM14 18h8v7h-8zM25 18h8v7h-8z"),
    agreement:
      circles("icTint", 4, "12 8") +
      tint("M4 24c0-13 16-13 16 0z") +
      circles("icOrange", 4, "24 8") +
      orange("M23 15c6-1 9 3 9 9h-8"),
    agreesheet: report(circles("icSolid", 5.5, "15 8") + solid("M4 27c0-16 22-16 22 0z")),
    uncert:
      ink("M9 4v11M3.500 9.500h11M3.500 21h11") +
      solid("M19 4h14v5H19z") +
      tint("M19 12h9v5h-9z") +
      tint("M19 20h5v5h-5z"),
    gumbudget: solid("M4 4h28v6H4z") + ink("M4 4h28v21H4zM4 17h28M14 10v15"),
    guardband:
      warm("M4 4h7v20H4zM25 4h7v20h-7z") + blue("M18 6v16M14.500 10L18 6l3.500 4M14.500 18l3.500 4 3.500-4"),
    calib: AXES + blue("M6 23L31 4") + orange("M5 12h15v12M17.500 21.500l2.500 3 2.500-3"),
    enscore:
      ink("M14 3h8M15.500 3v7L7 23c-.500 1 0 2 1 2h20c1 0 1.500-1 1-2L20.500 10V3") +
      solid("M12 18h12l4 5.500H8.500z"),
    zscore: guide("M5 3v22M31 3v22") + `<path class="icBlue icWide" d="M12 7h12L12 21h12"/>`,
    /* ---- tests */
    ttest1: tint("M6 25c7 0 7-19 12-19s5 19 12 19z") + BASE + orange("M25 3v22"),
    ttest2: tint("M3 25c6 0 6-18 10-18s4 18 10 18z") + warm("M13 25c6 0 6-18 10-18s4 18 10 18z") + BASE,
    paired:
      ink("M8 3v22M28 3v22") +
      blue("M8 7l20 5M8 13l20 5") +
      orange("M8 21L28 6") +
      dots("8 7, 8 13, 28 12, 28 18") +
      warmDots("8 21, 28 6"),
    sumtest:
      `<path class="icBlue icWide" d="M5 5h10M5 11l10 13M15 11L5 24"/>` + ink("M21 8h12M21 15h12M21 22h7"),
    anova1:
      interval(ink, 7, 9, 23) +
      interval(ink, 18, 4, 17) +
      interval(ink, 29, 11, 25) +
      dots("7 16", 3.4) +
      warmDots("18 10.500", 3.4) +
      inkDots("29 18", 3.4),
    anova2:
      BASE +
      solid("M4 25V14h6v11zM20 25V8h6v17z") +
      solidWarm("M10.500 25V9h6v16zM26.500 25V17h6v8z") +
      ink("M7 17v-7M5.500 10h3M13.500 12V4.500M12 4.500h3M23 11V3.500M21.500 3.500h3M29.500 20v-7M28 13h3"),
    nestedanova:
      ink("M18 3v4M9 11V7h18v4M5 17v-3h9v3M22 17v-3h9v3") +
      dots("5 21, 14 21", 3.2) +
      warmDots("22 21, 31 21", 3.2),
    rmanova:
      guide("M5 3v22M18 3v22M31 3v22") +
      blue("M5 21l13-6 13-3") +
      orange("M5 15l13-5 13-5") +
      dots("5 21, 18 15, 31 12") +
      warmDots("5 15, 18 10, 31 5"),
    ancova:
      AXES +
      blue("M7 20L30 11") +
      orange("M7 12L30 3") +
      dots("12 21, 20 13, 27 15") +
      warmDots("12 7, 19 10, 26 2.500"),
    glm:
      ink("M9 3H4v22h5M27 3h5v22h-5") +
      `<path class="icBlue icWide" d="M14 24V9c0-6 9-6 9-1 0 3-2 5-5 5 8 0 8 9 1 9-3 0-4-1-5-2"/>`,
    vartest: warm("M3 25c9 0 9-9 15-9s6 9 15 9z") + blue("M12 25c4 0 3-21 6-21s2 21 6 21") + BASE,
    var1:
      tint("M4 20c8 0 8-16 14-16s6 16 14 16z") +
      orange("M4 24h28M7 21.500L4 24l3 2.500M29 21.500l3 2.500-3 2.500"),
    prop: ink("M27 4L9 24") + circles("icTint", 5, "9 8") + circles("icWarm", 5, "27 20"),
    chisq:
      solid("M4 3h16v11H4z") +
      solidWarm("M23 3h9v11h-9z") +
      solidWarm("M4 17h8v8H4z") +
      tint("M15 17h17v8H15z"),
    gof:
      tint("M5 25V14h6v11zM15 25V7h6v18zM25 25V16h6v9z") +
      BASE +
      orange("M8 17l10-7 10 9") +
      warmDots("8 17, 18 10, 28 19", 2.6),
    nonpar:
      tint("M3 25v-9h10v9z") +
      solid("M13 25V7h10v18z") +
      warm("M23 25v-6h10v6z") +
      inkDots("8 12, 18 3, 28 15", 2),
    wilcoxon:
      solid("M5 13V6h5v7zM17 13V3h5v10z") + solidWarm("M11 15h5v6h-5zM24 15h5v10h-5z") + ink("M3 14h30"),
    regress: AXES + dots("9 15, 13 21, 18 11, 22 17, 28 6") + orange("M6 22L31 5"),
    corr:
      dots("7 6", 4) +
      dots("7 14.500", 2) +
      dots("17.500 14.500", 4) +
      warmDots("7 23", 3) +
      dots("17.500 23", 1.5) +
      dots("28 23", 4),
    logistic:
      grey("M3 5h30M3 23h30") +
      blue("M4 23c17 0 11-18 28-18") +
      inkDots("6 23, 11 23, 17 23, 20 5, 26 5, 31 5"),
    refcurve: AXES + orange("M6 23C8 9 16 6 31 5") + dots("8 18, 12 12, 18 9, 25 4"),
    describe:
      ink("M4 7h5M25 7h7M4 4.500v5M32 4.500v5") +
      tint("M9 3h16v8H9z") +
      orange("M16 3v8") +
      solid("M7 25v-4h5v4zM13 25V15h5v10zM19 25v-7h5v7zM25 25v-3h4v3z"),
    grubbs:
      dots("6 16, 10 21, 11 14, 15 18, 6 22, 16 23", 2.4) +
      circles("icOrange", 5, "27 8") +
      redDots("27 8", 2.2),
    power:
      `<path class="icBlue icWide" d="M5 23V10M5 15c0-7 11-7 11 0v8"/>` +
      orange("M22 9c0-7 11-6 11 0 0 5-5.500 5-5.500 9") +
      warmDots("27.500 23", 1.8),
    /* ---- design of experiments */
    doeplan:
      ink("M4 3h28v22H4z") +
      blue("M11 6v7M7.500 9.500h7M25 15v7M21.500 18.500h7") +
      orange("M21.500 9.500h7M7.500 18.500h7"),
    rsmplan:
      ink("M10 7h16v14H10z") +
      guide("M3 14h30M18 3v22") +
      dots("10 7, 26 7, 10 21, 26 21", 2.8) +
      warmDots("4 14, 32 14, 18 3, 18 25, 18 14", 2.4),
    mixplan:
      ink("M18 4L4 24h28z") + dots("18 4, 4 24, 32 24", 2.8) + warmDots("11 14, 25 14, 18 24, 18 17", 2.2),
    doe:
      ink("M6 10h15v15H6zM6 10l9-7h15v15l-9 7M21 10l9-7") +
      dots("6 10, 21 25, 30 3", 2.8) +
      warmDots("21 10, 6 25, 30 18, 15 3", 2.8),
    rsm: ink("M4 3h28v22H4z") + turned("icBlue", 11, 7.5) + turned("icBlue", 6, 3.6) + warmDots("18 14", 2.2),
    mixture: tint("M18 3L4 25h28z") + blue("M9 17c6 0 9 3 9 8M13 11c8 1 12 6 12 14") + ink("M18 3L4 25h28z"),
    splitplot:
      tint("M4 3h12v22H4z") +
      warm("M20 3h12v22H20z") +
      blue("M4 10h12M4 18h12") +
      orange("M20 10h12M20 18h12"),
    maineffects:
      guide("M3 14h30") +
      blue("M5 21L14 7") +
      orange("M22 8l9 12") +
      dots("5 21, 14 7", 2.6) +
      warmDots("22 8, 31 20", 2.6),
    interaction:
      AXES +
      blue("M8 21L29 6") +
      orange("M8 7l21 14") +
      dots("8 21, 29 6", 2.6) +
      warmDots("8 7, 29 21", 2.6),
    multivari:
      ink("M5 11v11M10 8v11M16 5v10M21 3v10M27 12v11M32 15v10") +
      blue("M7.500 15.500l11-7 11 10") +
      dots("7.500 15.500, 18.500 8.500, 29.500 18.500", 2.6),
    optimizer:
      circles("icInk", 10.5, "15 14") +
      circles("icTint", 6, "15 14") +
      orange("M33 3L16 13M21.500 12.500L15.500 14 18 8.500"),
    /* ---- life data and distributions */
    weibullan:
      grey("M4 4h28M4 8h28M4 14h28M4 25h28") +
      blue("M6 24L30 4") +
      inkDots("10 20, 17 16, 21 10.500, 26 8", 2.4),
    weibayes: AXES + blue("M7 23L30 4") + orange("M14 17.500h9V10") + inkDots("27 6.500", 2.8),
    lifesheet: report(
      blue("M5 2h20M5 27h20M7 2c0 13 16 12 16 25M23 2c0 13-16 12-16 25") + solidWarm("M9 27c1-7 11-7 12 0z"),
    ),
    altplan: warm("M6 16V6c0-4 6-4 6 0v10c5 3 2 9-3 9s-8-6-3-9z") + blue("M17 24L26 4M24 24L33 4"),
    accfactor: orange("M17 5l8 9-8 9M25 5l8 9-8 9") + ink("M3 8h9M6 14h9M3 20h9"),
    demoplan:
      tint("M3 7h13v14H3z") + blue("M6 14l3 3 5-6") + ink("M20 7h13v14H20zM24 11.500l5 5M29 11.500l-5 5"),
    sprtplan: orange("M3 17L31 3M5 25L33 11") + blue("M4 21h6v-4h6v-3h6v-4h6V7"),
    distfit:
      tint("M5 25v-5h5v5zM10 25V13h5v12zM15 25V9h6v16zM21 25V14h5v11zM26 25v-5h5v5z") +
      orange("M3 24c9 0 9-20 15-20s6 20 15 20"),
    distrank:
      blue("M3 25c7 0 6-17 11-17s4 17 11 17") +
      solidWarm("M27 3l2 4 4.500.700-3.300 3.200.800 4.600L27 13.300l-4 2.200.800-4.600L20.500 7.700 25 7z"),
    qq: ink("M5 3h26v22H5z") + grey("M5 25L31 3") + dots("9 23, 12 18, 16 15.500, 20 13, 24 10, 27 5", 2.2),
    paretotails:
      blue("M11 16c3-2 3-11 7-11s4 9 7 11") +
      solidWarm("M3 25v-3c4 0 7-2 9-7v10zM33 25v-3c-4 0-7-2-9-7v10z") +
      BASE,
    kde:
      tint("M3 20c5 0 4-14 9-14 4 0 3 6 6 6s2-4 5-4c5 0 4 12 10 12z") +
      ink("M7 22.500V26M11 22.500V26M14 22.500V26M21 22.500V26M25 22.500V26"),
    ecdf: AXES + blue("M5 24h5v-5h5v-5h5V9h5V5h7") + dots("10 19, 15 14, 20 9, 25 5", 2),
    gmm:
      blue("M3 25c6 0 5-14 9-14s3 14 9 14") +
      orange("M15 25c6 0 5-14 9-14s3 14 9 14") +
      guide("M3 21c4-1 5-16 10-16 3 0 3 5 5 5s2-5 5-5c5 0 6 15 10 16"),
    distplot: tint("M3 25c9 0 9-21 15-21s6 21 15 21z") + ink("M18 4v21M3 25h30"),
    probcalc: blue("M3 25c9 0 9-21 15-21s6 21 15 21") + solidWarm("M23 25V11c2 6 4 13 10 14z") + BASE,
    bivar: turned("icTint", 14, 7.5) + turned("icBlue", 7.5, 3.6) + inkDots("18 14", 1.8),
    copula:
      `<circle class="icBlue icWide" cx="13" cy="14" r="8"/><circle class="icOrange icWide" cx="23" cy="14" r="8"/>` +
      `<path class="icBlue icWide" d="M21 14a8 8 0 0 0-3-6.200"/>`,
    /* ---- quality and projects */
    pareto:
      solid("M4 25V10h6v15zM12 25v-9h6v9zM20 25v-5h5v5zM27 25v-3h5v3z") +
      orange("M7 9l8-3 8-2 8-1") +
      warmDots("7 9, 15 6, 23 4, 31 3", 2),
    fishbone: ink("M3 14h21M8 5l5 9-5 9M15 5l5 9-5 9") + solidWarm("M24 7l9 7-9 7z"),
    aql:
      tint("M3 5h17v17H3z") +
      ink("M3 11h17M9 5v6") +
      `<circle class="icOrange icWide" cx="23" cy="17" r="5.500"/>` +
      `<path class="icOrange icWide" d="M27 21l5 5"/>`,
    oee:
      `<path class="icGrey icThick" d="M5 21a13 13 0 0 1 26 0"/><path class="icBlue icThick" d="M5 21a13 13 0 0 1 19-11.500"/>` +
      ink("M18 21l6-6") +
      inkDots("18 21", 2.4),
    shiftreport:
      ink("M3 23h30") +
      solidWarm("M10 21a8 8 0 0 1 16 0z") +
      orange("M18 4v4M6 9l3 3M30 9l-3 3M3 18h3M30 18h3"),
    concession: PAGE + ink("M12 13h8") + orange("M12 21c2-5 4-5 4-1s3 1 4-1 2 2 4 1"),
    trainsheet: solid("M18 4L3 11l15 7 15-7z") + ink("M9 15v6c4 4 14 4 18 0v-6M33 11v8"),
    "@project":
      solid("M3 4h14v5H3z") +
      solidWarm("M11 11.500h13v5H11z") +
      solid("M20 19h13v5H20z") +
      ink("M17 6.500h4v3M24 14h4v3"),
    machneed: tint("M4 25V13l8-6v6l8-6v6l8-6v18z") + ink("M28 25V4h4v21M3 25h30M9 19h3M17 19h3"),
    vendorscore: tint("M3 6h17v14H3z") + ink("M20 10h7l6 6v4H20z") + inkDots("10 22, 26 22", 3.2),
    fmeasheet: warm("M18 3L3 25h30z") + ink("M18 11v6") + inkDots("18 21", 1.6),
    tco:
      oval("icWarm", 14, 21, 10, 4) +
      oval("icWarm", 14, 16, 10, 4) +
      oval("icWarm", 14, 11, 10, 4) +
      oval("icWarm", 14, 6, 10, 3.5) +
      ink("M29 6v18M26 21l3 3.500 3-3.500"),
    linesim:
      tint("M4 6h8v10H4z") +
      warm("M16 8h7v8h-7z") +
      tint("M27 6h6v10h-6z") +
      ink("M5 18h26a3.500 3.500 0 0 1 0 7H5a3.500 3.500 0 0 1 0-7z") +
      inkDots("10 21.500, 18 21.500, 26 21.500", 1.5),
    runtest: circles("icInk", 11, "18 14") + solid("M14.500 8v12l10-6z"),
    gatereport:
      ink("M3 14h30") +
      solid("M8 8l6 6-6 6-6-6z") +
      solid("M19 8l6 6-6 6-6-6z") +
      `<path class="icOrange icPaper" d="M29 9l5 5-5 5-5-5z"/>`,
    punchlist:
      blue("M3 6l2.500 2.500L10 3.500M3 15l2.500 2.500 4.500-5") +
      orange("M4 21h5v4H4z") +
      ink("M15 6h18M15 15h18M15 23h12"),
    pminterval: blue("M28 9a11 11 0 1 0 1 7M29 3v6h-6") + ink("M18 8v6l4 3"),
    "@tasks":
      ink("M7 5h22v20H7zM13 5V3h10v2") +
      blue("M11 12l2 2 4-4M11 20l2 2 4-4") +
      ink("M21 12.500h4M21 20.500h4"),
    "@ai":
      solid("M15 5l3 7.500 7.500 3-7.500 3-3 7.500-3-7.500-7.500-3 7.500-3z") +
      solidWarm("M28 2l1.500 3.500L33 7l-3.500 1.500L28 12l-1.500-3.500L23 7l3.500-1.500z"),
    /* ---- lines and points */
    line: AXES + `<path class="icBlue icWide" d="M8 19l7-8 6 5 10-11"/>`,
    scatter: AXES + dots("9 20, 12 13, 17 18, 19 9, 24 14, 29 6, 29 18", 2.2),
    bubble:
      AXES + circles("icTint", 5.5, "14 15") + circles("icWarm", 4, "26 8") + circles("icTint", 2.5, "26 19"),
    stairs: AXES + blue("M7 20h5v-9h6v5h6V6h8"),
    area: solid("M4 25v-7l7-8 7 5 7-9 7 6v13z") + BASE,
    stem:
      ink("M3 25h30") +
      blue("M6 25V15M12 25V7M18 25V11M24 25V17M30 25V9") +
      dots("6 14, 12 6, 18 11, 24 17, 30 9", 2.8),
    gscatter:
      dots("6 21, 12 17, 6 13", 2.8) +
      solidWarm("M15 5h5v5h-5zM23 8h5v5h-5zM20 13h5v5h-5z") +
      ink("M25 24l3.500-5 3.500 5z"),
    swarm:
      dots("10 4, 7.500 9, 12.500 9, 5 14, 10 14, 15 14, 7.500 19, 12.500 19, 10 24", 2.3) +
      warmDots("26 8, 23.500 13, 28.500 13, 21 18, 26 18, 31 18, 26 23", 2.3),
    binscatter:
      solid("M18 8l5 3v6l-5 3-5-3v-6z") +
      tint("M7 2l5 3v6l-5 3-5-3V5zM29 2l5 3v6l-5 3-5-3V5z") +
      warm("M7 15l5 3v5l-5 3-5-3v-5zM29 15l5 3v5l-5 3-5-3v-5z"),
    comet:
      `<path class="icGrey icWide" d="M3 22c4-1 6-3 8-6"/><path class="icBlue icThick" d="M12 15c4-6 8-7 13-7"/>` +
      dots("28 8", 4.5),
    /* ---- bars and shares */
    bar: AXES + solid("M8 23V13h5v10zM16 23V6h5v17zM24 23v-7h5v7z"),
    barh: ink("M4 3v22") + solid("M6 4h24v5H6zM6 11.500h15v5H6zM6 19h9v5H6z"),
    barstack:
      BASE +
      solid("M5 25v-9h6v9zM15 25V14h6v11zM25 25v-6h6v6z") +
      solidWarm("M5 15V9h6v6zM15 13V4h6v9zM25 18V8h6v10z"),
    pie:
      circles("icTint", 10.5, "17 15") +
      solidWarm("M20 11V1.500A10.500 10.500 0 0 1 30.500 11z") +
      blue("M17 15L9 22"),
    donut: `<circle class="icBlue icThick" cx="18" cy="14" r="8.500"/><path class="icOrange icThick" d="M18 5.500a8.500 8.500 0 0 1 8.500 8.500"/>`,
    /* ---- spread */
    hist:
      tint("M4 25v-5h5.500v5zM9.500 25V13H15v12zM15 25V5h6v20zM21 25V10h5.500v15zM26.500 25v-6H32v6z") + BASE,
    box:
      ink("M10 3v4M10 19v5M7 3h6M7 24h6M26 6v4M26 20v5M23 6h6M23 25h6") +
      tint("M5 7h10v12H5z") +
      warm("M21 10h10v10H21z") +
      ink("M5 13h10M21 15h10"),
    violin:
      tint("M18 2c1 7 9 8 9 13 0 4-7 4-9 11-2-7-9-7-9-11 0-5 8-6 9-13z") +
      ink("M18 9v11") +
      `<circle class="icPaper icInk" cx="18" cy="14.500" r="2.500"/>`,
    hist2:
      solid("M15 10.500h6v7h-6zM22 4h5v5h-5zM9 19h5v5H9z") +
      tint("M5 12h4v4H5zM16 5h4v3h-4zM23 12h5v5h-5zM16 20h5v4h-5z") +
      ink("M3 3v22h30"),
    scatterhist:
      ink("M3 9h21v16") +
      dots("6 21, 10 16, 14 20, 18 13, 20 19", 2.1) +
      solid("M4 7.500V5h4v2.500zM9 7.500V2.500h4v5zM14 7.500V3.500h4v4zM19 7.500V6h4v1.500z") +
      solidWarm("M25.500 10h3v4h-3zM25.500 15h7v4h-7zM25.500 20h5v4h-5z"),
    raincloud:
      tint("M3 13c7 0 7-10 14-10s7 10 16 10z") +
      ink("M3 17.500h30") +
      warm("M11 15.500h12v4H11z") +
      dots("8 24, 13 24, 17 24, 21 24, 28 24", 1.7),
    variability:
      guide("M13 3v22M23.500 3v22") +
      solid("M5 8h5v13H5zM16 4h5v10h-5zM26 13h5v11h-5z") +
      orange("M4 14h7M15 9h7M25 18h7"),
    /* ---- many variables */
    heatmap:
      solid("M3 2h9.500v7.500H3zM13.500 10.500h9V18h-9zM23.500 19H33v7h-9.500z") +
      solidInk("M23.500 2H33v7.500h-9.500z") +
      tint(
        "M14.300 2.800h7.500v6h-7.500zM3.800 11.300h8v6h-8zM24.300 11.300h8v6h-8zM14.300 19.800h7.500v5.500h-7.500z",
      ) +
      solidWarm("M3 19h9.500v7H3z"),
    plotmatrix:
      ink("M4 3h12v10H4zM20 3h12v10H20zM4 15.500h12v10H4zM20 15.500h12v10H20z") +
      solid("M6.500 13V9h3v4zM10 13V6h3.500v7zM22 25.500v-7h3.500v7zM26 25.500v-4h3v4z") +
      warmDots("23 10, 26 8, 29 6, 7 22.500, 10 20.500, 13 18.500", 1.5),
    parallel:
      ink("M4 3v22M13.500 3v22M22.500 3v22M32 3v22") +
      blue("M4 7l9.500 11 9-10L32 20") +
      orange("M4 20L13.500 7l9 12L32 8"),
    andrews:
      blue("M3 10c5-10 10-6 15 4s10 12 15 0") +
      orange("M3 18c5 10 10 4 15-4S28 4 33 14") +
      ink("M3 14c5-4 10-4 15 0s10 4 15 0"),
    glyph:
      tint("M10 3l7 5-3 9H6L3 8z") +
      ink("M10 10V3M10 10l7-2M10 10l4 7M10 10l-4 7M10 10L3 8") +
      warm("M26 12l7 5-4 8h-7l-3-7z") +
      ink("M26 18v-6M26 18l7-1M26 18l3 7M26 18l-4 7M26 18h-7"),
    biplot:
      grey("M3 17h30M14 3v22") +
      orange("M14 17L29 5M24 5h5v5M14 17l-9-9M5 12.500V8h4.500M14 17l15 6M26 19.500l3 3.500-4.500 1.500") +
      dots("9 21, 20 21, 18 7, 31 13", 2),
    wordcloud:
      `<path class="icBlue icWide" d="M4 21L11 4l7 17M6.500 15h9"/>` +
      orange("M22 6h11") +
      ink("M22 12h7M21 18h12M7 25h17"),
    bubblecloud:
      circles("icTint", 7.5, "13 14") +
      circles("icWarm", 5, "26 9") +
      circles("icSolid", 3.6, "25 20") +
      circles("icSolidInk", 2.2, "4 23, 32 17"),
    /* ---- contours and images */
    contour:
      tint("M6 8C12 0 22 4 29 6s4 14-4 17S2 20 6 8z") +
      solid("M12 11c4-5 10-3 13-1s0 9-5 9-11-3-8-8z") +
      solidWarm("M16 12c2-2 6-1 6 1s-4 3-6 2-1-2 0-3z"),
    contourline:
      ink("M4 3h28v22H4z") +
      blue("M4 10c7 2 9-2 10-7M4 17c13 2 17-4 18-14M4 23c20 1 25-7 28-15M18 25c6-1 11-4 14-8"),
    fcontour: formula(turned("icTint", 15, 10) + turned("icBlue", 8, 5) + inkDots("18 14", 2)),
    imagesc: ink("M4 3h28v22H4z") + solid("M4 25v-4l8-8 7 7 4-4 9 7v2z") + circles("icSolidWarm", 3, "24 9"),
    pcolor:
      tint("M4 3h6v13H4z") +
      solid("M11 2h13v6H11z") +
      warm("M25 3h7v5h-7z") +
      solidWarm("M11 9.500h5V17h-5z") +
      tint("M18 10h14v6.500H18z") +
      solid("M3 18h16v8H3z") +
      solidInk("M20.500 18h4v8h-4z") +
      warm("M26.500 19H32v6.500h-5.500z"),
    spy:
      ink("M9 3H4v22h5M27 3h5v22h-5") +
      solidInk("M9 5h4v4H9zM14 10h4v4h-4zM19 15h4v4h-4zM24 20h4v4h-4zM19 5h4v4h-4zM9 20h4v4H9z"),
    quiver:
      blue("M4 11l7-6M6.500 5H11v4.500M15 9l8-4M19 4l4 1-1.500 4M26 8h7M30 5.500L33 8l-3 2.500") +
      orange("M4 23l6-6M5.500 17H10v4.500M15 21l8-4M19 16l4 1-1.500 4M26 21h7M30 18.500l3 2.500-3 2.500"),
    feather:
      ink("M3 25h30") +
      blue(
        "M5 25l3-16M5 12.500L8 9l2 4M13 25l8-19M17 8l4-2 1 4.500M22 25l10-9M27.500 15.500l4.500.500-.500 4.500",
      ),
    streamline:
      blue("M3 7c9 0 9 5 16 5s7-6 13-6M29 3l3 3-3 3M3 14c9 0 9 5 16 5s7-5 13-5M29 11l3 3-3 3") +
      ink("M3 22c7 0 9 3 15 3s8-3 14-3"),
    /* ---- polar charts and functions */
    polarplot: DISC + blue(ROSE),
    polarscatter: DISC + dots("12 9, 15 18, 22 7, 23 17, 26 11, 11 14", 2.3),
    polarbubble:
      DISC + circles("icTint", 4.5, "13 11") + circles("icWarm", 3.5, "23 8") + circles("icTint", 3, "23 19"),
    polarhist:
      solid("M18 14L13 2.500a12.500 12.500 0 0 1 10 0z") +
      solidWarm("M19 14l8-7a11 11 0 0 1 0 14z") +
      solid("M18 15l3.500 9a10 10 0 0 1-7 0z") +
      tint("M16 14l-6 5a9 9 0 0 1 0-10z"),
    compass:
      circles("icInk", 11.5, "18 14") +
      blue("M18 14l5-7M19 7h4v4M18 14h-7M13.500 11.500L11 14l2.500 2.500") +
      orange("M18 14l4 7M22 17v4h-4"),
    fpolar: formula(DISC + blue(ROSE)),
    func: ink("M3 14h30M7 3v22") + `<path class="icBlue icWide" d="M7 14c4-14 9-14 13 0s8 14 12 0"/>`,
    fimplicit: formula(
      ink("M3 14h30M18 2v24") + blue("M18 9c5-6 14-4 14 5s-9 11-14 5c-5 6-14 4-14-5s9-11 14-5z"),
    ),
    fft: blue("M5 25V13M9 25V3M13 25v-9M17 25V9M21 25v-5M25 25v-8M29 25v-3") + ink("M3 25h30"),
    /* ---- 3D surfaces */
    surf: tint(HILL) + blue(HILL_LINES),
    mesh: ink(HILL + HILL_LINES + "M6 21.500c5-1 8-9 12-9s7 8 12 9"),
    surfc: tint("M4 13c8 0 9-10 14-10s6 10 14 10l-14 4z") + orange(RINGS),
    surfl:
      tint(HILL) +
      solid("M18 4c-6 0-7 15-15 15l15 6z") +
      circles("icSolidWarm", 2.6, "30 5") +
      orange("M25 9l-2 2M30 11v2"),
    fsurf: formula(tint(HILL) + blue(HILL_LINES)),
    fimplicit3: formula(
      circles("icTint", 11.5, "17 14") + blue("M5.500 14c0 5 23 5 23 0M17 2.500c-6 3-6 20 0 23"),
    ),
    waterfall: `<path class="icBlue icPaper" d="M9 11c5 0 4-8 8-8s4 6 7 6 3-3 9-3"/><path class="icOrange icPaper" d="M6 18c5 0 4-8 8-8s4 6 7 6 3-3 9-3"/><path class="icInk icPaper" d="M3 25c5 0 4-8 8-8s4 6 7 6 3-3 9-3"/>`,
    ribbon:
      tint("M3 17c6-10 8 2 14-12l5 1c-6 15-8 2-13 13z") + warm("M14 23c6-10 8 2 14-12l5 1c-6 15-8 2-13 13z"),
    contour3:
      oval("icInk", 18, 21, 14, 4) +
      oval("icBlue", 18, 15.5, 10, 3.2) +
      oval("icBlue", 18, 10.5, 6.5, 2.4) +
      oval("icSolidWarm", 18, 5.5, 3.5, 1.8),
    meshc:
      ink("M4 13c8 0 9-10 14-10s6 10 14 10l-14 4zM18 3v14M10 11c4 1 7 3 8 6M26 11c-4 1-7 3-8 6") +
      blue(RINGS),
    meshz:
      ink("M3 15c8 0 9-12 15-12s7 12 15 12M9 12c4 0 6-4 9-4s5 4 9 4") +
      blue("M3 15v6l15 5 15-5v-6M8 15v8M13 12v12.500M18 11v15M23 12v12.500M28 15v8"),
    fmesh: formula(ink(HILL + HILL_LINES)),
    /* ---- 3D points and volumes */
    scatter3: AXES_3D + dots("18 8, 24 14, 29 6", 2.5) + warmDots("15 22, 23 22", 2.5),
    plot3: AXES_3D + blue(HELIX),
    bubble3: AXES_3D + circles("icTint", 4.5, "20 9") + circles("icWarm", 3.4, "29 13"),
    swarm3:
      AXES_3D +
      dots("18 6, 18 10.500, 18 15, 21 8.500, 21 13", 2) +
      warmDots("28 9, 28 13.500, 31 11.500, 28 18, 31 16", 2),
    fplot3: formula(`<path class="icBlue icWide" d="M6 24c24 3 30-6 14-7S8 9 20 9s12-6 2-7"/>`),
    comet3:
      AXES_3D +
      `<path class="icGrey icWide" d="M14 23c8 1 11-1 12-4"/><path class="icBlue icThick" d="M26 18c1-4-3-6-3-9"/>` +
      dots("24 6", 3.6),
    bar3:
      tint("M4 14h7v11H4zM18 9h7v16h-7z") +
      solid("M4 14l3-3h7l-3 3zM18 9l3-3h7l-3 3z") +
      solidInk("M11 14l3-3v11l-3 3zM25 9l3-3v16l-3 3z"),
    bar3h:
      tint("M4 6h19v6H4zM4 18h11v6H4z") +
      solid("M4 6l3-3h19l-3 3zM4 18l3-3h11l-3 3z") +
      solidInk("M23 6l3-3v6l-3 3zM15 18l3-3v6l-3 3z"),
    stem3: ink("M3 19l15-5 15 5-15 6z") + blue("M11 19V8M18 21V4M25 19v-8") + dots("11 7, 18 4, 25 10", 2.8),
    quiver3:
      AXES_3D +
      blue("M17 11l5-6M18.500 4.500h4v4M24 16l8-4M28.500 11l3.500 1-1 3.500") +
      orange("M15 22l8-1M20.500 18.500L23 21l-2 3"),
    coneplot:
      tint("M4 20L10 5l6 15z") +
      oval("icSolid", 10, 20, 6, 2.5) +
      warm("M22 17l4.500-12L31 17z") +
      oval("icSolidWarm", 26.5, 17, 4.5, 2) +
      ink("M17 25h14"),
    streamtube:
      `<path class="icBlue icTube" d="M7 20c8 2 6-11 14-9 4 1 5 1 7-2"/><path class="icTubeInside" d="M7 20c8 2 6-11 14-9 4 1 5 1 7-2"/>` +
      oval("icSolid", 7, 20, 2.6, 4.4),
    slice: ink("M4 10h18v15H4zM4 10l10-7h18v15l-10 7M22 10l10-7") + solidWarm("M11 10l10-7v15l-10 7z"),
  };

  window.SPCIcons = {
    types: Object.keys(ICONS),
    svg: (type) => `<svg class="chartIcon" viewBox="0 0 36 28" aria-hidden="true">${ICONS[type]}</svg>`,
  };
})();
