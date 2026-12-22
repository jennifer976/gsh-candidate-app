import { useAccountCopy as useInterfaceCopy } from "@/lib/i18n/useAccountCopy";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GshScreenIntro } from "@/components/gsh-ui-kit";
import { GshScreenBackground } from "@/components/GshScreenBackground";
import { LEGAL_LAST_UPDATED } from "@/lib/legal/appLegalDocs";
import { stackScrollContentStyle } from "@/lib/screen-layout";
import { cardSurfaceStyle, colors, fontFamily, radii } from "@/lib/theme";

const ROWS: { slug: string; title: string; sub: string }[] = [
  { slug: "privacy-policy", title: "Privacy Policy", sub: "How we use and protect personal data" },
  { slug: "terms-and-conditions", title: "Job Seeker and General Terms", sub: "Rules for using Global Sponsor Hub" },
  { slug: "cookie-policy", title: "Cookie Policy", sub: "Cookies and similar technologies (web context)" },
  { slug: "acceptable-use", title: "Acceptable Use", sub: "Fair use of messaging, listings, and features" },
  { slug: "matching-explained", title: "Matching explained", sub: "How job and profile comparisons work" },
];

export default function LegalHubScreen() {
 const interfaceCopy = useInterfaceCopy();

  const router = useRouter();

  return (
    <GshScreenBackground>
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <ScrollView contentContainerStyle={styles.pad} showsVerticalScrollIndicator={false}>
          <GshScreenIntro
            eyebrow={interfaceCopy("Legal")}
            title="Policies"
            subtitle={`These policies are included here so you can read them anytime in the app. Last reviewed alignment: ${LEGAL_LAST_UPDATED}.`}
            style={{ marginBottom: 12 }}
          />
          <View style={styles.accentBar} />
          {ROWS.map((r) => (
            <Pressable
              key={r.slug}
              style={[styles.row, cardSurfaceStyle(true)]}
              onPress={() => router.push(`/legal/${r.slug}`)}
              accessibilityRole="button"
            >
              <View style={styles.iconCircle}>
                <Ionicons name="document-text-outline" size={22} color={colors.brand} />
              </View>
              <View style={styles.textCol}>
                <Text style={styles.title}>{r.title}</Text>
                <Text style={styles.sub}>{r.sub}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.placeholder} />
            </Pressable>
          ))}
        </ScrollView>
      </SafeAreaView>
    </GshScreenBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  pad: { ...stackScrollContentStyle, paddingBottom: 40, gap: 12 },
  accentBar: { height: 3, backgroundColor: colors.teal, marginBottom: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: radii.lg,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.purpleMuted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.purpleBorder,
  },
  textCol: { flex: 1 },
  title: { fontSize: 16, fontFamily: fontFamily.bold, color: colors.navy },
  sub: { marginTop: 4, fontSize: 13, fontFamily: fontFamily.regular, color: colors.textMuted, lineHeight: 18 },
});
