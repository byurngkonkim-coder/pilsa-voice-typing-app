// 음성필사 효과음·인식 언어 테스트
//  - voiceAmen: "아멘" 을 말하는 동안 마이크를 끄고, 다 말하면 다시 켠다
//  - voiceLang: 조회글이 영어면 en-US 로 듣는다
//  - voiceCue: 설정(amen/ding/off)에 따라 소리를 고른다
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
global.document = { getElementById: () => null, body: { dataset: {} } };
const timers = [];
global.setTimeout = fn => timers.push(fn);

const env = eval(`(() => { let voiceOn = true, voiceSessionDone = false, voiceInterim = '';
    let sentences = ['태초에 하나님이 천지를 창조하시니라', 'In the beginning, God created the heavens and the earth.'];
    let currentIndex = 0;
    let voiceRec = { lang: '', abort(){ log.push('abort'); }, start(){ log.push('start:' + this.lang); } };
    ${src.slice(s, e)}
    return { voiceAmen, voiceCue, voiceLang, speaking: () => voiceSpeaking, stop(){ voiceOn = false; },
             go(i){ currentIndex = i; }, rec: () => voiceRec, setAudio(a){ voiceAudio = a; }, setBuf(b){ voiceAmenBuf = b; },
             setDone(v){ voiceSessionDone = v; }, done: () => voiceSessionDone }; })()`);

// ── 언어 판정
assert.strictEqual(env.voiceLang('태초에 하나님이 천지를 창조하시니라'), 'ko-KR');
assert.strictEqual(env.voiceLang('In the beginning, God created'), 'en-US');
assert.strictEqual(env.voiceLang('요한복음 3:16 (John 3:16)'), 'ko-KR');   // 한글이 더 많으면 한국어
assert.strictEqual(env.voiceLang(''), 'ko-KR');

// ── 아멘: 말하기 전에 마이크를 끄고, 말하는 동안은 speaking 표시
env.voiceAmen();
assert.deepStrictEqual(log, ['abort', 'speak:아멘']);   // 말하는 중이 아니면 cancel 하지 않는다(시작 지연 방지)
assert.strictEqual(utter.lang, 'ko-KR');
assert(utter.pitch < 1 && utter.rate < 1, '묵직한 음성: 음높이·속도를 낮춘다');
assert.strictEqual(env.speaking(), true);

// 다 말하면 마이크를 다시 켠다 — 안전망 타이머가 뒤늦게 와도 두 번 켜지 않는다
utter.onend();
assert.strictEqual(env.speaking(), false);
timers.forEach(fn => fn());
assert.deepStrictEqual(log.filter(x => x.startsWith('start')), ['start:ko-KR']);

// 끝까지 읽어 확정된 마디(voiceSessionDone=true) 도중에 아멘이 나와도, 다시 들을 때는 새 마디로 받는다.
// 표시를 그대로 두면 다음 칸 말의 결과를 모두 버려 칸을 눌러야 입력됐다.
log.length = 0; timers.length = 0;
env.setDone(true); env.voiceAmen(); utter.onend();
assert.strictEqual(env.done(), false, '아멘 뒤 재시작할 때 voiceSessionDone 을 풀어야 한다');

// 영어 칸에서는 "Amen" 을 영어 음성으로 말하고, 영어로 다시 듣는다
log.length = 0; timers.length = 0;
env.go(1); env.voiceAmen();
assert.strictEqual(utter.text, 'Amen'); assert.strictEqual(utter.lang, 'en-US');
utter.onend();
assert.deepStrictEqual(log.filter(x => x.startsWith('start')), ['start:en-US']);

// ── 효과음 설정
// 끄기: 소리 없음, 언어가 같으면 마이크도 그대로
log.length = 0; document.body.dataset.sound = 'off';
env.rec().lang = 'en-US'; env.go(1); env.voiceCue();
assert.deepStrictEqual(log, []);
// 끄기 + 다음 칸 언어가 바뀜 → 듣던 마디를 끊어 새 언어로 다시 듣게 한다
env.go(0); env.voiceCue();
assert.deepStrictEqual(log, ['abort']);
// 띵: 아멘을 말하지 않고 짧은 소리만
log.length = 0; document.body.dataset.sound = 'ding';
const osc = { frequency: {}, connect(){}, start(){ log.push('ding'); }, stop(){} };
env.setAudio({ currentTime: 0, destination: {}, createOscillator: () => osc,
    createGain: () => ({ gain: { setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} }) });
env.rec().lang = 'ko-KR'; env.voiceCue();
assert.deepStrictEqual(log, ['ding']);
// 설정이 없으면(처음 쓰는 사람) 아멘
log.length = 0; delete document.body.dataset.sound; env.voiceCue();
assert(log.includes('speak:아멘'));
utter.onend();

// ── 효과음 크기: 설정이 없으면 보통, 작게/크게는 아멘 볼륨에 반영
assert.strictEqual(utter.volume, 0.7);
document.body.dataset.soundVol = 'small'; env.voiceAmen(); assert.strictEqual(utter.volume, 0.35); utter.onend();
document.body.dataset.soundVol = 'large'; env.voiceAmen(); assert.strictEqual(utter.volume, 1); utter.onend();
// 띵 크기도 설정을 따른다
let dingGain = null; document.body.dataset.sound = 'ding'; document.body.dataset.soundVol = 'small';
env.setAudio({ currentTime: 0, destination: {}, createOscillator: () => osc,
    createGain: () => ({ gain: { setValueAtTime(v){ dingGain = v; }, exponentialRampToValueAtTime(){} }, connect(){} }) });
env.voiceCue(); assert.strictEqual(dingGain, 0.08);
delete document.body.dataset.sound; delete document.body.dataset.soundVol;

// 남성 음성이 있으면 그 음성을 고르고, 여성 음성은 고르지 않는다
const voices = [{ name: 'Korean Female', lang: 'ko-KR' }, { name: 'Korean Male', lang: 'ko_KR' }, { name: 'English Male', lang: 'en-US' }];
speechSynthesis.getVoices = () => voices;
env.go(0); env.voiceAmen(); assert.strictEqual(utter.voice, voices[1]); utter.onend();
env.go(1); env.voiceAmen(); assert.strictEqual(utter.voice, voices[2]); utter.onend();
speechSynthesis.getVoices = () => [voices[0]];
env.go(0); env.voiceAmen(); assert.strictEqual(utter.voice, undefined); utter.onend();
// 말하는 중이면 끊고 새로 말한다
speechSynthesis.speaking = true; log.length = 0; env.voiceAmen();
assert.deepStrictEqual(log, ['abort', 'cancel', 'speak:아멘']); utter.onend();
speechSynthesis.speaking = false; delete speechSynthesis.getVoices;

// ── 녹음 파일을 불러왔으면 TTS 대신 그 파일을 재생하고, 재생이 끝나면 마이크를 다시 켠다
{
    let src = null, gainV = null;
    env.setAudio({ destination: {},
        createBufferSource: () => (src = { connect(){}, start(){ log.push('play'); } }),
        createGain: () => ({ gain: { set value(v){ gainV = v; } }, connect(){} }) });
    env.setBuf({ duration: 1.15 });
    log.length = 0; timers.length = 0; env.go(0); env.voiceAmen();
    assert.deepStrictEqual(log, ['abort', 'play']);          // TTS 로 말하지 않는다
    assert.strictEqual(gainV, 0.7);                           // 효과음 크기(보통) 반영
    assert.strictEqual(env.speaking(), true);
    src.onended();
    assert.strictEqual(env.speaking(), false);
    assert.deepStrictEqual(log.filter(x => x.startsWith('start')), ['start:ko-KR']);
    env.setBuf(null); env.setAudio(null);
}
const fsx = require('fs'), px = require('path');
assert(fsx.existsSync(px.join(__dirname, '..', 'assets', 'amen.mp3')), 'assets/amen.mp3 없음');
assert(src.includes("fetch('assets/amen.mp3')"), '녹음 파일을 미리 불러오지 않음');

// 말하는 중에 음성필사를 멈추면 다시 켜지 않는다
log.length = 0; timers.length = 0;
env.voiceAmen(); env.stop(); utter.onend();
assert(!log.some(x => x.startsWith('start')));

// ── 칸을 누르면 초기화: 입력칸·받아 적은 말을 비우고, 듣던 마디를 끊는다
const env2 = eval(`(() => { let voiceOn = true, voiceSessionDone = false, voiceFinal = '딸려온 말', voiceInterim = '인식 중', voiceTimer = null;
    let sentences = ['가나다'], currentIndex = 0;
    const inp = { value: '딸려온 말', closest: () => null };
    const document = { getElementById: () => inp, body: { dataset: {} } };
    const validated = []; const validateInput = (i, t) => validated.push([i, t]); const syncOneInput = () => {};
    let voiceRec = { lang: '', abort(){ log.push('abort'); }, start(){} };
    ${src.slice(s, e)}
    return { voiceReset, voiceAmen, inp, validated, st: () => ({ voiceFinal, voiceInterim, voiceSessionDone }), setDone(v){ voiceSessionDone = v; } }; })()`);
log.length = 0;
env2.voiceReset();
assert.strictEqual(env2.inp.value, '');
assert.deepStrictEqual(env2.st(), { voiceFinal: '', voiceInterim: '', voiceSessionDone: true });
assert.deepStrictEqual(env2.validated, [[0, '']]);
assert.deepStrictEqual(log, ['abort']);
// "아멘" 중에 누르면 마이크는 이미 꺼져 있으므로 다시 끊지 않고, 새로 들을 결과도 막지 않는다
env2.setDone(false); env2.voiceAmen(); log.length = 0;
env2.voiceReset();
assert.deepStrictEqual(log, []);
assert.strictEqual(env2.st().voiceSessionDone, false);

// 지금 칸·다른 칸을 누를 때 모두 초기화하는지
const act = src.slice(src.indexOf('    function activateInput(index){'), src.indexOf('    //  입력 처리'));
assert.strictEqual((act.match(/if\(voiceOn\) voiceReset\(\);/g) || []).length, 2, 'activateInput 의 voiceReset 호출 2곳');

// onend 가 "아멘" 중에는 다시 시작하지 않도록 막혀 있는지
assert(/voiceRec\.onend = \(\) => \{\s*if\(!voiceOn \|\| voiceSpeaking\) return;/.test(src), 'onend 가드 없음');
// 문장을 끝까지 읽어 확정되면 1초 침묵을 기다리지 않고 바로 넘긴다
assert(/setTimeout\(voiceCheckAdvance, full \? 0 : VOICE_SILENCE_MS\)/.test(src), '끝까지 읽으면 즉시 이동 없음');
// 설정창에 효과음 선택이 있는지
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
assert(html.includes('data-key="soundVol"'), '크기 설정 없음');
for(const v of ['amen', 'ding', 'off']) assert(new RegExp(`data-key="sound"[\\s\\S]*data-v="${v}"`).test(html), '설정 버튼 없음: ' + v);

console.log('test_voice_amen: OK');
