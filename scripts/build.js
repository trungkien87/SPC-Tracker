/* Joins src/ and vendor/ into one offline file: dist/spc-tracker.html (or the path given as argument).
   --data <folder> takes the example data from another folder; the tests use it to keep their input fixed. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const args = process.argv.slice(2);
const dataFlag = args.indexOf("--data");
const DATA = dataFlag < 0 ? path.join(SRC, "data") : path.resolve(args.splice(dataFlag, 2)[1]);
const { version } = require("../package.json");
const read = (...values) => fs.readFileSync(path.join(...values), "utf8").replace(/\r\n?/g, "\n");
const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* styles/app.css is written in px and scales with the root font size: px becomes rem here.
   Hairlines up to 3px and media query conditions stay in px. chart.css is not converted. */
function pxToRem(css) {
  return css
    .split(/(@(?:media|container)[^{]*\{)/)
    .map((part) =>
      part.startsWith("@")
        ? part
        : part.replace(/(?<![\w.])(\d*\.?\d+)px/g, (all, group) =>
            +group <= 3 ? all : `${+(+group / 16).toFixed(4)}rem`,
          ),
    )
    .join("");
}

const notices = [
  "SPC Tracker",
  "© 2026 SPC Tracker authors. All rights reserved.",
  "",
  "",
  "THIRD-PARTY NOTICES",
  "SPC Tracker includes the open-source components listed below. Each component remains under its own licence.",
  "",
  read(ROOT, "THIRD-PARTY-NOTICES.md"),
  read(ROOT, "vendor/THIRD-PARTY-LICENSES.txt"),
  "SheetJS",
  read(ROOT, "vendor/SheetJS-LICENSE.txt"),
].join("\n");

/* reference values for the accuracy check in the Help window; there is no such file in src/ */
function validationCases() {
  const cases = JSON.parse(read(ROOT, "tests/reference.json"));
  const nist = require("./nist.js");
  cases.nist = nist.names().map(nist.read);
  return `window.SPCValidationCases = ${JSON.stringify(cases)};`;
}

/* src/lang/<code>.json: { English: translation }. The page gets one table { English: [ja, zh, ko] }. */
function dictionaries() {
  const codes = ["ja", "zh", "ko"];
  const books = codes.map((code) => JSON.parse(read(SRC, `lang/${code}.json`)));
  const table = {};
  for (const key of new Set(books.flatMap(Object.keys))) table[key] = books.map((book) => book[key] ?? 0);
  return JSON.stringify({ codes, table }).replaceAll("<", "\\u003c");
}

const hashes = [];
function inlineScript(_, file) {
  const source = file.startsWith("data/") ? path.join(DATA, file.slice(5)) : path.join(SRC, file);
  let code =
    file === "data/validation-cases.js" ? validationCases() : read(source).replaceAll("@@VERSION@@", version);
  // "<!--" inside a script changes how HTML parses it
  if (file.includes("xlsx")) code = code.replaceAll("<!--", "<\\!--");
  if (/<\/script/i.test(code)) throw new Error(`${file} contains </script`);
  hashes.push(`'sha256-${crypto.createHash("sha256").update(code).digest("base64")}'`);
  // app/background.js looks for the scripts of its worker by this name
  return `<script data-file="${file.replace("../", "")}">${code}</script>`;
}

let html = read(SRC, "index.html")
  .replace("@@LICENSES@@", () => escapeHtml(notices))
  .replace(
    /<link rel="stylesheet" href="(styles\/[^"]+)">\n?/g,
    (_, file) =>
      `<style>\n${file.endsWith("app.css") ? pxToRem(read(SRC, file)) : read(SRC, file)}</style>\n`,
  )
  .replace(/<script src="([^"]+)"><\/script>/g, inlineScript)
  .replace('id="languages">{}', () => `id="languages">${dictionaries()}`);

/* the file may only run its own scripts */
html = html
  .replace("script-src 'self'", () => `script-src ${hashes.join(" ")}`)
  .replace("style-src 'self' ", "style-src ")
  .replace("img-src 'self' ", "img-src ");

const out = path.resolve(args[0] || path.join(ROOT, "dist/spc-tracker.html"));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(
  `${path.relative(process.cwd(), out)}  v${version}  ${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB`,
);
