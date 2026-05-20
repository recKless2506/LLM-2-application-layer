import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  setApplicationError,
  setSenderAssigned,
  setTranslationUpdate,
} from '../store/translatorSlice.js';

function wsUrl(userName) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  // В dev страница на :5173, сервер на :3000 — прямое подключение (прокси Vite для WS ненадёжен)
  const host = import.meta.env.DEV ? 'localhost:3000' : window.location.host;
  const params = new URLSearchParams({ userName });
  return `${protocol}//${host}/ws?${params}`;
}

export function useWebSocket(enabled) {
  const dispatch = useDispatch();
  const userName = useSelector((s) => s.translator.userName);
  const targetLang = useSelector((s) => s.translator.targetLang);
  const wsRef = useRef(null);
  const pendingRef = useRef(null);
  const pendingTextRef = useRef(null);
  const targetLangRef = useRef(targetLang);
  targetLangRef.current = targetLang;

  const [wsConnected, setWsConnected] = useState(false);
  const sendTranslateRef = useRef(null);

  const sendTranslate = useCallback((text) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        pendingTextRef.current = trimmed;
        if (import.meta.env.DEV) {
          console.warn('[ws] не готов, текст в очереди. readyState=', wsRef.current?.readyState);
        }
        return;
      }

      pendingTextRef.current = null;
      const payload = {
        type: 'translate',
        text: trimmed,
        target_lang: targetLangRef.current,
        source_lang: 'ru',
      };
      wsRef.current.send(JSON.stringify(payload));
      if (import.meta.env.DEV) {
        console.log('[ws] отправлен translate → сервер', payload);
      }
  }, []);

  sendTranslateRef.current = sendTranslate;

  useEffect(() => {
    if (!enabled || !userName) return undefined;

    let cancelled = false;
    const ws = new WebSocket(wsUrl(userName));
    wsRef.current = ws;

    ws.onopen = () => {
      if (!cancelled) {
        setWsConnected(true);
        dispatch(setApplicationError(''));
        if (pendingTextRef.current) {
          sendTranslateRef.current?.(pendingTextRef.current);
        }
      }
    };

    ws.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        dispatch(setApplicationError('Некорректный ответ сервера'));
        return;
      }

      switch (data.type) {
        case 'sender_assigned':
          dispatch(setSenderAssigned(data.sender_id));
          break;
        case 'translation_update':
          dispatch(setTranslationUpdate(data));
          break;
        case 'error':
          dispatch(setApplicationError(data.detail ?? 'Ошибка прикладного уровня'));
          break;
        default:
          break;
      }
    };

    ws.onerror = () => {
      if (!cancelled) {
        dispatch(
          setApplicationError(
            'Ошибка WebSocket. Запущен ли сервер? (npm start в корне проекта)',
          ),
        );
      }
    };

    ws.onclose = (event) => {
      wsRef.current = null;
      setWsConnected(false);
      if (!cancelled && event.code !== 1000) {
        dispatch(
          setApplicationError(
            'WebSocket закрыт. Проверьте: npm start и http://localhost:5173',
          ),
        );
      }
    };

    return () => {
      cancelled = true;
      ws.close(1000);
      wsRef.current = null;
    };
  }, [enabled, userName, dispatch]);

  const scheduleTranslate = useCallback(
    (text) => {
      if (pendingRef.current) clearTimeout(pendingRef.current);
      pendingRef.current = setTimeout(() => {
        sendTranslate(text);
        pendingRef.current = null;
      }, 600);
    },
    [sendTranslate],
  );

  useEffect(
    () => () => {
      if (pendingRef.current) clearTimeout(pendingRef.current);
    },
    [],
  );

  return { scheduleTranslate, sendTranslate, wsConnected };
}
