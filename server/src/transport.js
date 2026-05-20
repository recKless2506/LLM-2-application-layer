const TRANSPORT_URL = process.env.TRANSPORT_URL ?? 'http://127.0.0.1:8090';

/**
 * @param {{ sender_id: string, target_lang: string, text: string, source_lang?: string | null }} body
 */
export async function callTransportInput(body) {
  const response = await fetch(`${TRANSPORT_URL}/input`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Транспортный уровень ответил ${response.status}${detail ? `: ${detail}` : ''}`,
    );
  }

  return response.json();
}
