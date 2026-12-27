// Cliente da API pública do TCGdex (Pokémon TCG) — grátis, sem chave.
// Docs: https://tcgdex.dev/rest
// Imagens: https://tcgdex.dev/assets  →  <image>/{low|high}.{webp|png|jpg}

const BASE = 'https://api.tcgdex.net/v2';

export type Lang = 'en' | 'pt' | 'ja';

export type SetBrief = {
  id: string;
  name: string;
  logo?: string;
  symbol?: string;
  cardCount: { total: number; official: number };
};

export type CardBrief = {
  id: string;
  localId: string;
  name: string;
  image?: string;
};

export type SetDetail = SetBrief & {
  releaseDate?: string;
  serie?: { id: string; name: string };
  cards: CardBrief[];
};

export type CardDetail = CardBrief & {
  rarity?: string;
  category?: string;
  illustrator?: string;
  hp?: number;
  types?: string[];
  set: { id: string; name: string; cardCount?: { total?: number; official?: number } };
  variants?: Record<string, boolean>;
  // O formato de preços pode mudar; lido de forma defensiva em `indicativePrice`.
  pricing?: any;
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`TCGdex ${res.status} em ${path}`);
  return (await res.json()) as T;
}

export const tcgdex = {
  sets: (lang: Lang) => get<SetBrief[]>(`/${lang}/sets`),
  set: (lang: Lang, id: string) => get<SetDetail>(`/${lang}/sets/${encodeURIComponent(id)}`),
  card: (lang: Lang, id: string) => get<CardDetail>(`/${lang}/cards/${encodeURIComponent(id)}`),
  search: (lang: Lang, name: string) =>
    get<CardBrief[]>(`/${lang}/cards?name=${encodeURIComponent(name)}`),
};

/** URL da imagem oficial da carta. `low` para grades, `high` para o detalhe. */
export function cardImage(image: string | undefined, quality: 'low' | 'high' = 'low') {
  return image ? `${image}/${quality}.webp` : undefined;
}

export function setLogo(url: string | undefined) {
  return url ? `${url}.webp` : undefined;
}

/** Tenta achar um preço de referência no objeto `pricing` do TCGdex. */
export function indicativePrice(pricing: any): { value: number; currency: 'USD' | 'EUR'; source: string } | null {
  if (!pricing || typeof pricing !== 'object') return null;
  const tp = pricing.tcgplayer;
  if (tp && typeof tp === 'object') {
    for (const key of Object.keys(tp)) {
      const v = tp[key];
      const n = v && typeof v === 'object' ? v.marketPrice ?? v.midPrice : undefined;
      if (typeof n === 'number') return { value: n, currency: 'USD', source: 'TCGplayer' };
    }
  }
  const cm = pricing.cardmarket;
  if (cm && typeof cm === 'object') {
    const n = cm.trend ?? cm.avg ?? cm.avg30;
    if (typeof n === 'number') return { value: n, currency: 'EUR', source: 'Cardmarket' };
  }
  return null;
}
