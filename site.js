'use strict';
const one = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const menu = one('.menu-btn');
const nav = one('nav');
function toggleMenu(show) {
  menu.setAttribute('aria-expanded', String(show));
  menu.setAttribute('aria-label', show ? 'Close navigation' : 'Open navigation');
  one('use', menu).setAttribute('href', show ? '#close' : '#menu');
  nav.classList.toggle('open', show);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!menu.contains(e.target) && nav.classList.contains('open')) toggleMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { toggleMenu(false); menu.focus(); }
});
document.addEventListener('focusin', e => {
  if (nav.classList.contains('open') && !one('.mast').contains(e.target)) toggleMenu(false);
});
menu.addEventListener('keydown', e => {
  if (e.key === 'Tab' && !e.shiftKey && nav.classList.contains('open')) { e.preventDefault(); one('a', nav).focus(); }
});
const links = all('nav a,.contact-btn');
const sections = links.map(a => one(a.getAttribute('href')));
let scrollPending = false;
function markSection() {
  scrollPending = false;
  let current = 0;
  const offset = one('header').offsetHeight + 90;
  sections.forEach((section, i) => { if (section.getBoundingClientRect().top <= offset) current = i; });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
  links.forEach((a, i) => {
    if (i === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
function onScroll() { if (!scrollPending) { scrollPending=true; requestAnimationFrame(markSection); } }
window.addEventListener('scroll', onScroll, {passive:true});
window.addEventListener('resize', () => { onScroll(); if (window.innerWidth > 960) toggleMenu(false); });
window.addEventListener('load', markSection);
const dialog = one('#project');
const body = one('.dialog-body', dialog);
function pauseVideos() {
  all('video', body).forEach(video => video.pause());
}
function setupPair(panel) {
  const videos = all('video', panel);
  const button = one('.play-pair', panel);
  const message = one('.playback-message', panel);
  const isPlaying = () => videos.some(v => !v.paused && !v.ended);
  const finished = () => videos.every(v => v.ended);
  function refresh() {
    const running = isPlaying();
    const icon = running ? 'pause' : finished() ? 'replay' : 'play';
    one('use',button).setAttribute('href','#' + icon);
    one('span',button).textContent = running ? 'Pause playback' : finished() ? 'Replay both' :
      videos.some(v => v.currentTime > 0) ? 'Resume' : 'Play both';
  }
  videos.forEach(video => {
    for (const event of ['play','pause','ended','seeked']) video.addEventListener(event,refresh);
  });
  button.addEventListener('click', () => {
    message.textContent = '';
    if (isPlaying()) {
      videos.forEach(v => v.pause());
      return;
    }
    const restart = finished();
    videos.forEach(video => {
      if (restart) video.currentTime = 0;
      else if (video.ended) return;
      video.play().catch(error => {
        if (error.name !== 'AbortError' && !panel.hidden) {
          message.textContent = 'If a video does not start, use its own play button.';
        }
      });
    });
  });
}
function selectExperiment(id) {
  pauseVideos();
  all('.experiment',body).forEach(panel => panel.hidden = panel.id !== id);
  all('.experiments button',body).forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('aria-controls') === id)));
  dialog.scrollTop = 0;
  if (location.hash !== '#' + id) history.replaceState(history.state, '', '#' + id);
}
function openProject(name, experiment = 'hexane-uptake') {
  const template = document.getElementById(name);
  pauseVideos();
  body.replaceChildren(template.content.cloneNode(true));
  one('#kind').textContent = template.dataset.kind;
  if (name === 'sponges') {
    all('.play-pair',body).forEach(b => setupPair(b.closest('.experiment')));
    all('.experiments button',body).forEach(button => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') !== 'true') selectExperiment(button.getAttribute('aria-controls'));
    }));
    selectExperiment(experiment);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
all('[data-project]').forEach(button => {
  button.addEventListener('click', () => openProject(button.dataset.project));
});
function followExperimentLink() {
  const id = location.hash.slice(1);
  const panels = all('.experiment',one('#sponges').content);
  if (panels.some(panel => panel.id === id)) {
    one('#research').scrollIntoView({behavior:'instant'});
    one('[data-project="sponges"]').focus({preventScroll:true});
    openProject('sponges', id);
  } else if (dialog.open && one('.experiments', body)) {
    dialog.close();
  }
}
window.addEventListener('hashchange', followExperimentLink);
followExperimentLink();
one('.close', dialog).addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  pauseVideos();
  if (all('.experiment',body).some(p => '#' + p.id === location.hash)) {
    history.replaceState(history.state, '', '#research');
  }
  body.replaceChildren();
});
const papers = all('.paper');
const filters = all('[data-filter]');
const more = one('#more');
let subject='all', expanded=false;
const initialCount = 3;
function displayPapers() {
  const matches = papers.filter(row => subject === 'all' || row.dataset.topic.split(' ').includes(subject));
  const visible = expanded ? matches : matches.slice(0, initialCount);
  filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === subject)));
  papers.forEach(row => row.hidden = !visible.includes(row));
  one('#paper-count').textContent = 'Showing ' + visible.length + ' of ' + matches.length + ' papers';
  more.hidden = matches.length <= initialCount;
  more.textContent = expanded ? 'Show fewer papers' : 'Show all ' + matches.length + ' papers';
  more.setAttribute('aria-expanded', String(expanded));
  onScroll();
}
filters.forEach(button => button.addEventListener('click', () => {
  subject = button.dataset.filter;
  expanded = subject !== 'all';
  displayPapers();
}));
more.addEventListener('click', () => {
  expanded = !expanded;
  displayPapers();
  if (!expanded) one('#publications').scrollIntoView({block:'start'});
});
displayPapers();
async function copyText(value) {
  try { await navigator.clipboard.writeText(value); return true; }
  catch {
    const el = document.createElement('textarea');
    el.value=value;
    el.style.cssText='position:fixed;top:0;left:-9999px';
    document.body.append(el);
    el.focus({preventScroll:true});
    el.select();
    let ok=false;
    try { ok=document.execCommand('copy'); } catch {}
    el.remove();
    return ok;
  }
}
all('[data-copy]').forEach(btn => btn.addEventListener('click',async () => {
  const ok=await copyText(btn.dataset.copy);
  if (!ok) {
    const title=document.createElement('h2'), field=document.createElement('textarea');
    one('#kind').textContent='Citation';
    title.id='dialog-title';
    title.textContent='Copy this reference';
    field.value=btn.dataset.copy;
    field.readOnly=true;
    field.setAttribute('aria-label','Citation text');
    field.style.cssText='margin-top:1rem;width:100%;font:inherit;padding:1rem;min-height:13rem';
    body.replaceChildren(title,field);dialog.showModal();field.select();
    return;
  }
  one('span',btn).textContent='Copied';
  one('#announce').textContent='Citation copied to clipboard';
  clearTimeout(btn.timer);
  btn.timer=setTimeout(()=>{one('span',btn).textContent='Copy citation';one('#announce').textContent='';},2200);
}));
