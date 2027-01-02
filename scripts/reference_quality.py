"""Reference values for the quality charts: control charts, capability, measurement systems and sampling plans.

Each value is worked out here from the definition in the named standard with NumPy, SciPy or statsmodels. Nothing
is taken from the JavaScript of the application. Called by reference.py.
"""

import itertools
import math

import numpy as np
import pandas as pd
import statsmodels.api as sm
import statsmodels.formula.api as smf
from scipy import integrate, optimize, stats
from statsmodels.stats import anova as sm_anova
from statsmodels.stats import inter_rater, proportion
from statsmodels.stats.power import TTestIndPower, TTestPower

# factors of ASTM E2587 for the range of n normal values: d2 as printed (three decimals), d3 with five
D2 = {2: 1.128, 3: 1.693, 4: 2.059, 5: 2.326, 6: 2.534, 7: 2.704, 8: 2.847, 9: 2.970, 10: 3.078}
D3 = {
    2: 0.85250, 3: 0.88837, 4: 0.87981, 5: 0.86408, 6: 0.84804, 7: 0.83321, 8: 0.81983, 9: 0.80783, 10: 0.79705,
}


def check_factors():
    """The printed factors equal the integrals they stand for."""
    for n, printed in D2.items():
        mean = integrate.quad(
            lambda w: 1 - stats.studentized_range.cdf(w, n, np.inf), 0, 12, epsabs=1e-9, limit=200
        )[0]
        assert abs(mean - printed) < 0.0006, (n, mean, printed)
        square = integrate.quad(
            lambda w: 2 * w * (1 - stats.studentized_range.cdf(w, n, np.inf)), 0, 12, epsabs=1e-9, limit=200
        )[0]
        assert abs(math.sqrt(square - mean**2) - D3[n]) < 0.0006, (n, D3[n])


def c4(n):
    return math.sqrt(2 / (n - 1)) * math.exp(math.lgamma(n / 2) - math.lgamma((n - 1) / 2))


def positions(flags):
    """The 1-based positions as the screen lists them, a dash when there are none."""
    return ", ".join(str(index + 1) for index, flag in enumerate(flags) if flag) or "—"


def moving_sigma(values):
    return np.abs(np.diff(values)).mean() / D2[2]


def likeliest(law, values):
    """The maximum of the likelihood. SciPy's own fit stops after four or five digits, so it is only the start."""
    free = law is stats.logistic
    start = law.fit(values) if free else law.fit(values, floc=0)

    def loss(numbers):
        place, scale = (numbers[0], numbers[1]) if free else (0, numbers[1])
        shape = () if free else (numbers[0],)
        return -law.logpdf(values, *shape, place, scale).sum() if scale > 0 else np.inf

    found = np.array([start[0], start[-1]])
    for _ in range(3):
        found = optimize.minimize(
            loss, found, method="Nelder-Mead", options={"xatol": 1e-11, "fatol": 1e-13, "maxiter": 4000}
        ).x
    return law(*found) if free else law(found[0], 0, found[1])


def control_charts(screen, random):
    x = np.round(random.normal(25, 0.4, 40), 3)
    x[17] += 2.1
    x[30:39] += 0.35
    spread = moving_sigma(x)
    ranges = np.abs(np.diff(x))
    # the range chart uses the printed factor D4 = 3.267
    screen(
        "imr",
        {"Do": x},
        [
            ["^Trung bình$", [x.mean()]],
            ["^UCL / LCL", [x.mean() + 3 * spread, x.mean() - 3 * spread]],
            ["^MR trung bình", [ranges.mean(), 3.267 * ranges.mean()]],
            ["^Điểm ngoài", [positions(np.abs(x - x.mean()) > 3 * spread)]],
        ],
        source="ISO 7870-2, individuals and moving range; NumPy",
    )
    n = 5
    groups = np.round(random.normal(100, 2, (24, n)) + random.normal(0, 0.9, (24, 1)), 2)
    groups[9] += 5
    table = {"Nhom": np.repeat(np.arange(24) + 1, n), "Do": groups.ravel()}
    mean = groups.mean()
    spans = np.ptp(groups, axis=1)
    sigma = spans.mean() / D2[n]
    half = 3 * sigma / math.sqrt(n)
    source = "ISO 7870-2 and ASTM E2587, subgroups of 5; NumPy"
    screen(
        "xbar",
        table,
        [
            ["^Xbar", [mean, mean + half, mean - half]],
            ["^R:", [spans.mean(), spans.mean() * (1 + 3 * D3[n] / D2[n]), 0]],
            ["^σ trong nhóm", [sigma]],
        ],
        source=source,
        c="1",
        n="5",
        spread="R",
    )
    deviations = groups.std(axis=1, ddof=1)
    sigma = deviations.mean() / c4(n)
    half = 3 * sigma / math.sqrt(n)
    share = 3 * math.sqrt(1 - c4(n) ** 2) / c4(n)
    screen(
        "xbar:S",
        table,
        [
            ["^Xbar", [mean, mean + half, mean - half]],
            ["^S:", [deviations.mean(), deviations.mean() * (1 + share), 0]],
            ["^σ trong nhóm", [sigma]],
        ],
        source=source,
        c="1",
        n="5",
        spread="S",
    )
    size = random.integers(180, 420, 30)
    faults = random.binomial(size, np.clip(random.normal(0.05, 0.022, 30), 0.005, 0.2))
    faults[12] = round(size[12] * 0.16)
    counts = {"Loi": faults, "Kiem": size}
    columns = {"d": "0", "s": "1"}
    attribute = "ISO 7870-2, attribute charts; NumPy"
    for kind, center, spread in [
        ("p", faults.sum() / size.sum(), lambda c: np.sqrt(c * (1 - c) / size)),
        ("u", faults.sum() / size.sum(), lambda c: np.sqrt(c / size)),
    ]:
        rate = faults / size
        deviation = spread(center)
        rows = [
            ["^Đường giữa", [center]],
            ["^Điểm ngoài", [positions(np.abs(rate - center) > 3 * deviation)]],
        ]
        screen("attr:" + kind, counts, rows, source=attribute, kind=kind, wide="std", **columns)
        z = (rate - center) / deviation
        wide = moving_sigma(z)
        rows = [
            ["^Đường giữa", [center]],
            ["^σZ", [wide]],
            ["^Điểm ngoài", [positions(np.abs(z) > 3 * wide)]],
        ]
        source = "Laney (2002), Improved control charts for attributes; NumPy"
        screen(f"attr:{kind}-laney", counts, rows, source=source, kind=kind, wide="laney", **columns)
    fixed = random.binomial(300, 0.04, 30)
    fixed[20] = 31
    share = fixed.mean() / 300
    deviation = math.sqrt(300 * share * (1 - share))
    screen(
        "attr:np",
        {"Loi": fixed, "Kiem": np.full(30, 300)},
        [
            ["^Đường giữa", [fixed.mean()]],
            ["^Điểm ngoài", [positions(np.abs(fixed - fixed.mean()) > 3 * deviation)]],
        ],
        source=attribute,
        kind="np",
        wide="std",
        **columns,
    )
    screen(
        "attr:c",
        {"Loi": fixed, "Kiem": np.full(30, 300)},
        [
            ["^Đường giữa", [fixed.mean()]],
            ["^Điểm ngoài", [positions(np.abs(fixed - fixed.mean()) > 3 * math.sqrt(fixed.mean()))]],
        ],
        source=attribute,
        kind="c",
        wide="std",
        **columns,
    )
    y = np.round(random.normal(50, 1.5, 60) + np.r_[np.zeros(35), np.full(25, 1.9)], 2)
    base = 30
    sigma = moving_sigma(y[:base])
    for weight, width in [(0.2, 3), (0.1, 2.7)]:
        level, flags = 50.0, []
        for index, value in enumerate(y):
            level = weight * value + (1 - weight) * level
            share = weight / (2 - weight) * (1 - (1 - weight) ** (2 * (index + 1)))
            flags.append(abs(level - 50) > width * sigma * math.sqrt(share))
        screen(
            f"ewma:{weight}",
            {"Do": y},
            [["^Tâm / σ", [50, sigma]], ["^Điểm ngoài", [positions(flags)]]],
            source="ISO 7870-6, EWMA with exact limits; NumPy",
            target="50",
            **{"lambda": str(weight), "L": str(width), "base": str(base), "sg": ""},
        )
    for slack, decision in [(0.5, 4), (0.25, 8)]:
        up = down = 0.0
        high, low = [], []
        for value in y:
            up = max(0, up + value - 50 - slack * sigma)
            down = max(0, down + 50 - value - slack * sigma)
            high.append(up > decision * sigma)
            low.append(down > decision * sigma)
        screen(
            f"cusum:{slack}",
            {"Do": y},
            [
                ["^Đích", [50, sigma, decision * sigma]],
                ["^Lệch lên", [positions(high)]],
                ["^Lệch xuống", [positions(low)]],
            ],
            source="ISO 7870-4, tabular CUSUM; NumPy",
            target="50",
            k=str(slack),
            h=str(decision),
            base=str(base),
            sg="",
        )
    sigma = moving_sigma(y)
    for span in (3, 5):
        flags = []
        for index in range(len(y)):
            part = y[max(0, index - span + 1) : index + 1]
            flags.append(abs(part.mean() - y.mean()) > 3 * sigma / math.sqrt(len(part)))
        screen(
            f"ma:{span}",
            {"Do": y},
            [["^Đường giữa", [y.mean(), sigma]], ["^Điểm ngoài", [positions(flags)]]],
            source="ASTM E2587, moving average chart; NumPy",
            w=str(span),
            base="0",
        )
    part = np.repeat(["A", "B", "C"], 14)
    target = np.repeat([12.0, 25.0, 8.0], 14)
    scale = np.repeat([0.005, 0.012, 0.004], 14)
    short = np.round(target + random.normal(0, 1, 42) * scale, 4)
    table = {"Ma": part, "Dich": target, "Do": short}
    chosen = {"part": "0", "x": "2", "target": "1", "method": "zmr"}
    own = {name: moving_sigma(short[part == name]) for name in "ABC"}
    pooled = np.mean([np.abs(np.diff(short[part == name])).mean() for name in "ABC"]) / D2[2]
    for option, sigmas in [("part", own), ("pooled", dict.fromkeys("ABC", pooled))]:
        rows = [
            [f"^{name}: n", [14, target[part == name][0], sigmas[name]]] for name in "ABC"
        ]
        source = "ASTM E2587 and Farnum (1992), short runs; NumPy"
        screen(f"shortrun:{option}", table, rows, source=source, sigma=option, **chosen)
    places = 4
    within = np.round(random.normal(3.2, 0.01, (25, places, 3)) + random.normal(0, 0.02, (25, 1, 1)), 4)
    flat = within.reshape(25, -1)
    means = flat.mean(axis=1)
    half = 3 * moving_sigma(means)
    screen(
        "threeway",
        {"Lan": np.repeat(np.arange(25) + 1, 12), "Do": flat.ravel()},
        [
            ["^Trung bình: CL", [means.mean(), means.mean() + half, means.mean() - half]],
            ["^MR", [np.abs(np.diff(means)).mean()]],
        ],
        source="Wheeler, three-way control chart (between and within); NumPy",
        c="1",
        b="0",
        q="-1",
        n="12",
        lsl="3.1",
        usl="3.3",
    )


def capability(screen, random):
    subgroups = np.round(random.normal(18.52, 0.05, (20, 5)) + random.normal(0, 0.015, (20, 1)), 3)
    x = subgroups.ravel()
    low, high, target = 18.3, 18.7, 18.5
    mean, overall = x.mean(), x.std(ddof=1)
    limits = {"lsl": str(low), "usl": str(high)}
    weight = 20 * 4
    pooled = math.sqrt(subgroups.var(axis=1, ddof=1).mean()) / c4(weight + 1)
    # the interval needs the degrees of freedom of the within-subgroup deviation, not n - 1
    for how, within, freedom in [
        ("pooled", pooled, weight),
        ("rbar", np.ptp(subgroups, axis=1).mean() / D2[5], 20 * D2[5] ** 2 / (2 * D3[5] ** 2)),
    ]:

        def index(sigma):
            return (high - low) / 6 / sigma, min(high - mean, mean - low) / 3 / sigma

        def outside(sigma):
            return 1e6 * (stats.norm.cdf(low, mean, sigma) + stats.norm.sf(high, mean, sigma))

        cpk = index(within)[1]
        error = stats.norm.ppf(0.975) * math.sqrt(1 / 900 + cpk**2 / 2 / freedom)
        cpm = (high - low) / 6 / math.sqrt(overall**2 + (mean - target) ** 2)
        screen(
            "capreport:" + how,
            {"Do": x},
            [
                ["^N / trung bình", [100, mean]],
                ["^σ trong nhóm", [within, overall]],
                ["^Cp / Cpk", index(within)],
                ["^Pp / Ppk", index(overall)],
                ["^Khoảng tin cậy", [cpk - error, cpk + error]],
                ["^Cpm", [cpm]],
                ["^PPM", [0, outside(within), outside(overall)]],
            ],
            source="ISO 22514-2 and Bissell (1990) for the interval; NumPy and SciPy",
            n="5",
            how=how,
            target=str(target),
            need="1.33",
            **limits,
        )
    cmk = min(high - mean, mean - low) / 3 / overall
    error = stats.norm.ppf(0.975) * math.sqrt(1 / 900 + cmk**2 / 2 / 99)
    screen(
        "cmk",
        {"Do": x},
        [
            ["^Cm$", [(high - low) / 6 / overall]],
            ["^Cmk", [cmk, cmk - error, cmk + error]],
            ["^Trung bình", [mean, overall]],
            ["^Ngoài giới hạn", [outside(overall)]],
        ],
        source="ISO 22514-3; NumPy and SciPy",
        need="1.67",
        **limits,
    )
    skewed = np.round(stats.gamma(3.2, scale=0.9).rvs(80, random_state=5) + 0.05, 3)
    top = 9.5
    fits = {
        "normal": stats.norm(skewed.mean(), skewed.std(ddof=1)),
        "lognormal": stats.lognorm(*stats.lognorm.fit(skewed, floc=0)),
        "weibull": likeliest(stats.weibull_min, skewed),
        "gamma": likeliest(stats.gamma, skewed),
        "exponential": stats.expon(0, skewed.mean()),
        "logistic": likeliest(stats.logistic, skewed),
        "loglogistic": likeliest(stats.fisk, skewed),
    }
    for model, law in fits.items():
        middle, far = law.ppf([0.5, stats.norm.cdf(3)])
        if model == "lognormal":
            # the application divides by n − 1 for the deviation of the logarithms, as most packages do
            logs = np.log(skewed)
            law = stats.lognorm(logs.std(ddof=1), 0, math.exp(logs.mean()))
            middle, far = law.ppf([0.5, stats.norm.cdf(3)])
        screen(
            "capsigma:" + model,
            {"Do": skewed},
            [["^Ppk \\(phương pháp", [(top - middle) / (far - middle)]], ["^Ngoài giới", [1e6 * law.sf(top)]]],
            source=f"ISO 22514-2, quantile method, {model}: scipy.stats",
            model=model,
            level="4",
            lsl="",
            usl=str(top),
        )
    best = optimize.minimize_scalar(
        lambda power: -stats.boxcox_llf(power, skewed), bounds=(-3, 3), method="bounded",
        options={"xatol": 1e-9},
    ).x
    power = round(best * 2) / 2
    changed = np.log(skewed) if power == 0 else skewed**power
    limit = math.log(top) if power == 0 else top**power
    screen(
        "boxcox",
        {"Do": skewed},
        [
            ["^λ dùng", [power, best]],
            ["^Pp / Ppk", [(limit - changed.mean()) / 3 / changed.std(ddof=1)]],
            ["^Cp / Cpk", [(limit - changed.mean()) / 3 / moving_sigma(changed)]],
            ["^PPM", [1e6 * stats.norm.sf(limit, changed.mean(), changed.std(ddof=1))]],
        ],
        source="Box and Cox (1964): scipy.stats.boxcox_llf",
        lsl="",
        usl=str(top),
    )
    # exact two-sided factor: the coverage is integrated over the place of the mean
    for n, cover, sure in [(40, 0.99, 0.95), (15, 0.95, 0.9)]:
        sample = np.round(random.normal(7, 0.3, n), 3)

        def confidence(k):
            def part(z):
                place = z / math.sqrt(n)
                reach = math.sqrt(stats.ncx2.ppf(cover, 1, place**2))
                return 2 * stats.norm.pdf(z) * stats.chi2.sf((n - 1) * reach**2 / k**2, n - 1)

            return integrate.quad(part, 0, 8, epsabs=1e-10)[0]

        k = optimize.brentq(lambda k: confidence(k) - sure, 1, 9, xtol=1e-10)
        center, deviation = sample.mean(), sample.std(ddof=1)
        screen(
            f"tolint:{n}",
            {"Do": sample},
            [
                ["^N / trung bình", [n, center, deviation]],
                ["^Hệ số k", [k]],
                ["^Khoảng dung sai", [center - k * deviation, center + k * deviation]],
            ],
            source="ISO 16269-6, exact factor by integration; SciPy",
            cover=str(round(cover * 100)),
            conf=str(round(sure * 100)),
        )


# The gauge study printed in the AIAG manual (MSA, 4th edition): 3 appraisers × 3 trials × 10 parts
AIAG = """0.29 -0.56 1.34 0.47 -0.80 0.02 0.59 -0.31 2.26 -1.36
0.41 -0.68 1.17 0.50 -0.92 -0.11 0.75 -0.20 1.99 -1.25
0.64 -0.58 1.27 0.64 -0.84 -0.21 0.66 -0.17 2.01 -1.31
0.08 -0.47 1.19 0.01 -0.56 -0.20 0.47 -0.63 1.80 -1.68
0.25 -1.22 0.94 1.03 -1.20 0.22 0.55 0.08 2.12 -1.62
0.07 -0.68 1.34 0.20 -1.28 0.06 0.83 -0.34 2.19 -1.50
0.04 -1.38 0.88 0.14 -1.46 -0.29 0.02 -0.46 1.77 -1.49
-0.11 -1.13 1.09 0.20 -1.07 -0.67 0.01 -0.56 1.45 -1.77
-0.15 -0.96 0.67 0.11 -1.45 -0.49 0.21 -0.49 1.87 -2.16"""


def aiag_table():
    values = np.array([row.split() for row in AIAG.split("\n")], float)
    table = pd.DataFrame(
        {
            "Nguoi": np.repeat(list("ABC"), 30),
            "Tam": np.tile([f"P{part + 1:02d}" for part in range(10)], 9),
            "Do": values.ravel(),
        }
    )
    squares = sm_anova.anova_lm(smf.ols("Do~C(Tam)*C(Nguoi)", table).fit())["sum_sq"].tolist()
    # the sums of squares printed in the manual
    assert np.allclose(squares, [88.3619, 3.1673, 0.3590, 2.7589], atol=6e-5), squares
    return table, squares


def measurement_systems(screen, random):
    reference, tolerance = 0.015, 0.03
    x = np.round(random.normal(0.01525, 0.0005, 50), 5)
    mean, spread = x.mean(), x.std(ddof=1)
    for width in (6, 4):
        cg = 0.2 * tolerance / width / spread
        cgk = (0.1 * tolerance - abs(mean - reference)) / (width / 2) / spread
        screen(
            f"gagetype1:{width}",
            {"Do": x},
            [
                ["^Cg$", [cg]],
                ["^Cgk", [cgk]],
                ["^Trung bình", [mean, spread]],
                ["^Kiểm định t", [stats.ttest_1samp(x, reference).pvalue]],
                ["^%Var", [20 / cg, 20 / cgk]],
            ],
            source="ISO 22514-7 and AIAG MSA, type 1 study; NumPy and SciPy",
            ref=str(reference),
            tol=str(tolerance),
            sv=str(width),
            k="20",
        )
    trials = np.round(random.normal(12, 0.01, (25, 1)) + random.normal(0, 0.0012, (25, 3)), 4)
    inside = trials.var(axis=1, ddof=1).mean()
    between = (3 * trials.mean(axis=1).var(ddof=1) - inside) / 3
    share = math.sqrt(inside / (inside + between))
    screen(
        "gagetype3",
        {"Lan1": trials[:, 0], "Lan2": trials[:, 1], "Lan3": trials[:, 2]},
        [
            ["^Độ lệch chuẩn lặp lại", [math.sqrt(inside)]],
            ["^Độ lệch chuẩn giữa", [math.sqrt(between)]],
            ["biến động nghiên cứu", [100 * share]],
            ["theo dung sai", [100 * 6 * math.sqrt(inside) / 0.05]],
            ["^Số nhóm", [math.floor(1.41 * math.sqrt(between / inside))]],
        ],
        source="AIAG MSA 4th ed., one-way random ANOVA; NumPy",
        a="0",
        b="1",
        c="2",
        tol="0.05",
        layout="wide",
    )
    table, squares = aiag_table()
    part, operator, cross, error = (s / f for s, f in zip(squares, (9, 2, 18, 60)))
    pooled = (squares[2] + squares[3]) / 78
    variances = {"repeat": pooled, "operator": (operator - pooled) / 30, "part": (part - pooled) / 9}
    gage = variances["repeat"] + variances["operator"]
    total = gage + variances["part"]
    # as printed in the manual: 0.19993, 0.22684, 0.30237, 1.04233 and 27.9 %
    assert np.allclose(
        [math.sqrt(v) for v in (pooled, variances["operator"], gage, variances["part"])],
        [0.19993, 0.22684, 0.30237, 1.04233],
        atol=6e-6,
    )
    screen(
        "gage:aiag",
        table,
        [["^Gage R&R tổng", [100 * math.sqrt(gage / total)]]],
        source="AIAG MSA 4th ed., printed example, ANOVA with pooled interaction",
        y="2",
        part="1",
        op="0",
    )
    pieces = random.normal(0, 2, 15)
    order = np.repeat(np.arange(15), 3)
    nested = pd.DataFrame(
        {
            "Nguoi": np.array(list("ABC"))[order // 5],
            "Tam": [f"L{i + 1}" for i in order],
            "Do": np.round(130 + pieces[order] + np.array([0, 3.5, -3])[order // 5] + random.normal(0, 0.5, 45), 2),
        }
    )
    one = sm_anova.anova_lm(smf.ols("Do~C(Nguoi)", nested).fit())
    two = sm_anova.anova_lm(smf.ols("Do~C(Tam)", nested).fit())
    ss = [one["sum_sq"].iloc[0], two["sum_sq"].iloc[0] - one["sum_sq"].iloc[0], two["sum_sq"].iloc[1]]
    ms = [s / f for s, f in zip(ss, (2, 12, 30))]
    parts = [max(0, (ms[0] - ms[1]) / 15), max(0, (ms[1] - ms[2]) / 3), ms[2]]
    gage, total = parts[0] + parts[2], sum(parts)

    def line(value):
        return [value, 100 * value / total, 100 * math.sqrt(value / total)]

    screen(
        "gagenested",
        nested,
        [
            ["^Người đo: bậc", [2, ss[0], ms[0]]],
            ["^Chi tiết \\(người đo\\)", [12, ss[1], ms[1]]],
            ["^Độ lặp lại: bậc", [30, ss[2], ms[2]]],
            ["^Gage R&R tổng", line(gage)],
            ["^Độ tái lập", line(parts[0])],
            ["^Giữa các", line(parts[1])],
            ["%dung sai", [100 * 6 * math.sqrt(gage) / 30]],
        ],
        source="AIAG MSA 4th ed., nested study; statsmodels anova_lm",
        y="2",
        o="0",
        p="1",
        tol="30",
    )
    master = np.repeat([2.0, 4, 6, 8, 10], 10)
    shown = np.round(master + 0.03 - 0.008 * master + random.normal(0, 0.012, 50), 3)
    bias = shown - master
    fit = sm.OLS(bias, sm.add_constant(master)).fit()
    screen(
        "linearity",
        {"Chuan": master, "Do": shown},
        [
            ["^Độ chệch trung bình", [bias.mean(), stats.ttest_1samp(bias, 0).pvalue]],
            *[
                [f"^Độ chệch tại {level:g} ", [bias[master == level].mean()]]
                for level in (2, 4, 6, 8, 10)
            ],
            ["^Độ dốc", [fit.params[1], fit.pvalues[1]]],
            ["^Hệ số chặn", [fit.params[0], fit.pvalues[0]]],
        ],
        source="AIAG MSA 4th ed., linearity and bias; statsmodels OLS",
        r="0",
        y="1",
        pv="",
    )
    truth = np.array(["OK", "NG"])[random.integers(0, 2, 30)]
    people = ["KTV-1", "KTV-2", "KTV-3"]
    answers = np.empty((3, 2, 30), object)
    for index in np.ndindex(3, 2, 30):
        right = random.random() > 0.11
        answers[index] = truth[index[2]] if right else ("NG" if truth[index[2]] == "OK" else "OK")
    records = [
        (people[a], f"M{i:02d}", answers[a, t, i], truth[i])
        for a, t, i in itertools.product(range(3), range(2), range(30))
    ]
    counts = np.stack([(answers == level).sum(axis=(0, 1)) for level in ("OK", "NG")], axis=1)
    rows = [["^Fleiss kappa", [inter_rater.fleiss_kappa(counts)]]]
    for a, person in enumerate(people):
        same = int((answers[a, 0] == answers[a, 1]).sum())
        interval = proportion.proportion_confint(same, 30, method="beta")
        rows.append([f"^{person}: tự nhất quán", [same, 100 * same / 30, *(100 * v for v in interval)]])
        both = int(((answers[a, 0] == truth) & (answers[a, 1] == truth)).sum())
        interval = proportion.proportion_confint(both, 30, method="beta")
        rows.append([f"^{person}: khớp chuẩn", [both, 100 * both / 30, *(100 * v for v in interval)]])
    screen(
        "agreement",
        pd.DataFrame(records, columns=["Nguoi", "Mau", "KetQua", "Chuan"]),
        rows,
        source="AIAG MSA 4th ed., attribute agreement; statsmodels fleiss_kappa, proportion_confint",
        a="0",
        s="1",
        r="2",
        k="3",
    )


def sampling(screen, random):
    def plan(good, bad, alpha, beta, accept):
        """The smallest sample, and its acceptance number, that holds both risks."""
        for n in range(1, 3000):
            for c in range(0, n):
                if accept(c, n, bad) > beta:
                    break
                if accept(c, n, good) >= 1 - alpha:
                    return n, c

    some = {"Do": [1, 2, 3]}
    source = "ISO 2859-1 annex and Montgomery, two-point plan; scipy.stats"
    for name, good, bad, alpha, beta, lot in [
        ("1", 0.01, 0.065, 0.05, 0.10, None),
        ("2", 0.004, 0.02, 0.05, 0.05, None),
        ("lot", 0.01, 0.08, 0.05, 0.10, 400),
    ]:

        def accept(c, n, share):
            if lot:
                return stats.hypergeom.cdf(c, lot, round(lot * share), n)
            return stats.binom.cdf(c, n, share)

        n, c = plan(good, bad, alpha, beta, accept)
        rows = [
            ["^Cỡ mẫu", [n]],
            ["^Số chấp nhận", [c]],
            ["ở mức AQL", [100 * accept(c, n, good)]],
            ["ở mức RQL", [100 * accept(c, n, bad)]],
        ]
        if not lot:
            worst = optimize.minimize_scalar(
                lambda share: -share * accept(c, n, share), bounds=(1e-6, 0.5), method="bounded",
                options={"xatol": 1e-10},
            )
            rows.append(["^AOQL", [-100 * worst.fun, 100 * worst.x]])
        screen(
            "aql:" + name,
            some,
            rows,
            source=source,
            aql=f"{good * 100:g}",
            rql=f"{bad * 100:g}",
            alpha=f"{alpha * 100:g}",
            beta=f"{beta * 100:g}",
            lot=str(lot or ""),
        )
    (k1, n1), (k2, n2) = (46, 1200), (21, 1150)
    first, second = k1 / n1, k2 / n2
    # the variance is not pooled, the usual default of statistical packages
    test = proportion.test_proportions_2indep(k1, n1, k2, n2, method="wald", correction=False)
    low, high = proportion.confint_proportions_2indep(k1, n1, k2, n2, method="newcomb")
    exact = stats.fisher_exact([[k1, n1 - k1], [k2, n2 - k2]]).pvalue
    screen(
        "prop",
        some,
        [
            ["^Tỉ lệ 1", [first, second]],
            ["^Chênh lệch", [first - second, low, high]],
            ["^Z / p", [test.statistic, test.pvalue]],
            ["^p chính xác", [exact]],
        ],
        source="two proportions: statsmodels test_proportions_2indep (wald), confint_proportions_2indep (newcomb), scipy fisher_exact",
        k1=str(k1),
        n1=str(n1),
        k2=str(k2),
        n2=str(n2),
        conf="95",
    )
    for effect, wanted in [(1, 0.9), (0.6, 0.8)]:
        n = 2
        while TTestIndPower().power(effect, n, 0.05) < wanted:
            n += 1
        screen(
            f"power:{effect}",
            some,
            [["^Cỡ mẫu", [n]], ["^Lực kiểm", [TTestIndPower().power(effect, n, 0.05)]]],
            source="two-sample t test, non-central t: statsmodels TTestIndPower",
            kind="t2",
            diff=str(effect),
            sd="1",
            power=str(wanted),
            alpha="0.05",
        )
    x = np.round(random.normal(18.5, 0.06, 40), 3)
    square = 39 * x.var(ddof=1) / 0.05**2
    lower, upper = stats.chi2.cdf(square, 39), stats.chi2.sf(square, 39)
    for option, p in [("two", 2 * min(lower, upper)), ("less", lower), ("greater", upper)]:
        rows = [
            ["^N / độ lệch", [40, x.std(ddof=1)]],
            ["^Khi bình", [square, 39]],
            ["^Giá trị p", [p]],
        ]
        screen("var1:" + option, {"Do": x}, rows, source="chi-square test: scipy.stats.chi2", s0="0.05", alt=option)


def small_tools(screen, random):
    some = {"Do": [1, 2, 3]}
    laws = {
        "binomial": (stats.binom(20, 0.1), {"a": "20", "b": "0.1", "x": "3", "q": "0.9"}),
        "poisson": (stats.poisson(4), {"a": "4", "b": "1", "x": "6", "q": "0.95"}),
        "exponential": (stats.expon(scale=2), {"a": "2", "b": "1", "x": "3", "q": "0.5"}),
        "normal": (stats.norm(10, 2), {"a": "10", "b": "2", "x": "13", "q": "0.975"}),
    }
    for name, (law, inputs) in laws.items():
        x, discrete = float(inputs["x"]), hasattr(law.dist, "pmf")
        rows = [["^P\\(X ≤", [law.cdf(x)]], ["^P\\(X [>≥]", [law.sf(x - 1) if discrete else law.sf(x)]]]
        if discrete:
            rows.append(["^P\\(X =", [law.pmf(x)]])
        rows.append(["^x nhỏ nhất", [law.ppf(float(inputs["q"]))]])
        screen("probcalc:" + name, some, rows, source="scipy.stats", dist=name, **inputs)

    def two_shares(one, two, n, alpha):
        """Pooled variance under the hypothesis, separate variances under the alternative; both tails."""
        common = (one + two) / 2
        null = math.sqrt(2 * common * (1 - common) / n)
        real = math.sqrt((one * (1 - one) + two * (1 - two)) / n)
        limit = stats.norm.ppf(1 - alpha / 2) * null
        law = stats.norm(abs(one - two), real)
        return law.sf(limit) + law.cdf(-limit)

    for one, two, wanted in [(0.1, 0.05, 0.8), (0.3, 0.45, 0.9)]:
        n = next(n for n in range(2, 10000) if two_shares(one, two, n, 0.05) >= wanted)
        screen(
            f"power:{one}-{two}",
            some,
            [["^Cỡ mẫu", [n]], ["^Lực kiểm", [two_shares(one, two, n, 0.05)]]],
            source="Fleiss, normal approximation for two proportions; scipy.stats.norm",
            kind="p2",
            diff=str(one),
            sd=str(two),
            power=str(wanted),
            alpha="0.05",
        )
    n = next(n for n in range(2, 10000) if TTestPower().power(0.4, n, 0.05) >= 0.9)
    screen(
        "power:one sample",
        some,
        [["^Cỡ mẫu", [n]], ["^Lực kiểm", [TTestPower().power(0.4, n, 0.05)]]],
        source="one-sample t test, non-central t: statsmodels TTestPower",
        kind="t1",
        diff="0.4",
        sd="1",
        power="0.9",
        alpha="0.05",
    )

    n, mean, sd, target = 18, 250.42, 1.18, 249.8
    low, high = stats.t.interval(0.95, n - 1, mean, sd / math.sqrt(n))
    t = (mean - target) / (sd / math.sqrt(n))
    screen(
        "sumtest:1",
        {"Nhom": ["A"], "n": [n], "TB": [mean], "SD": [sd]},
        [["^t / ", [t, n - 1, 2 * stats.t.sf(abs(t), n - 1)]], ["^Trung bình", [mean, low, high]]],
        source="one-sample t test from n, mean and deviation: scipy.stats.t",
        g="0",
        n="1",
        m="2",
        s="3",
        mu=str(target),
        conf="95",
    )

    p0, p1, alpha, beta = 0.01, 0.1, 0.05, 0.1
    unit = math.log(p1 * (1 - p0) / (p0 * (1 - p1)))
    slope = math.log((1 - p0) / (1 - p1)) / unit
    accept, reject = math.log((1 - alpha) / beta) / unit, math.log((1 - beta) / alpha) / unit
    screen(
        "sprtplan",
        some,
        [
            ["^Chấp nhận nếu", [-accept, slope]],
            ["^Loại nếu", [reject, slope]],
            ["^Sớm nhất", [math.ceil(accept / slope)]],
        ],
        source="Wald, sequential probability ratio test for a proportion",
        r0="99",
        r1="90",
        a="5",
        b="10",
        seq="",
    )

    square = list(itertools.product([180, 200], [4, 6])) * 2 + [(190, 5)] * 4
    runs = pd.DataFrame(square, columns=["Nhiet", "Ap"])
    runs["Y"] = np.round(40 + 0.1 * runs["Nhiet"] + runs["Ap"] + random.normal(0, 0.7, 12), 2)
    coded = runs.assign(A=(runs["Nhiet"] - 190) / 10, B=runs["Ap"] - 5, tam=(runs["Nhiet"] == 190) * 1)
    fit = smf.ols("Y~A*B+tam", coded).fit()
    screen(
        "doe:center",
        runs,
        [
            [f"^{name.replace(':', '')}: hiệu", [2 * fit.params[name], fit.params[name], fit.pvalues[name]]]
            for name in ("A", "B", "A:B")
        ]
        + [["^Điểm tâm", [fit.params["tam"], fit.bse["tam"], fit.pvalues["tam"]]]],
        source="two-level factorial with center points: statsmodels OLS",
        y="2",
        a="0",
        b="1",
        c="-1",
        d="-1",
        e="-1",
        f="-1",
        g="-1",
    )

    u = np.array([0.4, 0.6 / 2, 0.5 / math.sqrt(3)])
    weight, freedom = np.array([1, 1, 2]), np.array([9, 60, 12])
    part = u * weight
    combined = math.sqrt((part**2).sum())
    effective = combined**4 / (part**4 / freedom).sum()
    k = stats.t.ppf(0.975, effective)
    screen(
        "gumbudget",
        {
            "Ten": ["Lap", "Chuan", "Vach"],
            "U": [0.4, 0.6, 0.5],
            "Chia": ["1", "2", "1.7320508075688772"],
            "He so": weight,
            "Tu do": freedom,
        },
        [
            ["^Độ không đảm bảo mở rộng", [k * combined]],
            ["^Độ không đảm bảo chuẩn", [combined]],
            ["^Bậc tự do", [effective]],
            ["^Lap:", [u[0], part[0], 100 * part[0] ** 2 / combined**2]],
            ["^Vach:", [u[2], part[2], 100 * part[2] ** 2 / combined**2]],
        ],
        source="JCGM 100 (GUM), Welch-Satterthwaite; scipy.stats.t",
        name="0",
        u="1",
        d="2",
        c="3",
        df="4",
        mode="abs",
        y="",
        k="t95",
    )


def range_factors(screen, random):
    """Every printed factor d2 and d3 once: a range chart for each size of a subgroup."""
    for n in range(2, 11):
        if n == 5:
            continue
        groups = np.round(random.normal(50, 1, (20, n)), 2)
        mean, span = groups.mean(), np.ptp(groups, axis=1).mean()
        sigma = span / D2[n]
        half, share = 3 * sigma / math.sqrt(n), 3 * D3[n] / D2[n]
        screen(
            f"xbar:n{n}",
            {"Nhom": np.repeat(np.arange(20) + 1, n), "Do": groups.ravel()},
            [
                ["^Xbar", [mean, mean + half, mean - half]],
                ["^R:", [span, span * (1 + share), span * max(0, 1 - share)]],
                ["^σ trong nhóm", [sigma]],
            ],
            source=f"ISO 7870-2 and ASTM E2587, subgroups of {n}; NumPy",
            c="1",
            n=str(n),
            spread="R",
        )


def response_surface(screen, random):
    """One maximum, one minimum and one saddle point; the interaction decides the last two."""
    points = list(itertools.product([-1, 1], repeat=2)) + [(-1.4, 0), (1.4, 0), (0, -1.4), (0, 1.4)] + [(0, 0)] * 5
    for kind, squares, cross in [
        ("cực đại", (-3, -2), 1),
        ("cực tiểu", (2, 3), -1.5),
        ("điểm yên ngựa", (1, 1.5), 6),
    ]:
        runs = pd.DataFrame(points, columns=["a", "b"])
        runs["Nhiet"], runs["Ap"] = 200 + 10 * runs["a"], 5 + runs["b"]
        runs["Y"] = np.round(
            50
            + 1.2 * runs["a"]
            - 0.8 * runs["b"]
            + squares[0] * runs["a"] ** 2
            + squares[1] * runs["b"] ** 2
            + cross * runs["a"] * runs["b"]
            + random.normal(0, 0.3, len(runs)),
            2,
        )
        # the chart codes the smallest and the largest value as -1 and +1
        coded = pd.DataFrame({"A": runs["a"] / 1.4, "B": runs["b"] / 1.4, "Y": runs["Y"]})
        fit = smf.ols("Y ~ A + B + I(A**2) + I(B**2) + A:B", coded).fit()
        linear = np.array([fit.params["A"], fit.params["B"]])
        half = fit.params["A:B"] / 2
        matrix = np.array([[fit.params["I(A ** 2)"], half], [half, fit.params["I(B ** 2)"]]])
        point = -0.5 * np.linalg.solve(matrix, linear)
        curves = np.linalg.eigvalsh(matrix)
        found = "cực đại" if curves.max() < 0 else "cực tiểu" if curves.min() > 0 else "điểm yên ngựa"
        assert found == kind
        level = fit.params["Intercept"] + linear @ point / 2
        screen(
            "rsm:" + {"cực đại": "maximum", "cực tiểu": "minimum"}.get(kind, "saddle"),
            runs[["Nhiet", "Ap", "Y"]],
            [
                ["^Hằng số", [fit.params["Intercept"], fit.pvalues["Intercept"]]],
                ["^Nhiet: hệ", [fit.params["A"], fit.pvalues["A"]]],
                ["^Ap²", [fit.params["I(B ** 2)"], fit.pvalues["I(B ** 2)"]]],
                ["^Nhiet × Ap", [fit.params["A:B"], fit.pvalues["A:B"]]],
                ["^S / ", [math.sqrt(fit.mse_resid), 100 * fit.rsquared, 100 * fit.rsquared_adj]],
                ["^Điểm dừng", [200 + 14 * point[0], 5 + 1.4 * point[1], level, kind]],
            ],
            source="second-order model: statsmodels OLS; stationary point: numpy.linalg",
            y="2",
            a="0",
            b="1",
            c="-1",
            d="-1",
        )


def models(screen, random):
    one = np.round(random.normal(10, 0.5, 18), 3)
    two = np.round(random.normal(10.35, 0.8, 22), 3)
    table = {"Nhom": ["A"] * 18 + ["B"] * 22, "Do": np.r_[one, two]}
    for equal, side in itertools.product((False, True), ("two", "less", "greater")):
        name = "two-sided" if side == "two" else side
        test = stats.ttest_ind(one, two, equal_var=equal, alternative=name)
        kind = "pooled" if equal else "welch"
        screen(
            f"ttest2:{kind}-{side}",
            table,
            [["^T / ", [test.statistic, test.df, test.pvalue]]],
            var=kind,
            alt=side,
            shape="stacked",
        )
    a = np.round(random.normal(0, 1, 35), 2)
    b = np.round(0.5 * a + random.normal(0, 1, 35), 2)
    test = stats.spearmanr(a, b)
    screen("corr:spearman", {"A": a, "B": b}, [["^r, p", [test.statistic, test.pvalue]]], method="spearman")
    heat = np.round(np.linspace(230, 265, 90), 1)
    bad = (random.random(90) < 1 / (1 + np.exp(0.35 * (heat - 247)))).astype(int)
    fit = sm.Logit(bad, sm.add_constant(heat)).fit(disp=0, tol=1e-12)
    low, high = np.exp(fit.conf_int()[1])
    screen(
        "logistic",
        {"Nhiet": heat, "KetQua": np.where(bad, "NG", "OK")},
        [
            ["^Constant", [fit.params[0], fit.bse[0], fit.tvalues[0]]],
            ["^Nhiet", [fit.params[1], fit.bse[1], fit.tvalues[1], math.exp(fit.params[1]), low, high]],
            ["^R² theo", [100 * fit.prsquared, fit.aic]],
        ],
        source="logistic regression: statsmodels Logit",
        y="1",
        a="0",
        b="-1",
        c="-1",
        d="-1",
        event="NG",
    )
    before = np.round(random.normal(50, 8, 36), 1)
    method = np.repeat(["M1", "M2", "M3"], 12)
    after = np.round(20 + 0.65 * before + (method == "M2") * 3.2 + random.normal(0, 3, 36), 1)
    table = pd.DataFrame({"Cach": method, "Truoc": before, "Sau": after})
    fit = smf.ols("Sau~C(Cach)+Truoc", table).fit()
    tests = sm_anova.anova_lm(fit, typ=2)
    screen(
        "ancova",
        table,
        [
            ["^Cach", [2, *tests.loc["C(Cach)", ["sum_sq", "F", "PR(>F)"]]]],
            ["^Truoc", [1, *tests.loc["Truoc", ["sum_sq", "F"]]]],
            ["^Sai số", [32, tests.loc["Residual", "sum_sq"]]],
            ["^Độ dốc chung", [fit.params["Truoc"], 100 * fit.rsquared]],
        ],
        source="analysis of covariance: statsmodels anova_lm, type II",
        y="2",
        g="0",
        x="1",
    )
    people, times = 9, ["T1", "T2", "T3", "T4"]
    values = random.normal(48, 3, (people, 1)) + np.array([0, 0.6, 1.5, 2.2]) + random.normal(0, 1, (people, 4))
    table = pd.DataFrame(
        {
            "Nguoi": np.repeat([f"CN{i + 1}" for i in range(people)], 4),
            "Luc": times * people,
            "Do": np.round(values, 2).ravel(),
        }
    )
    row = sm_anova.AnovaRM(table, "Do", "Nguoi", within=["Luc"]).fit().anova_table.iloc[0]
    wide = np.round(values, 2)
    centered = np.cov(wide.T)
    centered = centered - centered.mean(0) - centered.mean(1)[:, None] + centered.mean()
    gg = np.trace(centered) ** 2 / 3 / (centered**2).sum()
    hf = min(1, (people * 3 * gg - 2) / 3 / (people - 1 - 3 * gg))
    screen(
        "rmanova",
        table,
        [["^Luc \\(", [3, row["F Value"], row["Pr > F"]]], ["^ε", [gg, hf]]],
        source="repeated measures: statsmodels AnovaRM; Greenhouse-Geisser (1959), Huynh-Feldt (1976)",
        s="0",
        t="1",
        y="2",
        g="-1",
        shape="long",
    )


def comparisons(screen, random):
    one = np.round(random.normal(4.2, 1.2, 14), 1)
    two = np.round(random.normal(5.4, 1.5, 17), 1)
    table = {"Nhom": ["A"] * 14 + ["B"] * 17, "Do": np.r_[one, two]}
    test = stats.mannwhitneyu(one, two, method="asymptotic", use_continuity=True)
    screen(
        "nonpar:2",
        table,
        [["^Mann-Whitney", [test.statistic + 14 * 15 / 2, test.pvalue]]],
        source="Mann-Whitney with ties and continuity: scipy.stats.mannwhitneyu",
        y="1",
        g="0",
    )
    before = np.round(random.normal(1, 0.3, 24), 2)
    after = np.round(before - random.normal(0.1, 0.25, 24), 2)
    change = np.round(before - after, 10)
    change = change[change != 0]
    test = stats.wilcoxon(change, correction=True, method="asymptotic")
    positive = stats.rankdata(np.abs(change))[change > 0].sum()
    screen(
        "wilcoxon",
        {"Truoc": before, "Sau": after},
        [["^N dùng", [len(change), np.median(change)]], ["^Tổng hạng", [positive, test.pvalue]]],
        source="signed-rank test with continuity: scipy.stats.wilcoxon",
        a="0",
        b="1",
        mu="0",
    )
    for events, size, target in [(9, 120, 0.05), (2, 40, 0.2)]:
        # Blaker (2000): the smaller tail, and as much of the other tail as does not exceed it
        law = stats.binom(size, target)
        upper, lower = law.sf(events - 1), law.cdf(events)
        tail = min(upper, lower)
        other = [law.cdf(k) for k in range(size)] if upper < lower else [law.sf(k) for k in range(size)]
        p = min(1, tail + max([v for v in other if v <= tail * (1 + 1e-9)], default=0))
        screen(
            f"prop:one-{events}",
            {"Do": [1, 2, 3]},
            [["^Tỉ lệ mẫu", [events / size]], ["^p chính xác", [p]]],
            source="exact binomial test of Blaker (2000): scipy.stats.binom",
            k1=str(events),
            n1=str(size),
            k2="",
            n2="",
            p0=str(target),
        )
    sizes, means, spreads = [12, 15], [5.1, 5.9], [0.7, 1.3]
    summary = pd.DataFrame({"Nhom": ["A", "B"], "n": sizes, "TB": means, "SD": spreads})
    welch = stats.ttest_ind_from_stats(means[0], spreads[0], 12, means[1], spreads[1], 15, equal_var=False)
    part = [s**2 / n for s, n in zip(spreads, sizes)]
    freedom = sum(part) ** 2 / (part[0] ** 2 / 11 + part[1] ** 2 / 14)
    equal = stats.ttest_ind_from_stats(means[0], spreads[0], 12, means[1], spreads[1], 15)
    screen(
        "sumtest:2",
        summary,
        [
            ["^t gộp", [equal.statistic, 25, equal.pvalue]],
            ["^t Welch", [welch.statistic, freedom, welch.pvalue]],
        ],
        source="t tests from summary data: scipy.stats.ttest_ind_from_stats",
        g="0",
        n="1",
        m="2",
        s="3",
    )
    lots, heats, glues = 4, ["170", "190", "210"], ["K1", "K2", "K3"]
    index = pd.MultiIndex.from_product([[f"Lo {i}" for i in range(lots)], heats, glues])
    plots = index.to_frame(index=False, name=["Lo", "Nhiet", "Keo"])
    plots["Luc"] = np.round(
        30
        + plots["Lo"].map(dict(zip(plots["Lo"].unique(), random.normal(0, 1, lots))))
        + plots["Nhiet"].map({"170": 0, "190": 2.2, "210": 3.1})
        + plots["Keo"].map({"K1": 0, "K2": -1.5, "K3": 0.9})
        + np.repeat(random.normal(0, 0.7, lots * 3), 3)
        + random.normal(0, 0.4, lots * 9),
        2,
    )
    for plan, error in [("rcb", "C(Lo):C(Nhiet)"), ("crd", "C(Nhiet):C(Lo)")]:
        block = "C(Lo)+" if plan == "rcb" else ""
        full = sm_anova.anova_lm(smf.ols(f"Luc~{block}C(Nhiet)+{error}+C(Keo)+C(Nhiet):C(Keo)", plots).fit())
        ss = full["sum_sq"]
        whole = [name for name in full.index if "Lo" in name and "Nhiet" in name][0]
        df_a = 6 if plan == "rcb" else 9
        ms_a, ms_b = ss[whole] / df_a, ss["Residual"] / 18
        f = [ss["C(Nhiet)"] / 2 / ms_a, ss["C(Keo)"] / 2 / ms_b, ss["C(Nhiet):C(Keo)"] / 4 / ms_b]
        within = math.sqrt(2 * ms_b / lots)
        sed = [math.sqrt(2 * ms_a / 12), math.sqrt(2 * ms_b / 12)]
        rows = [
            ["^Nhiet \\(ô chính", [2, ss["C(Nhiet)"], f[0], stats.f.sf(f[0], 2, df_a)]],
            ["^Sai số a", [df_a, ss[whole], ms_a]],
            ["^Keo \\(ô phụ", [2, ss["C(Keo)"], f[1]]],
            ["^Nhiet × Keo", [4, ss["C(Nhiet):C(Keo)"], f[2], stats.f.sf(f[2], 4, 18)]],
            ["^Sai số b", [18, ss["Residual"], ms_b]],
            ["^Nhiet: sai số chuẩn", [sed[0], sed[0] * stats.t.ppf(0.975, df_a)]],
            ["^Keo: sai số chuẩn", [sed[1], sed[1] * stats.t.ppf(0.975, 18)]],
            ["^Keo trong cùng", [within, within * stats.t.ppf(0.975, 18)]],
        ]
        source = "split-plot ANOVA, Gomez and Gomez (1984): statsmodels anova_lm"
        screen("splitplot:" + plan, plots, rows, source=source, y="3", k="0", a="1", b="2", plan=plan)
    glm = pd.DataFrame(
        {"May": np.tile(["M1", "M2", "M3"], 12), "Ca": np.repeat(["S", "C"], 18), "Do": random.normal(20, 1, 36)}
    )
    glm["Do"] = np.round(glm["Do"] + glm["May"].map({"M1": 0, "M2": 1.4, "M3": 0.3}), 2)
    glm = glm.drop([3, 11, 20, 21, 30])
    tests = sm_anova.anova_lm(smf.ols("Do~C(May,Sum)*C(Ca,Sum)", glm).fit(), typ=3)
    names = {"^May:": "C(May, Sum)", "^Ca:": "C(Ca, Sum)", "^May × Ca": "C(May, Sum):C(Ca, Sum)"}
    screen(
        "glm",
        glm,
        [[label, [*tests.loc[name, ["df", "sum_sq", "F", "PR(>F)"]]]] for label, name in names.items()],
        source="unbalanced ANOVA, adjusted sums of squares: statsmodels anova_lm, type III",
        y="2",
        a="0",
        b="1",
        c="-1",
        i="yes",
    )
    runs = pd.DataFrame(itertools.product([180, 200], [4, 6], [10, 20], range(3)), columns=["A", "B", "C", "Lan"])
    runs["Y"] = np.round(35 + 0.1 * runs["A"] + 1.1 * runs["B"] + random.normal(0, 0.8, 24), 2)
    coded = runs.assign(**{name: np.sign(runs[name] - runs[name].mean()) for name in "ABC"})
    fit = smf.ols("Y~A*B*C", coded).fit()
    screen(
        "doe",
        runs,
        [
            [f"^{name.replace(':', '')}: hiệu", [2 * fit.params[name], fit.params[name], fit.pvalues[name]]]
            for name in fit.params.index[1:]
        ]
        + [["^R²", [100 * fit.rsquared]]],
        source="two-level factorial: statsmodels OLS",
        y="4",
        a="0",
        b="1",
        c="2",
        d="-1",
        e="-1",
        f="-1",
        g="-1",
    )
    levels = pd.DataFrame(
        {"Me": np.repeat([f"Me{i}" for i in range(5)], 9), "Mau": np.repeat([f"M{i}" for i in range(15)], 3)}
    )
    levels["Do"] = np.round(
        60 + np.repeat(random.normal(0, 2, 5), 9) + np.repeat(random.normal(0, 0.8, 15), 3) + random.normal(0, 0.4, 45),
        2,
    )
    outer = sm_anova.anova_lm(smf.ols("Do~C(Me)", levels).fit())["sum_sq"].iloc[0]
    inner = sm_anova.anova_lm(smf.ols("Do~C(Mau)", levels).fit())["sum_sq"]
    ss = [outer, inner.iloc[0] - outer, inner.iloc[1]]
    ms = [s / f for s, f in zip(ss, (4, 10, 30))]
    screen(
        "nestedanova",
        levels,
        [
            ["^Me: bậc", [4, ss[0], ms[0], ms[0] / ms[1], stats.f.sf(ms[0] / ms[1], 4, 10)]],
            ["^Mau \\(Me\\): bậc", [10, ss[1], ms[1], ms[1] / ms[2], stats.f.sf(ms[1] / ms[2], 10, 30)]],
            ["^Sai số: bậc", [30, ss[2], ms[2]]],
            ["^Me: thành phần", [max(0, (ms[0] - ms[1]) / 9)]],
            ["^Mau \\(Me\\): thành phần", [max(0, (ms[1] - ms[2]) / 3)]],
        ],
        source="nested random model, Montgomery: statsmodels anova_lm",
        y="2",
        a="0",
        b="1",
    )
    seen, shares = np.array([18, 21, 44, 17]), np.array([1, 1, 1.5, 1])
    test = stats.chisquare(seen, shares / shares.sum() * seen.sum())
    screen(
        "gof",
        {"Khoang": list("ABCD"), "Loi": seen, "TiLe": shares},
        [["^Khi bình", [test.statistic, 3]], ["^Giá trị p", [test.pvalue]]],
        source="chi-square goodness of fit: scipy.stats.chisquare",
        o="1",
        e="2",
    )


def add_quality_screens(screen):
    check_factors()
    random = np.random.default_rng(20270102)
    for part in (control_charts, capability, measurement_systems, sampling, models, comparisons, small_tools, range_factors, response_surface):
        part(screen, random)
