import { useEffect } from 'react';
import useModals from './useModals';

const CREATE_KEY = 'KeyN';
const TYPING_TARGETS = 'input, textarea, select, [contenteditable="true"]';
const OPEN_DIALOG = '[role="dialog"]';

const isTyping = (target) => target instanceof Element && Boolean(target.closest(TYPING_TARGETS));

const hasModifier = (event) => event.metaKey || event.ctrlKey || event.altKey;

export default function useCreateShortcut() {
  const { openQuickCreate } = useModals();

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.code !== CREATE_KEY || event.repeat || hasModifier(event)) return;
      if (isTyping(event.target) || document.querySelector(OPEN_DIALOG)) return;

      event.preventDefault();
      openQuickCreate();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openQuickCreate]);
}
