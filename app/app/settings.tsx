import { useState } from 'react';
import { Alert, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { Button, Segmented, s } from '@/components/ui';
import { exportBackup, importBackup, setLang } from '@/lib/db';
import { useLang } from '@/lib/hooks';
import type { Lang } from '@/lib/tcgdex';
import { colors } from '@/lib/theme';

export default function SettingsScreen() {
  const lang = useLang();
  const [paste, setPaste] = useState('');

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 20, gap: 24 }}>
      <View style={{ gap: 10 }}>
        <Text style={[s.text, { fontWeight: '600' }]}>Idioma do catálogo</Text>
        <Segmented<Lang>
          value={lang}
          onChange={setLang}
          options={[{ id: 'en', label: 'Inglês' }, { id: 'pt', label: 'Português' }, { id: 'ja', label: 'Japonês' }]}
        />
        <Text style={s.label}>Define em que idioma as coleções e cartas são listadas. Nem todos os idiomas têm todas as coleções.</Text>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[s.text, { fontWeight: '600' }]}>Backup da coleção</Text>
        <Text style={s.label}>Sem login, sua coleção fica só neste celular. Exporte de vez em quando e guarde o texto (ex.: em notas ou e-mail).</Text>
        <Button
          label="Exportar backup"
          onPress={() => {
            Share.share({ message: exportBackup(), title: 'Backup CardVault' });
          }}
        />
        <TextInput
          value={paste}
          onChangeText={setPaste}
          multiline
          placeholder="Cole aqui o texto do backup para restaurar"
          placeholderTextColor={colors.muted}
          style={[s.input, { height: 120, paddingTop: 12, textAlignVertical: 'top' }]}
          accessibilityLabel="Texto do backup"
        />
        <Button
          label="Restaurar backup"
          kind="ghost"
          disabled={!paste.trim()}
          onPress={() =>
            Alert.alert('Restaurar backup?', 'Isso substitui toda a coleção atual.', [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Restaurar',
                style: 'destructive',
                onPress: () => {
                  try {
                    const n = importBackup(paste);
                    setPaste('');
                    Alert.alert('Pronto', `${n} registros restaurados.`);
                  } catch (e) {
                    Alert.alert('Erro', String((e as Error).message));
                  }
                },
              },
            ])
          }
        />
      </View>
    </ScrollView>
  );
}
