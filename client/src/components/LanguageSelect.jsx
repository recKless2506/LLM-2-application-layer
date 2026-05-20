import { useEffect, useRef, useState } from 'react';
import { languageLabel } from '../constants/languages.js';

export default function LanguageSelect({
  value,
  options,
  onChange,
  placeholder = 'Язык',
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const onDocClick = (e) => {
      if (!rootRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };

    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const label = value ? languageLabel(value) : placeholder;

  const pick = (code) => {
    onChange(code);
    setOpen(false);
  };

  return (
    <div className="lang-select" ref={rootRef}>
      <span className="lang-select__label">{label}</span>
      <button
        type="button"
        className="lang-select__chevron-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Выбрать язык перевода"
        aria-expanded={open}
        aria-haspopup="listbox"
        title="Выбрать язык"
      >
        ▾
      </button>

      {open && (
        <ul className="lang-select__menu" role="listbox" aria-label="Язык перевода">
          {options.map((lang) => (
            <li key={lang.code} role="option" aria-selected={lang.code === value}>
              <button
                type="button"
                className={`lang-select__option${lang.code === value ? ' lang-select__option--active' : ''}`}
                onClick={() => pick(lang.code)}
              >
                {lang.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
