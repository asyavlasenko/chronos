import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import cx from '../../utils/cx';
import {
  SEARCH_MAX_ROWS,
  SEARCH_MIN_LENGTH,
  isUndated,
  rankSearchResults,
  searchOptionId,
  searchResultPath,
} from '../../utils/search';
import { initials } from '../../utils/text';
import useAuth from '../../hooks/useAuth';
import useCalendars from '../../hooks/useCalendars';
import useEvents from '../../hooks/useEvents';
import useModals from '../../hooks/useModals';
import Icon from '../ui/Icon';
import PillButton from '../ui/PillButton';
import SearchResults from './SearchResults';
import styles from './AppHeader.module.css';

const SEARCH_LIST_ID = 'header-search-results';

const NAV = [
  { to: '/', label: 'Огляд', end: true },
  { to: '/calendar', label: 'Календар' },
  { to: '/tasks', label: 'Задачі' },
  { to: '/calendars', label: 'Календарі' },
];

export default function AppHeader() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { byId } = useCalendars();
  const { openDetails } = useModals();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [mobileSearch, setMobileSearch] = useState(false);
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchRef = useRef(null);
  const inputRef = useRef(null);

  const isTasks = location.pathname.startsWith('/tasks');
  const isCalendar = location.pathname.startsWith('/calendar/');
  const searchLabel = isTasks ? 'Пошук задач' : 'Пошук подій';

  const term = query.trim();
  const canSearch = term.length >= SEARCH_MIN_LENGTH;
  const { events: matches, isLoading } = useEvents({
    q: canSearch ? term : '',
    includeFloating: true,
  });
  const ranked = useMemo(() => (canSearch ? rankSearchResults(matches) : []), [canSearch, matches]);
  const results = useMemo(() => ranked.slice(0, SEARCH_MAX_ROWS), [ranked]);
  const showResults = isResultsOpen && canSearch && !isLoading;
  const highlighted = Math.min(activeIndex, results.length - 1);
  const hasOptions = showResults && results.length > 0;

  useEffect(() => {
    if (!showResults) return undefined;
    const closeOnOutsidePress = (e) => {
      if (!searchRef.current?.contains(e.target)) setIsResultsOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePress);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress);
  }, [showResults]);

  useEffect(() => {
    if (mobileSearch) inputRef.current?.focus();
  }, [mobileSearch]);

  const openResult = (event) => {
    setIsResultsOpen(false);
    setMobileSearch(false);
    if (isUndated(event)) openDetails(event.id);
    else navigate(searchResultPath(event));
  };

  const applyPageFilter = () => {
    if (!isCalendar && !isTasks) return;
    setSearchParams((prev) => {
      const sp = new URLSearchParams(prev);
      if (term) sp.set('q', term);
      else sp.delete('q');
      return sp;
    });
  };

  const submit = (e) => {
    e.preventDefault();
    if (!showResults) applyPageFilter();
    else if (results[highlighted]) openResult(results[highlighted]);
  };

  const changeQuery = (e) => {
    setQuery(e.target.value);
    setActiveIndex(0);
    setIsResultsOpen(true);
  };

  const moveHighlight = (step) => {
    if (!showResults) setIsResultsOpen(true);
    else if (results.length) setActiveIndex((highlighted + step + results.length) % results.length);
  };

  const onSearchKeyDown = (e) => {
    if (e.key === 'Escape' && showResults) {
      e.preventDefault();
      setIsResultsOpen(false);
    } else if (canSearch && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      moveHighlight(e.key === 'ArrowDown' ? 1 : -1);
    }
  };

  const closeOnFocusLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setIsResultsOpen(false);
  };

  const toggleMobileSearch = () => {
    setIsResultsOpen(false);
    setMobileSearch((isOpen) => !isOpen);
  };

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.logo} aria-label="Chronos">
        <span className={styles.logoMark}>
          <Icon name="logo" size={15} strokeWidth={2.4} />
        </span>
        <span className={styles.logoText}>Chronos</span>
      </Link>

      <nav className={styles.nav} aria-label="Розділи">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cx(styles.navLink, isActive && styles.navActive)}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <span className={styles.spacer} />

      <form
        ref={searchRef}
        className={cx(styles.search, mobileSearch && styles.searchOpen)}
        role="search"
        onSubmit={submit}
        onBlur={closeOnFocusLeave}
      >
        <Icon name="search" size={14} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={changeQuery}
          onKeyDown={onSearchKeyDown}
          onClick={() => setIsResultsOpen(true)}
          placeholder={searchLabel}
          aria-label={searchLabel}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={hasOptions}
          aria-controls={hasOptions ? SEARCH_LIST_ID : undefined}
          aria-activedescendant={
            hasOptions ? searchOptionId(SEARCH_LIST_ID, highlighted) : undefined
          }
          className={styles.searchInput}
        />
        {showResults ? (
          <SearchResults
            listId={SEARCH_LIST_ID}
            results={results}
            total={ranked.length}
            activeIndex={highlighted}
            calendarsById={byId}
            timeFormat={user?.timeFormat}
            onSelect={openResult}
            onActivate={setActiveIndex}
          />
        ) : null}
      </form>

      <button
        type="button"
        className={styles.mobileSearchBtn}
        aria-label="Пошук"
        aria-expanded={mobileSearch}
        onClick={toggleMobileSearch}
      >
        <Icon name="search" size={16} />
      </button>

      <PillButton
        to="/events/new"
        icon="plus"
        className={styles.create}
        title="Швидке створення: клавіша N"
      >
        Створити
      </PillButton>

      <Link to="/profile" aria-label="Профіль" className={styles.avatar}>
        {user?.avatarUrl ? (
          <img className={styles.avatarImage} src={user.avatarUrl} alt="" />
        ) : (
          <>
            <Icon name="user" size={16} className={styles.avatarIcon} />
            <span className={styles.avatarInitials}>{initials(user?.name || '')}</span>
          </>
        )}
      </Link>
    </header>
  );
}
