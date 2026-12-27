import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CardThumb, Empty, s } from '@/components/ui';
import { useCopies } from '@/lib/hooks';
import { colors } from '@/lib/theme';

type Row = { card_id: string; name: string; set_name: string; local_id: string; image: string | null; rarity: string | null; qty: number };

export default function CollectionScreen() {
  const copies = useCopies();
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const byCard = new Map<string, Row>();
    for (const c of copies) {
      const r = byCard.get(c.card_id);
      if (r) r.qty += c.qty;
      else byCard.set(c.card_id, { card_id: c.card_id, name: c.name, set_name: c.set_name, local_id: c.local_id, image: c.image, rarity: c.rarity, qty: c.qty });
    }
    const term = q.trim().toLowerCase();
    return [...byCard.values()].filter((r) => !term || r.name.toLowerCase().includes(term) || r.set_name.toLowerCase().includes(term) || r.local_id === term);
  }, [copies, q]);

  const total = copies.reduce((n, c) => n + c.qty, 0);
  const sets = new Set(copies.map((c) => c.set_id)).size;

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.card_id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 20, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ gap: 4 }}>
                <Text style={s.title}>Minha coleção</Text>
                <Text style={s.muted}>{total} cartas · {sets} coleções</Text>
              </View>
              <Link href="/settings" asChild>
                <Pressable accessibilityRole="button" accessibilityLabel="Ajustes e backup" style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.text, fontSize: 18 }}>⚙︎</Text>
                </Pressable>
              </Link>
            </View>
            <TextInput value={q} onChangeText={setQ} placeholder="Filtrar por nome, coleção ou número" placeholderTextColor={colors.muted} style={s.input} accessibilityLabel="Filtrar coleção" />
            <Pressable onPress={() => router.push('/search')} accessibilityRole="button" style={{ height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>+ Adicionar carta pela busca</Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <Empty title="Sua coleção está vazia" text="Escaneie uma carta, busque pelo nome ou abra uma coleção e toque nas cartas que você tem." />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/card/${item.card_id}`)} style={{ flex: 1, maxWidth: '50%', gap: 8, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 8 }}>
            <View>
              <CardThumb image={item.image} />
              <Text style={{ position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(255,255,255,0.9)', color: colors.bg, fontWeight: '700', fontSize: 11, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' }}>×{item.qty}</Text>
            </View>
            <View style={{ gap: 2, paddingHorizontal: 2, paddingBottom: 4 }}>
              <Text numberOfLines={1} style={[s.text, { fontWeight: '600', fontSize: 14 }]}>{item.name}</Text>
              <Text numberOfLines={1} style={s.label}>{item.set_name} · {item.local_id}</Text>
              {item.rarity ? <Text style={[s.rarity, { marginTop: 4 }]}>{item.rarity}</Text> : null}
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
