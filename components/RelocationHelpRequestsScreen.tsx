import { GshPressable } from "@/components/GshPressable";
import { fetchMyRelocationHelpRequests } from "@/lib/api-client";
import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { useRequestLabels } from "@/lib/i18n/useRequestLabels";
import { colors, fontFamily, navHeader, radii } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Specialist requests are closed, as on the website. Earlier requests stay
 * listed and can still be opened. Nothing stored is deleted.
 */
export default function RelocationHelpRequestsScreen() {
  const ac = useAccountCopy();
  const { label, country, locale } = useRequestLabels();
  const router = useRouter();

  const requestsQuery = useQuery({
    queryKey: ["phase6", "relocation-help", "mine"],
    queryFn: fetchMyRelocationHelpRequests,
  });

  const requests = requestsQuery.data?.data ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <Stack.Screen options={{ title: ac("Specialist requests"), ...navHeader }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="navigate-outline" size={22} color={colors.cyan} />
          </View>
          <Text style={styles.title}>{ac("Specialist requests are closed")}</Text>
          <Text style={styles.copy}>
            {ac(
              "Browse specialist profiles and contact them directly. Existing requests stay in the list beside this note.",
            )}
          </Text>
          <GshPressable
            style={[styles.primaryButton, styles.heroButton]}
            onPress={() => router.push("/partners")}
          >
            <Text style={[styles.primaryButtonText, styles.heroButtonText]}>
              {ac("Browse specialists")}
            </Text>
          </GshPressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.push("/(tabs)/jobs")}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>{ac("Search jobs")}</Text>
          </Pressable>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>{ac("Your requests")}</Text>
          <Text style={styles.sectionMeta}>{requests.length}</Text>
        </View>

        {requestsQuery.isLoading ? (
          <ActivityIndicator color={colors.cyan} />
        ) : requestsQuery.isError ? (
          <GshPressable style={styles.retry} onPress={() => void requestsQuery.refetch()}>
            <Text style={styles.retryText}>{ac("Try loading requests again")}</Text>
          </GshPressable>
        ) : requests.length ? (
          requests.map((request) => (
            <GshPressable
              key={request._id}
              style={styles.requestCard}
              onPress={() => router.push(`/relocation-help/${request._id}`)}
            >
              <View style={styles.requestCopy}>
                <Text style={styles.requestTitle}>
                  {country(request.destinationCountry)}
                </Text>
                <Text style={styles.requestMeta}>
                  {request.needCategories.map((need) => label(need)).join(" · ")}
                </Text>
                <Text style={styles.requestDate}>
                  {new Date(request.submittedAt).toLocaleDateString(locale)}
                </Text>
              </View>
              <View style={styles.statusPill}>
                <Text style={styles.statusText}>{label(request.status)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </GshPressable>
          ))
        ) : (
          <View style={styles.empty}>
            <Ionicons name="navigate-outline" size={34} color={colors.navy} />
            <Text style={styles.emptyTitle}>{ac("No requests yet.")}</Text>
          </View>
        )}

        <View style={styles.toolsRow}>
          <Pressable onPress={() => router.push("/countries")}>
            <Text style={styles.toolLink}>{ac("Country guides")}</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/relocation-worksheets")}>
            <Text style={styles.toolLink}>{ac("Move worksheets")}</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/partners")}>
            <Text style={styles.toolLink}>{ac("Specialist directory")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.pale },
  content: { padding: 16, paddingBottom: 48, gap: 14 },
  hero: {
    borderRadius: radii.xl,
    backgroundColor: colors.navy,
    padding: 20,
    gap: 10,
  },
  heroIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  title: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 24,
    lineHeight: 29,
    color: colors.white,
  },
  copy: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    color: "rgba(255,255,255,0.78)",
  },
  primaryButton: {
    minHeight: 50,
    marginTop: 4,
    paddingHorizontal: 18,
    borderRadius: radii.pill,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  heroButton: { backgroundColor: colors.white },
  heroButtonText: { color: colors.navy },
  primaryButtonText: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.white,
  },
  secondaryButton: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.white,
  },
  sectionTitle: {
    fontFamily: fontFamily.heading,
    fontSize: 20,
    color: colors.navy,
  },
  listHeader: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionMeta: {
    fontFamily: fontFamily.bold,
    fontSize: 13,
    color: colors.textMuted,
  },
  requestCard: {
    minHeight: 86,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  requestCopy: { flex: 1, minWidth: 0 },
  requestTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.navy,
  },
  requestMeta: {
    marginTop: 4,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  requestDate: {
    marginTop: 4,
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.textMuted,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.brandSoft,
  },
  statusText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11,
    color: colors.navy,
  },
  retry: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  retryText: {
    fontFamily: fontFamily.semiBold,
    color: colors.navy,
  },
  empty: {
    alignItems: "center",
    padding: 24,
    gap: 8,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
  },
  emptyTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.navy,
  },
  toolsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 18,
    paddingVertical: 10,
  },
  toolLink: {
    fontFamily: fontFamily.semiBold,
    fontSize: 13,
    color: colors.navy,
    textDecorationLine: "underline",
  },
});
