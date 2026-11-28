import { setupCamera } from './camera-controller.js';
import { motionDirection, requestMotionAccess } from './motion.js';
const $ = (id) => document.getElementById(id);
const views = ['intro', 'game', 'result'];
const moves = { left: { name: 'Step left', key: '← Left' }, right: { name: 'Step right', key: '→ Right' }, up: { name: 'Reach up', key: '↑ Up' }, down: { name: 'Dip down', key: '↓ Down' } };
const sequence = ['left', 'right', 'up', 'down', 'left', 'left', 'right', 'up', 'right', 'left', 'down', 'up', 'right', 'right', 'left', 'up', 'down', 'left', 'right', 'up', 'left', 'right', 'down', 'down', 'up', 'left', 'up', 'right', 'down', 'left', 'right', 'up'];
const beat = 60 / 112, interval = beat * 2, lead = beat * 4, duration = lead + sequence.length * interval;
let running = false, paused = false, elapsed = 0, origin = 0, raf = 0, score = 0, hits = 0, judged = new Set(), feedbackUntil = 0, lastBeat = -1, audio, muted = false;
function show(view) { views.forEach(v => $(v).hidden = v !== view); }
function time() { return elapsed + (running && !paused ? (performance.now() - origin) / 1000 : 0); }
function stars() { return Math.min(5, Math.floor(score / 3200 * 5)); }
function starText() { return '★'.repeat(stars()) + '☆'.repeat(5 - stars()); }
function updateScore() { $('score').textContent = String(score); $('stars').textContent = starText(); $('stars').setAttribute('aria-label', `${stars()} stars`); }
function tone(freq, start, length, type = 'sine', volume = .08) { if (!audio || muted)
    return; let o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(freq, start); g.gain.setValueAtTime(volume, start); g.gain.exponentialRampToValueAtTime(.001, start + length); o.connect(g).connect(audio.destination); o.start(start); o.stop(start + length); }
function playBeat(n) { if (!audio || muted)
    return; const t = audio.currentTime; tone(n % 4 === 0 ? 85 : 145, t, .12, 'sine', .14); if (n % 2)
    tone(650, t, .035, 'square', .025); if (n % 2 === 0) {
    const notes = [220, 277.18, 329.63, 415.3, 329.63, 277.18, 246.94, 329.63];
    tone(notes[Math.floor(n / 2) % notes.length], t, .22, 'triangle', .055);
} }
function start() { cancelAnimationFrame(raf); show('game'); running = true; paused = false; elapsed = 0; origin = performance.now(); score = 0; hits = 0; judged = new Set(); feedbackUntil = 0; lastBeat = -1; $('pause').textContent = 'Ⅱ Pause'; $('feedback').textContent = 'GET READY'; updateScore(); try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => { });
}
catch { } raf = requestAnimationFrame(frame); }
function pause() { if (!running)
    return; if (!paused) {
    elapsed = time();
    paused = true;
    cancelAnimationFrame(raf);
    $('pause').textContent = '▶ Resume';
    $('feedback').textContent = 'PAUSED';
}
else {
    paused = false;
    origin = performance.now();
    $('pause').textContent = 'Ⅱ Pause';
    $('feedback').textContent = 'GET READY';
    raf = requestAnimationFrame(frame);
} }
function finish() { camera.stop('Camera stopped after the track. Enable it again to play.'); running = false; cancelAnimationFrame(raf); $('finalScore').textContent = String(score); $('finalStars').textContent = starText(); $('finalStars').setAttribute('aria-label', `${stars()} stars`); $('summary').textContent = `${hits} of ${sequence.length} cues hit. Cue and timing score — your dancing is yours.`; show('result'); }
function frame() { if (!running || paused)
    return; const t = time(), b = Math.floor(t / beat); if (b !== lastBeat) {
    lastBeat = b;
    playBeat(b);
} ; if (t >= duration) {
    finish();
    return;
} const index = Math.floor((t - lead + interval / 2) / interval); const current = Math.max(0, Math.min(sequence.length - 1, index)); const active = index >= 0 && index < sequence.length; const move = sequence[current]; $('stage').className = 'stage ' + (active ? move : ''); $('move').textContent = active ? moves[move].name : 'Get ready'; $('moveKey').textContent = active ? moves[move].key : 'Follow the coach'; $('next').textContent = moves[sequence[active ? Math.min(current + 1, sequence.length - 1) : 0]].name; $('progress').style.width = Math.min(100, t / duration * 100) + '%'; if (active && t > lead + current * interval + .36 && !judged.has(current)) {
    judged.add(current);
    $('feedback').textContent = 'KEEP GOING';
    feedbackUntil = t + .5;
} if (t > feedbackUntil && active)
    $('feedback').textContent = ''; raf = requestAnimationFrame(frame); }
function hit(move) { if (!running || paused)
    return; const t = time(), index = Math.round((t - lead) / interval); if (index < 0 || index >= sequence.length || judged.has(index))
    return; const delta = Math.abs(t - (lead + index * interval)); if (delta > .36)
    return; judged.add(index); let message = 'TRY THE MOVE'; if (move === sequence[index]) {
    const points = delta <= .14 ? 100 : 60;
    score += points;
    hits++;
    message = points === 100 ? 'PERFECT!' : 'GOOD!';
    updateScore();
} $('feedback').textContent = message; feedbackUntil = t + .65; }
let motionEnabled = false, lastMotion = 0, motionDataSeen = false;
$('motion').addEventListener('click', async () => { if (motionEnabled) {
    window.removeEventListener('devicemotion', onMotion);
    motionEnabled = false;
    $('motion').textContent = 'Enable phone motion';
    $('motionStatus').textContent = 'Phone motion is off. Buttons and keys remain available.';
    return;
} const outcome = await requestMotionAccess(window); if (outcome !== 'granted') {
    $('motionStatus').textContent = outcome === 'denied' ? 'Motion permission was denied. Use buttons or arrow keys, or change browser permissions.' : 'Motion sensors are unavailable here. Use buttons or arrow keys.';
    return;
} motionDataSeen = false; window.addEventListener('devicemotion', onMotion); motionEnabled = true; setTimeout(() => { if (motionEnabled && !motionDataSeen)
    $('motionStatus').textContent = 'No usable motion data received. Check browser sensor settings or use buttons and keys.'; }, 5000); $('motion').textContent = 'Disable phone motion'; $('motionStatus').textContent = 'Motion enabled. Hold your phone upright in your right hand and move it in the cue direction on the beat. If it does not respond, use buttons.'; });
function onMotion(event) { if (event.acceleration && Number.isFinite(event.acceleration.x) && Number.isFinite(event.acceleration.y))
    motionDataSeen = true; if (!running || paused)
    return; const direction = motionDirection(event.acceleration); const now = performance.now(); if (direction && now - lastMotion > 350) {
    lastMotion = now;
    hit(direction);
} }
$('start').addEventListener('click', start);
$('again').addEventListener('click', start);
$('home').addEventListener('click', () => show('intro'));
$('pause').addEventListener('click', pause);
$('sound').addEventListener('click', () => { muted = !muted; $('sound').textContent = muted ? '♪ Sound off' : '♪ Sound on'; $('sound').setAttribute('aria-pressed', String(!muted)); if (!muted && audio)
    audio.resume().catch(() => { }); });
document.querySelectorAll('[data-move]').forEach(button => button.addEventListener('click', () => hit(button.dataset.move)));
document.addEventListener('keydown', e => { const keys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }; if (keys[e.key] && running) {
    e.preventDefault();
    if (!e.repeat)
        hit(keys[e.key]);
}
else if (e.key === 'Escape' && running)
    pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && running && !paused)
    pause(); });
const camera = setupCamera({ button: $('camera'), stopButton: $('stopCamera'), panel: $('cameraPanel'), video: $('cameraVideo'), dot: $('handDot'), status: $('cameraStatus'), live: $('cameraLive'), onMove: hit });
