import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import useViewDate from '../hooks/useViewDate';
import useAuth from '../hooks/useAuth';
import useEvents from '../hooks/useEvents';
import useCalendars from '../hooks/useCalendars';
import useModals from '../hooks/useModals';
import usePeople from '../hooks/usePeople';
import { addMinutes, groupEventsByDay, nextUpcoming, weekSummary } from '../utils/eventStats';
import { formatRelative, getViewRange, getWeekDays, formatHours } from '../utils/dates';
import { weekHourRange } from '../utils/dayLayout';
import { pluralEvents } from '../utils/text';
import Badge from '../components/ui/Badge';
import Chip from '../components/ui/Chip';
import HourRuler from '../components/calendar/HourRuler';
import DayCard from '../components/calendar/DayCard';
import { WEEK_GRID } from '../components/calendar/gridMetrics';
import { canModifyEvent } from '../modals/eventFormUtils';
import styles from './WeekPage.module.css';

export default function WeekPage() {
  const { date } = useViewDate();
  const { user } = useAuth();
  const people = usePeople();
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const weekStartsOn = user?.weekStartsOn ?? 1;
  const days = useMemo(() => getWeekDays(date, weekStartsOn), [date, weekStartsOn]);
  const { from, to } = useMemo(
    () => getViewRange('week', date, weekStartsOn),
    [date, weekStartsOn],
  );
  const { events, toggleCompleted } = useEvents({ from, to, q });
  const { calendars, byId, toggleVisibility } = useCalendars();
  const { openDetails, openQuickCreate, detailsEventId } = useModals();

  const byDay = useMemo(() => groupEventsByDay(events), [events]);
  const hours = useMemo(() => weekHourRange(byDay, days, WEEK_GRID), [byDay, days]);
  const summary = useMemo(() => weekSummary(events, { from, to }), [events, from, to]);
  const next = useMemo(() => nextUpcoming(events), [events]);
  const todayCount = summary.todayEvents;

  const canComplete = (e) => canModifyEvent(e, byId[e.calendar], user?.id);
  const onSlotClick = (start) =>
    openQuickCreate({
      date: start,
      startAt: start,
      endAt: addMinutes(start, user?.defaultArrangementDuration ?? 60),
    });

  return (
    <>
      <div className={styles.summary}>
        <Badge variant="dark" size="lg" dot="accent">
          Сьогодні {pluralEvents(todayCount)}
          {next ? ` · наступна ${formatRelative(next.startAt)}` : ''}
        </Badge>
        <Badge variant="white" size="lg">
          Задачі&nbsp;
          <b>
            {summary.tasksDone} з {summary.tasksTotal}
          </b>
        </Badge>
        <Badge variant="white" size="lg">
          {formatHours(summary.busyMinutes)} зайнято
        </Badge>
        <span className={styles.spacer} />
        <span className={styles.filterLabel}>Календарі:</span>
        {calendars.map((c) => (
          <Chip
            key={c.id}
            label={c.id === 'holidays' ? 'Свята' : c.name}
            checked={!c.isHidden}
            onChange={() => toggleVisibility(c.id)}
            disabled={c.isMain}
            color={c.color}
          />
        ))}
      </div>

      <div className={styles.days}>
        <HourRuler
          startHour={hours.startHour}
          endHour={hours.endHour}
          hourHeight={WEEK_GRID.hourSize}
          width={44}
          fontSize={10}
          topOffset={70}
        />
        {days.map((d) => (
          <DayCard
            key={d.toISOString()}
            date={d}
            events={byDay.get(d.toDateString()) || []}
            calendarsById={byId}
            startHour={hours.startHour}
            endHour={hours.endHour}
            selectedEventId={detailsEventId}
            onEventClick={(e) => openDetails(e.id)}
            onSlotClick={onSlotClick}
            onToggleComplete={(e) => toggleCompleted(e.id)}
            canComplete={canComplete}
            authorsById={people}
            currentUserId={user?.id}
          />
        ))}
      </div>
    </>
  );
}
