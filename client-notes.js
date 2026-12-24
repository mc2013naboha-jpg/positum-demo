(() => {
  // This prototype is local to one browser. Client and psychologist use separate keys.
  const key = 'positum-demo-client-notes-v1';
  const byId = id => document.getElementById(id);
  const editor = byId('note-editor'), reader = byId('note-reader');
  const title = byId('note-title'), content = byId('note-content'), time = byId('note-reminder-time');
  const message = byId('note-message');
  let notes = [], activeId = null, dirty = false, reminder = 'none';
  try { const saved = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(saved)) notes = saved; } catch (_) {}

  const displayTitle = note => note.title || note.text.split('\n').find(line => line.trim())?.slice(0, 70) || 'Без названия';
  const meta = note => note.reminderAt ? `Напоминание: ${new Date(note.reminderAt).toLocaleString('ru-RU')}` : 'Без напоминания';
  const canLeave = () => !dirty || window.confirm('Оставить заметку без сохранения?');
  function setReminder(mode) {
    reminder = mode;
    byId('note-reminder-fields').hidden = mode !== 'time';
    document.querySelectorAll('[data-note-reminder]').forEach(button => {
      const selected = button.dataset.noteReminder === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  function render() {
    const list = byId('notes-list'); list.replaceChildren();
    if (!notes.length) { const empty = document.createElement('p'); empty.className = 'hint'; empty.textContent = 'Заметок пока нет. Нажмите «Новая заметка».'; list.append(empty); }
    notes.slice().sort((a,b) => b.updatedAt - a.updatedAt).forEach(note => {
      const button = document.createElement('button'), heading = document.createElement('strong'), detail = document.createElement('small');
      button.type = 'button'; button.className = 'note-list-item' + (note.id === activeId ? ' active' : '');
      heading.textContent = displayTitle(note); detail.textContent = meta(note); button.append(heading, detail);
      button.onclick = () => { if (canLeave()) showNote(note); }; list.append(button);
    });
  }
  function showNote(note) {
    activeId = note.id; reader.querySelector('h2').textContent = displayTitle(note);
    reader.querySelector('.note-reader-body').textContent = note.text; reader.querySelector('.note-reader-meta').textContent = meta(note);
    editor.hidden = true; reader.hidden = false; dirty = false; render();
  }
  function edit(note) {
    activeId = note?.id || null; title.value = note?.title || ''; content.value = note?.text || ''; time.value = note?.reminderAt || '';
    setReminder(note?.reminderAt ? 'time' : 'none'); byId('delete-note').hidden = !note;
    reader.hidden = true; editor.hidden = false; message.textContent = ''; dirty = false; render(); (note ? content : title).focus();
  }
  byId('new-note').onclick = () => { if (canLeave()) edit(null); };
  byId('edit-note').onclick = () => { const note = notes.find(n => n.id === activeId); if (note) edit(note); };
  document.querySelectorAll('[data-note-reminder]').forEach(button => button.onclick = () => { setReminder(button.dataset.noteReminder); dirty = true; });
  editor.addEventListener('input', () => { dirty = true; message.textContent = ''; });
  byId('cancel-note').onclick = () => { if (!canLeave()) return; const note = notes.find(n => n.id === activeId); dirty = false; if (note) showNote(note); else { activeId = null; editor.hidden = true; reader.hidden = true; render(); } };
  byId('delete-note').onclick = () => {
    const note = notes.find(n => n.id === activeId); if (!note || !window.confirm(`Удалить заметку «${displayTitle(note)}»?`)) return;
    const next = notes.filter(n => n.id !== activeId); try { localStorage.setItem(key, JSON.stringify(next)); } catch (_) { message.textContent = 'Не удалось сохранить изменения.'; return; }
    notes = next; activeId = null; dirty = false; editor.hidden = true; reader.hidden = true; render();
  };
  editor.addEventListener('submit', async event => {
    event.preventDefault(); const text = content.value.trim(), reminderAt = reminder === 'time' ? time.value : null, old = notes.find(n => n.id === activeId);
    if (!text) { message.textContent = 'Напишите текст заметки.'; content.focus(); return; }
    if (reminder === 'time' && (!reminderAt || !Number.isFinite(new Date(reminderAt).getTime()) || (reminderAt !== old?.reminderAt && new Date(reminderAt).getTime() <= Date.now()))) { message.textContent = 'Выберите будущее время напоминания.'; time.focus(); return; }
    const note = {id:old?.id || ('note-' + Date.now() + '-' + Math.random().toString(36).slice(2)), title:title.value.trim(), text, reminderAt, reminded:reminderAt === old?.reminderAt ? !!old?.reminded : false, updatedAt:Date.now()};
    const next = notes.filter(n => n.id !== note.id).concat(note); try { localStorage.setItem(key, JSON.stringify(next)); } catch (_) { message.textContent = 'Не удалось сохранить заметку. Проверьте доступное место.'; return; }
    notes = next; showNote(note);
    if (reminderAt && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (_) {} }
  });
  // Intercept navigation before the page's ordinary navigation handler.
  document.querySelectorAll('[data-page],[data-go]').forEach(button => button.addEventListener('click', event => {
    if (document.getElementById('notes').classList.contains('active') && dirty && !canLeave()) { event.stopImmediatePropagation(); event.preventDefault(); }
    else if (document.getElementById('notes').classList.contains('active') && dirty) dirty = false;
  }, true));
  function checkReminders() {
    notes.forEach(note => {
      if (!note.reminderAt || note.reminded || new Date(note.reminderAt).getTime() > Date.now()) return;
      note.reminded = true; try { localStorage.setItem(key, JSON.stringify(notes)); } catch (_) { note.reminded = false; return; }
      const banner = document.createElement('div'), heading = document.createElement('strong'), text = document.createElement('p'), close = document.createElement('button');
      banner.className = 'note-alert'; banner.setAttribute('role','alert'); heading.textContent = 'Напоминание о заметке'; text.textContent = displayTitle(note); close.textContent = 'Понятно'; close.onclick = () => banner.remove(); banner.append(heading,text,close); document.body.append(banner);
      if ('Notification' in window && Notification.permission === 'granted') { try { new Notification('Позитум', {body:'У вас напоминание о заметке. Откройте приложение.'}); } catch (_) {} }
    });
  }
  setInterval(checkReminders, 15000); window.addEventListener('focus', checkReminders); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkReminders(); });
  render(); checkReminders();
})();
