import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, CardThumb, s } from '@/components/ui';
import { API_URL, identifyCard, type IdentifyResult } from '@/lib/api';
import { useLang } from '@/lib/hooks';
import { colors } from '@/lib/theme';

// MVP do scanner: foto (com recorte na proporção da carta) → backend → LLM extrai os campos →
// backend confere no catálogo → mostramos os candidatos com a IMAGEM OFICIAL.
export default function ScanScreen() {
  const lang = useLang();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<IdentifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(from: 'camera' | 'library') {
    setError(null);
    setResult(null);
    const opts: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [63, 88],
      quality: 0.6,
      base64: true,
    };
    if (from === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setError('Permita o acesso à câmera nas configurações do celular.');
        return;
      }
    }
    const res = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const b64 = res.canceled ? undefined : res.assets[0]?.base64;
    if (!b64) return;
    setBusy(true);
    try {
      setResult(await identifyCard(b64, lang));
    } catch (e) {
      setError(String((e as Error).message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
        <View style={{ gap: 4 }}>
          <Text style={s.title}>Escanear</Text>
          <Text style={s.muted}>Tire uma foto e recorte só a carta. Boa luz e sem reflexo ajudam.</Text>
        </View>

        {!API_URL ? (
          <View style={[s.card, { gap: 6 }]}>
            <Text style={[s.text, { fontWeight: '600' }]}>Backend não configurado</Text>
            <Text style={s.muted}>Defina EXPO_PUBLIC_API_URL no arquivo .env (veja o README). Enquanto isso, use a busca manual.</Text>
          </View>
        ) : null}

        <View style={{ gap: 10 }}>
          <Button label="Tirar foto da carta" onPress={() => pick('camera')} disabled={busy || !API_URL} />
          <Button label="Escolher da galeria" kind="ghost" onPress={() => pick('library')} disabled={busy || !API_URL} />
          <Button label="Buscar pelo nome" kind="ghost" onPress={() => router.push('/search')} />
        </View>

        {busy ? (
          <View style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
            <ActivityIndicator color={colors.accent} />
            <Text style={s.muted}>Identificando…</Text>
          </View>
        ) : null}

        {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}

        {result ? (
          <View style={{ gap: 12 }}>
            <Text style={s.label}>
              Lido na foto: {result.fields.name || '?'} · nº {result.fields.card_number ?? '?'}
              {result.fields.set_total ? `/${result.fields.set_total}` : ''} · {result.fields.language ?? '?'}
            </Text>
            {result.candidates.length === 0 ? (
              <Text style={s.muted}>Nenhuma carta encontrada no catálogo. Tente outra foto ou busque pelo nome.</Text>
            ) : (
              <>
                <Text style={[s.text, { fontWeight: '600' }]}>{result.candidates.length === 1 ? 'Carta identificada' : 'É uma destas?'}</Text>
                {result.candidates.map((c) => (
                  <Pressable key={c.id} onPress={() => router.push(`/card/${c.id}`)} style={[s.card, { flexDirection: 'row', gap: 14, padding: 10, alignItems: 'center' }]}>
                    <CardThumb image={c.image} style={{ width: 72 }} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={[s.text, { fontWeight: '600' }]}>{c.name}</Text>
                      <Text style={s.muted}>{c.setName} · {c.localId}</Text>
                      {c.rarity ? <Text style={s.rarity}>{c.rarity}</Text> : null}
                    </View>
                  </Pressable>
                ))}
              </>
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
