---
name: hangul-type-lint
description: 한국어 웹 화면을 실제로 열어 단어 중간 줄바꿈, keep-all 누락, 한글 없는 서체, 가로 넘침을 찾고 CSS로 고친다. 한국어가 들어간 페이지나 컴포넌트를 만들거나 고친 뒤, 배포 전, "글자가 이상하게 끊겨요", "모바일에서 옆으로 밀려요" 같은 요청에 쓴다. Use after creating or editing any web page with Korean text.
---

# 한글 화면 검사

[Define404]

## 언제 쓰나

- 한국어가 보이는 HTML, CSS, 컴포넌트를 만들거나 고친 뒤
- 한국어 사이트를 배포하기 전
- 줄바꿈, 서체, 모바일 넘침 문제를 신고받았을 때

타입 검사나 빌드 통과로는 이 문제를 알 수 없다. 실제로 그려 봐야 보인다.

## 실행

저장소를 한 번 받아 둔다 (Node.js 20 이상).

```bash
git clone https://github.com/johndefine404/hangul-type-lint.git
cd hangul-type-lint && npm install && npx playwright install chromium
```

주소, 개발 서버, 로컬 HTML 파일을 모두 받는다.

```bash
node bin/hangul-type-lint.mjs check http://localhost:3000 --json
```

종료 코드: 0 보통 이상 문제 없음, 1 보통 이상 문제 있음, 2 검사 못 함(주소 오류, 브라우저 없음, 한글이 없는 화면). 2는 통과가 아니다.

## 결과 읽기

`findings` 배열의 한 건이 문제 하나다.

| 칸 | 뜻 |
|---|---|
| `rule`, `severity` | 문제 종류, `high` `medium` `low` |
| `selector`, `sample` | 위치와 그 자리의 글. 소스에서는 `sample` 글로 찾는 편이 빠르다 |
| `breaks` | 끊긴 자리. `재확인…이 대\|통령` 이면 "대"와 "통령" 사이가 끊겼다 |
| `viewports` | `mobile`(390px), `desktop`(1280px) |
| `fix` | 고치는 CSS 한 줄 |

`meta.mobile.hangulChars` 가 0이면 한글을 못 읽은 것이다. 로그인 화면이나 차단 화면이 아닌지 본다.

## 고치는 순서

1. `keep-all-missing`, `midword-break`: 전역 CSS 의 `body` 에 한 번 넣는다. 요소마다 넣지 않는다.

   ```css
   body { word-break: keep-all; overflow-wrap: break-word; }
   ```

   `word-break: break-all` 을 쓰는 곳이 있으면 지운다. Tailwind 는 `break-keep` 이다.
2. `keep-all` 이 이미 있는데도 `midword-break` 가 나오면 칸이 단어보다 좁은 것이다. 칸을 넓히거나 글자 크기를 줄인다.
3. `overflow-x`: 지목된 요소의 고정 폭, `nowrap`, 그리드 칸(`min-width: 0`)을 고친다. `body` 에 `overflow-x: hidden` 을 넣어 덮지 않는다.
4. `font-pairing`: 한글이 있는 서체를 `font-family` 에 넣고, 그 서체 파일도 실제로 불러온다.
5. 나머지는 `fix` 를 출발점으로 삼는다. 카드 글의 말줄임처럼 일부러 한 디자인이면 그대로 두고 이유를 알린다.

고친 뒤 같은 명령을 다시 돌려 사라졌는지 확인한다. 배포된 주소는 배포 뒤에야 바뀌므로 로컬 주소나 파일로 확인한다.

자동 검사에서 심각한 문제만 막으려면 `--fail-on high` 를 붙인다.
