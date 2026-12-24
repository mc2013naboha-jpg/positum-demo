(() => {
  const $ = id => document.getElementById(id);
  const months = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  const key = 'positum-demo-client-calendar-events-v1';
  let date = new Date(new Date().getFullYear(),new Date().getMonth(),1), mode = 'month', selected = '', reminder = 'none', entryType = 'event', currentDetail = null, events = [];
  try { const saved = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(saved)) events = saved; } catch (_) {}
  const dateKey = (y,m,d) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const todayKey = () => { const t = new Date(); return dateKey(t.getFullYear(),t.getMonth(),t.getDate()); };
  // Illustrative session only: sessions are not synchronized between accounts yet.
  const sampleDate = new Date(); sampleDate.setDate(sampleDate.getDate()+3);
  const sample = {date:dateKey(sampleDate.getFullYear(),sampleDate.getMonth(),sampleDate.getDate()),time:'16:00',type:'Сессия',title:'Пример встречи',link:'',task:'Три хороших события'};
  const allEvents = () => [sample,...events];
  const prettyDate = value => value.split('-').reverse().join('.');
  function showDetails(event) {
    currentDetail = event; const task = event.type === 'Задача', personal = event.type === 'Личное' || task;
    $('details-title').textContent = task ? 'Личная задача' : personal ? 'Личное событие' : 'Встреча с психологом';
    $('details-date').textContent = `${task ? 'Срок: ' : ''}${prettyDate(event.date)}${event.time ? ' · '+event.time : ''}`;
    $('details-kind').textContent = personal ? 'Личная запись в этом браузере' : 'Пример встречи';
    $('details-personal').hidden = !personal; $('details-session').hidden = personal;
    $('details-note-label').textContent = task ? 'Задача' : 'Личная заметка'; $('details-note').textContent = personal ? event.title : '';
    $('details-reminder').textContent = task ? '' : event.reminderAt ? `Напоминание: ${new Date(event.reminderAt).toLocaleString('ru-RU')}` : 'Без напоминания';
    $('details-task-check-label').hidden = !task; $('details-task-check').checked = !!event.completed; $('details-error').textContent = '';
    const link = $('details-link'); const safeLink = /^https?:\/\//i.test(event.link || '');
    link.textContent = safeLink ? event.link : 'Ссылка не добавлена'; if (safeLink) link.href = event.link; else link.removeAttribute('href');
    $('details-task').textContent = event.task || 'Домашнее задание не назначено'; $('calendar-details').showModal();
  }
  function renderMonth() {
    const year = date.getFullYear(), month = date.getMonth(), first = (new Date(year,month,1).getDay()+6)%7, grid = $('month-grid');
    $('calendar-label').textContent = `${months[month]} ${year}`; grid.replaceChildren();
    for (let i=0;i<42;i++) {
      const current = new Date(year,month,1-first+i), day = current.getDate(), dateStr = dateKey(current.getFullYear(),current.getMonth(),day);
      const cell = document.createElement('div'), number = document.createElement('span');
      cell.className = 'calendar-day' + (current.getMonth() !== month ? ' muted' : '') + (dateStr === todayKey() ? ' today' : '');
      cell.setAttribute('role','button'); cell.setAttribute('aria-label',`Добавить событие на ${prettyDate(dateStr)}`); cell.tabIndex = 0;
      number.className = 'day-number'; number.textContent = day; cell.append(number);
      allEvents().filter(event => event.date === dateStr).forEach(event => {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'calendar-event' + (event.type === 'Сессия' ? ' session' : event.type === 'Задача' ? ' task' + (event.completed ? ' done' : '') : '');
        button.textContent = `${event.type === 'Задача' ? (event.completed ? '☑ ' : '☐ ') : ''}${event.time ? event.time+' ' : ''}${event.title}`; button.addEventListener('click',e => {e.stopPropagation();showDetails(event)}); cell.append(button);
      });
      cell.onclick = () => openCreate(dateStr); cell.onkeydown = e => {if (e.target === cell && (e.key === 'Enter' || e.key === ' ')) {e.preventDefault();openCreate(dateStr)}}; grid.append(cell);
    }
  }
  function renderYear() {
    const year = date.getFullYear(), grid = $('year-grid'); $('calendar-label').textContent = `${year} год`; grid.replaceChildren();
    for (let month=0;month<12;month++) {
      const button = document.createElement('button'), heading = document.createElement('h3'), daysGrid = document.createElement('div'); button.type='button';button.className='mini-month'; heading.textContent=months[month];daysGrid.className='mini-week';
      const first=(new Date(year,month,1).getDay()+6)%7,days=new Date(year,month+1,0).getDate();
      for(let i=0;i<42;i++){const day=i-first+1,span=document.createElement('span');if(day>0&&day<=days){span.textContent=day;if(allEvents().some(event=>event.date===dateKey(year,month,day)))span.classList.add('marked')}daysGrid.append(span)}
      button.append(heading,daysGrid);button.onclick=()=>{date=new Date(year,month,1);setMode('month')};grid.append(button);
    }
  }
  function setMode(value){mode=value;$('month-view').hidden=mode!=='month';$('year-grid').hidden=mode!=='year';document.querySelectorAll('[data-calendar-view]').forEach(button=>{const active=button.dataset.calendarView===mode;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))});$('calendar-prev').setAttribute('aria-label',mode==='month'?'Предыдущий месяц':'Предыдущий год');$('calendar-next').setAttribute('aria-label',mode==='month'?'Следующий месяц':'Следующий год');render()}
  function render(){mode==='month'?renderMonth():renderYear()}
  function setReminder(value){reminder=value;$('calendar-reminder-fields').hidden=value!=='time';document.querySelectorAll('[data-calendar-reminder]').forEach(button=>{const active=button.dataset.calendarReminder===value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))})}
  function setType(value){entryType=value;const task=value==='task';$('calendar-deadline-fields').hidden=!task;$('calendar-event-reminder').hidden=task;$('calendar-time-label').textContent=task?'Время срока (необязательно)':'Время события';$('calendar-note-label').textContent=task?'Задача':'Личная заметка';$('calendar-note').placeholder=task?'Например, выполнить упражнение':'Например, время для прогулки';$('calendar-time-help').textContent=task?'Можно указать время вручную в формате ЧЧ:ММ или выбрать из списка.':'Введите время вручную в формате ЧЧ:ММ или выберите из списка.';document.querySelectorAll('[data-calendar-type]').forEach(button=>{const active=button.dataset.calendarType===value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))});$('calendar-error').textContent=''}
  for(let hour=0;hour<24;hour++){for(const minute of ['00','30']){const value=`${String(hour).padStart(2,'0')}:${minute}`,option=document.createElement('option');option.value=value;option.textContent=value;$('calendar-time-options').append(option)}}
  $('calendar-time-options').addEventListener('change',()=>{if($('calendar-time-options').value)$('calendar-time').value=$('calendar-time-options').value});
  $('calendar-time').addEventListener('input',()=>{$('calendar-time-options').value='' });
  function openCreate(value){selected=value;$('calendar-date-copy').textContent=`Выбранная дата: ${prettyDate(value)}`;$('calendar-time').value='16:00';$('calendar-time-options').value='';$('calendar-deadline').value=value;$('calendar-note').value='';$('calendar-reminder-time').value=`${value}T16:00`;$('calendar-error').textContent='';setReminder('none');setType('event');$('calendar-create').showModal()}
  $('calendar-prev').onclick=()=>{date=mode==='month'?new Date(date.getFullYear(),date.getMonth()-1,1):new Date(date.getFullYear()-1,date.getMonth(),1);render()};
  $('calendar-next').onclick=()=>{date=mode==='month'?new Date(date.getFullYear(),date.getMonth()+1,1):new Date(date.getFullYear()+1,date.getMonth(),1);render()};
  document.querySelectorAll('[data-calendar-view]').forEach(button=>button.onclick=()=>setMode(button.dataset.calendarView));
  $('calendar-add').onclick=()=>openCreate(dateKey(date.getFullYear(),date.getMonth(),1));
  document.querySelectorAll('[data-calendar-close]').forEach(button=>button.onclick=()=>$('calendar-create').close());
  document.querySelectorAll('[data-details-close]').forEach(button=>button.onclick=()=>$('calendar-details').close());
  document.querySelectorAll('[data-calendar-reminder]').forEach(button=>button.onclick=()=>setReminder(button.dataset.calendarReminder));
  document.querySelectorAll('[data-calendar-type]').forEach(button=>button.onclick=()=>setType(button.dataset.calendarType));
  $('details-task-check').addEventListener('change',e=>{const index=events.indexOf(currentDetail);if(index<0)return;const updated={...events[index],completed:e.target.checked},next=events.slice();next[index]=updated;try{localStorage.setItem(key,JSON.stringify(next))}catch(_){e.target.checked=!!currentDetail.completed;$('details-error').textContent='Не удалось сохранить отметку.';return}events=next;currentDetail=updated;$('details-error').textContent='';render()});
  $('calendar-form').addEventListener('submit',async e=>{e.preventDefault();const task=entryType==='task',title=$('calendar-note').value.trim(),time=$('calendar-time').value.trim(),deadline=$('calendar-deadline').value,reminderAt=!task&&reminder==='time'?$('calendar-reminder-time').value:null;
    if(!title){$('calendar-error').textContent=task?'Напишите название задачи.':'Напишите личную заметку.';$('calendar-note').focus();return}
    if(task&&!deadline){$('calendar-error').textContent='Укажите срок выполнения.';$('calendar-deadline').focus();return}
    if((!task&&!time)||(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))){$('calendar-error').textContent='Введите время в формате ЧЧ:ММ, например 16:15.';$('calendar-time').focus();return}
    if(!task&&reminder==='time'&&(!reminderAt||!Number.isFinite(new Date(reminderAt).getTime())||new Date(reminderAt).getTime()<=Date.now())){$('calendar-error').textContent='Выберите будущее время напоминания.';$('calendar-reminder-time').focus();return}
    const event={date:task?deadline:selected,time,type:task?'Задача':'Личное',title,reminderAt,reminded:false,...(task?{completed:false}:{})};const next=events.concat(event);try{localStorage.setItem(key,JSON.stringify(next))}catch(_){$('calendar-error').textContent='Не удалось сохранить событие в браузере.';return}events=next;$('calendar-create').close();render();
    if(reminderAt&&'Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch(_){}}
  });
  function checkReminders(){events.forEach(event=>{if(!event.reminderAt||event.reminded||new Date(event.reminderAt).getTime()>Date.now())return;event.reminded=true;try{localStorage.setItem(key,JSON.stringify(events))}catch(_){event.reminded=false;return}const banner=document.createElement('div'),heading=document.createElement('strong'),text=document.createElement('p'),close=document.createElement('button');banner.className='note-alert';banner.setAttribute('role','alert');heading.textContent='Напоминание о событии';text.textContent=event.title;close.textContent='Понятно';close.onclick=()=>banner.remove();banner.append(heading,text,close);document.body.append(banner);if('Notification' in window&&Notification.permission==='granted'){try{new Notification('Позитум',{body:'У вас напоминание о событии. Откройте приложение.'})}catch(_){}}})}
  setInterval(checkReminders,15000);window.addEventListener('focus',checkReminders);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkReminders()});setMode('month');checkReminders();
})();
