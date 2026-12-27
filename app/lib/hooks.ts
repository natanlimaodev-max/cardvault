import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import * as db from './db';
import { tcgdex } from './tcgdex';

const DAY = 24 * 60 * 60 * 1000;

export function useLang() {
  const v = db.useDbVersion();
  return useMemo(() => db.getLang(), [v]);
}

export function useSets() {
  const lang = useLang();
  return useQuery({ queryKey: ['sets', lang], queryFn: () => tcgdex.sets(lang), staleTime: DAY });
}

export function useSet(id: string) {
  const lang = useLang();
  return useQuery({ queryKey: ['set', lang, id], queryFn: () => tcgdex.set(lang, id), staleTime: DAY });
}

export function useCard(id: string) {
  const lang = useLang();
  return useQuery({ queryKey: ['card', lang, id], queryFn: () => tcgdex.card(lang, id), staleTime: DAY });
}

export function useSearch(name: string) {
  const lang = useLang();
  const q = name.trim();
  return useQuery({
    queryKey: ['search', lang, q],
    queryFn: () => tcgdex.search(lang, q),
    enabled: q.length >= 2,
    staleTime: DAY,
  });
}

export function useCopies() {
  const v = db.useDbVersion();
  return useMemo(() => db.allCopies(), [v]);
}

export function useCopiesOfCard(cardId: string) {
  const v = db.useDbVersion();
  return useMemo(() => db.copiesOfCard(cardId), [v, cardId]);
}

export function useOwnedInSet(setId: string) {
  const v = db.useDbVersion();
  return useMemo(() => db.ownedInSet(setId), [v, setId]);
}

export function useDistinctPerSet() {
  const v = db.useDbVersion();
  return useMemo(() => db.distinctPerSet(), [v]);
}
