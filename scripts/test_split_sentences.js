// splitSentences 스모크 테스트 — 줄머리 번호("11. 본문")가 한 블럭으로 유지되는지 검증
// (참조 포함 모드에서 "11." 만 따로 떨어져 나오던 버그 회귀 방지)
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');

const grab = (startMark, endMark) => {
  const s = src.indexOf(startMark);
  const e = src.indexOf(endMark, s);
  assert(s > 0 && e > s, `추출 실패: ${startMark}`);
  return src.slice(s, e);
};

const code =
  grab('const LABEL_RES = [', 'const SOURCE_LINE_RE') +
  grab('function extractLabel(line){', 'function escapeRegExp') +
  grab('function splitSentences(lineText, legacy){', '\n    // ═');

const splitSentences = new Function(code + '\nreturn splitSentences;')();

// 줄머리 번호는 문장 끝이 아니다 — 본문과 한 블럭
let p = splitSentences('11. 네가 유대인들의 왕이냐 하니 예수님께서 그에게 이르시되 네 말이 옳도다 하시고', true);
assert.strictEqual(p.length, 1, '줄머리 번호가 분리됨: ' + JSON.stringify(p));
assert(p[0].startsWith('11. '), '번호가 사라짐: ' + p[0]);

// 성경 장절 라벨도 동일
p = splitSentences('3:16 하나님이 세상을 이처럼 사랑하사', true);
assert.strictEqual(p.length, 1, '장절 라벨이 분리됨: ' + JSON.stringify(p));

// 진짜 문장 경계는 그대로 나뉜다
p = splitSentences('14. 한 마디도 대답하지 아니하시니. 총독이 크게 놀라워하더라.', true);
assert.strictEqual(p.length, 2, '문장 분리가 안 됨: ' + JSON.stringify(p));
assert(p[0].startsWith('14. '), '첫 조각에 번호가 없음: ' + p[0]);

// 번호가 없는 줄은 영향 없음
p = splitSentences('첫 문장이다. 둘째 문장이다.', true);
assert.strictEqual(p.length, 2, JSON.stringify(p));

// keepLead=false(텍스트만 모드) — 번호는 이미 라벨로 떼어진 뒤 들어온다
p = splitSentences('네가 유대인들의 왕이냐 하니', false);
assert.strictEqual(p.length, 1, JSON.stringify(p));

console.log('✔ splitSentences OK');
