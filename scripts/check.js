/* Static checks: every script parses, and every file in src/ is loaded by index.html. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SRC = path.join(__dirname, "../src");
const page = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
const problems = [];
for (const name of fs.readdirSync(SRC, { recursive: true })) {
  const file = name.split(path.sep).join("/");
  if (!/\.(js|css)$/.test(file)) continue;
  if (!page.includes(`"${file}"`)) problems.push(`${file}: not loaded by index.html`);
  if (!file.endsWith(".js")) continue;
  try {
    new vm.Script(fs.readFileSync(path.join(SRC, name), "utf8"), { filename: file });
  } catch (e) {
    problems.push(`${file}: ${e.message}`);
  }
}
console.log(problems.length ? problems.join("\n") : "check: OK");
process.exitCode = problems.length ? 1 : 0;
