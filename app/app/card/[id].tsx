import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, CardThumb, ErrorView, Loading, Segmented, s } from '@/components/ui';
import { addCopy, changeQty, type Condition } from '@/lib/db';
import { useCard, useCopiesOfCard, useLang } from '@/lib/hooks';
import { indicativePrice } from '@/lib/tcgdex';
import { colors } from '@/lib/theme';

const CONDITIONS: { id: Condition; label: string }[] = [
  { id: 'NM', label: 'NM' },
  { id: 'LP', label: 'LP' },
  { id: 'MP', label: 'MP' },
  { id: 'HP', label: 'HP' },
];
const CONDITION_NAME: Record<Condition, string> = {
  NM: 'Near Mint', LP: 'Lightly Played', MP: 'Moderately Played', HP: 'Heavily Played',
};

export default function CardDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lang = useLang();
  const { data: card, isLoading, error, refetch } = useCard(id);
  const copies = useCopiesOfCard(id);
  const [condition, setCondition] = useState<Condition>('NM');

  if (isLoading) return <Loading />;
  if (error || !card) return <ErrorView error={error} onRetry={refetch} />;

  const price = indicativePrice(card.pricing);
  const total = copies.reduce((n, c) => n + c.qty, 0);

  return (
    <>
      <Stack.Screen options={{ title: card.name }} />
      <ScrollView style={s.screen} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 48 }}>
        <View style={{ alignItems: 'center', gap: 12 }}>
          <CardThumb image={card.image} quality="high" style={{ width: 220 }} />
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Text style={[s.text, { fontSize: 24, fontWeight: '700', textAlign: 'center' }]}>{card.name}</Text>
            <Pressable onPress={() => router.push(`/set/${card.set.id}`)} accessibilityRole="link">
              <Text style={{ color: colors.accent, fontSize: 13 }}>
                {card.set.name} · {card.localId}{card.set.cardCount?.official ? `/${card.set.cardCount.official}` : ''}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={[s.card, { gap: 4 }]}>
          <Text style={s.label}>Preço de referência</Text>
          {price ? (
            <>
              <Text style={{ color: colors.accent, fontSize: 26, fontWeight: '700' }}>
                {price.currency === 'USD' ? 'US$' : '€'} {price.value.toFixed(2)}
              </Text>
              <Text style={s.label}>Fonte: {price.source} via TCGdex · conversão para R$ e preço por estado entram na fase 2</Text>
            </>
          ) : (
            <Text style={s.muted}>Sem preço disponível para esta carta.</Text>
          )}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 1, backgroundColor: colors.border, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
          {[
            ['Raridade', card.rarity],
            ['Categoria', card.category],
            ['Ilustrador', card.illustrator],
            ['Tipo', card.types?.join(', ')],
          ].map(([k, v]) => (
            <View key={k} style={{ width: '49.8%', flexGrow: 1, backgroundColor: colors.surface, padding: 12, gap: 3 }}>
              <Text style={s.label}>{k}</Text>
              <Text style={[s.text, { fontSize: 14, fontWeight: '600' }]}>{v || '—'}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[s.text, { fontWeight: '600' }]}>Na sua coleção · {total} {total === 1 ? 'cópia' : 'cópias'}</Text>
          {copies.map((c) => (
            <View key={c.id} style={[s.card, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 }]}>
              <View style={{ gap: 2, flex: 1 }}>
                <Text style={[s.text, { fontSize: 14, fontWeight: '600' }]}>{CONDITION_NAME[c.condition]} · {c.lang.toUpperCase()}</Text>
                <Text style={s.label}>Adicionada em {new Date(c.added_at).toLocaleDateString('pt-BR')}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Pressable accessibilityLabel="Diminuir" onPress={() => changeQty(c.id, -1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.text, fontSize: 20 }}>−</Text>
                </Pressable>
                <Text style={[s.text, { minWidth: 20, textAlign: 'center', fontWeight: '600' }]}>{c.qty}</Text>
                <Pressable accessibilityLabel="Aumentar" onPress={() => changeQty(c.id, 1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: colors.text, fontSize: 20 }}>+</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[s.text, { fontWeight: '600' }]}>Adicionar cópia</Text>
          <Segmented<Condition> value={condition} onChange={setCondition} options={CONDITIONS} />
          <Text style={s.label}>{CONDITION_NAME[condition]}</Text>
          <Button
            label="Adicionar à coleção"
            onPress={() =>
              addCopy({
                card_id: card.id, set_id: card.set.id, set_name: card.set.name, name: card.name, local_id: card.localId,
                image: card.image ?? null, rarity: card.rarity ?? null, condition, lang,
              })
            }
          />
        </View>
      </ScrollView>
    </>
  );
}
