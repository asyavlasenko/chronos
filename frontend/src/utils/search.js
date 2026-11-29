import { formatDate, formatTime, formatTimeRange, startOfDay, toDate, toDateParam } from './dates';
import { plural } from './text';

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_ROWS = 8;

const UNDATED_LABEL = 'Без дедлайну';

export const isUndated = (event) => Boolean(event.isFloating) || !event.startAt;

const startMs = (event) => toDate(event.startAt).getTime();

const createdMs = (event) => (event.createdAt ? toDate(event.createdAt).getTime() : 0);

function isUpcoming(event, now) {
  const end = toDate(event.endAt || event.startAt);
  return event.allDay ? end >= startOfDay(now) : end >= now;
}

const byOpenFirst = (a, b) => Number(Boolean(a.isCompleted)) - Number(Boolean(b.isCompleted));

export function rankSearchResults(events, now = new Date()) {
  const upcoming = [];
  const undated = [];
  const past = [];

  events.forEach((event) => {
    if (isUndated(event)) undated.push(event);
    else if (isUpcoming(event, now)) upcoming.push(event);
    else past.push(event);
  });

  upcoming.sort((a, b) => startMs(a) - startMs(b));
  undated.sort((a, b) => byOpenFirst(a, b) || createdMs(b) - createdMs(a));
  past.sort((a, b) => startMs(b) - startMs(a));

  return [...upcoming, ...undated, ...past];
}

export function searchResultWhen(event, { timeFormat = '24h', now = new Date() } = {}) {
  if (isUndated(event)) return UNDATED_LABEL;

  const start = toDate(event.startAt);
  const day = formatDate(start, 'short');
  const date = start.getFullYear() === now.getFullYear() ? day : `${day} ${start.getFullYear()}`;

  if (event.allDay || event.type === 'holiday') return date;
  if (event.type === 'task') return `${date} · ${formatTime(start, timeFormat)}`;
  return `${date} · ${formatTimeRange(start, event.endAt, timeFormat)}`;
}

export function searchResultPath(event) {
  const params = new URLSearchParams({ date: toDateParam(event.startAt), event: event.id });
  return `/calendar/day?${params.toString()}`;
}

export const searchOptionId = (listId, index) => `${listId}-option-${index}`;

export const searchOverflowLabel = (count) =>
  `Ще ${count} ${plural(count, ['результат', 'результати', 'результатів'])}`;
