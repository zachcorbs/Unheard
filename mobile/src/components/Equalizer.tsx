// A bar-style EQ graphic. Its look depends on the genre; its movement comes from the music.
import { StyleSheet, View } from 'react-native';
import { colours } from '../theme';

type Style = {
  bars: number;
  barWidth: number;
  gap: number;
  radius: number;
  mirrored: boolean; // bars grow up and down from the middle
};

const STYLES: Record<string, Style> = {
  electronic: { bars: 28, barWidth: 5, gap: 4, radius: 1, mirrored: true },
  'hip hop': { bars: 12, barWidth: 14, gap: 6, radius: 3, mirrored: false },
  folk: { bars: 16, barWidth: 9, gap: 7, radius: 6, mirrored: false },
  pop: { bars: 20, barWidth: 7, gap: 5, radius: 4, mirrored: true },
};
const DEFAULT_STYLE: Style = { bars: 18, barWidth: 8, gap: 5, radius: 3, mirrored: false };

export function equalizerStyle(genre: string): Style {
  return STYLES[genre.trim().toLowerCase()] ?? DEFAULT_STYLE;
}

type Props = { genre: string; levels: number[] | null; height?: number };

export default function Equalizer({ genre, levels, height = 220 }: Props) {
  const style = equalizerStyle(genre);
  const values = levels ?? new Array(style.bars).fill(0.08);
  return (
    <View
      style={[styles.row, { height, alignItems: style.mirrored ? 'center' : 'flex-end' }]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {values.slice(0, style.bars).map((level, index) => {
        const barHeight = Math.max(4, level * height);
        // The loudest bars get a red cap; everything else stays purple.
        const hot = level > 0.8;
        return (
          <View key={index} style={{ marginHorizontal: style.gap / 2, alignItems: 'center' }}>
            {hot && !style.mirrored && <View style={[styles.cap, { width: style.barWidth }]} />}
            <View
              style={{
                width: style.barWidth,
                height: barHeight,
                borderRadius: style.radius,
                backgroundColor: hot && style.mirrored ? colours.red : colours.purple,
                opacity: 0.55 + level * 0.45,
              }}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  cap: { height: 3, backgroundColor: colours.red, borderRadius: 2, marginBottom: 3 },
});
