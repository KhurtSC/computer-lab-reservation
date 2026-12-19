// A week calendar for picking a reservation time, in the style of Google Calendar.
// Click a row to pick an hour, or drag to pick up to 2 hours.
//
// The calendar only fills in the form's normal Date, Start time and End time boxes, so the
// server checks a reservation exactly as before. Without JavaScript this file never runs
// and the typed boxes are all there is.
import { api } from './api.js';
import {
  CLOSE, OPEN, STEP, addDays, dragSelection, findClash, isPast, manilaNow,
  mondayOf, slotSelection, toMinutes, toTime,
} from './calendarMath.js';

const ROWS = (CLOSE - OPEN) / STEP;
const NARROW = window.matchMedia('(max-width: 720px)'); // phones show 3 days, not 7

const dayName = (date, options) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
const timeText = (minutes) =>
  new Date(Date.UTC(2000, 0, 1, 0, minutes)).toLocaleTimeString('en-US', {
    timeZone: 'UTC', hour: 'numeric', minute: '2-digit',
  });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// top and height of a block, from minutes, in rows of var(--slot).
function place(node, start, end) {
  node.style.top = `calc(${(start - OPEN) / STEP} * var(--slot))`;
  node.style.height = `calc(${(end - start) / STEP} * var(--slot))`;
}

export function createWeekCalendar(container, form) {
  const { computerId, date, startTime, endTime } = form.elements;

  let now = manilaNow();
  let anchor = now.date; // a date inside the days on screen
  let busy = []; // from /api/reservations/busy, for the days on screen
  let holidays = new Map(); // '2026-12-25' -> 'Christmas Day'
  let holidaysFailed = false;
  let editingId = null;
  let loadToken = 0;
  const holidayYears = new Map(); // '2026' -> promise of the list, so each year is asked once

  // ---- Markup ----

  const toolbar = element('div', 'cal-toolbar');
  const todayButton = element('button', 'cal-today', 'Today');
  todayButton.type = 'button';
  const prevButton = element('button', 'cal-nav');
  const nextButton = element('button', 'cal-nav');
  for (const [button, label, path] of [[prevButton, 'Previous days', 'M15 6l-6 6 6 6'], [nextButton, 'Next days', 'M9 6l6 6-6 6']]) {
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  }
  const range = element('h3', 'cal-range');
  range.setAttribute('aria-live', 'polite');
  const legend = element('ul', 'cal-legend');
  for (const [className, text] of [['pick', 'Your pick'], ['mine', 'Your reservations'], ['busy', 'Booked'], ['closed', 'Closed']]) {
    const item = element('li', className);
    item.append(element('span', 'swatch'), text);
    legend.append(item);
  }
  toolbar.append(todayButton, prevButton, nextButton, range, legend);

  // The grid is for pointing with a mouse or finger.
  const grid = element('div', 'cal-grid');
  grid.setAttribute('aria-hidden', 'true');

  const warning = element('p', 'cal-warning');
  warning.setAttribute('role', 'alert');

  container.replaceChildren(toolbar, grid, warning);
  container.hidden = false;
  form.classList.add('has-calendar');
  // The typed boxes are hidden now, and the browser cannot point at a hidden box that is
  // empty, so reservations.js checks for a missing time itself. The server checks the rest.
  form.noValidate = true;

  // ---- What is picked: always read from the form's own boxes ----

  function selection() {
    if (!date.value || !startTime.value || !endTime.value) return null;
    const start = toMinutes(startTime.value);
    const end = toMinutes(endTime.value);
    if (!(end > start)) return null;
    return { date: date.value, start, end };
  }

  function setSelection(day, { start, end }) {
    date.value = day;
    startTime.value = toTime(start);
    endTime.value = toTime(end);
    update();
  }

  function visibleDays() {
    const count = NARROW.matches ? 3 : 7;
    const first = NARROW.matches ? anchor : mondayOf(anchor);
    return Array.from({ length: count }, (_, i) => addDays(first, i));
  }

  // ---- Data for the days on screen ----

  function holidaysFor(year) {
    if (!holidayYears.has(year)) {
      const request = api(`/api/holidays?year=${year}`);
      request.catch(() => holidayYears.delete(year)); // ask again next time
      holidayYears.set(year, request);
    }
    return holidayYears.get(year);
  }

  async function load() {
    const days = visibleDays();
    const token = ++loadToken;
    const years = [...new Set(days.map((day) => day.slice(0, 4)))];
    const [busyResult, ...holidayResults] = await Promise.allSettled([
      api(`/api/reservations/busy?from=${days[0]}&to=${days.at(-1)}`),
      ...years.map(holidaysFor),
    ]);
    if (token !== loadToken) return; // the week changed while we were waiting
    busy = busyResult.status === 'fulfilled' ? busyResult.value : [];
    holidaysFailed = holidayResults.some((result) => result.status === 'rejected');
    holidays = new Map(
      holidayResults.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
        .map((holiday) => [holiday.date, holiday.name])
    );
    draw();
  }

  // ---- Drawing ----

  function draw() {
    const days = visibleDays();
    grid.style.setProperty('--days', days.length);
    const first = days[0];
    const last = days.at(-1);
    // 'December 21 – 27, 2026', or 'Dec 28 – Jan 3, 2027' across months.
    const sameMonth = first.slice(0, 7) === last.slice(0, 7);
    const month = sameMonth ? 'long' : 'short';
    const lastDay = sameMonth ? Number(last.slice(8)) : dayName(last, { month: 'short', day: 'numeric' });
    range.textContent = `${dayName(first, { month, day: 'numeric' })} – ${lastDay}, ${last.slice(0, 4)}`;
    prevButton.disabled = days[0] <= now.date; // the past cannot be reserved

    const corner = element('div', 'cal-corner');
    const heads = days.map((day) => {
      const head = element('div', 'cal-head');
      if (day === now.date) head.classList.add('today');
      if (day < now.date) head.classList.add('past');
      head.append(
        element('span', 'cal-weekday', dayName(day, { weekday: 'short' })),
        element('span', 'cal-date', dayName(day, { day: 'numeric' }))
      );
      if (holidays.has(day)) head.append(element('span', 'cal-closed-tag', 'Closed'));
      return head;
    });

    const gutter = element('div', 'cal-gutter');
    for (let minutes = OPEN; minutes < CLOSE; minutes += 60) {
      const label = element('span', '', timeText(minutes).replace(':00', ''));
      place(label, minutes, minutes + 60);
      gutter.append(label);
    }

    const columns = days.map((day) => drawDay(day));
    grid.replaceChildren(corner, ...heads, gutter, ...columns);
    update();
  }

  function drawDay(day) {
    const column = element('div', 'cal-day');
    column.dataset.date = day;
    column.style.setProperty('--rows', ROWS);

    if (holidays.has(day)) {
      column.classList.add('closed');
      const closed = element('div', 'cal-closed');
      closed.append(element('strong', '', 'Lab closed'), element('span', '', holidays.get(day)));
      column.append(closed);
    } else if (day <= now.date) {
      const pastEnd = day < now.date ? CLOSE : Math.min(Math.max(now.minutes, OPEN), CLOSE);
      if (pastEnd > OPEN) {
        const past = element('div', 'cal-past');
        place(past, OPEN, pastEnd);
        column.append(past);
      }
      if (day === now.date && now.minutes > OPEN && now.minutes < CLOSE) {
        const line = element('div', 'cal-now');
        line.style.top = `calc(${(now.minutes - OPEN) / STEP} * var(--slot))`;
        column.append(line);
      }
    }

    const events = element('div', 'cal-events');
    column.append(events);
    column.addEventListener('pointerdown', (event) => startPointer(event, column));
    return column;
  }

  // Own reservations, the chosen computer's bookings and the pick. Drawn again on every change.
  function drawEvents() {
    const chosen = Number(computerId.value) || null;
    const pick = selection();
    for (const column of grid.querySelectorAll('.cal-day')) {
      const day = column.dataset.date;
      const blocks = busy
        .filter((r) => r.date === day && r.id !== editingId && (r.mine || r.computerId === chosen))
        .map((r) => {
          const block = element('div', r.mine ? 'cal-event mine' : 'cal-event busy');
          place(block, toMinutes(r.startTime), toMinutes(r.endTime));
          block.append(
            element('strong', '', r.mine ? (r.computerName ?? 'Your reservation') : 'Booked'),
            element('span', '', `${timeText(toMinutes(r.startTime))} – ${timeText(toMinutes(r.endTime))}`)
          );
          return block;
        });
      if (pick && pick.date === day) {
        const block = element('div', 'cal-event pick');
        place(block, pick.start, pick.end);
        block.append(
          element('strong', '', editingId ? 'New time' : 'Your pick'),
          element('span', '', `${timeText(pick.start)} – ${timeText(pick.end)}`)
        );
        blocks.push(block);
      }
      column.querySelector('.cal-events').replaceChildren(...blocks);
    }
  }

  // The blocks and the warning, after any change.
  function update() {
    drawEvents();
    const pick = selection();
    warning.textContent = warningFor(pick);
    warning.classList.toggle('soft', warning.textContent.startsWith('Holiday check unavailable'));
  }

  function warningFor(pick) {
    if (!pick) {
      return holidaysFailed ? 'Holiday check unavailable. Closed days are not shown, but you can still reserve.' : '';
    }
    if (holidays.has(pick.date)) return `The lab is closed on this day (${holidays.get(pick.date)}).`;
    if (isPast(pick.date, pick.start, now)) return 'This time has already passed. Pick a later time.';
    if (pick.start < OPEN || pick.end > CLOSE) return 'The lab is open from 7:00 AM to 7:00 PM.';
    if (pick.end - pick.start > 120) return 'A reservation can be at most 2 hours.';
    const clash = findClash({ ...pick, computerId: Number(computerId.value) }, busy, editingId);
    if (clash === 'computer') return 'This computer is already reserved at that time. Pick another time or computer.';
    if (clash === 'self') return 'You already have a reservation at that time.';
    if (!computerId.value) return 'Choose a computer to see when it is free.';
    if (holidaysFailed) return 'Holiday check unavailable. You can still reserve.';
    return '';
  }

  // ---- Pointer: click or drag ----

  function minutesAt(column, clientY) {
    const box = column.getBoundingClientRect();
    return OPEN + ((clientY - box.top) / box.height) * (CLOSE - OPEN);
  }

  // Refuses a start on a closed day or in the past, and says why.
  function canStart(day, minutes) {
    if (holidays.has(day)) {
      warning.textContent = `The lab is closed on this day (${holidays.get(day)}).`;
      return false;
    }
    if (isPast(day, Math.floor(minutes / STEP) * STEP, now)) {
      warning.textContent = 'This time has already passed. Pick a later time.';
      return false;
    }
    return true;
  }

  function startPointer(event, column) {
    if (event.button !== 0) return;
    const day = column.dataset.date;
    const from = minutesAt(column, event.clientY);
    if (!canStart(day, from)) return;

    // Touch: only a tap picks a time, so a finger can still scroll the page past the calendar.
    if (event.pointerType === 'touch') {
      const startY = event.clientY;
      column.addEventListener('pointerup', (up) => {
        if (Math.abs(up.clientY - startY) < 10) setSelection(day, slotSelection(from));
      }, { once: true });
      return;
    }

    event.preventDefault(); // no text selection while dragging
    column.setPointerCapture(event.pointerId);
    setSelection(day, slotSelection(from));
    let dragged = false;
    const onMove = (moveEvent) => {
      const to = minutesAt(column, moveEvent.clientY);
      if (!dragged && Math.floor(to / STEP) === Math.floor(from / STEP)) return;
      dragged = true;
      const next = dragSelection(from, to);
      if (isPast(day, next.start, now)) return; // a drag cannot reach back into the past
      setSelection(day, next);
    };
    const onUp = () => {
      column.removeEventListener('pointermove', onMove);
      column.removeEventListener('pointerup', onUp);
      column.removeEventListener('pointercancel', onUp);
    };
    column.addEventListener('pointermove', onMove);
    column.addEventListener('pointerup', onUp);
    column.addEventListener('pointercancel', onUp);
  }

  // ---- Navigation and syncing ----

  function goTo(day) {
    anchor = day < now.date ? now.date : day;
    draw();
    load();
  }

  // Jump to the week of the date in the Date box, if it is not on screen.
  function showPickedDay() {
    if (date.value && !visibleDays().includes(date.value)) goTo(date.value);
    else update();
  }

  todayButton.addEventListener('click', () => goTo(now.date));
  prevButton.addEventListener('click', () => goTo(addDays(visibleDays()[0], -(NARROW.matches ? 3 : 7))));
  nextButton.addEventListener('click', () => goTo(addDays(visibleDays()[0], NARROW.matches ? 3 : 7)));
  NARROW.addEventListener('change', () => goTo(date.value || anchor));
  computerId.addEventListener('change', update);

  // Keep "now" fresh, so the grey past and the red line move during the day.
  setInterval(() => {
    const fresh = manilaNow();
    const newDay = fresh.date !== now.date;
    now = fresh;
    if (newDay) goTo(anchor);
    else draw();
  }, 60 * 1000);

  draw();
  load();

  return {
    // After saving or deleting, so the calendar shows the new bookings.
    refresh: load,
    // The reservation being edited is not shown as a clash with itself.
    setEditing(id) {
      editingId = id;
      showPickedDay();
    },
    showPickedDay,
  };
}
