import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, radius } from '@/lib/theme';
import { cardImage } from '@/lib/tcgdex';

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.title}>{children}</Text>
      {sub ? <Text style={s.muted}>{sub}</Text> : null}
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.segment}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={[s.segBtn, on && { backgroundColor: colors.text }]}
          >
            <Text style={[s.segText, on && { color: colors.bg }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ value, done }: { value: number; done?: boolean }) {
  return (
    <View style={s.barTrack}>
      <View style={[s.barFill, { width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: done ? colors.good : colors.accent }]} />
    </View>
  );
}

/** Imagem oficial da carta (nunca a foto do usuário). */
export function CardThumb({ image, style, quality = 'low', dim }: { image?: string | null; style?: ViewStyle; quality?: 'low' | 'high'; dim?: boolean }) {
  const uri = cardImage(image ?? undefined, quality);
  return (
    <View style={[s.thumb, style]}>
      {uri ? (
        <Image source={{ uri }} style={[StyleSheet.absoluteFill, dim && { opacity: 0.25 }]} contentFit="contain" cachePolicy="disk" transition={150} />
      ) : (
        <Text style={[s.muted, { fontSize: 11, textAlign: 'center' }]}>sem imagem</Text>
      )}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled }: { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }) {
  const bg = kind === 'primary' ? colors.accent : 'transparent';
  const fg = kind === 'primary' ? colors.onAccent : kind === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, borderColor: kind === 'primary' ? colors.accent : colors.border, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Loading() {
  return (
    <View style={s.center}>
      <ActivityIndicator color={colors.accent} />
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <View style={[s.center, { gap: 12, padding: 24 }]}>
      <Text style={[s.text, { textAlign: 'center' }]}>Não foi possível carregar.</Text>
      <Text style={[s.muted, { textAlign: 'center' }]}>{String((error as Error)?.message ?? error)}</Text>
      {onRetry ? <Button label="Tentar de novo" kind="ghost" onPress={onRetry} /> : null}
    </View>
  );
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <View style={[s.center, { gap: 8, padding: 32 }]}>
      <Text style={[s.text, { fontWeight: '600', fontSize: 16 }]}>{title}</Text>
      <Text style={[s.muted, { textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  text: { color: colors.text, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 13 },
  label: { color: colors.muted, fontSize: 11 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 16 },
  input: {
    height: 48, borderRadius: radius.md, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1,
    paddingHorizontal: 14, color: colors.text, fontSize: 15,
  },
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  segBtn: { flex: 1, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segText: { color: colors.soft, fontSize: 13, fontWeight: '600' },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  barFill: { height: 6 },
  thumb: { aspectRatio: 63 / 88, borderRadius: radius.sm, backgroundColor: colors.surface2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  btn: { minHeight: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnText: { fontSize: 15, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rarity: { color: colors.rarity, fontSize: 10, fontWeight: '600', borderColor: '#4A3F7A', borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, alignSelf: 'flex-start' },
});
