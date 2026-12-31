const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 논문 카드: 제목, 버튼, 카드의 빈 곳을 누르면 펼쳐진다. 영상 칸은 화면 안에 들어오게 하고, 접으면 재생을 멈춘다
function toggle(panel) {
  const open = panel.classList.toggle('open');
  for (const button of document.querySelectorAll(`[aria-controls="${panel.id}"]`)) button.setAttribute('aria-expanded', String(open));
  if (!open) return stop(panel);
  if (!panel.querySelector('.film')) return;
  Promise.allSettled(panel.getAnimations().map((a) => a.finished)).then(() => {
    if (panel.classList.contains('open')) panel.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  });
}
for (const button of document.querySelectorAll('[aria-controls]')) {
  button.onclick = () => toggle(document.getElementById(button.getAttribute('aria-controls')));
}
for (const paper of document.querySelectorAll('.pub')) {
  paper.addEventListener('click', (event) => {
    if (event.target.closest('a, button, .panel') || String(getSelection())) return;
    toggle(paper.querySelector('.panel'));
  });
}

// BibTeX 복사 (클립보드를 못 쓰는 환경이면 글자를 선택해 준다)
for (const button of document.querySelectorAll('.copy')) {
  const pre = button.parentElement.querySelector('pre');
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      button.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(pre);
      button.textContent = 'Press Ctrl/Cmd+C';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 2000);
  };
}

// 영상은 누를 때만 유튜브를 불러온다. 위쪽 데모는 창으로, 논문 영상은 그 자리에서 재생한다.
// 파일을 직접 연 경우(file://)와 새 탭 열기는 유튜브 링크 그대로 둔다
const player = document.getElementById('player');
function stop(root) {
  for (const frame of root.querySelectorAll('.film iframe')) {
    frame.previousElementSibling.hidden = false;
    frame.remove();
  }
}
for (const link of document.querySelectorAll('.play')) {
  link.onclick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || location.protocol === 'file:') return;
    event.preventDefault();
    stop(document);
    const frame = document.createElement('iframe');
    frame.title = link.getAttribute('aria-label').replace('Play video: ', '');
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&playsinline=1`;
    if (link.closest('.film')) {
      link.hidden = true;
      link.after(frame);
      frame.focus();
      return;
    }
    player.querySelector('a').href = link.href;
    player.append(frame);
    player.showModal();
  };
}
player.querySelector('button').onclick = () => player.close();
player.onclick = (event) => { if (event.target === player) player.close(); };
player.onclose = () => player.querySelector('iframe')?.remove();

// 지금 보고 있는 구역을 메뉴에 표시, 맨 위로 버튼
const items = [...document.querySelectorAll('.bar a:not(.home)')];
const targets = items.map((a) => document.querySelector(a.hash));
const back = document.querySelector('.back');
function mark() {
  let current = -1;
  targets.forEach((t, i) => { if (t.getBoundingClientRect().top <= 160) current = i; });
  // 화면이 커서 끝까지 내려도 위로 못 올라오는 구역은 방금 누른 메뉴, 없으면 마지막 메뉴로 표시한다
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
    const clicked = items.findIndex((a) => a.hash === location.hash);
    current = clicked > current ? clicked : items.length - 1;
  }
  items.forEach((a, i) => i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  back.classList.toggle('on', scrollY > 500);
}
addEventListener('scroll', mark, { passive: true });
addEventListener('resize', mark);
mark();

// 첫 화면의 빛이 마우스를 따라온다
const hero = document.querySelector('.hero');
hero.addEventListener('pointermove', (event) => {
  const box = hero.getBoundingClientRect();
  hero.style.setProperty('--x', `${event.clientX - box.left}px`);
  hero.style.setProperty('--y', `${event.clientY - box.top}px`);
});

// 화면 아래에 있던 내용은 스크롤해서 보일 때 떠오른다
if ('IntersectionObserver' in window && !calm) {
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('wait');
      seen.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  for (const el of document.querySelectorAll('h2, .card, .pub, .columns > div, .tools > div')) {
    if (el.getBoundingClientRect().top <= innerHeight) continue;
    el.classList.add('wait');
    seen.observe(el);
  }
}
