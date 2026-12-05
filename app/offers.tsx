import { withSignIn } from "@/components/SignInGate";
import {useAppLanguage, toIntlLocale} from "@/lib/i18n";
import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackBar, LargeTitle } from "@/components/native/NativeKit";
import { Stack, useRouter } from "expo-router";
import { GshScreenBackground } from "@/components/GshScreenBackground";
import { fetchCandidateOffers, trackReferralCodeCopy } from "@/lib/api-client";
import { stackFlatListHeadWrapStyle } from "@/lib/screen-layout";
import { cardSurfaceStyle, colors, fontFamily, radii } from "@/lib/theme";
import type { CandidateOfferItem } from "@/types/models";

function OffersScreen() {
  const ac = useAccountCopy();
  const router = useRouter();
  const locale = toIntlLocale(useAppLanguage((s) => s.locale));

  const query = useQuery({
    queryKey: ["referral-codes", "candidate"],
    queryFn: () => fetchCandidateOffers({ page: 1, perPage: 40 }),
  });

  const track = useMutation({
    mutationFn: (id: string) => trackReferralCodeCopy(id),
  });

  async function copyCode(item: CandidateOfferItem) {
    await Clipboard.setStringAsync(item.referral_code);
    track.mutate(item._id);
    Alert.alert(ac("Copied"), item.referral_code);
  }

  const rows = query.data?.data ?? [];

  const header = (
    <View style={styles.headWrap}>
      <View style={{ marginHorizontal: -16 }}>
        <LargeTitle title={ac("Offers and codes")} sub={ac("Offers and discount codes for job seekers.")} />
      </View>
    </View>
  );

  return (
    <GshScreenBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <BackBar onBack={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))} />
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <FlatList
          data={rows}
          keyExtractor={(item) => item._id}
          refreshControl={
            <RefreshControl
              refreshing={query.isFetching}
              onRefresh={() => query.refetch()}
            />
          }
          contentContainerStyle={[
            styles.listPad,
            rows.length === 0 && styles.listPadEmpty,
          ]}
          ListHeaderComponent={header}
          renderItem={({ item }) => (
            <View style={[cardSurfaceStyle(false), styles.card]}>
              <Text style={styles.title}>{item.title}</Text>
              {item.partner?.businessName || item.businessName ? (
                <Text style={styles.biz}>{item.partner?.businessName || item.businessName}</Text>
              ) : null}
              <Text style={styles.body}>{item.description}</Text>
              <View style={styles.codeRow}>
                <Text style={styles.code}>{item.referral_code}</Text>
                <Pressable
                  style={styles.copyBtn}
                  onPress={() => void copyCode(item)}
                  accessibilityRole="button"
                >
                  <Text style={styles.copyText}>{ac("Copy")}</Text>
                </Pressable>
              </View>
              {item.expiryDate ? (
                <Text style={styles.exp}>
                  {ac("Valid until")}{" "}
                  {new Date(item.expiryDate).toLocaleDateString(locale)}
                </Text>
              ) : null}
            </View>
          )}
          ListEmptyComponent={
            query.isLoading ? (
              <ActivityIndicator
                style={{ marginVertical: 48 }}
                color={colors.navy}
                accessibilityLabel={ac("Loading offers")}
              />
            ) : query.isError ? (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={40}
                  color={colors.textMuted}
                  style={{ alignSelf: "center" }}
                />
                <Text style={[styles.empty, { marginTop: 12 }]}>
                  {ac("Offers could not be loaded.")}
                </Text>
                <Pressable
                  style={styles.retryBtn}
                  onPress={() => void query.refetch()}
                  accessibilityRole="button"
                  accessibilityLabel={ac("Try again")}
                >
                  <Text style={styles.retryBtnText}>{ac("Try again")}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.empty}>
                  {ac("No offers are available right now. Check back later.")}
                </Text>
              </View>
            )
          }
        />
      </SafeAreaView>
    </GshScreenBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headWrap: { paddingBottom: 12 },
  listPad: { paddingHorizontal: 16, paddingBottom: 32 },
  listPadEmpty: { flexGrow: 1 },
  card: {
    padding: 16,
    marginBottom: 12,
    backgroundColor: colors.background,
    borderRadius: 22,
  },
  title: { fontSize: 17, fontFamily: fontFamily.heading, color: colors.navy },
  biz: {
    marginTop: 6,
    fontSize: 14,
    fontFamily: fontFamily.semiBold,
    color: colors.navy,
  },
  body: {
    marginTop: 10,
    fontSize: 14,
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    lineHeight: 21,
  },
  codeRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: colors.paleBlue,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  code: {
    fontSize: 16,
    fontFamily: fontFamily.extraBold,
    color: colors.textPrimary,
    letterSpacing: 1,
    flex: 1,
  },
  copyBtn: {
    backgroundColor: colors.navy,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 99,
  },
  copyText: { color: colors.white, fontFamily: fontFamily.bold, fontSize: 14 },
  exp: {
    marginTop: 10,
    fontSize: 12,
    fontFamily: fontFamily.regular,
    color: colors.textMuted,
  },
  emptyCard: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: colors.paleBlue,
    borderRadius: 22,
  },
  empty: {
    textAlign: "center",
    fontFamily: fontFamily.regular,
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  retryBtn: {
    marginTop: 16,
    alignSelf: "center",
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 99,
    backgroundColor: colors.navy,
  },
  retryBtnText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.white,
  },
});

export default withSignIn(OffersScreen, {
  icon: "ribbon-outline",
  title: "Your offers",
  body: "Sign in to see job offers from employers.",
});
