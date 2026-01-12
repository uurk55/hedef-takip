// src/ui/ThemedText.tsx
import { Text, type TextProps } from "react-native";
import { useTheme } from "../theme/ThemeProvider";

type Variant = "title" | "subtitle" | "body" | "caption";

const variantStyle = {
  title: { sizeKey: "2xl", weightKey: "bold" },
  subtitle: { sizeKey: "lg", weightKey: "semibold" },
  body: { sizeKey: "md", weightKey: "regular" },
  caption: { sizeKey: "sm", weightKey: "medium" },
} as const;

export function ThemedText(
  props: TextProps & { variant?: Variant; color?: "primary" | "secondary" }
) {
  const { tokens } = useTheme();
  const v = props.variant ?? "body";
  const c = props.color ?? "primary";

  const size = tokens.typography.fontSize[variantStyle[v].sizeKey];
  const weight = tokens.typography.fontWeight[variantStyle[v].weightKey];
  const fontFamily =
    tokens.typography.fontFamily[variantStyle[v].weightKey as keyof typeof tokens.typography.fontFamily];

  const textColor =
    c === "primary" ? tokens.colors.text.primary : tokens.colors.text.secondary;

  return (
    <Text
      {...props}
      style={[
        {
          color: textColor,
          fontSize: size,
          fontWeight: weight,
          fontFamily,
        },
        props.style,
      ]}
    />
  );
}
