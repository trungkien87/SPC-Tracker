/* SPC Tracker. Chart menu: tabs by purpose, groups inside each tab, search over every chart. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCUI = window.SPCUI;
  const SPCApp = window.SPCApp;
  const AXES_ICON = '<path class="k" d="M4 3v22h27"/>';
  const LIMITS_ICON = '<path class="r" d="M6 7h24M6 21h24"/>';
  const CHART_ICONS = {
    imr:
      LIMITS_ICON +
      '<path class="k" d="M6 14l4-3 4 5 4-4 4 3 4-6 4 5"/><circle class="g" cx="26" cy="9" r="2"/>',
    xbar:
      LIMITS_ICON +
      '<path class="k" d="M7 10v8M13 9v7M19 12v7M25 9v8"/><path class="g2" d="M7 14l6-2 6 4 6-3"/>',
    attr: '<path class="r" d="M5 8h5v-2h6v3h6v-2h8"/><path class="k" d="M6 19l5-4 5 3 5-6 5 4 4-2"/><path class="g2" d="M5 24h25"/>',
    capreport:
      '<path class="f" d="M9 24v-5h4v-7h4v-4h4v6h4v10z"/><path class="k" d="M4 24h28"/><path class="r" d="M6 4v20M30 4v20"/>',
    capsummary:
      '<path class="k" d="M4 4h12v6H4zM20 4h12v6H20zM4 13h12v6H4zM20 13h12v6H20zM4 22h12v4H4zM20 22h12v4H20z"/><path class="g2" d="M6 8l3-2 3 2 2-1M22 18v-3h3v-1h3v4"/>',
    cmk: '<path class="k" d="M5 24h26M9 24v-6h18v6M14 18V9h8v9"/><path class="r" d="M18 3v6"/><path class="g2" d="M12 21h12"/>',
    gage: '<path class="k" d="M4 7h28v5H4zM8 12v9l4 3v-12M20 12v9l-4 3v-12"/><path class="g2" d="M9 7v3M14 7v2M19 7v3M24 7v2M29 7v3"/>',
    gagetype1:
      '<circle class="k" cx="18" cy="14" r="10"/><path class="g2" d="M18 14l5-5"/><path class="r" d="M18 4v3M28 14h-3M8 14h3"/>',
    line: AXES_ICON + '<path class="g2" d="M7 20l6-7 6 4 10-11"/>',
    bar: AXES_ICON + '<path class="f" d="M8 25V14h5v11zM16 25V8h5v17zM24 25v-8h5v8z"/>',
    hist: AXES_ICON + '<path class="f" d="M6 25v-4h5v-7h5V8h5v5h5v7h4v5z"/>',
    scatter:
      AXES_ICON +
      '<g class="d"><circle cx="9" cy="20" r="1.8"/><circle cx="13" cy="15" r="1.8"/><circle cx="18" cy="17" r="1.8"/><circle cx="22" cy="10" r="1.8"/><circle cx="28" cy="8" r="1.8"/></g><path class="r" d="M7 21L30 6"/>',
    box: '<path class="k" d="M11 3v5M11 19v6M25 6v5M25 21v4"/><path class="f" d="M6 8h10v11H6zM20 11h10v10H20z"/><path class="r" d="M6 14h10M20 15h10"/>',
    pareto:
      AXES_ICON +
      '<path class="f" d="M7 25V11h5v14zM13 25v-9h5v9zM19 25v-5h5v5zM25 25v-3h5v3z"/><path class="g2" d="M9 11l7-4 7-2 6-1"/>',
    ttest2:
      '<path class="k" d="M4 24h28"/><path class="f" d="M5 24c5 0 5-15 9-15s4 15 9 15z"/><path class="g2" d="M13 24c5 0 5-15 9-15s4 15 9 15"/>',
    anova1:
      '<path class="k" d="M8 5v16M18 9v15M28 4v13"/><g class="d"><circle cx="8" cy="13" r="2.6"/><circle cx="18" cy="17" r="2.6"/><circle cx="28" cy="10" r="2.6"/></g><path class="r" d="M4 14h28"/>',
    regress:
      AXES_ICON +
      '<path class="g2" d="M6 23C14 22 20 16 30 5"/><g class="d"><circle cx="10" cy="19" r="1.8"/><circle cx="19" cy="18" r="1.8"/><circle cx="25" cy="9" r="1.8"/></g>',
    doe: '<path class="f" d="M7 12h12v12H7z"/><path class="k" d="M7 12l5-5h12v12l-5 5M19 12l5-5M19 24l5-5"/>',
    weibullan: AXES_ICON + '<path class="g2" d="M7 6C11 6 12 21 31 23"/>',
    surf: '<path class="k" d="M18 5l13 7-13 7-13-7z"/><path class="g2" d="M5 19l13 7 13-7M10 9v7M26 9v7M18 5v17"/>',
  };
  /* glyphs for the other tabs: k = ink, r = reference, g2 = accent, f = filled */
  const PAGE_ICON = '<path class="k" d="M8 3h20v23H8z"/>';
  const BASELINE_ICON = '<path class="k" d="M4 24h28"/>';
  const bell = '<path class="k" d="M4 24h28"/><path class="f" d="M7 24c6 0 6-17 11-17s5 17 11 17z"/>';
  Object.assign(CHART_ICONS, {
    threeway:
      '<path class="r" d="M5 9h26M5 18h26M5 27h26"/><path class="g2" d="M6 5l6-2 6 4 6-3 6 2M6 14l6-2 6 3 6-3 6 1M6 23l6-1 6 2 6-3 6 2"/>',
    ma:
      LIMITS_ICON +
      '<path class="k" d="M6 17l4-7 4 9 4-8 4 7 4-8 4 5"/><path class="g2" d="M6 14c8 2 14-1 24-2"/>',
    ewma: '<path class="r" d="M5 12h4V9h5V7h16M5 16h4v3h5v2h16"/><path class="g2" d="M6 14c7 3 13 3 24-5"/>',
    cusum: LIMITS_ICON + '<path class="g2" d="M6 15l5 1 5-2 4-4 5-3 5-4"/>',
    shortrun:
      LIMITS_ICON +
      '<path class="k" d="M13 4v20M22 4v20"/><path class="g2" d="M6 14l4-3M15 16l4-4M25 11l4 4"/>',
    acceptchart:
      '<path class="r" d="M5 5h26M5 23h26"/><path class="k" d="M5 9h26M5 19h26"/><path class="g2" d="M6 17l24-5"/>',
    runchart: AXES_ICON + '<path class="r" d="M5 14h26"/><path class="g2" d="M7 17l4-7 4 6 4-4 4 7 6-9"/>',
    report: PAGE_ICON + '<path class="f" d="M11 6h14v4H11z"/><path class="g2" d="M11 21l4-5 4 3 6-6"/>',
    month:
      '<path class="k" d="M6 6h24v19H6zM6 11h24M12 3v5M24 3v5"/><path class="g2" d="M10 21l5-4 4 2 7-5"/>',
    many: PAGE_ICON + '<path class="g2" d="M12 8h12M12 13h9M12 18h12M12 23h6"/>',
    machine: PAGE_ICON + '<path class="f" d="M12 14h12v8H12z"/><path class="g2" d="M12 8l2 2 4-4"/>',
    skew:
      BASELINE_ICON +
      '<path class="f" d="M6 24c3 0 3-17 7-17s6 17 17 17z"/><path class="g2" d="M22 8h8M27 5l3 3-3 3"/>',
    batch: AXES_ICON + '<path class="g2" d="M7 20h6v-6h6v4h6V8h6"/>',
    sigma: bell + '<path class="r" d="M10 4v20M26 4v20"/>',
    stack:
      '<path class="f" d="M5 8h8v7H5zM13 8h10v7H13zM23 8h8v7h-8z"/><path class="g2" d="M5 21h26M5 18v6M31 18v6"/>',
    tol: bell + '<path class="g2" d="M9 27h18M9 25v3M27 25v3"/>',
    gauge: PAGE_ICON + '<circle class="g2" cx="18" cy="13" r="5"/><path class="k" d="M18 13l3-3M12 22h12"/>',
    stable:
      '<circle class="k" cx="11" cy="14" r="7"/><path class="k" d="M11 14V10"/><path class="g2" d="M20 14h4l2-4 3 8 2-4h2"/>',
    linear:
      AXES_ICON +
      '<path class="r" d="M6 14h25"/><path class="g2" d="M7 9l23 9"/><g class="d"><circle cx="11" cy="10" r="1.8"/><circle cx="18" cy="13" r="1.8"/><circle cx="26" cy="17" r="1.8"/></g>',
    grid6:
      '<path class="k" d="M4 4h12v6H4zM20 4h12v6H20zM4 13h12v6H4zM20 13h12v6H20zM4 22h12v4H4zM20 22h12v4H20z"/><path class="f" d="M6 8h2v2H6zM10 6h2v4h-2z"/><path class="g2" d="M22 17l4-2 4 1"/>',
    nested:
      '<path class="k" d="M18 4v6M8 16v-6h20v6"/><path class="f" d="M4 16h8v8H4zM14 16h8v8h-8zM24 16h8v8h-8z"/>',
    repeat:
      '<path class="f" d="M5 9h7v7H5zM15 9h7v7h-7zM25 9h7v7h-7z"/><path class="g2" d="M6 22h25M27 19l4 3-4 3"/>',
    person:
      '<circle class="k" cx="13" cy="8" r="4"/><path class="k" d="M5 24c0-6 3-9 8-9s8 3 8 9"/><path class="g2" d="M23 11l3 3 6-7"/>',
    budget:
      '<path class="f" d="M6 18h6v7H6zM15 12h6v13h-6zM24 5h6v20h-6z"/><path class="g2" d="M5 14L28 3"/>',
    table:
      '<path class="k" d="M5 5h26v18H5zM5 11h26M5 17h26M14 5v18"/><path class="g2" d="M18 8h9M18 14h6M18 20h9"/>',
    guard:
      BASELINE_ICON +
      '<path class="r" d="M7 4v20M29 4v20"/><path class="g2" d="M11 6v18M25 6v18"/><path class="k" d="M14 14h8"/>',
    calib: AXES_ICON + '<path class="g2" d="M6 23L30 5"/><path class="r" d="M5 13h15v12"/>',
    labs: '<path class="r" d="M4 14h28"/><path class="k" d="M9 7v10M18 10v11M27 5v9"/><g class="d"><circle cx="9" cy="12" r="2.4"/><circle cx="18" cy="16" r="2.4"/><circle cx="27" cy="9" r="2.4"/></g>',
    zscore:
      '<path class="r" d="M4 8h28M4 20h28"/><path class="k" d="M4 14h28"/><path class="f" d="M8 11h4v3H8zM16 14h4v5h-4zM24 6h4v8h-4z"/>',
    one: bell + '<path class="g2" d="M24 4v20"/>',
    paired: '<path class="k" d="M10 4v20M26 4v20"/><path class="g2" d="M10 9l16-3M10 15l16-4M10 21l16-5"/>',
    two: '<path class="k" d="M4 24h28"/><path class="g2" d="M8 19l10-9 10-3"/><path class="r" d="M8 9l10 4 10 8"/>',
    vari: '<path class="k" d="M9 5v18M18 10v8M27 3v22M6 5h6M6 23h6M15 10h6M15 18h6M24 3h6M24 25h6"/><g class="d"><circle cx="9" cy="14" r="2.4"/><circle cx="18" cy="14" r="2.4"/><circle cx="27" cy="14" r="2.4"/></g>',
    prop: '<path class="k" d="M4 24h28"/><path class="f" d="M8 13h7v11H8zM21 6h7v18h-7z"/><path class="g2" d="M8 9h7M21 3h7"/>',
    chisq:
      '<path class="k" d="M5 5h26v19H5zM5 14h26M18 5v19"/><path class="f" d="M5 5h13v9H5zM18 14h13v10H18z"/>',
    rank: '<path class="f" d="M5 18h6v6H5zM12 14h6v10h-6zM19 10h6v14h-6zM26 5h6v19h-6z"/>',
    sign: '<path class="r" d="M4 14h28"/><path class="g2" d="M8 14V6M14 14V9M20 14v7M26 14V5"/>',
    corr: '<path class="f" d="M5 4h8v7H5zM14 11h8v7h-8zM23 18h8v7h-8z"/><path class="k" d="M14 4h8v7h-8zM5 11h8v7H5zM23 11h8v7h-8zM14 18h8v7h-8zM23 4h8v7h-8zM5 18h8v7H5z"/>',
    sum:
      PAGE_ICON +
      '<path class="g2" d="M12 8h5M12 13h5M12 18h5"/><path class="k" d="M20 8h4M20 13h4M20 18h4"/>',
    outlier:
      AXES_ICON +
      '<g class="d"><circle cx="9" cy="19" r="1.8"/><circle cx="14" cy="17" r="1.8"/><circle cx="19" cy="19" r="1.8"/><circle cx="24" cy="17" r="1.8"/></g><circle class="g" cx="26" cy="7" r="2.4"/>',
    power: AXES_ICON + '<path class="g2" d="M6 23c8-1 9-16 25-17"/><path class="r" d="M5 9h26"/>',
    plan: '<path class="k" d="M5 4h26v21H5zM5 10h26M12 4v21"/><path class="g2" d="M15 15h4M23 15h4M15 20h4M23 20h4"/>',
    ccd: '<path class="k" d="M10 7h16v14H10z"/><g class="d"><circle cx="10" cy="7" r="2"/><circle cx="26" cy="7" r="2"/><circle cx="10" cy="21" r="2"/><circle cx="26" cy="21" r="2"/><circle cx="18" cy="14" r="2"/><circle cx="4" cy="14" r="2"/><circle cx="32" cy="14" r="2"/></g>',
    tri: '<path class="k" d="M18 3l13 22H5z"/><g class="d"><circle cx="18" cy="4" r="2"/><circle cx="6" cy="24" r="2"/><circle cx="30" cy="24" r="2"/><circle cx="18" cy="17" r="2"/></g>',
    trif: '<path class="f" d="M18 3l13 22H5z"/><path class="g2" d="M12 24c0-6 3-9 9-14M20 25c0-4 2-6 5-8"/>',
    rsm: '<path class="k" d="M4 4h28v21H4z"/><path class="g2" d="M10 18c0-9 14-11 16-4s-14 11-16 4zM15 16c1-4 7-4 7-1s-6 4-7 1z"/>',
    split:
      '<path class="k" d="M4 4h13v21H4zM19 4h13v21H19z"/><path class="f" d="M7 7h7v6H7zM22 7h7v6h-7z"/><path class="g2" d="M7 18h7M22 18h7"/>',
    main: '<path class="r" d="M4 14h28"/><path class="g2" d="M6 20l8-12M21 17l9-6"/><path class="k" d="M18 4v21"/>',
    cross: AXES_ICON + '<path class="g2" d="M8 20L29 7"/><path class="k" d="M8 8l21 12"/>',
    target:
      '<circle class="k" cx="18" cy="14" r="11"/><circle class="r" cx="18" cy="14" r="6"/><circle class="g" cx="18" cy="14" r="2.2"/>',
    surv: AXES_ICON + '<path class="g2" d="M6 5h6v5h6v5h6v5h7"/>',
    heat: AXES_ICON + '<path class="g2" d="M7 22L20 5M13 22L26 5"/><path class="r" d="M5 14h26"/>',
    factor:
      '<path class="k" d="M4 22a14 14 0 0 1 28 0"/><path class="g2" d="M18 22l7-9"/><path class="r" d="M18 8v3M8 13l2 2M28 13l-2 2"/>',
    check: '<path class="k" d="M7 4h22v21H7z"/><path class="g2" d="M12 14l4 5 8-10"/>',
    seq: AXES_ICON + '<path class="r" d="M6 19L31 9M6 12L25 4"/><path class="g2" d="M6 24h5v-4h6v-4h6v-3"/>',
    fit:
      AXES_ICON +
      '<path class="f" d="M7 25v-6h5v-8h5V7h5v9h5v9z"/><path class="g2" d="M6 23c7 0 6-18 12-18s6 18 13 18"/>',
    best: '<path class="k" d="M6 6h12M6 13h16M6 20h9"/><path class="g2" d="M22 19l3 4 7-9"/>',
    qq:
      AXES_ICON +
      '<path class="r" d="M6 23L30 5"/><g class="d"><circle cx="9" cy="23" r="1.7"/><circle cx="14" cy="17" r="1.7"/><circle cx="19" cy="13" r="1.7"/><circle cx="24" cy="10" r="1.7"/><circle cx="29" cy="4" r="1.7"/></g>',
    tail:
      BASELINE_ICON +
      '<path class="k" d="M10 20c5-1 4-14 8-14s3 13 8 14"/><path class="f" d="M4 24c3 0 5-1 6-4v4zM32 24c-3 0-5-1-6-4v4z"/>',
    curve: BASELINE_ICON + '<path class="g2" d="M5 24c7 0 7-18 13-18s6 18 13 18"/>',
    kde: BASELINE_ICON + '<path class="f" d="M5 24c4 0 3-13 8-13 4 0 3 5 6 5s2-10 5-10 3 18 8 18z"/>',
    ecdf: AXES_ICON + '<path class="g2" d="M6 24h4v-4h4v-6h4V9h5V6h8"/>',
    gmm:
      BASELINE_ICON +
      '<path class="r" d="M4 24c5 0 4-15 9-15s4 15 9 15M14 24c5 0 4-10 9-10s4 10 9 10"/><path class="g2" d="M4 23C9 22 8 8 13 8s4 6 6 6 1-1 4-1 4 10 9 10"/>',
    prob:
      BASELINE_ICON +
      '<path class="k" d="M5 24c7 0 7-18 13-18s6 18 13 18"/><path class="f" d="M5 24c6 0 7-10 10-15v15z"/>',
    bivar:
      '<path class="k" d="M4 4h28v21H4z"/><path class="g2" d="M9 21c-3-4 11-17 17-14S13 25 9 21zM15 17c-1-2 4-7 7-6s-4 9-7 6z"/>',
    fish: '<path class="k" d="M4 14h23"/><path class="g2" d="M9 5l5 9M18 5l5 9M9 23l5-9M18 23l5-9"/><path class="f" d="M27 9l6 5-6 5z"/>',
    oc: AXES_ICON + '<path class="g2" d="M6 5c10 0 10 18 25 19"/>',
    oee: '<path class="k" d="M5 23h26"/><path class="f" d="M7 5h5v18H7zM15 9h5v14h-5zM23 15h5v8h-5z"/><path class="r" d="M12 5h16"/>',
    shift: PAGE_ICON + '<circle class="g2" cx="18" cy="12" r="5"/><path class="k" d="M18 9v3l2 2M12 22h12"/>',
    form:
      PAGE_ICON + '<path class="k" d="M12 8h12M12 12h12"/><path class="g2" d="M12 21c3-5 4 3 6 0s3-2 6-1"/>',
    train: '<path class="k" d="M3 10l15-6 15 6-15 6z"/><path class="g2" d="M10 14v7c5 3 11 3 16 0v-7"/>',
    cap: '<path class="f" d="M5 12h7v12H5zM15 12h7v12h-7z"/><path class="r" d="M25 12h7v12h-7z"/><path class="g2" d="M5 7h27"/>',
    score: '<path class="k" d="M6 6h8M6 13h8M6 20h8"/><path class="g2" d="M18 6h13M18 13h8M18 20h10"/>',
    cost: '<path class="f" d="M7 17h6v8H7zM15 12h6v13h-6zM23 7h6v18h-6z"/><path class="g2" d="M6 10l8-6 8 2 9-4"/>',
    risk: '<path class="k" d="M18 4l14 21H4z"/><path class="g2" d="M18 11v6M18 21v.2"/>',
    line3:
      '<path class="f" d="M3 10h7v8H3zM15 10h7v8h-7zM27 10h7v8h-7z"/><path class="g2" d="M10 14h5M22 14h5"/>',
    play: '<path class="k" d="M5 4h26v17H5zM12 25h12"/><path class="f" d="M15 8l7 4.5-7 4.5z"/>',
    gate: '<path class="g2" d="M4 14h28"/><g class="d"><circle cx="6" cy="14" r="3"/><circle cx="18" cy="14" r="3"/></g><circle class="k" cx="30" cy="14" r="3"/>',
    list: '<path class="k" d="M14 6h17M14 14h17M14 22h17"/><path class="g2" d="M5 6l2 2 4-4M5 14l2 2 4-4"/><path class="k" d="M6 20h4v4H6z"/>',
    pm: '<path class="k" d="M29 9A12 11 0 1 0 30 17"/><path class="g2" d="M29 3v6h-6M18 9v6l4 2"/>',
    bubble:
      AXES_ICON +
      '<circle class="f" cx="12" cy="18" r="3.5"/><circle class="f" cx="19" cy="11" r="5"/><circle class="f" cx="28" cy="17" r="2.6"/>',
    barh: '<path class="k" d="M5 3v23"/><path class="f" d="M5 5h22v5H5zM5 12h15v5H5zM5 19h9v5H5z"/>',
    barstack:
      AXES_ICON +
      '<path class="f" d="M8 14h5v11H8zM16 10h5v15h-5zM24 17h5v8h-5z"/><path class="g2" d="M8 9h5v5H8zM16 5h5v5h-5zM24 11h5v6h-5z"/>',
    pie: '<circle class="k" cx="18" cy="14" r="11"/><path class="f" d="M18 14V3a11 11 0 0 1 9.5 16.5z"/>',
    violin:
      BASELINE_ICON +
      '<path class="f" d="M11 3c0 6 5 6 5 11s-5 4-5 8c0-4-5-3-5-8s5-5 5-11zM25 5c0 5 4 5 4 9s-4 4-4 7c0-3-4-3-4-7s4-4 4-9z"/>',
    heatmap:
      '<path class="f" d="M5 4h8v7H5zM22 11h9v7h-9zM13 18h9v7h-9z"/><path class="k" d="M5 4h26v21H5zM5 11h26M5 18h26M13 4v21M22 4v21"/>',
    plotmatrix:
      '<path class="k" d="M4 3h13v10H4zM19 3h13v10H19zM4 15h13v10H4zM19 15h13v10H19z"/><g class="d"><circle cx="8" cy="10" r="1.3"/><circle cx="12" cy="7" r="1.3"/><circle cx="23" cy="7" r="1.3"/><circle cx="28" cy="10" r="1.3"/><circle cx="8" cy="19" r="1.3"/><circle cx="13" cy="22" r="1.3"/><circle cx="23" cy="22" r="1.3"/><circle cx="28" cy="18" r="1.3"/></g>',
    parallel:
      '<path class="k" d="M6 3v22M14 3v22M22 3v22M30 3v22"/><path class="g2" d="M6 8l8 9 8-10 8 6"/><path class="r" d="M6 19l8-9 8 9 8 3"/>',
    polar:
      '<circle class="k" cx="18" cy="14" r="11"/><path class="r" d="M7 14h22M18 3v22"/><path class="g2" d="M18 14c3-9 9-4 5 0s-3 6-5 0-8-2-5-5 3 2 5 5z"/>',
    func: '<path class="r" d="M4 14h28M18 3v23"/><path class="g2" d="M5 20c5-22 10-16 13-6s8 14 13-8"/>',
    fft: AXES_ICON + '<path class="g2" d="M8 25V17M12 25V6M16 25v-5M20 25V13M24 25v-4M28 25v-2"/>',
    image:
      '<path class="k" d="M4 4h28v21H4z"/><path class="f" d="M4 25l9-10 6 6 5-4 8 8z"/><circle class="g2" cx="24" cy="10" r="2.5"/>',
    surfc:
      '<path class="k" d="M18 3l13 6-13 6L5 9z"/><path class="g2" d="M10 21c3-3 13-3 16 0s-13 4-16 0z"/><path class="r" d="M5 21h26"/>',
    surfl:
      '<path class="f" d="M18 7l13 6-13 7L5 13z"/><path class="g2" d="M5 21l13 6 13-6M28 3l2 2M31 7h2M24 2v2"/>',
    mesh: '<path class="k" d="M18 5l14 8-14 8-14-8zM11 9l14 8M25 9l-14 8M14.500 7l14 8M21.500 7l-14 8"/>',
    scatter3:
      '<path class="k" d="M12 3v14l18 6M12 17l-8 8"/><g class="d"><circle cx="17" cy="9" r="2"/><circle cx="23" cy="13" r="2"/><circle cx="27" cy="7" r="2"/><circle cx="16" cy="20" r="2"/></g>',
    plot3:
      '<path class="k" d="M12 3v14l18 6M12 17l-8 8"/><path class="g2" d="M14 20c12 2 14-5 5-6s-2-8 11-8"/>',
    bubble3:
      '<path class="k" d="M12 3v14l18 6M12 17l-8 8"/><circle class="f" cx="18" cy="9" r="4"/><circle class="f" cx="27" cy="13" r="3"/>',
    bar3: '<path class="f" d="M7 13h6v11H7zM17 7h6v17h-6z"/><path class="k" d="M7 13l3-3h6l-3 3M13 24l3-3V10M17 7l3-3h6l-3 3M23 24l3-3V4"/>',
    slice:
      '<path class="k" d="M6 9l6-5h18v15l-6 6H6zM6 9h18v16M24 9l6-5"/><path class="f" d="M12 9l5-5v15l-5 6z"/>',
    arrows: '<path class="g2" d="M5 9l7-3M9 5l3 1-1 3M17 14l8-3M22 10l3 1-1 3M7 23l8-3M12 19l3 1-1 3"/>',
    ai: '<path class="g2" d="M18 4l2.500 7.500L28 14l-7.500 2.500L18 24l-2.500-7.500L8 14l7.500-2.500z"/><path class="k" d="M29 4v5M26.500 6.500h5M6 20v4M4 22h4"/>',
    task: '<path class="k" d="M6 5h24v20H6zM14 5V3h8v2"/><path class="g2" d="M11 13l2 2 4-4M11 20l2 2 4-4"/><path class="k" d="M21 13h5M21 20h5"/>',
  });
  const TABS = [
    [
      "home",
      "Home",
      "Trang chủ",
      [
        [
          "Control charts",
          "Kiểm soát",
          [
            ["imr", "I-MR", "I-MR", "imr"],
            ["xbar", "Xbar-R", "Xbar-R", "xbar"],
            ["attr", "p / np / c / u", "p / np / c / u", "attr"],
          ],
          [],
        ],
        [
          "Capability",
          "Năng lực",
          [
            ["capreport", "Cpk report", "Báo cáo Cpk", "capreport"],
            ["capsummary", "Cpk summary", "Cpk tổng hợp", "capsummary"],
            ["cmk", "Machine Cmk", "Cmk máy", "cmk"],
          ],
          [],
        ],
        [
          "Gauge",
          "Hệ thống đo",
          [
            ["gage", "Gage R&R", "Gage R&R", "gage"],
            ["gagetype1", "Cg / Cgk", "Cg / Cgk", "gagetype1"],
          ],
          [],
        ],
        [
          "Charts",
          "Đồ thị",
          [
            ["line", "Line", "Đường", "line"],
            ["bar", "Bar", "Cột", "bar"],
            ["hist", "Histogram", "Phân bố", "hist"],
            ["scatter", "Scatter", "Điểm", "scatter"],
            ["box", "Boxplot", "Hộp", "box"],
            ["pareto", "Pareto", "Pareto", "pareto"],
          ],
          [],
        ],
        [
          "Compare",
          "So sánh",
          [
            ["ttest2", "t-test", "Hai mẫu", "ttest2"],
            ["anova1", "ANOVA", "ANOVA", "anova1"],
            ["regress", "Regression", "Hồi quy", "regress"],
          ],
          [],
        ],
        [
          "Other",
          "Khác",
          [
            ["doe", "DOE", "DOE", "doe"],
            ["weibullan", "Weibull", "Weibull", "weibullan"],
            ["surf", "3D surface", "Mặt 3D", "surf"],
          ],
          [],
        ],
        [
          "Suggestions",
          "Gợi ý",
          [
            ["@tasks", "By task", "Công việc", "task"],
            ["@ai", "AI", "AI", "ai"],
          ],
          [],
        ],
      ],
      "",
      "",
    ],
    [
      "spc",
      "Control",
      "Kiểm soát",
      [
        [
          "Measured data",
          "Dữ liệu đo",
          [
            ["imr", "I-MR", "I-MR", "imr"],
            ["xbar", "Xbar-R", "Xbar-R", "xbar"],
            ["threeway", "Three-way", "Three-way", "threeway"],
          ],
          [],
        ],
        [
          "Small shifts",
          "Độ lệch nhỏ",
          [
            ["ma", "Moving average", "Trung bình trượt", "ma"],
            ["ewma", "EWMA", "EWMA", "ewma"],
            ["cusum", "CUSUM", "CUSUM", "cusum"],
          ],
          [],
        ],
        ["Defects", "Dữ liệu lỗi", [["attr", "p / np / c / u", "p / np / c / u", "attr"]], []],
        [
          "Special cases",
          "Trường hợp riêng",
          [
            ["shortrun", "Short run", "Loạt ngắn", "shortrun"],
            ["acceptchart", "Acceptance", "Chấp nhận", "acceptchart"],
            ["runchart", "Run chart", "Run chart", "runchart"],
          ],
          [],
        ],
      ],
      "Monitor a process over time and separate special causes from normal variation.",
      "Theo dõi quá trình theo thời gian, tách nguyên nhân bất thường khỏi dao động thông thường.",
    ],
    [
      "cap",
      "Capability",
      "Năng lực",
      [
        [
          "Reports",
          "Báo cáo",
          [
            ["capreport", "Cpk report", "Báo cáo Cpk", "capreport"],
            ["capsummary", "Cpk summary", "Cpk tổng hợp", "capsummary"],
            ["procreport", "Monthly report", "Báo cáo tháng", "month"],
            ["charreport", "Multi-feature", "Nhiều đặc tính", "many"],
          ],
          [],
        ],
        [
          "Machine",
          "Máy",
          [
            ["cmk", "Machine Cmk", "Cmk máy", "cmk"],
            ["relreport", "Release", "Release máy", "machine"],
          ],
          [],
        ],
        [
          "Period & sigma",
          "Kỳ & mức sigma",
          [
            ["cpkmonth", "By period", "Theo kỳ", "month"],
            ["capsigma", "Sigma level", "Mức sigma", "sigma"],
          ],
          [],
        ],
        [
          "Special data",
          "Dữ liệu đặc biệt",
          [
            ["boxcox", "Box-Cox", "Box-Cox", "skew"],
            ["johnson", "Johnson", "Johnson", "curve"],
            ["capbatch", "Batches", "Nhiều lô", "batch"],
          ],
          [],
        ],
        [
          "Tolerance",
          "Dung sai",
          [
            ["tolstack", "Stack-up", "Chuỗi dung sai", "stack"],
            ["tolint", "Interval", "Khoảng dung sai", "tol"],
          ],
          [],
        ],
      ],
      "Compare the process or machine spread with its specification limits.",
      "So độ phân tán của quá trình hoặc máy với giới hạn kỹ thuật.",
    ],
    [
      "msa",
      "Measurement",
      "Hệ thống đo",
      [
        [
          "Gauge",
          "Thiết bị đo",
          [
            ["gagetype1", "Cg / Cgk", "Cg / Cgk", "gagetype1"],
            ["gaugesheet", "Cgk report", "Báo cáo Cgk", "gauge"],
            ["linearity", "Linearity", "Tuyến tính", "linear"],
            ["gaugestable", "Stability", "Độ ổn định", "stable"],
          ],
          [],
        ],
        [
          "Gage R&R",
          "Gage R&R",
          [
            ["gage", "Gage R&R", "Gage R&R", "gage"],
            ["grrsheet", "R&R report", "Báo cáo R&R", "grid6"],
            ["gagetype3", "Type 3", "Type 3", "repeat"],
            ["gagenested", "Nested", "Lồng", "nested"],
          ],
          [],
        ],
        [
          "Inspectors",
          "Người kiểm",
          [
            ["agreement", "Agreement", "Đồng thuận", "person"],
            ["agreesheet", "Report", "Báo cáo", "many"],
          ],
          [],
        ],
        [
          "Uncertainty",
          "Độ không đảm bảo",
          [
            ["uncert", "Budget", "Ngân sách U", "budget"],
            ["gumbudget", "GUM table", "Bảng GUM", "table"],
            ["guardband", "Guard band", "Vùng bảo vệ", "guard"],
          ],
          [],
        ],
        [
          "Calibration & labs",
          "Hiệu chuẩn & liên phòng",
          [
            ["calib", "Calibration", "Hiệu chuẩn", "calib"],
            ["enscore", "En score", "Số En", "labs"],
            ["zscore", "z-score", "Điểm z", "zscore"],
          ],
          [],
        ],
      ],
      "Prove that gauges and inspectors are good enough before trusting the data.",
      "Chứng minh thiết bị đo và người kiểm đủ tin cậy trước khi dùng dữ liệu.",
    ],
    [
      "test",
      "Tests & DOE",
      "Kiểm định & DOE",
      [
        [
          "Means",
          "Trung bình",
          [
            ["ttest1", "1 sample", "Một mẫu", "one"],
            ["ttest2", "2 samples", "Hai mẫu", "ttest2"],
            ["paired", "Paired", "Ghép cặp", "paired"],
          ],
          ["sumtest"],
        ],
        [
          "ANOVA",
          "ANOVA",
          [
            ["anova1", "One-way", "Một yếu tố", "anova1"],
            ["anova2", "Two-way", "Hai yếu tố", "two"],
          ],
          ["nestedanova", "rmanova", "ancova", "glm"],
        ],
        [
          "Variance & proportion",
          "Phương sai & tỉ lệ",
          [
            ["vartest", "Variances", "Phương sai", "vari"],
            ["prop", "Proportions", "Tỉ lệ", "prop"],
            ["chisq", "Chi-square", "Khi bình phương", "chisq"],
          ],
          ["var1", "gof"],
        ],
        [
          "Nonparametric",
          "Phi tham số",
          [
            ["nonpar", "Groups", "Nhiều nhóm", "rank"],
            ["wilcoxon", "Wilcoxon", "Wilcoxon", "sign"],
          ],
          [],
        ],
        [
          "Relation",
          "Mối liên hệ",
          [
            ["regress", "Regression", "Hồi quy", "regress"],
            ["corr", "Correlation", "Tương quan", "corr"],
          ],
          ["logistic", "refcurve"],
        ],
        [
          "Data",
          "Dữ liệu",
          [
            ["describe", "Summary", "Mô tả", "sum"],
            ["grubbs", "Outlier", "Ngoại lai", "outlier"],
            ["power", "Sample size", "Cỡ mẫu", "power"],
          ],
          [],
        ],
        [
          "DOE design",
          "Thiết kế DOE",
          [
            ["doeplan", "2-level", "2 mức", "plan"],
            ["rsmplan", "CCD / BBD", "CCD / BBD", "ccd"],
            ["mixplan", "Mixture", "Hỗn hợp", "tri"],
          ],
          [],
        ],
        [
          "DOE analysis",
          "Phân tích DOE",
          [
            ["doe", "2-level", "2 mức", "doe"],
            ["rsm", "Response surface", "Mặt đáp ứng", "rsm"],
            ["mixture", "Mixture", "Hỗn hợp", "trif"],
            ["splitplot", "Split-plot", "Split-plot", "split"],
          ],
          [],
        ],
        [
          "DOE effects",
          "Hiệu ứng DOE",
          [
            ["maineffects", "Main effects", "Hiệu ứng chính", "main"],
            ["interaction", "Interaction", "Tương tác", "cross"],
            ["multivari", "Multi-vari", "Multi-vari", "vari"],
          ],
          [],
        ],
        ["DOE optimisation", "Tối ưu DOE", [["optimizer", "Multi-response", "Nhiều đáp ứng", "target"]], []],
      ],
      "Check whether a difference is real, and plan experiments to find the best settings.",
      "Kiểm tra khác biệt có thật hay không và lập thí nghiệm tìm điều kiện tốt nhất.",
    ],
    [
      "life",
      "Life & distributions",
      "Tuổi thọ & phân bố",
      [
        [
          "Life data",
          "Dữ liệu tuổi thọ",
          [
            ["weibullan", "Weibull", "Weibull", "weibullan"],
            ["weibayes", "Weibayes", "Weibayes", "surv"],
            ["lifesheet", "Life report", "Báo cáo tuổi thọ", "report"],
          ],
          [],
        ],
        [
          "Accelerated test",
          "Thử gia tốc",
          [
            ["altplan", "Analysis", "Phân tích", "heat"],
            ["accfactor", "Factor", "Hệ số", "factor"],
          ],
          [],
        ],
        [
          "Test plan",
          "Kế hoạch thử",
          [
            ["demoplan", "Pass / fail", "Đạt / hỏng", "check"],
            ["sprtplan", "SPRT", "SPRT", "seq"],
          ],
          [],
        ],
        [
          "Fit",
          "Khớp phân bố",
          [
            ["distfit", "Fit", "Khớp", "fit"],
            ["distrank", "Best fit", "Khớp nhất", "best"],
            ["qq", "Q-Q", "Q-Q", "qq"],
            ["paretotails", "Pareto tails", "Đuôi Pareto", "tail"],
          ],
          [],
        ],
        [
          "Density",
          "Mật độ",
          [
            ["kde", "Kernel", "Hạt nhân", "kde"],
            ["ecdf", "ECDF", "ECDF", "ecdf"],
            ["gmm", "Gaussian mix", "Hỗn hợp Gauss", "gmm"],
          ],
          [],
        ],
        [
          "Theory",
          "Lý thuyết",
          [
            ["distplot", "Curve", "Đường phân bố", "curve"],
            ["probcalc", "Probability", "Tính xác suất", "prob"],
            ["bivar", "Bivariate", "Hai biến", "bivar"],
            ["copula", "Copula", "Copula", "heatmap"],
          ],
          [],
        ],
      ],
      "Estimate product life and find the distribution that fits the data.",
      "Ước lượng tuổi thọ sản phẩm và tìm phân bố phù hợp với dữ liệu.",
    ],
    [
      "qual",
      "Quality & projects",
      "Chất lượng & dự án",
      [
        [
          "Problem solving",
          "Phân tích lỗi",
          [
            ["pareto", "Pareto", "Pareto", "pareto"],
            ["fishbone", "Fishbone", "Xương cá", "fish"],
          ],
          [],
        ],
        [
          "Production",
          "Sản xuất",
          [
            ["aql", "AQL", "AQL", "oc"],
            ["oee", "OEE", "OEE", "oee"],
            ["shiftreport", "Shift start", "Đầu ca", "shift"],
          ],
          ["concession", "trainsheet"],
        ],
        [
          "Machine planning",
          "Lập kế hoạch máy",
          [
            ["@project", "Project", "Dự án", "task"],
            ["machneed", "Capacity", "Số máy", "cap"],
            ["vendorscore", "Suppliers", "Nhà thầu", "score"],
            ["fmeasheet", "FMEA", "FMEA", "risk"],
          ],
          ["tco", "linesim"],
        ],
        [
          "Acceptance & release",
          "Nghiệm thu & release",
          [
            ["runtest", "FAT / SAT", "FAT / SAT", "play"],
            ["gatereport", "Gates", "Theo chặng", "gate"],
            ["punchlist", "Open items", "Việc tồn", "list"],
            ["pminterval", "PM interval", "Chu kỳ PM", "pm"],
          ],
          [],
        ],
      ],
      "Find main causes, control inspection and lead a new machine from idea to SOP.",
      "Tìm nguyên nhân chính, quản lý kiểm tra và dẫn dắt máy mới từ ý tưởng đến SOP.",
    ],
    [
      "plots",
      "2D & 3D charts",
      "Đồ thị 2D & 3D",
      [
        [
          "Line & point",
          "Đường & điểm",
          [
            ["line", "Line", "Đường", "line"],
            ["scatter", "Scatter", "Điểm", "scatter"],
            ["bubble", "Bubble", "Bong bóng", "bubble"],
          ],
          ["stairs", "area", "stem", "gscatter", "swarm", "binscatter", "comet"],
        ],
        [
          "Bar & share",
          "Cột & tỉ trọng",
          [
            ["bar", "Bar", "Cột", "bar"],
            ["barh", "Bar (h)", "Cột ngang", "barh"],
            ["barstack", "Stacked", "Cột chồng", "barstack"],
            ["pie", "Pie", "Tròn", "pie"],
          ],
          ["donut"],
        ],
        [
          "Spread",
          "Phân tán",
          [
            ["hist", "Histogram", "Histogram", "hist"],
            ["box", "Boxplot", "Hộp", "box"],
            ["violin", "Violin", "Violin", "violin"],
          ],
          ["hist2", "scatterhist", "raincloud", "variability"],
        ],
        [
          "Many variables",
          "Nhiều biến",
          [
            ["heatmap", "Heatmap", "Heatmap", "heatmap"],
            ["plotmatrix", "Matrix", "Ma trận", "plotmatrix"],
            ["parallel", "Parallel", "Song song", "parallel"],
          ],
          ["andrews", "glyph", "biplot", "wordcloud", "bubblecloud"],
        ],
        [
          "Contour & image",
          "Đường mức & ảnh",
          [
            ["contour", "Contour", "Đường mức", "rsm"],
            ["imagesc", "Image", "Ảnh", "image"],
          ],
          ["contourline", "fcontour", "pcolor", "spy", "quiver", "feather", "streamline"],
        ],
        [
          "Polar & function",
          "Toạ độ cực & hàm số",
          [
            ["polarplot", "Polar", "Cực", "polar"],
            ["func", "y = f(x)", "y = f(x)", "func"],
            ["fft", "FFT", "FFT", "fft"],
          ],
          ["polarscatter", "polarbubble", "polarhist", "compass", "fpolar", "fimplicit"],
        ],
        [
          "3D surface & mesh",
          "Mặt & lưới 3D",
          [
            ["surf", "Surface", "Mặt", "surf"],
            ["mesh", "Mesh", "Lưới", "mesh"],
            ["surfc", "With contour", "Kèm đường mức", "surfc"],
          ],
          ["surfl", "fsurf", "fimplicit3", "waterfall", "ribbon", "contour3", "meshc", "meshz", "fmesh"],
        ],
        [
          "3D points & volume",
          "Điểm & khối 3D",
          [
            ["scatter3", "Scatter", "Phân tán", "scatter3"],
            ["plot3", "Line", "Đường", "plot3"],
            ["bar3", "3D bar", "Cột 3D", "bar3"],
            ["slice", "Slices", "Lát cắt", "slice"],
          ],
          ["bubble3", "swarm3", "fplot3", "comet3", "bar3h", "stem3", "quiver3", "coneplot", "streamtube"],
        ],
      ],
      "Show data as it is, without a statistical conclusion.",
      "Trình bày dữ liệu trực quan, không kèm kết luận thống kê.",
    ],
  ];
  const bilingual = (english, vietnamese) => {
    const nowResult = SPCUI.now();
    if (nowResult === "both") {
      if (english === vietnamese) {
        return english;
      } else {
        return english + " · " + vietnamese;
      }
    } else if (nowResult === "en") {
      return english;
    } else {
      return vietnamese;
    }
  };
  const one = (value, amount) => (SPCUI.now() === "en" ? value : amount);
  const createElement = (tag, properties, ...children) => {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  };
  const plain = (text) =>
    String(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  const place = {};
  TABS.slice(1).forEach((row) =>
    row[3].forEach((row2) =>
      [...row2[2].map((row) => row[0]), ...row2[3]].forEach((item) => {
        if (item[0] !== "@") {
          place[item] = [row, row2];
        }
      }),
    ),
  );
  const inHome = new Set(TABS[0][3].flatMap((row) => row[2].map((row) => row[0])));
  const nameOf = (type) => byId("type").querySelector(`option[value="${type}"]`)?.textContent || type;
  function openChart(type) {
    SPCSave.guard(
      () => {
        SPCApp.open(type);
        setTimeout(SPCUI.toSetup, 30);
        remember(type);
        mark();
      },
      null,
      type === byId("type").value,
    );
  }
  const wrap = createElement("div", {
    className: "picker",
  });
  const bar = createElement("div", {
    className: "rtop",
  });
  const list = createElement("div", {
    id: "ribbonTabs",
  });
  const nav = createElement("nav", {
    id: "ribbon",
  });
  const pop = createElement("div", {
    id: "ribbonPop",
  });
  list.setAttribute("role", "tablist");
  nav.setAttribute("role", "tabpanel");
  pop.popover = "auto";
  const finder = createElement("div", { id: "finder" });
  const findOpen = createElement("button", { type: "button", id: "findOpen", className: "iconBtn" });
  findOpen.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg>';
  findOpen.setAttribute("aria-haspopup", "dialog");
  findOpen.setAttribute("aria-expanded", "false");
  finder.hidden = true;
  const find = createElement("input", {
    id: "chartFind",
    type: "search",
    autocomplete: "off",
  });
  const hits = createElement("div", {
    id: "chartHits",
  });
  hits.setAttribute("role", "listbox");
  find.setAttribute("role", "combobox");
  find.setAttribute("aria-controls", "chartHits");
  find.setAttribute("aria-expanded", "false");
  const findClose = createElement("button", { type: "button", id: "findClose", className: "iconBtn" });
  findClose.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  bar.append(list, finder, findOpen);
  finder.append(find, findClose);
  hits.popover = "manual";
  byId("langBox").before(bar);
  wrap.append(nav);
  document.querySelector("main").before(wrap);
  document.body.append(pop, hits);
  const fold = createElement("button", { type: "button", id: "ribbonFold" });
  wrap.append(fold);
  let cur = "home";
  let last = "";
  function put(popup, anchor, right) {
    popup.showPopover();
    const bounds = anchor.getBoundingClientRect();
    const offsetWidth = popup.offsetWidth;
    popup.style.left =
      Math.max(8, Math.min(innerWidth - offsetWidth - 8, right ? bounds.right - offsetWidth : bounds.left)) +
      "px";
    popup.style.top = bounds.bottom + 4 + "px";
    popup.style.maxHeight = innerHeight - bounds.bottom - 16 + "px";
  }
  const SPCInfo = window.SPCChartInfo;
  const SPCChartTools = window.SPCChartTools;
  /* the tab of the open chart; it is there only while a chart is drawn */
  const CHART_TAB = ["chart", "Chart", "Đồ thị"];
  const hasChartTab = () => SPCChartTools.hasChart() && SPCChartTools.ribbonGroups().length > 0;
  const shownTabs = () => (hasChartTab() ? [...TABS, CHART_TAB] : TABS);
  function tabs() {
    list.setAttribute("aria-label", bilingual("Chart groups", "Nhóm đồ thị"));
    list.replaceChildren(
      ...shownTabs().map((tab) => {
        const button = createElement("button", {
          type: "button",
          textContent: one(tab[1], tab[2]),
          title: bilingual(tab[1], tab[2]),
          className: tab === CHART_TAB ? "ctx" : "",
          onclick: () => pressTab(tab[0]),
        });
        button.setAttribute("role", "tab");
        button.dataset.tab = tab[0];
        button.setAttribute("aria-controls", "ribbon");
        return button;
      }),
    );
  }
  list.addEventListener("keydown", (event) => {
    const setting = {
      ArrowRight: 1,
      ArrowLeft: -1,
    }[event.key];
    if (!setting) {
      return;
    }
    event.preventDefault();
    const items = [...list.children];
    const lastItem = items[(items.indexOf(document.activeElement) + setting + items.length) % items.length];
    pick(lastItem.dataset.tab);
    lastItem.focus();
  });
  /* folding: double click on a tab, Ctrl + F1 or the arrow. While folded a tab shows the ribbon until a command runs */
  let folded = false;
  try {
    folded = localStorage.getItem("spc-ribbon") === "folded";
  } catch (error) {}
  const isPeeking = () => document.body.classList.contains("peek");
  function peek(on) {
    document.body.classList.toggle("peek", folded && on);
    list
      .querySelectorAll("button")
      .forEach((button) =>
        folded
          ? button.setAttribute("aria-expanded", String(on && button.dataset.tab === cur))
          : button.removeAttribute("aria-expanded"),
      );
  }
  function setFold(value) {
    folded = value;
    document.body.classList.toggle("folded", folded);
    try {
      localStorage.setItem("spc-ribbon", folded ? "folded" : "open");
    } catch (error) {}
    peek(false);
    labelFold();
    pick(cur);
    window.dispatchEvent(new Event("resize"));
  }
  function labelFold() {
    const text = folded
      ? bilingual("Keep the ribbon open (Ctrl + F1)", "Ghim ribbon (Ctrl + F1)")
      : bilingual("Collapse the ribbon (Ctrl + F1)", "Thu gọn ribbon (Ctrl + F1)");
    fold.title = text;
    fold.setAttribute("aria-label", text);
    fold.innerHTML = folded
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';
  }
  fold.onclick = () => setFold(!folded);
  function pressTab(name) {
    const again = folded && isPeeking() && cur === name;
    pick(name);
    peek(!again);
    if (folded && !again) {
      pick(name);
    }
  }
  list.addEventListener("dblclick", (event) => event.target.closest("button") && setFold(!folded));
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.key === "F1") {
      event.preventDefault();
      setFold(!folded);
    } else if (event.key === "Escape" && isPeeking() && !document.querySelector("dialog[open]")) {
      peek(false);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      finder.hidden ? openFinder() : closeFinder();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (isPeeking() && !event.target.closest(".picker, #ribbonTabs, #ribbonPop, #chartEdit, .ctxMenu")) {
      peek(false);
    }
  });
  nav.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button && !button.hasAttribute("aria-haspopup")) {
      peek(false);
    }
  });
  const iconOf = {};
  TABS.forEach((tab) => tab[3].forEach((row) => row[2].forEach((item) => (iconOf[item[0]] ??= item[3]))));
  const iconSvg = (type, fallback) =>
    `<svg viewBox="0 0 36 28" aria-hidden="true">${CHART_ICONS[iconOf[type]] || CHART_ICONS[type] || CHART_ICONS[fallback]}</svg>`;
  const pageIds = (row) => [...row[2].map((item) => item[0]), ...row[3]];
  function ribbonButton([id, english, vietnamese, icon]) {
    const button = createElement("button", { type: "button" });
    button.innerHTML = `<svg viewBox="0 0 36 28" aria-hidden="true">${CHART_ICONS[icon]}</svg>`;
    button.append(createElement("span", { textContent: one(english, vietnamese) }));
    if (id[0] === "@") {
      button.dataset.tool = id.slice(1);
      button.onclick = () => SPCUI.tool(id.slice(1));
    } else {
      button.dataset.go = id;
      button.title = nameOf(id);
      button.onclick = () => openChart(id);
    }
    return button;
  }
  let dense = false;
  function ribbonGroup(row, count) {
    const [english, vietnamese, items] = row;
    const current = byId("type").value;
    let visible = items.slice(0, count);
    const open = items.find((item) => item[0] === current);
    if (open && !visible.includes(open)) {
      visible = [...visible.slice(0, -1), open];
    }
    const title = bilingual("All in group: ", "Xem tất cả: ") + bilingual(english, vietnamese);
    const launcher = createElement("button", { type: "button", className: "launch", title });
    launcher.innerHTML = SPCChartTools.LAUNCHER;
    launcher.setAttribute("aria-label", title);
    launcher.setAttribute("aria-haspopup", "dialog");
    launcher.dataset.more = pageIds(row).join(" ");
    launcher.onclick = () => {
      if (SPCUI.closes(launcher)) {
        return pop.matches(":popover-open") && pop.hidePopover();
      }
      openGallery(row, launcher);
      launcher.setAttribute("aria-expanded", "true");
    };
    launcher.setAttribute("aria-expanded", "false");
    const buttons = visible.map(ribbonButton);
    const largeCount = dense ? 0 : buttons.length < 3 ? buttons.length : buttons.length % 2 ? 1 : 2;
    return groupBox(
      one(english, vietnamese),
      buttons.slice(0, largeCount),
      buttons.slice(largeCount),
      launcher,
    );
  }
  /* large commands first, the others small in two rows */
  function groupBox(name, large, small, launcher) {
    const columns = [];
    for (let index = 0; index < small.length; index += 2) {
      columns.push(createElement("div", { className: "stackCol" }, ...small.slice(index, index + 2)));
    }
    return createElement(
      "div",
      { className: "rg" },
      createElement("div", { className: "rr" }, ...large, ...columns),
      createElement(
        "div",
        { className: "foot" },
        createElement("span", { className: "rc", textContent: name, title: name }),
        ...(launcher ? [launcher] : []),
      ),
    );
  }
  /* gallery: every chart of a group with the question it answers and the data it needs */
  function openGallery(row, anchor) {
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", bilingual(row[0], row[1]));
    pop.replaceChildren(
      createElement("h2", { textContent: bilingual(row[0], row[1]) }),
      createElement(
        "div",
        { className: "galGrid" },
        ...pageIds(row).map((id) => {
          const tool = id[0] === "@";
          const entry = row[2].find((item) => item[0] === id);
          const button = createElement("button", {
            type: "button",
            className: "galItem",
            onclick: () => {
              pop.hidePopover();
              peek(false);
              tool ? SPCUI.tool(id.slice(1)) : openChart(id);
            },
          });
          button.innerHTML = iconSvg(id, entry ? entry[3] : "line");
          const question = tool ? null : SPCInfo.question(id);
          const needs = tool ? null : SPCInfo.needs(id);
          button.append(
            createElement(
              "span",
              {},
              createElement("b", { textContent: tool ? bilingual(entry[1], entry[2]) : nameOf(id) }),
              ...(question ? [createElement("small", { textContent: one(...question) })] : []),
              ...(needs
                ? [createElement("small", { textContent: one("Data: ", "Dữ liệu: ") + one(...needs) })]
                : []),
            ),
          );
          if (!tool) {
            button.dataset.go = id;
            button.setAttribute("aria-pressed", String(byId("type").value === id));
          }
          return button;
        }),
      ),
    );
    put(pop, anchor.closest(".rg"));
    pop.querySelector("button").focus();
  }
  pop.addEventListener("beforetoggle", (event) => {
    if (event.newState === "closed") {
      nav
        .querySelectorAll('.launch[aria-expanded="true"]')
        .forEach((button) => button.setAttribute("aria-expanded", "false"));
    }
  });
  /* large buttons come in three widths, so their centres stand on a grid */
  function sizeButtons() {
    const buttons = [...nav.querySelectorAll(".rr > button")];
    buttons.forEach((button) => button.classList.remove("wide", "widest"));
    const widths = buttons.map((button) => button.querySelector("span").getBoundingClientRect().width);
    buttons.forEach((button, index) => {
      if (widths[index] > 48) {
        button.classList.add(widths[index] > 74 ? "widest" : "wide");
      }
    });
  }
  /* a narrow window shows fewer buttons in the fullest groups; the launcher still holds all of them */
  function fitRibbon(rows) {
    const counts = rows.map((row) => row[2].length);
    const paintGroups = () => (
      nav.replaceChildren(...rows.map((row, index) => ribbonGroup(row, counts[index]))),
      sizeButtons()
    );
    nav.classList.remove("tight");
    dense = false;
    nav.classList.remove("dense");
    paintGroups();
    /* a full tab first turns every command into a small one, then hides the last ones */
    if (nav.scrollWidth > nav.clientWidth + 1 && !matchMedia("(max-width: 1000px)").matches) {
      dense = true;
      nav.classList.add("dense");
      paintGroups();
    }
    for (let step = 0; step < 60 && nav.scrollWidth > nav.clientWidth + 1; step++) {
      const largest = Math.max(...counts);
      if (largest <= 1 || matchMedia("(max-width: 1000px)").matches) {
        break;
      }
      counts[counts.lastIndexOf(largest)]--;
      paintGroups();
    }
    nav.classList.toggle("tight", nav.scrollWidth > nav.clientWidth + 1);
  }
  function pick(rows) {
    const match = shownTabs().find((tab) => tab[0] === rows) || TABS[0];
    cur = match[0];
    nav.setAttribute("aria-label", bilingual(match[1], match[2]));
    if (match === CHART_TAB) {
      nav.classList.remove("dense");
      nav.classList.remove("tight");
      nav.replaceChildren(...SPCChartTools.ribbonGroups());
      sizeButtons();
    } else {
      fitRibbon(match[3]);
    }
    nav.scrollLeft = 0;
    mark();
    list.querySelector("[aria-selected=true]")?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }
  /* after each drawing: show or remove the chart tab, refresh its buttons, keep the focus */
  function refreshChartTab() {
    const has = hasChartTab();
    if (has !== !!list.querySelector('[data-tab="chart"]')) {
      const wanted = cur === "chart" && !has ? (place[byId("type").value] || [TABS[0]])[0][0] : cur;
      tabs();
      if (wanted !== cur) {
        return pick(wanted);
      }
      mark();
    }
    if (cur !== "chart") {
      return;
    }
    const active = nav.contains(document.activeElement) ? document.activeElement : null;
    const key = active && (active.dataset.mirror ? "mirror" : active.dataset.command ? "command" : "section");
    const value = key && active.dataset[key];
    nav.replaceChildren(...SPCChartTools.ribbonGroups());
    sizeButtons();
    if (value) {
      nav.querySelector(`[data-${key}="${value}"]`)?.focus();
    }
  }
  let refreshTimer = 0;
  const refreshLater = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshChartTab, 60);
  };
  document.addEventListener("spc:stats", refreshLater);
  document.addEventListener("spc:view", refreshChartTab);
  byId("type").addEventListener("change", refreshLater);
  pop.addEventListener("keydown", (event) => {
    const buttons = [...pop.querySelectorAll("button")];
    const position = buttons.indexOf(document.activeElement);
    const columns = getComputedStyle(pop.querySelector(".galGrid")).gridTemplateColumns.split(" ").length;
    const step = { ArrowDown: columns, ArrowUp: -columns, ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || position < 0) {
      return;
    }
    event.preventDefault();
    buttons[Math.max(0, Math.min(buttons.length - 1, position + step))].focus();
  });
  let shown = byId("type").value;
  function mark() {
    last = byId("type").value;
    list.querySelectorAll("button").forEach((button) => {
      const condition = button.dataset.tab === cur;
      button.setAttribute("aria-selected", String(condition));
      button.tabIndex = condition ? 0 : -1;
    });
    nav
      .querySelectorAll("[data-go]")
      .forEach((element) => element.setAttribute("aria-pressed", String(element.dataset.go === last)));
    nav
      .querySelectorAll("[data-more]")
      .forEach((element) =>
        element.classList.toggle("holds", element.dataset.more.split(" ").includes(last)),
      );
  }
  /* a chart opened elsewhere: show the tab that holds it */
  function follow() {
    const typeValue = byId("type").value;
    if (typeValue === shown) {
      if (typeValue !== last) {
        mark();
      }
      return;
    }
    shown = typeValue;
    const match = TABS.find((tab) => tab[0] === cur);
    if (!match) {
      return mark();
    }
    const here = match[3].some(
      (row) => row[2].some((row) => row[0] === typeValue) || row[3].includes(typeValue),
    );
    if (!here && place[typeValue]) {
      pick(place[typeValue][0][0]);
    } else {
      mark();
    }
  }
  setInterval(follow, 300);
  /* search */
  let sel = 0;
  const keys = (type) => {
    const type2 = window.Extra.types[type];
    const placeEntry = place[type];
    return plain(
      [
        type,
        nameOf(type),
        type2 ? type2.fn + " " + type2.name.join(" ") : "",
        SPCInfo.words(type),
        placeEntry
          ? placeEntry[0][1] + " " + placeEntry[0][2] + " " + placeEntry[1][0] + " " + placeEntry[1][1]
          : "",
      ].join(" "),
    );
  };
  const HELP_ITEMS = () => [
    ...window.SPCHelp.PAGES,
    ...window.SPCHelp.METHODS.map((item) => [item.id, item.title]),
  ];
  const click = (id) => () => byId(id).click();
  const format = (part) => () => window.SPCFormat.open(part);
  const ribbonCommand = (name) => () => {
    pick("chart");
    peek(true);
    setTimeout(() => nav.querySelector(`[data-command="${name}"]`)?.click(), 0);
  };
  const COMMANDS = [
    ["Mở file", "Open a file", "Dữ liệu", "Data", click("file"), "excel csv"],
    ["Lưu thay đổi", "Save changes", "Đồ thị", "Chart", () => window.SPCSave.save(), "luu save ctrl s", 1],
    ["Tải ví dụ", "Load the example", "Dữ liệu", "Data", click("sample"), "mau sample"],
    [
      "LSL, USL, Target",
      "LSL, USL, Target",
      "Thiết lập",
      "Setup",
      () => SPCUI.showOption("limits"),
      "gioi han limit",
      1,
    ],
    ["Quy tắc bất thường", "Rules", "Thiết lập", "Setup", () => SPCUI.showOption("rules"), "nelson", 1],
    ["Chú giải", "Legend", "Đồ thị", "Chart", ribbonCommand("legend"), "", 1],
    ["Lưới", "Grid", "Đồ thị", "Chart", ribbonCommand("grid"), "", 1],
    ["Nhãn số", "Values", "Đồ thị", "Chart", ribbonCommand("labels"), "label", 1],
    ["Thêm đường tham chiếu", "Add a reference line", "Đồ thị", "Chart", ribbonCommand("line"), "target", 1],
    ["Thêm ghi chú", "Add a note", "Đồ thị", "Chart", ribbonCommand("note"), "annotation", 1],
    ["Định dạng đồ thị", "Format the chart", "Định dạng", "Format", format("chart"), "co chu font mau", 1],
    ["Tiêu đề", "Title", "Định dạng", "Format", format("title"), "", 1],
    [
      "Trục X: tên, min, max",
      "X axis: name, min, max",
      "Định dạng",
      "Format",
      format("x"),
      "khoang range",
      1,
    ],
    [
      "Trục Y: tên, min, max",
      "Y axis: name, min, max",
      "Định dạng",
      "Format",
      format("y"),
      "khoang range",
      1,
    ],
    [
      "Màu, kiểu đường của chuỗi",
      "Series colour and style",
      "Định dạng",
      "Format",
      format("series:0"),
      "line marker",
      1,
    ],
    ["Xuất ảnh PNG", "Export as PNG", "Xuất", "Export", click("png"), "anh image", 1],
    ["Xuất Excel", "Export to Excel", "Xuất", "Export", click("xlsOut"), "xlsx", 1],
    ["Xuất Word", "Export to Word", "Xuất", "Export", click("docOut"), "docx", 1],
    ["Xuất PowerPoint", "Export to PowerPoint", "Xuất", "Export", click("pptOut"), "pptx slide", 1],
    ["Thêm vào báo cáo", "Add to the report", "Báo cáo", "Report", click("repAdd"), "", 1],
    ["Trình chiếu", "Present", "Đồ thị", "Chart", click("present"), "toan man hinh fullscreen", 1],
    [
      "Thu gọn hoặc mở ribbon",
      "Collapse or open the ribbon",
      "Ctrl + F1",
      "Ctrl + F1",
      () => setFold(!folded),
      "",
    ],
    ["Chọn theo công việc", "Choose by task", "Gợi ý", "Suggestions", () => SPCUI.tool("tasks"), ""],
  ];
  const RECENT = "spc-recent";
  const recent = () => {
    try {
      return JSON.parse(localStorage.getItem(RECENT) || "[]").filter((id) => place[id]);
    } catch (error) {
      return [];
    }
  };
  function remember(type) {
    try {
      localStorage.setItem(
        RECENT,
        JSON.stringify([type, ...recent().filter((id) => id !== type)].slice(0, 6)),
      );
    } catch (error) {}
  }
  function search() {
    const parts = plain(find.value).split(/\s+/).filter(Boolean);
    const has = (text) => parts.every((item) => text.includes(item));
    const score = (type) => {
      const name = plain(nameOf(type));
      return (
        (type === parts[0]
          ? 0
          : name.startsWith(parts.join(" "))
            ? 1
            : name.includes(parts.join(" "))
              ? 2
              : has(name)
                ? 3
                : 4) *
          100 +
        name.length / 10
      );
    };
    const charts = (
      parts.length
        ? Object.keys(place)
            .filter((key) => has(keys(key)))
            .sort((first, second) => score(first) - score(second))
        : recent()
    ).slice(0, 8);
    const ready = SPCChartTools.hasChart();
    const commands = COMMANDS.filter(
      (item) =>
        (ready || !item[6]) &&
        (parts.length ? has(plain(item.slice(0, 4).concat(item[5]).join(" "))) : false),
    ).slice(0, 6);
    const pages = parts.length
      ? HELP_ITEMS()
          .filter((item) => has(plain(item[1].join(" "))))
          .slice(0, 5)
      : [];
    sel = 0;
    let number = 0;
    const line = (text, note, run, data) => {
      const button = createElement(
        "button",
        {
          type: "button",
          tabIndex: -1,
          id: "hit-" + number++,
          onclick: () => {
            closeFinder();
            run();
          },
        },
        createElement("span", { textContent: text }),
        createElement("small", { textContent: note }),
      );
      button.setAttribute("role", "option");
      if (data) {
        button.dataset.id = data;
      }
      return button;
    };
    const block = (title, rows) =>
      rows.length ? [createElement("p", { className: "hitHead", textContent: title }), ...rows] : [];
    hits.replaceChildren(
      ...block(
        parts.length ? bilingual("Charts", "Đồ thị") : bilingual("Recent", "Mở gần đây"),
        charts.map((type) =>
          line(nameOf(type), bilingual(place[type][0][1], place[type][0][2]), () => openChart(type), type),
        ),
      ),
      ...block(
        bilingual("Commands", "Lệnh"),
        commands.map((item) => line(bilingual(item[1], item[0]), bilingual(item[3], item[2]), item[4])),
      ),
      ...block(
        bilingual("Help", "Trợ giúp"),
        pages.map((item) => line(bilingual(item[1][1], item[1][0]), "", () => SPCUI.help(item[0]))),
      ),
      ...(number || !parts.length
        ? []
        : [
            createElement("p", {
              className: "info",
              textContent: bilingual("Nothing found.", "Không tìm thấy kết quả phù hợp."),
            }),
          ]),
    );
    placeHits();
    highlightHit();
  }
  /* the button grows sideways into an input, in the free part of the tab row */
  function openFinder() {
    const used = [...list.children].reduce((total, tab) => total + tab.offsetWidth, 16);
    const free = list.clientWidth + findOpen.offsetWidth - used;
    finder.classList.toggle("over", free < 240);
    finder.style.width = Math.max(240, Math.min(420, free < 240 ? 360 : free)) + "px";
    find.value = "";
    finder.hidden = false;
    findOpen.hidden = true;
    findOpen.setAttribute("aria-expanded", "true");
    search();
    find.focus();
  }
  function closeFinder(focus) {
    if (finder.hidden) {
      return;
    }
    finder.hidden = true;
    findOpen.hidden = false;
    findOpen.setAttribute("aria-expanded", "false");
    hits.hidePopover();
    if (focus) {
      findOpen.focus();
    }
  }
  function placeHits() {
    const show = hits.childElementCount > 0;
    find.setAttribute("aria-expanded", String(show));
    if (!show) {
      return hits.matches(":popover-open") && hits.hidePopover();
    }
    if (!hits.matches(":popover-open")) {
      hits.showPopover();
    }
    const bounds = finder.getBoundingClientRect();
    hits.style.top = bounds.bottom + 4 + "px";
    hits.style.right = innerWidth - bounds.right + "px";
    hits.style.minWidth = bounds.width + "px";
  }
  const highlightHit = () => {
    [...hits.querySelectorAll("button")].forEach((item, index) => {
      item.setAttribute("aria-selected", String(index === sel));
      if (index === sel) {
        item.scrollIntoView({ block: "nearest" });
        find.setAttribute("aria-activedescendant", item.id);
      }
    });
  };
  findOpen.onclick = openFinder;
  findClose.onclick = () => closeFinder(true);
  document.addEventListener("pointerdown", (event) => {
    if (!finder.hidden && !finder.contains(event.target) && !hits.contains(event.target)) {
      closeFinder();
    }
  });
  find.oninput = search;
  hits.addEventListener("pointerdown", (event) => event.preventDefault());
  find.onkeydown = (event) => {
    const buttons = hits.querySelectorAll("button");
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (buttons.length) {
        sel = (sel + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
        highlightHit();
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      buttons[sel]?.click();
    } else if (event.key === "Escape") {
      event.stopPropagation();
      closeFinder(true);
    }
  };
  let fittedWidth = innerWidth;
  window.addEventListener("resize", (event) => {
    if (innerWidth !== fittedWidth) {
      fittedWidth = innerWidth;
      pick(cur);
    }
    if (event.detail !== "chart" && pop.matches(":popover-open")) {
      pop.hidePopover();
    }
  });
  byId("brand").onclick = () => pressTab("home");
  window.addEventListener("resize", (event) => {
    /* a drawn chart and the keyboard of a tablet also send this event: typing goes on */
    if (!finder.hidden && finder.contains(document.activeElement)) {
      placeHits();
    } else if (event.detail !== "chart") {
      closeFinder();
    }
  });
  window.SPCMenu = {
    TABS,
    place,
    go: openChart,
    nameOf,
    pick,
    groupBox,
  };
  document.body.classList.toggle("folded", folded);
  SPCUI.onPaint.push(() => {
    const bilingualResult = bilingual(
      `Search ${Object.keys(place).length} charts and tests`,
      `Tìm trong ${Object.keys(place).length} đồ thị, kiểm định`,
    );
    find.placeholder = one("Search charts, commands, help", "Tìm đồ thị, lệnh, bài trợ giúp");
    findOpen.title = bilingual("Search (Ctrl + K)", "Tìm kiếm (Ctrl + K)");
    findOpen.setAttribute("aria-label", findOpen.title);
    findClose.title = bilingual("Close the search", "Đóng tìm kiếm");
    findClose.setAttribute("aria-label", findClose.title);
    byId("brand").title = bilingual("Home", "Trang chủ");
    labelFold();
    find.setAttribute("aria-label", bilingualResult);
    tabs();
    pick(cur);
  });
})();
