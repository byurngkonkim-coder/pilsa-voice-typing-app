// smartSplit 이 문장을 원문에 없는 위치에서 쪼개지 않는지 검사.
// 실행: node scripts/test_smart_split.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const m = src.match(/const SPLIT_SLACK[\s\S]*?function smartSplit\(text, maxChars, legacy\) \{[\s\S]*?\n    \}/);
assert(m, 'script.js에서 smartSplit 블록을 찾지 못했습니다');
const ctx = {};
new Function('ctx', m[0] + '\nctx.smartSplit=smartSplit;')(ctx);
const { smartSplit } = ctx;

const MAX = 40;   // 양면 보기

// 사용자가 신고한 실제 문장들 — 한 블럭으로 남아야 한다
for (const s of [
  '하늘의 날짐승들도 그것들 곁에 자기 처소를 마련하고 가지들 사이에서 지저귀리로다.',        // 43자
  '그분께서 자신의 방들에서부터 산들에 물을 부어 주시니 땅이 주께서 행하시는 일들의 열매로 만족하나이다.',  // 55자
  '그분께서 가축이 먹을 풀과 사람이 쓸 채소를 자라게 하시며 땅에서 음식이 나게 하시되',       // 47자
  '사람의 마음을 즐겁게 하는 포도즙과 사람의 얼굴을 빛나게 하는 기름과 사람의 심장을 강하게 하는 빵이 나게 하시는도다.', // 66자
]) {
  assert.deepStrictEqual(smartSplit(s, MAX), [s], `쪼개지면 안 되는 문장: ${s}`);
}

// 정말 긴 문장은 균등 분할 — 끝에 토막 블럭이 남지 않아야 한다
const long = '주께서 그것들에게 주시면 그것들이 모이고 주께서 주의 손을 여시면 그것들이 좋은 것으로 채워지며 '
           + '주께서 주의 얼굴을 숨기시면 그것들이 소동하고 주께서 그것들의 숨을 거두어가시면 그것들이 죽어 자기들의 먼지로 돌아가나이다';
const parts = smartSplit(long, MAX);
assert(parts.length > 1, '2배(80자)를 넘는 문장은 분할되어야 한다');
assert.strictEqual(parts.join(' '), long, '분할 후 합치면 원문과 같아야 한다');
const shortest = Math.min(...parts.map(p => p.length));
const longest  = Math.max(...parts.map(p => p.length));
assert(shortest > longest / 2, `토막 블럭 발생 — 조각 길이 ${parts.map(p=>p.length)}`);

console.log('OK', parts.map(p => p.length));
