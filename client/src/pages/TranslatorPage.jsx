import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import LanguageSelect from '../components/LanguageSelect.jsx';
import StaticLanguageLabel from '../components/StaticLanguageLabel.jsx';
import { LANGUAGES } from '../constants/languages.js';
import { useWebSocket } from '../hooks/useWebSocket.js';
import {
  clearSourceText,
  clearTranslatedText,
  resetSession,
  setSourceText,
  setTargetLang,
} from '../store/translatorSlice.js';

const SOURCE_LANG = 'ru';
const TARGET_LANGUAGES = LANGUAGES.filter((l) => l.code !== SOURCE_LANG);

export default function TranslatorPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    userName,
    targetLang,
    sourceText,
    translatedText,
    isTranslating,
    hasError,
    errorMessage,
  } = useSelector((s) => s.translator);

  const { scheduleTranslate, wsConnected } = useWebSocket(Boolean(userName));

  useEffect(() => {
    if (!userName) navigate('/', { replace: true });
  }, [userName, navigate]);

  useEffect(() => {
    if (sourceText.trim()) scheduleTranslate(sourceText);
  }, [targetLang]);

  const handleSourceChange = (value) => {
    dispatch(setSourceText(value));
    if (value.trim()) {
      scheduleTranslate(value);
    }
  };

  const handleLogout = () => {
    dispatch(resetSession());
    navigate('/');
  };

  if (!userName) return null;

  return (
    <div className="page page--translator">
      <header className="translator-header">
        <button type="button" className="btn btn--ghost btn--logout" onClick={handleLogout}>
          Выйти
        </button>
        <h1 className="title">LLM TRANSLATOR</h1>
        <span className={`user-badge ${wsConnected ? 'user-badge--online' : 'user-badge--offline'}`}>
          {userName}
          {wsConnected ? ' · онлайн' : ' · нет связи'}
        </span>
      </header>

      <main className="translator-main">
        <div className="translator-workspace">
          <div className="translator-workspace__lang translator-workspace__lang--source">
            <StaticLanguageLabel label="Русский" />
          </div>
          <div className="translator-workspace__lang translator-workspace__lang--target">
            <LanguageSelect
              value={targetLang}
              options={TARGET_LANGUAGES}
              placeholder="Язык 2"
              onChange={(code) => dispatch(setTargetLang(code))}
            />
          </div>

          <section className="panel translator-workspace__panel--source">
            <textarea
              className="panel__textarea"
              placeholder="Введите текст"
              value={sourceText}
              maxLength={500}
              onChange={(e) => handleSourceChange(e.target.value)}
            />
            <div className="panel__footer">
              <span className="char-count">{sourceText.length}/500</span>
              <button
                type="button"
                className="btn btn--text"
                onClick={() => dispatch(clearSourceText())}
              >
                Очистить
              </button>
            </div>
          </section>

          <section className="panel panel--output translator-workspace__panel--target">
            <div className="panel__output">
              {hasError ? (
                <div className="error-block" role="alert">
                  <span className="error-icon" aria-hidden>
                    ⚠
                  </span>
                  <p>{errorMessage}</p>
                </div>
              ) : (
                <p className="translation-text">
                  {translatedText || (isTranslating ? 'Перевод…' : 'Текст')}
                </p>
              )}
            </div>
            <div className="panel__footer">
              <button
                type="button"
                className="btn btn--text"
                onClick={() => dispatch(clearTranslatedText())}
              >
                Очистить перевод
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
