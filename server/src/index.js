import cors from 'cors';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { callTransportInput } from './transport.js';
import {
  attachSocket,
  cleanupSocket,
  findSocket,
  getState,
  registerSender,
} from './sessions.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @param {string} userName */
function senderIdFromLogin(userName) {
  const id = userName.trim() || 'Пользователь';
  return id.slice(0, 64);
}
const PORT = Number(process.env.PORT ?? 3000);
const MAX_TEXT_LENGTH = 500;

const app = express();
app.use(cors());
app.use(express.json());

function sendJson(ws, payload) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function isReceiveRequest(body) {
  return (
    body &&
    typeof body.sender_id === 'string' &&
    typeof body.payload === 'string' &&
    typeof body.error === 'boolean' &&
    typeof body.timestamp === 'number'
  );
}

app.post('/receive', (req, res) => {
  const body = req.body;

  if (!isReceiveRequest(body)) {
    return res.status(422).json({
      detail: [
        {
          loc: ['body'],
          msg: 'Некорректное тело ReceiveRequest',
          type: 'value_error',
        },
      ],
    });
  }

  console.log(
    `[receive] sender_id=${body.sender_id} error=${body.error} len=${body.payload?.length ?? 0}`,
  );

  const ws = findSocket(body.sender_id);
  if (!ws) {
    console.warn(`[receive] нет WebSocket для sender_id=${body.sender_id}`);
    return res.status(404).json({
      detail: 'WebSocket-соединение для sender_id не найдено',
    });
  }

  const state = getState(ws);
  if (!state || state.activeSenderId !== body.sender_id) {
    return res.status(202).json({
      status: 'ignored',
      sender_id: body.sender_id,
    });
  }

  sendJson(ws, {
    type: 'translation_update',
    sender_id: body.sender_id,
    assumed_source_lang: body.assumed_source_lang,
    payload: body.payload,
    error: body.error,
    timestamp: body.timestamp,
  });

  return res.status(202).json({
    status: 'delivered',
    sender_id: body.sender_id,
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);
  const userName = url.searchParams.get('userName')?.trim() || 'Пользователь';
  attachSocket(ws, userName);
  console.log(`[ws] подключён userName=${userName}`);

  ws.on('message', async (raw) => {
    console.log(`[ws] сообщение: ${String(raw).slice(0, 120)}`);
    let message;
    try {
      message = JSON.parse(String(raw));
    } catch {
      sendJson(ws, {
        type: 'error',
        detail: 'Некорректный формат сообщения',
      });
      return;
    }

    if (message?.type !== 'translate') {
      sendJson(ws, {
        type: 'error',
        detail: 'Ожидается сообщение type=translate',
      });
      return;
    }

    const { target_lang, text, source_lang } = message;

    if (typeof target_lang !== 'string' || !target_lang.trim()) {
      sendJson(ws, { type: 'error', detail: 'Не указан целевой язык' });
      return;
    }

    if (typeof text !== 'string' || !text.trim()) {
      return;
    }

    if (text.length > MAX_TEXT_LENGTH) {
      sendJson(ws, {
        type: 'error',
        detail: `Исходный текст не может превышать ${MAX_TEXT_LENGTH} символов`,
      });
      return;
    }

    const state = getState(ws);
    const senderId = senderIdFromLogin(state?.userName ?? 'Пользователь');
    registerSender(ws, senderId);

    sendJson(ws, { type: 'sender_assigned', sender_id: senderId });
    console.log(`[translate] → транспорт sender_id=${senderId} target=${target_lang.trim()}`);

    try {
      await callTransportInput({
        sender_id: senderId,
        target_lang: target_lang.trim(),
        text: text.trim(),
        source_lang: source_lang ?? null,
      });
      console.log(`[translate] транспорт принял sender_id=${senderId}`);
    } catch (err) {
      console.error(`[translate] ошибка транспорта:`, err.message);
      sendJson(ws, {
        type: 'error',
        detail:
          err instanceof Error
            ? err.message
            : 'Не удалось отправить запрос на транспортный уровень',
      });
    }
  });

  ws.on('close', () => cleanupSocket(ws));
});

const clientDist = path.join(__dirname, '../../client/dist');
const clientIndex = path.join(clientDist, 'index.html');
if (fs.existsSync(clientIndex)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(clientIndex);
  });
}

const HOST = process.env.HOST ?? '0.0.0.0';

server.listen(PORT, HOST, () => {
  const transportUrl = process.env.TRANSPORT_URL ?? 'http://127.0.0.1:8090';
  console.log(`Прикладной уровень: http://${HOST}:${PORT}`);
  console.log(`Транспорт (Input): ${transportUrl}/input`);
  console.log(`Receive для друзей: http://10.105.237.193:${PORT}/receive`);
});
