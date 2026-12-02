// 使用方式：node hash-passwords.mjs input.csv output.csv
// input.csv 欄位：student_id,student_name,score,national_pr,password
// output.csv 不含明碼密碼，可匯入 Supabase bebras_students 資料表。
import fs from "node:fs";
import crypto from "node:crypto";
import { promisify } from "node:util";
const pbkdf2 = promisify(crypto.pbkdf2);

const [,, input, output] = process.argv;
if (!input || !output) {
  console.error("Usage: node hash-passwords.mjs input.csv output.csv");
  process.exit(1);
}
const lines = fs.readFileSync(input, "utf8").trim().split(/\r?\n/);
const headers = lines.shift().split(",").map(x => x.trim());
const required = ["student_id","student_name","score","national_pr","password"];
for (const h of required) if (!headers.includes(h)) throw new Error(`Missing column: ${h}`);

function parseLine(line) {
  // 此小工具預期欄位值不含逗號；如姓名含逗號，請改用標準 CSV parser。
  return line.split(",");
}
const out = ["student_id,student_name,score,national_pr,password_salt,password_hash"];
for (const line of lines) {
  if (!line.trim()) continue;
  const vals = parseLine(line);
  const row = Object.fromEntries(headers.map((h,i) => [h, vals[i] ?? ""]));
  const salt = crypto.randomBytes(16);
  const hash = await pbkdf2(row.password, salt, 210000, 32, "sha256");
  out.push([
    row.student_id, row.student_name, row.score, row.national_pr,
    salt.toString("hex"), hash.toString("hex")
  ].join(","));
}
fs.writeFileSync(output, out.join("\n") + "\n", { mode: 0o600 });
console.log(`完成：${output}。請安全保存並刪除含明碼密碼的原始 CSV。`);
