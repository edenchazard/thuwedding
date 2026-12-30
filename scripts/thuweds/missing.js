import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getDirname } from "../lib/paths.js";
import { page } from "../lib/page.js";

const __dirname = getDirname(import.meta.url);
const mineCsvPath = join(__dirname, "../..", "sources", "thuweds.csv");
const tjCsvPath = join(__dirname, "../..", "sources", "tj-pairings.csv");

function getMinePairs() {
  const lines = readFileSync(mineCsvPath, "utf8")
    .split(/\r?\n/)
    .filter(Boolean);
  // Return array of [col2, col3] pairs, skip gender column if present
  return lines.map((line) => {
    const cols = line.split(",");
    return [cols[1], cols[2]];
  });
}

function getNameByCode() {
  const map = new Map();
  for (const path of [mineCsvPath, tjCsvPath]) {
    const lines = readFileSync(path, "utf8").split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const parts = line.split(",");
      // thuweds.csv: code,parent_f,parent_m,gender,name
      // tj-pairings.csv: code_m,code_f,name_m,name_f
      if (parts.length >= 5) {
        const [code, , , , ...nameParts] = parts;
        const name = nameParts.join(",").trim();
        if (code && name) map.set(code, name);
      } else {
        const [a, b, ...rest] = parts;
        // support both 2-col and 4-col tj-pairings
        if (rest.length >= 2) {
          const [an, ...bnParts] = rest;
          const bn = bnParts.join(",").trim();
          if (a && an?.trim()) map.set(a, an.trim());
          if (b && bn) map.set(b, bn);
        }
      }
    }
  }
  return map;
}

function getTJPairs() {
  const lines = readFileSync(tjCsvPath, "utf8").split(/\r?\n/).filter(Boolean);
  return lines.map((line) => {
    const [a, b] = line.split(",");
    return [a, b];
  });
}

function findMissingPairs(minePairs, pairs) {
  const mineSet = new Set(minePairs.map(([f, m]) => `${f};${m}`));
  return pairs.filter(([f, m]) => !mineSet.has(`${f};${m}`));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderRows(missingPairs, nameByCode) {
  return missingPairs
    .map(([f, m]) => {
      const mName = nameByCode.get(m) || "";
      const fName = nameByCode.get(f) || "";
      return `
    <tr>
      <td>
        <div class="dragon-container">
          <a class="dragon-image-link" href="https://dragcave.net/lineage/${m}" target="_blank" rel="noopener noreferrer">
            <img src="https://dragcave.net/image/${m}.gif" />
          </a>
          ${mName ? `<span class="dragon-name">${escapeHtml(mName)}</span>` : ""}
          <i class="dragon-code">(${m})</i>
        </div>
      </td>
      <td>
        <div class="dragon-container">
          <a class="dragon-image-link" href="https://dragcave.net/lineage/${f}" target="_blank" rel="noopener noreferrer">
            <img src="https://dragcave.net/image/${f}.gif" />
          </a>
          ${fName ? `<span class="dragon-name">${escapeHtml(fName)}</span>` : ""}
          <i class="dragon-code">(${f})</i>
        </div>
      </td>
    </tr>`;
    })
    .join("\n");
}

const nameByCode = getNameByCode();
const missing = findMissingPairs(getMinePairs(), getTJPairs());

page("thuweds/missing", {
  root: "../../",
  title: "Missing Thuwed Pairs",
  replace: { REPLACE: renderRows(missing, nameByCode) },
});

console.log(`/thuweds/missing/index.html: ${missing.length} missing pairs`);
