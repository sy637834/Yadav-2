/* =====================================================================
   GARIMA — Bespoke Interactive Engine (14 Chapters + Archery Gate)
   ===================================================================== */
(() => {
  const TOTAL = 14;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;

  let cur = 1;
  let unlocked = false;
  let busy = false;
  let fwTimer = null;

  /* ---------------- Build Dock Dots ---------------- */
  const dockDots = $('#dockDots');
  for (let i = 1; i <= TOTAL; i++) {
    const b = document.createElement('button');
    b.className = 'dock-dot' + (i === 1 ? ' active' : '');
    b.setAttribute('aria-label', 'Chapter ' + i);
    b.addEventListener('click', () => go(i));
    dockDots.appendChild(b);
  }

  /* =================================================================
     1. INTERACTIVE PULL-BACK CUPID'S BOW & CRYSTAL HEART GATE
     ================================================================= */
  const arena = $('#archeryArena');
  const bowStringPath = $('#bowStringPath');
  const arrowGroup = $('#arrowGroup');
  const aimArc = $('#aimArc');
  const heartGroup = $('#heartGroup');
  const tensionLabel = $('#tensionLabel');
  const shootBtn = $('#shootBtn');

  let dragging = false;
  let startX = 0;
  let pull = 0;
  let fired = false;

  function setPull(p) {
    pull = Math.max(0, Math.min(1, p));
    const dx = pull * 44;
    bowStringPath.setAttribute('d', `M110 68 L${110 - dx} 150 L110 232`);
    arrowGroup.setAttribute('transform', `translate(${-dx}, 0)`);
    aimArc.setAttribute('stroke-opacity', String(0.35 + pull * 0.65));
    if (pull > 0.12) {
      tensionLabel.textContent = pull > 0.72
        ? 'RELEASE TO PIERCE THE HEART 💘'
        : `DRAWING GOLDEN BOW... ${Math.round(pull * 100)}%`;
    } else if (!fired) {
      tensionLabel.textContent = 'DRAG BOW BACK OR TAP BELOW TO SHOOT';
    }
  }

  arena.addEventListener('pointerdown', (e) => {
    if (fired) return;
    dragging = true;
    startX = e.clientX;
    arena.setPointerCapture(e.pointerId);
  });
  arena.addEventListener('pointermove', (e) => {
    if (!dragging || fired) return;
    const dist = Math.max(0, startX - e.clientX);
    setPull(dist / 95);
  });
  arena.addEventListener('pointerup', () => {
    if (!dragging || fired) return;
    dragging = false;
    fireArrow(pull > 0.25);
  });
  shootBtn.addEventListener('click', () => fireArrow(false));

  function fireArrow(alreadyPulled) {
    if (fired) return;
    fired = true;
    shootBtn.disabled = true;
    shootBtn.textContent = 'Arrow Piercing Heart... 💘';
    startAudio();

    const launchNow = () => {
      tensionLabel.textContent = "DIRECT HIT! UNLOCKING GARIMA'S WORLD ✨";
      bowStringPath.setAttribute('d', 'M110 68 L126 150 L110 232');
      setTimeout(() => bowStringPath.setAttribute('d', 'M110 68 L110 150 L110 232'), 110);
      aimArc.style.opacity = '0';
      playHarpGlide();

      const startTime = performance.now();
      const dur = 430;
      const fromX = -pull * 44;
      const toX = 212;
      const svgRect = $('#archerySvg').getBoundingClientRect();

      function step(now) {
        const t = Math.min(1, (now - startTime) / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        const curX = fromX + (toX - fromX) * ease;
        const arcY = -Math.sin(t * Math.PI) * 18;
        arrowGroup.setAttribute('transform', `translate(${curX.toFixed(1)}, ${arcY.toFixed(1)})`);

        const sx = svgRect.left + ((222 + curX) / 600) * svgRect.width;
        const sy = svgRect.top + ((150 + arcY) / 300) * svgRect.height;
        spawnSparks(sx, sy, 5, ['#fff2ce', '#f5d799', '#ff5e94']);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          const hx = svgRect.left + (435 / 600) * svgRect.width;
          const hy = svgRect.top + (150 / 300) * svgRect.height;
          heartGroup.classList.add('struck', 'heart-split');
          spawnShockwave(hx, hy, Math.max(W, H) * 0.6, '#f5d799');
          spawnShockwave(hx, hy, Math.max(W, H) * 0.36, '#ff5e94');
          spawnHeartBurst(hx, hy, 96);
          spawnPetals(hx, hy, 32);
          playChordFanfare();

          setTimeout(() => {
            $('#gate').classList.add('unlocked');
            document.body.classList.add('entered');
            unlocked = true;
            showChapter(1);
          }, 960);
        }
      }
      requestAnimationFrame(step);
    };

    if (alreadyPulled) {
      launchNow();
    } else {
      let f = 0;
      const drawAnim = setInterval(() => {
        f += 0.14;
        setPull(f);
        if (f >= 1) {
          clearInterval(drawAnim);
          setTimeout(launchNow, 90);
        }
      }, 28);
    }
  }

  /* =================================================================
     2. CHAPTER NAVIGATION & 14 UNIQUE CHAPTER FX
     ================================================================= */
  function showChapter(n) {
    const ch = $(`.chapter[data-ch="${n}"]`);
    if (!ch) return;
    $$('.chapter').forEach((c) => c.classList.remove('active', 'exit'));
    void ch.offsetWidth;
    ch.classList.add('active');
    ch.scrollTop = 0;

    cur = n;
    const title = ch.dataset.title || '';
    $('#chapterBadge').textContent = `${String(n).padStart(2, '0')} / ${TOTAL} · ${title}`;
    $('#ambientGlow').style.setProperty('--glow-a', ch.dataset.glowA || 'rgba(255,94,148,0.18)');
    $('#ambientGlow').style.setProperty('--glow-b', ch.dataset.glowB || 'rgba(245,215,153,0.14)');

    $$('.dock-dot').forEach((d, i) => d.classList.toggle('active', i + 1 === n));
    $('#prevBtn').disabled = n <= 1;
    $('#nextBtn').disabled = n >= TOTAL;

    if (n === 3) initScratchCard();
    if (n === 14) startFinaleFireworks(); else stopFinaleFireworks();

    triggerChapterFx(n);
  }

  function go(n) {
    if (!unlocked || busy || n < 1 || n > TOTAL || n === cur) return;
    busy = true;
    const old = $(`.chapter[data-ch="${cur}"]`);
    old.classList.add('exit');
    const sweep = $('#lightSweep');
    sweep.classList.remove('go');
    void sweep.offsetWidth;
    sweep.classList.add('go');

    playSoftChime(n > cur);
    spawnShockwave(W / 2, H / 2, Math.min(W, H) * 0.62, '#f5d799');

    setTimeout(() => {
      old.classList.remove('active', 'exit');
      showChapter(n);
      busy = false;
    }, reduced ? 40 : 440);
  }

  function triggerChapterFx(n) {
    const cx = W / 2, cy = H / 2;
    switch (n) {
      case 1: spawnSparks(cx, cy, 55, ['#fff2ce', '#f5d799', '#ff7aa2']); break;
      case 2: spawnPetals(cx, cy, 24); break;
      case 3: spawnGoldRain(55); break;
      case 4: for (let i = 0; i < 4; i++) setTimeout(spawnMeteor, i * 240); break;
      case 5: spawnHeartBurst(cx, cy, 46); break;
      case 6: spawnGoldRain(48); break;
      case 7: spawnPetals(cx, cy * 0.65, 28); break;
      case 8: spawnSparks(cx, cy, 48, ['#ff5e94', '#c77dff', '#fff2ce']); break;
      case 9: spawnShockwave(cx, cy, 260, '#7ee8fa'); spawnSparks(cx, cy, 36, ['#7ee8fa', '#f5d799']); break;
      case 10: spawnShockwave(cx, cy, 290, '#f5d799'); break;
      case 11: spawnGoldRain(36); break;
      case 12: spawnPetals(cx, cy, 32); break;
      case 13: spawnPetals(cx, 50, 34); spawnGoldRain(35); break;
      case 14: launchBigSalvo(); break;
    }
  }

  $('#prevBtn').addEventListener('click', () => go(cur - 1));
  $('#nextBtn').addEventListener('click', () => go(cur + 1));

  addEventListener('keydown', (e) => {
    if (!unlocked) {
      if ((e.key === 'Enter' || e.key === ' ') && !fired) { e.preventDefault(); fireArrow(false); }
      return;
    }
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
  });

  let swX = 0, swY = 0;
  addEventListener('touchstart', (e) => { swX = e.touches[0].clientX; swY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', (e) => {
    if (!unlocked || e.target.id === 'scratchCanvas') return;
    const dx = e.changedTouches[0].clientX - swX;
    const dy = e.changedTouches[0].clientY - swY;
    if (Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* =================================================================
     3. CHAPTER-SPECIFIC INTERACTIVE MECHANICS
     ================================================================= */

  // Ch 2: 3D Flip Cards
  function flipCard(card) {
    card.classList.toggle('flipped');
    const r = card.getBoundingClientRect();
    spawnSparks(r.left + r.width / 2, r.top + r.height / 2, 24, ['#f5d799', '#ff7aa2', '#ffffff']);
    playSoftChime(true);
    const flipped = $$('.flip-card.flipped').length;
    const status = $('#flipStatus');
    if (status) {
      status.textContent = flipped === 4
        ? 'All 4 facets unlocked — Garima is pure perfection ✨👑'
        : `${flipped} of 4 facets discovered`;
    }
  }

  // Ch 3: Gold-Foil Scratch Card
  let scratchInit = false;
  function initScratchCard() {
    const cv = $('#scratchCanvas');
    if (!cv || scratchInit) return;
    scratchInit = true;
    const rect = cv.parentElement.getBoundingClientRect();
    cv.width = Math.max(300, rect.width);
    cv.height = Math.max(220, rect.height);
    const ctx = cv.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    grad.addColorStop(0, '#c9963e');
    grad.addColorStop(0.35, '#f5d799');
    grad.addColorStop(0.65, '#d9a44a');
    grad.addColorStop(1, '#b87d28');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cv.width, cv.height);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 95; i++) {
      ctx.beginPath();
      ctx.arc(rand(0, cv.width), rand(0, cv.height), rand(1, 3), 0, 6.28);
      ctx.fill();
    }
    ctx.fillStyle = '#2d1405';
    ctx.font = '600 18px "Playfair Display", serif';
    ctx.textAlign = 'center';
    ctx.fillText("✦ RUB HERE TO REVEAL GARIMA'S SHAYARI ✦", cv.width / 2, cv.height / 2 + 6);

    let scratching = false;
    function scratchAt(clientX, clientY) {
      const b = cv.getBoundingClientRect();
      const x = ((clientX - b.left) / b.width) * cv.width;
      const y = ((clientY - b.top) / b.height) * cv.height;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.fill();
      spawnSparks(clientX, clientY, 2, ['#fff2ce', '#f5d799']);
    }

    cv.addEventListener('pointerdown', (e) => { scratching = true; scratchAt(e.clientX, e.clientY); });
    cv.addEventListener('pointermove', (e) => { if (scratching) scratchAt(e.clientX, e.clientY); });
    addEventListener('pointerup', () => { scratching = false; });
  }

  function clearScratch() {
    const cv = $('#scratchCanvas');
    if (cv) cv.classList.add('cleared');
    spawnGoldRain(45);
    playHarpGlide();
  }

  // Ch 4: Constellation Drawer
  let litStars = new Set();
  const starNotes = [
    '"Like the evening star, Garima brings calm wherever she shines."',
    '"Her sparkle outshines every constellation in the midnight sky."',
    '"Even the moon pauses to admire her effortless elegance."',
    '"The crown star — because Garima was born to stand above the rest." 👑',
    '"Gentle as starlight, unforgettable as a shooting star."',
    '"Every galaxy wishes it had a glow as pure as hers."',
    '"Crown complete! The entire sky bows to Queen Garima." ✨👑'
  ];

  function tapStar(idx) {
    litStars.add(idx);
    const line = $('#cl' + idx);
    if (line) line.classList.add('drawn');
    $('#constCaption').textContent = starNotes[idx] || starNotes[0];
    playSoftChime(true);
    spawnMeteor();
  }

  function completeConstellation() {
    for (let i = 0; i < 7; i++) setTimeout(() => tapStar(i), i * 125);
    setTimeout(() => {
      $('#constCaption').textContent = starNotes[6];
      spawnGoldRain(48);
    }, 960);
  }

  // Ch 5: Kinetic Smile Tags
  function pickTrait(btn, text) {
    $$('.kinetic-tag').forEach((b) => b.classList.remove('lit'));
    btn.classList.add('lit');
    $('#smileNote').textContent = text;
    const r = btn.getBoundingClientRect();
    spawnPetals(r.left + r.width / 2, r.top + r.height / 2, 14);
    playSoftChime(true);
  }

  // Ch 6: G-A-R-I-M-A Accordion Pillars
  function openPillar(el) {
    $$('.pillar').forEach((p) => p.classList.remove('open'));
    el.classList.add('open');
    const r = el.getBoundingClientRect();
    spawnSparks(r.left + r.width / 2, r.top + r.height / 2, 24, ['#f5d799', '#ff7aa2', '#ffffff']);
    playSoftChime(true);
  }

  // Ch 7: Wax-Sealed Royal Scroll
  function breakSeal() {
    const seal = $('#waxSeal');
    const r = seal.getBoundingClientRect();
    seal.classList.add('broken');
    $('#royalScroll').classList.add('unrolled');
    spawnSparks(r.left + r.width / 2, r.top + r.height / 2, 58, ['#ff5e94', '#f5d799', '#ffffff']);
    spawnPetals(r.left + r.width / 2, r.top + r.height / 2, 26);
    playChordFanfare();
  }

  // Ch 8: Rose-Gold Vinyl Turntable
  const trackLyrics = [
    '"Hawaon mein khushboo ghulti hai tere naam se, phoolon ne bhi seekha hai khilna teri muskaan se." 🎶',
    '"Tumhari aankhon mein ek aisi chamak aur gehrai hai, jise dekh kar har shayar ko nayi ghazal mil jaye." 🌙',
    '"Itni sadgi, itna noor aur itni nazakat — Garima, tumhara har andaaz hi laajawab hai." ✨',
    '"Kuch hasi aisi hoti hai jo seedha dil ko sukoon de jaye — Garima, tumhari hasi bilkul waisi hi hai." 💖'
  ];
  function selectTrack(btn, idx) {
    $$('.track-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    $('#vinylDisc').classList.remove('paused');
    $('#turntableWrap').classList.remove('paused');
    $('#trackLyric').textContent = trackLyrics[idx];
    playHarpGlide();
    spawnSparks(W / 2, H / 2, 26, ['#ff7aa2', '#f5d799']);
  }
  function toggleVinyl() {
    $('#vinylDisc').classList.toggle('paused');
    $('#turntableWrap').classList.toggle('paused');
    playSoftChime(true);
  }

  // Ch 9: Radiance Radar Scanner
  let radarDone = false;
  function runRadar() {
    if (radarDone) return;
    radarDone = true;
    const btn = $('#radarBtn');
    btn.disabled = true;
    btn.textContent = 'Scanning Aura... ✨';
    const arc = $('#radarArc');
    const num = $('#radarNum');
    const grid = $('#badgeGrid');
    playHarpGlide();

    let pct = 0;
    const timer = setInterval(() => {
      pct += Math.floor(rand(4, 9));
      if (pct >= 100) {
        pct = 100;
        clearInterval(timer);
        arc.style.strokeDashoffset = '0';
        num.textContent = '∞ %';
        grid.classList.add('show');
        btn.textContent = 'Certified One In A Billion 👑';
        const r = num.getBoundingClientRect();
        spawnHeartBurst(r.left + r.width / 2, r.top + r.height / 2, 60);
        playChordFanfare();
      } else {
        arc.style.strokeDashoffset = String(440 - (440 * pct) / 100);
        num.textContent = pct * 10 + '%';
      }
    }, 55);
  }

  // Ch 10: Diamond Prism Kaleidoscope (10 Praises)
  const prismPraises = [
    '"Garima, your grace speaks softly yet leaves the loudest impression in every room." ✨',
    '"Your smile alone has the power to turn the dullest day into pure liquid gold." 🌟',
    '"You carry dignity and warmth with an ease that makes everyone admire you." 👑',
    '"Your eyes hold a sparkle that even the brightest midnight stars envy." 🌙',
    '"Simplicity turns into high art the moment Garima wears it." 💎',
    '"Your kindness and genuine heart make you even more radiant on the inside." 💖',
    '"Every conversation with you feels lighter, warmer, and brighter." 🌸',
    '"Even silence feels peaceful and poetic whenever Garima is around." 🕊️',
    '"Your poise, confidence, and gentle spirit are truly one in a billion." ✨',
    '"In a world full of ordinary, Garima is effortlessly extraordinary." 🌹'
  ];
  let prismIdx = 0;
  let prismDeg = 0;
  function spinPrism() {
    prismIdx = (prismIdx + 1) % prismPraises.length;
    prismDeg += 90;
    const gem = $('#prismGem');
    gem.style.transform = `rotate(${prismDeg}deg) scale(1.12)`;
    setTimeout(() => { gem.style.transform = `rotate(${prismDeg}deg) scale(1)`; }, 320);
    $('#prismQuote').textContent = prismPraises[prismIdx];
    $('#prismCount').textContent = `PRAISE ${prismIdx + 1} OF ${prismPraises.length}`;
    const r = gem.getBoundingClientRect();
    spawnSparks(r.left + r.width / 2, r.top + r.height / 2, 36, ['#7ee8fa', '#f5d799', '#ff7aa2', '#ffffff']);
    playSoftChime(true);
  }

  // Ch 11: Interactive Sky Lanterns
  const lanternTags = ['Endless Smiles ✨', 'Pure Peace 🕊️', 'Every Dream Fulfilled 🌟', 'Eternal Grace 👑', 'Limitless Joy 💖', 'Always Shining 🌙'];
  let lanternCount = 0;
  function releaseLantern(e) {
    const field = $('#skyField');
    const r = field.getBoundingClientRect();
    const x = e && e.clientX ? e.clientX - r.left : rand(60, r.width - 60);
    const y = e && e.clientY ? e.clientY - r.top : r.height - 40;

    const el = document.createElement('div');
    el.className = 'floating-lantern';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--drift', rand(-45, 45).toFixed(0) + 'px');
    el.innerHTML = `<div class="lantern-body"></div><div class="lantern-tag">${lanternTags[lanternCount % lanternTags.length]}</div>`;
    field.appendChild(el);
    setTimeout(() => el.remove(), 6600);

    lanternCount++;
    $('#skyPrompt').textContent = `GOLDEN LANTERNS SOARING FOR GARIMA 🏮 (${lanternCount} RELEASED)`;
    if (e && e.clientX) spawnSparks(e.clientX, e.clientY, 16, ['#ffd277', '#ffb347', '#fff2ce']);
    playSoftChime(true);
  }

  // Ch 12: Interactive Rose Garden
  const roseLines = [
    '"Phoolon jaisi nazakat aur chaand jaisa noor hai Garima mein."',
    '"Your laughter is honestly the sweetest melody anyone could hear."',
    '"A pure heart like yours makes the whole world gentler."',
    '"Grace follows you effortlessly wherever you go, Garima."',
    '"You are the kind of rare soul poets spend lifetimes writing about."',
    '"Always stay as luminous, kind, and wonderful as you are."'
  ];
  function bloomRose(tile, idx) {
    tile.classList.add('bloomed');
    const line = $('.rose-line', tile);
    if (line) line.textContent = roseLines[idx];
    const r = tile.getBoundingClientRect();
    spawnPetals(r.left + r.width / 2, r.top + r.height / 2, 12);
    playSoftChime(true);
  }

  // Ch 14: Fireworks Finale & Replay
  function startFinaleFireworks() {
    stopFinaleFireworks();
    if (reduced) return;
    fwTimer = setInterval(() => {
      if (cur !== 14) return stopFinaleFireworks();
      spawnFirework(rand(W * 0.14, W * 0.86), rand(H * 0.14, H * 0.48), Math.random() < 0.48 ? 'heart' : 'willow');
    }, 820);
  }
  function stopFinaleFireworks() { clearInterval(fwTimer); fwTimer = null; }

  function launchBigSalvo() {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        spawnFirework(rand(W * 0.14, W * 0.86), rand(H * 0.14, H * 0.48), i % 2 ? 'heart' : 'willow');
      }, i * 210);
    }
    playChordFanfare();
  }

  function replayAll() {
    stopFinaleFireworks();
    unlocked = false;
    fired = false;
    pull = 0;
    setPull(0);
    aimArc.style.opacity = '1';
    heartGroup.classList.remove('struck', 'heart-split');
    shootBtn.disabled = false;
    shootBtn.textContent = 'Shoot Arrow Into Heart 💘';
    document.body.classList.remove('entered');
    $('#gate').classList.remove('unlocked');

    $$('.flip-card').forEach((c) => c.classList.remove('flipped'));
    if ($('#flipStatus')) $('#flipStatus').textContent = '0 of 4 facets discovered';
    scratchInit = false;
    if ($('#scratchCanvas')) $('#scratchCanvas').classList.remove('cleared');
    litStars.clear();
    $$('.c-line').forEach((l) => l.classList.remove('drawn'));
    $('#waxSeal').classList.remove('broken');
    $('#royalScroll').classList.remove('unrolled');
    radarDone = false;
    $('#radarArc').style.strokeDashoffset = '440';
    $('#radarNum').textContent = '0%';
    $('#badgeGrid').classList.remove('show');
    $('#radarBtn').disabled = false;
    $('#radarBtn').textContent = "Scan Garima's Magic ⚡";
    lanternCount = 0;
    $('#skyPrompt').textContent = 'TAP THE NIGHT SKY TO RELEASE A WISH LANTERN 🏮 (0 RELEASED)';
    $$('.rose-tile').forEach((t) => {
      t.classList.remove('bloomed');
      $('.rose-line', t).textContent = 'Tap to bloom 🌹';
    });
  }

  document.addEventListener('pointerdown', (e) => {
    if (!unlocked || e.target.closest('button,.flip-card,.pillar,.sky-field,#scratchCanvas,.c-star,.prism-gem,.vinyl-disc,.rose-tile')) return;
    if (cur === 14) {
      spawnFirework(e.clientX, e.clientY, 'heart');
      playSoftChime(true);
    } else {
      spawnSparks(e.clientX, e.clientY, 12, ['#f5d799', '#ff7aa2', '#ffffff']);
    }
  });

  /* =================================================================
     4. CURSOR RING & STARLIGHT TRAIL (DESKTOP)
     ================================================================= */
  const ringEl = $('#cursorRing');
  let mx = -999, my = -999, rx = -999, ry = -999, lastTrail = 0;
  if (finePointer) {
    addEventListener('pointerover', (e) => {
      ringEl.classList.toggle('hover', !!e.target.closest('button,[role=button],.flip-card,.pillar,.rose-tile,.vinyl-disc'));
    });
    addEventListener('pointerdown', () => ringEl.classList.add('down'));
    addEventListener('pointerup', () => ringEl.classList.remove('down'));
    addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      if (rx < -500) { rx = mx; ry = my; }
      const now = performance.now();
      if (!reduced && now - lastTrail > 34) {
        lastTrail = now;
        parts.push({ t: 'spark', x: mx, y: my, vx: rand(-0.4, 0.4), vy: rand(-0.3, 0.5), g: 0.015, drag: 0.96, life: 1, dec: 0.032, r: rand(1, 2.2), c: pick(['#fff2ce', '#f5d799', '#ff9ec4']) });
      }
    }, { passive: true });
  }

  /* =================================================================
     5. DUAL-CANVAS 3D STARFIELD + SILK WAVES + FX ENGINE
     ================================================================= */
  const bg = $('#bgCanvas'), bctx = bg.getContext('2d');
  const fx = $('#fxCanvas'), fctx = fx.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  let stars = [], meteors = [], parts = [];

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    for (const c of [bg, fx]) {
      c.width = W * DPR; c.height = H * DPR;
      c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    const count = Math.min(230, Math.round((W * H) / 5800));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: rand(0.4, 1.9), ph: rand(0, 6.28), sp: rand(0.4, 1.9),
      col: Math.random() < 0.28 ? '#f5d799' : (Math.random() < 0.22 ? '#ffb8d4' : '#ffffff')
    }));
  }

  function spawnMeteor() {
    meteors.push({ x: rand(W * 0.35, W), y: rand(0, H * 0.35), vx: -rand(9, 14), vy: rand(3, 5.5), life: 1 });
  }
  function spawnSparks(x, y, n, cols) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28), sp = rand(1.5, 7.5);
      parts.push({ t: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.05, drag: 0.95, life: 1, dec: rand(0.013, 0.026), r: rand(1.5, 3.3), c: pick(cols) });
    }
  }
  function spawnGoldRain(n) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      parts.push({ t: 'spark', x: rand(0, W), y: rand(-H * 0.2, 10), vx: rand(-0.6, 0.6), vy: rand(1.4, 3.6), g: 0.02, drag: 0.99, life: 1, dec: rand(0.005, 0.01), r: rand(1.5, 3.2), c: pick(['#fff2ce', '#f5d799', '#ff9ec4']) });
    }
  }
  function spawnShockwave(x, y, max, c) {
    if (reduced) return;
    parts.push({ t: 'ring', x, y, r: 6, max, life: 1, dec: 0.028, c });
  }
  function spawnPetals(x, y, n) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI, 0), sp = rand(2, 8.2);
      parts.push({ t: 'emoji', ch: pick(['🌹', '🌸', '✨', '💖']), x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, g: 0.14, drag: 0.975, life: 1, dec: rand(0.007, 0.013), sz: rand(16, 28), rot: rand(-.5, .5), vr: rand(-.06, .06) });
    }
  }
  function spawnHeartBurst(x, y, n) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      const k = 0.38;
      const vx = 16 * Math.pow(Math.sin(a), 3) * k;
      const vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k;
      parts.push({ t: 'spark', x, y, vx, vy, g: 0.048, drag: 0.965, life: 1, dec: rand(0.009, 0.016), r: rand(2, 3.6), c: i % 3 ? '#ff5e94' : '#f5d799' });
    }
  }
  function spawnFirework(x, y, shape) {
    if (reduced) return;
    if (shape === 'heart') {
      spawnHeartBurst(x, y, 78);
    } else {
      for (let i = 0; i < 72; i++) {
        const a = rand(0, 6.28), sp = rand(1.8, 7.6);
        parts.push({ t: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.055, drag: 0.968, life: 1, dec: rand(0.007, 0.014), r: rand(1.6, 3.1), c: pick(['#f5d799', '#fff2ce', '#ff5e94', '#ffb8d4', '#7ee8fa']) });
      }
    }
    spawnShockwave(x, y, 135, '#f5d799');
  }

  let smoothLvl = 0;
  function renderLoop(t) {
    if (finePointer && rx > -500) {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      ringEl.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    }

    smoothLvl += (getAudioLevel() - smoothLvl) * 0.14;
    $('#ambientGlow').style.setProperty('--lvl', smoothLvl.toFixed(3));

    bctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      bctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.0012 * s.sp + s.ph));
      bctx.fillStyle = s.col;
      bctx.beginPath();
      bctx.arc(s.x, s.y, s.r, 0, 6.283);
      bctx.fill();
    }

    // Constellation threads around cursor
    if (finePointer && !reduced && rx > -500) {
      bctx.strokeStyle = '#f5d799';
      bctx.lineWidth = 0.6;
      for (const s of stars) {
        const d = Math.hypot(s.x - rx, s.y - ry);
        if (d < 120) {
          bctx.globalAlpha = (1 - d / 120) * 0.28;
          bctx.beginPath(); bctx.moveTo(rx, ry); bctx.lineTo(s.x, s.y); bctx.stroke();
        }
      }
    }

    // Silk aurora waves
    bctx.globalAlpha = 0.14 + smoothLvl * 0.12;
    for (let w = 0; w < 2; w++) {
      bctx.beginPath();
      bctx.strokeStyle = w === 0 ? '#f5d799' : '#ff5e94';
      bctx.lineWidth = 1.4;
      for (let x = 0; x <= W; x += 24) {
        const y = H * (0.72 + w * 0.08) + Math.sin(x * 0.005 + t * 0.0008 + w * 2) * 34 + Math.cos(x * 0.003 - t * 0.0005) * 18;
        if (x === 0) bctx.moveTo(x, y); else bctx.lineTo(x, y);
      }
      bctx.stroke();
    }

    if (!reduced && Math.random() < 0.006 && meteors.length < 2) spawnMeteor();
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx; m.y += m.vy; m.life -= 0.016;
      const g = bctx.createLinearGradient(m.x, m.y, m.x - m.vx * 11, m.y - m.vy * 11);
      g.addColorStop(0, '#fff8e3'); g.addColorStop(1, 'rgba(245,215,153,0)');
      bctx.globalAlpha = Math.max(0, m.life);
      bctx.strokeStyle = g; bctx.lineWidth = 2;
      bctx.beginPath(); bctx.moveTo(m.x, m.y); bctx.lineTo(m.x - m.vx * 11, m.y - m.vy * 11); bctx.stroke();
      if (m.life <= 0) meteors.splice(i, 1);
    }
    bctx.globalAlpha = 1;

    fctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= p.dec;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.t === 'ring') {
        p.r += (p.max - p.r) * 0.11;
        fctx.globalAlpha = p.life * 0.55;
        fctx.strokeStyle = p.c; fctx.lineWidth = 2;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 6.283); fctx.stroke();
      } else if (p.t === 'emoji') {
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        fctx.save();
        fctx.translate(p.x, p.y); fctx.rotate(p.rot);
        fctx.globalAlpha = Math.min(1, p.life * 1.5);
        fctx.font = `${p.sz}px serif`; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
        fctx.fillText(p.ch, 0, 0);
        fctx.restore();
      } else {
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
        p.x += p.vx; p.y += p.vy;
        fctx.globalAlpha = Math.min(1, p.life * 1.4);
        fctx.fillStyle = p.c;
        fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 6.283); fctx.fill();
      }
    }
    fctx.globalAlpha = 1;
    requestAnimationFrame(renderLoop);
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(renderLoop);

  /* =================================================================
     6. DREAMY CELESTIAL HARP & WARM PAD SYNTHESIZER (WEB AUDIO)
     ================================================================= */
  let ac = null, master = null, analyser = null, lvlData = null, soundOn = false, loopId = null;
  const CHORDS = [
    [261.63, 329.63, 392.00, 493.88, 587.33],
    [220.00, 261.63, 329.63, 392.00, 493.88],
    [174.61, 220.00, 261.63, 329.63, 392.00],
    [196.00, 246.94, 293.66, 392.00, 440.00]
  ];
  let chordStep = 0;

  function ensureAudio() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.0001;
    analyser = ac.createAnalyser();
    analyser.fftSize = 256;
    lvlData = new Uint8Array(analyser.fftSize);
    master.connect(analyser);
    analyser.connect(ac.destination);
  }

  function getAudioLevel() {
    if (!analyser || !soundOn) return 0;
    analyser.getByteTimeDomainData(lvlData);
    let sum = 0;
    for (let i = 0; i < lvlData.length; i += 4) {
      const v = (lvlData[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / (lvlData.length / 4)) * 3.5);
  }

  function playNote(freq, start, dur, vol = 0.08, type = 'sine') {
    if (!ac || !soundOn) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(master);
    o.start(start); o.stop(start + dur + 0.05);
  }

  function scheduleAmbientBar() {
    if (!soundOn || !ac) return;
    const t = ac.currentTime + 0.05;
    const ch = CHORDS[chordStep++ % CHORDS.length];
    ch.slice(0, 3).forEach((f) => playNote(f * 0.5, t, 3.6, 0.032, 'triangle'));
    ch.forEach((f, idx) => playNote(f * 2, t + idx * 0.42, 1.9, 0.042, 'sine'));
    loopId = setTimeout(scheduleAmbientBar, 3200);
  }

  function startAudio() {
    ensureAudio();
    if (!ac) return;
    ac.resume();
    soundOn = true;
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.linearRampToValueAtTime(0.75, ac.currentTime + 0.6);
    clearTimeout(loopId);
    scheduleAmbientBar();
    $('#soundBtn').classList.add('on');
    $('#soundLabel').textContent = 'Sound ON';
  }

  function stopAudio() {
    soundOn = false;
    clearTimeout(loopId);
    if (ac && master) {
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.25);
    }
    $('#soundBtn').classList.remove('on');
    $('#soundLabel').textContent = 'Sound OFF';
  }

  $('#soundBtn').addEventListener('click', () => (soundOn ? stopAudio() : startAudio()));

  function playSoftChime(up) {
    if (!ac || !soundOn) return;
    const t = ac.currentTime;
    playNote(up ? 1046.5 : 880, t, 0.9, 0.06, 'sine');
    playNote(up ? 1318.5 : 784, t + 0.08, 1.1, 0.05, 'sine');
  }
  function playHarpGlide() {
    if (!ac || !soundOn) return;
    const t = ac.currentTime;
    [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5].forEach((f, i) => playNote(f, t + i * 0.065, 1.4, 0.06, 'sine'));
  }
  function playChordFanfare() {
    if (!ac || !soundOn) return;
    const t = ac.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => playNote(f, t + i * 0.08, 2.2, 0.075, 'sine'));
  }

  Object.assign(window, {
    go, flipCard, clearScratch, tapStar, completeConstellation,
    pickTrait, openPillar, breakSeal, selectTrack, toggleVinyl,
    runRadar, spinPrism, releaseLantern, bloomRose, launchBigSalvo, replayAll
  });
})();
