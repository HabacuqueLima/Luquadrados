(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const levelEl = document.getElementById('level');
  const livesEl = document.getElementById('lives');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const titleEl = document.getElementById('overlay-title');
  const copyEl = document.getElementById('overlay-copy');
  const eyebrowEl = document.getElementById('eyebrow');
  const hintEl = document.getElementById('overlay-hint');
  const mainButton = document.getElementById('main-button');
  const soundButton = document.getElementById('sound-toggle');

  const W = canvas.width;
  const H = canvas.height;
  const INK = '#111925';
  const PAPER = '#e8dfca';
  const COLORS = ['#d94b36', '#d69a3b', '#4c8880', '#526b91'];
  const keys = Object.create(null);
  const paddle = { w: 142, h: 13, x: W / 2 - 71, y: 548, targetX: W / 2 - 71, speed: 760 };
  const ballRadius = 8;
  let ball = { x: W / 2, y: paddle.y - ballRadius - 2, vx: 0, vy: 0, speed: 390 };
  let bricks = [];
  let particles = [];
  let drops = [];
  let score = 0;
  let best = 0;
  let lives = 3;
  let stage = 1;
  let state = 'title';
  let muted = false;
  let audio = null;
  let lastTime = 0;
  let pointerDown = false;
  let paddleBoost = 0;
  let ballSlow = 0;
  let ballRotation = 0;

  try { best = Number(localStorage.getItem('luquadradosBest') || 0); } catch (_) {}

  function sound(freq = 440, duration = 0.07, type = 'triangle', volume = 0.025) {
    if (muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!audio) audio = new AC();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audio.currentTime);
      gain.gain.setValueAtTime(0.0001, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(volume, audio.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
      osc.connect(gain); gain.connect(audio.destination);
      osc.start(); osc.stop(audio.currentTime + duration + 0.02);
    } catch (_) {}
  }

  function scoreText(n) { return String(n).padStart(6, '0'); }

  function updateHud() {
    scoreEl.textContent = scoreText(score);
    levelEl.textContent = String(stage).padStart(2, '0');
    livesEl.textContent = '● '.repeat(lives).trim() + (lives < 3 ? ' ○'.repeat(3 - lives) : '');
    bestEl.textContent = scoreText(best);
  }

  function showOverlay(type) {
    overlay.classList.remove('hidden');
    if (type === 'title') {
      eyebrowEl.textContent = 'LUQUADRADOS ARCADE';
      titleEl.textContent = 'LUQUADRADOS';
      copyEl.textContent = 'Quebre os quadrados. Mantenha a bola em jogo.';
      mainButton.textContent = 'COMEÇAR';
      hintEl.textContent = 'SETA ↑ PARA LANÇAR';
    } else if (type === 'pause') {
      eyebrowEl.textContent = 'PAUSE / 一時停止';
      titleEl.textContent = 'PAUSA';
      copyEl.textContent = 'O padrão espera.';
      mainButton.textContent = 'CONTINUAR';
      hintEl.textContent = 'PRESSIONE P PARA VOLTAR';
    } else if (type === 'over') {
      eyebrowEl.textContent = 'END OF RUN';
      titleEl.textContent = 'FIM DE JOGO';
      copyEl.textContent = `Pontuação ${scoreText(score)} · Stage ${String(stage).padStart(2, '0')}`;
      mainButton.textContent = 'JOGAR DE NOVO';
      hintEl.textContent = 'TENTE MAIS UMA VEZ';
    } else if (type === 'clear') {
      eyebrowEl.textContent = 'PATTERN CLEARED';
      titleEl.textContent = 'STAGE CLEAR';
      copyEl.textContent = 'A próxima camada já está pronta.';
      mainButton.textContent = 'CONTINUAR';
      hintEl.textContent = 'SETA ↑ PARA LANÇAR';
    }
  }
  function hideOverlay() { overlay.classList.add('hidden'); }

  function buildBricks() {
    bricks = [];
    const cols = 10;
    const rows = Math.min(5 + Math.floor((stage - 1) / 2), 8);
    const bw = 78;
    const bh = 25;
    const gx = 8;
    const gy = 9;
    const startX = (W - (cols * bw + (cols - 1) * gx)) / 2;
    const startY = 88;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // The rows shift slightly on every stage, like offset printed layers.
        const stagger = (r % 2) * 8 + ((stage - 1) % 3) * 3;
        const tough = stage > 1 && r < Math.min(2, Math.floor(stage / 2));
        bricks.push({
          x: startX + c * (bw + gx) + stagger,
          y: startY + r * (bh + gy),
          w: bw, h: bh,
          hp: tough ? 2 : 1,
          maxHp: tough ? 2 : 1,
          color: COLORS[(r + c + stage - 1) % COLORS.length],
          alive: true,
          seed: Math.random() * Math.PI * 2
        });
      }
    }
  }

  function resetBall() {
    paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.targetX));
    ball = { x: paddle.x + paddle.w / 2, y: paddle.y - ballRadius - 2, vx: 0, vy: 0, speed: 390 + (stage - 1) * 18 };
    state = 'ready';
  }

  function newGame() {
    score = 0; lives = 3; stage = 1; particles = []; drops = [];
    paddle.w = 142; paddleBoost = 0; ballSlow = 0;
    paddle.x = W / 2 - paddle.w / 2;
    paddle.targetX = paddle.x;
    buildBricks(); resetBall(); hideOverlay(); updateHud();
    sound(510, .12, 'sine', .035);
  }

  function launch() {
    if (state !== 'ready') return;
    state = 'play';
    const a = (Math.random() - .5) * .5;
    ball.vx = Math.sin(a) * ball.speed;
    ball.vy = -Math.cos(a) * ball.speed;
    sound(620, .07, 'triangle');
  }

  function addScore(value) {
    score += value;
    if (score > best) {
      best = score;
      try { localStorage.setItem('luquadradosBest', String(best)); } catch (_) {}
    }
    updateHud();
  }

  function burst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 50 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .3 + Math.random() * .38, max: .68, color, size: 2 + Math.random() * 3, angle: Math.random() * 6 });
    }
  }

  function dropPower(x, y) {
    const roll = Math.random();
    if (roll > .22) return;
    drops.push({ x, y, vy: 105, type: roll < .11 ? 'wide' : 'slow', size: 12, life: 8 });
  }

  function loseLife() {
    lives--;
    updateHud();
    sound(145, .24, 'sawtooth', .04);
    if (lives <= 0) { state = 'over'; showOverlay('over'); }
    else resetBall();
  }

  function nextStage() {
    stage++;
    drops = [];
    buildBricks();
    paddle.w = Math.max(112, 142 - (stage - 1) * 3);
    resetBall(); updateHud();
    state = 'ready'; showOverlay('clear');
    sound(760, .18, 'sine', .04);
  }

  function collideBricks() {
    for (const b of bricks) {
      if (!b.alive) continue;
      const px = Math.max(b.x, Math.min(ball.x, b.x + b.w));
      const py = Math.max(b.y, Math.min(ball.y, b.y + b.h));
      const dx = ball.x - px;
      const dy = ball.y - py;
      if (dx * dx + dy * dy > ballRadius * ballRadius) continue;
      if (Math.abs(dx) > Math.abs(dy)) ball.vx *= -1;
      else ball.vy *= -1;
      b.hp--;
      if (b.hp <= 0) {
        b.alive = false;
        addScore(10 * b.maxHp);
        burst(px, py, b.color, 9);
        dropPower(b.x + b.w / 2, b.y + b.h / 2);
        sound(370 + Math.random() * 260, .055, 'triangle');
      } else {
        addScore(4);
        sound(240, .05, 'sine');
      }
      return;
    }
  }

  function update(dt) {
    if (state !== 'play' && state !== 'ready') return;
    ballRotation += dt * 4.8;
    if (keys.ArrowLeft || keys.a || keys.A) paddle.targetX -= paddle.speed * dt;
    if (keys.ArrowRight || keys.d || keys.D) paddle.targetX += paddle.speed * dt;
    paddle.targetX = Math.max(0, Math.min(W - paddle.w, paddle.targetX));
    paddle.x += (paddle.targetX - paddle.x) * Math.min(1, dt * 18);

    if (state === 'ready') {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = paddle.y - ballRadius - 2;
    } else {
      const oldY = ball.y;
      const speedScale = ballSlow > 0 ? .78 : 1;
      ball.x += ball.vx * dt * speedScale;
      ball.y += ball.vy * dt * speedScale;
      if (ball.x - ballRadius <= 0) { ball.x = ballRadius; ball.vx = Math.abs(ball.vx); sound(170, .03, 'sine', .012); }
      if (ball.x + ballRadius >= W) { ball.x = W - ballRadius; ball.vx = -Math.abs(ball.vx); sound(170, .03, 'sine', .012); }
      if (ball.y - ballRadius <= 0) { ball.y = ballRadius; ball.vy = Math.abs(ball.vy); sound(170, .03, 'sine', .012); }

      if (ball.vy > 0 && oldY + ballRadius <= paddle.y && ball.y + ballRadius >= paddle.y && ball.x >= paddle.x - ballRadius && ball.x <= paddle.x + paddle.w + ballRadius) {
        const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
        const angle = hit * 1.12;
        const speed = Math.min(720, Math.hypot(ball.vx, ball.vy) * 1.012);
        ball.vx = Math.sin(angle) * speed;
        ball.vy = -Math.cos(angle) * speed;
        ball.y = paddle.y - ballRadius - 1;
        sound(290 + Math.abs(hit) * 190, .065, 'triangle');
      }
      collideBricks();
      if (ball.y - ballRadius > H) loseLife();
      if (state === 'play' && bricks.every(b => !b.alive)) nextStage();
    }

    if (paddleBoost > 0) paddleBoost -= dt;
    if (ballSlow > 0) ballSlow -= dt;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.y += d.vy * dt; d.life -= dt;
      if (d.y + d.size >= paddle.y && d.y - d.size <= paddle.y + paddle.h && d.x >= paddle.x - d.size && d.x <= paddle.x + paddle.w + d.size) {
        if (d.type === 'wide') { paddleBoost = 9; paddle.w = 190; }
        else ballSlow = 7;
        burst(d.x, d.y, d.type === 'wide' ? '#d69a3b' : '#4c8880', 12);
        sound(650, .13, 'sine', .035);
        drops.splice(i, 1);
      } else if (d.y > H + 20 || d.life <= 0) drops.splice(i, 1);
    }
    if (paddleBoost <= 0 && paddle.w > Math.max(112, 142 - (stage - 1) * 3)) {
      paddle.w = Math.max(112, 142 - (stage - 1) * 3);
      paddle.targetX = Math.min(paddle.targetX, W - paddle.w);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.12, dt); p.vy *= Math.pow(.12, dt); p.angle += dt * 5; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  }

  function drawBackground() {
    ctx.fillStyle = '#17202b'; ctx.fillRect(0, 0, W, H);
    // Offset print-grid and quiet paper grain.
    ctx.strokeStyle = 'rgba(232,223,202,.08)'; ctx.lineWidth = 1;
    for (let x = 24; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 24; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.save();
    ctx.globalAlpha = .12; ctx.strokeStyle = '#d69a3b'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(800, 470, 95 + i * 22, Math.PI * 1.05, Math.PI * 1.9); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = 'rgba(217,75,54,.09)'; ctx.beginPath(); ctx.arc(820, 470, 54, 0, Math.PI * 2); ctx.fill();
    // Tiny registration marks in the corners.
    ctx.strokeStyle = 'rgba(232,223,202,.3)'; ctx.lineWidth = 1;
    [[22,22],[W-22,22],[22,H-22],[W-22,H-22]].forEach(([x,y]) => {
      ctx.beginPath(); ctx.moveTo(x-6,y); ctx.lineTo(x+6,y); ctx.moveTo(x,y-6); ctx.lineTo(x,y+6); ctx.stroke();
    });
  }

  function drawBricks() {
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.save();
      ctx.shadowColor = b.color; ctx.shadowBlur = 10;
      ctx.fillStyle = b.color; roundRect(b.x, b.y, b.w, b.h, 3); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(17,25,37,.58)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10);
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(b.x + 7, b.y + 6, b.w - 14, 2);
      if (b.hp > 1) {
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(b.x + 12, b.y + b.h - 7); ctx.lineTo(b.x + b.w - 12, b.y + b.h - 7); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawPaddle() {
    ctx.save();
    ctx.shadowColor = '#e05a43'; ctx.shadowBlur = 13;
    ctx.fillStyle = '#d94b36';
    ctx.beginPath(); ctx.moveTo(paddle.x + 8, paddle.y); ctx.lineTo(paddle.x + paddle.w - 8, paddle.y); ctx.lineTo(paddle.x + paddle.w, paddle.y + paddle.h); ctx.lineTo(paddle.x, paddle.y + paddle.h); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#f0c77c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(paddle.x + 15, paddle.y + 4); ctx.lineTo(paddle.x + paddle.w - 15, paddle.y + 4); ctx.stroke();
    ctx.fillStyle = '#17202b'; ctx.fillRect(paddle.x + paddle.w / 2 - 3, paddle.y + 5, 6, 4);
    ctx.restore();
  }

  function drawBall() {
    ctx.save(); ctx.translate(ball.x, ball.y); ctx.rotate(ballRotation);
    ctx.shadowColor = '#f2d28f'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#f1d69c'; ctx.beginPath(); ctx.arc(0, 0, ballRadius, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#17202b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 5, -.9, 1.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(4, 4); ctx.stroke();
    ctx.restore();
  }

  function drawDrops() {
    for (const d of drops) {
      ctx.save(); ctx.translate(d.x, d.y);
      ctx.fillStyle = d.type === 'wide' ? '#d69a3b' : '#4c8880';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(0, 0, d.size, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = INK; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(d.type === 'wide' ? 'W' : 'S', 0, 1);
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.8); ctx.restore();
    }
  }

  function draw() {
    drawBackground(); drawBricks(); drawDrops(); drawParticles(); drawPaddle(); drawBall();
    if (state === 'ready') {
      ctx.fillStyle = 'rgba(232,223,202,.78)'; ctx.font = '11px "DM Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('↑  PARA LANÇAR', W / 2, 510); ctx.textAlign = 'left';
    }
  }

  function pointerToX(event) {
    const rect = canvas.getBoundingClientRect();
    return (event.clientX - rect.left) * W / rect.width;
  }
  canvas.addEventListener('pointerdown', event => {
    pointerDown = true; canvas.setPointerCapture?.(event.pointerId);
    paddle.targetX = Math.max(0, Math.min(W - paddle.w, pointerToX(event) - paddle.w / 2));
    if (state === 'ready') launch();
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', event => {
    if (!pointerDown && event.pointerType !== 'mouse') return;
    paddle.targetX = Math.max(0, Math.min(W - paddle.w, pointerToX(event) - paddle.w / 2));
  });
  canvas.addEventListener('pointerup', () => { pointerDown = false; });
  canvas.addEventListener('pointercancel', () => { pointerDown = false; });

  window.addEventListener('keydown', event => {
    if (['ArrowLeft','ArrowRight','ArrowUp'].includes(event.key)) event.preventDefault();
    keys[event.key] = true;
    if (event.key === 'ArrowUp' && state === 'ready') launch();
    if ((event.key === 'p' || event.key === 'P' || event.key === 'Escape') && state === 'play') { state = 'pause'; showOverlay('pause'); }
    else if ((event.key === 'p' || event.key === 'P' || event.key === 'Escape') && state === 'pause') { state = 'play'; hideOverlay(); }
  });
  window.addEventListener('keyup', event => { keys[event.key] = false; });
  window.addEventListener('blur', () => { for (const key in keys) keys[key] = false; if (state === 'play') { state = 'pause'; showOverlay('pause'); } });

  mainButton.addEventListener('click', () => {
    if (state === 'title' || state === 'over') newGame();
    else if (state === 'pause') { state = 'play'; hideOverlay(); }
    else if (state === 'ready') { hideOverlay(); }
  });
  soundButton.addEventListener('click', () => {
    muted = !muted;
    soundButton.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    soundButton.setAttribute('aria-pressed', String(!muted));
    if (!muted) sound(640, .08, 'sine');
  });

  function frame(time) {
    const dt = Math.min(.033, (time - lastTime) / 1000 || 0);
    lastTime = time;
    update(dt); draw(); requestAnimationFrame(frame);
  }
  updateHud(); showOverlay('title'); requestAnimationFrame(frame);
})();
