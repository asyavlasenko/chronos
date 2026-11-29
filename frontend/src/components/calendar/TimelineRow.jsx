import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import cx from '../../utils/cx';
import { resolveEventColors } from '../../utils/colors';
import {
  durationMinutes,
  formatDate,
  formatHours,
  getViewRange,
  isToday as isTodayFn,
  toDate,
  toDateParam,
  weekdayIndex,
  WEEKDAYS_SHORT,
} from '../../utils/dates';
import {
  daySpans,
  DEFAULT_END_HOUR,
  DEFAULT_START_HOUR,
  fitSpans,
  hourRange,
  isTimedEvent,
  laneBox,
  timelineLanes,
} from '../../utils/dayLayout';
import { busyMinutes } from '../../utils/eventStats';
import { pluralEvents } from '../../utils/text';
import { eventShape, calendarShape } from '../../utils/propTypes';
import { TIMELINE_TRACK } from './gridMetrics';
import EventBlock from './EventBlock';
import FreeSlot from './FreeSlot';
import styles from './TimelineRow.module.css';

const ROW_H = 72;
const BLOCK_TOP = 8;
const BLOCK_H = 56;
const BLOCK_TOP_COMPACT = 32;
const BLOCK_H_COMPACT = 34;
const REM_TOP = 24;
const REM_TOP_COMPACT = 38;
const LANE_MIN_H = 26;
const LANE_GAP = 4;
const TASK_MINUTES = 60;
const FREE_MIN = 60;
const STEP = 30;

function minutesFromGridStart(value, startHour) {
  const d = toDate(value);
  return d.getHours() * 60 + d.getMinutes() - startHour * 60;
}

function daySummary({ today, arrangements, reminders, hasDeadline, busy }) {
  if (today) return `сьогодні · ${formatHours(busy)}`;
  if (hasDeadline) return `дедлайн · ${pluralEvents(arrangements)}`;
  if (arrangements === 0 && reminders === 0) return 'вільно';
  if (reminders > 0) return `${pluralEvents(arrangements)} · ${reminders} нагад.`;
  return `${pluralEvents(arrangements)} · ${formatHours(busy)}`;
}

function findFreeSlots(day, busyEvents, startHour, endHour, now) {
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour);
  const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), endHour);
  const stepMs = STEP * 60000;
  let cursor = now > dayStart ? new Date(Math.ceil(now.getTime() / stepMs) * stepMs) : dayStart;
  const slots = [];
  [...busyEvents]
    .sort((a, b) => toDate(a.startAt) - toDate(b.startAt))
    .forEach((e) => {
      const s = toDate(e.startAt);
      const en = e.endAt ? toDate(e.endAt) : new Date(s.getTime() + TASK_MINUTES * 60000);
      if (s - cursor >= FREE_MIN * 60000) slots.push({ start: new Date(cursor), end: new Date(s) });
      if (en > cursor) cursor = en;
    });
  if (dayEnd - cursor >= FREE_MIN * 60000) slots.push({ start: new Date(cursor), end: dayEnd });
  return slots.slice(0, 2);
}

export default function TimelineRow({
  date,
  events,
  calendarsById,
  startHour = null,
  endHour = null,
  now = new Date(),
  selectedEventId = null,
  onEventClick,
  onSlotClick,
  onToggleComplete = null,
  canComplete = null,
  showFreeSlots = true,
}) {
  const today = isTodayFn(date);
  const allDay = events.filter((e) => !isTimedEvent(e));
  const timed = events.filter(isTimedEvent);
  const spans = daySpans(timed, date, TIMELINE_TRACK);
  const ownHours = hourRange(spans, TIMELINE_TRACK);
  const hours = {
    startHour: startHour ?? ownHours.startHour,
    endHour: endHour ?? ownHours.endHour,
  };
  const firstHour = hours.startHour;
  const lastHour = hours.endHour;
  const totalMinutes = (lastHour - firstHour) * 60;
  const pct = (minutes) => (minutes / totalMinutes) * 100;

  const arrangements = timed.filter((e) => e.type === 'arrangement');
  const reminders = timed.filter((e) => e.type === 'reminder');
  const busy = busyMinutes(timed, getViewRange('day', date));
  const hasDeadline = allDay.some((e) => e.type === 'task' && e.isDeadline);
  const summary = daySummary({
    today,
    arrangements: arrangements.length,
    reminders: reminders.length,
    hasDeadline,
    busy,
  });

  const compact = allDay.length > 0;
  const blockTop = compact ? BLOCK_TOP_COMPACT : BLOCK_TOP;
  const blockHeight = compact ? BLOCK_H_COMPACT : BLOCK_H;
  const remTop = compact ? REM_TOP_COMPACT : REM_TOP;

  const lanes = timelineLanes(fitSpans(spans, hours, TIMELINE_TRACK.hourSize), hours);
  const laneCount = lanes.reduce((max, lane) => Math.max(max, lane.columns), 1);
  const areaHeight = Math.max(blockHeight, laneCount * LANE_MIN_H + (laneCount - 1) * LANE_GAP);
  const rowHeight = ROW_H + areaHeight - blockHeight;

  const freeSlots =
    showFreeSlots && today
      ? findFreeSlots(
          date,
          timed.filter((e) => e.type !== 'reminder'),
          DEFAULT_START_HOUR,
          DEFAULT_END_HOUR,
          now,
        )
      : [];

  const handleTrackClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const position = e.detail === 0 ? 0 : (e.clientX - rect.left) / rect.width;
    const fraction = Math.min(Math.max(position, 0), 1);
    const minutes = Math.min(
      Math.floor((fraction * totalMinutes) / STEP) * STEP,
      totalMinutes - STEP,
    );
    onSlotClick(new Date(date.getFullYear(), date.getMonth(), date.getDate(), firstHour, minutes));
  };

  const label = `${WEEKDAYS_SHORT[weekdayIndex(date)]} ${date.getDate()}`;

  return (
    <div className={cx(styles.row, today && styles.today)}>
      <Link
        to={`/calendar/day?date=${toDateParam(date)}`}
        className={styles.dayLink}
        aria-current={today ? 'date' : undefined}
        aria-label={`${label}${today ? ', сьогодні' : ''}: ${summary}`}
      >
        <b className={styles.dayName}>
          {WEEKDAYS_SHORT[weekdayIndex(date)]}{' '}
          <span className={styles.dayNum}>{date.getDate()}</span>
        </b>
        <span className={styles.daySummary}>{summary}</span>
      </Link>

      <div
        className={styles.track}
        style={{
          height: rowHeight,
          backgroundImage: `repeating-linear-gradient(to right, var(--line-soft) 0, var(--line-soft) 1px, transparent 1px, transparent calc(100% / ${lastHour - firstHour}))`,
        }}
      >
        <button
          type="button"
          tabIndex={-1}
          className={styles.slots}
          aria-label={`Створити подію: ${formatDate(date, 'weekday-long')}`}
          onClick={handleTrackClick}
        />
        {allDay.length ? (
          <div className={styles.allDayRow}>
            {allDay.map((e) => (
              <button
                key={e.id}
                type="button"
                className={styles.allDay}
                style={{ background: resolveEventColors(e, calendarsById[e.calendar]).base }}
                onClick={() => onEventClick(e)}
              >
                Весь день · {e.title}
              </button>
            ))}
          </div>
        ) : null}

        {lanes.map((lane) => {
          const e = lane.event;
          const box = laneBox(lane, { size: areaHeight, gap: LANE_GAP });
          const left = `${lane.position * 100}%`;
          const stacked = lane.columns > 1;

          if (lane.isPill) {
            return (
              <EventBlock
                key={e.id}
                event={e}
                calendar={calendarsById[e.calendar]}
                variant="timeline"
                top={remTop + box.offset + (box.size - blockHeight) / 2}
                left={lane.anchoredEnd ? null : left}
                selected={e.id === selectedEventId}
                onClick={onEventClick}
                className={cx(
                  styles.rem,
                  lane.anchoredEnd && styles.remEnd,
                  stacked && styles.remStacked,
                )}
              />
            );
          }

          return (
            <EventBlock
              key={e.id}
              event={e}
              calendar={calendarsById[e.calendar]}
              variant="timeline"
              top={blockTop + box.offset}
              height={box.size}
              left={left}
              width={`${lane.length * 100}%`}
              selected={e.id === selectedEventId}
              onClick={onEventClick}
              onToggleComplete={onToggleComplete}
              completable={canComplete ? canComplete(e) : true}
              className={cx(styles.block, (compact || stacked) && styles.blockCompact)}
            />
          );
        })}

        {freeSlots.map((s) => {
          const left = pct(minutesFromGridStart(s.start, firstHour));
          const width = pct(durationMinutes(s.start, s.end));
          return (
            <div
              key={s.start.toISOString()}
              className={styles.freeWrap}
              style={{
                top: blockTop,
                height: areaHeight,
                left: `calc(${left}% + 2px)`,
                width: `calc(${width}% - 4px)`,
              }}
            >
              <FreeSlot
                variant="week"
                start={s.start}
                end={s.end}
                top={0}
                height={areaHeight}
                label="+ вільно"
                onClick={onSlotClick}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

TimelineRow.propTypes = {
  date: PropTypes.instanceOf(Date).isRequired,
  events: PropTypes.arrayOf(eventShape).isRequired,
  calendarsById: PropTypes.objectOf(calendarShape).isRequired,
  startHour: PropTypes.number,
  endHour: PropTypes.number,
  now: PropTypes.instanceOf(Date),
  selectedEventId: PropTypes.string,
  onEventClick: PropTypes.func.isRequired,
  onSlotClick: PropTypes.func.isRequired,
  onToggleComplete: PropTypes.func,
  canComplete: PropTypes.func,
  showFreeSlots: PropTypes.bool,
};
