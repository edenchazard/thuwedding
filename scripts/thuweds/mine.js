import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getDirname } from "../lib/paths.js";
import { page } from "../lib/page.js";

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function genderBox(gender) {
  const type = gender?.toLowerCase();
  return type === "male" || type === "female"
    ? `<span class="dragon-gender ${type}"></span>`
    : "";
}

const __dirname = getDirname(import.meta.url);
const csvPath = join(__dirname, "../..", "sources", "thuweds.csv");

function readNames(path) {
  const map = new Map();
  for (const line of readFileSync(path, "utf8").trim().split("\n")) {
    if (!line) continue;
    const parts = line.split(",");
    if (parts.length >= 5) {
      const [code, , , , ...nameParts] = parts;
      const name = nameParts.join(",").trim();
      if (code && name) map.set(code, name);
    } else if (parts.length >= 4) {
      const [a, b, an, ...bnParts] = parts;
      const bn = bnParts.join(",").trim();
      if (a && an?.trim()) map.set(a, an.trim());
      if (b && bn) map.set(b, bn);
    }
  }
  return map;
}

const rows = readFileSync(csvPath, "utf8").trim().split("\n");
const nameByCode = readNames(csvPath);
const pairNames = readNames(join(__dirname, "../..", "sources", "tj-pairings.csv"));
for (const [code, name] of pairNames) {
  if (!nameByCode.has(code)) nameByCode.set(code, name);
}

function dragonCell(code, { name = "", gender = "" } = {}) {
  if (!code) return "";
  const box = genderBox(gender);
  return `
      <div class="dragon-container">
        <a class="dragon-image-link" href="https://dragcave.net/lineage/${code}" target="_blank" rel="noopener noreferrer">
          <img src="https://dragcave.net/image/${code}.gif" />
        </a>
        ${name ? `<span class="dragon-name">${box}${escapeHtml(name)}</span>` : ""}
        <i class="dragon-code">${name ? "" : box}(${code})</i>
      </div>`;
}

const table = rows
  .map((line) => {
    const [code, parentF, parentM, gender, ...nameParts] = line.split(",");
    const name = nameParts.join(",").trim();

    return `
  <tr>
    <td>${dragonCell(code, { name, gender })}</td>
    <td>${dragonCell(parentM, { name: nameByCode.get(parentM) || "" })}</td>
    <td>${dragonCell(parentF, { name: nameByCode.get(parentF) || "" })}</td>
  </tr>`;
  })
  .join("\n");

page("thuweds/mine", {
  root: "../../",
  title: "2G Thuweds",
  replace: { REPLACE: table },
});

console.log(`/thuweds/mine/index.html: ${rows.length} pairs`);
