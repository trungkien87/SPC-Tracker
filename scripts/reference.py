"""Reference values for tests/run.js, calculated by SciPy and statsmodels and not by this application.

    pip install scipy statsmodels
    python scripts/reference.py

Writes tests/reference.json. The data of the screens are made here with a fixed seed; "regress" is the Longley
data set of the NIST Statistical Reference Datasets, which is known to be hard to calculate.
"""

import itertools
import json
import math
import pathlib

import numpy as np
import pandas as pd
import scipy
import statsmodels
import statsmodels.api as sm
import statsmodels.formula.api as smf
from scipy import optimize, special, stats

functions = []


def add(name, arguments, value):
    functions.append([name, arguments, float(value)])


for z in [-8, -6, -4.5, -3, -2.2, -1, -0.3, 0, 0.5, 1.96, 3, 4.5, 6]:
    add("Spc.normCdf", [z], stats.norm.cdf(z))
    add("Dist.Phi", [z], stats.norm.cdf(z))
for p in [1e-12, 1e-9, 1e-6, 0.001, 0.02, 0.025, 0.1, 0.5, 0.7, 0.975, 0.98, 0.999]:
    add("Spc.normInv", [p], stats.norm.ppf(p))
for n in [2, 3, 5, 10, 25, 100, 1000]:
    ratio = special.gammaln(n / 2) - special.gammaln((n - 1) / 2)
    add("Spc.c4", [n], math.sqrt(2 / (n - 1)) * math.exp(ratio))
for a in [0.1, 0.5, 1, 3.3, 10, 150, 12000]:
    add("Dist.lgam", [a], special.gammaln(a))
for a, share in itertools.product([0.5, 1, 4.5, 30, 400, 20000], [0.3, 0.8, 1, 1.2, 2]):
    add("Dist.gammaP", [a, a * share], special.gammainc(a, a * share))
for a, b, x in itertools.product([0.5, 2, 15, 200], [0.5, 3, 40], [0.01, 0.2, 0.5, 0.9]):
    add("Dist.betaI", [a, b, x], special.betainc(a, b, x))
for k, x in itertools.product([1, 4, 20, 100], [0.5, 3.84, 20, 90]):
    add("Spc.chiSqTail", [x, k], stats.chi2.sf(x, k))

for q, k, v in itertools.product([1, 3.5, 6], [2, 3, 5, 10], [10, 57, 300]):
    add("Extra.stats.ptukey", [q, k, v], stats.studentized_range.cdf(q, k, v))

DISTRIBUTIONS = {
    "normal": ([10, 2], lambda m, s: stats.norm(m, s), [4, 10, 13.7]),
    "lognormal": ([0.5, 0.4], lambda m, s: stats.lognorm(s, scale=math.exp(m)), [0.5, 1.6, 4]),
    "weibull": ([3, 1.7], lambda a, b: stats.weibull_min(b, scale=a), [0.2, 2.5, 7]),
    "gamma": ([2.5, 1.3], lambda a, b: stats.gamma(a, scale=b), [0.3, 3, 9]),
    "beta": ([2.5, 1.3], lambda a, b: stats.beta(a, b), [0.1, 0.6, 0.95]),
    "rayleigh": ([2.0], lambda b: stats.rayleigh(scale=b), [0.3, 2, 6]),
    "logistic": ([10, 2], lambda m, s: stats.logistic(m, s), [2, 10, 17]),
    "gev": ([0.2, 2, 10], lambda k, s, m: stats.genextreme(-k, m, s), [7, 11, 25]),
    "gp": ([0.2, 2, 1], lambda k, s, t: stats.genpareto(k, t, s), [1.5, 3, 15]),
    "halfnormal": ([0, 2], lambda m, s: stats.halfnorm(m, s), [0.3, 2, 6]),
    "burr": ([2, 3, 1.5], lambda a, c, k: stats.burr12(c, k, scale=a), [0.5, 2, 6]),
    "nakagami": ([1.5, 4], lambda m, o: stats.nakagami(m, scale=math.sqrt(o)), [0.3, 2, 4]),
    "tls": ([10, 2, 5], lambda m, s, n: stats.t(n, m, s), [4, 10, 17]),
    "chi2": ([4], stats.chi2, [0.5, 4, 15]),
    "t": ([5], stats.t, [-4, 0.5, 2.5]),
    "f": ([5, 10], stats.f, [0.3, 1, 4]),
    "ncx2": ([4, 3], stats.ncx2, [1, 7, 18]),
    "ncf": ([5, 10, 3], stats.ncf, [0.4, 1.8, 6]),
    "nct": ([8, 1.5], stats.nct, [-0.5, 1.5, 5]),
    "binomial": ([20, 0.3], stats.binom, [2, 6, 12]),
    "poisson": ([4.2], stats.poisson, [1, 4, 10]),
    "nbin": ([3, 0.4], stats.nbinom, [1, 5, 12]),
}
for name, (parameters, make, points) in DISTRIBUTIONS.items():
    law = make(*parameters)
    discrete = name in ("binomial", "poisson", "nbin")
    for x in points:
        add("pdf:" + name, [x, *parameters], law.pmf(x) if discrete else law.pdf(x))
        add("cdf:" + name, [x, *parameters], law.cdf(x))
    if not discrete:
        for p in [0.00135, 0.05, 0.5, 0.99]:
            add("quantile:" + name, [p, parameters], law.ppf(p))

for name, (parameters, make, points) in {
    "exponential": ([3], lambda m: stats.expon(0, m), [0.2, 3, 11]),
    "uniform": ([2, 7], lambda a, b: stats.uniform(a, b - a), [1, 3, 6.5]),
    "loguniform": ([1, 10], stats.loguniform, [1.5, 4, 9]),
    "loglogistic": ([0.4, 0.5], lambda m, s: stats.fisk(1 / s, scale=math.exp(m)), [0.3, 1.6, 9]),
    "ev": ([2, 1.5], lambda m, s: stats.gumbel_l(m, s), [-4, 2, 4]),
    "invgauss": ([2, 3], lambda m, k: stats.invgauss(m / k, scale=k), [0.4, 2, 7]),
    "bs": ([2, 0.6], lambda b, g: stats.fatiguelife(g, scale=b), [0.6, 2, 6]),
    "rician": ([3, 1.5], lambda a, s: stats.rice(a / s, scale=s), [0.7, 3, 7]),
    "triangular": ([1, 4, 9], lambda a, b, c: stats.triang((b - a) / (c - a), a, c - a), [2, 4, 8]),
    "exp2": ([3, 1], lambda m, t: stats.expon(t, m), [1.2, 3, 11]),
    "gamma3": ([2, 1.5, 1], lambda a, b, t: stats.gamma(a, t, b), [1.3, 4, 11]),
    "weibull3": ([3, 2, 1], lambda a, b, t: stats.weibull_min(b, t, a), [1.3, 4, 8]),
    "geometric": ([0.3], lambda p: stats.nbinom(1, p), [0, 2, 9]),
    "bernoulli": ([0.3], stats.bernoulli, [0, 1]),
    "hyge": ([50, 10, 12], stats.hypergeom, [0, 2, 6]),
    "unid": ([6], lambda n: stats.randint(1, n + 1), [1, 4, 6]),
}.items():
    law = make(*parameters)
    discrete = name in ("geometric", "bernoulli", "hyge", "unid")
    for x in points:
        add("pdf:" + name, [x, *parameters], law.pmf(x) if discrete else law.pdf(x))
        add("cdf:" + name, [x, *parameters], law.cdf(x))
    if not discrete:
        for p in [0.00135, 0.05, 0.5, 0.99]:
            add("quantile:" + name, [p, parameters], law.ppf(p))
# a strong Rician signal and a wide discrete range use other formulas
add("pdf:rician", [61, 60, 1.5], stats.rice(40, scale=1.5).pdf(61))
for x in (28, 31, 33):
    add("cdf:rician", [x, 31, 1], stats.rice(31).cdf(x))
add("cdf:poisson", [520, 500], stats.poisson(500).cdf(520))

# ---- maximum of the likelihood: the value there, which does not depend on where a search stops
fixed = np.random.default_rng(20270103)


def likelihood(name, law, values, place, free):
    """free: whether the place is fitted, too"""
    options = {} if free else {"floc": place}
    start = law.fit(values, **options)
    names = [*start[:-2], *([start[-2]] if free else []), start[-1]]

    def loss(numbers):
        shape = numbers[: len(start) - 2]
        where = numbers[-2] if free else place
        if numbers[-1] <= 0:
            return np.inf
        total = -law.logpdf(values, *shape, where, numbers[-1]).sum()
        return total if np.isfinite(total) else np.inf

    for _ in range(4):
        names = optimize.minimize(
            loss, names, method="Nelder-Mead", options={"xatol": 1e-10, "fatol": 1e-12, "maxiter": 6000}
        ).x
    functions.append(["fit:" + name, [np.round(values, 4).tolist()], float(-loss(names))])


for name, law, free, make in [
    ("weibull", stats.weibull_min, False, stats.weibull_min(1.7, scale=3)),
    ("gamma", stats.gamma, False, stats.gamma(2.5, scale=1.3)),
    ("logistic", stats.logistic, True, stats.logistic(10, 2)),
    ("loglogistic", stats.fisk, False, stats.fisk(2.5, scale=2)),
    ("ev", stats.gumbel_l, True, stats.gumbel_l(5, 1.5)),
    ("gev", stats.genextreme, True, stats.genextreme(-0.15, 10, 2)),
    ("invgauss", stats.invgauss, False, stats.invgauss(0.6, scale=3)),
    ("bs", stats.fatiguelife, False, stats.fatiguelife(0.6, scale=2)),
    ("nakagami", stats.nakagami, False, stats.nakagami(1.5, scale=2)),
    ("rician", stats.rice, False, stats.rice(2, scale=1.5)),
    ("rayleigh", stats.rayleigh, False, stats.rayleigh(scale=2)),
]:
    likelihood(name, law, np.round(make.rvs(60, random_state=fixed), 4), 0, free)
counts = stats.nbinom(3, 0.4).rvs(60, random_state=fixed)
functions.append(["fit:poisson", [counts.tolist()], float(stats.poisson(counts.mean()).logpmf(counts).sum())])
share = 1 / (1 + counts.mean())
functions.append(["fit:geometric", [counts.tolist()], float(stats.nbinom(1, share).logpmf(counts).sum())])
best = optimize.minimize_scalar(
    lambda size: -stats.nbinom(size, size / (size + counts.mean())).logpmf(counts).sum(),
    bounds=(0.05, 200),
    method="bounded",
    options={"xatol": 1e-10},
)
functions.append(["fit:nbin", [counts.tolist()], float(-best.fun)])

# ---- screens: data, inputs to set, and [pattern of the row, values that row must show]
screens = {}
random = np.random.default_rng(20270101)


SOURCES = {
    "anova1": "one-way ANOVA: scipy.stats.f_oneway",
    "nonpar": "scipy.stats.kruskal",
    "vartest": "scipy.stats.levene, bartlett",
    "ttest2": "scipy.stats.ttest_ind",
    "ttest1": "scipy.stats.ttest_1samp",
    "paired": "scipy.stats.ttest_rel",
    "corr": "scipy.stats.pearsonr, spearmanr",
    "chisq": "scipy.stats.chi2_contingency",
    "regress": "NIST StRD Longley; statsmodels OLS",
    "describe": "scipy.stats.skew, kurtosis; statsmodels normal_ad",
    "capreport": "ISO 22514-2, calculated with NumPy and SciPy",
    "anova2": "two-way ANOVA: statsmodels anova_lm",
    "gage": "AIAG MSA 4th ed., ANOVA method; statsmodels anova_lm",
}


def screen(name, table, rows, /, source="", **inputs):
    """name is the chart, or chart:variant. A text among the values must stand on the screen as it is."""
    if not isinstance(table, str):
        table = pd.DataFrame(table).to_csv(index=False)
    screens[name] = {
        "csv": table,
        "set": inputs,
        "rows": [[a, [v if isinstance(v, str) else float(v) for v in b]] for a, b in rows],
        "source": source or SOURCES[name.split(":")[0]],
    }


group = np.repeat(["A", "B", "C"], 12)
value = np.round(
    np.r_[random.normal(10, 0.5, 12), random.normal(10.6, 0.9, 12), random.normal(10.1, 0.4, 12)], 3
)
parts = [value[group == name] for name in "ABC"]
groups = {"Nhom": group, "Do": value}
test = stats.f_oneway(*parts)
screen("anova1", groups, [["^F / p", [test.statistic, test.pvalue]]])
test = stats.kruskal(*parts)
screen("nonpar", groups, [["^Kruskal", [test.statistic, 2, test.pvalue]]])
screen(
    "vartest",
    groups,
    [["^Levene", [*stats.levene(*parts, center="median")]], ["^Bartlett", [*stats.bartlett(*parts)]]],
)
test = stats.ttest_ind(parts[0], parts[1], equal_var=False)
interval = test.confidence_interval()
screen(
    "ttest2",
    {"Nhom": group[:24], "Do": value[:24]},
    [
        ["^T / ", [test.statistic, test.df, test.pvalue]],
        ["^Chênh", [parts[0].mean() - parts[1].mean(), interval.low, interval.high]],
    ],
)
first = np.round(random.normal(25, 1.2, 30), 3)
second = np.round(0.8 * first + random.normal(5.4, 0.7, 30), 3)
pairs = {"Truoc": first, "Sau": second}
test = stats.ttest_1samp(first, 24.6)
interval = test.confidence_interval()
screen(
    "ttest1",
    {"Do": first},
    [["^T / ", [test.statistic, 29, test.pvalue]], ["^KTC", [interval.low, interval.high]]],
    mu="24.6",
)
test = stats.ttest_rel(first, second)
screen("paired", pairs, [["^T / ", [test.statistic, 29, test.pvalue]]])
test = stats.pearsonr(first, second)
screen("corr", pairs, [["^r, p", [test.statistic, test.pvalue]]])
counts = np.array([[22, 15, 8], [25, 14, 9], [21, 38, 10]])
test = stats.chi2_contingency(counts, correction=False)
rows = [(a, b) for i, a in enumerate("SCD") for j, b in enumerate("HNX") for _ in range(counts[i, j])]
screen(
    "chisq",
    {"Ca": [a for a, _ in rows], "Loi": [b for _, b in rows]},
    [["^Khi bình", [test.statistic, 4, test.pvalue]]],
)
longley = sm.datasets.longley.load_pandas().data
names = [name for name in longley.columns if name != "TOTEMP"]
longley = longley[["TOTEMP", *names]]
fit = sm.OLS(longley["TOTEMP"], sm.add_constant(longley[names])).fit()
screen(
    "regress",
    longley,
    [
        ["^Constant", [fit.params["const"], fit.bse["const"], fit.tvalues["const"]]],
        *[[f"^{name}:", [fit.params[name], fit.bse[name], fit.tvalues[name]]] for name in names],
        ["^S / R²", [math.sqrt(fit.mse_resid), fit.rsquared * 100, fit.rsquared_adj * 100]],
    ],
    **{"y": "0", **{key: str(index + 1) for index, key in enumerate("abcdef")}},
)
sample = np.round(random.normal(50, 1.5, 100), 3)
normal = sm.stats.diagnostic.normal_ad(sample)
screen(
    "describe",
    {"Do": sample},
    [
        ["^Trung bình", [sample.mean()]],
        ["^Độ lệch chuẩn", [sample.std(ddof=1)]],
        ["skewness", [stats.skew(sample, bias=False)]],
        ["kurtosis", [stats.kurtosis(sample, bias=False)]],
        ["Anderson", [normal[1]]],
    ],
)
overall = sample.std(ddof=1)
pp = (56 - 44) / 6 / overall
ppk = min(56 - sample.mean(), sample.mean() - 44) / 3 / overall
screen("capreport", {"Do": sample}, [["^Pp / Ppk", [pp, ppk]]], lsl="44", usl="56")
heat = np.repeat(["160", "180"], 12)
press = np.tile(np.repeat(["P1", "P2", "P3"], 4), 2)
strength = np.round(random.normal(8, 0.3, 24) + (heat == "180") * 0.6 + (press == "P3") * 0.4, 3)
table = pd.DataFrame({"Nhiet": heat, "Ap": press, "Do": strength})
anova = sm.stats.anova_lm(smf.ols("Do~C(Nhiet)*C(Ap)", table).fit())
effects = [[anova["sum_sq"].iloc[i], anova["F"].iloc[i], anova["PR(>F)"].iloc[i]] for i in range(3)]
screen(
    "anova2",
    table,
    [["^Nhiet:", effects[0]], ["^Ap:", effects[1]], ["^Nhiet × Ap", effects[2]]],
    y="2",
    a="0",
    b="1",
)
hours = np.round(stats.weibull_min(1.8, scale=900).rvs(25, random_state=7), 1)
hours = np.minimum(hours, 1200)
failed = hours < 1200
shape, _, scale = stats.weibull_min.fit(
    stats.CensoredData(uncensored=hours[failed], right=hours[~failed]), floc=0
)
functions.append(
    ["weibull", [hours.tolist(), failed.tolist()], [float(shape), float(scale)]]
)
operators = np.repeat(["A", "B", "C"], 20)
number = np.tile(np.repeat(range(10), 2), 3)
part_effect = random.normal(0, 1, 10)
measured = np.round(
    20 + part_effect[number] + np.repeat([0, 0.1, -0.1], 20) + random.normal(0, 0.12, 60), 3
)
table = pd.DataFrame({"Tam": [f"T{i}" for i in number], "Nguoi": operators, "Do": measured})
anova = sm.stats.anova_lm(smf.ols("Do~C(Tam)*C(Nguoi)", table).fit())
mean = (anova["sum_sq"] / anova["df"]).tolist()
repeatability = mean[3]
interaction = max(0, (mean[2] - mean[3]) / 2)
operator = max(0, (mean[1] - mean[2]) / 20)
part = max(0, (mean[0] - mean[2]) / 6)
gage = repeatability + interaction + operator
screen("gage", table, [["^Gage R&R tổng", [100 * math.sqrt(gage / (gage + part))]]], y="2", part="0", op="1")

from reference_quality import add_quality_screens  # noqa: E402

add_quality_screens(screen)

target = pathlib.Path(__file__).parent.parent / "tests" / "reference.json"
made_by = f"SciPy {scipy.__version__}, statsmodels {statsmodels.__version__}"
target.write_text(
    json.dumps({"madeBy": made_by, "functions": functions, "screens": screens}, ensure_ascii=False)
    + "\n"
)
print(target, made_by, len(functions), "functions,", len(screens), "screens")
