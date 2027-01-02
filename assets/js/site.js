(() => {
  'use strict';
  const root = document.documentElement;
  const allowedThemes = ['pixel', 'matrix', 'ice'];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const base = document.body.dataset.base || '';
  let paused = reduceMotion.matches, frame = 0, phase = 0, inView = true;
  const canvas = document.querySelector('[data-signature]');
  const context = canvas?.getContext('2d');
  const motionButton = document.querySelector('[data-motion-toggle]');

  function setTheme(theme) {
    if (!allowedThemes.includes(theme)) theme = 'pixel';
    root.dataset.theme = theme;
    const edition = document.querySelector('[data-edition]');
    if (edition) edition.textContent = {pixel:'像素档案 / PIXEL ARCHIVE',matrix:'矩阵工作室 / MATRIX STUDIO',ice:'冰蓝实验室 / ICE LAB'}[theme];
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme)));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--paper').trim());
    try { localStorage.setItem('dragon-blog-theme', theme); } catch { /* Storage can be disabled; the selection still applies to this page. */ }
    drawSignature();
  }
  document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', () => setTheme(button.dataset.themeChoice)));

  // A real parameterized phase drawing, preserving the original D signature.
  function drawSignature() {
    if (!context || !canvas || !inView) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(bounds.width * ratio) || canvas.height !== Math.round(bounds.height * ratio)) {
      canvas.width = Math.round(bounds.width * ratio); canvas.height = Math.round(bounds.height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const { width: w, height: h } = bounds;
    const styles = getComputedStyle(root), color = styles.getPropertyValue('--figure').trim();
    context.clearRect(0, 0, w, h);
    context.strokeStyle = color; context.globalAlpha = .07; context.lineWidth = .7;
    for (let x = 20; x < w; x += 26) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, h); context.stroke(); }
    for (let y = 12; y < h; y += 26) { context.beginPath(); context.moveTo(0, y); context.lineTo(w, y); context.stroke(); }
    const radius = Math.min(w * .4, h * .52);
    for (let k = 0; k < 27; k++) {
      const bend = k / 27 * Math.PI;
      context.beginPath();
      for (let i = 0; i <= 330; i++) {
        const t = i / 330 * Math.PI * 2;
        const x = Math.cos(t) * radius * (.7 + .25 * Math.sin(bend)) + Math.sin(t * 3 + phase + bend) * radius * .16;
        const y = Math.sin(t) * radius * .73 + Math.cos(t * 2 + phase + bend) * radius * .21;
        const xx = w / 2 + x * Math.cos(bend * .12) - y * .27, yy = h / 2 + (y + x * .16) * .8;
        if (i) context.lineTo(xx, yy); else context.moveTo(xx, yy);
      }
      context.closePath(); context.globalAlpha = k % 5 === 0 ? .85 : .5; context.lineWidth = k % 5 === 0 ? 1 : .65; context.stroke();
    }
    context.globalAlpha = 1; context.fillStyle = color; context.beginPath(); context.arc(w / 2, h / 2, 2.3, 0, Math.PI * 2); context.fill();
  }
  function animate() {
    frame = 0;
    if (paused || document.hidden || !inView || !canvas) return;
    phase += .004; drawSignature(); frame = requestAnimationFrame(animate);
  }
  function resumeIfNeeded() { cancelAnimationFrame(frame); frame = 0; drawSignature(); if (!paused && !document.hidden && inView) animate(); }
  function updateMotionButton() {
    if (!motionButton) return;
    motionButton.setAttribute('aria-pressed', String(paused));
    motionButton.setAttribute('aria-label', paused ? '播放动态视觉签名' : '暂停动态视觉签名');
    const icon = motionButton.querySelector('img');
    icon.src = `${base}/assets/icons/${paused ? 'play' : 'pause'}.svg`;
  }
  motionButton?.addEventListener('click', () => { paused = !paused; updateMotionButton(); resumeIfNeeded(); });
  reduceMotion.addEventListener('change', event => { if (event.matches) paused = true; updateMotionButton(); resumeIfNeeded(); });
  document.addEventListener('visibilitychange', resumeIfNeeded);
  if (canvas && 'IntersectionObserver' in window) new IntersectionObserver(entries => { inView = entries[0].isIntersecting; resumeIfNeeded(); }, { rootMargin: '50px' }).observe(canvas);
  if (canvas && 'ResizeObserver' in window) new ResizeObserver(drawSignature).observe(canvas);
  updateMotionButton(); setTheme(root.dataset.theme || 'pixel'); resumeIfNeeded();

  // Sections and document progress remain useful with or without animation.
  const sectionLinks = [...document.querySelectorAll('[data-section-link]')];
  const sections = [...document.querySelectorAll('[data-nav-section]')];
  let scrollScheduled = false;
  function refreshPosition() {
    scrollScheduled = false;
    const length = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const progress = length ? Math.min(1, Math.max(0, scrollY / length)) : 1;
    document.querySelector('.rail')?.style.setProperty('--progress', progress);
    const label = document.querySelector('[data-progress-label]'); if (label) label.textContent = `${Math.round(progress * 100)}%`;
    if (sections.length) {
      let current = sections[0].id;
      for (const section of sections) if (section.getBoundingClientRect().top <= innerHeight * .38) current = section.id;
      if (length > 0 && scrollY >= length - 3) current = sections.at(-1).id;
      sectionLinks.forEach(link => { const active = link.dataset.sectionLink === current; link.classList.toggle('active', active); if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
    }
    refreshToc?.();
  }
  addEventListener('scroll', () => { if (!scrollScheduled) { scrollScheduled = true; requestAnimationFrame(refreshPosition); } }, { passive: true });
  addEventListener('resize', refreshPosition);

  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    let visible = 0;
    document.querySelectorAll('[data-post-category]').forEach(row => { row.hidden = category !== 'all' && row.dataset.postCategory !== category; if (!row.hidden) visible++; });
    const empty = document.querySelector('[data-no-results]'); if (empty) empty.hidden = visible !== 0;
    refreshPosition();
  }));

  // Keep short clauses together in the title and narrow table of contents.
  function wrapPhrases(element) {
    if (!element.textContent.includes('，')) return;
    const parts = element.textContent.split(/(?<=，)/u);
    element.replaceChildren(...parts.map(part => {
      const phrase = document.createElement('span');
      phrase.className = 'phrase';
      phrase.textContent = part;
      return phrase;
    }));
  }

  function tocMenu(toc, button) {
    const aside = toc.closest('.post-toc');
    const links = [...toc.children];
    function reveal(link) {
      if (!link || !toc.clientHeight) return;
      const box = toc.getBoundingClientRect(), item = link.getBoundingClientRect();
      if (item.top < box.top) toc.scrollTop += item.top - box.top - 8;
      if (item.bottom > box.bottom) toc.scrollTop += item.bottom - box.bottom + 8;
    }
    function highlight(index) {
      links.forEach((link, i) => {
        link.classList.toggle('active', i === index);
        if (i === index) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      reveal(links[index]);
    }
    function setOpen(open) {
      aside.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
      if (button.classList.contains('readtoggle')) button.textContent = open ? '收起 ▴' : '目录 ▾';
      if (open) reveal(toc.querySelector('.active'));
    }
    button.addEventListener('click', () => setOpen(!aside.classList.contains('open')));
    document.addEventListener('click', event => {
      if (aside.classList.contains('open') && (!aside.contains(event.target) || event.target.closest('a'))) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && aside.classList.contains('open')) {
        setOpen(false);
        button.focus({preventScroll: true});
      }
    });
    document.addEventListener('focusin', event => {
      if (!aside.contains(event.target) && aside.classList.contains('open')) setOpen(false);
    });
    return { setOpen, highlight };
  }

  function sectionTracker(toc, headings) {
    const aside = toc.closest('.post-toc');
    const layout = aside.closest('.reading-layout');
    const button = aside.querySelector('.toc-toggle');
    const { setOpen, highlight } = tocMenu(toc, button);
    button.hidden = false;
    if (layout.dataset.readingLayout === 'right') {
      const compact = matchMedia('(max-width:980px)');
      const placeToc = () => {
        setOpen(false);
        if (compact.matches) layout.querySelector('.post-kicker').append(aside);
        else layout.prepend(aside);
      };
      compact.addEventListener('change', placeToc);
      if (compact.matches) placeToc();
    }
    let previous;
    return () => {
      let index = 0;
      for (let i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top > 150) break;
        index = i;
      }
      if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) index = headings.length - 1;
      if (index === previous) return;
      previous = index;
      highlight(index);
    };
  }

  // Long articles list chapters only, with the current subsection pinned above them.
  function chapterTracker(toc, headings) {
    root.classList.add('chapter-reader');
    const aside = toc.closest('.post-toc');
    const chapters = headings.filter(h => h.tagName === 'H2');
    const links = [...toc.querySelectorAll('a')];
    const compact = matchMedia('(max-width:980px)');
    const number = value => String(value).padStart(2, '0');
    const title = document.querySelector('.post-article h1').textContent;
    const current = document.createElement('div');
    current.className = 'readnow';
    toc.id = 'chapter-list';
    current.innerHTML = '<span class="readlabel"></span><a class="readchapter"></a><a class="readsection"></a><button type="button" class="readtoggle" aria-controls="chapter-list" aria-expanded="false">目录 ▾</button>';
    aside.insertBefore(current, toc.parentElement);
    const [label, headline, sub, button] = current.children;
    links.forEach((link, i) => {
      const prefix = document.createElement('span');
      prefix.textContent = number(i + 1);
      link.textContent = link.textContent.replace(/^[一二三四五六七八九十百]+、/, '');
      link.prepend(prefix);
    });
    const { setOpen, highlight } = tocMenu(toc, button);
    let previous;
    compact.addEventListener('change', () => { setOpen(false); previous = undefined; refreshPosition(); });
    return () => {
      let chapter = null, part = null;
      const cutoff = compact.matches ? 106 : 90;
      for (const h of headings) {
        if (h.getBoundingClientRect().top > cutoff) break;
        if (h.tagName === 'H2') { chapter = h; part = null; }
        else part = h;
      }
      if ((part || chapter) === previous) return;
      previous = part || chapter;
      const index = chapters.indexOf(chapter);
      label.textContent = chapter ? '当前章节  ' + number(index + 1) + ' / ' + number(chapters.length) : '导读  /  目录';
      headline.textContent = chapter?.textContent || (compact.matches ? '导读 · 共 ' + chapters.length + ' 节' : title);
      headline.href = chapter ? '#' + encodeURIComponent(chapter.id) : '#main';
      sub.textContent = part?.textContent || '';
      if (part) sub.href = '#' + encodeURIComponent(part.id);
      else sub.removeAttribute('href');
      highlight(index);
    };
  }

  let refreshToc;
  const toc = document.querySelector('.toc-list');
  if (toc) {
    wrapPhrases(document.querySelector('.post-article h1'));
    const ids = new Set([...document.querySelectorAll('[id]')].map(el => el.id));
    const headings = [...document.querySelectorAll('.prose h2,.prose h3')];
    const byChapter = toc.closest('[data-chapter-nav]') && headings.some(h => h.tagName === 'H2');
    headings.forEach((heading, index) => {
      if (!heading.id) { let id = `section-${index + 1}`; while (ids.has(id)) id += '-'; heading.id = id; ids.add(id); }
      if (byChapter && heading.tagName !== 'H2') return;
      const link = document.createElement('a');
      link.href = '#' + encodeURIComponent(heading.id);
      link.dataset.level = heading.tagName.slice(1);
      link.textContent = heading.textContent;
      if (!byChapter) wrapPhrases(link);
      toc.append(link);
    });
    if (!toc.children.length) toc.closest('.toc-block').hidden = true;
    else {
      refreshToc = byChapter ? chapterTracker(toc, headings) : sectionTracker(toc, headings);
      addEventListener('load', refreshPosition);
      addEventListener('hashchange', refreshPosition);
    }
  }
  // Keep Markdown captions and notes outside the horizontally scrolling table.
  document.querySelectorAll('.prose table').forEach((table, index) => {
    const caption = table.previousElementSibling;
    const note = table.nextElementSibling;
    const wrap = document.createElement('div');
    wrap.className = 'table-scroll';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', '可横向滚动的表格');

    const isTitle = p => p?.matches('p') && p.firstElementChild?.matches('strong:only-child')
      && p.textContent.trim() === p.firstElementChild.textContent.trim();
    if (isTitle(caption) && /^(?:附?表 (?:\d+|[A-Z])|[A-Z])　/.test(caption.textContent)) {
      const panel = /^[A-Z]　/.test(caption.textContent);
      caption.classList.add(panel ? 'table-panel' : 'table-title');
      caption.id ||= 'table-caption-' + (index + 1);
      table.setAttribute('aria-labelledby', caption.id);
      const group = caption.previousElementSibling;
      if (panel && isTitle(group) && /^附?表 /.test(group.textContent)) {
        group.classList.add('table-title');
      }
    }
    if (note?.matches('p') && note.textContent.startsWith('注：')) {
      note.classList.add('table-note');
      note.id ||= 'table-note-' + (index + 1);
      table.setAttribute('aria-describedby', note.id);
      wrap.classList.add('has-note');
    }
    table.replaceWith(wrap);
    wrap.append(table);
  });
  document.querySelectorAll('.prose pre').forEach(pre => {
    const code = pre.querySelector('code'); if (!code || !navigator.clipboard?.writeText) return;
    const button = document.createElement('button'); button.className = 'code-copy'; button.type = 'button'; button.textContent = '复制'; button.setAttribute('aria-label','复制此代码块');
    button.addEventListener('click', async () => { try { await navigator.clipboard.writeText(code.textContent); button.textContent = '已复制'; setTimeout(() => button.textContent = '复制', 1600); } catch { button.textContent = '请手动选择'; } }); pre.prepend(button);
  });
  refreshPosition();
})();
