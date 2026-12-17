const STORAGE_KEY = 'gather.events.v1';
const categories = ['Conference', 'Workshop', 'Social', 'Music'];
const coverClasses = {
  Conference: 'cover-conference',
  Workshop: 'cover-workshop',
  Social: 'cover-social',
  Music: 'cover-music'
};
const today = new Date();
today.setHours(0, 0, 0, 0);

function dateAfter(days) {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function makeSeedEvents() {
  return [
    { id: 'seed-1', title: 'The Creative Exchange', category: 'Conference', date: dateAfter(4), location: 'The Foundry · Brooklyn, NY', capacity: 120, attendees: 86, description: 'A day for curious minds, fresh ideas, and the people shaping what comes next.' },
    { id: 'seed-2', title: 'Sunday Clay Club', category: 'Workshop', date: dateAfter(7), location: 'Studio Juniper · Manhattan, NY', capacity: 24, attendees: 18, description: 'Slow down, get your hands messy, and make something that is wonderfully yours.' },
    { id: 'seed-3', title: 'Rooftop, Really Good Company', category: 'Social', date: dateAfter(12), location: 'Elsewhere Rooftop · Brooklyn, NY', capacity: 80, attendees: 63, description: 'Golden hour, good music, and the kind of conversations you wish lasted longer.' },
    { id: 'seed-4', title: 'Sofar Sounds: After Hours', category: 'Music', date: dateAfter(17), location: 'Secret location · Queens, NY', capacity: 60, attendees: 41, description: 'Three brilliant local artists. One intimate room. The rest is a surprise.' },
    { id: 'seed-5', title: 'Good Work, Better World', category: 'Conference', date: dateAfter(22), location: 'The Glasshouse · New York, NY', capacity: 200, attendees: 112, description: 'A gathering for people building more thoughtful and sustainable businesses.' },
    { id: 'seed-6', title: 'The Art of the Table', category: 'Workshop', date: dateAfter(28), location: 'Sunday Suppers · Brooklyn, NY', capacity: 20, attendees: 16, description: 'Learn the little rituals that turn a weeknight dinner into an occasion.' }
  ];
}

function readEvents() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return makeSeedEvents();
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.some((event) => !isValidEvent(event))) {
      throw new Error('Saved event data has an invalid shape.');
    }
    return parsed;
  } catch (error) {
    console.error('Could not load saved events.', error);
    notify('Saved events could not be loaded. Refresh to try again.');
    return makeSeedEvents();
  }
}

function isValidEvent(event) {
  return event && typeof event.id === 'string' && typeof event.title === 'string'
    && categories.includes(event.category) && typeof event.date === 'string'
    && typeof event.location === 'string' && Number.isFinite(event.capacity)
    && Number.isFinite(event.attendees) && typeof event.description === 'string';
}

let toastTimer;
const toast = document.getElementById('toast');
let events = readEvents();
let activeCategory = 'All';
const eventsGrid = document.getElementById('eventsGrid');
const emptyState = document.getElementById('emptyState');
const eventDialog = document.getElementById('eventDialog');
const eventForm = document.getElementById('eventForm');

function saveEvents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch (error) {
    console.error('Could not save events.', error);
    notify('Changes could not be saved in this browser.');
  }
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function formatEventDate(value) {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
}

function safeText(value) {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getVisibleEvents() {
  const query = document.getElementById('searchInput').value.trim().toLocaleLowerCase();
  return events
    .filter((event) => activeCategory === 'All' || event.category === activeCategory)
    .filter((event) => !query || `${event.title} ${event.location} ${event.description}`.toLocaleLowerCase().includes(query))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function eventCard(event) {
  const filled = event.capacity ? Math.min(100, Math.round((event.attendees / event.capacity) * 100)) : 0;
  const title = safeText(event.title);
  const avatars = ['JD', 'AL', 'MK'].map((initials) => `<span class="mini-avatar" aria-hidden="true">${initials}</span>`).join('');
  return `<article class="event-card">
    <div class="event-cover ${coverClasses[event.category]}">
      <span class="cover-mark" aria-hidden="true">${event.category === 'Music' ? '♫' : event.category === 'Social' ? '✳' : event.category === 'Workshop' ? '◌' : '✦'}</span>
      <span class="category-pill">${event.category}</span>
      <button class="card-menu" type="button" data-action="edit" data-id="${safeText(event.id)}" aria-label="Edit ${title}">···</button>
    </div>
    <div class="event-card-content">
      <div class="event-date">${formatEventDate(event.date)}</div>
      <h3 title="${title}">${title}</h3>
      <div class="event-location">${safeText(event.location)}</div>
      <p class="event-description">${safeText(event.description || 'A little something to look forward to.')}</p>
      <div class="attendee-row"><div class="avatar-stack">${avatars}</div><span class="attendee-text"><strong>${event.attendees}</strong> / ${event.capacity} attending</span></div>
      <div class="seat-progress" role="progressbar" aria-label="Seats filled for ${title}" aria-valuenow="${filled}" aria-valuemin="0" aria-valuemax="100"><span style="width:${filled}%"></span></div>
      <div class="card-actions"><button class="card-action" type="button" data-action="attendees" data-id="${safeText(event.id)}">＋ Add attendee</button><button class="card-action" type="button" data-action="edit" data-id="${safeText(event.id)}">Edit event ↗</button><button class="card-action" type="button" data-action="delete" data-id="${safeText(event.id)}">Delete</button></div>
    </div>
  </article>`;
}

function render() {
  const visibleEvents = getVisibleEvents();
  eventsGrid.innerHTML = visibleEvents.map(eventCard).join('');
  eventsGrid.hidden = visibleEvents.length === 0;
  emptyState.hidden = visibleEvents.length > 0;
  const totalAttendees = events.reduce((sum, event) => sum + event.attendees, 0);
  const seats = events.reduce((sum, event) => sum + Math.max(0, event.capacity - event.attendees), 0);
  document.getElementById('upcomingCount').textContent = events.filter((event) => event.date >= localDateKey(today)).length;
  document.getElementById('attendeeCount').textContent = totalAttendees.toLocaleString();
  document.getElementById('seatsCount').textContent = seats.toLocaleString();
  document.getElementById('navEventCount').textContent = events.length;
  document.getElementById('headingCount').textContent = events.length;
  document.getElementById('allTabCount').textContent = events.length;
}

function openDialog(event) {
  eventForm.reset();
  const editing = Boolean(event);
  document.getElementById('dialogTitle').textContent = editing ? 'Edit your event' : 'Create an event';
  document.getElementById('saveEventButton').innerHTML = editing ? 'Save changes <span>↗</span>' : 'Create event <span>↗</span>';
  document.getElementById('eventId').value = event ? event.id : '';
  document.getElementById('eventTitle').value = event ? event.title : '';
  document.getElementById('eventDate').value = event ? event.date : dateAfter(7);
  document.getElementById('eventCategory').value = event ? event.category : 'Conference';
  document.getElementById('eventLocation').value = event ? event.location : '';
  document.getElementById('eventCapacity').value = event ? event.capacity : 50;
  document.getElementById('eventAttendees').value = event ? event.attendees : 0;
  document.getElementById('eventDescription').value = event ? event.description : '';
  document.getElementById('eventAttendees').setCustomValidity('');
  eventDialog.showModal();
  document.getElementById('eventTitle').focus();
}

function closeDialog() {
  eventDialog.close();
}

function addAttendee(id) {
  const event = events.find((item) => item.id === id);
  if (!event) return;
  if (event.attendees >= event.capacity) {
    notify('This event is at capacity.');
    return;
  }
  event.attendees += 1;
  saveEvents();
  render();
  notify(`Attendee added to ${event.title}.`);
}

document.getElementById('todayLabel').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(today);
document.getElementById('createEventButton').addEventListener('click', () => openDialog());
document.getElementById('bannerCreateButton').addEventListener('click', () => openDialog());
document.getElementById('emptyCreateButton').addEventListener('click', () => openDialog());
document.getElementById('closeDialogButton').addEventListener('click', closeDialog);
document.getElementById('cancelDialogButton').addEventListener('click', closeDialog);
document.getElementById('searchInput').addEventListener('input', render);

document.querySelector('.filter-tabs').addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  activeCategory = button.dataset.category;
  document.querySelectorAll('.filter-tab').forEach((tab) => tab.classList.toggle('active', tab === button));
  render();
});

document.getElementById('clearFiltersButton').addEventListener('click', () => {
  activeCategory = 'All';
  document.getElementById('searchInput').value = '';
  document.querySelectorAll('.filter-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.category === 'All'));
  render();
});

eventsGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const item = events.find((item) => item.id === button.dataset.id);
  if (!item) return;
  if (button.dataset.action === 'edit') openDialog(item);
  if (button.dataset.action === 'attendees') addAttendee(item.id);
  if (button.dataset.action === 'delete' && window.confirm(`Delete "${item.title}"? This can't be undone.`)) {
    events = events.filter((event) => event.id !== item.id);
    saveEvents();
    render();
    notify('Event deleted.');
  }
});

eventForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!eventForm.reportValidity()) return;
  const id = document.getElementById('eventId').value;
  const capacity = Number(document.getElementById('eventCapacity').value);
  const attendees = Number(document.getElementById('eventAttendees').value);
  if (attendees > capacity) {
    document.getElementById('eventAttendees').setCustomValidity('Attendees cannot exceed the event capacity.');
    document.getElementById('eventAttendees').reportValidity();
    return;
  }
  document.getElementById('eventAttendees').setCustomValidity('');
  const updatedEvent = {
    id: id || (crypto.randomUUID ? crypto.randomUUID() : `event-${Date.now()}`),
    title: document.getElementById('eventTitle').value.trim(),
    category: document.getElementById('eventCategory').value,
    date: document.getElementById('eventDate').value,
    location: document.getElementById('eventLocation').value.trim(),
    capacity,
    attendees,
    description: document.getElementById('eventDescription').value.trim()
  };
  if (id) {
    events = events.map((item) => item.id === id ? updatedEvent : item);
  } else {
    events.push(updatedEvent);
  }
  saveEvents();
  closeDialog();
  render();
  notify(id ? 'Your event has been updated.' : 'Your event is on the calendar.');
});

document.getElementById('eventCapacity').addEventListener('input', () => document.getElementById('eventAttendees').setCustomValidity(''));
document.getElementById('eventAttendees').addEventListener('input', () => document.getElementById('eventAttendees').setCustomValidity(''));

render();
