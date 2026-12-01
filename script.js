(() => {
  "use strict";

  /* =========================================================
     VERIFIED EID AL-FITR DATES (2026–2031, Lunar Calendar)
     Dates are astronomical projections; local crescent sighting
     may shift by ±1 day. Edit any year in YYYY-MM-DD format.
     ========================================================= */
  const DATES = {
    2026: "2026-03-20",
    2027: "2027-03-10",
    2028: "2028-02-27",
    2029: "2029-02-15",
    2030: "2030-02-05",
    2031: "2031-01-25"
  };

  const FUN_FACTS = [
    "Eid al-Fitr marks the joyful end of Ramadan on the first day of Shawwal with the sighting of the crescent moon.",
    "Known as 'Sweet Eid' in many cultures, families share baklava, ma'amoul, sheer khurma, and festive sweets.",
    "Giving Zakat al-Fitr before Eid prayers ensures that everyone in the community can celebrate together.",
    "Because the Islamic Hijri year is lunar, Eid al-Fitr moves about 11 days earlier each Gregorian year.",
    "Traditional fanoos lanterns light up streets and homes across the world as a symbol of warmth and welcome.",
    "In Indonesia and Malaysia, Hari Raya Aidilfitri celebrates forgiveness and homecoming with family feasts.",
    "Tap anywhere across the emerald night to scatter golden eight-pointed stars."
  ];

  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  const targetDateLabel = document.getElementById("target-date-label");
  const milestoneBadge = document.getElementById("milestone-badge");
  const finalPulseEl = document.getElementById("final-pulse");
  const progressFill = document.getElementById("progress-fill");
  const progressPercent = document.getElementById("progress-percent");
  const progressLabel = document.getElementById("progress-label");
  const factEl = document.getElementById("fact-text");
  const celebrationEl = document.getElementById("celebration");
  const stageEl = document.getElementById("stage");
  const soundBtn = document.getElementById("sound-btn");
  const shareBtn = document.getElementById("share-btn");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const toastEl = document.getElementById("toast");

  const digitContainers = {
    days: document.getElementById("days-digits"),
    hours: document.getElementById("hours-digits"),
    minutes: document.getElementById("minutes-digits"),
    seconds: document.getElementById("seconds-digits")
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(window.location.search);
  const testSeconds = parseInt(params.get("test"), 10);
  const isTestMode = Number.isFinite(testSeconds) && testSeconds > 0;
  const testTargetMs = isTestMode ? Date.now() + testSeconds * 1000 : null;
  const testStartMs = isTestMode ? Date.now() : null;
  let celebrationTriggered = false;

  function parseLocalDate(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  function formatFriendlyDate(date) {
    return date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  }

  function getTargetInfo(now) {
    if (isTestMode) {
      return {
        isCelebration: testTargetMs - now.getTime() <= 0,
        target: new Date(testTargetMs),
        prev: new Date(testStartMs),
        year: now.getFullYear()
      };
    }
    const entries = Object.keys(DATES).map(Number).sort((a, b) => a - b).map((y) => ({ year: y, date: parseLocalDate(DATES[y]) }));
    for (let i = 0; i < entries.length; i++) {
      const start = entries[i].date;
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
      const prev = i > 0 ? entries[i - 1].date : new Date(start.getTime() - 354 * 86400000);
      if (now >= start && now < end) return { isCelebration: true, target: start, prev, year: entries[i].year };
      if (now < start) return { isCelebration: false, target: start, prev, year: entries[i].year };
    }
    const last = entries[entries.length - 1].date;
    const next = new Date(last.getTime() + 354 * 86400000);
    return { isCelebration: false, target: next, prev: last, year: next.getFullYear() };
  }

  const prevStrings = { days: "", hours: "", minutes: "", seconds: "" };
  function renderDigits(unit, valueStr) {
    const container = digitContainers[unit];
    const prev = prevStrings[unit];
    if (prev === valueStr) return;

    if (container.children.length !== valueStr.length) {
      container.innerHTML = "";
      for (let i = 0; i < valueStr.length; i++) {
        const slot = document.createElement("span");
        slot.className = "digit-slot";
        const ch = document.createElement("span");
        ch.className = "digit-char active";
        ch.textContent = valueStr[i];
        slot.appendChild(ch);
        container.appendChild(slot);
      }
      prevStrings[unit] = valueStr;
      return;
    }

    for (let i = 0; i < valueStr.length; i++) {
      if (prev[i] === valueStr[i]) continue;
      const slot = container.children[i];
      if (prefersReducedMotion) { slot.firstChild.textContent = valueStr[i]; continue; }
      slot.querySelectorAll(".digit-char").forEach((el) => {
        el.classList.remove("active", "enter");
        el.classList.add("exit");
        setTimeout(() => el.remove(), 360);
      });
      const nextEl = document.createElement("span");
      nextEl.className = "digit-char enter";
      nextEl.textContent = valueStr[i];
      slot.appendChild(nextEl);
      void nextEl.offsetHeight;
      nextEl.classList.remove("enter");
      nextEl.classList.add("active");
    }
    prevStrings[unit] = valueStr;
  }

  /* Web Audio: Warm Resonant Oud-like Harmonic Pluck */
  let audioCtx = null;
  let soundEnabled = false;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playOudNote(freq, delay = 0, vol = 0.055) {
    if (!soundEnabled || !audioCtx) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.9);
  }

  function playEidChime() {
    // Hijaz-inspired warm tones
    const notes = [440, 466.16, 554.37, 587.33, 659.25];
    const f = notes[Math.floor(Math.random() * notes.length)];
    playOudNote(f, 0, 0.05);
    playOudNote(f * 1.5, 0.08, 0.03);
  }

  /* Golden Starfield & 8-Point Star Bursts Canvas */
  let w = 0, h = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999, active: false };
  const stars = [];
  const bursts = [];

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawEightStar(x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.restore();
  }

  function initStars() {
    stars.length = 0;
    const count = prefersReducedMotion ? 24 : 78;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.1 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.02 + Math.random() * 0.03,
        vy: -0.15 - Math.random() * 0.3
      });
    }
  }

  function spawnStarBurst(x, y, count = 24) {
    const palette = ["#ffe699", "#f0c766", "#5ae0b2", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = 1.6 + Math.random() * 4.4;
      bursts.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.1,
        life: 1,
        decay: 0.015 + Math.random() * 0.014,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
  }

  let frame = 0;
  function animate() {
    frame++;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!prefersReducedMotion) {
        s.y += s.vy;
        if (mouse.active) {
          const dx = s.x - mouse.x;
          const dy = s.y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 135 && d > 1) {
            s.x += (dx / d) * (1 - d / 135) * 2;
            s.y += (dy / d) * (1 - d / 135) * 2;
          }
        }
        if (s.y < -12) { s.y = h + 12; s.x = Math.random() * w; }
      }
      const alpha = 0.25 + (Math.sin(frame * s.speed + s.phase) + 1) * 0.35;
      drawEightStar(s.x, s.y, s.r, frame * 0.01 + s.phase, "#ffe6a3", alpha);
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.97;
      b.vy *= 0.97;
      b.rot += b.vRot;
      b.life -= b.decay;
      if (b.life <= 0) { bursts.splice(i, 1); continue; }
      drawEightStar(b.x, b.y, b.r, b.rot, b.color, b.life);
    }

    if (celebrationTriggered && !prefersReducedMotion && frame % 36 === 0) {
      spawnStarBurst(w * (0.18 + Math.random() * 0.64), h * (0.2 + Math.random() * 0.45), 26);
    }
    requestAnimationFrame(animate);
  }

  let factIdx = 0;
  factEl.textContent = FUN_FACTS[0];
  setInterval(() => {
    factIdx = (factIdx + 1) % FUN_FACTS.length;
    factEl.classList.add("fading");
    setTimeout(() => {
      factEl.textContent = FUN_FACTS[factIdx];
      factEl.classList.remove("fading");
    }, prefersReducedMotion ? 0 : 300);
  }, 6000);

  let lastFinalSec = null;
  function tick() {
    const now = new Date();
    const info = getTargetInfo(now);

    if (info.isCelebration) {
      if (!celebrationTriggered) {
        celebrationTriggered = true;
        document.body.classList.remove("final-ten");
        celebrationEl.hidden = false;
        stageEl.style.opacity = "0.14";
        progressFill.style.width = "100%";
        progressPercent.textContent = "100%";
        [440, 554.37, 587.33, 659.25, 880].forEach((f, i) => playOudNote(f, i * 0.14, 0.065));
        if (!prefersReducedMotion) spawnStarBurst(w * 0.5, h * 0.44, 48);
      }
      return;
    }

    if (celebrationTriggered) {
      celebrationTriggered = false;
      celebrationEl.hidden = true;
      stageEl.style.opacity = "1";
    }

    targetDateLabel.textContent = isTestMode
      ? `Test Mode (${testSeconds}s Preview)`
      : formatFriendlyDate(info.target);

    const diffMs = Math.max(0, info.target.getTime() - now.getTime());
    const totalSec = Math.ceil(diffMs / 1000);
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs / 3600000) % 24);
    const minutes = Math.floor((diffMs / 60000) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);

    const p2 = (n) => String(n).padStart(2, "0");
    renderDigits("days", days >= 100 ? String(days) : p2(days));
    renderDigits("hours", p2(hours));
    renderDigits("minutes", p2(minutes));
    renderDigits("seconds", p2(seconds));

    const span = Math.max(1, info.target.getTime() - info.prev.getTime());
    const pct = Math.min(100, Math.max(0, ((now.getTime() - info.prev.getTime()) / span) * 100));
    progressFill.style.width = `${pct.toFixed(2)}%`;
    progressPercent.textContent = `${pct.toFixed(1)}%`;
    progressLabel.textContent = isTestMode ? "Crescent preview" : `Awaiting Eid al-Fitr ${info.year}`;

    if (totalSec <= 10 && totalSec > 0) {
      milestoneBadge.textContent = "Final 10 Seconds — Eid Mubarak Awaits";
      milestoneBadge.hidden = false;
      document.body.classList.add("final-ten");
      if (lastFinalSec !== totalSec) {
        lastFinalSec = totalSec;
        finalPulseEl.textContent = String(totalSec);
        finalPulseEl.classList.remove("pop");
        void finalPulseEl.offsetWidth;
        finalPulseEl.classList.add("pop");
        playOudNote(440 + (10 - totalSec) * 32, 0, 0.06);
      }
    } else {
      document.body.classList.remove("final-ten");
      lastFinalSec = null;
      if ([100, 50, 10, 1].includes(days)) {
        milestoneBadge.textContent = days === 1 ? "Tomorrow Is Eid al-Fitr!" : `${days} Days Until Eid al-Fitr`;
        milestoneBadge.hidden = false;
      } else {
        milestoneBadge.hidden = true;
      }
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundBtn.title = soundEnabled ? "Sound: On" : "Sound: Off";
    if (soundEnabled) { ensureAudio(); playEidChime(); showToast("Warm chimes enabled"); }
    else showToast("Sound muted");
  });

  shareBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(window.location.href); showToast("Eid al-Fitr link copied!"); }
    catch { showToast("Copy URL from address bar"); }
  });

  fullscreenBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => document.body.classList.toggle("is-fullscreen", Boolean(document.fullscreenElement)));

  window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
  window.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".controls")) return;
    spawnStarBurst(e.clientX, e.clientY, 24);
    if (soundEnabled) { ensureAudio(); playEidChime(); }
  });
  window.addEventListener("resize", () => { resize(); initStars(); });

  resize();
  initStars();
  animate();
  tick();
  setInterval(tick, 200);
})();
