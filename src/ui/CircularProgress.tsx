// src/ui/CircularProgress.tsx
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTheme } from "../theme/ThemeProvider";
import { ThemedText } from "./ThemedText";

type Props = {
  size?: number;        // px
  stroke?: number;      // px
  value: number;        // 0-100
};

export function CircularProgress({ size = 220, stroke = 18, value }: Props) {
  const { tokens } = useTheme();

  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={stroke}
          fill="transparent"
          strokeLinecap="round"
        />
        {/* Progress */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={tokens.colors.primary}
          strokeWidth={stroke}
          fill="transparent"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>

      <View style={{ alignItems: "center" }}>
        <ThemedText variant="title" style={{ fontSize: 46 }}>
          {Math.round(v)}%
        </ThemedText>
        <ThemedText variant="caption" color="secondary" style={{ marginTop: 6 }}>
          TAMAMLANDI
        </ThemedText>
      </View>
    </View>
  );
}
