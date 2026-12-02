// splitVoiceText 테스트 — 음성필사 자동 다음 칸 판정 (조회글 길이 80% 이상이면 이동, 넘친 말은 이월)
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'script.js'), 'utf8');

const s = src.indexOf('const VOICE_ADVANCE_RATIO');
const e = src.indexOf('// ── 음성필사 상태', s);
assert(s > 0 && e > s, '함수 추출 실패');
// plainText 대역: 괄호 묶음·인용부호 제거 (실제 규칙의 축소판 — 판정 함수가 plainText 를 거치는지 확인용)
const plainText = t => String(t || '').replace(/\([^)\n]*\)/g, '').replace(/["“”'‘’]/g, '').replace(/ {2,}/g, ' ').trim();
const splitVoiceText = eval('(() => {' + src.slice(s, e) + ' return splitVoiceText; })()');

const T = '하늘은 스스로 돕는 자를 돕는다';   // 공백 제외 13자

// 80% 미만 → 아직 이동하지 않음
assert.strictEqual(splitVoiceText('하늘은 스스로', T), null);
assert.strictEqual(splitVoiceText('', T), null);

// 정확히 다 읽음 → 전부 이 칸, 이월 없음
assert.deepStrictEqual(splitVoiceText('하늘은 스스로 돕는 자를 돕는다', T),
    { take: '하늘은 스스로 돕는 자를 돕는다', rest: '' });

// 10/13 = 77% → 아직 이동하지 않음 (끝 어절을 읽기 전 멈칫)
assert.strictEqual(splitVoiceText('하늘은 스스로 돕는 자를', T), null);

// 12/13 = 92% (끝 어절 인식이 조금 다름) → 이동
assert.deepStrictEqual(splitVoiceText('하늘은 스스로 돕는 자를 돕는', T),
    { take: '하늘은 스스로 돕는 자를 돕는', rest: '' });

// 다음 문장까지 이어 읽음 → 조회글 길이를 채운 뒤의 어절은 다음 칸으로 이월
assert.deepStrictEqual(splitVoiceText('하늘은 스스로 돕는 자를 돕는다 시간은 금이다', T),
    { take: '하늘은 스스로 돕는 자를 돕는다', rest: '시간은 금이다' });

// 조회글의 괄호·인용부호는 길이에서 뺀다 → 괄호를 안 읽어도 이동
assert.deepStrictEqual(splitVoiceText('하늘은 스스로 돕는 자를 돕는다', '"하늘은(天) 스스로 돕는 자를 돕는다"'),
    { take: '하늘은 스스로 돕는 자를 돕는다', rest: '' });

// 조회글의 문장부호는 길이에서 뺀다 → 마침표 때문에 다음 문장 첫 어절을 끌어오지 않음 (브라우저 모의 시험에서 발견)
assert.deepStrictEqual(splitVoiceText('하늘은 스스로 돕는 자를 돕는다 시간은', '하늘은 스스로 돕는 자를 돕는다.'),
    { take: '하늘은 스스로 돕는 자를 돕는다', rest: '시간은' });

// 여분 공백 정리
assert.deepStrictEqual(splitVoiceText('  하늘은  스스로 돕는 자를 돕는다 ', T),
    { take: '하늘은 스스로 돕는 자를 돕는다', rest: '' });

// 조회글이 비어 있으면(제목 등) 판정하지 않음
assert.strictEqual(splitVoiceText('아무 말', ''), null);

console.log('test_voice_advance: OK');
