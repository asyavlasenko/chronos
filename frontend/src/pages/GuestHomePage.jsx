import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { addDays, formatWeekRange, getIsoWeek, getWeekDays } from '../utils/dates';
import { WEEK_GRID } from '../components/calendar/gridMetrics';
import DayCard from '../components/calendar/DayCard';
import HourRuler from '../components/calendar/HourRuler';
import Badge from '../components/ui/Badge';
import Icon from '../components/ui/Icon';
import IconButton from '../components/ui/IconButton';
import PillButton from '../components/ui/PillButton';
import styles from './GuestHomePage.module.css';

const WEEK_DAYS = 7;
const START_HOUR = 8;
const END_HOUR = 20;
const NO_EVENTS = [];
const NO_CALENDARS = {};

const ignore = () => {};

export default function GuestHomePage() {
  const navigate = useNavigate();
  const [date, setDate] = useState(() => new Date());
  const days = useMemo(() => getWeekDays(date), [date]);

  const shiftWeek = (direction) => setDate((current) => addDays(current, direction * WEEK_DAYS));
  const askToRegister = () => navigate('/register');

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoMark}>
            <Icon name="logo" size={16} strokeWidth={2.4} />
          </span>
          <span className={styles.logoText}>Chronos</span>
        </Link>
        <span className={styles.spacer} />
        <PillButton variant="secondary" to="/login">
          Увійти
        </PillButton>
        <PillButton to="/register">Зареєструватися</PillButton>
      </header>

      <main className={styles.main}>
        <div className={styles.toolbar}>
          <IconButton
            icon="chevron-left"
            label="Попередній тиждень"
            onClick={() => shiftWeek(-1)}
          />
          <h1 className={styles.title}>
            {formatWeekRange(date)}
            <span className={styles.titleMuted}> · тиждень {getIsoWeek(date)}</span>
          </h1>
          <IconButton icon="chevron-right" label="Наступний тиждень" onClick={() => shiftWeek(1)} />
          <PillButton variant="white" size="sm" onClick={() => setDate(new Date())}>
            Сьогодні
          </PillButton>
          <span className={styles.spacer} />
          <Badge variant="white" size="lg">
            Календар поки порожній: увійди або зареєструйся, щоб додавати події
          </Badge>
        </div>

        <div className={styles.days}>
          <HourRuler
            startHour={START_HOUR}
            endHour={END_HOUR}
            hourHeight={WEEK_GRID.hourSize}
            width={44}
            fontSize={10}
            topOffset={70}
          />
          {days.map((day) => (
            <DayCard
              key={day.toISOString()}
              date={day}
              events={NO_EVENTS}
              calendarsById={NO_CALENDARS}
              startHour={START_HOUR}
              endHour={END_HOUR}
              onEventClick={ignore}
              onSlotClick={askToRegister}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
