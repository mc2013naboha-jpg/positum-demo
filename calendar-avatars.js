(() => {
  const select = document.getElementById('event-client');
  const grid = document.getElementById('month-grid');
  if (!select || !grid || !window.createDemoClientAvatar) return;

  const picker = document.createElement('details');
  picker.className = 'calendar-client-picker';
  const summary = document.createElement('summary');
  summary.setAttribute('aria-label', 'Выбрать клиента');
  const menu = document.createElement('div');
  menu.className = 'calendar-client-menu';
  picker.append(summary, menu);
  select.after(picker);
  select.hidden = true;
  document.querySelector('label[for="event-client"]')?.removeAttribute('for');

  function showClient(target, name) {
    target.replaceChildren(window.createDemoClientAvatar(name));
    const text = document.createElement('span');
    text.className = 'calendar-client-name';
    text.textContent = name;
    target.append(text);
  }

  function renderPicker() {
    showClient(summary, select.value);
    menu.replaceChildren();
    for (const option of select.options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'calendar-client-option';
      button.setAttribute('aria-pressed', String(option.value === select.value));
      showClient(button, option.textContent);
      button.addEventListener('click', () => {
        select.value = option.value;
        select.dispatchEvent(new Event('change', {bubbles: true}));
        picker.open = false;
        summary.focus();
        renderPicker();
      });
      menu.append(button);
    }
  }

  function paintEvents() {
    grid.querySelectorAll('.calendar-event[data-calendar-client]').forEach(button => {
      const name = button.dataset.calendarClient;
      let label = button.querySelector('.calendar-event-label');
      if (!label) {
        label = document.createElement('span');
        label.className = 'calendar-event-label';
        label.textContent = button.textContent;
        button.replaceChildren(label);
      }
      button.querySelector('.recipient-avatar')?.remove();
      button.prepend(window.createDemoClientAvatar(name));
    });
  }

  new MutationObserver(paintEvents).observe(grid, {childList: true});
  document.addEventListener('positum-avatars-changed', () => {renderPicker(); paintEvents()});
  select.addEventListener('change', renderPicker);
  document.addEventListener('click', event => {if (!picker.contains(event.target)) picker.open = false});
  picker.addEventListener('keydown', event => {if (event.key === 'Escape') {picker.open = false; summary.focus()}});
  document.querySelectorAll('[data-close-event]').forEach(button => button.addEventListener('click', () => {picker.open = false}));
  renderPicker();
  paintEvents();
})();
