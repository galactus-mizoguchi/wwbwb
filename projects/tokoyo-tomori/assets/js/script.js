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
