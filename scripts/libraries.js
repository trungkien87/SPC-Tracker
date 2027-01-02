/* Checks the libraries built into the product: the files in vendor/ are the published ones (SHA-256 in
   THIRD-PARTY-NOTICES.md), and the npm registry knows no weakness of these versions.
   --offline skips the question to the registry. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const LIBRARIES = [
  { name: "plotly.js", file: /^plotly-(\d+\.\d+\.\d+)\.min\.js$/ },
  { name: "xlsx", file: /^xlsx-(\d+\.\d+\.\d+)\.full\.min\.js$/ },
];
const REGISTRY = "https://registry.npmjs.org/-/npm/v1/security/advisories/bulk";

async function main() {
  const notices = fs.readFileSync(path.join(ROOT, "THIRD-PARTY-NOTICES.md"), "utf8");
  const page = fs.readFileSync(path.join(ROOT, "src/index.html"), "utf8");
  const files = fs.readdirSync(path.join(ROOT, "vendor"));
  const problems = [];
  const versions = {};
  for (const { name, file } of LIBRARIES) {
    const found = files.filter((entry) => file.test(entry));
    if (found.length !== 1) {
      problems.push(`${name}: ${found.length} files in vendor/`);
      continue;
    }
    const [entry] = found;
    const [, version] = entry.match(file);
    versions[name] = [version];
    const hash = crypto
      .createHash("sha256")
      .update(fs.readFileSync(path.join(ROOT, "vendor", entry)))
      .digest("hex");
    const row = notices.split("\n").find((line) => line.startsWith("|") && line.includes(hash));
    if (!row?.includes(`| ${version} |`)) problems.push(`${entry}: not the file of THIRD-PARTY-NOTICES.md`);
    if (!page.includes(`vendor/${entry}`)) problems.push(`${entry}: not loaded by index.html`);
  }
  if (!process.argv.includes("--offline")) {
    const answer = await fetch(REGISTRY, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(versions),
    });
    if (!answer.ok) throw new Error(`The registry answers ${answer.status}`);
    for (const [name, advisories] of Object.entries(await answer.json()))
      for (const { severity, title, url } of advisories)
        problems.push(`${name} ${versions[name]}: ${severity}: ${title} ${url}`);
  }
  console.log(problems.length ? problems.join("\n") : `libraries: OK ${JSON.stringify(versions)}`);
  process.exitCode = problems.length ? 1 : 0;
}
main().catch((error) => {
  console.error("libraries: not checked:", error.message, error.cause?.message || "");
  process.exitCode = 2;
});
