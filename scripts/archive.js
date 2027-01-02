/* Keeps a version for good: releases/v<version>/ with the HTML file, the source as a zip, and their SHA-256 in
   releases/SHA256SUMS. node scripts/archive.js [commit] (the last commit if none is given).
   The HTML is built again from the source of that commit, and must be the file that was committed. */
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const RELEASES = path.join(ROOT, "releases");
const git = (...args) => execFileSync("git", args, { cwd: ROOT, maxBuffer: 1 << 28 });

const commit = git("rev-parse", "--short=7", process.argv[2] || "HEAD")
  .toString()
  .trim();
const { version } = JSON.parse(git("show", `${commit}:package.json`));
const html = git("show", `${commit}:dist/spc-tracker.html`);

const work = fs.mkdtempSync(path.join(os.tmpdir(), "spc-archive-"));
execFileSync("tar", ["-x", "-C", work], { input: git("archive", commit) });
execFileSync("node", ["scripts/build.js", path.join(work, "again.html")], { cwd: work });
if (!fs.readFileSync(path.join(work, "again.html")).equals(html)) {
  throw new Error(`v${version} (${commit}): the committed HTML is not the one its source gives`);
}
fs.rmSync(work, { recursive: true });

const folder = path.join(RELEASES, "v" + version);
const name = `spc-tracker-${version}`;
fs.mkdirSync(folder, { recursive: true });
fs.writeFileSync(path.join(folder, name + ".html"), html);
git(
  "archive",
  "--format=zip",
  "-9",
  `--prefix=${name}/`,
  `--output=${path.join(folder, name + "-source.zip")}`,
  commit,
  "--",
  ".",
  ":(exclude)dist",
  ":(exclude)releases",
);

const files = fs
  .readdirSync(RELEASES, { recursive: true })
  .map((file) => file.split(path.sep).join("/"))
  .filter((file) => /\.(html|zip)$/.test(file))
  .sort((first, second) => first.localeCompare(second, "en", { numeric: true }));
const sum = (file) =>
  crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(RELEASES, file)))
    .digest("hex");
fs.writeFileSync(path.join(RELEASES, "SHA256SUMS"), files.map((file) => `${sum(file)}  ${file}\n`).join(""));
console.log(`v${version}  ${commit}  kept`);
