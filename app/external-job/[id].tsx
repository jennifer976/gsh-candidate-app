import { useAppCopy } from "@/lib/i18n";
import { jobChipLabel } from "@/lib/job-presentation";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { CompanyLogo } from "@/components/CompanyLogo";
import { RoundButton } from "@/components/native/NativeKit";
import { resolveBrandImageUrl } from "@/lib/brand-logo";
import { ordinalShortDate, postedAgo } from "@/lib/jobCardLines";
import { GshScreenBackground } from "@/components/GshScreenBackground";
import { curatedListingPrimaryBadge, normalizeAgencyWebsite } from "@/lib/curated-listing-labels";
import { getExternalListingLocationLabel, stripHtmlToPlainText } from "@/lib/job-display";
import { fetchPublicExternalJobById, recordExternalApplyClick } from "@/lib/api-client";
import { openExternalUrlInApp } from "@/lib/openMarketingBrowser";
import { JobSeekerBenefitsSheet } from "@/components/JobSeekerBenefitsSheet";
import { useSignInPrompt } from "@/lib/useSignInPrompt";
import { useState } from "react";
import { STACK_HEADER_BODY_GAP } from "@/lib/screen-layout";
import { colors, fontFamily } from "@/lib/theme";
import type { ExternalJobListingPublic } from "@/types/models";

export default function ExternalJobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t, locale } = useAppCopy();
  const listingId = String(id || "");
  const { signedIn, openRegister } = useSignInPrompt();
  const [benefitsOpen, setBenefitsOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const query = useQuery({
    queryKey: ["external-job", listingId],
    queryFn: () => fetchPublicExternalJobById(listingId),
    enabled: !!listingId.trim(),
  });

  const applyMut = useMutation({
    mutationFn: async () => {
      const r = await recordExternalApplyClick(listingId);
      const url = typeof r.applyUrl === "string" ? r.applyUrl.trim() : "";
      if (!url || !/^https?:\/\//i.test(url)) {
        throw new Error("No valid apply URL for this listing.");
      }
      openExternalUrlInApp(url);
      // Signed-out job seekers see what a free account gives them when they come back.
      if (!signedIn) setBenefitsOpen(true);
    },
    onError: (e: unknown) =>
      Alert.alert(
        t("externalOpenError"),
        t("externalOpenHelp"),
        [{ text: t("ok") }]
      ),
  });

  if (!listingId.trim()) {
    return (
      <GshScreenBackground>
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
          <View style={styles.center}>
            <Ionicons name="link-outline" size={44} color={colors.borderStrong} />
            <Text style={styles.errTitle}>{t("detailInvalid")}</Text>
            <Pressable style={styles.secondaryBtn} onPress={() => router.back()} accessibilityRole="button">
              <Text style={styles.secondaryBtnText}>{t("detailBack")}</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </GshScreenBackground>
    );
  }

  if (query.isLoading) {
    return (
      <GshScreenBackground>
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.brand} />
            <Text style={styles.loadingHint}>{t("externalLoading")}</Text>
          </View>
        </SafeAreaView>
      </GshScreenBackground>
    );
  }

  if (query.isError || query.data == null) {
    return (
      <GshScreenBackground>
        <SafeAreaView style={styles.safe} edges={["bottom"]}>
          <View style={styles.center}>
            <Ionicons name="document-text-outline" size={44} color={colors.borderStrong} />
            <Text style={styles.errTitle}>{t("detailLoadError")}</Text>
            <Text style={styles.errSub}>{t("retrySupport")}</Text>
            <Pressable style={styles.secondaryBtn} onPress={() => void query.refetch()} accessibilityRole="button">
              <Text style={styles.secondaryBtnText}>{t("retry")}</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtnMuted} onPress={() => router.back()} accessibilityRole="button">
              <Text style={styles.secondaryBtnMutedText}>{t("detailBack")}</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </GshScreenBackground>
    );
  }

  const listing = query.data;
  const primaryBadge = curatedListingPrimaryBadge(listing);
  const connected = listing.sourceRelationship === "employer_connected" && primaryBadge !== "Agency";
  const rawTags = listing.mobilityTags || [];
  const noSponsorship = rawTags.some(tag => tag.trim().toLowerCase() === "no sponsorship available");
  const tags = rawTags.filter(tag => !noSponsorship || tag.trim().toLowerCase() !== "visa sponsorship");
  const support = [
    noSponsorship ? t("jobNoSponsor") : listing.sponsorshipAvailable ? t("jobSponsorship") : "",
    listing.relocationAvailable ? t("jobRelocation") : "",
  ].filter(Boolean).join(" · ");
  const location = getExternalListingLocationLabel(listing);
  const locationLabel = !location || location === "See listing for location" || location === "Location on employer site" ? t("jobLocationHint")
    : location === "Remote / hybrid — see listing" ? t("jobRemoteHint") : location;
  const agencySiteUrl = normalizeAgencyWebsite(listing.agencyWebsite);

  const tag = noSponsorship
    ? null
    : listing.sponsorshipAvailable
      ? t("jobSponsorship")
      : listing.relocationAvailable
        ? t("jobRelocation")
        : null;
  const postedLine = postedAgo(listing.externalPostedAt ?? listing.createdAt);
  const posted = postedLine?.label ?? null;
  const closes = listing.openUntilFilled ? null : ordinalShortDate(listing.expiresAt);
  const closesTile: { icon: keyof typeof Ionicons.glyphMap; big: string; small: string } | null =
    listing.openUntilFilled === true
      ? { icon: "time-outline", big: "Open", small: "until filled" }
      : closes
        ? { icon: "time-outline", big: "Closes", small: closes }
        : null;
  const [town, ...rest] = locationLabel.split(",").map((x) => x.trim());
  const facts: { icon: keyof typeof Ionicons.glyphMap; big: string; small: string }[] = [
    { icon: "location-outline", big: town || locationLabel, small: rest.join(", ") || " " },
    ...(closesTile ? [closesTile] : []),
    {
      icon: "cube-outline",
      big: "Relocation",
      small: listing.relocationAvailable ? "support offered" : "not stated in the advert",
    },
    {
      icon: "document-text-outline",
      big: "Visa",
      small: noSponsorship
        ? "no sponsorship"
        : listing.sponsorshipAvailable
          ? "sponsorship offered"
          : "not stated in the advert",
    },
  ];

  return (
    <View style={[styles.safe, { backgroundColor: colors.white }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={[styles.pad, { paddingTop: insets.top + 8 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <RoundButton icon="arrow-left" label={t("detailBack")} onPress={() => router.back()} />
        </View>
        <View style={styles.companyRow}>
          <View style={styles.logoWell}>
            <CompanyLogo
              logoUrl={resolveBrandImageUrl(listing.companyLogo)}
              companyName={listing.companyName}
              size={50}
              radius={8}
            />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.company} numberOfLines={2}>{listing.companyName}</Text>
            {posted ? (
              <Text style={styles.posted} accessibilityLabel={postedLine?.spoken}>
                {posted}
              </Text>
            ) : null}
          </View>
        </View>
        <Text style={styles.title} accessibilityRole="header">{listing.title}</Text>
        <Text style={styles.meta}>{locationLabel}</Text>
        <View style={styles.badgeRow}>
          {tag ? (
            <View style={styles.tag}>
              <View style={styles.dot} />
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ) : null}
          {primaryBadge === "Agency" ? (
            <View style={styles.plainTag}><Text style={styles.plainTagText}>{t("jobsAgency")}</Text></View>
          ) : null}
          {listing.isFeatured ? (
            <View style={styles.plainTag}><Text style={styles.plainTagText}>{t("jobsFeatured")}</Text></View>
          ) : null}
        </View>

        <View style={styles.facts}>
          {facts.map((f, i) => (
            // With three tiles, the last one spans the row so the grid never has a gap.
            <View key={f.big} style={[styles.fact, facts.length % 2 === 1 && i === facts.length - 1 && styles.factWide]}>
              <Ionicons name={f.icon} size={18} color={colors.navy} />
              <Text style={styles.factBig} numberOfLines={2}>{f.big}</Text>
              <Text style={styles.factSmall} numberOfLines={2}>{f.small}</Text>
            </View>
          ))}
        </View>

        {listing.summary ? (
          <>
            <Text style={styles.h2} accessibilityRole="header">{t("detailOverview")}</Text>
            <Text style={styles.body}>{stripHtmlToPlainText(listing.summary)}</Text>
          </>
        ) : null}

        {tags.length > 0 ? (
          <>
            <Text style={styles.h2} accessibilityRole="header">{t("detailSupport")}</Text>
            <Text style={styles.body}>{tags.map(tag => jobChipLabel(tag, locale)).join(" · ")}</Text>
          </>
        ) : null}

        {listing.agencyName ? (
          <Text style={styles.agencyLine}>{t("jobsVia", { name: listing.agencyName })}</Text>
        ) : null}

        {agencySiteUrl ? (
          <Pressable
            style={styles.agencyContactBtn}
            onPress={() => {
              try {
                openExternalUrlInApp(agencySiteUrl);
              } catch {
                /* invalid agency URL */
              }
            }}
            accessibilityRole="link"
            accessibilityLabel={t("externalAgencySite")}
          >
            <Ionicons name="business-outline" size={18} color={colors.navy} />
            <Text style={styles.agencyContactText}>{t("externalAgencySite")}</Text>
            <Ionicons name="open-outline" size={16} color={colors.text2} />
          </Pressable>
        ) : null}

        <Text style={styles.disclaimer}>{t("externalSharing")}</Text>
      </ScrollView>
      <View style={[styles.persistentBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Pressable
          onPress={() => applyMut.mutate()}
          disabled={applyMut.isPending}
          style={[styles.applyBtn, applyMut.isPending && { opacity: 0.7 }]}
          accessibilityRole="button"
          accessibilityLabel={applyMut.isError ? t("retry") : t("detailApply")}
        >
          {applyMut.isPending ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Text style={styles.applyText}>{applyMut.isError ? t("retry") : t("detailApply")}</Text>
              <Ionicons name="arrow-up-outline" size={16} color={colors.cyan} style={{ transform: [{ rotate: "45deg" }] }} />
            </>
          )}
        </Pressable>
        <Text style={[styles.persistentStatus, applyMut.isError && styles.persistentError]}>
          {applyMut.isError ? t("externalOpenHelp") : connected ? t("jobsApplyEmployer") : t("jobsApplySource")}
        </Text>
      </View>
      <JobSeekerBenefitsSheet
        visible={benefitsOpen}
        onClose={() => setBenefitsOpen(false)}
        onCreateProfile={() => {
          setBenefitsOpen(false);
          openRegister(`/external-job/${listingId}`);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  pad: {
    paddingHorizontal: 20,
    paddingTop: STACK_HEADER_BODY_GAP,
    paddingBottom: 24,
  },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, gap: 12 },
  loadingHint: { fontFamily: fontFamily.medium, fontSize: 15, color: colors.textMuted },
  errTitle: {
    color: colors.navy,
    textAlign: "center",
    fontSize: 17,
    fontFamily: fontFamily.bold,
    marginBottom: 8,
  },
  errSub: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  topBar: { flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
  companyRow: { flexDirection: "row", alignItems: "center" },
  logoWell: {
    width: 60,
    height: 60,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  company: { fontSize: 14.5, fontFamily: fontFamily.semiBold, color: colors.navy },
  posted: { marginTop: 2, fontSize: 13, fontFamily: fontFamily.medium, color: colors.text2 },
  title: { marginTop: 18, fontSize: 26, lineHeight: 31, fontFamily: fontFamily.headingStrong, color: colors.navy, letterSpacing: -0.7 },
  meta: { marginTop: 8, fontSize: 15, fontFamily: fontFamily.bold, color: colors.navy },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  tag: { flexDirection: "row", alignItems: "center", backgroundColor: colors.coralTint, borderRadius: 13, paddingHorizontal: 9, height: 26 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.coral, marginRight: 6 },
  tagText: { fontFamily: fontFamily.semiBold, fontSize: 12, color: colors.navy },
  plainTag: { borderRadius: 13, paddingHorizontal: 9, height: 26, justifyContent: "center", backgroundColor: colors.panel },
  plainTagText: { fontFamily: fontFamily.semiBold, fontSize: 12, color: colors.navy },
  facts: { marginTop: 20, flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 8, borderRadius: 22, backgroundColor: colors.paleBlue },
  fact: { width: "48.5%", flexGrow: 1, flexBasis: "45%", backgroundColor: colors.white, borderRadius: 16, padding: 14 },
  factWide: { width: "100%", flexBasis: "100%" },
  factBig: { marginTop: 10, fontSize: 15.5, fontFamily: fontFamily.heading, color: colors.navy },
  factSmall: { marginTop: 2, fontSize: 13, lineHeight: 18, fontFamily: fontFamily.regular, color: colors.text2 },
  h2: { marginTop: 26, fontSize: 20, fontFamily: fontFamily.headingStrong, color: colors.navy, letterSpacing: -0.5 },
  body: {
    marginTop: 8,
    fontSize: 15,
    fontFamily: fontFamily.regular,
    color: colors.textMarketing,
    lineHeight: 23,
  },
  agencyLine: { marginTop: 14, fontSize: 13, fontFamily: fontFamily.medium, color: colors.textMuted },
  agencyContactBtn: {
    minHeight: 44,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
    backgroundColor: colors.purpleMuted,
  },
  agencyContactText: { fontSize: 14, fontFamily: fontFamily.semiBold, color: colors.brand, flex: 1 },
  disclaimer: {
    marginTop: 18,
    fontSize: 13,
    fontFamily: fontFamily.regular,
    color: colors.textMuted,
    lineHeight: 19,
  },
  actions: { marginTop: 20, gap: 12 },
  outlineBtn: {
    minHeight: 48,
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  outlineBtnText: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.textPrimary },
  secondaryBtn: {
    minHeight: 48,
    justifyContent: "center",
    marginTop: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: colors.brand,
    backgroundColor: colors.background,
  },
  secondaryBtnText: { color: colors.brand, fontFamily: fontFamily.semiBold, fontSize: 16, textAlign: "center" },
  secondaryBtnMuted: {
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  secondaryBtnMutedText: {
    color: colors.textMuted,
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    textAlign: "center",
  },
  persistentBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  persistentCopy: { flex: 1, minWidth: 0 },
  persistentTitle: { fontSize: 13, fontFamily: fontFamily.bold, color: colors.navy },
  persistentStatus: { marginTop: 8, textAlign: "center", fontSize: 12.5, lineHeight: 17, fontFamily: fontFamily.medium, color: colors.text2 },
  applyBtn: { minHeight: 52, borderRadius: 26, backgroundColor: colors.navy, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  applyText: { fontFamily: fontFamily.semiBold, fontSize: 16, color: colors.white },
  persistentError: { color: colors.error },
  persistentButton: { minWidth: 112 },
});
