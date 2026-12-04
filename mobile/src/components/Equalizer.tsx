// The EQ graphic: the same design and placement for every song, moving with the music.
import { StyleSheet, View } from 'react-native';
import { colours } from '../theme';

export const EQ_BARS = 24;
const BAR_WIDTH = 6;
const GAP = 4;
const RADIUS = 3;

type Props = { levels: number[] | null; height?: number };

export default function Equalizer({ levels, height = 220 }: Props) {
  const values = levels ?? new Array(EQ_BARS).fill(0.06);
  return (
    <View style={[styles.row, { height }]} accessible={false} importantForAccessibility="no-hide-descendants">
      {values.slice(0, EQ_BARS).map((level, index) => {
        const hot = level > 0.8; // the loudest moments turn red
        return (
          <View
            key={index}
            style={{
              width: BAR_WIDTH,
              height: Math.max(4, level * height),
              marginHorizontal: GAP / 2,
              borderRadius: RADIUS,
              backgroundColor: hot ? colours.red : colours.purple,
              opacity: 0.55 + level * 0.45,
            }}
          />
        );
      })}
    </View>
  );
}

// Bars grow up and down from the middle line.
const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
});
