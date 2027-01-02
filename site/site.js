'use strict';
const dialog = document.querySelector('dialog');
const canvas = dialog.querySelector('canvas');
let active;

for (const button of document.querySelectorAll('.launch')) {
  const id = button.dataset.app;
  // Artwork comes exclusively from the checked-in receiver bundle.
  const art = workshopArt[id];
  const icon = button.querySelector('.art');
  icon.style.backgroundColor = art.color;
  icon.innerHTML = '<svg viewBox="0 0 240 186">' + art.svg + '</svg>';
  button.onclick = () => {
    dialog.querySelector('h2').textContent = button.querySelector('.name').textContent;
    document.documentElement.classList.add('playing');
    dialog.showModal();
    active = Workshop.mount(canvas,id);
  };
}
dialog.querySelector('#close').onclick = () => dialog.close();
dialog.onclose = () => {
  if (dialog.open) return;
  document.documentElement.classList.remove('playing');
  active?.close();
  active = undefined;
};
for (const button of dialog.querySelectorAll('[data-key]')) {
  button.onclick = () => {
    active.input(button.dataset.key);
    // When switching from touch to the keyboard, Enter always means OK.
    dialog.querySelector('[data-key="ok"]').focus({preventScroll:true});
  };
}
dialog.onkeydown = event => {
  const key = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[event.key];
  if (key) {
    event.preventDefault();
    active.input(key);
    dialog.querySelector('[data-key="ok"]').focus({preventScroll:true});
  }
};
const filters = document.querySelectorAll('[data-filter]');
for (const filter of filters) {
  filter.onclick = () => {
    for (const other of filters) other.setAttribute('aria-pressed',String(other === filter));
    const selected = filter.dataset.filter;
    for (const card of document.querySelectorAll('article')) {
      card.hidden = selected !== 'all' && selected !== card.dataset.category;
    }
  };
}
document.querySelector('#copy').onclick = async () => {
  const url = document.querySelector('aside a').href;
  const result = document.querySelector('output');
  try {
    await navigator.clipboard.writeText(url);
    result.textContent = 'Catalogue link copied';
  } catch {
    result.textContent = url;
  }
};
