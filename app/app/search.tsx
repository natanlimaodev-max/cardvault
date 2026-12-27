import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { CardThumb, Empty, ErrorView, Loading, s } from '@/components/ui';
import { useSearch } from '@/lib/hooks';
import { colors } from '@/lib/theme';

export default function SearchScreen() {
  const [text, setText] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebounced(text), 350);
    return () => clearTimeout(t);
  }, [text]);
  const { data, isFetching, error, refetch } = useSearch(debounced);

  return (
    <View style={[s.screen, { padding: 20, gap: 16 }]}>
      <TextInput
        autoFocus
        value={text}
        onChangeText={setText}
        placeholder="Nome da carta (ex.: Pikachu)"
        placeholderTextColor={colors.muted}
        style={s.input}
        accessibilityLabel="Nome da carta"
        returnKeyType="search"
      />
      {error ? (
        <ErrorView error={error} onRetry={refetch} />
      ) : isFetching && !data ? (
        <Loading />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(c) => c.id}
          numColumns={3}
          columnWrapperStyle={{ gap: 10 }}
          contentContainerStyle={{ gap: 12, paddingBottom: 40 }}
          ListEmptyComponent={
            debounced.trim().length >= 2 ? <Empty title="Nada encontrado" text="Confira a grafia ou o idioma em Ajustes." /> : <Empty title="Busque uma carta" text="Digite pelo menos 2 letras." />
          }
          renderItem={({ item }) => (
            <Pressable style={{ flex: 1, maxWidth: '33.33%', gap: 4 }} onPress={() => router.push(`/card/${item.id}`)}>
              <CardThumb image={item.image} />
              <Text numberOfLines={1} style={{ color: colors.text, fontSize: 11, fontWeight: '600' }}>{item.name}</Text>
              <Text numberOfLines={1} style={s.label}>{item.id}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
