import { readFileSync, writeFileSync } from "node:fs";

// The wallet speaks for itself the day after payday: a fat balance one
// day, lint the next, emptied by named bills and one very avoidable gym.
const line =
  "Yesterday was payday and I held $2,847; today I'm $13.62 and lint after $1,450 rent, $86 you owed Dave, $94 emergency sushi, and a $49 gym you avoid like it owes you money.";

function fail(message: string): never {
  console.error(`entry validation failed: ${message}`);
  process.exit(1);
}

if (line.length < 1 || line.length > 200) {
  fail(`length ${line.length} is outside 1-200 characters`);
}
if (line.includes("\n") || line.includes("\r")) {
  fail("entry must be a single line");
}
if (/[\u0000-\u001f\u007f]/.test(line)) {
  fail("entry contains a control character");
}
if (line !== line.trim()) {
  fail("entry has leading or trailing whitespace");
}
if (!/\$\d[\d,]*(\.\d{2})?\b/.test(line)) {
  fail("entry must name an exact dollar amount");
}
for (const keyword of ["payday", "rent", "sushi", "gym"]) {
  if (!line.toLowerCase().includes(keyword)) {
    fail(`entry is missing topic keyword: ${keyword}`);
  }
}
if (!/^[\x20-\x7e]+$/.test(line)) {
  fail("entry must be plain printable ASCII");
}
if (Buffer.byteLength(line, "utf8") !== line.length) {
  fail("entry byte length does not match its character length");
}

// Hardening: the brief wants the wallet's own first-person voice the day
// after payday, not a generic broke joke, so require the yesterday/today
// contrast, first-person pronouns, at least three exact dollar amounts
// (payday balance, what is left, and what emptied it), and reject stock
// phrases that could belong to any wallet anywhere.
if (!/^Yesterday was payday and I\b/.test(line) || !line.includes("today I'm")) {
  fail("entry must open in the wallet's first-person voice after payday");
}
if (!/\bI held\b/.test(line) || !/\byou owed\b/.test(line)) {
  fail("entry must keep the wallet speaking to its owner");
}
const amounts = [...line.matchAll(/\$([\d,]+(?:\.\d{2})?)\b/g)].map((match) =>
  Number(match[1].replaceAll(",", "")),
);
if (amounts.length < 3) {
  fail(`entry names only ${amounts.length} dollar amounts; it needs at least three`);
}
if (!(amounts[0] > 1000 && amounts[1] < 100)) {
  fail(`amounts ${amounts.join(", ")} do not show a payday balance emptied overnight`);
}
if (/\b(I'm broke|no money|empty wallet|money is gone|where did it go)\b/i.test(line)) {
  fail("entry is a generic broke line; name the exact things that emptied it");
}
// Decimal points inside dollar amounts ($13.62) are not sentence breaks,
// so strip exact amounts before checking for extra sentence terminators.
const withoutAmounts = line.replace(/\$[\d,]+(?:\.\d{2})?\b/g, "$AMOUNT");
if (!line.endsWith(".") || /[.!?]/.test(withoutAmounts.slice(0, -1))) {
  fail("entry must be exactly one sentence ending in a period");
}

const outputPath = process.env.OUTPUT ?? "/output/entry.txt";
const expected = Buffer.from(line, "utf8");
writeFileSync(outputPath, expected);

const written = readFileSync(outputPath);
if (!written.equals(expected)) {
  fail("read-back bytes do not match the entry that was written");
}
