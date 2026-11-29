import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import cx from '../../utils/cx';
import { resolveEventColors } from '../../utils/colors';
import { calendarShape, eventShape } from '../../utils/propTypes';
import { searchOptionId, searchOverflowLabel, searchResultWhen } from '../../utils/search';
import Icon from '../ui/Icon';
import styles from './SearchResults.module.css';

const VIEWPORT_MARGIN = 16;
const TYPE_ICONS = { arrangement: 'calendar', reminder: 'bell', holiday: 'globe' };

function iconFor(event) {
  if (event.type === 'task') return event.isCompleted ? 'check-square' : 'square';
  return TYPE_ICONS[event.type] || 'calendar';
}

function SearchOption({
  id,
  event,
  calendar = null,
  timeFormat = '24h',
  isActive,
  onSelect,
  onActivate,
}) {
  const colors = resolveEventColors(event, calendar);
  const meta = [searchResultWhen(event, { timeFormat }), calendar?.name]
    .filter(Boolean)
    .join(' · ');

  return (
    <button
      type="button"
      id={id}
      role="option"
      aria-selected={isActive}
      tabIndex={-1}
      className={cx(styles.option, isActive && styles.optionActive)}
      onClick={onSelect}
      onMouseEnter={onActivate}
    >
      <span className={styles.mark} style={{ background: colors.tint, color: colors.text }}>
        <Icon name={iconFor(event)} size={14} />
      </span>
      <span className={styles.text}>
        <span className={cx(styles.title, event.isCompleted && styles.titleDone)}>
          {event.title}
        </span>
        <span className={styles.meta}>{meta}</span>
      </span>
    </button>
  );
}

SearchOption.propTypes = {
  id: PropTypes.string.isRequired,
  event: eventShape.isRequired,
  calendar: calendarShape,
  timeFormat: PropTypes.oneOf(['24h', '12h']),
  isActive: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
  onActivate: PropTypes.func.isRequired,
};

export default function SearchResults({
  listId,
  results,
  total,
  activeIndex,
  calendarsById,
  timeFormat = '24h',
  onSelect,
  onActivate,
}) {
  const popoverRef = useRef(null);
  const [alignsStart, setAlignsStart] = useState(false);
  const overflow = total - results.length;

  useLayoutEffect(() => {
    const popover = popoverRef.current;
    const anchor = popover.offsetParent;
    if (!anchor) return;
    const { right } = anchor.getBoundingClientRect();
    setAlignsStart(right - popover.offsetWidth < VIEWPORT_MARGIN);
  }, []);

  useEffect(() => {
    const option = document.getElementById(searchOptionId(listId, activeIndex));
    option?.scrollIntoView({ block: 'nearest' });
  }, [listId, activeIndex]);

  return (
    <div
      ref={popoverRef}
      role="presentation"
      className={cx(styles.popover, alignsStart && styles.alignStart)}
      onMouseDown={(e) => e.preventDefault()}
    >
      {results.length ? (
        <div id={listId} role="listbox" aria-label="Результати пошуку" className={styles.list}>
          {results.map((event, index) => (
            <SearchOption
              key={event.id}
              id={searchOptionId(listId, index)}
              event={event}
              calendar={calendarsById[event.calendar]}
              timeFormat={timeFormat}
              isActive={index === activeIndex}
              onSelect={() => onSelect(event)}
              onActivate={() => onActivate(index)}
            />
          ))}
        </div>
      ) : (
        <p role="status" className={styles.empty}>
          Нічого не знайдено
        </p>
      )}
      {overflow > 0 ? <p className={styles.more}>{searchOverflowLabel(overflow)}</p> : null}
    </div>
  );
}

SearchResults.propTypes = {
  listId: PropTypes.string.isRequired,
  results: PropTypes.arrayOf(eventShape).isRequired,
  total: PropTypes.number.isRequired,
  activeIndex: PropTypes.number.isRequired,
  calendarsById: PropTypes.objectOf(calendarShape).isRequired,
  timeFormat: PropTypes.oneOf(['24h', '12h']),
  onSelect: PropTypes.func.isRequired,
  onActivate: PropTypes.func.isRequired,
};
