'use strict';

const GH_USER = 'HaydenParker2713';
const CACHE_KEY = 'gh-cache-v1';
const CACHE_MS = 30 * 60 * 1000; // stay well under GitHub's 60 req/hr unauthenticated limit

// Friendly display names and blurbs for repos that have no description on GitHub
const REPO_NOTES = {
  'sandcastle-resort': { title: 'Sandcastle Resort', desc: 'Full-stack resort booking platform: Node.js, Express, MySQL, role-based access and admin dashboards.', featured: true },
  'athomeproject': { title: 'Minesweeper (Android)', desc: 'Minesweeper for Android in Java with difficulty levels, a timer and a saved leaderboard.', featured: true },
  'haydenlab19': { title: 'haydenlab19', desc: 'Java lab project.' },
  'learning-git': { title: 'learning-git', desc: 'Practice repo for learning Git.' },
  'first-contributions': { title: 'first-contributions', desc: 'Fork of first-contributions, an open-source onboarding project.' },
};

const LANG_COLORS = {
  JavaScript: '#f1e05a', Java: '#b07219', HTML: '#e34c26', CSS: '#663399',
  Dockerfile: '#384d54', Python: '#3572A5', 'C++': '#f34b7d', Shell: '#89e051',
};
const langColor = (l) => LANG_COLORS[l] || '#8b95a3';

// Shown if the API can't be reached (offline, rate-limited)
const FALLBACK = {
  user: { public_repos: 5, created_at: '2022-09-08T00:00:00Z', avatar_url: 'https://avatars.githubusercontent.com/u/113073306?v=4' },
  repos: [
    { name: 'sandcastle-resort', html_url: `https://github.com/${GH_USER}/sandcastle-resort`, language: 'JavaScript', pushed_at: '2026-05-10T23:20:52Z', stargazers_count: 0, fork: false },
    { name: 'athomeproject', html_url: `https://github.com/${GH_USER}/athomeproject`, language: 'Java', pushed_at: '2026-05-10T21:20:49Z', stargazers_count: 0, fork: false },
    { name: 'haydenlab19', html_url: `https://github.com/${GH_USER}/haydenlab19`, language: 'Java', pushed_at: '2026-05-10T21:20:54Z', stargazers_count: 0, fork: false },
    { name: 'learning-git', html_url: `https://github.com/${GH_USER}/learning-git`, language: null, pushed_at: '2026-04-16T20:56:49Z', stargazers_count: 0, fork: false },
    { name: 'first-contributions', html_url: `https://github.com/${GH_USER}/first-contributions`, language: null, pushed_at: '2026-02-16T23:16:24Z', stargazers_count: 0, fork: true },
  ],
  langs: { JavaScript: 271188, Java: 56869, HTML: 83940, CSS: 24175, Dockerfile: 800 },
};

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function timeAgo(iso) {
  const days = Math.floor((Date.now() - new Date(iso)) / 86400000);
  if (days < 1) return 'today';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} mo ago`;
  const years = Math.floor(months / 12);
  return `${years} yr${years > 1 ? 's' : ''} ago`;
}

async function getJSON(url) {
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function loadGitHub() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    if (cached && Date.now() - cached.t < CACHE_MS) return { ...cached.data, live: true };
  } catch { /* ignore bad cache */ }

  const [user, repos] = await Promise.all([
    getJSON(`https://api.github.com/users/${GH_USER}`),
    getJSON(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=pushed`),
  ]);

  // Sum language bytes across my own (non-fork) repos
  const own = repos.filter((r) => !r.fork);
  const perRepo = await Promise.all(own.map((r) => getJSON(r.languages_url).catch(() => ({}))));
  const langs = {};
  perRepo.forEach((obj) => Object.entries(obj).forEach(([k, v]) => { langs[k] = (langs[k] || 0) + v; }));

  const data = { user, repos, langs };
  try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), data })); } catch { /* storage full/blocked */ }
  return { ...data, live: true };
}

/* ---------- rendering ---------- */
const BOOK_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.71 1.71.75.75 0 0 1-1.06 1.06A2.5 2.5 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.71A2.5 2.5 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.09a.25.25 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/></svg>';

function renderRepos({ repos, live }) {
  const list = $('#repoList');
  const sorted = [...repos].sort((a, b) => {
    const fa = REPO_NOTES[a.name]?.featured ? 1 : 0;
    const fb = REPO_NOTES[b.name]?.featured ? 1 : 0;
    return fb - fa || new Date(b.pushed_at) - new Date(a.pushed_at);
  });

  list.innerHTML = sorted.map((r) => {
    const note = REPO_NOTES[r.name] || {};
    const desc = note.desc || r.description || 'No description yet.';
    const badges = [
      note.featured ? '<span class="repo-badge">featured</span>' : '',
      r.fork ? '<span class="repo-badge">fork</span>' : '',
    ].join('');
    return `
      <a class="repo reveal" href="${esc(r.html_url)}" target="_blank" rel="noopener">
        <span class="repo-name">${BOOK_ICON}${esc(note.title || r.name)} ${badges}</span>
        <span class="repo-desc">${esc(desc)}</span>
        <span class="repo-meta">
          ${r.language ? `<span class="lang"><i style="background:${langColor(r.language)}"></i>${esc(r.language)}</span>` : ''}
          <span>★ ${r.stargazers_count}</span>
          <span>updated ${timeAgo(r.pushed_at)}</span>
        </span>
      </a>`;
  }).join('') + `<p class="gh-note mono">${live ? '● live data from api.github.com' : '○ GitHub API unavailable, showing saved snapshot'}</p>`;

  observeReveals(list);
}

function renderProfile({ user, langs }) {
  $('#ghRepos').textContent = user.public_repos;
  $('#ghSince').textContent = new Date(user.created_at).getFullYear();
  if (user.avatar_url) $('#ghAvatar').src = user.avatar_url;

  const total = Object.values(langs).reduce((a, b) => a + b, 0) || 1;
  const entries = Object.entries(langs).sort((a, b) => b[1] - a[1]);
  const bar = $('#langBar');
  bar.innerHTML = entries.map(([l]) => `<span style="width:0;background:${langColor(l)}" title="${esc(l)}"></span>`).join('');
  bar.setAttribute('aria-label', 'Language breakdown: ' + entries.map(([l, v]) => `${l} ${((v / total) * 100).toFixed(1)}%`).join(', '));
  requestAnimationFrame(() => {
    [...bar.children].forEach((el, i) => { el.style.width = `${(entries[i][1] / total) * 100}%`; });
  });
  $('#langLegend').innerHTML = entries.map(([l, v]) =>
    `<li><i style="background:${langColor(l)}"></i>${esc(l)}<b>${((v / total) * 100).toFixed(1)}%</b></li>`).join('');
}

/* ---------- UI behaviors ---------- */
let io;
function observeReveals(root = document) {
  const els = root.querySelectorAll('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  io ||= new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

function setupTheme() {
  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
  });
}

function setupNav() {
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the nav link for the section in view
  const links = [...document.querySelectorAll('.nav-links a')];
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 1800);
}

function setupCopy() {
  const btn = $('#copyEmail');
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(btn.dataset.email); toast('Email copied to clipboard'); }
    catch { toast(btn.dataset.email); }
  });
}

function countUp() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = +el.dataset.count;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / 900, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ---------- boot ---------- */
document.documentElement.classList.add('js');
$('#year').textContent = new Date().getFullYear();
setupTheme();
setupNav();
setupCopy();
observeReveals();
countUp();

$('#repoList').innerHTML = '<div class="skeleton"></div>'.repeat(4);
loadGitHub()
  .catch((err) => { console.warn('GitHub API failed, using fallback:', err); return { ...FALLBACK, live: false }; })
  .then((data) => { renderProfile(data); renderRepos(data); });
