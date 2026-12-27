import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorView, Loading, ProgressBar, Segmented, s } from '@/components/ui';
import { useDistinctPerSet, useSets } from '@/lib/hooks';
import { setLogo } from '@/lib/tcgdex';
import { colors } from '@/lib/theme';

type Filter = 'all' | 'mine' | 'none';

export default function SetsScreen() {
  const { data, isLoading, error, refetch } = useSets();
  const owned = useDistinctPerSet();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  const sets = useMemo(() => {
    const term = q.trim().toLowerCase();
    // A API lista do mais antigo ao mais novo; mostramos os lançamentos recentes primeiro.
    return [...(data ?? [])].reverse().filter((set) => {
      const have = owned.get(set.id) ?? 0;
      if (filter === 'mine' && have === 0) return false;
      if (filter === 'none' && have > 0) return false;
      return !term || set.name.toLowerCase().includes(term) || set.id.toLowerCase().includes(term);
    });
  }, [data, owned, filter, q]);

  if (isLoading) return <Loading />;
  if (error) return <ErrorView error={error} onRetry={refetch} />;

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <FlatList
        data={sets}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 6 }}>
            <View style={{ gap: 4 }}>
              <Text style={s.title}>Coleções</Text>
              <Text style={s.muted}>Pokémon TCG · {data?.length ?? 0} coleções</Text>
            </View>
            <TextInput value={q} onChangeText={setQ} placeholder="Buscar coleção" placeholderTextColor={colors.muted} style={s.input} accessibilityLabel="Buscar coleção" />
            <Segmented<Filter>
              value={filter}
              onChange={setFilter}
              options={[{ id: 'all', label: 'Todas' }, { id: 'mine', label: 'Com cartas' }, { id: 'none', label: 'Sem cartas' }]}
            />
          </View>
        }
        renderItem={({ item }) => {
          const have = owned.get(item.id) ?? 0;
          const total = item.cardCount?.total || item.cardCount?.official || 0;
          const pct = total ? have / total : 0;
          const done = total > 0 && have >= total;
          const logo = setLogo(item.logo ?? item.symbol);
          return (
            <Pressable onPress={() => router.push(`/set/${item.id}`)} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
              <View style={{ width: 56, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                {logo ? <Image source={{ uri: logo }} style={{ width: 56, height: 40 }} contentFit="contain" cachePolicy="disk" /> : <Text style={s.label}>{item.id}</Text>}
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text numberOfLines={1} style={[s.text, { fontWeight: '600' }]}>{item.name}</Text>
                <ProgressBar value={pct} done={done} />
                <Text style={[s.label, { color: colors.soft, fontSize: 12 }]}>
                  {have === 0 ? `0/${total} · você ainda não tem cartas` : done ? `${have}/${total} · completa ✓` : `${have}/${total} · ${Math.round(pct * 100)}% · faltam ${total - have}`}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
