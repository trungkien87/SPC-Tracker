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
for (const file of [
  "scripts/archive.js",
  "scripts/build.js",
  "scripts/check.js",
  "scripts/nist.js",
  "scripts/mutate.js",
  "tests/run.js",
  "tests/options.js",
  "tests/project.js",
  "tests/browsers.js",
])
  checkNames(file, fs.readFileSync(path.join(__dirname, "..", file), "utf8"));
console.log(problems.length ? problems.join("\n") : "check: OK");
process.exitCode = problems.length ? 1 : 0;
