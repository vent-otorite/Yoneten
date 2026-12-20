/* One set of navigation links is shared by desktop, tablet and phone. */
const phone = window.matchMedia('(width < 768px)');
const panel = document.querySelector('.navigation-panel');
const toggle = document.querySelector('.sidebar-toggle');
const close = document.querySelector('.sidebar-close');
const backdrop = document.querySelector('.sidebar-backdrop');
const background = document.querySelectorAll('.brand, .header-actions, .dashboard, .page-content, .sidebar-toggle');
let isOpen = false;

function setDrawer(open, restoreFocus = false) {
  isOpen = open && phone.matches;
  document.body.classList.toggle('sidebar-open', isOpen);
  toggle.setAttribute('aria-expanded', String(isOpen));
  panel.inert = phone.matches && !isOpen;
  if (isOpen) {
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'sidebar-title');
    // Wait for the drawer to become visible before focusing its close button.
    requestAnimationFrame(() => { if (isOpen) close.focus({ preventScroll: true }); });
  } else {
    panel.removeAttribute('role');
    panel.removeAttribute('aria-modal');
    panel.removeAttribute('aria-labelledby');
  }
  background.forEach(element => { element.inert = isOpen; });
  if (restoreFocus && phone.matches) toggle.focus();
}

toggle.addEventListener('click', () => setDrawer(!isOpen, isOpen));
close.addEventListener('click', () => setDrawer(false, true));
backdrop.addEventListener('click', () => setDrawer(false, true));
panel.addEventListener('click', event => {
  if (isOpen && event.target.closest('a[href]')) setDrawer(false, true);
});

document.addEventListener('keydown', event => {
  if (!isOpen) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    setDrawer(false, true);
  }
  if (event.key === 'Tab') {
    const focusable = [...panel.querySelectorAll('button:not([disabled]), a[href]')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

phone.addEventListener('change', () => {
  const wasInPanel = panel.contains(document.activeElement);
  setDrawer(false, phone.matches && wasInPanel);
  if (!phone.matches && document.activeElement === close) {
    panel.querySelector('a[href]').focus();
  }
});
setDrawer(false);
document.documentElement.classList.add('navigation-ready');
