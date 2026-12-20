// [Define404] hangul-type-lint: 시험용 페이지로 명령줄을 돌려 결과를 확인한다
// 나쁜 예시는 정해 둔 문제를 찾고 종료 코드 1, 좋은 예시는 문제 0개에 종료 코드 0 이어야 한다.
import { spawnSync } from "node:child_process";

const run = (...args) => spawnSync(process.execPath, ["bin/hangul-type-lint.mjs", ...args], { encoding: "utf8" });
const cases = [
  { file: "fixtures/bad.html", mustFind: ["midword-break", "keep-all-missing", "br-in-heading", "overflow-x", "font-display", "font-pairing", "text-clipped", "font-size-small"] },
  { file: "fixtures/bad-layout.html", mustFind: ["midword-break #narrow", "keep-all-missing body", "overflow-x #wide", "font-pairing #latin-only"] },
  { file: "fixtures/good.html", mustFind: [] },
  { file: "fixtures/good-tricky.html", mustFind: [] },
];
let failed = 0;
const line = (ok, text) => { console.log(`${ok ? "통과" : "실패"}  ${text}`); if (!ok) failed++; };

for (const c of cases) {
  const r = run("check", c.file, "--json");
  const { findings } = JSON.parse(r.stdout);
  const found = new Set(findings.flatMap((f) => [f.rule, `${f.rule} ${f.selector}`]));
  const missing = c.mustFind.filter((x) => !found.has(x));
  const exit = c.mustFind.length ? 1 : 0;
  const shape = findings.every((f) => f.selector && f.fix && f.viewports.length && (f.rule !== "midword-break" || f.breaks.length));
  const extra = c.mustFind.length ? [] : findings.map((f) => `${f.rule} ${f.selector}`);
  line(r.status === exit && !missing.length && !extra.length && shape,
    `${c.file}  종료 코드 ${r.status} (기대 ${exit}), 찾은 문제 ${findings.length}개${missing.length ? ", 못 찾음: " + missing.join(", ") : ""}${extra.length ? ", 잘못 찾음: " + extra.join(", ") : ""}`);
  if (c.file === "fixtures/bad-layout.html") {
    const wide = findings.find((f) => f.selector === "#wide" && f.rule === "overflow-x");
    line(wide?.viewports.join() === "desktop,mobile", "가로 넘침을 두 화면에서 모두 찾음");
  }
}
line(run("check", "fixtures/bad.html", "--json", "--fail-on", "none").status === 0, "--fail-on none 은 종료 코드 0");
line(run("check", "fixtures/bad.html", "--fail-on", "oops").status === 2, "잘못된 옵션은 종료 코드 2");
line(run("check", "fixtures/no-such-file.html", "--json").status === 2, "없는 파일은 종료 코드 2");
line(run("check", "fixtures/no-hangul.html", "--json").status === 2, "한글이 없는 화면은 통과가 아니라 종료 코드 2");
line(run("check", "fixtures/ko-system-font.html", "--json").status === 0, "한글 기기 서체를 일부러 적으면 실패로 치지 않음");
process.exit(failed ? 1 : 0);
