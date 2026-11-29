// voiceAmen 테스트 — 다음 칸으로 넘어갈 때 "아멘" 을 말하고, 그동안 마이크를 끈 뒤 다시 켠다
const fs = require('fs');
const assert = require('assert');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'script.js'), 'utf8');

const s = src.indexOf('    let voiceSpeaking = false;');
const e = src.indexOf('// ── 음성필사 상태 끝', s);
assert(s > 0 && e > s, '함수 추출 실패');

const log = [];
let utter = null;
global.window = { speechSynthesis: true };
global.speechSynthesis = { cancel(){ log.push('cancel'); }, speak(u){ utter = u; log.push('speak:' + u.text); } };
global.SpeechSynthesisUtterance = function(t){ this.text = t; };
global.document = { getElementById: () => null };
const timers = [];
global.setTimeout = fn => timers.push(fn);

const env = eval(`(() => { let voiceOn = true;
    let voiceRec = { abort(){ log.push('abort'); }, start(){ log.push('start'); } };
    ${src.slice(s, e)}
    return { voiceAmen, speaking: () => voiceSpeaking, stop(){ voiceOn = false; } }; })()`);

// 말하기 전에 마이크를 끄고, 말하는 동안은 speaking 표시
env.voiceAmen();
assert.deepStrictEqual(log, ['abort', 'cancel', 'speak:아멘']);
assert.strictEqual(utter.lang, 'ko-KR');
assert.strictEqual(env.speaking(), true);

// 다 말하면 마이크를 다시 켠다 — 안전망 타이머가 뒤늦게 와도 두 번 켜지 않는다
utter.onend();
assert.strictEqual(env.speaking(), false);
timers.forEach(fn => fn());
assert.deepStrictEqual(log.filter(x => x === 'start'), ['start']);

// 말하는 중에 음성필사를 멈추면 다시 켜지 않는다
log.length = 0; timers.length = 0;
env.voiceAmen(); env.stop(); utter.onend();
assert(!log.includes('start'));

// onend 가 "아멘" 중에는 다시 시작하지 않도록 막혀 있는지
assert(/voiceRec\.onend = \(\) => \{\s*if\(!voiceOn \|\| voiceSpeaking\) return;/.test(src), 'onend 가드 없음');

console.log('test_voice_amen: OK');
