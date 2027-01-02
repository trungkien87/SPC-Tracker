/* Writes vendor/THIRD-PARTY-LICENSES.txt from the dependency tree of plotly.js:
   node scripts/licences.js <folder in which `npm install plotly.js@<version> --ignore-scripts` was run>
   Only package.json and licence files are read; nothing of the packages is executed. */
const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "../vendor/THIRD-PARTY-LICENSES.txt");
const LINE = "=".repeat(78);
const folder = path.resolve(process.argv[2], "node_modules");
const packages = [];
function visit(modules) {
  for (const name of fs.readdirSync(modules)) {
    if (name.startsWith(".")) continue;
    const place = path.join(modules, name);
    if (name.startsWith("@")) {
      visit(place);
      continue;
    }
    if (!fs.existsSync(path.join(place, "package.json"))) continue;
    const {
      name: title,
      version,
      license,
      licenses,
      author,
    } = JSON.parse(fs.readFileSync(path.join(place, "package.json"), "utf8"));
    const stated = license?.type || license || licenses?.map((item) => item.type || item).join(" or ");
    const file = fs.readdirSync(place).find((entry) => /^(licen[cs]e|copying)/i.test(entry));
    const text = file && fs.statSync(path.join(place, file)).isFile();
    packages.push({
      id: `${title}@${version}`,
      name: title,
      version,
      stated: stated || "not stated",
      author: (author?.name || String(author || "its authors")).replace(/\s*[<(].*$/, ""),
      text: text ? fs.readFileSync(path.join(place, file), "utf8").replace(/\r\n?/g, "\n").trim() : "",
    });
    if (fs.existsSync(path.join(place, "node_modules"))) visit(path.join(place, "node_modules"));
  }
}
visit(folder);
const plotly = packages.find((item) => item.name === "plotly.js");
const before = fs.readFileSync(OUT, "utf8").split(LINE + "\n");
const apache = before.at(-1);
/* the general text of a licence, for packages that only name it */
const general = (stated) => {
  const section = before.find((part) => part.startsWith(`Packages that state "${stated}"`));
  if (!section) throw new Error(`${OUT} has no general text for ${stated}`);
  return section.slice(section.indexOf("\n\n") + 2);
};
const groups = new Map();
const silent = new Map();
for (const item of packages.sort((first, second) => (first.id < second.id ? -1 : 1))) {
  if (item === plotly) continue;
  const [map, key] = item.text ? [groups, item.text] : [silent, item.stated];
  if (!map.has(key)) map.set(key, { stated: item.stated, ids: new Set() });
  map.get(key).ids.add(item.text ? item.id : `- ${item.id}, copyright ${item.author}`);
}
const parts = [
  `THIRD-PARTY LICENCES / GIẤY PHÉP THƯ VIỆN BÊN THỨ BA

plotly.js ${plotly.version} (MIT, Plotly, Inc.) is distributed with the npm packages below. The list is built from its dependency tree (packages used only to build it may also be listed). SheetJS CE 0.20.3 is under Apache-2.0; the full Apache-2.0 text is at the end.
viridis colour values: CC0 (S. van der Walt, N. Smith), https://bids.github.io/colormap/
App icons are drawn by the SPC Tracker authors. Sample data are made up by the authors.

`,
  ...[...groups].map(
    ([text, { stated, ids }]) => `${[...ids].join(", ")}\nLicence: ${stated}\n\n${text}\n\n`,
  ),
  ...[...silent].map(
    ([stated, { ids }]) =>
      `Packages that state "${stated}" in package.json without a licence file:\n${[...ids].join("\n")}\n\n${general(stated)}`,
  ),
  apache,
];
fs.writeFileSync(OUT, parts.join(LINE + "\n"));
console.log(`${packages.length - 1} packages, ${groups.size} licence texts, without text:`);
for (const [stated, { ids }] of silent) console.log(`  ${stated}: ${ids.size}`);
