/* Reads the NIST Statistical Reference Datasets in tests/fixtures/nist: the data and the certified values.
   The files are unchanged copies of https://www.itl.nist.gov/div898/strd/. */
const fs = require("fs");
const path = require("path");

const FOLDER = path.join(__dirname, "../tests/fixtures/nist");
const NUMBER = /[-+]?\d+\.?\d*(?:E[-+]?\d+)?|[-+]?\.\d+(?:E[-+]?\d+)?/gi;
const numbers = (line) => (line.match(NUMBER) || []).map(Number);

function read(name) {
  const text = fs.readFileSync(path.join(FOLDER, name + ".dat"), "utf8");
  const lines = text.split("\n");
  const [, level] = text.match(/(Lower|Average|Higher) Level of Difficulty/) || ["", "Lower"];
  const first = Number(text.match(/Data\s*\(lines\s+(\d+)/)?.[1] || 61) - 1;
  const rows = lines
    .slice(first)
    .map(numbers)
    .filter((row) => row.length);
  const certified = lines.slice(0, first);
  const valueAfter = (pattern) => {
    const at = certified.findIndex((line) => pattern.test(line));
    return at < 0 ? undefined : numbers(certified[at].replace(pattern, "")).at(-1);
  };
  const result = { name, level: level.toLowerCase(), rows };
  if (/Sample Mean/.test(text)) {
    result.kind = "summary";
    result.values = lines.slice(lines.findIndex((line) => /^Data: Y/.test(line)) + 2).flatMap(numbers);
    result.certified = { mean: valueAfter(/Sample Mean.*:/), sd: valueAfter(/Sample Standard Dev.*:/) };
    delete result.rows;
    return result;
  }
  if (/Analysis of Variance\s*$/m.test(text) && /Treatment/.test(text)) {
    result.kind = "anova";
    const between = numbers(certified.find((line) => /^Between/.test(line)));
    const within = numbers(certified.find((line) => /^Within/.test(line)));
    result.certified = {
      between: between[1],
      within: within[1],
      f: between[3],
      r2: valueAfter(/Certified R-Squared/),
      sd: valueAfter(/Standard Deviation/),
    };
    return result;
  }
  result.kind = "regression";
  const terms = certified
    .filter((line) => /^\s+B\d+\s+[-\d.]/.test(line))
    .map((line) => numbers(line.replace(/B\d+/, "")));
  result.constant = /\bB0\s+[-\d.]/.test(certified.join("\n"));
  result.degree = rows[0].length === 2 && result.constant ? terms.length - 1 : 0;
  result.certified = {
    coef: terms.map((term) => term[0]),
    se: terms.map((term) => term[1]),
    sd: valueAfter(/Standard Deviation\s+(?=[\d.])/),
    r2: valueAfter(/R-Squared/),
  };
  return result;
}
const names = () => fs.readdirSync(FOLDER).map((file) => file.replace(".dat", ""));
module.exports = { read, names };
