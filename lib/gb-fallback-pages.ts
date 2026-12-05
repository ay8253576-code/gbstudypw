import {BRAND_NAME, CONTACT_SUPPORT_URL, ICON_LOCAL_PATH, TELEGRAM_URL} from './gb-hybrid.ts';

export const DEFAULT_UI_CSS_PATHS = [
  '/_next/static/css/a6fc798b75e96a95.css',
  '/_next/static/css/1c9a3b5e60622f3a.css',
  '/_next/static/css/89047ef4513a76fa.css',
];

export function isFallbackUiPath(pathname: string): boolean {
  return (
    pathname === '/study/mybatches' ||
    pathname === '/watch' ||
    pathname.startsWith('/study/batches/')
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSidebar(activePath: string): string {
  const isBatches = activePath === '/study/batches' || activePath.startsWith('/study/batches/');
  const isMyBatches = activePath === '/study/mybatches';
  const itemCls = (active: boolean) =>
    `flex items-center text-foreground gap-3 px-4 py-3 rounded-lg cursor-pointer text-sm transition-colors duration-200 ${
      active ? 'bg-foreground/90 !text-background font-medium' : 'hover:bg-foreground/20 text-background'
    }`;

  return `<aside id="gb-sidebar" class="z-50 w-64 bg-background border-r shadow-md transform transition-transform duration-200 ease-in-out fixed top-0 left-0 -translate-x-full h-full xl:fixed xl:top-0 xl:left-0 xl:translate-x-0 xl:h-screen xl:z-40">
  <div class="p-4 border-b sticky top-0 bg-background z-10 flex items-center justify-between gap-2">
    <div class="flex items-center gap-3 min-w-0">
      <div class="w-10 h-10 rounded-full dark:bg-foreground overflow-hidden shrink-0">
        <img alt="${escapeHtml(BRAND_NAME)} logo" width="40" height="40" class="w-full h-full object-cover" src="${ICON_LOCAL_PATH}"/>
      </div>
      <span class="font-semibold truncate">${escapeHtml(BRAND_NAME)}</span>
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-[#5a4bda] shrink-0"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"></path><path d="M22 10v6"></path><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"></path></svg>
    </div>
    <button type="button" id="gb-sidebar-close" class="xl:hidden p-1.5 rounded-md hover:bg-muted text-foreground" aria-label="Close sidebar">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>
  </div>
  <nav class="p-2 space-y-2 overflow-y-auto h-[calc(100vh-5rem)]">
    <a href="/study"><div class="${itemCls(activePath === '/study')}"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 flex-shrink-0 text-[#5a4bda]"><path d="M12 7v14"></path><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"></path></svg><span>Study</span></div></a>
    <a href="/study/batches"><div class="${itemCls(isBatches)}"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 flex-shrink-0 text-[#5a4bda]"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"></path><path d="M20 3v4"></path><path d="M22 5h-4"></path><path d="M4 17v2"></path><path d="M5 18H3"></path></svg><span>Batches</span></div></a>
    <a href="/study/mybatches"><div class="${itemCls(isMyBatches)}"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 flex-shrink-0 text-[#5a4bda]"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"></path><path d="m6.08 9.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59"></path><path d="m6.08 14.5-3.5 1.6a1 1 0 0 0 0 1.81l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9a1 1 0 0 0 0-1.83l-3.5-1.59"></path></svg><span>My Batches</span></div></a>
    <a href="/history"><div class="${itemCls(false)}"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 flex-shrink-0 text-[#5a4bda]"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l4 2"></path></svg><span>History</span></div></a>
    <a href="${TELEGRAM_URL}" target="_blank" rel="noopener noreferrer"><div class="${itemCls(false)}"><svg viewBox="0 0 20 20" fill="none" class="w-5 h-5 flex-shrink-0" aria-hidden="true"><path d="M16.9 3.25 14.55 16c-.18.9-.68 1.12-1.38.7l-3.58-2.64-1.73 1.66c-.19.19-.35.35-.72.35l.26-3.65 6.64-6c.29-.26-.06-.4-.45-.14l-8.2 5.16-3.53-1.1c-.77-.24-.78-.77.16-1.14L15.82 3.9c.64-.24 1.2.15 1.08-.65Z" stroke="#5a4bda" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"></path></svg><span>Join Telegram</span></div></a>
    <a href="/contact"><div class="${itemCls(false)}"><svg viewBox="0 0 20 20" fill="none" class="w-5 h-5 flex-shrink-0" aria-hidden="true"><path d="M10 10.25a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z" stroke="#5a4bda" stroke-width="1.35"></path><path d="M4.3 16.2c.55-2.6 2.55-4.15 5.7-4.15s5.15 1.55 5.7 4.15" stroke="#5a4bda" stroke-width="1.35" stroke-linecap="round"></path><path d="M3.15 3.6h2.1M14.75 3.6h2.1" stroke="#5a4bda" stroke-width="1.35" stroke-linecap="round"></path></svg><span>Contact Us</span></div></a>
  </nav>
</aside>
<div id="gb-sidebar-backdrop" class="fixed inset-0 bg-black/50 z-40 hidden xl:hidden"></div>`;
}

export function renderFallbackPageHtml(
  pathname: string,
  search: string,
  cssPaths: string[] = DEFAULT_UI_CSS_PATHS,
): string {
  const effectiveCss = cssPaths.length > 0 ? cssPaths : DEFAULT_UI_CSS_PATHS;
  const cssLinks = effectiveCss
    .map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}"/>`)
    .join('');

  const isWatch = pathname === '/watch';
  const title = isWatch ? `${BRAND_NAME} - Watch` : BRAND_NAME;

  const extraStyles = `<style>
    @keyframes gbFadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .gb-fade-up { animation: gbFadeUp 0.25s ease-out both; }
    .gb-tab-active { background: #5a4bda; color: #fff !important; border-color: #5a4bda !important; }
    .gb-spinner { width: 36px; height: 36px; border: 3px solid rgba(90,75,218,0.2); border-top-color: #5a4bda; border-radius: 9999px; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .gb-modal-open { overflow: hidden; }
  </style>`;

  const themeInitScript = `<script>
    (function(){
      try {
        var t = localStorage.getItem('USER_THEME');
        var dark = t === 'DARK' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) || (t === 'SYSTEM' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        if (dark) document.documentElement.classList.add('dark');
        else document.documentElement.classList.remove('dark');
      } catch(e) {}
    })();
  </script>`;

  const clientAppScript = `
<script>
(function(){
  var ICON_LOCAL = ${JSON.stringify(ICON_LOCAL_PATH)};
  var TG_URL = ${JSON.stringify(TELEGRAM_URL)};
  var SUPPORT_URL = ${JSON.stringify(CONTACT_SUPPORT_URL)};
  var PATHNAME = ${JSON.stringify(pathname)};
  var SEARCH = ${JSON.stringify(search)};

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeGetStorage(k, fallback) {
    try { return localStorage.getItem(k) || fallback; } catch(e) { return fallback; }
  }
  function safeSetStorage(k, v) {
    try { localStorage.setItem(k, v); } catch(e) {}
  }

  function getEnrolled() {
    try {
      var arr = JSON.parse(safeGetStorage('enrolledBatches', '[]'));
      return Array.isArray(arr) ? arr : [];
    } catch(e) { return []; }
  }
  function setEnrolled(arr) {
    safeSetStorage('enrolledBatches', JSON.stringify(arr));
    try { window.dispatchEvent(new Event('batchesUpdated')); } catch(e) {}
  }

  function addHistory(item) {
    try {
      var list = JSON.parse(safeGetStorage('watchHistory', '[]'));
      if (!Array.isArray(list)) list = [];
      list = list.filter(function(x){ return x && x.id !== item.id; });
      list.unshift(item);
      if (list.length > 50) list = list.slice(0, 50);
      safeSetStorage('watchHistory', JSON.stringify(list));
    } catch(e) {}
  }

  function formatDate(d) {
    if (!d) return '';
    try {
      var dt = new Date(d);
      if (isNaN(dt.getTime())) return String(d);
      return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch(e) { return ''; }
  }

  function formatDuration(sec) {
    var n = Number(sec);
    if (!Number.isFinite(n) || n <= 0) return '';
    var h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = Math.floor(n % 60);
    if (h > 0) return h + ':' + String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
    return m + ':' + String(s).padStart(2,'0');
  }

  function wireShell() {
    var sidebar = document.getElementById('gb-sidebar');
    var backdrop = document.getElementById('gb-sidebar-backdrop');
    var openBtn = document.getElementById('gb-menu-btn');
    var closeBtn = document.getElementById('gb-sidebar-close');
    function closeMenu() {
      if (sidebar) sidebar.classList.add('-translate-x-full');
      if (backdrop) backdrop.classList.add('hidden');
    }
    function openMenu() {
      if (sidebar) sidebar.classList.remove('-translate-x-full');
      if (backdrop) backdrop.classList.remove('hidden');
    }
    if (openBtn) openBtn.addEventListener('click', openMenu);
    if (closeBtn) closeBtn.addEventListener('click', closeMenu);
    if (backdrop) backdrop.addEventListener('click', closeMenu);

    var backBtn = document.getElementById('gb-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function(){
        if (window.history.length > 1) window.history.back();
        else window.location.href = '/study/batches';
      });
    }

    var themeBtn = document.getElementById('gb-theme-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function(){
        var isDark = document.documentElement.classList.contains('dark');
        if (isDark) {
          document.documentElement.classList.remove('dark');
          safeSetStorage('USER_THEME', 'LIGHT');
        } else {
          document.documentElement.classList.add('dark');
          safeSetStorage('USER_THEME', 'DARK');
        }
      });
    }
  }

  // In-app toast
  function toast(msg, isError) {
    var el = document.getElementById('gb-toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'fixed bottom-4 right-4 z-[9999] px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium text-white transition-opacity ' + (isError ? 'bg-red-600' : 'bg-green-600');
    el.style.display = 'block';
    clearTimeout(window.__gbToastTimer);
    window.__gbToastTimer = setTimeout(function(){ el.style.display = 'none'; }, 3000);
  }

  // In-app PDF modal
  function openPdfModal(title, url) {
    var modal = document.getElementById('gb-pdf-modal');
    if (!modal) return;
    document.getElementById('gb-pdf-title').textContent = title || 'Document';
    document.getElementById('gb-pdf-frame').src = url;
    var dl = document.getElementById('gb-pdf-download');
    dl.href = url;
    dl.setAttribute('download', (title || 'notes').replace(/[^a-zA-Z0-9._-]+/g, '_') + '.pdf');
    document.getElementById('gb-pdf-newtab').href = url;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
  window.__gbOpenPdf = openPdfModal;

  function wireModals() {
    var pdfClose = document.getElementById('gb-pdf-close');
    var pdfModal = document.getElementById('gb-pdf-modal');
    if (pdfClose && pdfModal) {
      pdfClose.addEventListener('click', function(){
        pdfModal.classList.add('hidden');
        pdfModal.classList.remove('flex');
        document.getElementById('gb-pdf-frame').src = 'about:blank';
      });
    }
    var quizClose = document.getElementById('gb-quiz-close');
    var quizModal = document.getElementById('gb-quiz-modal');
    if (quizClose && quizModal) {
      quizClose.addEventListener('click', function(){
        quizModal.classList.add('hidden');
        quizModal.classList.remove('flex');
      });
    }
  }

  async function fetchJson(url) {
    var r = await fetch(url, { credentials: 'include', cache: 'no-store' });
    var j = await r.json().catch(function(){ return null; });
    return { ok: r.ok, status: r.status, data: j };
  }

  // Interactive DPP Quiz / Test Instructions Modal
  async function openQuizModal(title, testId, batchId, isBatchTest) {
    var modal = document.getElementById('gb-quiz-modal');
    var body = document.getElementById('gb-quiz-body');
    document.getElementById('gb-quiz-title').textContent = title || 'DPP Quiz';
    body.innerHTML = '<div class="flex justify-center py-12"><div class="gb-spinner"></div></div>';
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    try {
      var res = isBatchTest
        ? await fetchJson('/api/tests/instructions?testId=' + encodeURIComponent(testId) + '&batchId=' + encodeURIComponent(batchId))
        : await fetchJson('/api/dpp-tests?testId=' + encodeURIComponent(testId) + '&batchId=' + encodeURIComponent(batchId));

      if (!res.ok || !res.data || !res.data.success) {
        if (!isBatchTest) {
          var instr = await fetchJson('/api/tests/instructions?testId=' + encodeURIComponent(testId) + '&batchId=' + encodeURIComponent(batchId));
          if (instr.ok && instr.data && instr.data.data) {
            renderTestDetails(body, instr.data.data);
            return;
          }
        }
        body.innerHTML = '<div class="text-center py-8 text-sm text-muted-foreground">Unable to load quiz details right now. Please try again.</div>';
        return;
      }

      var payload = res.data.data || {};
      if (Array.isArray(payload.sections) && payload.sections.length > 0) {
        var questions = [];
        payload.sections.forEach(function(sec){
          (sec.questions || []).forEach(function(q){ questions.push(q); });
        });
        if (questions.length > 0) {
          renderInteractiveQuiz(body, questions);
          return;
        }
      }
      renderTestDetails(body, payload);
    } catch(e) {
      body.innerHTML = '<div class="text-center py-8 text-sm text-red-500">Error loading quiz.</div>';
    }
  }
  window.__gbOpenQuiz = openQuizModal;

  function renderTestDetails(body, info) {
    var html = '<div class="space-y-4 text-sm">';
    html += '<div class="grid grid-cols-2 sm:grid-cols-3 gap-3">';
    html += '<div class="p-3 rounded-lg border bg-muted/30"><div class="text-xs text-muted-foreground">Questions</div><div class="font-bold text-lg">' + esc(info.totalQuestions || '-') + '</div></div>';
    html += '<div class="p-3 rounded-lg border bg-muted/30"><div class="text-xs text-muted-foreground">Total Marks</div><div class="font-bold text-lg">' + esc(info.totalMarks || '-') + '</div></div>';
    html += '<div class="p-3 rounded-lg border bg-muted/30"><div class="text-xs text-muted-foreground">Duration</div><div class="font-bold text-lg">' + esc(info.maxDuration || '-') + ' min</div></div>';
    html += '</div>';
    if (info.generalInstructions) {
      html += '<div class="p-4 rounded-lg border bg-background prose dark:prose-invert max-w-none text-xs">' + info.generalInstructions + '</div>';
    }
    html += '</div>';
    body.innerHTML = html;
  }

  function renderInteractiveQuiz(body, questions) {
    var answers = {};
    var submitted = false;
    function draw() {
      var html = '<div class="space-y-6">';
      if (submitted) {
        var correctCount = 0;
        questions.forEach(function(q, idx){
          var sol = Array.isArray(q.solutions) ? q.solutions : (q.solutionDescription ? [] : []);
          var rightIds = Array.isArray(q.correctOptions) ? q.correctOptions : sol;
          if (answers[idx] && rightIds.indexOf(answers[idx]) >= 0) correctCount++;
        });
        html += '<div class="p-4 rounded-xl border border-green-500/40 bg-green-500/10 flex items-center justify-between"><span class="font-semibold">Quiz Submitted</span><span class="font-bold text-green-600 dark:text-green-400">Answered ' + Object.keys(answers).length + ' / ' + questions.length + (correctCount ? ' (Score: ' + correctCount + ')' : '') + '</span></div>';
      }
      questions.forEach(function(q, idx){
        var qImg = q.imageIds && q.imageIds.en ? (q.imageIds.en.baseUrl + q.imageIds.en.key) : '';
        var qText = (q.texts && (q.texts.en || q.texts.hi)) || q.text || ('Question ' + (idx + 1));
        html += '<div class="p-4 rounded-xl border bg-background space-y-3">';
        html += '<div class="flex items-center justify-between text-xs text-muted-foreground"><span>Question ' + (idx + 1) + ' of ' + questions.length + '</span><span>+' + esc(q.positiveMarks || 1) + ' / -' + esc(q.negativeMarks || 0) + '</span></div>';
        if (qImg) html += '<img src="' + esc(qImg) + '" alt="Question" class="max-w-full rounded-lg border bg-white p-1"/>';
        else html += '<div class="text-sm font-medium">' + qText + '</div>';

        var opts = q.options || [];
        html += '<div class="space-y-2">';
        opts.forEach(function(opt, oi){
          var oid = opt._id || String(oi);
          var oText = (opt.texts && (opt.texts.en || opt.texts.hi)) || opt.text || ('Option ' + String.fromCharCode(65 + oi));
          var selected = answers[idx] === oid;
          html += '<button type="button" data-q="' + idx + '" data-opt="' + esc(oid) + '" class="gb-quiz-opt w-full text-left p-3 rounded-lg border text-sm flex items-center gap-3 transition ' + (selected ? 'border-[#5a4bda] bg-[#5a4bda]/10 font-medium' : 'hover:bg-muted/50') + '">';
          html += '<span class="w-6 h-6 rounded-full border flex items-center justify-center text-xs shrink-0 ' + (selected ? 'bg-[#5a4bda] text-white border-[#5a4bda]' : '') + '">' + String.fromCharCode(65 + oi) + '</span>';
          html += '<span>' + oText + '</span></button>';
        });
        html += '</div>';
        if (submitted && q.solutionDescription && (q.solutionDescription.en || q.solutionDescription.hi)) {
          html += '<div class="p-3 rounded-lg bg-muted/40 text-xs"><strong>Solution:</strong> ' + (q.solutionDescription.en || q.solutionDescription.hi) + '</div>';
        }
        html += '</div>';
      });
      if (!submitted) {
        html += '<div class="sticky bottom-0 bg-background pt-3 border-t flex justify-end"><button type="button" id="gb-quiz-submit" class="px-5 py-2.5 rounded-lg bg-[#5a4bda] text-white text-sm font-medium hover:opacity-90">Submit Quiz</button></div>';
      }
      html += '</div>';
      body.innerHTML = html;

      body.querySelectorAll('.gb-quiz-opt').forEach(function(btn){
        btn.addEventListener('click', function(){
          if (submitted) return;
          var qi = Number(btn.getAttribute('data-q'));
          answers[qi] = btn.getAttribute('data-opt');
          draw();
        });
      });
      var subBtn = document.getElementById('gb-quiz-submit');
      if (subBtn) subBtn.addEventListener('click', function(){ submitted = true; draw(); });
    }
    draw();
  }

  // ==================== PAGE: /study/mybatches ====================
  function renderMyBatches() {
    var root = document.getElementById('gb-main-content');
    var list = getEnrolled();
    var html = '<div class="container mx-auto px-4 py-6 gb-fade-up"><div class="bg-background border rounded-lg p-6">';
    html += '<div class="flex flex-wrap items-center justify-between gap-3 mb-6"><h1 class="text-2xl font-semibold">My Batches</h1><a href="/study/batches" class="inline-flex items-center px-4 py-2 rounded-md border text-sm font-medium hover:bg-accent">Browse All Batches</a></div>';
    if (!list.length) {
      html += '<div class="text-center py-12 space-y-3"><p class="text-muted-foreground">You have not enrolled in any batches yet.</p><a href="/study/batches" class="inline-flex items-center px-4 py-2 rounded-md bg-[#5a4bda] text-white text-sm font-medium">Explore Batches</a></div>';
    } else {
      html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
      list.forEach(function(b){
        var id = b.batchId || b._id;
        var title = b.batchName || b.name || 'Batch';
        var img = b.batchImage || ICON_LOCAL;
        html += '<div class="border rounded-xl overflow-hidden hover:shadow-lg dark:border-gray-700 transition-shadow bg-white dark:bg-gray-900 flex flex-col justify-between p-4 space-y-3">';
        html += '<div class="flex items-start justify-between gap-2"><h2 class="line-clamp-2 text-lg font-bold">' + esc(title) + '</h2><span class="bg-yellow-400 text-black text-xs px-2 py-1 rounded font-medium shrink-0">Enrolled</span></div>';
        html += '<div class="w-full rounded-lg overflow-hidden relative aspect-video bg-muted"><img src="' + esc(img) + '" alt="' + esc(title) + '" class="w-full h-full object-contain" onerror="this.src=\\'' + ICON_LOCAL + '\\'"/><span class="absolute bottom-2 left-2 rounded-md bg-pink-500/80 dark:bg-green-500/80 px-2 py-1 text-xs font-medium text-white">' + esc(b.language || 'Hinglish') + '</span></div>';
        html += '<div class="text-xs text-muted-foreground">' + (b.startDate ? 'Starts ' + esc(b.startDate) : '') + (b.endDate ? ' | Ends ' + esc(b.endDate) : '') + '</div>';
        html += '<div class="flex gap-2 pt-1"><a href="/study/batches/' + encodeURIComponent(id) + '" class="flex-1 text-center py-2 px-3 rounded-md border text-sm font-medium hover:bg-accent">Study</a><button type="button" data-unenroll="' + esc(id) + '" class="gb-unenroll-btn flex-1 py-2 px-3 rounded-md bg-red-600 hover:bg-red-700 text-white text-sm font-medium">Unenroll</button></div>';
        html += '</div>';
      });
      html += '</div>';
    }
    html += '</div></div>';
    root.innerHTML = html;
    root.querySelectorAll('.gb-unenroll-btn').forEach(function(btn){
      btn.addEventListener('click', function(){
        var id = btn.getAttribute('data-unenroll');
        setEnrolled(getEnrolled().filter(function(x){ return (x.batchId || x._id) !== id; }));
        toast('Unenrolled from batch.');
        renderMyBatches();
      });
    });
  }

  // ==================== PAGE: /study/batches/:batchId ====================
  async function renderBatchOverview(batchId) {
    var root = document.getElementById('gb-main-content');
    root.innerHTML = '<div class="container mx-auto px-4 py-6"><div class="bg-background border rounded-lg p-6 space-y-4"><div class="skeleton-shimmer h-8 w-1/2 rounded"></div><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">' + Array(6).fill('<div class="skeleton-shimmer h-28 rounded-xl"></div>').join('') + '</div></div></div>';

    var res = await fetchJson('/api/BatchInfo?BatchId=' + encodeURIComponent(batchId) + '&Type=details');
    if (!res.ok || !res.data || !res.data.data) {
      res = await fetchJson('/api/BatchInfo?BatchId=' + encodeURIComponent(batchId));
    }
    var batch = res.data && res.data.data ? res.data.data : null;
    if (!batch) {
      root.innerHTML = '<div class="container mx-auto px-4 py-12 text-center space-y-3"><p class="text-lg font-semibold">Batch details unavailable</p><a href="/study/batches" class="inline-flex px-4 py-2 rounded-md bg-[#5a4bda] text-white text-sm">Back to Batches</a></div>';
      return;
    }

    var bName = batch.name || batch.batchName || 'Batch';
    var bImg = (batch.previewImage && batch.previewImage.baseUrl ? batch.previewImage.baseUrl + batch.previewImage.key : '') || batch.batchImage || ICON_LOCAL;
    var subjects = Array.isArray(batch.subjects) ? batch.subjects : [];
    var enrolled = getEnrolled().some(function(x){ return (x.batchId || x._id) === batchId; });
    var activeTab = 'subjects';
    var testsCache = null;

    function drawBatch(tabContentHtml) {
      var html = '<div class="container mx-auto px-4 py-6 space-y-6 gb-fade-up">';
      html += '<div class="flex items-center gap-2 text-xs text-muted-foreground"><a href="/study/batches" class="hover:underline">Batches</a><span>/</span><span class="text-foreground font-medium truncate">' + esc(bName) + '</span></div>';
      html += '<div class="bg-white dark:bg-gray-900 border dark:border-gray-700 rounded-xl p-5 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between">';
      html += '<div class="flex items-center gap-4 min-w-0">';
      html += '<img src="' + esc(bImg) + '" alt="' + esc(bName) + '" class="w-28 h-16 object-cover rounded-lg border shrink-0" onerror="this.src=\\'' + ICON_LOCAL + '\\'"/>';
      html += '<div class="min-w-0"><h1 class="text-xl sm:text-2xl font-bold">' + esc(bName) + '</h1><div class="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-muted-foreground"><span class="px-2 py-0.5 rounded bg-pink-500/80 text-white">' + esc(batch.language || 'Hinglish') + '</span>' + (batch.startDate ? '<span>Starts ' + esc(formatDate(batch.startDate)) + '</span>' : '') + (batch.endDate ? '<span>| Ends ' + esc(formatDate(batch.endDate)) + '</span>' : '') + '</div></div></div>';
      html += '<button type="button" id="gb-batch-enroll" class="px-4 py-2 rounded-md text-sm font-medium shrink-0 ' + (enrolled ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-green-500 text-white hover:bg-green-600') + '">' + (enrolled ? 'Unenroll' : 'Enroll Now') + '</button>';
      html += '</div>';

      html += '<div class="flex flex-wrap gap-2 border-b pb-3">';
      html += '<button type="button" data-tab="subjects" class="gb-batch-tab px-4 py-2 rounded-lg border text-sm font-medium transition ' + (activeTab === 'subjects' ? 'gb-tab-active' : 'bg-background hover:bg-muted') + '">All Subjects (' + subjects.length + ')</button>';
      html += '<button type="button" data-tab="tests" class="gb-batch-tab px-4 py-2 rounded-lg border text-sm font-medium transition ' + (activeTab === 'tests' ? 'gb-tab-active' : 'bg-background hover:bg-muted') + '">Tests</button>';
      html += '</div>';
      html += '<div id="gb-batch-tab-body">' + tabContentHtml + '</div>';
      html += '</div>';
      root.innerHTML = html;

      document.getElementById('gb-batch-enroll').addEventListener('click', function(){
        var cur = getEnrolled();
        if (enrolled) {
          setEnrolled(cur.filter(function(x){ return (x.batchId || x._id) !== batchId; }));
          enrolled = false;
          toast('Unenrolled from ' + bName);
        } else {
          cur.push({ batchId: batchId, name: bName, batchName: bName, batchImage: bImg, language: batch.language || 'Hinglish', startDate: formatDate(batch.startDate), endDate: formatDate(batch.endDate), batchPrice: 0 });
          setEnrolled(cur);
          enrolled = true;
          toast('Enrolled in ' + bName);
        }
        renderTab(activeTab);
      });

      root.querySelectorAll('.gb-batch-tab').forEach(function(btn){
        btn.addEventListener('click', function(){
          activeTab = btn.getAttribute('data-tab');
          renderTab(activeTab);
        });
      });
    }

    async function renderTab(tab) {
      if (tab === 'subjects') {
        var sHtml = '';
        if (!subjects.length) {
          sHtml = '<div class="text-center py-10 text-muted-foreground border rounded-xl">No subjects found in this batch.</div>';
        } else {
          sHtml = '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">';
          subjects.forEach(function(sub){
            var sid = sub._id || sub.batchSubjectId || sub.subjectId;
            var sName = sub.subject || sub.subjectName || 'Subject';
            var sIcon = (sub.imageId && sub.imageId.baseUrl) ? (sub.imageId.baseUrl + sub.imageId.key) : ICON_LOCAL;
            sHtml += '<a href="/study/batches/' + encodeURIComponent(batchId) + '/' + encodeURIComponent(sid) + '" class="group border rounded-xl p-4 bg-white dark:bg-gray-900 dark:border-gray-700 hover:shadow-lg transition-all flex items-center gap-4">';
            sHtml += '<div class="w-12 h-12 rounded-lg bg-[#5a4bda]/10 flex items-center justify-center overflow-hidden shrink-0"><img src="' + esc(sIcon) + '" alt="' + esc(sName) + '" class="w-9 h-9 object-contain" onerror="this.src=\\'' + ICON_LOCAL + '\\'"/></div>';
            sHtml += '<div class="min-w-0 flex-1"><h2 class="font-semibold text-base group-hover:text-[#5a4bda] truncate">' + esc(sName) + '</h2><p class="text-xs text-muted-foreground mt-0.5">' + esc(sub.tagCount || 0) + ' Chapters • ' + esc(sub.lectureCount || 0) + ' Lectures</p></div>';
            sHtml += '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-muted-foreground shrink-0"><path d="m9 18 6-6-6-6"/></svg>';
            sHtml += '</a>';
          });
          sHtml += '</div>';
        }
        drawBatch(sHtml);
      } else if (tab === 'tests') {
        drawBatch('<div class="flex justify-center py-10"><div class="gb-spinner"></div></div>');
        if (!testsCache) {
          var tr = await fetchJson('/api/tests/list?batchId=' + encodeURIComponent(batchId));
          if (!tr.ok || !tr.data || !Array.isArray(tr.data.data)) {
            tr = await fetchJson('/api/batch-tests?batchId=' + encodeURIComponent(batchId));
          }
          testsCache = (tr.data && Array.isArray(tr.data.data)) ? tr.data.data : [];
        }
        var tHtml = '';
        if (!testsCache.length) {
          tHtml = '<div class="text-center py-10 text-muted-foreground border rounded-xl">No tests available in this batch yet.</div>';
        } else {
          tHtml = '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">';
          testsCache.forEach(function(t){
            tHtml += '<div class="border rounded-xl p-4 bg-white dark:bg-gray-900 dark:border-gray-700 flex items-center justify-between gap-4">';
            tHtml += '<div class="min-w-0"><h3 class="font-semibold text-sm truncate">' + esc(t.name || 'Test') + '</h3><p class="text-xs text-muted-foreground mt-1">' + esc(t.totalQuestions || 0) + ' Questions • ' + esc(t.totalMarks || 0) + ' Marks • ' + esc(t.maxDuration || 0) + ' min</p></div>';
            tHtml += '<button type="button" data-test-id="' + esc(t._id) + '" data-test-name="' + esc(t.name || 'Test') + '" class="gb-test-btn px-3 py-2 rounded-md bg-[#5a4bda] text-white text-xs font-medium shrink-0 hover:opacity-90">Instructions</button>';
            tHtml += '</div>';
          });
          tHtml += '</div>';
        }
        drawBatch(tHtml);
        root.querySelectorAll('.gb-test-btn').forEach(function(btn){
          btn.addEventListener('click', function(){
            openQuizModal(btn.getAttribute('data-test-name'), btn.getAttribute('data-test-id'), batchId, true);
          });
        });
      }
    }

    renderTab('subjects');
  }

  // ==================== PAGE: /study/batches/:batchId/:subjectId ====================
  async function renderSubjectChapters(batchId, subjectId) {
    var root = document.getElementById('gb-main-content');
    root.innerHTML = '<div class="container mx-auto px-4 py-6"><div class="bg-background border rounded-lg p-6 space-y-4"><div class="skeleton-shimmer h-8 w-1/3 rounded"></div><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">' + Array(6).fill('<div class="skeleton-shimmer h-24 rounded-xl"></div>').join('') + '</div></div></div>';

    var biPromise = fetchJson('/api/BatchInfo?BatchId=' + encodeURIComponent(batchId));
    var chapters = [];
    for (var p = 1; p <= 5; p++) {
      var si = await fetchJson('/api/SubjectInfo?BatchId=' + encodeURIComponent(batchId) + '&SubjectId=' + encodeURIComponent(subjectId) + '&page=' + p);
      var chunk = si.data && Array.isArray(si.data.data) ? si.data.data : [];
      if (!chunk.length) break;
      chapters = chapters.concat(chunk);
      if (chunk.length < 15) break;
    }
    var bi = await biPromise;
    var batch = bi.data && bi.data.data ? bi.data.data : {};
    var subj = (batch.subjects || []).find(function(s){ return s._id === subjectId || s.subjectId === subjectId || s.slug === subjectId; }) || {};
    var batchTitle = batch.name || batch.batchName || 'Batch';
    var subjTitle = subj.subject || subj.subjectName || 'Subject';
    var query = '';

    function draw() {
      var filtered = chapters.filter(function(c){
        return !query || String(c.name || '').toLowerCase().indexOf(query.toLowerCase()) >= 0;
      });
      var html = '<div class="container mx-auto px-4 py-6 space-y-5 gb-fade-up">';
      html += '<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><a href="/study/batches" class="hover:underline">Batches</a><span>/</span><a href="/study/batches/' + encodeURIComponent(batchId) + '" class="hover:underline">' + esc(batchTitle) + '</a><span>/</span><span class="text-foreground font-medium">' + esc(subjTitle) + '</span></div>';
      html += '<div class="bg-background border rounded-xl p-6 space-y-4">';
      html += '<div class="flex flex-wrap items-center justify-between gap-4"><h1 class="text-2xl font-bold">' + esc(subjTitle) + '</h1><input id="gb-ch-search" type="text" value="' + esc(query) + '" placeholder="Search chapters..." class="px-3 py-2 text-sm border rounded-lg bg-background w-full sm:w-64"/></div>';
      if (!filtered.length) {
        html += '<div class="text-center py-10 text-muted-foreground">No chapters found.</div>';
      } else {
        html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
        filtered.forEach(function(ch, idx){
          var chId = ch._id || ch.topicId || ch.slug;
          html += '<a href="/study/batches/' + encodeURIComponent(batchId) + '/' + encodeURIComponent(subjectId) + '/' + encodeURIComponent(chId) + '" class="border rounded-xl p-4 bg-white dark:bg-gray-900 dark:border-gray-700 hover:shadow-lg hover:border-[#5a4bda] transition-all flex flex-col justify-between gap-3">';
          html += '<div class="flex items-start justify-between gap-2"><span class="text-xs font-semibold px-2 py-0.5 rounded bg-[#5a4bda]/10 text-[#5a4bda]">CH - ' + String(idx + 1).padStart(2, '0') + '</span><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-muted-foreground"><path d="m9 18 6-6-6-6"/></svg></div>';
          html += '<h2 class="font-semibold text-base line-clamp-2">' + esc(ch.name || 'Chapter') + '</h2>';
          html += '<div class="flex flex-wrap gap-2 text-xs text-muted-foreground"><span>' + esc(ch.videos || ch.lectureVideos || 0) + ' Videos</span><span>•</span><span>' + esc(ch.notes || 0) + ' Notes</span><span>•</span><span>' + esc(ch.exercises || 0) + ' DPPs</span></div>';
          html += '</a>';
        });
        html += '</div>';
      }
      html += '</div></div>';
      root.innerHTML = html;
      var inp = document.getElementById('gb-ch-search');
      if (inp) {
        inp.addEventListener('input', function(){
          query = inp.value;
          draw();
          var again = document.getElementById('gb-ch-search');
          if (again) { again.focus(); again.setSelectionRange(query.length, query.length); }
        });
      }
    }
    draw();
  }

  // ==================== PAGE: /study/batches/:batchId/:subjectId/:topicId ====================
  async function renderTopicContents(batchId, subjectId, topicId) {
    var root = document.getElementById('gb-main-content');
    root.innerHTML = '<div class="container mx-auto px-4 py-6"><div class="bg-background border rounded-lg p-6 space-y-4"><div class="skeleton-shimmer h-8 w-1/2 rounded"></div><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">' + Array(6).fill('<div class="skeleton-shimmer h-40 rounded-xl"></div>').join('') + '</div></div></div>';

    var biPromise = fetchJson('/api/BatchInfo?BatchId=' + encodeURIComponent(batchId));
    var siPromise = fetchJson('/api/SubjectInfo?BatchId=' + encodeURIComponent(batchId) + '&SubjectId=' + encodeURIComponent(subjectId) + '&page=1');

    var activeTab = 'videos';
    var cache = {};

    async function loadTab(ct) {
      if (cache[ct]) return cache[ct];
      var all = [];
      for (var p = 1; p <= 5; p++) {
        var r = await fetchJson('/api/TopicInfo?BatchId=' + encodeURIComponent(batchId) + '&SubjectId=' + encodeURIComponent(subjectId) + '&TopicId=' + encodeURIComponent(topicId) + '&ContentType=' + encodeURIComponent(ct) + '&page=' + p);
        var items = r.data && Array.isArray(r.data.data) ? r.data.data : [];
        if (!items.length) break;
        all = all.concat(items);
        if (items.length < 15) break;
      }
      cache[ct] = all;
      return all;
    }

    var videosInit = await loadTab('videos');
    var bi = await biPromise;
    var si = await siPromise;
    var batch = bi.data && bi.data.data ? bi.data.data : {};
    var subj = (batch.subjects || []).find(function(s){ return s._id === subjectId || s.subjectId === subjectId; }) || {};
    var chapters = si.data && Array.isArray(si.data.data) ? si.data.data : [];
    var curChapter = chapters.find(function(c){ return c._id === topicId || c.slug === topicId; }) || {};

    async function draw(tab) {
      activeTab = tab;
      var items = cache[tab];
      if (!items) {
        renderBody('<div class="flex justify-center py-10"><div class="gb-spinner"></div></div>');
        items = await loadTab(tab);
      }

      var bodyHtml = '';
      if (!items.length) {
        bodyHtml = '<div class="text-center py-12 text-muted-foreground border rounded-xl">No items found in this section.</div>';
      } else if (tab === 'videos') {
        bodyHtml = '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
        items.forEach(function(v){
          var vd = v.videoDetails || {};
          var vid = v._id || v.id;
          var vTitle = v.topic || vd.name || 'Lecture';
          var vImg = vd.image || ICON_LOCAL;
          var dur = vd.duration || formatDuration(vd.durationSec);
          var isLive = String(v.status || '').toUpperCase() === 'LIVE';
          var targetUrl = (isLive ? '/live' : '/watch') + '?batchId=' + encodeURIComponent(batchId) + '&SubjectId=' + encodeURIComponent(subjectId) + '&TopicId=' + encodeURIComponent(topicId) + '&ChildId=' + encodeURIComponent(vid) + '&Type=' + encodeURIComponent(v.urlType || 'penpencilvdo');
          bodyHtml += '<div class="border rounded-xl overflow-hidden bg-white dark:bg-gray-900 dark:border-gray-700 hover:shadow-lg transition-all flex flex-col justify-between">';
          bodyHtml += '<div class="relative aspect-video bg-black/90 overflow-hidden"><img src="' + esc(vImg) + '" alt="' + esc(vTitle) + '" class="w-full h-full object-cover" onerror="this.src=\\'' + ICON_LOCAL + '\\'"/><span class="absolute top-2 left-2 px-2 py-0.5 rounded text-[11px] font-semibold text-white ' + (isLive ? 'bg-red-600' : 'bg-[#5a4bda]') + '">' + (isLive ? 'LIVE' : 'LECTURE') + '</span>' + (dur ? '<span class="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/75 text-white text-xs">' + esc(dur) + '</span>' : '') + '</div>';
          bodyHtml += '<div class="p-4 space-y-3 flex-1 flex flex-col justify-between"><div><h3 class="font-semibold text-sm line-clamp-2">' + esc(vTitle) + '</h3><p class="text-xs text-muted-foreground mt-1">' + esc(formatDate(v.date || v.startTime)) + '</p></div>';
          bodyHtml += '<a href="' + targetUrl + '" data-watch-id="' + esc(vid) + '" data-watch-title="' + esc(vTitle) + '" data-watch-img="' + esc(vImg) + '" class="gb-watch-link w-full py-2 px-3 rounded-md bg-[#5a4bda] hover:opacity-90 text-white text-sm font-medium text-center block">Watch</a>';
          bodyHtml += '</div></div>';
        });
        bodyHtml += '</div>';
      } else if (tab === 'notes' || tab === 'DppNotes') {
        bodyHtml = '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">';
        items.forEach(function(item){
          var hws = Array.isArray(item.homeworkIds) ? item.homeworkIds : [];
          hws.forEach(function(hw){
            var atts = Array.isArray(hw.attachmentIds) ? hw.attachmentIds : [];
            atts.forEach(function(att){
              var pdfUrl = (att.baseUrl || '') + (att.key || '');
              var title = hw.topic || att.name || 'PDF Notes';
              bodyHtml += '<div class="border rounded-xl p-4 bg-white dark:bg-gray-900 dark:border-gray-700 flex items-center justify-between gap-3">';
              bodyHtml += '<div class="min-w-0 flex-1"><h3 class="font-semibold text-sm line-clamp-2">' + esc(title) + '</h3><p class="text-xs text-muted-foreground mt-1">' + esc(formatDate(item.date)) + '</p></div>';
              bodyHtml += '<div class="flex gap-2 shrink-0"><button type="button" data-pdf-url="' + esc(pdfUrl) + '" data-pdf-title="' + esc(title) + '" class="gb-pdf-view px-3 py-2 rounded-md bg-[#5a4bda] text-white text-xs font-medium hover:opacity-90">View PDF</button><a href="' + esc(pdfUrl) + '" target="_blank" rel="noopener noreferrer" download class="px-3 py-2 rounded-md border text-xs font-medium hover:bg-muted">Download</a></div>';
              bodyHtml += '</div>';
            });
          });
        });
        if (!bodyHtml.includes('gb-pdf-view')) {
          bodyHtml = '<div class="text-center py-12 text-muted-foreground border rounded-xl">No PDFs available in this section.</div>';
        } else {
          bodyHtml += '</div>';
        }
      } else if (tab === 'exercises') {
        bodyHtml = '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">';
        items.forEach(function(item){
          var exs = Array.isArray(item.exerciseIds) ? item.exerciseIds : [];
          exs.forEach(function(ex){
            var content = Array.isArray(ex.content) ? ex.content[0] : null;
            var det = (content && content.exerciseDetails) || {};
            var exId = (content && content.exerciseId) || det._id || ex._id || '';
            var title = ex.title || 'DPP Quiz';
            bodyHtml += '<div class="border rounded-xl p-4 bg-white dark:bg-gray-900 dark:border-gray-700 flex items-center justify-between gap-3">';
            bodyHtml += '<div class="min-w-0 flex-1"><h3 class="font-semibold text-sm line-clamp-2">' + esc(title) + '</h3><p class="text-xs text-muted-foreground mt-1">' + esc(det.totalQuestions || 0) + ' Questions • ' + esc(det.totalMarks || 0) + ' Marks • ' + esc(det.maxDuration || 0) + ' min</p></div>';
            bodyHtml += '<button type="button" data-quiz-id="' + esc(exId) + '" data-quiz-title="' + esc(title) + '" class="gb-dpp-quiz-btn px-3 py-2 rounded-md bg-green-600 hover:bg-green-700 text-white text-xs font-medium shrink-0">Attempt Quiz</button>';
            bodyHtml += '</div>';
          });
        });
        if (!bodyHtml.includes('gb-dpp-quiz-btn')) {
          bodyHtml = '<div class="text-center py-12 text-muted-foreground border rounded-xl">No DPP Quizzes available in this chapter.</div>';
        } else {
          bodyHtml += '</div>';
        }
      }
      renderBody(bodyHtml);
    }

    function renderBody(bodyHtml) {
      var html = '<div class="container mx-auto px-4 py-6 space-y-5 gb-fade-up">';
      html += '<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><a href="/study/batches" class="hover:underline">Batches</a><span>/</span><a href="/study/batches/' + encodeURIComponent(batchId) + '" class="hover:underline">' + esc(batch.name || batch.batchName || 'Batch') + '</a><span>/</span><a href="/study/batches/' + encodeURIComponent(batchId) + '/' + encodeURIComponent(subjectId) + '" class="hover:underline">' + esc(subj.subject || subj.subjectName || 'Subject') + '</a><span>/</span><span class="text-foreground font-medium">' + esc(curChapter.name || 'Chapter') + '</span></div>';
      html += '<div class="bg-background border rounded-xl p-5 space-y-4">';
      html += '<div class="flex flex-wrap items-center justify-between gap-3"><h1 class="text-xl sm:text-2xl font-bold">' + esc(curChapter.name || 'Chapter Content') + '</h1>';
      if (chapters.length > 1) {
        html += '<select id="gb-ch-switch" class="px-3 py-2 text-sm border rounded-lg bg-background max-w-xs">';
        chapters.forEach(function(c){
          html += '<option value="' + esc(c._id) + '"' + (c._id === topicId ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        });
        html += '</select>';
      }
      html += '</div>';

      html += '<div class="flex flex-wrap gap-2 border-b pb-3">';
      var tabs = [
        ['videos', 'Lectures'],
        ['notes', 'Notes'],
        ['DppNotes', 'DPP PDFs'],
        ['exercises', 'DPP Quiz'],
      ];
      tabs.forEach(function(pair){
        html += '<button type="button" data-ct="' + pair[0] + '" class="gb-topic-tab px-4 py-2 rounded-lg border text-sm font-medium transition ' + (activeTab === pair[0] ? 'gb-tab-active' : 'bg-background hover:bg-muted') + '">' + pair[1] + '</button>';
      });
      html += '</div>';
      html += bodyHtml;
      html += '</div></div>';
      root.innerHTML = html;

      var sw = document.getElementById('gb-ch-switch');
      if (sw) {
        sw.addEventListener('change', function(){
          window.location.href = '/study/batches/' + encodeURIComponent(batchId) + '/' + encodeURIComponent(subjectId) + '/' + encodeURIComponent(sw.value);
        });
      }
      root.querySelectorAll('.gb-topic-tab').forEach(function(btn){
        btn.addEventListener('click', function(){ draw(btn.getAttribute('data-ct')); });
      });
      root.querySelectorAll('.gb-pdf-view').forEach(function(btn){
        btn.addEventListener('click', function(){
          openPdfModal(btn.getAttribute('data-pdf-title'), btn.getAttribute('data-pdf-url'));
        });
      });
      root.querySelectorAll('.gb-dpp-quiz-btn').forEach(function(btn){
        btn.addEventListener('click', function(){
          openQuizModal(btn.getAttribute('data-quiz-title'), btn.getAttribute('data-quiz-id'), batchId, false);
        });
      });
      root.querySelectorAll('.gb-watch-link').forEach(function(a){
        a.addEventListener('click', function(){
          addHistory({
            id: a.getAttribute('data-watch-id'),
            title: a.getAttribute('data-watch-title'),
            image: a.getAttribute('data-watch-img'),
            url: a.getAttribute('href'),
            batchId: batchId,
            subjectId: subjectId,
            watchedAt: Date.now()
          });
        });
      });
    }

    cache.videos = videosInit;
    draw('videos');
  }

  // ==================== PAGE: /watch ====================
  function extractYoutubeId(u) {
    if (!u) return '';
    var m = String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/))([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : (/^[a-zA-Z0-9_-]{11}$/.test(u) ? u : '');
  }

  function loadScriptOnce(src) {
    return new Promise(function(resolve, reject){
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.getAttribute('data-loaded') === '1') return resolve();
        existing.addEventListener('load', resolve);
        existing.addEventListener('error', reject);
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function(){ s.setAttribute('data-loaded', '1'); resolve(); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function renderWatchPage() {
    var root = document.getElementById('gb-main-content');
    var q = new URLSearchParams(SEARCH);
    var batchId = q.get('batchId') || q.get('batch_id') || '';
    var subjectId = q.get('SubjectId') || q.get('subjectId') || q.get('subject_id') || '';
    var topicId = q.get('TopicId') || q.get('topicId') || '';
    var childId = q.get('ChildId') || q.get('childId') || q.get('ContentId') || q.get('video_id') || q.get('id') || '';
    var urlType = q.get('Type') || q.get('type') || '';

    root.innerHTML = '<div class="min-h-[85vh] bg-black text-white flex flex-col"><div class="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3"><div class="flex items-center gap-3 min-w-0"><button type="button" id="gb-w-back" class="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium shrink-0">Back</button><h1 id="gb-w-title" class="text-sm sm:text-base font-semibold truncate">Loading lecture...</h1></div></div><div id="gb-w-stage" class="relative w-full aspect-video max-h-[75vh] bg-black flex items-center justify-center"><div class="gb-spinner"></div></div><div id="gb-w-meta" class="container mx-auto px-4 py-5 space-y-4"></div></div>';

    document.getElementById('gb-w-back').addEventListener('click', function(){
      if (window.history.length > 1) window.history.back();
      else window.location.href = batchId ? ('/study/batches/' + encodeURIComponent(batchId)) : '/study/batches';
    });

    if (!batchId || !childId) {
      document.getElementById('gb-w-stage').innerHTML = '<div class="text-sm text-white/75 p-6 text-center">Missing lecture parameters. <a href="/study/batches" class="underline text-[#5a4bda]">Return to Batches</a></div>';
      return;
    }

    var schedRes = await fetchJson('/api/Schedule?BatchId=' + encodeURIComponent(batchId) + '&SubjectId=' + encodeURIComponent(subjectId || childId) + '&ContentId=' + encodeURIComponent(childId));
    var rawSched = schedRes.data && schedRes.data.data ? schedRes.data.data : null;
    var item = Array.isArray(rawSched) ? (rawSched.find(function(x){ return x && x._id === childId; }) || rawSched[0]) : rawSched;

    var resolvedSubjectId = subjectId || (item && (item.batchSubjectId && (item.batchSubjectId._id || item.batchSubjectId) || item.subjectId)) || '';
    var titleEl = document.getElementById('gb-w-title');
    var lectureTitle = (item && (item.topic || (item.videoDetails && item.videoDetails.name))) || q.get('title') || 'Video Lecture';
    titleEl.textContent = lectureTitle;

    // Render attachments / notes below player
    var attachments = [];
    if (item && Array.isArray(item.homeworkIds)) {
      item.homeworkIds.forEach(function(hw){
        (hw.attachmentIds || []).forEach(function(att){
          attachments.push({ title: hw.topic || att.name || 'Class Notes', url: (att.baseUrl || '') + (att.key || '') });
        });
      });
    }
    var metaEl = document.getElementById('gb-w-meta');
    var metaHtml = '<div class="flex flex-wrap items-center justify-between gap-3"><div class="space-y-1"><div class="text-xs text-white/60">' + esc(item && item.date ? formatDate(item.date) : '') + '</div><h2 class="text-lg font-bold">' + esc(lectureTitle) + '</h2></div>';
    metaHtml += '<div class="flex items-center gap-2"><label class="text-xs text-white/70">Speed</label><select id="gb-speed" class="bg-white/10 text-white text-xs rounded px-2 py-1 border border-white/20"><option value="0.75">0.75x</option><option value="1" selected>1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option><option value="2">2x</option></select></div></div>';
    if (attachments.length) {
      metaHtml += '<div class="space-y-2"><h3 class="text-sm font-semibold text-white/80">Lecture Notes &amp; Attachments</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">';
      attachments.forEach(function(att){
        metaHtml += '<div class="p-3 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2"><span class="text-xs truncate">' + esc(att.title) + '</span><button type="button" data-pdf-url="' + esc(att.url) + '" data-pdf-title="' + esc(att.title) + '" class="gb-pdf-view px-3 py-1.5 rounded bg-[#5a4bda] text-white text-xs font-medium shrink-0">Open PDF</button></div>';
      });
      metaHtml += '</div></div>';
    }
    metaEl.innerHTML = metaHtml;
    metaEl.querySelectorAll('.gb-pdf-view').forEach(function(btn){
      btn.addEventListener('click', function(){ openPdfModal(btn.getAttribute('data-pdf-title'), btn.getAttribute('data-pdf-url')); });
    });

    var stage = document.getElementById('gb-w-stage');
    var resolvedType = (item && item.urlType) || urlType || '';
    var ytId = resolvedType === 'youtube' ? extractYoutubeId((item && (item.url || (item.videoDetails && item.videoDetails.videoUrl))) || '') : '';
    if (ytId) {
      stage.innerHTML = '<iframe class="w-full h-full border-0" src="https://www.youtube.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1&rel=0" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>';
      return;
    }

    // Resolve stream via /api/stream/:id/index.m3u8 first, then /api/video-url
    var streamSrc = '';
    var isHls = false;
    var hlsUrl = '/api/stream/' + encodeURIComponent(childId) + '/index.m3u8?batchId=' + encodeURIComponent(batchId) + (resolvedSubjectId ? '&SubjectId=' + encodeURIComponent(resolvedSubjectId) : '');
    try {
      var hr = await fetch(hlsUrl, { cache: 'no-store' });
      if (hr.ok) {
        var htxt = await hr.text();
        if (htxt.trim().indexOf('#EXTM3U') === 0) {
          streamSrc = hlsUrl;
          isHls = true;
        }
      }
    } catch(e) {}

    if (!streamSrc) {
      for (var attempt = 0; attempt < 2; attempt++) {
        var vr = await fetchJson('/api/video-url?video_id=' + encodeURIComponent(childId) + '&batch_id=' + encodeURIComponent(batchId) + '&subject_id=' + encodeURIComponent(resolvedSubjectId || ''));
        if (vr.ok && vr.data && vr.data.success && vr.data.data && vr.data.data.url) {
          streamSrc = vr.data.data.url + (vr.data.data.signedUrl ? (vr.data.data.url.indexOf('?') >= 0 ? '&' : '?') + String(vr.data.data.signedUrl).replace(/^[?&]/, '') : '');
          isHls = /\.m3u8(?:[?#]|$)/i.test(streamSrc);
          break;
        }
      }
    }

    if (!streamSrc) {
      stage.innerHTML = '<div class="text-center space-y-3 p-6"><p class="text-sm text-white/80">Stream is temporarily unavailable for this lecture.</p><button type="button" id="gb-retry-v" class="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold">Retry</button></div>';
      document.getElementById('gb-retry-v').addEventListener('click', renderWatchPage);
      return;
    }

    stage.innerHTML = '<video id="gb-video" class="w-full h-full bg-black" controls playsinline autoplay></video>';
    var video = document.getElementById('gb-video');
    var speedSel = document.getElementById('gb-speed');
    if (speedSel) {
      speedSel.addEventListener('change', function(){ video.playbackRate = Number(speedSel.value) || 1; });
    }

    if (isHls) {
      try {
        await loadScriptOnce('https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js');
        if (window.Hls && window.Hls.isSupported()) {
          var hls = new window.Hls({ enableWorker: false });
          hls.loadSource(streamSrc);
          hls.attachMedia(video);
        } else {
          video.src = streamSrc;
        }
      } catch(e) { video.src = streamSrc; }
    } else {
      try {
        await loadScriptOnce('https://cdn.jsdelivr.net/npm/shaka-player@4.12.6/dist/shaka-player.compiled.min.js');
        if (window.shaka) {
          window.shaka.polyfill.installAll();
          var player = new window.shaka.Player(video);
          await player.load(streamSrc);
        } else {
          video.src = streamSrc;
        }
      } catch(e) {
        video.src = streamSrc;
      }
    }
  }

  // ==================== ROUTER ====================
  wireShell();
  wireModals();

  var parts = PATHNAME.replace(/\/+$/, '').split('/').filter(Boolean);
  if (PATHNAME === '/study/mybatches') {
    renderMyBatches();
  } else if (PATHNAME === '/watch') {
    renderWatchPage();
  } else if (parts[0] === 'study' && parts[1] === 'batches') {
    if (parts.length === 3) renderBatchOverview(parts[2]);
    else if (parts.length === 4) renderSubjectChapters(parts[2], parts[3]);
    else if (parts.length >= 5) renderTopicContents(parts[2], parts[3], parts[4]);
  }
})();
</script>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(BRAND_NAME)} — online study platform for students"/>
  <link rel="icon" href="${ICON_LOCAL_PATH}"/>
  ${cssLinks}
  ${extraStyles}
  ${themeInitScript}
</head>
<body class="bg-background text-foreground antialiased">
  <div class="flex min-h-screen w-full max-w-full overflow-x-hidden bg-background">
    ${renderSidebar(pathname)}
    <div class="flex min-w-0 w-full max-w-full flex-1 flex-col xl:ml-64">
      <header class="sticky top-0 z-30 flex items-center justify-between border-b bg-background/80 p-2 backdrop-blur sm:p-4">
        <div class="flex items-center gap-2 rounded-lg py-1 sm:px-2">
          <button type="button" id="gb-menu-btn" class="inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground h-10 w-10 xl:hidden" aria-label="Open menu">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-6 w-6"><line x1="4" x2="20" y1="12" y2="12"></line><line x1="4" x2="20" y1="6" y2="6"></line><line x1="4" x2="20" y1="18" y2="18"></line></svg>
          </button>
          <button type="button" id="gb-back-btn" class="flex items-center gap-1.5 text-sm font-medium px-2 py-1 rounded hover:bg-muted">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"></path></svg>Back
          </button>
        </div>
        <button type="button" id="gb-theme-btn" class="rounded-md p-2 hover:bg-muted" aria-label="Theme">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
        </button>
      </header>
      <main id="gb-main-content" class="min-w-0 w-full max-w-full flex-1 overflow-x-hidden"></main>
    </div>
  </div>

  <!-- PDF Viewer Modal -->
  <div id="gb-pdf-modal" class="fixed inset-0 z-[100] hidden items-center justify-center bg-black/75 p-3 sm:p-6">
    <div class="bg-background border rounded-xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
      <div class="p-3 sm:p-4 border-b flex items-center justify-between gap-3">
        <h3 id="gb-pdf-title" class="font-semibold text-sm sm:text-base truncate">PDF Viewer</h3>
        <div class="flex items-center gap-2 shrink-0">
          <a id="gb-pdf-download" href="#" download class="px-3 py-1.5 rounded-md bg-[#5a4bda] text-white text-xs font-medium">Download</a>
          <a id="gb-pdf-newtab" href="#" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-md border text-xs font-medium">Open Tab</a>
          <button type="button" id="gb-pdf-close" class="px-3 py-1.5 rounded-md bg-muted text-xs font-medium">Close</button>
        </div>
      </div>
      <iframe id="gb-pdf-frame" src="about:blank" class="flex-1 w-full border-0 bg-white"></iframe>
    </div>
  </div>

  <!-- Quiz / Test Modal -->
  <div id="gb-quiz-modal" class="fixed inset-0 z-[100] hidden items-center justify-center bg-black/75 p-3 sm:p-6">
    <div class="bg-background border rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
      <div class="p-3 sm:p-4 border-b flex items-center justify-between gap-3">
        <h3 id="gb-quiz-title" class="font-semibold text-sm sm:text-base truncate">Quiz</h3>
        <button type="button" id="gb-quiz-close" class="px-3 py-1.5 rounded-md bg-muted text-xs font-medium">Close</button>
      </div>
      <div id="gb-quiz-body" class="flex-1 overflow-y-auto p-4 sm:p-6"></div>
    </div>
  </div>

  <div id="gb-toast" style="display:none"></div>
  ${clientAppScript}
</body>
</html>`;
}
