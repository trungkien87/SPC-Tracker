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
from statsmodels.stats.proportion import confint_proportions_2indep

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

# exact rank tests; the differences have no ties. 1…n with some signs turned gives the wanted rank sum.
for n, negative in [(5, []), (7, [2]), (10, [3, 5]), (13, [8, 9]), (18, [18, 17, 5]), (30, [30, 29, 28]), (50, [*range(3, 30)])]:
    change = [-v if v in negative else v for v in range(1, n + 1)]
    add("Extra.stats.wilcoxon#p", [change], stats.wilcoxon(change, method="exact").pvalue)
for one, two in [(3, 4), (5, 9), (12, 12), (30, 41), (50, 50)]:
    first = [round(1.37 * k + 0.1, 2) for k in range(one)]
    second = [round(1.11 * k + 2.53, 2) for k in range(two)]
    assert len({*first, *second}) == one + two
    add("Extra.stats.mannWhitney#p", [first, second], stats.mannwhitneyu(first, second, method="exact").pvalue)
# Newcombe's interval, also without any event in a sample
for counts in [(0, 100, 4, 100), (1, 100, 5, 100), (46, 1200, 21, 1150), (0, 12, 12, 12), (7, 30, 2, 55)]:
    for level in [0.9, 0.95, 0.99]:
        low, high = confint_proportions_2indep(*counts, method="newcomb", alpha=1 - level)
        add("Extra.stats.prop2#lo", [*counts, level], low)
        add("Extra.stats.prop2#hi", [*counts, level], high)


def parts(name, arguments, **values):
    for part, value in values.items():
        add(f"{name}#{part.replace('__', '.')}", arguments, value)


# ---- the tests behind the charts, with samples that give large, middle and small p-values
samples = np.random.default_rng(80)
close = [np.round(samples.normal(50 + move, 2, size), 3).tolist() for move, size in [(0, 9), (1, 14), (2.5, 11)]]
tied = [[3, 4, 4, 5, 6, 6, 7], [4, 5, 6, 7, 7, 8, 9, 9], [5, 5, 6, 8, 9, 10]]
for target in [49, 50.5, 53]:
    for side, other in [("two", "two-sided"), ("less", "less"), ("greater", "greater")]:
        test = stats.ttest_1samp(close[1], target, alternative=other)
        add("Extra.stats.ttest1#p", [close[1], target, side], test.pvalue)
test = stats.ttest_1samp(close[1], 50)
band = test.confidence_interval(0.9)
parts("Extra.stats.ttest1", [close[1], 50, "two", 0.9], t=test.statistic, lo=band.low, hi=band.high)
for first, second in [(0, 1), (0, 2), (1, 2)]:
    for pooled in [True, False]:
        test = stats.ttest_ind(close[first], close[second], equal_var=pooled)
        band = test.confidence_interval(0.99)
        parts(
            "Extra.stats.ttest2",
            [close[first], close[second], pooled, "two", 0.99],
            **{"t": test.statistic, "df": test.df, "p": test.pvalue, "lo": band.low, "hi": band.high},
        )
for groups in [close, close[:2], tied]:
    for name, test in [
        ("anova#f anova#p", stats.f_oneway(*groups)),
        ("levene#f levene#p", stats.levene(*groups, center="median")),
        ("bartlett#stat bartlett#p", stats.bartlett(*[np.array(group, dtype=float) for group in groups])),
        ("kruskal#h kruskal#p", stats.kruskal(*groups)),
    ]:
        for path, value in zip(name.split(), [test.statistic, test.pvalue]):
            add("Extra.stats." + path, [groups], value)
for table in [[[12, 30], [25, 21]], [[8, 14, 5], [9, 3, 11], [20, 18, 6]], [[40, 44], [41, 39]]]:
    test = stats.chi2_contingency(table, correction=False)
    parts("Extra.stats.chisq", [table], stat=test.statistic, df=test.dof, p=test.pvalue)
for events, size, target in [(3, 40, 0.1), (9, 20, 0.5), (14, 20, 0.5), (0, 50, 0.02), (30, 30, 0.9), (7, 60, 0.05)]:
    test = stats.binomtest(events, size, target)
    band = test.proportion_ci(0.95, method="exact")
    parts("Extra.stats.prop1", [events, size, target], p=test.pvalue)
    # bounds are searched by halving; both of them are away from 0 and 1 here
    if 0 < events < size:
        parts("Extra.stats.prop1", [events, size, target], lo=band.low, hi=band.high)
# ties, and samples that are too large for the exact way
long = np.round(samples.normal(51, 2, 60), 4).tolist()
for first, second in [(tied[0], tied[1]), (tied[1], tied[2]), (close[0], long), (long, close[2])]:
    test = stats.mannwhitneyu(first, second, method="asymptotic")
    parts("Extra.stats.mannWhitney", [first, second], u=test.statistic, p=test.pvalue)
for moves in [[1, -2, 2, 3, 3, -1, 4, 5, 5, 6], [round(value - 50.6, 4) for value in long]]:
    test = stats.wilcoxon(moves, method="asymptotic", correction=True)
    parts("Extra.stats.wilcoxon", [moves], p=test.pvalue)
# the studentized range is an integral: slow, so a few values only, compared with fewer digits (functionFits)
test = stats.tukey_hsd(*close)
parts("Extra.stats.tukey", [close], pairs__1__p=test.pvalue[0][2], pairs__1__lo=test.confidence_interval(0.95).low[0][2])
parts("Extra.stats.tukey", [tied], pairs__2__p=stats.tukey_hsd(*tied).pvalue[1][2])
# regression with two factors that depend on each other
first = np.round(samples.uniform(0, 10, 18), 3)
second = np.round(first * 0.6 + samples.normal(0, 2, 18), 3)
answer = np.round(3 + 0.8 * first - 0.3 * second + samples.normal(0, 1, 18), 3)
model = sm.OLS(answer, sm.add_constant(np.column_stack([first, second]))).fit()
arguments = [answer.tolist(), [first.tolist(), second.tolist()]]
for place in range(3):
    add(f"Extra.stats.regress#terms.{place}.coef", arguments, model.params[place])
    add(f"Extra.stats.regress#terms.{place}.se", arguments, model.bse[place])
    add(f"Extra.stats.regress#terms.{place}.p", arguments, model.pvalues[place])
parts(
    "Extra.stats.regress",
    arguments,
    r2=model.rsquared,
    adj=model.rsquared_adj,
    f=model.fvalue,
    p=model.f_pvalue,
    s=math.sqrt(model.mse_resid),
    vif__0=1 / (1 - np.corrcoef(first, second)[0, 1] ** 2),
)
for move, sigma, size, pair in [(1, 2, 20, True), (1, 2, 20, False), (0.5, 1, 60, True), (3, 2, 5, True)]:
    degrees = 2 * size - 2 if pair else size - 1
    shift = move / sigma * math.sqrt(size / 2 if pair else size)
    limit = stats.t.ppf(0.975, degrees)
    law = stats.nct(degrees, shift)
    add("Extra.stats.powerT", [move, sigma, size, pair], law.sf(limit) + law.cdf(-limit))
for one, two, size in [(0.1, 0.2, 100), (0.02, 0.05, 400), (0.5, 0.45, 50)]:
    middle = (one + two) / 2
    none = math.sqrt(2 * middle * (1 - middle) / size)
    real = math.sqrt((one * (1 - one) + two * (1 - two)) / size)
    limit = stats.norm.ppf(0.975) * none
    law = stats.norm(one - two, real)
    add("Extra.stats.powerP", [one, two, size], law.sf(limit) + law.cdf(-limit))
# a moving average that leaves out empty cells, one point more before than after
course = [4, 6, None, 5, 9, 8, 7, 3, 2, 6]
for width in [2, 3, 4, 5]:
    kept = [float("nan") if value is None else value for value in course]
    before, after = width // 2, math.ceil(width / 2) - 1
    for place in [0, 2, 5, 9]:
        window = kept[max(0, place - before) : place + after + 1]
        add(f"Core.movmean#{place}", [course, width], np.nanmean(window))

# tests for special causes, written here from their definitions (Nelson 1984; Western Electric 1956)
def signals(x, center, sigma):
    z = (np.array(x) - center) / sigma
    side = np.sign(z)
    step = np.sign(np.diff(x))

    def last(i, n):
        return z[i - n + 1 : i + 1] if i + 1 >= n else None

    def in_a_row(i, n):
        part = last(i, n)
        return part is not None and side[i] != 0 and bool(np.all(np.sign(part) == side[i]))

    def steady(i, n):
        part = step[i - n + 1 : i] if i + 1 >= n else []
        return len(part) == n - 1 and abs(part.sum()) == n - 1

    def far(i, needed, of, limit):
        part = z[max(0, i - of + 1) : i + 1] * side[i]
        return bool(part[-1] > limit and np.sum(part > limit) >= needed)

    def zigzag(i, n):
        part = step[i - n + 1 : i] if i + 1 >= n else []
        return len(part) == n - 1 and bool(np.all(part[1:] * part[:-1] == -1))

    def near_or_far(i, n, near):
        part = last(i, n)
        return part is not None and bool(np.all(abs(part) < 1) if near else np.all(abs(part) > 1))

    return {
        "beyond": lambda i: abs(z[i]) > 3,
        "seven": lambda i: in_a_row(i, 7),
        "eight": lambda i: in_a_row(i, 8),
        "nine": lambda i: in_a_row(i, 9),
        "trend6": lambda i: steady(i, 6),
        "trend7": lambda i: steady(i, 7),
        "zigzag": lambda i: zigzag(i, 14),
        "two of three": lambda i: far(i, 2, 3, 2),
        "four of five": lambda i: far(i, 4, 5, 1),
        "near": lambda i: near_or_far(i, 15, True),
        "far": lambda i: near_or_far(i, 8, False),
    }


RULE_SETS = {
    "basic": ["beyond", "eight"],
    "seven": ["beyond", "seven", "trend7"],
    "we": ["beyond", "two of three", "four of five", "eight"],
    "nelson": ["beyond", "nine", "trend6", "zigzag", "two of three", "four of five", "near", "far"],
}
drawn = np.random.default_rng(5)
# noise, a slow rise and fall, a zigzag, hardly any variation, two levels, and noise again
pieces = [
    drawn.normal(0, 1.2, 40),
    [3.4, 0.2, -3.2],
    np.linspace(-2, 2.5, 9) + drawn.normal(0, 0.05, 9),
    np.linspace(2.4, -1, 8) + drawn.normal(0, 0.05, 8),
    np.tile([0.5, -0.5], 9) + drawn.normal(0, 0.2, 18),
    drawn.normal(0, 0.3, 18),
    np.where(drawn.random(14) < 0.5, 1.6, -1.6) + drawn.normal(0, 0.3, 14),
    drawn.normal(0.9, 0.9, 30),
]
series = np.round(50 + 2 * np.concatenate(pieces), 3).tolist()
found = signals(series, 50, 2)
for name, rules in RULE_SETS.items():
    hits = [[place + 1 for place, rule in enumerate(rules) if found[rule](i)] for i in range(len(series))]
    assert {number for hit in hits for number in hit} == set(range(1, len(rules) + 1)), name
    answer = [{"i": i, "rules": hit} for i, hit in enumerate(hits) if hit]
    functions.append(["Spc.checkRules", [series, 50, 2, name], json.dumps(answer, separators=(",", ":"))])

# the limit of two laws when their shape is 0
for name, law in {"gev": stats.gumbel_r(1, 1.5), "gp": stats.expon(1, 1.5)}.items():
    for x in [1.2, 3, 7]:
        add("pdf:" + name, [x, 0, 1.5, 1], law.pdf(x))
        add("cdf:" + name, [x, 0, 1.5, 1], law.cdf(x))
    for p in [0.05, 0.99]:
        add("quantile:" + name, [p, [0, 1.5, 1]], law.ppf(p))

# accelerated life with censored units: maximum likelihood from the gradient, written here on its own
stress = np.repeat([0.0, 1.0, 2.5], 9)
drawn = np.random.default_rng(31)
spread = {"lognormal": drawn.normal(0, 0.6, 27), "weibull": np.log(drawn.weibull(1.7, 27))}
for law, noise in spread.items():
    life = np.minimum(np.round(np.exp(6.5 - 0.7 * stress + noise), 1), 700)
    hit = life < 700
    logs = np.log(life)
    design = np.column_stack([np.ones(27), stress])

    def gradient(x, law=law, hit=hit, logs=logs, design=design):
        z = (logs - design @ x[:2]) / math.exp(x[2])
        if law == "weibull":
            pull = np.exp(z) - hit
        else:
            pull = np.where(hit, z, np.exp(stats.norm.logpdf(z) - stats.norm.logsf(z)))
        return np.append(design.T @ pull / math.exp(x[2]), np.sum(pull * z - hit))

    best = optimize.root(gradient, [6.5, -0.7, -0.5], tol=1e-13).x
    bend = np.column_stack(
        [(gradient(best + step) - gradient(best - step)) / 2e-5 for step in np.eye(3) * 1e-5]
    )
    error = np.sqrt(np.diag(np.linalg.inv(-bend)))
    z = (logs - design @ best[:2]) / math.exp(best[2])
    of_failed = z - np.exp(z) if law == "weibull" else stats.norm.logpdf(z)
    of_running = -np.exp(z) if law == "weibull" else stats.norm.logsf(z)
    likelihood = np.sum(np.where(hit, of_failed - best[2] - logs, of_running))
    wide = stats.norm.ppf(0.975) * error
    values = {
        "slope": best[1],
        "slopeRange.0": best[1] - wide[1],
        "slopeRange.1": best[1] + wide[1],
        "logLik": likelihood,
    }
    if law == "weibull":
        values |= {"beta": math.exp(-best[2]), "intercept": best[0]}
        values |= {"betaRange.0": math.exp(-best[2] - wide[2]), "betaRange.1": math.exp(-best[2] + wide[2])}
    else:
        values |= {"sigma": math.exp(best[2]), "mu": best[0] + best[1] * stress.mean()}
        values |= {"sigmaRange.0": math.exp(best[2] - wide[2]), "sigmaRange.1": math.exp(best[2] + wide[2])}
    sent = [life.tolist(), hit.tolist(), stress.tolist()]
    if law == "weibull":
        sent = [sent[0], sent[2], sent[1]]
    for part, value in values.items():
        add(f"Spc.{'alt' if law == 'weibull' else 'lognormal'}#{part}", sent, value)

# Lenth's pseudo standard error: the filtration rate example of Montgomery, 2^4 without replicates
rate = [45, 71, 48, 65, 68, 60, 80, 65, 43, 100, 45, 104, 75, 86, 70, 96]
signs = [[1 if run >> factor & 1 else -1 for run in range(16)] for factor in range(4)]
effects = []
for term in range(1, 16):
    column = np.prod([signs[factor] for factor in range(4) if term >> factor & 1], axis=0)
    effects.append(abs(np.dot(column, rate)) / 8)
effects = np.array(effects)
first_guess = 1.5 * np.median(effects)
pse = 1.5 * np.median(effects[effects < 2.5 * first_guess])
functions.append(["Extra.stats.factorial#pse", [rate, signs], float(pse)])
functions.append(["Extra.stats.factorial#limit", [rate, signs], float(stats.t.ppf(0.975, 5) * pse)])

# how a p-value is written, at the edge as well
for p, text in [(0.0009999, "< 0.001"), (0.001, "0.001"), (0.0010049, "0.001"), (0.04996, "0.050"), (0.0494, "0.049")]:
    functions.append(["Spc.pText", [p], text])
    functions.append(["Spc.pEquals", [p], text if text[0] == "<" else "= " + text])

# interval of Cpk with the degrees of freedom of the deviation in use: 20 x 5 pooled, 50 x 2 pooled, overall
for cpk, n, degrees in [(1.5, 100, 80), (1.5, 100, 50), (0.9, 60, 35.695), (1.5, 100, 99)]:
    half = stats.norm.ppf(0.975) * math.sqrt(1 / (9 * n) + cpk**2 / (2 * degrees))
    add("Spc.cpkInterval#0", [cpk, n, degrees], cpk - half)
    add("Spc.cpkInterval#1", [cpk, n, degrees], cpk + half)
for n, size, degrees in [(100, 5, 80), (103, 5, 80), (100, 2, 50), (100, 1, 59.895)]:
    add("Spc.withinDf", [n, size, "pooled"], degrees)
# the range of n values: 1 / (relative variance of the mean of k ranges) / 2, with the exact factors
for n, size in [(100, 5), (100, 2), (80, 10)]:
    d2 = {2: 1.128, 5: 2.326, 10: 3.078}[size]
    d3 = {2: 0.8525, 5: 0.86408, 10: 0.79705}[size]
    add("Spc.withinDf", [n, size, "rbar"], n // size / (2 * (d3 / d2) ** 2))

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
