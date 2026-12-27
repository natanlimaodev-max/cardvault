import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { CardThumb, ErrorView, Loading, ProgressBar, Segmented, s } from '@/components/ui';
import { addCopy } from '@/lib/db';
import { useLang, useOwnedInSet, useSet } from '@/lib/hooks';
import { colors } from '@/lib/theme';

type Filter = 'all' | 'have' | 'missing';

export default function SetChecklist() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lang = useLang();
  const { data: set, isLoading, error, refetch } = useSet(id);
  const owned = useOwnedInSet(id);
  const [filter, setFilter] = useState<Filter>('all');

  const cards = useMemo(() => {
    const list = set?.cards ?? [];
    if (filter === 'all') return list;
    return list.filter((c) => (filter === 'have' ? owned.has(c.id) : !owned.has(c.id)));
  }, [set, owned, filter]);

  if (isLoading) return <Loading />;
  if (error || !set) return <ErrorView error={error} onRetry={refetch} />;

  const total = set.cardCount?.total || set.cards.length;
  const have = owned.size;
  const pct = total ? have / total : 0;

  return (
    <>
      <Stack.Screen options={{ title: set.name }} />
      <FlatList
        style={s.screen}
        data={cards}
        keyExtractor={(c) => c.id}
        numColumns={3}
        columnWrapperStyle={{ gap: 10 }}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 4 }}>
            <View style={[s.card, { gap: 12 }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={[s.text, { fontSize: 22, fontWeight: '700' }]}>{have} de {total}</Text>
                <Text style={{ color: colors.accent, fontWeight: '600' }}>{Math.round(pct * 100)}% · faltam {Math.max(0, total - have)}</Text>
              </View>
              <ProgressBar value={pct} done={have >= total} />
              <Text style={s.label}>
                {set.serie?.name ? `${set.serie.name} · ` : ''}{set.releaseDate ? `lançada em ${set.releaseDate}` : set.id}
              </Text>
            </View>
            <Segmented<Filter> value={filter} onChange={setFilter} options={[{ id: 'all', label: 'Todas' }, { id: 'have', label: 'Tenho' }, { id: 'missing', label: 'Faltam' }]} />
            <Text style={s.label}>Toque numa carta que falta para marcar que você tem (estado NM). Segure para ver os detalhes.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const qty = owned.get(item.id) ?? 0;
          const has = qty > 0;
          return (
            <Pressable
              style={{ flex: 1, maxWidth: '33.33%', gap: 4 }}
              accessibilityLabel={`${item.name} ${item.localId}${has ? `, você tem ${qty}` : ', falta'}`}
              onPress={() => {
                if (has) router.push(`/card/${item.id}`);
                else
                  addCopy({
                    card_id: item.id, set_id: set.id, set_name: set.name, name: item.name, local_id: item.localId,
                    image: item.image ?? null, rarity: null, condition: 'NM', lang,
                  });
              }}
              onLongPress={() => router.push(`/card/${item.id}`)}
            >
              <View style={!has ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#3A3E46', borderRadius: 9 } : undefined}>
                <CardThumb image={item.image} dim={!has} />
                {has ? (
                  <Text style={{ position: 'absolute', right: 4, top: 4, backgroundColor: 'rgba(255,255,255,0.9)', color: colors.bg, fontWeight: '700', fontSize: 10, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 5, overflow: 'hidden' }}>×{qty}</Text>
                ) : null}
              </View>
              <Text numberOfLines={1} style={{ color: has ? colors.text : colors.muted, fontSize: 11, fontWeight: '600' }}>{item.localId} · {item.name}</Text>
            </Pressable>
          );
        }}
      />
    </>
  );
}
