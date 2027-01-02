/* Static checks: every script parses, every file in src/ is loaded by index.html, and names and comments
   are English: no Vietnamese comment, no function with a name of one or two characters. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SRC = path.join(__dirname, "../src");
const page = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
const problems = [];
const VIETNAMESE = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;
const COMMENT = /^\s*(?:\/\/|\/\*|\*\s)(.*)$|\s\/\/ (.*)$/;
const SHORT_FUNCTION =
  /\bfunction ([A-Za-z_$][\w$]?)\s*\([^()]*\) \{|\b(?:const|let|var) ([A-Za-z_$][\w$]?) = (?:async )?(?:function\b|\([^()]*\) =>|[A-Za-z_$][\w$]* =>)/;
function checkNames(file, source) {
  source.split("\n").forEach((line, index) => {
    const comment = line.match(COMMENT);
    if (comment && VIETNAMESE.test((comment[1] || comment[2] || "").replace(/"[^"]*"|`[^`]*`/g, "")))
      problems.push(`${file}:${index + 1}: comment is not in English`);
    const short = line.match(SHORT_FUNCTION);
    if (short) problems.push(`${file}:${index + 1}: function name "${short[1] || short[2]}" says nothing`);
  });
}
for (const name of fs.readdirSync(SRC, { recursive: true })) {
  const file = name.split(path.sep).join("/");
  if (!/\.(js|css)$/.test(file)) continue;
  if (!page.includes(`"${file}"`)) problems.push(`${file}: not loaded by index.html`);
  if (!file.endsWith(".js")) continue;
  const source = fs.readFileSync(path.join(SRC, name), "utf8");
  checkNames(file, source);
  try {
    new vm.Script(source, { filename: file });
  } catch (error) {
    problems.push(`${file}: ${error.message}`);
  }
}
/* Names shared through window: a closed list, so that no new global name slips in. */
const names = new Set(require("./global-names.json"));
for (const name of fs.readdirSync(SRC, { recursive: true })) {
  if (!name.endsWith(".js")) continue;
  const source = fs.readFileSync(path.join(SRC, name), "utf8");
  for (const [, found] of source.matchAll(/\b(?:window|self|root)\.([A-Z]\w*) = /g))
    if (!names.has(found)) problems.push(`${name}: new global name ${found}`);
}

/* Dictionaries: the same keys in every language, and every value and number of the English text is kept. */
const LANG = path.join(SRC, "lang");
const books = Object.fromEntries(
  fs.readdirSync(LANG).map((file) => [file, JSON.parse(fs.readFileSync(path.join(LANG, file), "utf8"))]),
);
const keys = new Set(Object.values(books).flatMap(Object.keys));
const placeholders = (text) => [...(text.match(/\{\d\}/g) || [])].sort().join();
const numbers = (text) => text.match(/\d+\.\d+|\d{2,}/g) || [];
/* numbers said in another way: 100% inspection has a word of its own, large numbers count in ten thousands */
const REWORDED = /100% inspection|[Ii]nspect(ed)? 100%|10 million|100 000|200 thousand/;
for (const [file, book] of Object.entries(books)) {
  for (const key of keys) {
    const text = book[key];
    if (!text) problems.push(`lang/${file}: no translation of "${key}"`);
    else if (VIETNAMESE.test(text)) problems.push(`lang/${file}: Vietnamese text for "${key}"`);
    else if (placeholders(text) !== placeholders(key))
      problems.push(`lang/${file}: other values in "${key}"`);
    else if (!REWORDED.test(key) && numbers(key).some((number) => !text.includes(number)))
      problems.push(`lang/${file}: a number is missing in "${key}"`);
  }
}

for (const file of [
  "scripts/archive.js",
  "scripts/build.js",
  "scripts/check.js",
  "scripts/nist.js",
  "scripts/mutate.js",
  "tests/run.js",
  "tests/options.js",
  "tests/project.js",
  "tests/languages.js",
  "tests/browsers.js",
])
  checkNames(file, fs.readFileSync(path.join(__dirname, "..", file), "utf8"));
console.log(problems.length ? problems.join("\n") : "check: OK");
process.exitCode = problems.length ? 1 : 0;
