(function () {
  'use strict';

  const CONFIG = window.WEDDING_CONFIG;
  if (!CONFIG) return;

  const params = new URLSearchParams(window.location.search);
  const VALID_INTROS = ['floral', 'envelope', 'giftbox'];

  // State
  const state = {
    introStyle: VALID_INTROS.includes(params.get('intro'))
      ? params.get('intro')
      : CONFIG.defaultIntroStyle || 'floral',
    nameLang: params.get('lang') === 'en' || params.get('lang') === 'ar'
      ? params.get('lang')
      : CONFIG.nameLanguage || 'ar',
    guestName: (params.get('name') || params.get('guest') || params.get('to') || '').trim(),
    studioEnabled: Boolean(CONFIG.showStudioPanel || params.get('studio') === '1'),
    isOpened: false,
    isOpening: false,
    musicPlaying: false,
    usingDemoAudio: false,
    usingRealVideo: false,
    localVideoUrl: null,
    localAudioUrl: null,
  };

  // DOM Elements
  const dom = {
    body: document.body,
    introOverlay: document.getElementById('introOverlay'),
    petalCanvas: document.getElementById('petalCanvas'),
    bgMusic: document.getElementById('bgMusic'),
    musicToggleBtn: document.getElementById('musicToggleBtn'),
    musicLabel: document.getElementById('musicLabel'),
    heroVideo: document.getElementById('heroVideo'),
    demoVideoCanvas: document.getElementById('demoVideoCanvas'),

    // Hero text
    groomNameDisplay: document.getElementById('groomNameDisplay'),
    brideNameDisplay: document.getElementById('brideNameDisplay'),
    saveTheDateDisplay: document.getElementById('saveTheDateDisplay'),
    dayNameDisplay: document.getElementById('dayNameDisplay'),
    timeDisplay: document.getElementById('timeDisplay'),
    dayNumberDisplay: document.getElementById('dayNumberDisplay'),
    monthDisplay: document.getElementById('monthDisplay'),
    yearDisplay: document.getElementById('yearDisplay'),
    heroMapLink: document.getElementById('heroMapLink'),
    heroVenueName: document.getElementById('heroVenueName'),
    heroVenueArea: document.getElementById('heroVenueArea'),

    // Lower sections
    quranVerseDisplay: document.getElementById('quranVerseDisplay'),
    quranSurahDisplay: document.getElementById('quranSurahDisplay'),
    welcomeQuoteDisplay: document.getElementById('welcomeQuoteDisplay'),
    familiesHeadingDisplay: document.getElementById('familiesHeadingDisplay'),
    familiesTextDisplay: document.getElementById('familiesTextDisplay'),
    cdDays: document.getElementById('cdDays'),
    cdHours: document.getElementById('cdHours'),
    cdMinutes: document.getElementById('cdMinutes'),
    cdSeconds: document.getElementById('cdSeconds'),
    countdownStatus: document.getElementById('countdownStatus'),
    scheduleTimeline: document.getElementById('scheduleTimeline'),
    detailVenueName: document.getElementById('detailVenueName'),
    detailVenueArea: document.getElementById('detailVenueArea'),
    detailMapBtn: document.getElementById('detailMapBtn'),
    notesList: document.getElementById('notesList'),

    // RSVP
    rsvpForm: document.getElementById('rsvpForm'),
    rsvpName: document.getElementById('rsvpName'),
    guestCountGroup: document.getElementById('guestCountGroup'),
    guestCountInput: document.getElementById('guestCountInput'),
    countDecBtn: document.getElementById('countDecBtn'),
    countIncBtn: document.getElementById('countIncBtn'),
    rsvpMessage: document.getElementById('rsvpMessage'),
    rsvpFeedback: document.getElementById('rsvpFeedback'),

    // Studio panel
    studioToggleBtn: document.getElementById('studioToggleBtn'),
    studioPanel: document.getElementById('studioPanel'),
    studioCloseBtn: document.getElementById('studioCloseBtn'),
    replayIntroBtn: document.getElementById('replayIntroBtn'),
    studioGuestInput: document.getElementById('studioGuestInput'),
    copyGuestLinkBtn: document.getElementById('copyGuestLinkBtn'),
    shareWhatsappBtn: document.getElementById('shareWhatsappBtn'),
    copyToast: document.getElementById('copyToast'),
    studioVideoFile: document.getElementById('studioVideoFile'),
    studioAudioFile: document.getElementById('studioAudioFile'),
    mediaStatusNote: document.getElementById('mediaStatusNote'),
    hideStudioBtn: document.getElementById('hideStudioBtn'),
  };

  /* ========================================================================
     1. HYDRATE WEDDING DATA & LANGUAGE
     ======================================================================== */
  function getActiveNames() {
    const isEn = state.nameLang === 'en';
    return {
      groom: isEn ? CONFIG.couple.groomNameEn : CONFIG.couple.groomNameAr,
      bride: isEn ? CONFIG.couple.brideNameEn : CONFIG.couple.brideNameAr,
      dayName: isEn ? CONFIG.event.dayNameEn : CONFIG.event.dayNameAr,
      month: isEn ? CONFIG.event.monthEn : CONFIG.event.monthAr,
      time: isEn ? CONFIG.event.timeEn : CONFIG.event.timeAr,
    };
  }

  function updateGuestDisplay() {
    const label = state.guestName || CONFIG.rsvp.defaultGuestFallback || 'ضيفنا الكريم';
    document.querySelectorAll('.js-guest-name').forEach((el) => {
      el.textContent = label;
    });
    if (state.guestName && dom.rsvpName && !dom.rsvpName.dataset.userEdited) {
      dom.rsvpName.value = state.guestName;
    }
    if (dom.studioGuestInput && document.activeElement !== dom.studioGuestInput) {
      dom.studioGuestInput.value = state.guestName;
    }
    updateShareUrl();
  }

  function renderWeddingContent() {
    const names = getActiveNames();
    const isEn = state.nameLang === 'en';

    dom.body.classList.toggle('lang-en', isEn);

    // Hero Names (Groom First! Right in RTL, Left in LTR)
    dom.groomNameDisplay.textContent = names.groom;
    dom.brideNameDisplay.textContent = names.bride;
    dom.heroNamesRowDir();

    document.querySelectorAll('.js-groom-name').forEach((el) => {
      el.textContent = names.groom;
    });
    document.querySelectorAll('.js-bride-name').forEach((el) => {
      el.textContent = names.bride;
    });
    document.querySelectorAll('.js-couple-inline').forEach((el) => {
      el.textContent = `${names.groom} & ${names.bride}`;
    });
    document.querySelectorAll('.js-monogram').forEach((el) => {
      el.textContent = CONFIG.couple.monogram || 'A & S';
    });

    // Save the date & 3-column date
    dom.saveTheDateDisplay.textContent = CONFIG.event.saveTheDateText;
    dom.dayNameDisplay.textContent = names.dayName;
    dom.timeDisplay.textContent = names.time;
    dom.dayNumberDisplay.textContent = CONFIG.event.dayNumber;
    dom.monthDisplay.textContent = names.month;
    dom.yearDisplay.textContent = CONFIG.event.year;

    const shortDate = `${names.dayName} • ${CONFIG.event.dayNumber} ${names.month} ${CONFIG.event.year}`;
    document.querySelectorAll('.js-date-short').forEach((el) => {
      el.textContent = shortDate;
    });

    // Venue & Maps
    dom.heroVenueName.textContent = CONFIG.venue.name;
    dom.heroVenueArea.textContent = CONFIG.venue.area;
    dom.heroMapLink.href = CONFIG.venue.googleMapsUrl;
    dom.detailVenueName.textContent = CONFIG.venue.name;
    dom.detailVenueArea.textContent = CONFIG.venue.area;
    dom.detailMapBtn.href = CONFIG.venue.googleMapsUrl;

    // Lower text cards
    dom.quranVerseDisplay.textContent = CONFIG.sections.quranVerse;
    dom.quranSurahDisplay.textContent = CONFIG.sections.quranSurah;
    dom.welcomeQuoteDisplay.textContent = CONFIG.sections.welcomeQuote;
    dom.familiesHeadingDisplay.textContent = CONFIG.sections.familiesHeading;
    dom.familiesTextDisplay.textContent = CONFIG.sections.familiesText;

    // Schedule timeline
    dom.scheduleTimeline.innerHTML = '';
    (CONFIG.sections.schedule || []).forEach((item) => {
      const card = document.createElement('div');
      card.className = 'timeline-item';

      const timeBadge = document.createElement('span');
      timeBadge.className = 'timeline-time';
      timeBadge.textContent = item.time;

      const titleEl = document.createElement('h3');
      titleEl.className = 'timeline-title';
      titleEl.textContent = item.title;

      const descEl = document.createElement('p');
      descEl.className = 'timeline-desc';
      descEl.textContent = item.desc;

      card.append(timeBadge, titleEl, descEl);
      dom.scheduleTimeline.appendChild(card);
    });

    // Notes list
    const iconMap = {
      sparkles: '✨',
      camera: '📸',
      heart: '🤍',
    };
    dom.notesList.innerHTML = '';
    (CONFIG.sections.notes || []).forEach((note) => {
      const li = document.createElement('li');
      li.className = 'note-item';

      const iconSpan = document.createElement('span');
      iconSpan.className = 'note-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = iconMap[note.icon] || '🤍';

      const textSpan = document.createElement('span');
      textSpan.textContent = note.text;

      li.append(iconSpan, textSpan);
      dom.notesList.appendChild(li);
    });

    // Update page title
    document.title = `دعوة زفاف ${CONFIG.couple.groomNameAr} و ${CONFIG.couple.brideNameAr}`;
    updateGuestDisplay();
  }

  dom.heroNamesRowDir = function () {
    const row = document.getElementById('coupleNamesRow');
    if (row) {
      row.setAttribute('dir', state.nameLang === 'en' ? 'ltr' : 'rtl');
    }
  };

  /* ========================================================================
     2. VIDEO STAGE & ANIMATED DEMO FALLBACK CANVAS
     ======================================================================== */
  let demoPosterImg = null;
  let demoAnimId = null;
  const bokehParticles = Array.from({ length: 26 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 2 + Math.random() * 7,
    speedY: 0.00025 + Math.random() * 0.00055,
    drift: (Math.random() - 0.5) * 0.0003,
    alpha: 0.16 + Math.random() * 0.35,
    phase: Math.random() * Math.PI * 2,
  }));

  function renderDemoCanvas(now) {
    if (state.usingRealVideo) {
      demoAnimId = null;
      return;
    }
    const canvas = dom.demoVideoCanvas;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(rect.width * dpr);
      const ch = Math.round(rect.height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const t = (now || 0) * 0.001;
      ctx.clearRect(0, 0, cw, ch);

      if (demoPosterImg && demoPosterImg.complete && demoPosterImg.naturalWidth > 0) {
        // Gentle Ken Burns zoom + soft horizontal pan
        const zoom = 1.04 + 0.055 * (0.5 + 0.5 * Math.sin(t * 0.28));
        const imgAspect = demoPosterImg.naturalWidth / demoPosterImg.naturalHeight;
        const boxAspect = cw / ch;
        let drawW, drawH;
        if (imgAspect > boxAspect) {
          drawH = ch * zoom;
          drawW = drawH * imgAspect;
        } else {
          drawW = cw * zoom;
          drawH = drawW / imgAspect;
        }
        const panX = (cw - drawW) * (0.5 + 0.18 * Math.sin(t * 0.22));
        const panY = (ch - drawH) * 0.42;
        ctx.drawImage(demoPosterImg, panX, panY, drawW, drawH);

        // Warm romantic vignette
        const grad = ctx.createRadialGradient(cw * 0.5, ch * 0.45, cw * 0.1, cw * 0.5, ch * 0.5, cw * 0.8);
        grad.addColorStop(0, 'rgba(255, 240, 220, 0.05)');
        grad.addColorStop(1, 'rgba(42, 28, 18, 0.24)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, cw, ch);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
        bgGrad.addColorStop(0, '#5a4637');
        bgGrad.addColorStop(1, '#32251c');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cw, ch);
      }

      // Soft floating golden bokeh lights
      bokehParticles.forEach((p) => {
        p.y -= p.speedY;
        p.x += p.drift;
        if (p.y < -0.05) p.y = 1.05;
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;

        const twinkle = 0.65 + 0.35 * Math.sin(t * 1.8 + p.phase);
        const px = p.x * cw;
        const py = p.y * ch;
        const rad = p.r * dpr;

        const g = ctx.createRadialGradient(px, py, 0, px, py, rad * 2.2);
        g.addColorStop(0, `rgba(255, 236, 195, ${p.alpha * twinkle})`);
        g.addColorStop(1, 'rgba(255, 236, 195, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad * 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    demoAnimId = requestAnimationFrame(renderDemoCanvas);
  }

  function initMedia() {
    // Prepare demo poster image for canvas fallback
    demoPosterImg = new Image();
    demoPosterImg.src = CONFIG.media.demoVideoPoster;
    demoAnimId = requestAnimationFrame(renderDemoCanvas);

    // Attempt loading real hero video (muted & looping)
    dom.heroVideo.muted = true;
    dom.heroVideo.loop = true;
    dom.heroVideo.playsInline = true;

    dom.heroVideo.addEventListener('loadeddata', () => {
      state.usingRealVideo = true;
      dom.demoVideoCanvas.style.display = 'none';
      dom.heroVideo.play().catch(() => {});
      updateMediaStatusNote();
    });

    dom.heroVideo.addEventListener('error', () => {
      if (!state.localVideoUrl) {
        state.usingRealVideo = false;
        dom.demoVideoCanvas.style.display = 'block';
        if (!demoAnimId) demoAnimId = requestAnimationFrame(renderDemoCanvas);
      }
    });

    dom.heroVideo.src = CONFIG.media.videoSrc;

    // Attempt loading real MP3 music, fall back gracefully to demo romantic audio
    dom.bgMusic.addEventListener('error', () => {
      if (!state.localAudioUrl && !state.usingDemoAudio) {
        state.usingDemoAudio = true;
        dom.bgMusic.src = CONFIG.media.demoAudioSrc;
        updateMediaStatusNote();
      }
    });

    dom.bgMusic.src = CONFIG.media.audioSrc;
  }

  function updateMediaStatusNote() {
    if (!dom.mediaStatusNote) return;
    const vidText = state.localVideoUrl
      ? 'فيديو من جهازك ✓'
      : state.usingRealVideo
      ? 'ملف video.mp4 ✓'
      : 'خلفية متحركة تجريبية';
    const audText = state.localAudioUrl
      ? 'أغنية من جهازك ✓'
      : state.usingDemoAudio
      ? 'موسيقى تجريبية هادئة'
      : 'ملف music.mp3 ✓';
    dom.mediaStatusNote.textContent = `الفيديو: ${vidText}  •  الصوت: ${audText}`;
  }

  /* ========================================================================
     3. AUDIO PLAYBACK & FADE-IN ON GIFT OPENING
     ======================================================================== */
  let fadeTimer = null;

  function fadeAudioIn(targetVol = 0.85, durationMs = 1200) {
    if (fadeTimer) clearInterval(fadeTimer);
    dom.bgMusic.volume = 0.02;
    const steps = 24;
    const stepTime = durationMs / steps;
    let current = 0;
    fadeTimer = setInterval(() => {
      current += 1;
      dom.bgMusic.volume = Math.min(targetVol, (current / steps) * targetVol);
      if (current >= steps) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }, stepTime);
  }

  function syncMusicButtonUI() {
    dom.musicToggleBtn.classList.toggle('is-muted', !state.musicPlaying);
    dom.musicLabel.textContent = state.musicPlaying ? 'شغالة' : 'مكتوم';
  }

  function startMusicOnUserGesture() {
    dom.musicToggleBtn.classList.remove('hidden');
    if (dom.bgMusic.paused) {
      dom.bgMusic.volume = 0.02;
      const p = dom.bgMusic.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          state.musicPlaying = true;
          fadeAudioIn(0.85, 1100);
          syncMusicButtonUI();
        }).catch(() => {
          state.musicPlaying = false;
          syncMusicButtonUI();
        });
      } else {
        state.musicPlaying = true;
        fadeAudioIn(0.85, 1100);
        syncMusicButtonUI();
      }
    }
  }

  dom.musicToggleBtn.addEventListener('click', () => {
    if (dom.bgMusic.paused) {
      dom.bgMusic
        .play()
        .then(() => {
          state.musicPlaying = true;
          dom.bgMusic.volume = 0.85;
          syncMusicButtonUI();
        })
        .catch(() => {});
    } else {
      dom.bgMusic.pause();
      state.musicPlaying = false;
      syncMusicButtonUI();
    }
  });

  /* ========================================================================
     4. PETAL CANVAS ENGINE (AMBIENT INTRO + CELEBRATORY OPENING BURST)
     ======================================================================== */
  const petalEngine = (function () {
    const canvas = dom.petalCanvas;
    const ctx = canvas.getContext('2d');
    const petals = [];
    const colors = ['#f9f1e7', '#efd5c7', '#e5c1aa', '#fffaf4', '#d8b78e'];
    let rafId = null;
    let running = false;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createPetal(isBurst = false) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (isBurst) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.4 + Math.random() * 5.8;
        return {
          x: w * 0.5,
          y: h * 0.5,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          size: 5 + Math.random() * 8,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.09,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 0.92,
          burst: true,
        };
      }
      return {
        x: Math.random() * w,
        y: -20 - Math.random() * h * 0.6,
        vx: (Math.random() - 0.5) * 0.8,
        vy: 0.7 + Math.random() * 1.15,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.03,
        swayPhase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.55 + Math.random() * 0.35,
        burst: false,
      };
    }

    function step() {
      if (!running) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Keep ambient petals stocked while overlay is visible
      const targetAmbient = state.introStyle === 'floral' ? 22 : 10;
      const ambientCount = petals.filter((p) => !p.burst).length;
      if (!state.isOpening && ambientCount < targetAmbient) {
        petals.push(createPetal(false));
      }

      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        if (p.burst) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.08;
          p.vx *= 0.985;
          p.alpha -= 0.012;
        } else {
          p.swayPhase += 0.02;
          p.x += p.vx + Math.sin(p.swayPhase) * 0.5;
          p.y += p.vy;
        }
        p.rot += p.vRot;

        if (p.alpha <= 0.02 || (!p.burst && p.y > h + 30)) {
          petals.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(step);
    }

    window.addEventListener('resize', resize);

    return {
      start() {
        resize();
        if (running) return;
        running = true;
        petals.length = 0;
        const initialCount = state.introStyle === 'floral' ? 18 : 8;
        for (let i = 0; i < initialCount; i++) {
          const p = createPetal(false);
          p.y = Math.random() * window.innerHeight;
          petals.push(p);
        }
        rafId = requestAnimationFrame(step);
      },
      burst() {
        for (let i = 0; i < 42; i++) {
          petals.push(createPetal(true));
        }
      },
      stop() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      },
    };
  })();

  /* ========================================================================
     5. INTRO OVERLAY: SWITCHING, OPENING & REPLAYING THE 3 GIFT MODES
     ======================================================================== */
  function applyIntroStyle(styleName) {
    if (!VALID_INTROS.includes(styleName)) return;
    state.introStyle = styleName;
    dom.introOverlay.setAttribute('data-style', styleName);
    document.querySelectorAll('[data-intro-choice]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-intro-choice') === styleName);
    });
  }

  function openInvitation() {
    if (state.isOpening || state.isOpened) return;
    state.isOpening = true;

    startMusicOnUserGesture();
    if (state.usingRealVideo && dom.heroVideo.paused) {
      dom.heroVideo.play().catch(() => {});
    }
    petalEngine.burst();
    dom.introOverlay.classList.add('is-opening');

    setTimeout(() => {
      dom.introOverlay.classList.add('is-dismissed');
      dom.body.classList.remove('intro-locked');
      state.isOpened = true;
      state.isOpening = false;
      setTimeout(() => {
        if (state.isOpened) petalEngine.stop();
      }, 750);
    }, 880);
  }

  function replayIntro(newStyle) {
    if (newStyle) applyIntroStyle(newStyle);
    state.isOpened = false;
    state.isOpening = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
    dom.introOverlay.classList.remove('is-opening', 'is-dismissed');
    dom.body.classList.add('intro-locked');
    petalEngine.start();
  }

  document.querySelectorAll('.js-open-trigger').forEach((trigger) => {
    trigger.addEventListener('click', openInvitation);
  });

  /* ========================================================================
     6. LIVE COUNTDOWN TIMER
     ======================================================================== */
  function pad2(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, '0');
  }

  function updateCountdown() {
    const targetMs = Date.parse(CONFIG.event.dateISO);
    if (Number.isNaN(targetMs)) return;

    const diff = targetMs - Date.now();
    if (diff <= 0) {
      dom.cdDays.textContent = '00';
      dom.cdHours.textContent = '00';
      dom.cdMinutes.textContent = '00';
      dom.cdSeconds.textContent = '00';
      dom.countdownStatus.textContent = 'ألف مبروك للعروسين! حان موعد الفرح 🤍';
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    dom.cdDays.textContent = pad2(days);
    dom.cdHours.textContent = pad2(hours);
    dom.cdMinutes.textContent = pad2(mins);
    dom.cdSeconds.textContent = pad2(secs);
    dom.countdownStatus.textContent = '';
  }

  /* ========================================================================
     7. SCROLL REVEAL OBSERVER
     ======================================================================== */
  function initScrollReveal() {
    const targets = document.querySelectorAll('.reveal-section');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    targets.forEach((el) => observer.observe(el));
  }

  /* ========================================================================
     8. RSVP FORM & WHATSAPP SUBMISSION
     ======================================================================== */
  function initRsvp() {
    dom.rsvpName.addEventListener('input', () => {
      dom.rsvpName.dataset.userEdited = '1';
    });

    dom.countDecBtn.addEventListener('click', () => {
      const val = parseInt(dom.guestCountInput.value, 10) || 1;
      dom.guestCountInput.value = Math.max(1, val - 1);
    });

    dom.countIncBtn.addEventListener('click', () => {
      const val = parseInt(dom.guestCountInput.value, 10) || 1;
      dom.guestCountInput.value = Math.min(15, val + 1);
    });

    dom.rsvpForm.querySelectorAll('input[name="attendance"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const isDeclining = radio.value.includes('أعتذر') && radio.checked;
        dom.guestCountGroup.classList.toggle('is-disabled', isDeclining);
      });
    });

    dom.rsvpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const guestName = dom.rsvpName.value.trim();
      if (!guestName) {
        dom.rsvpFeedback.hidden = false;
        dom.rsvpFeedback.textContent = 'من فضلك اكتب الاسم الكريم أولاً.';
        dom.rsvpName.focus();
        return;
      }

      const attendanceRadio = dom.rsvpForm.querySelector('input[name="attendance"]:checked');
      const attendance = attendanceRadio ? attendanceRadio.value : 'أتشرف بالحضور';
      const isDeclining = attendance.includes('أعتذر');
      const count = isDeclining ? '0' : dom.guestCountInput.value || '1';
      const msg = dom.rsvpMessage.value.trim();

      const lines = [
        `دعوة زفاف ${CONFIG.couple.groomNameAr} و ${CONFIG.couple.brideNameAr}`,
        `الاسم: ${guestName}`,
        `الرد: ${attendance}`,
      ];
      if (!isDeclining) {
        lines.push(`عدد الأفراد: ${count}`);
      }
      if (msg) {
        lines.push(`التهنئة: ${msg}`);
      }

      const waNum = (CONFIG.rsvp.whatsappNumber || '').replace(/[^\d]/g, '');
      const waText = encodeURIComponent(lines.join('\n'));
      const waUrl = `https://wa.me/${waNum}?text=${waText}`;

      window.open(waUrl, '_blank', 'noopener,noreferrer');

      dom.rsvpFeedback.hidden = false;
      dom.rsvpFeedback.textContent = isDeclining
        ? 'شكراً لذوقك وتمنياتك الطيبة، تم تجهيز رسالتك على واتساب 🤍'
        : 'شكراً لتأكيد حضورك! تم تجهيز رسالتك على واتساب، ننتظرك بكل سرور 🤍';
    });
  }

  /* ========================================================================
     9. STUDIO CUSTOMIZER & PERSONALIZED GUEST LINK BUILDER
     ======================================================================== */
  function buildPersonalizedUrl() {
    const url = new URL(window.location.href);
    url.searchParams.delete('studio');
    if (state.guestName) {
      url.searchParams.set('name', state.guestName);
    } else {
      url.searchParams.delete('name');
    }
    url.searchParams.set('intro', state.introStyle);
    url.searchParams.set('lang', state.nameLang);
    return url.toString();
  }

  function updateShareUrl() {
    if (!dom.shareWhatsappBtn) return;
    const personalizedLink = buildPersonalizedUrl();
    const greeting = state.guestName ? `${state.guestName}، ` : '';
    const inviteMsg =
      `${greeting}يسعدنا دعوتكم لحضور حفل زفاف ${CONFIG.couple.groomNameAr} و ${CONFIG.couple.brideNameAr} 🤍\n` +
      `افتح الهدية لمشاهدة الدعوة والتفاصيل:\n${personalizedLink}`;
    dom.shareWhatsappBtn.href = `https://wa.me/?text=${encodeURIComponent(inviteMsg)}`;
  }

  function initStudioPanel() {
    if (!state.studioEnabled) {
      dom.studioToggleBtn.classList.add('hidden');
      dom.studioPanel.hidden = true;
      return;
    }

    dom.studioToggleBtn.addEventListener('click', () => {
      const nextHidden = !dom.studioPanel.hidden;
      dom.studioPanel.hidden = nextHidden;
      dom.studioToggleBtn.setAttribute('aria-expanded', String(!nextHidden));
    });

    dom.studioCloseBtn.addEventListener('click', () => {
      dom.studioPanel.hidden = true;
      dom.studioToggleBtn.setAttribute('aria-expanded', 'false');
    });

    // Intro switcher (replays immediately so user can compare all 3)
    document.querySelectorAll('[data-intro-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.getAttribute('data-intro-choice');
        replayIntro(chosen);
        updateShareUrl();
      });
    });

    dom.replayIntroBtn.addEventListener('click', () => {
      replayIntro(state.introStyle);
    });

    // Language toggle
    const syncLangBtns = () => {
      document.querySelectorAll('[data-lang-choice]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-lang-choice') === state.nameLang);
      });
    };
    syncLangBtns();

    document.querySelectorAll('[data-lang-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.nameLang = btn.getAttribute('data-lang-choice');
        syncLangBtns();
        renderWeddingContent();
        updateShareUrl();
      });
    });

    // Live guest name preview
    dom.studioGuestInput.addEventListener('input', (e) => {
      state.guestName = e.target.value.trim();
      delete dom.rsvpName.dataset.userEdited;
      if (!state.guestName) dom.rsvpName.value = '';
      updateGuestDisplay();
    });

    // Copy personalized link
    dom.copyGuestLinkBtn.addEventListener('click', () => {
      const link = buildPersonalizedUrl();
      const showCopied = () => {
        dom.copyToast.textContent = state.guestName
          ? `تم نسخ الرابط باسم "${state.guestName}" ✓`
          : 'تم نسخ رابط الدعوة ✓';
        setTimeout(() => {
          dom.copyToast.textContent = '';
        }, 3200);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(showCopied).catch(showCopied);
      } else {
        const tmp = document.createElement('input');
        tmp.value = link;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
        showCopied();
      }
    });

    // Local file test pickers
    dom.studioVideoFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (state.localVideoUrl) URL.revokeObjectURL(state.localVideoUrl);
      state.localVideoUrl = URL.createObjectURL(file);
      state.usingRealVideo = true;
      dom.demoVideoCanvas.style.display = 'none';
      dom.heroVideo.src = state.localVideoUrl;
      dom.heroVideo.play().catch(() => {});
      updateMediaStatusNote();
    });

    dom.studioAudioFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (state.localAudioUrl) URL.revokeObjectURL(state.localAudioUrl);
      state.localAudioUrl = URL.createObjectURL(file);
      state.usingDemoAudio = false;
      dom.bgMusic.src = state.localAudioUrl;
      if (state.isOpened) {
        dom.bgMusic
          .play()
          .then(() => {
            state.musicPlaying = true;
            dom.bgMusic.volume = 0.85;
            syncMusicButtonUI();
          })
          .catch(() => {});
      }
      updateMediaStatusNote();
    });

    // Clean Guest Mode toggle
    dom.hideStudioBtn.addEventListener('click', () => {
      dom.studioPanel.hidden = true;
      dom.studioToggleBtn.classList.add('hidden');
    });
  }

  /* ========================================================================
     10. BOOTSTRAP
     ======================================================================== */
  applyIntroStyle(state.introStyle);
  renderWeddingContent();
  initMedia();
  initScrollReveal();
  initRsvp();
  initStudioPanel();
  updateMediaStatusNote();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  petalEngine.start();
})();
