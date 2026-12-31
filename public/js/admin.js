document.querySelectorAll('[data-confirm]').forEach((f) => f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));

document.querySelectorAll('[data-upload]').forEach((i) => i.addEventListener('change', async () => {
  const file = i.files[0], hint = i.parentElement.querySelector('.hint');
  if (!file) return;
  hint.textContent = 'Uploading…';
  try {
    const r = await fetch('/admin/upload', { method: 'POST', headers: { 'x-csrf': document.body.dataset.csrf }, body: file });
    const t = await r.text();
    if (!r.ok) throw new Error(t);
    document.getElementById(i.dataset.upload).value = t;
    hint.textContent = 'Uploaded. Save to use it.';
  } catch (e) { hint.textContent = e.message || 'Upload failed. Try again.'; }
}));

document.querySelectorAll('.chart').forEach((c) => {
  const days = JSON.parse(c.dataset.days), vals = JSON.parse(c.dataset.vals), svg = c.querySelector('svg');
  const pts = c.querySelector('.line').getAttribute('points').split(' ').map((p) => p.split(',').map(Number));
  const cross = c.querySelector('.cross'), dot = c.querySelector('.dot'), tip = c.querySelector('.tip');
  let at = vals.length - 1;
  const show = (i) => {
    at = Math.max(0, Math.min(vals.length - 1, i));
    const [x, y] = pts[at], k = svg.getBoundingClientRect().width / 560;
    cross.setAttribute('x1', x); cross.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    cross.removeAttribute('hidden'); dot.removeAttribute('hidden');
    const b = document.createElement('b'); b.textContent = vals[at].toLocaleString('en-IN');
    tip.replaceChildren(b, ` ${c.dataset.label}`, document.createElement('br'), days[at]);
    tip.hidden = false;
    tip.style.left = Math.max(60, Math.min(560 * k - 60, x * k)) + 'px'; tip.style.top = y * k + 'px';
  };
  const hide = () => { cross.setAttribute('hidden', ''); dot.setAttribute('hidden', ''); tip.hidden = true; };
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 560;
    show(pts.reduce((b, p, i) => (Math.abs(p[0] - x) < Math.abs(pts[b][0] - x) ? i : b), 0));
  });
  svg.addEventListener('pointerleave', hide); svg.addEventListener('blur', hide); svg.addEventListener('focus', () => show(at));
  svg.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(at + d); } });
});
