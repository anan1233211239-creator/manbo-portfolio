/* ============================================================
   曼波大王（小安）· 作品集 Vol.2
   交互脚本：没有第三方依赖，所有功能都是“有就增强，没有也能用”。
   ============================================================ */

(() => {
  'use strict';

  /* ---------- 年份自动更新 ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- 移动端导航 ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  const header = document.querySelector('.site-header');

  function closeNav() {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isOpen));
      nav.classList.toggle('is-open', !isOpen);
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeNav();
    });

    document.addEventListener('click', (event) => {
      if (!nav.classList.contains('is-open')) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      closeNav();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 760) closeNav();
    });
  }

  /* ---------- 页头滚动分割线 ---------- */
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- 元素滚动入场 ---------- */
  const reveals = document.querySelectorAll('.reveal');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    reveals.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- 导航高亮当前区块 ---------- */
  const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
  const sections = [
    ...new Set(
      navLinks
        .map((link) => document.querySelector(link.getAttribute('href')))
        .filter(Boolean)
    ),
  ];

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            if (link.getAttribute('href') === `#${entry.target.id}`) {
              link.setAttribute('aria-current', 'true');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((section) => spy.observe(section));
  }

  /* ---------- 作品详情弹层 ---------- */
  const dialog = document.getElementById('work-dialog');
  const hitButtons = document.querySelectorAll('.work__hit');

  /* 读取作品的所有图片：优先 data-images，兼容旧的 data-img */
  function getWorkImages(card) {
    const raw = (card.dataset.images || card.dataset.img || '').trim();
    return raw
      .split(',')
      .map((src) => src.trim())
      .filter(Boolean);
  }

  if (dialog && typeof dialog.showModal === 'function') {
    const els = {
      img: document.getElementById('dialog-img'),
      thumbs: document.getElementById('dialog-thumbs'),
      meta: document.getElementById('dialog-meta'),
      title: document.getElementById('dialog-title'),
      desc: document.getElementById('dialog-desc'),
      tags: document.getElementById('dialog-tags'),
      link: document.getElementById('dialog-link'),
    };
    const closeButton = dialog.querySelector('.dialog__close');
    let lastTrigger = null;
    let currentImages = [];
    let currentTitle = '';

    /* 多图作品：在卡片图片右上角显示「N 张图」 */
    document.querySelectorAll('.work').forEach((card) => {
      const count = getWorkImages(card).length;
      if (count < 2) return;
      const media = card.querySelector('.work__media');
      if (!media || media.querySelector('.work__count')) return;
      const badge = document.createElement('span');
      badge.className = 'work__count';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = `${count} 张图`;
      media.appendChild(badge);
    });

    function updateDialogImage(index) {
      if (!els.img) return;
      const total = currentImages.length;
      const safeIndex = total ? Math.max(0, Math.min(index, total - 1)) : 0;
      const src = currentImages[safeIndex] || '';

      if (src) {
        els.img.src = src;
        els.img.alt = currentTitle
          ? `${currentTitle}作品图${
              total > 1 ? `（第 ${safeIndex + 1} 张，共 ${total} 张）` : ''
            }`
          : '作品图';
      } else {
        els.img.removeAttribute('src');
        els.img.alt = currentTitle ? `${currentTitle}作品图` : '作品图';
      }

      if (els.thumbs) {
        Array.from(els.thumbs.children).forEach((thumb, i) => {
          if (i === safeIndex) {
            thumb.setAttribute('aria-current', 'true');
          } else {
            thumb.removeAttribute('aria-current');
          }
        });
      }
    }

    function buildDialogThumbs() {
      if (!els.thumbs) return;
      els.thumbs.textContent = '';
      const showThumbs = currentImages.length > 1;
      els.thumbs.hidden = !showThumbs;
      if (!showThumbs) return;

      currentImages.forEach((src, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `查看第 ${index + 1} 张图片`);

        const thumbImg = document.createElement('img');
        thumbImg.src = src;
        thumbImg.alt = '';
        thumbImg.loading = 'lazy';

        button.appendChild(thumbImg);
        button.addEventListener('click', () => updateDialogImage(index));
        els.thumbs.appendChild(button);
      });
    }

    function openWork(card, trigger) {
      const data = card.dataset;
      const fallbackDesc = card.querySelector('.work__desc');

      currentImages = getWorkImages(card);
      currentTitle = data.title || '';
      buildDialogThumbs();
      updateDialogImage(0);

      if (els.meta) els.meta.textContent = data.meta || '';
      if (els.title) els.title.textContent = data.title || '';
      if (els.desc) {
        els.desc.textContent = data.desc || (fallbackDesc ? fallbackDesc.textContent : '');
      }

      if (els.tags) {
        els.tags.textContent = '';
        (data.tags || '')
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
          .forEach((tag) => {
            const li = document.createElement('li');
            li.textContent = tag;
            els.tags.appendChild(li);
          });
        els.tags.hidden = els.tags.children.length === 0;
      }

      if (els.link) {
        if (data.link) {
          els.link.href = data.link;
          els.link.hidden = false;
        } else {
          els.link.hidden = true;
          els.link.removeAttribute('href');
        }
      }

      lastTrigger = trigger || null;
      dialog.showModal();

      const inner = dialog.querySelector('.dialog__inner');
      if (inner) inner.scrollTop = 0;
      dialog.scrollTop = 0;
      if (closeButton) closeButton.focus();
    }

    hitButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const card = button.closest('.work');
        if (card) openWork(card, button);
      });
    });

    /* 点击弹层外的遮罩关闭 */
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });

    if (closeButton) {
      closeButton.addEventListener('click', () => dialog.close());
    }

    /* 关闭后把焦点还给刚才点开的按钮 */
    dialog.addEventListener('close', () => {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });
  } else {
    /* 很旧的浏览器不支持 <dialog>：隐藏按钮，避免点了没反应 */
    hitButtons.forEach((button) => {
      button.hidden = true;
    });
  }

  /* ---------- 复制邮箱 ---------- */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* 权限被拒绝时走下面的兜底方案 */
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    textarea.remove();
    return ok;
  }

  document.querySelectorAll('[data-copy]').forEach((button) => {
    const label = button.querySelector('[data-copy-label]');
    const originalLabel = label ? label.textContent.trim() : '';
    const originalAria = button.getAttribute('aria-label') || '';
    let timer = null;

    button.addEventListener('click', async () => {
      const text = button.getAttribute('data-copy') || '';
      const ok = await copyText(text);

      if (label) {
        label.textContent = ok ? '已复制 ✓' : '复制失败，请手动复制';
      }
      button.setAttribute('aria-label', ok ? '已复制邮箱地址' : '复制邮箱地址，请手动复制');

      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (label) label.textContent = originalLabel;
        button.setAttribute('aria-label', originalAria);
      }, 2200);
    });
  });
})();
