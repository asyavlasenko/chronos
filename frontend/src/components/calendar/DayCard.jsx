import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import cx from '../../utils/cx';
import { resolveEventColor } from '../../utils/colors';
import {
  eventToGridPosition,
  formatHours,
  getViewRange,
  isToday as isTodayFn,
  nowOffsetMinutes,
  weekdayIndex,
  WEEKDAYS_SHORT,
  toDate,
  toDateParam,
} from '../../utils/dates';
import {
  columnBox,
  dayHourRange,
  DEFAULT_END_HOUR,
  DEFAULT_START_HOUR,
  isTimedEvent,
  layoutDay,
  spanOffset,
} from '../../utils/dayLayout';
import { busyMinutes } from '../../utils/eventStats';
import { eventShape, calendarShape } from '../../utils/propTypes';
import { WEEK_GRID } from './gridMetrics';
import HourGrid from './HourGrid';
import EventBlock from './EventBlock';
import FreeSlot from './FreeSlot';
import NowLine from './NowLine';
import Badge from '../ui/Badge';
import styles from './DayCard.module.css';

const HOUR_H = WEEK_GRID.hourSize;
const COLUMN_GAP = 2;
const FREE_MS = 60 * 60000;
const STEP_MS = 30 * 60000;
const MAX_BADGES = 2;

function badgeLabel(event) {
  return event.type === 'task' && event.isDeadline ? 'Дедлайн' : event.title;
}

function badgeColor(event, calendar) {
  if (event.type === 'holiday') return 'holidays';
  return resolveEventColor(event, calendar).key;
}

function findFreeSlots(day, timed, startHour, endHour, now) {
  const slots = [];
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour);
  const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), endHour);
  let cursor = now > dayStart ? new Date(Math.ceil(now.getTime() / STEP_MS) * STEP_MS) : dayStart;
  const sorted = [...timed].sort((a, b) => toDate(a.startAt) - toDate(b.startAt));
  sorted.forEach((e) => {
    const s = toDate(e.startAt);
    const en = e.endAt ? toDate(e.endAt) : s;
    if (s - cursor >= FREE_MS) slots.push({ start: new Date(cursor), end: new Date(s) });
    if (en > cursor) cursor = en;
  });
  if (dayEnd - cursor >= FREE_MS) slots.push({ start: new Date(cursor), end: dayEnd });
  return slots.slice(0, 2);
}

export default function DayCard({
  date,
  events,
  calendarsById,
  startHour = null,
  endHour = null,
  selectedEventId = null,
  onEventClick,
  onSlotClick,
  onToggleComplete = null,
  canComplete = null,
  showFreeSlots = true,
  authorsById = null,
  currentUserId = null,
  className = '',
}) {
  const today = isTodayFn(date);
  const now = new Date();
  const allDay = events.filter((e) => !isTimedEvent(e));
  const timed = events.filter(isTimedEvent);
  const ownHours = dayHourRange(timed, date, WEEK_GRID);
  const firstHour = startHour ?? ownHours.startHour;
  const lastHour = endHour ?? ownHours.endHour;
  const blocks = layoutDay(timed, date, WEEK_GRID, { startHour: firstHour, endHour: lastHour });
  const busy = busyMinutes(timed, getViewRange('day', date));
  const dated = allDay.filter((e) => e.startAt);
  const badges = [
    ...dated.filter((e) => e.type === 'holiday'),
    ...dated.filter((e) => e.type !== 'holiday'),
  ];
  const shownBadges = badges.length > MAX_BADGES ? badges.slice(0, MAX_BADGES - 1) : badges;
  const hiddenBadges = badges.length - shownBadges.length;
  const nowMin = today ? nowOffsetMinutes(now, firstHour, lastHour) : null;
  const freeSlots =
    showFreeSlots && today
      ? findFreeSlots(date, timed, DEFAULT_START_HOUR, DEFAULT_END_HOUR, now)
      : [];

  return (
    <section
      className={cx(styles.card, today && styles.today, className)}
      aria-label={`${WEEKDAYS_SHORT[weekdayIndex(date)]} ${date.getDate()}${today ? ', сьогодні' : ''}`}
    >
      <div className={styles.head}>
        <div className={styles.day}>
          <span className={styles.w}>
            {WEEKDAYS_SHORT[weekdayIndex(date)]}
            {today ? ' · сьогодні' : ''}
          </span>
          <span className={styles.n}>{date.getDate()}</span>
        </div>
        <span className={styles.right}>
          {shownBadges.map((e) => (
            <Badge
              key={e.id}
              as="button"
              type="button"
              variant="tint"
              color={badgeColor(e, calendarsById[e.calendar])}
              size="sm"
              title={e.title}
              className={styles.badge}
              onClick={() => onEventClick(e)}
            >
              {badgeLabel(e)}
            </Badge>
          ))}
          {hiddenBadges > 0 ? (
            <Badge
              as={Link}
              to={`/calendar/day?date=${toDateParam(date)}`}
              variant="muted"
              size="sm"
              className={styles.badge}
            >
              + ще {hiddenBadges}
            </Badge>
          ) : null}
          {badges.length === 0 && busy > 0 ? (
            <span className={styles.h}>{formatHours(busy)}</span>
          ) : null}
        </span>
      </div>

      <HourGrid
        day={date}
        startHour={firstHour}
        endHour={lastHour}
        hourHeight={HOUR_H}
        className={styles.grid}
        onSlotClick={onSlotClick}
      >
        {blocks.map((block) => {
          const e = block.event;
          const isForeign = Boolean(e.creator) && e.creator !== currentUserId;
          const author = authorsById && isForeign ? authorsById[e.creator] || null : null;
          const { left, width } = columnBox(block, { gap: COLUMN_GAP });
          return (
            <EventBlock
              key={e.id}
              event={e}
              calendar={calendarsById[e.calendar]}
              variant="week"
              top={spanOffset(block, firstHour, HOUR_H)}
              height={block.size}
              left={left}
              width={width}
              selected={e.id === selectedEventId}
              author={author}
              onClick={onEventClick}
              onToggleComplete={onToggleComplete}
              completable={canComplete ? canComplete(e) : true}
            />
          );
        })}
        {freeSlots.map((s) => {
          const { top, height } = eventToGridPosition(s.start, s.end, {
            gridStartHour: firstHour,
            hourHeight: HOUR_H,
          });
          return (
            <FreeSlot
              key={s.start.toISOString()}
              variant="week"
              start={s.start}
              end={s.end}
              top={top + 2}
              height={Math.min(height - 4, 32)}
              onClick={onSlotClick}
            />
          );
        })}
        {nowMin !== null ? <NowLine top={(nowMin / 60) * HOUR_H} left={-8} right={-8} /> : null}
      </HourGrid>

      <button
        type="button"
        className={cx(styles.add, today && styles.addToday)}
        onClick={() =>
          onSlotClick(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 9))
        }
      >
        + Додати
      </button>
    </section>
  );
}

DayCard.propTypes = {
  date: PropTypes.instanceOf(Date).isRequired,
  events: PropTypes.arrayOf(eventShape).isRequired,
  calendarsById: PropTypes.objectOf(calendarShape).isRequired,
  startHour: PropTypes.number,
  endHour: PropTypes.number,
  selectedEventId: PropTypes.string,
  onEventClick: PropTypes.func.isRequired,
  onSlotClick: PropTypes.func.isRequired,
  onToggleComplete: PropTypes.func,
  canComplete: PropTypes.func,
  showFreeSlots: PropTypes.bool,
  authorsById: PropTypes.objectOf(
    PropTypes.shape({
      initials: PropTypes.string,
      name: PropTypes.string,
      color: PropTypes.string,
    }),
  ),
  currentUserId: PropTypes.string,
  className: PropTypes.string,
};
