// 보관 텍스트(activeSentencePartial*)가 주인 문장 밖으로 새지 않는지 검사.
// 실행: node scripts/test_partial_ownership.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const m = src.match(/let activeSentencePartialText[\s\S]*?function peekPartial\(index\)\{[\s\S]*?\n    \}/);
assert(m, 'script.js에서 partial 헬퍼 블록을 찾지 못했습니다');

const ctx = {};
new Function('ctx', m[0] + '\nctx.keepPartial=keepPartial;ctx.clearPartial=clearPartial;ctx.peekPartial=peekPartial;')(ctx);
const { keepPartial, clearPartial, peekPartial } = ctx;

// 주인 문장에만 되돌아온다
keepPartial('셀라.', 12);
assert.strictEqual(peekPartial(12), '셀라.');
assert.strictEqual(peekPartial(13), '', '다른 문장에 사전 입력값이 새면 안 된다');

// 소비 후에는 남지 않는다
clearPartial();
assert.strictEqual(peekPartial(12), '');

// 빈 텍스트는 주인을 만들지 않는다 (index 0이 얻어걸리지 않도록)
keepPartial('', 0);
assert.strictEqual(peekPartial(0), '');
assert.strictEqual(peekPartial(-1), '');

console.log('OK');
