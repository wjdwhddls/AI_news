export const colors = {
  background: "#111318",
  surface: "rgba(255,255,255,0.04)",
  border: "rgba(255,255,255,0.06)",
  primary: "#818CF8",
  textPrimary: "#F1F1F4",
  textSecondary: "#9CA3AF",
  textMuted: "#6B7280",

  category: {
    NLP: "#818CF8",
    CV: "#34D399",
    RL: "#FBBF24",
    ML: "#F472B6",
    default: "#9CA3AF",
  } as Record<string, string>,

  trust: {
    tier_1_primary: "#34D399",
    tier_2_academic: "#60A5FA",
    tier_3_verified_media: "#9CA3AF",
  } as Record<string, string>,

  summary: {
    background: "rgba(129,140,248,0.06)",
    border: "rgba(129,140,248,0.12)",
  },
};

export const trustLabels: Record<string, string> = {
  tier_1_primary: "공식",
  tier_2_academic: "학술",
  tier_3_verified_media: "미디어",
};

export const categoryFromArxiv: Record<string, string> = {
  "cs.CL": "NLP",
  "cs.CV": "CV",
  "cs.AI": "ML",
  "cs.LG": "ML",
  "cs.RO": "RL",
};

export function getCategoryColor(category: string): string {
  const label = categoryFromArxiv[category] ?? "default";
  return colors.category[label] ?? colors.category.default;
}

export function getCategoryLabel(category: string): string {
  return categoryFromArxiv[category] ?? category;
}
