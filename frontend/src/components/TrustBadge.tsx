import { StyleSheet, Text, View } from "react-native";
import { TrustTier } from "../types";
import { colors, trustLabels } from "../theme";

interface Props {
  tier: TrustTier;
}

export default function TrustBadge({ tier }: Props) {
  const color = colors.trust[tier] ?? colors.textMuted;
  const label = trustLabels[tier] ?? tier;

  return (
    <View style={[styles.badge, { backgroundColor: color + "26" }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  text: {
    fontSize: 11,
    fontWeight: "600",
  },
});
