// stripMarkdown 스모크 테스트 — script.js에서 함수 본문만 뽑아 검증
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'script.js'), 'utf8');

// 출처 판정 상수·함수 + stripMarkdown 을 한 덩이로 뽑아 평가한다
const s = src.indexOf('const MD_SOURCE_RES = [');
const e = src.indexOf('function cleanExtractedText(', s);
assert(s > 0 && e > s, '함수 추출 실패');
const stripMarkdown = eval('(() => {' + src.slice(s, e) + ' return stripMarkdown; })()');

const input = [
  '---',
  'title: 테스트',
  '---',
  '',
  '# 제목입니다',
  '',
  '이것은 **굵은 글씨**와 *기울임* 그리고 `코드`입니다.',
  '',
  '> 인용문입니다.',
  '',
  '- 첫째 항목',
  '- 둘째 항목',
  '1. 번호 항목',
  '',
  '[링크 텍스트](https://example.com)를 눌러보세요.',
  '![그림](img.png)',
  '',
  '| 이름 | 값 |',
  '|------|----|',
  '| 가 | 나 |',
  '',
  '---',
  '',
  '```js',
  'const a = 1;',
  '```',
  '<!-- 주석 -->',
  '끝 문장입니다.',
].join('\n');

const { text, removed } = stripMarkdown(input, false);
console.log(JSON.stringify(text, null, 0).replace(/\\n/g, '\n'));
console.log('removed =', removed);

assert(!/[#*`>|]/.test(text.replace('const a = 1;', '')), '마크다운 기호가 남음: ' + text);
assert(!text.includes('title: 테스트'), '프런트매터가 남음');
assert(text.includes('제목입니다'), '제목 본문 소실');
assert(text.includes('굵은 글씨') && text.includes('기울임') && text.includes('코드'), '강조 본문 소실');
assert(text.includes('링크 텍스트를 눌러보세요.'), '링크 텍스트 소실: ' + text);
assert(text.includes('이름 값') && text.includes('가 나'), '표 셀 소실');
assert(text.includes('const a = 1;'), '코드블록 내용 소실');
assert(!text.includes('그림'), '이미지 미제거');
assert(!text.includes('주석'), 'HTML 주석 미제거');
assert(text.includes('첫째 항목') && text.includes('번호 항목'), '목록 본문 소실');
assert(text.trim().endsWith('끝 문장입니다.'), '마지막 문장 소실');
assert(removed > 0, 'removed 카운트 0');
console.log('✔ stripMarkdown OK');

// ── 출처 줄 생략 옵션 ────────────────────────────────────────
const srcInput = [
  '# 인용문 모음',
  '',
  '진실로 위대한 것은 단순하다.',
  '출처: 처칠 연설문집 3권',
  '',
  '> 두 번째 인용문입니다.',
  '> 출처: https://example.com/quote',
  '',
  '- 참고: 위키백과',
  'Source: The Guardian',
  'https://example.com/article',
  '',
  '참고문헌',
  '',
  '출처가 분명한 자료만 인용하라는 말이 있다.',   // 본문 — 삭제되면 안 된다
].join('\n');

const off = stripMarkdown(srcInput, false).text;
const on  = stripMarkdown(srcInput, true).text;

// 옵션 OFF: 출처 줄이 그대로 남는다
assert(off.includes('출처: 처칠 연설문집 3권'), 'OFF인데 출처 줄이 사라짐');
assert(off.includes('https://example.com/article'), 'OFF인데 URL 줄이 사라짐');

// 옵션 ON: 출처 표기 줄만 사라진다
for (const gone of ['처칠 연설문집', 'example.com/quote', '위키백과', 'The Guardian',
                    'https://example.com/article', '참고문헌']) {
  assert(!on.includes(gone), `출처 줄이 남음: ${gone}\n${on}`);
}
// 본문은 한 글자도 잃지 않는다
assert(on.includes('진실로 위대한 것은 단순하다.'), '본문 소실');
assert(on.includes('두 번째 인용문입니다.'), '인용 본문 소실');
assert(on.includes('출처가 분명한 자료만 인용하라는 말이 있다.'), '"출처"로 시작하는 본문 문장이 삭제됨');
assert(on.includes('인용문 모음'), '제목 소실');
console.log('✔ 출처 줄 생략 OK');

// ── 마크다운 제목 → "== 제목 ==" 로 보존 (시 본문이 제목으로 오인되지 않게) ──
const poem = [
  '**9월이**',
  '',
  '9월이',
  '',
  '지구의 북반구 위에',
  '',
  '너는',
  '',
  '내 가슴속에 들어와 익는다',
  '',
  '## 큰제목',
  '',
  '**이것은 제목이 아니라 아주 긴 문장을 굵게 강조한 줄이라 제목으로 보지 않는다**',
].join('\n');

const p = stripMarkdown(poem, false).text.split('\n').filter(Boolean);
assert(p[0] === '== 9월이 ==',  '굵은 제목이 소제목 표기로 안 바뀜: ' + p[0]);
assert(p[1] === '9월이',        '본문 "9월이" 가 변형됨: ' + p[1]);
assert(p.includes('너는'),      '본문 "너는" 소실');
assert(p.includes('== 큰제목 =='), '# 제목이 소제목 표기로 안 바뀜');
assert(!p.some(l => /^== .*강조한 줄/.test(l)), '긴 굵은 줄을 제목으로 오인');
console.log('✔ 마크다운 제목 보존 OK');

// ── isHeading: 조사로 끝나는 짧은 줄은 제목이 아니다 ──
const hs = src.indexOf('const KO_FRAGMENT_END');
const he = src.indexOf('// ── 표준 포맷 파서', hs);
assert(hs > 0 && he > hs, 'isHeading 추출 실패');
const isHeading = eval('(() => {' + src.slice(hs, he) + ' return isHeading; })()');

for (const body of ['9월이', '너는', '사과는', '대추는', '가지를', '떠나야']) {
  assert(!isHeading(body), `본문 조각을 제목으로 판정: ${body}`);
}
for (const head of ['서론', '결론', '머리말', '제 3 장', '3장', 'Chapter IV']) {
  assert(isHeading(head), `제목을 놓침: ${head}`);
}
console.log('✔ isHeading 조사 판정 OK');
