/* 小七答疑室阅读站。所有题库内容均来自手动发布的 snapshot。 */
(() => {
  /* 站点配置：在 brandIcon 中填入图片路径（如 './assets/logo.png'）即可替换左上角默认图标 */
  const SITE_CONFIG = {
    brandIcon: './assets/logo.png'
  };

  const $ = selector => document.querySelector(selector);
  const escape = s =>
    String(s).replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  const route = (kind, id = '') => '#/' + kind + (id ? '/' + encodeURIComponent(id) : '');

  let data;
  let sections = [];
  let searchTimer;
  let toastTimer;

  const counts = subject => ({
    chapters: subject.chapters.length,
    sections: subject.chapters.reduce((n, c) => n + c.sections.length, 0),
    questions: subject.chapters.reduce(
      (n, c) => n + c.sections.reduce((k, s) => k + s.questionCount, 0),
      0
    )
  });

  const descriptions = [
    '从极限与连续出发，理解微积分的思想，在推导与应用中建立分析的直觉。',
    '从矩阵到向量空间，梳理代数结构，在计算与证明中理解线性世界。'
  ];

  try {
    document.body.classList.toggle('dark', localStorage.getItem('xiaoqi-theme') === 'dark');
    document.body.classList.toggle('large-text', localStorage.getItem('xiaoqi-large') === '1');
  } catch {}

  if (SITE_CONFIG.brandIcon) {
    const iconSlot = $('#brand-icon');
    const existingImg = iconSlot?.querySelector('img');
    if (existingImg) {
      if (existingImg.getAttribute('src') !== SITE_CONFIG.brandIcon) {
        existingImg.src = SITE_CONFIG.brandIcon;
      }
    } else if (iconSlot) {
      iconSlot.innerHTML = `<img src="${escape(SITE_CONFIG.brandIcon)}" alt="" width="36" height="36" decoding="sync" fetchpriority="high">`;
    }
  }

  function toast(message) {
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2200);
  }

  function closeMenu() {
    $('#sidebar').classList.remove('open');
    $('#shade').hidden = true;
    $('#menu').setAttribute('aria-expanded', 'false');
  }

  function nav(active) {
    const subjectLinks = data.subjects
      .map(
        (s, i) =>
          `<a class="nav-link ${active === s.id ? 'active' : ''}" href="${route('subject', s.id)}">
            <span class="nav-icon">${i === 0 ? '∫' : '▦'}</span>
            <span>${escape(s.title)}</span>
            <span class="nav-count">${counts(s).questions}</span>
          </a>`
      )
      .join('');

    const docLinks = [
      ['updates', '◷', '更新记录'],
      ['contributors', '♧', '贡献者'],
      ['about', 'ⓘ', '关于题库']
    ]
      .map(
        ([id, icon, title]) =>
          `<a class="nav-link ${active === id ? 'active' : ''}" href="${route('document', id)}">
            <span class="nav-icon">${icon}</span>
            <span>${title}</span>
          </a>`
      )
      .join('');

    $('#navigation').innerHTML =
      `<a class="nav-link ${active === 'home' ? 'active' : ''}" href="#/home">
        <span class="nav-icon">⌂</span>
        <span>阅读首页</span>
      </a>
      <div class="nav-label">学科题库</div>
      ${subjectLinks}
      <div class="nav-label">关于与记录</div>
      ${docLinks}`;
  }

  function hero() {
    return `<section class="hero">
      <div class="hero-copy">
        <h1>让好题留下来，<br>让思考<em>传下去。</em></h1>
        <p>从一道题的想法，到一份完整的解答。这里记录小七答疑室的积累，陪伴你的每一次思考。</p>
      </div>
      <div class="hero-art" aria-hidden="true">
        <svg viewBox="0 0 310 275" fill="none">
          <defs>
            <pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse">
              <path d="M25 0H0V25" stroke="#b9d3ad" stroke-opacity=".13"/>
            </pattern>
          </defs>
          <rect width="310" height="275" fill="url(#grid)"/>
          <circle cx="170" cy="134" r="86" stroke="#c0d4af" stroke-opacity=".24"/>
          <ellipse cx="170" cy="134" rx="86" ry="31" stroke="#c0d4af" stroke-opacity=".35" transform="rotate(-30 170 134)"/>
          <ellipse cx="170" cy="134" rx="35" ry="86" stroke="#c0d4af" stroke-opacity=".35" transform="rotate(-30 170 134)"/>
          <path d="M65 221H277M99 246V37M91 45L99 37L107 45M269 213L277 221L269 229" stroke="#c0d4af" stroke-opacity=".4"/>
          <path d="M62 217C114 217 120 194 143 151C166 108 191 84 261 75" stroke="#d2dfb5" stroke-width="1.8"/>
          <circle cx="143" cy="151" r="4" fill="#d2dfb5"/>
          <text x="220" y="239" fill="#c0d4af" font-family="Georgia" font-style="italic" font-size="17">x</text>
          <text x="110" y="48" fill="#c0d4af" font-family="Georgia" font-style="italic" font-size="17">y</text>
          <text x="190" y="50" fill="#c0d4af" font-family="Georgia" font-style="italic" font-size="22">f(x)</text>
        </svg>
      </div>
    </section>`;
  }

  function subjectCard(s, i) {
    const n = counts(s);
    const desc = descriptions[i] || '按教材章节查阅题目、解题想法与完整解答。';
    return `<a href="${route('subject', s.id)}" class="subject-card">
      <div class="card-top">
        <h3>${escape(s.title)}</h3>
        <span class="subject-badge" aria-hidden="true">${i === 0 ? '∫' : 'A'}</span>
      </div>
      <p>${escape(desc)}</p>
      <div class="card-bottom">
        <span><b>${n.chapters}</b> 个章节</span>
        <span><b>${n.questions}</b> 道题目</span>
        <span class="card-arrow" aria-hidden="true">↗</span>
      </div>
    </a>`;
  }

  function home() {
    nav('home');
    $('#breadcrumb').innerHTML = '传承题库 <span>/</span> 阅读首页';
    const questionCount = sections.reduce((n, s) => n + s.questionCount, 0);

    const previewList = questionCount
      ? sections
          .slice(0, 4)
          .map(
            s => `<a class="section-row" href="${route('read', s.id)}">
              <span>${escape(s.title)}<small class="row-sub">${escape(s.subjectTitle)} · ${escape(s.chapterTitle)}</small></span>
              <span class="row-count">${s.questionCount} 题 →</span>
            </a>`
          )
          .join('')
      : `<div class="empty-inline">
          <span class="empty-symbol">⌁</span>
          <div>
            <h3>好题正在整理中</h3>
            <p>首批题目将在审核定稿后发布，你可以先浏览两门学科的章节。</p>
          </div>
        </div>`;

    $('#main').innerHTML =
      hero() +
      `<div class="section-heading">
        <h2>选择学科</h2>
      </div>
      <section class="subject-grid" aria-label="选择学科">
        ${data.subjects.map(subjectCard).join('')}
      </section>
      <div class="home-lower">
        <section>
          <div class="section-heading">
            <h2>${questionCount ? '题库速览' : '最近更新'}</h2>
          </div>
          <div class="quiet-panel">${previewList}</div>
        </section>
        <section>
          <div class="section-heading">
            <h2>使用方式</h2>
          </div>
          <div class="quiet-panel">
            <div class="reading-steps">
              <span class="step-number">01</span>
              <div><b>先看题面独立思考</b><p>每道题默认只展示题干，给自己留出思考空间。</p></div>
            </div>
            <div class="reading-steps">
              <span class="step-number">02</span>
              <div><b>按需展开解题想法</b><p>卡壳时点击“查看想法”，抓住切入点再继续推导。</p></div>
            </div>
            <div class="reading-steps">
              <span class="step-number">03</span>
              <div><b>核对解答与易错点</b><p>展开完整解答，检查推导细节与常见误区。</p></div>
            </div>
          </div>
        </section>
      </div>`;
  }

  function subjectPage(s) {
    nav(s.id);
    $('#breadcrumb').innerHTML = `传承题库 <span>/</span> ${escape(s.title)}`;
    const n = counts(s);

    const chapterList = s.chapters
      .map(
        c => `<details class="chapter" ${c.sections.length ? 'open' : ''}>
          <summary>
            <span class="chapter-index">${String(c.order).padStart(2, '0')}</span>
            <span class="chapter-title">${escape(c.title)}</span>
            <span class="chapter-count">${c.sections.reduce((acc, sec) => acc + sec.questionCount, 0)} 题</span>
          </summary>
          <div class="chapter-content">
            ${
              c.sections.length
                ? c.sections
                    .map(
                      x => `<a class="section-row" href="${route('read', x.id)}">
                        <span>${escape(x.title)}</span>
                        <span class="row-count">${x.questionCount} 题 →</span>
                      </a>`
                    )
                    .join('')
                : '<p class="empty-chapter">本章题目整理中，审核后陆续上线。</p>'
            }
          </div>
        </details>`
      )
      .join('');

    $('#main').innerHTML =
      `<section class="page-title">
        <h1>${escape(s.title)}</h1>
        <div class="stat-chips">
          <span><b>${n.chapters}</b> 个章节</span>
          <span><b>${n.sections}</b> 个小节</span>
          <span><b>${n.questions}</b> 道题目</span>
        </div>
      </section>` + chapterList;
  }

  function typeset(root = document) {
    root.querySelectorAll('.math-source').forEach(el => {
      try {
        katex.render(el.dataset.tex, el, {
          displayMode: el.dataset.display === 'true',
          throwOnError: true,
          strict: 'ignore',
          trust: false
        });
      } catch {
        el.classList.add('formula-error');
        el.textContent = el.dataset.tex;
        el.title = '公式暂未正确显示';
      }
    });
  }

  function fixLinks(root = document) {
    const map = {
      '03-周更新记录.md': 'updates',
      '04-贡献者名单.md': 'contributors',
      'README.md': 'about'
    };
    root.querySelectorAll('.prose a').forEach(a => {
      const href = a.getAttribute('href');
      if (!href) return;
      let clean;
      try {
        clean = decodeURIComponent(href).replace(/^\.\//, '');
      } catch {
        return;
      }
      if (map[clean]) {
        a.href = route('document', map[clean]);
      } else if (sections.some(s => s.id === clean)) {
        a.href = route('read', clean);
      } else if (/^https?:/.test(href)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      } else if (!href.startsWith('#') && !href.startsWith('mailto:')) {
        a.removeAttribute('href');
        a.title = '该链接未纳入公开题库';
      }
    });
  }

  /**
   * 将小节的原始 HTML 解析为结构化的题目卡片数据：
   * - 保留 h1 与前置说明
   * - 按 h2（优先匹配 /^题目/）拆分题目卡片
   * - 在卡片内部将“想法”“解答”“易错点”分离为可折叠区块
   */
  function parseSectionHtml(html) {
    const temp = document.createElement('div');
    temp.innerHTML = html;

    const nodes = [...temp.childNodes];
    const hasQuestionH2 = nodes.some(
      n => n.nodeType === 1 && n.tagName === 'H2' && /^题目/.test(n.textContent.trim())
    );

    const isQuestionHeading = node => {
      if (node.nodeType !== 1 || node.tagName !== 'H2') return false;
      return hasQuestionH2 ? /^题目/.test(node.textContent.trim()) : true;
    };

    let pageTitle = '';
    const introNodes = [];
    const cards = [];
    let current = null;
    let currentPart = 'statement';

    for (const node of nodes) {
      if (node.nodeType === 3 && !node.textContent.trim()) continue;

      if (!current && node.nodeType === 1 && node.tagName === 'H1' && !pageTitle) {
        pageTitle = node.textContent.trim();
        continue;
      }

      if (isQuestionHeading(node)) {
        current = {
          id: node.id || `question-${cards.length + 1}`,
          titleHtml: node.innerHTML.trim().replace(/^题目\s*(\d+)/, '题目 $1'),
          statement: [],
          idea: [],
          solution: [],
          pitfall: []
        };
        cards.push(current);
        currentPart = 'statement';
        continue;
      }

      if (!current) {
        introNodes.push(node);
        continue;
      }

      // 忽略卡片之间的 <hr> 分隔线
      if (node.nodeType === 1 && node.tagName === 'HR') continue;

      // 识别卡片内的功能区标题
      if (node.nodeType === 1 && node.tagName === 'H3') {
        const headingText = node.textContent.trim();
        if (headingText === '想法') {
          currentPart = 'idea';
          continue;
        }
        if (headingText === '解答') {
          currentPart = 'solution';
          continue;
        }
        if (headingText === '易错点') {
          currentPart = 'pitfall';
          continue;
        }
      }

      // 容错：若出现非题目类的误解析 h2（例如 Markdown 中文字紧跟 ---），降级为普通段落
      let targetNode = node;
      if (node.nodeType === 1 && node.tagName === 'H2') {
        const p = document.createElement('p');
        p.innerHTML = node.innerHTML;
        targetNode = p;
      }

      current[currentPart].push(targetNode);
    }

    const toHtml = list => {
      const box = document.createElement('div');
      list.forEach(n => box.appendChild(n.cloneNode(true)));
      return box.innerHTML.trim();
    };

    return {
      pageTitle,
      introHtml: toHtml(introNodes),
      cards: cards.map((c, idx) => ({
        index: idx + 1,
        id: c.id,
        titleHtml: c.titleHtml,
        statementHtml: toHtml(c.statement),
        ideaHtml: toHtml(c.idea),
        solutionHtml: toHtml(c.solution),
        pitfallHtml: toHtml(c.pitfall)
      }))
    };
  }

  function renderQuestionCard(card) {
    const hasIdea = Boolean(card.ideaHtml);
    const hasSolution = Boolean(card.solutionHtml || card.pitfallHtml);
    const num = String(card.index).padStart(2, '0');

    const ideaBtn = hasIdea
      ? `<button class="toggle-btn" type="button" data-toggle="idea" aria-expanded="false">
          <span class="toggle-arrow" aria-hidden="true">▸</span>
          <span class="toggle-label">查看想法</span>
        </button>`
      : '';

    const solutionBtn = hasSolution
      ? `<button class="toggle-btn toggle-btn-primary" type="button" data-toggle="solution" aria-expanded="false">
          <span class="toggle-arrow" aria-hidden="true">▸</span>
          <span class="toggle-label">查看解答</span>
        </button>`
      : '';

    const ideaPanel = hasIdea
      ? `<div class="card-drawer drawer-idea" data-panel="idea" hidden>
          <div class="drawer-title">解题想法</div>
          <div class="prose">${card.ideaHtml}</div>
        </div>`
      : '';

    const pitfallBlock = card.pitfallHtml
      ? `<div class="pitfall-box">
          <div class="pitfall-title">易错点</div>
          <div class="prose">${card.pitfallHtml}</div>
        </div>`
      : '';

    const solutionPanel = hasSolution
      ? `<div class="card-drawer drawer-solution" data-panel="solution" hidden>
          ${card.solutionHtml ? `<div class="drawer-title">完整解答</div><div class="prose">${card.solutionHtml}</div>` : ''}
          ${pitfallBlock}
        </div>`
      : '';

    return `<section class="question-card" id="${escape(card.id)}">
      <header class="question-head">
        <span class="question-num">${num}</span>
        <h2 class="question-title">${card.titleHtml}</h2>
      </header>
      <div class="question-body prose">${card.statementHtml}</div>
      ${
        hasIdea || hasSolution
          ? `<div class="question-actions">${ideaBtn}${solutionBtn}</div>`
          : ''
      }
      ${ideaPanel}
      ${solutionPanel}
    </section>`;
  }

  function setDrawerState(cardEl, type, open) {
    const btn = cardEl.querySelector(`[data-toggle="${type}"]`);
    const panel = cardEl.querySelector(`[data-panel="${type}"]`);
    if (!btn || !panel) return;
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle('is-open', open);
    const label = btn.querySelector('.toggle-label');
    if (label) {
      if (type === 'idea') label.textContent = open ? '收起想法' : '查看想法';
      if (type === 'solution') label.textContent = open ? '收起解答' : '查看解答';
    }
  }

  function updateExpandAllButton() {
    const expandAllBtn = $('#toggle-all');
    if (!expandAllBtn) return;
    const panels = [...document.querySelectorAll('.question-card [data-panel]')];
    const allOpen = panels.length > 0 && panels.every(p => !p.hidden);
    expandAllBtn.textContent = allOpen ? '全部收起' : '全部展开';
    expandAllBtn.dataset.state = allOpen ? 'open' : 'closed';
  }

  function readPage(s) {
    nav(s.subjectId);
    $('#breadcrumb').innerHTML =
      `<a href="${route('subject', s.subjectId)}">${escape(s.subjectTitle)}</a>` +
      `<span>/</span>${escape(s.chapterTitle)}` +
      `<span>/</span>${escape(s.title)}`;

    const same = sections.filter(x => x.subjectId === s.subjectId);
    const idx = same.findIndex(x => x.id === s.id);
    const prev = same[idx - 1];
    const next = same[idx + 1];

    const parsed = parseSectionHtml(s.html);
    const hasCards = parsed.cards.length > 0;

    const contentHtml = hasCards
      ? `${parsed.introHtml ? `<div class="section-intro prose">${parsed.introHtml}</div>` : ''}
         <div class="question-list">${parsed.cards.map(renderQuestionCard).join('')}</div>`
      : `<div class="prose">${s.html}</div>`;

    const tocHtml = hasCards
      ? parsed.cards
          .map(c => `<a href="#${escape(c.id)}" data-heading="${escape(c.id)}">${c.titleHtml}</a>`)
          .join('')
      : '';

    $('#main').innerHTML = `<div class="article-layout">
      <article class="article-body">
        <div class="article-toolbar">
          <a class="text-button back-link" href="${route('subject', s.subjectId)}">← 返回章节</a>
          <div class="article-actions">
            ${hasCards ? '<button class="text-button" id="toggle-all" type="button" data-state="closed">全部展开</button>' : ''}
            <button class="text-button" id="text-size" type="button">字号 A / A+</button>
            <button class="text-button" id="copy-link" type="button">复制链接</button>
            <button class="text-button" id="print" type="button">打印</button>
          </div>
        </div>

        <header class="article-header">
          <h1>${escape(parsed.pageTitle || s.title)}</h1>
        </header>

        ${contentHtml}

        <div class="article-pagination">
          ${
            prev
              ? `<a href="${route('read', prev.id)}"><small>← 上一节</small>${escape(prev.title)}</a>`
              : '<span></span>'
          }
          ${
            next
              ? `<a href="${route('read', next.id)}" class="next-link"><small>下一节 →</small>${escape(next.title)}</a>`
              : ''
          }
        </div>
      </article>

      <aside class="toc" aria-label="本页题目">
        <div class="toc-title">本页题目</div>
        <div id="toc-items">${tocHtml}</div>
      </aside>
    </div>`;

    if (!hasCards) {
      $('#toc-items').innerHTML = [...document.querySelectorAll('.prose h2, .prose h3')]
        .map(
          h =>
            `<a class="${h.tagName === 'H3' ? 'sub' : ''}" href="#${h.id}" data-heading="${h.id}">${escape(
              h.textContent
            )}</a>`
        )
        .join('');
    }

    // 绑定单题展开/收起事件
    document.querySelectorAll('.question-card .toggle-btn').forEach(btn => {
      btn.onclick = () => {
        const cardEl = btn.closest('.question-card');
        const type = btn.dataset.toggle;
        const willOpen = btn.getAttribute('aria-expanded') !== 'true';
        setDrawerState(cardEl, type, willOpen);
        updateExpandAllButton();
      };
    });

    // 绑定全部展开/收起
    const toggleAllBtn = $('#toggle-all');
    if (toggleAllBtn) {
      toggleAllBtn.onclick = () => {
        const shouldOpen = toggleAllBtn.dataset.state !== 'open';
        document.querySelectorAll('.question-card').forEach(cardEl => {
          setDrawerState(cardEl, 'idea', shouldOpen);
          setDrawerState(cardEl, 'solution', shouldOpen);
        });
        updateExpandAllButton();
      };
    }

    $('#text-size').onclick = () => {
      document.body.classList.toggle('large-text');
      try {
        localStorage.setItem(
          'xiaoqi-large',
          document.body.classList.contains('large-text') ? '1' : '0'
        );
      } catch {}
    };

    $('#copy-link').onclick = async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        toast('阅读链接已复制');
      } catch {
        toast('请复制浏览器地址栏中的链接');
      }
    };

    $('#print').onclick = () => window.print();

    typeset($('#main'));
    fixLinks($('#main'));
  }

  function documentPage(doc) {
    nav(doc.id);
    $('#breadcrumb').innerHTML = `传承题库 <span>/</span> ${escape(doc.title)}`;
    $('#main').innerHTML = `<article class="document">
      <div class="page-title">
        <h1>${escape(doc.title)}</h1>
      </div>
      <div class="prose">${doc.html.replace(/^<h1[^>]*>[\s\S]*?<\/h1>/, '')}</div>
    </article>`;
    typeset($('#main'));
    fixLinks($('#main'));
  }

  function render() {
    if (!data) return;
    const raw = location.hash.slice(1) || '/home';
    if (!raw.startsWith('/')) return;
    const [kind, ...pieces] = raw.slice(1).split('/');
    let id = '';
    try {
      id = decodeURIComponent(pieces.join('/'));
    } catch {
      id = '';
    }
    closeMenu();

    if (kind === 'home') {
      home();
    } else if (kind === 'subject' && data.subjects.some(s => s.id === id)) {
      subjectPage(data.subjects.find(s => s.id === id));
    } else if (kind === 'read' && sections.some(s => s.id === id)) {
      readPage(sections.find(s => s.id === id));
    } else if (kind === 'document' && data.documents.some(s => s.id === id)) {
      documentPage(data.documents.find(s => s.id === id));
    } else {
      $('#main').innerHTML = `<section class="page-title">
        <h1>这一页暂未收录</h1>
        <p>内容可能已经调整，请返回学科目录查找。</p>
      </section>
      <a class="back-link" href="#/home">← 返回首页</a>`;
      nav('');
    }

    document.title = ($('#main h1')?.textContent || '传承题库') + ' · 小七答疑室';
    window.scrollTo(0, 0);
  }

  function showSearch() {
    $('#search-dialog').showModal();
    $('#search-input').focus();
    search();
  }

  function search() {
    const query = $('#search-input').value.trim();
    const target = $('#search-results');
    if (!data) return;
    if (!query) {
      target.innerHTML =
        '<div class="search-empty">输入关键词，搜索章节与已发布题目。<br>例如：极限、矩阵、线性方程组</div>';
      return;
    }

    const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const all = [
      ...data.subjects.map(s => ({
        title: s.title,
        text: s.title,
        url: route('subject', s.id),
        context: '学科目录'
      })),
      ...data.subjects.flatMap(s =>
        s.chapters.map(c => ({
          title: c.title,
          text: s.title + ' ' + c.title,
          url: route('subject', s.id),
          context: s.title + ' · 章节目录'
        }))
      ),
      ...sections.map(s => ({
        title: s.title,
        text: s.searchText + ' ' + s.subjectTitle + ' ' + s.chapterTitle,
        url: route('read', s.id),
        context: s.subjectTitle + ' · ' + s.chapterTitle,
        content: s.searchText
      }))
    ];

    const results = all
      .filter(s => terms.every(t => s.text.toLocaleLowerCase().includes(t)))
      .slice(0, 30);

    target.innerHTML = results.length
      ? results
          .map(r => {
            let snippet = '';
            if (r.content) {
              const pos = r.content.toLocaleLowerCase().indexOf(terms[0]);
              const start = Math.max(0, pos - 35);
              snippet = `<p>${escape(r.content.slice(start, start + 150))}</p>`;
            }
            return `<a class="search-result" href="${r.url}">
              <strong>${escape(r.title)}</strong>
              <small>${escape(r.context)}</small>
              ${snippet}
            </a>`;
          })
          .join('')
      : '<div class="search-empty">没有找到相关内容，可以换一个关键词试试。</div>';
  }

  $('#search-open').onclick = showSearch;
  $('#search-close').onclick = () => $('#search-dialog').close();
  $('#search-input').oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(search, 120);
  };
  $('#search-results').onclick = e => {
    if (e.target.closest('a')) $('#search-dialog').close();
  };
  $('#search-dialog').onclick = e => {
    if (e.target === $('#search-dialog')) {
      const r = e.target.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      ) {
        e.target.close();
      }
    }
  };

  $('#theme').onclick = () => {
    document.body.classList.toggle('dark');
    try {
      localStorage.setItem(
        'xiaoqi-theme',
        document.body.classList.contains('dark') ? 'dark' : 'light'
      );
    } catch {}
  };

  $('#menu').onclick = () => {
    const open = $('#sidebar').classList.toggle('open');
    $('#shade').hidden = !open;
    $('#menu').setAttribute('aria-expanded', String(open));
  };
  $('#shade').onclick = closeMenu;

  document.addEventListener('keydown', e => {
    if (
      e.key === '/' &&
      !/INPUT|TEXTAREA/.test(e.target.tagName) &&
      !$('#search-dialog').open
    ) {
      e.preventDefault();
      showSearch();
    }
    if (e.key === 'Escape') closeMenu();
  });

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-heading]');
    if (a) {
      e.preventDefault();
      document.getElementById(a.dataset.heading)?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  window.addEventListener('hashchange', render);

  fetch('./data.json')
    .then(r => {
      if (!r.ok) throw new Error('题库数据读取失败');
      return r.json();
    })
    .then(d => {
      data = d;
      sections = d.subjects.flatMap(s =>
        s.chapters.flatMap(c =>
          c.sections.map(x => ({
            ...x,
            subjectId: s.id,
            subjectTitle: s.title,
            chapterTitle: c.title
          }))
        )
      );
      const updatedEl = $('#last-updated');
      if (updatedEl && d.importedAt) {
        const dt = new Date(d.importedAt);
        const formatted = Number.isNaN(dt.getTime())
          ? String(d.importedAt).slice(0, 10)
          : `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        updatedEl.textContent = `Last Updated on ${formatted}`;
      }
      render();
    })
    .catch(() => {
      $('#main').innerHTML = '<div class="loading">题库暂时无法加载，请刷新页面重试。</div>';
    });
})();
