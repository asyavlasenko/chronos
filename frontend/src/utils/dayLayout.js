import { addDays, startOfDay } from './dates';
import { eventInterval, eventOverlapsRange } from './eventStats';

export const DEFAULT_START_HOUR = 8;
export const DEFAULT_END_HOUR = 20;

const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;
const ROUNDING_TOLERANCE = 1e-6;
const MIN_SIZE_OVERHANG = 0.25;

const minuteOfDay = (date) => date.getHours() * MINUTES_PER_HOUR + date.getMinutes();

export const isTimedEvent = (event) => Boolean(event.startAt) && !event.allDay;

export function dayMinutes(event, day) {
  const dayStart = startOfDay(day);
  const nextDayStart = addDays(dayStart, 1);
  const { start, end } = eventInterval(event);
  const startMinute = start < dayStart ? 0 : minuteOfDay(start);
  const endMinute = end >= nextDayStart ? HOURS_PER_DAY * MINUTES_PER_HOUR : minuteOfDay(end);
  return { startMinute, endMinute: Math.max(startMinute, endMinute) };
}

export function daySpans(
  events,
  day,
  { hourSize = MINUTES_PER_HOUR, minSizes = {}, pointSizes = {} } = {},
) {
  const daySize = HOURS_PER_DAY * hourSize;
  const dayRange = { from: startOfDay(day), to: addDays(startOfDay(day), 1) };
  return events
    .filter((event) => isTimedEvent(event) && eventOverlapsRange(event, dayRange))
    .map((event) => {
      const { startMinute, endMinute } = dayMinutes(event, day);
      const exactStart = (startMinute / MINUTES_PER_HOUR) * hourSize;
      const exactEnd = (endMinute / MINUTES_PER_HOUR) * hourSize;
      const isPoint = exactEnd === exactStart;
      const minSize = (isPoint && pointSizes[event.type]) || minSizes[event.type] || 0;
      if (exactEnd - exactStart >= minSize) {
        const size = exactEnd - exactStart;
        return { event, start: exactStart, end: exactEnd, size, reach: exactEnd };
      }
      const start = Math.max(0, Math.min(exactStart, daySize - minSize));
      const end = start + minSize;
      const reach = Math.max(exactEnd, end - hourSize * MIN_SIZE_OVERHANG);
      return { event, start, end, size: minSize, reach };
    });
}

export function hourRange(
  spans,
  { hourSize = MINUTES_PER_HOUR, startHour = DEFAULT_START_HOUR, endHour = DEFAULT_END_HOUR } = {},
) {
  return spans.reduce(
    (range, span) => ({
      startHour: Math.max(
        0,
        Math.min(range.startHour, Math.floor(span.start / hourSize + ROUNDING_TOLERANCE)),
      ),
      endHour: Math.min(
        HOURS_PER_DAY,
        Math.max(range.endHour, Math.ceil(span.reach / hourSize - ROUNDING_TOLERANCE)),
      ),
    }),
    { startHour, endHour },
  );
}

export function dayHourRange(events, day, metrics = {}) {
  return hourRange(daySpans(events, day, metrics), metrics);
}

export function weekHourRange(eventsByDay, days, metrics = {}) {
  const spans = days.flatMap((day) =>
    daySpans(eventsByDay.get(day.toDateString()) || [], day, metrics),
  );
  return hourRange(spans, metrics);
}

export function fitSpans(spans, { startHour, endHour }, hourSize = MINUTES_PER_HOUR) {
  const rangeStart = startHour * hourSize;
  const rangeEnd = endHour * hourSize;
  return spans.map((span) => {
    const start = Math.max(rangeStart, Math.min(span.start, rangeEnd - span.size));
    return start === span.start ? span : { ...span, start, end: start + span.size };
  });
}

export function layoutColumns(spans) {
  const sorted = [...spans].sort((a, b) => a.start - b.start || b.end - a.end);
  const placed = [];
  let cluster = [];
  let columnEnds = [];
  let clusterEnd = -Infinity;

  const closeCluster = () => {
    cluster.forEach((item) => placed.push({ ...item, columns: columnEnds.length }));
    cluster = [];
    columnEnds = [];
    clusterEnd = -Infinity;
  };

  sorted.forEach((span) => {
    if (cluster.length && span.start >= clusterEnd) closeCluster();
    const freeColumn = columnEnds.findIndex((end) => end <= span.start);
    const column = freeColumn === -1 ? columnEnds.length : freeColumn;
    columnEnds[column] = span.end;
    clusterEnd = Math.max(clusterEnd, span.end);
    cluster.push({ ...span, column });
  });
  closeCluster();
  return placed;
}

export function layoutDay(events, day, metrics = {}, hours = dayHourRange(events, day, metrics)) {
  return layoutColumns(fitSpans(daySpans(events, day, metrics), hours, metrics.hourSize));
}

export function spanOffset(span, startHour, hourSize = MINUTES_PER_HOUR) {
  return span.start - startHour * hourSize;
}

export function columnBox({ column, columns }, { gap = 2, inset = 0 } = {}) {
  if (columns === 1 && inset === 0) return { left: null, width: null };
  const reserved = (columns - 1) * gap + inset * 2;
  const shift = inset + column * gap;
  return {
    left: `calc((100% - ${reserved}px) * ${column} / ${columns} + ${shift}px)`,
    width: `calc((100% - ${reserved}px) / ${columns})`,
  };
}

export function timelineLanes(
  spans,
  { startHour, endHour, hourSize = MINUTES_PER_HOUR, pillShare = 1 / 6, pillAnchorAfter = 0.75 },
) {
  const rangeStart = startHour * hourSize;
  const rangeEnd = endHour * hourSize;
  const rangeSize = rangeEnd - rangeStart;
  const pillSize = rangeSize * pillShare;
  const lanes = spans.map((span) => {
    const position = (span.start - rangeStart) / rangeSize;
    const length = span.size / rangeSize;
    if (span.size > 0) return { ...span, position, length, isPill: false, anchoredEnd: false };
    const anchoredEnd = position > pillAnchorAfter;
    const start = anchoredEnd ? Math.min(span.start, rangeEnd - pillSize) : span.start;
    const end = anchoredEnd ? rangeEnd : start + pillSize;
    return { ...span, start, end, position, length, isPill: true, anchoredEnd };
  });
  return layoutColumns(lanes);
}

export function laneBox({ column, columns }, { size, gap = 2 }) {
  const laneSize = (size - (columns - 1) * gap) / columns;
  return { offset: column * (laneSize + gap), size: laneSize };
}
