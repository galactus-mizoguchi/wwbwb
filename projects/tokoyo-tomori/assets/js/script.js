/* ==========================================================================
   常夜ともり OFFICIAL SITE
   ========================================================================== */

(() => {
  'use strict';

  document.documentElement.classList.remove('no-js');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 営業時間（JST 0:00〜5:00）
  const CLOSE_HOUR = 5;
  const DAY_MINUTES = 24 * 60;
  const WEEK_MINUTES = 7 * DAY_MINUTES;
  const DAY_NAMES = ['日', '月', '火', '水', '木', '金', '土'];

  // 日本時間の「曜日・時・分」を取得する
  const getJstNow = () => {
    const jst = new Date(Date.now() + 9 * 60 * 60 * 1000);
    return {
      day: jst.getUTCDay(),
      hour: jst.getUTCHours(),
      minute: jst.getUTCMinutes(),
    };
  };

  /* ------------------------------------------------------------------------
     店の灯り（夜の配色への切り替え）
     初期値は営業時間に合わせ、押したあとは手動の状態を優先する
     ------------------------------------------------------------------------ */
  const lightSwitch = document.getElementById('light-switch');
  let isManual = false;

  const setLight = (isOn) => {
    document.body.classList.toggle('is-night', isOn);
    lightSwitch.setAttribute('aria-pressed', String(isOn));
  };

  lightSwitch.addEventListener('click', () => {
    isManual = true;
    setLight(lightSwitch.getAttribute('aria-pressed') !== 'true');
  });

  /* ------------------------------------------------------------------------
     営業状況と次の配信
     ------------------------------------------------------------------------ */
  const shopSign = document.getElementById('shop-sign');
  const shopSignState = document.getElementById('shop-sign-state');
  const nextTime = document.getElementById('next-time');
  const nextName = document.getElementById('next-name');
  const figure = document.querySelector('.tomori-figure');
  const menuItems = [...document.querySelectorAll('.menu-item')];

  // 「24:30」形式の開始時刻を、日曜0時からの分数に直す
  const toWeekMinutes = (item) => {
    const [hour, minute] = item.dataset.start.split(':').map(Number);
    return (Number(item.dataset.day) * DAY_MINUTES + hour * 60 + minute) % WEEK_MINUTES;
  };

  const updateShop = () => {
    const { day, hour, minute } = getJstNow();
    const isOpen = hour < CLOSE_HOUR;
    const now = day * DAY_MINUTES + hour * 60 + minute;

    shopSign.dataset.state = isOpen ? 'open' : 'closed';
    shopSignState.textContent = isOpen ? '営業中' : '準備中';
    figure.classList.toggle('is-closed', !isOpen);
    if (!isManual) {
      setLight(isOpen);
    }

    // いちばん近い配信を探す
    const next = menuItems
      .map((item) => ({ item, wait: (toWeekMinutes(item) - now + WEEK_MINUTES) % WEEK_MINUTES }))
      .sort((a, b) => a.wait - b.wait)[0].item;

    nextTime.textContent = `${DAY_NAMES[Number(next.dataset.day)]}曜 ${next.dataset.start}`;
    nextName.textContent = next.dataset.name;
    menuItems.forEach((item) => item.classList.toggle('is-next', item === next));
  };

  /* ------------------------------------------------------------------------
     スマホ用メニュー
     ------------------------------------------------------------------------ */
  const nav = document.getElementById('site-nav');
  const navToggle = document.getElementById('nav-toggle');

  const setNav = (isOpen) => {
    document.body.classList.toggle('is-nav-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'メニューを閉じる' : 'メニューを開く');
  };

  navToggle.addEventListener('click', () => {
    setNav(navToggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      setNav(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('is-nav-open')) {
      setNav(false);
      navToggle.focus();
    }
  });

  /* ------------------------------------------------------------------------
     お知らせ表示・カラーコードのコピー
     ------------------------------------------------------------------------ */
  const toast = document.getElementById('toast');
  let toastTimer = null;

  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add('is-shown');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-shown'), 2200);
  };

  // 架空のサイトのため、外部リンクの代わりにお知らせを出す
  document.querySelectorAll('[data-soon]').forEach((button) => {
    button.addEventListener('click', () => showToast(`${button.dataset.soon}は、ただいま準備中です`));
  });

  document.querySelectorAll('.swatch').forEach((swatch) => {
    swatch.addEventListener('click', async () => {
      const color = swatch.dataset.color.toUpperCase();
      try {
        await navigator.clipboard.writeText(color);
        showToast(`${color} をコピーしました`);
      } catch (error) {
        showToast(`コピーできませんでした（${color}）`);
      }
    });
  });

  /* ------------------------------------------------------------------------
     しゃべるミニともり
     ------------------------------------------------------------------------ */
  const heroChibi = document.getElementById('hero-chibi');
  const heroChibiTalk = document.getElementById('hero-chibi-talk');
  const CHIBI_LINES = [
    'いらっしゃい！',
    'クリームソーダ、飲んでく？',
    '朝はあかん、溶けるから。',
    'そこ、感電するで。',
    'また押したな？',
  ];
  let chibiLine = 0;

  heroChibi.addEventListener('click', () => {
    chibiLine = (chibiLine + 1) % CHIBI_LINES.length;
    heroChibiTalk.textContent = CHIBI_LINES[chibiLine];
    // 連打しても毎回跳ねるよう、クラスを付け直す
    heroChibi.classList.remove('is-jumping');
    void heroChibi.offsetWidth;
    heroChibi.classList.add('is-jumping');
  });
  heroChibi.addEventListener('animationend', () => heroChibi.classList.remove('is-jumping'));

  /* ------------------------------------------------------------------------
     表情の切り替え
     ------------------------------------------------------------------------ */
  const aboutFace = document.getElementById('about-face');
  const aboutTalk = document.getElementById('about-talk');
  const faceButtons = [...document.querySelectorAll('.face-button')];

  faceButtons.forEach((button) => {
    button.addEventListener('click', () => {
      faceButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      aboutFace.src = button.querySelector('img').src;
      aboutFace.alt = `ともりの表情：${button.textContent.trim()}`;
      aboutTalk.textContent = button.dataset.line;
      aboutFace.classList.remove('is-changed');
      void aboutFace.offsetWidth;
      aboutFace.classList.add('is-changed');
    });
  });

  /* ------------------------------------------------------------------------
     チャームポイント（番号か、その場所を押すと説明を出す）
     ------------------------------------------------------------------------ */
  const charmStage = document.getElementById('charm-stage');
  const charmFigure = charmStage.querySelector('.charm-figure');
  const charmPoints = [...charmStage.querySelectorAll('.charm-pin')].map((pin) => ({
    pin,
    note: document.getElementById(pin.getAttribute('aria-controls')),
    // 反応する範囲。図の左上を0、右下を100とした「左 上 右 下」
    areas: pin.dataset.area.split(',').map((area) => area.trim().split(' ').map(Number)),
  }));

  // 同じ場所をもう一度押すか、pointなしで呼ぶと閉じる
  const openCharm = (point) => {
    charmPoints.forEach((item) => {
      const isOpen = item === point && !item.note.classList.contains('is-open');
      item.note.classList.toggle('is-open', isOpen);
      item.pin.setAttribute('aria-expanded', String(isOpen));
    });
  };

  charmPoints.forEach((point, index) => {
    const { pin, note } = point;
    const x = pin.style.getPropertyValue('--x');
    note.style.setProperty('--x', x);
    note.style.setProperty('--y', pin.style.getPropertyValue('--y'));
    note.classList.toggle('is-left', Number(x) < 0.5);

    const nextButton = document.createElement('button');
    nextButton.type = 'button';
    nextButton.className = 'charm-next';
    nextButton.textContent = 'つぎを見る';
    nextButton.addEventListener('click', () => {
      const next = charmPoints[(index + 1) % charmPoints.length];
      openCharm(next);
      next.pin.focus({ preventScroll: true });
      next.note.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
    note.append(nextButton);
  });

  charmFigure.addEventListener('click', (event) => {
    const pin = event.target.closest('.charm-pin');
    const rect = charmFigure.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 100;
    const y = (event.clientY - rect.top) / rect.height * 100;
    openCharm(charmPoints.find((point) => (pin
      ? point.pin === pin
      : point.areas.some(([left, top, right, bottom]) => x >= left && x <= right && y >= top && y <= bottom))));
  });

  // 図と説明の外を押すか、Escキーで閉じる
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.charm-figure, .charm-list')) {
      openCharm();
    }
  });
  document.addEventListener('keydown', (event) => {
    const opened = charmPoints.find(({ note }) => note.classList.contains('is-open'));
    if (event.key === 'Escape' && opened) {
      openCharm();
      opened.pin.focus({ preventScroll: true });
    }
  });

  /* ------------------------------------------------------------------------
     動画（画面に入っている間だけ再生する）
     ------------------------------------------------------------------------ */
  const videos = document.querySelectorAll('video[data-autoplay]');

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          // 自動再生が止められた場合は、静止画のまま見せる
          target.play().catch(() => {});
        } else {
          target.pause();
        }
      });
    }, { rootMargin: '120px 0px' });
    videos.forEach((video) => videoObserver.observe(video));
  }

  /* ------------------------------------------------------------------------
     飾りの奥行き、泡、スクロールでのずらし
     ------------------------------------------------------------------------ */
  const root = document.documentElement;

  document.querySelectorAll('[data-depth]').forEach((prop) => {
    prop.style.setProperty('--depth', prop.dataset.depth);
  });

  if (!prefersReducedMotion) {
    document.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') {
        return;
      }
      root.style.setProperty('--mx', (event.clientX / window.innerWidth * 2 - 1).toFixed(3));
      root.style.setProperty('--my', (event.clientY / window.innerHeight * 2 - 1).toFixed(3));
    });

    const bubbles = document.getElementById('bubbles');
    for (let i = 0; i < 16; i += 1) {
      const bubble = document.createElement('span');
      const time = 9 + Math.random() * 10;
      bubble.className = 'bubble';
      bubble.style.setProperty('--x', `${Math.random() * 100}%`);
      bubble.style.setProperty('--size', `${10 + Math.random() * 34}px`);
      bubble.style.setProperty('--time', `${time}s`);
      bubble.style.setProperty('--delay', `${-Math.random() * time}s`);
      bubbles.append(bubble);
    }

    // 画面の外にある飾りは止めて、描画の負担を抑える
    if ('IntersectionObserver' in window) {
      const decoObserver = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => target.classList.toggle('is-offscreen', !isIntersecting));
      }, { rootMargin: '100px 0px' });
      document.querySelectorAll('.deco').forEach((section) => decoObserver.observe(section));
    }

    const shiftItems = [...document.querySelectorAll('[data-scroll-shift]')];
    let isTicking = false;
    const updateShift = () => {
      isTicking = false;
      shiftItems.forEach((item) => {
        const { top, height } = item.parentElement.getBoundingClientRect();
        const progress = (top + height / 2 - window.innerHeight / 2) / window.innerHeight;
        const ratio = Math.max(-1, Math.min(1, progress));
        item.style.setProperty('--shift', (-ratio * Number(item.dataset.scrollShift)).toFixed(1));
      });
    };
    window.addEventListener('scroll', () => {
      if (!isTicking) {
        isTicking = true;
        window.requestAnimationFrame(updateShift);
      }
    }, { passive: true });
    updateShift();
  }

  /* ------------------------------------------------------------------------
     スクロールで出現
     ------------------------------------------------------------------------ */
  const revealItems = document.querySelectorAll('[data-reveal]');

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealItems.forEach((item) => observer.observe(item));
  }

  /* ------------------------------------------------------------------------
     初期化
     ------------------------------------------------------------------------ */
  updateShop();
  window.setInterval(updateShop, 30 * 1000);
})();
