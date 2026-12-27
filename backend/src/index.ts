// CardVault API — Cloudflare Worker
//
// POST /identificar  { image: <base64 JPEG>, lang?: 'en'|'pt'|'ja' }
//   1. LLM com visão (via OpenRouter) só EXTRAI campos visíveis da foto, em JSON estrito.
//   2. Os campos são conferidos no catálogo do TCGdex (fonte da verdade).
//   3. Se sobrar empate entre versões, a LLM compara a foto com as imagens oficiais dos candidatos.
// A LLM nunca define preço nem "inventa" a carta: o resultado sempre vem do catálogo.

export interface Env {
  OPENROUTER_API_KEY: string;
  OPENROUTER_MODEL: string;
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const TCGDEX = 'https://api.tcgdex.net/v2';

type Lang = 'en' | 'pt' | 'ja';

type Fields = {
  game: 'pokemon' | 'magic' | 'yugioh' | 'onepiece' | 'other';
  name: string;
  card_number: string | null;
  set_total: string | null;
  set_code: string | null;
  language: string | null;
  is_holo: boolean;
  confidence: number;
};

type Candidate = {
  id: string;
  name: string;
  localId: string;
  setId: string;
  setName: string;
  image?: string;
  rarity?: string;
  score: number;
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method === 'GET' && url.pathname === '/health') return json({ ok: true, model: env.OPENROUTER_MODEL });

    if (req.method === 'POST' && url.pathname === '/identificar') {
      try {
        const body = (await req.json()) as { image?: string; lang?: Lang };
        if (!body.image || body.image.length < 1000) return json({ error: 'image (base64) obrigatório' }, 400);
        if (body.image.length > 8_000_000) return json({ error: 'imagem grande demais' }, 413);

        const fields = await extractFields(env, body.image);
        let candidates = fields.game === 'pokemon' ? await matchPokemon(fields, body.lang ?? 'en') : [];

        // Desempate visual: vários candidatos com a mesma pontuação máxima.
        const best = candidates[0]?.score ?? 0;
        const tied = candidates.filter((c) => c.score === best && c.image);
        if (tied.length > 1) {
          const pick = await visualTiebreak(env, body.image, tied.slice(0, 4));
          if (pick) candidates = [pick, ...candidates.filter((c) => c.id !== pick.id)];
        }

        return json({ fields, candidates: candidates.slice(0, 3) });
      } catch (e) {
        return json({ error: String((e as Error).message ?? e) }, 500);
      }
    }

    return json({ error: 'não encontrado' }, 404);
  },
};

// ---------- 1. Extração com LLM (OpenRouter) ----------

const FIELDS_SCHEMA = {
  type: 'object',
  properties: {
    game: { type: 'string', enum: ['pokemon', 'magic', 'yugioh', 'onepiece', 'other'] },
    name: { type: 'string', description: 'Card name exactly as printed, in its printed language' },
    card_number: { type: ['string', 'null'], description: 'Collector number left of the slash, e.g. "125" from "125/198"; null if not readable' },
    set_total: { type: ['string', 'null'], description: 'Number right of the slash, e.g. "198"; null if absent' },
    set_code: { type: ['string', 'null'], description: 'Printed set code if visible (e.g. "SV3", "OP05"); null otherwise' },
    language: { type: ['string', 'null'], description: 'ISO 639-1 code of the card text language, e.g. "en", "ja", "pt"' },
    is_holo: { type: 'boolean' },
    confidence: { type: 'number', description: '0 to 1, how sure you are of name and number' },
  },
  required: ['game', 'name', 'card_number', 'set_total', 'set_code', 'language', 'is_holo', 'confidence'],
  additionalProperties: false,
};

async function openrouter(env: Env, payload: Record<string, unknown>) {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      // Opcionais: identificam o app no painel da OpenRouter.
      'HTTP-Referer': 'https://cardvault.app',
      'X-Title': 'CardVault',
    },
    body: JSON.stringify({ model: env.OPENROUTER_MODEL, temperature: 0, ...payload }),
  });
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenRouter: resposta vazia');
  return content;
}

async function extractFields(env: Env, base64: string): Promise<Fields> {
  const content = await openrouter(env, {
    // Só roteia para provedores que suportam response_format.
    provider: { require_parameters: true },
    response_format: { type: 'json_schema', json_schema: { name: 'card_fields', strict: true, schema: FIELDS_SCHEMA } },
    messages: [
      {
        role: 'system',
        content:
          'You read trading card photos. Report ONLY what is printed and visible on the card. ' +
          'Never guess a set or number you cannot read: use null instead. Do not identify the card from memory.',
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Extract the fields of this trading card.' },
          { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
        ],
      },
    ],
  });
  return JSON.parse(content) as Fields;
}

// ---------- 2. Conferência no catálogo (TCGdex) ----------

async function tcgdex<T>(path: string): Promise<T | null> {
  const res = await fetch(`${TCGDEX}${path}`, { cf: { cacheTtl: 86400, cacheEverything: true } } as RequestInit);
  if (!res.ok) return null;
  return (await res.json()) as T;
}

const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase().replace(/^0+(?=\w)/, '');

async function matchPokemon(f: Fields, appLang: Lang): Promise<Candidate[]> {
  if (!f.name) return [];
  const printed = f.language === 'ja' || f.language === 'pt' || f.language === 'en' ? (f.language as Lang) : null;
  const langs = [...new Set([printed, appLang, 'en'].filter(Boolean))] as Lang[];

  for (const lang of langs) {
    const brief = await tcgdex<{ id: string; localId: string; name: string; image?: string }[]>(
      `/${lang}/cards?name=${encodeURIComponent(f.name)}`
    );
    if (!brief?.length) continue;

    // Prioriza quem tem o mesmo número; se nenhum bater, mantém todos com pontuação menor.
    const byNumber = f.card_number ? brief.filter((c) => norm(c.localId) === norm(f.card_number)) : [];
    const pool = (byNumber.length ? byNumber : brief).slice(0, 8);

    const detailed = await Promise.all(
      pool.map(async (c) => {
        const d = await tcgdex<{
          id: string; localId: string; name: string; image?: string; rarity?: string;
          set: { id: string; name: string; cardCount?: { official?: number; total?: number } };
        }>(`/${lang}/cards/${encodeURIComponent(c.id)}`);
        if (!d) return null;
        let score = 0;
        if (f.card_number && norm(d.localId) === norm(f.card_number)) score += 2;
        if (f.set_total && Number(f.set_total) === d.set.cardCount?.official) score += 2;
        if (f.set_code && d.set.id.toLowerCase().includes(f.set_code.toLowerCase())) score += 1;
        if (d.name.toLowerCase() === f.name.toLowerCase()) score += 1;
        const cand: Candidate = {
          id: d.id, name: d.name, localId: d.localId, setId: d.set.id, setName: d.set.name,
          image: d.image, rarity: d.rarity, score,
        };
        return cand;
      })
    );
    const list = detailed.filter((x): x is Candidate => x !== null).sort((a, b) => b.score - a.score);
    if (list.length) return list;
  }
  return [];
}

// ---------- 3. Desempate visual ----------

async function visualTiebreak(env: Env, base64: string, options: Candidate[]): Promise<Candidate | null> {
  const schema = {
    type: 'object',
    properties: { index: { type: ['integer', 'null'], description: '0-based index of the matching reference, or null' } },
    required: ['index'],
    additionalProperties: false,
  };
  try {
    const content = await openrouter(env, {
      provider: { require_parameters: true },
      response_format: { type: 'json_schema', json_schema: { name: 'pick', strict: true, schema } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: `The first image is a photo of a card. The next ${options.length} images are official references, in order (index 0 to ${options.length - 1}). Which reference shows the same printing (same artwork and layout)? Answer null if none.` },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } },
            ...options.map((o) => ({ type: 'image_url', image_url: { url: `${o.image}/low.png` } })),
          ],
        },
      ],
    });
    const { index } = JSON.parse(content) as { index: number | null };
    return index !== null && index >= 0 && index < options.length ? options[index] : null;
  } catch {
    return null; // o desempate é um extra; se falhar, o app mostra as opções para o usuário escolher.
  }
}
