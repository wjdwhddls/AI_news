import { StyleSheet, Text, View } from "react-native";
import { getCategoryColor, getCategoryLabel } from "../theme";

interface Props {
  category: string;
}

export default function CategoryTag({ category }: Props) {
  const color = getCategoryColor(category);
  const label = getCategoryLabel(category);

  return (
    <View style={[styles.tag, { backgroundColor: color + "1A" }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginRight: 6,
  },
  text: {
    fontSize: 11,
    fontWeight: "600",
  },
});
