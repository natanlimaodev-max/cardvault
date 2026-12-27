// Chamada ao backend (Cloudflare Worker) que usa a LLM via OpenRouter.
import type { Lang } from './tcgdex';

export const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export type Candidate = {
  id: string;
  name: string;
  localId: string;
  setId: string;
  setName: string;
  image?: string;
  rarity?: string;
  score: number;
};

export type IdentifyResult = {
  fields: {
    game: string;
    name: string;
    card_number: string | null;
    set_total: string | null;
    set_code: string | null;
    language: string | null;
    is_holo: boolean;
    confidence: number;
  };
  candidates: Candidate[];
};

export async function identifyCard(base64Jpeg: string, lang: Lang): Promise<IdentifyResult> {
  if (!API_URL) throw new Error('Configure EXPO_PUBLIC_API_URL no arquivo .env');
  const res = await fetch(`${API_URL}/identificar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: base64Jpeg, lang }),
  });
  if (!res.ok) throw new Error(`Falha ao identificar (${res.status}): ${await res.text()}`);
  return (await res.json()) as IdentifyResult;
}
