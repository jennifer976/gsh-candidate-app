import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CountryFlag } from "@/components/CountryFlag";
import { ProfileNudge } from "@/components/ProfileNudge";
import {
  CountryPhotoCard,
  CountryRail,
  JobRail,
  QuickChips,
  RoundButton,
  RowHead,
  GroupCard,
  NativeRow,
  SearchPill,
  roleCountLine,
} from "@/components/native/NativeKit";
import { COUNTRY_CARDS, useLiveRoleCounts } from "@/lib/useLiveRoleCounts";
import { GshScreenShell } from "@/components/GshScreenShell";
import { GshMark } from "@/components/gsh-brand";
import {
  fetchOwnProfile,
  fetchPublicExternalJobListings,
  fetchPublicJobs,
  fetchSavedJobs,
  fetchUnreadNotificationCount,
  saveJob,
  snoozeOnboardingPrompt,
  unsaveJob,
} from "@/lib/api-client";
import { tabBarBottomPadding } from "@/lib/android-insets";
import { useAuthStore } from "@/lib/auth-store";
import { brandLockupNavy } from "@/lib/brand-assets";
import { canonicalCountryCode, countryDisplayName } from "@/lib/countries";
import {
  GUIDE_COUNTRY_CODES,
  GUIDE_JOBS_LOCATION_BY_CODE,
} from "@/lib/guideCountryCodes";
import { hapticConfirm } from "@/lib/haptics";
import { useAppCopy } from "@/lib/i18n";
import {
  jobCardFieldsFromExternal,
  jobCardFieldsFromJob,
  type JobCardFields,
} from "@/lib/jobCardFields";
import { jobFromSavedRow } from "@/lib/job-display";
import { LineReveal, Settle } from "@/lib/motion";
import { firstMissingStep } from "@/lib/onboardingFlow";
import { openProfileStep } from "@/lib/openProfileStep";
import { getCandidateCompletionBreakdown } from "@/lib/profile-completion";
import { shouldShowNudge } from "@/lib/profileNudge";
import {
  getNudgeShownThisSession,
  markNudgeShownThisSession,
  readNotNowAt,
  writeNotNowAt,
} from "@/lib/profileNudgeSession";
import { useSignInPrompt } from "@/lib/useSignInPrompt";
import { colors, fontFamily, shadows } from "@/lib/theme";
import { authUserId } from "@/types/models";

const GUIDE_PICKER = [...GUIDE_COUNTRY_CODES]
  .map((code) => ({
    code,
    label: GUIDE_JOBS_LOCATION_BY_CODE[code] || countryDisplayName(code, "en"),
  }))
  .sort((a, b) => a.label.localeCompare(b.label, "en"));

export default function CandidateHomeScreen() {
  const { locale } = useAppCopy();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { signedIn, openSignIn, openRegister } = useSignInPrompt();
  const user = useAuthStore((s) => s.user);
  const userId = authUserId(user);
  const [search, setSearch] = useState("");
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [countryOpen, setCountryOpen] = useState(false);
  const [notNowAt, setNotNowAt] = useState<number | null>(null);
  const [nudgeReady, setNudgeReady] = useState(false);
  const [nudgeHidden, setNudgeHidden] = useState(false);
  const [nudgeActive, setNudgeActive] = useState(false);

  const jobsQuery = useQuery({
    queryKey: ["jobs", "public", "home"],
    queryFn: () => fetchPublicJobs({ page: 1, perPage: 8 }),
    staleTime: 60_000,
  });
  const noDirectJobs = jobsQuery.isSuccess && (jobsQuery.data?.data ?? []).length === 0;
  const externalJobsQuery = useQuery({
    queryKey: ["external-jobs", "public", "home"],
    queryFn: () =>
      fetchPublicExternalJobListings({
        sourceRelationship: "curated_external",
        page: 1,
        perPage: 8,
      }),
    staleTime: 60_000,
    enabled: noDirectJobs,
  });
  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: fetchOwnProfile,
    staleTime: 45_000,
    enabled: signedIn,
  });
  const notificationsQuery = useQuery({
    queryKey: ["notifications-unread"],
    queryFn: fetchUnreadNotificationCount,
    staleTime: 30_000,
    enabled: signedIn,
  });
  const savedQuery = useQuery({
    queryKey: ["saved-jobs"],
    queryFn: fetchSavedJobs,
    staleTime: 30_000,
    enabled: signedIn,
  });

  const onRefresh = useCallback(() => {
    void jobsQuery.refetch();
    if (noDirectJobs) void externalJobsQuery.refetch();
    if (!signedIn) return;
    void profileQuery.refetch();
    void notificationsQuery.refetch();
    void savedQuery.refetch();
  }, [
    externalJobsQuery,
    jobsQuery,
    noDirectJobs,
    notificationsQuery,
    profileQuery,
    savedQuery,
    signedIn,
  ]);

  const profile = signedIn
    ? (profileQuery.data as Record<string, unknown> | undefined)
    : undefined;
  const firstName =
    typeof profile?.firstName === "string" ? profile.firstName.trim() : "";
  const initials = firstName.charAt(0).toUpperCase() || "Y";
  const completion = useMemo(
    () => getCandidateCompletionBreakdown(profile, locale),
    [profile, locale],
  );

  const targetCodes = useMemo(() => {
    const raw = profile?.targetCountries;
    const list = Array.isArray(raw)
      ? raw
      : typeof raw === "string"
        ? raw.split(",")
        : [];
    return new Set(
      list
        .map((c) => canonicalCountryCode(String(c)))
        .filter((c): c is string => Boolean(c)),
    );
  }, [profile]);

  useEffect(() => {
    let alive = true;
    if (!signedIn || !userId) {
      setNotNowAt(null);
      setNudgeReady(true);
      return;
    }
    setNudgeReady(false);
    void readNotNowAt(userId).then((value) => {
      if (!alive) return;
      setNotNowAt(value);
      setNudgeReady(true);
    });
    return () => {
      alive = false;
    };
  }, [signedIn, userId]);

  const nudgeEligible =
    nudgeReady &&
    !nudgeHidden &&
    !profileQuery.isLoading &&
    Boolean(profileQuery.data) &&
    shouldShowNudge({
      signedIn,
      percent: completion.percent,
      shownThisSession: getNudgeShownThisSession(),
      notNowAt,
      now: Date.now(),
    });

  useEffect(() => {
    if (!nudgeEligible || nudgeActive || nudgeHidden) return;
    setNudgeActive(true);
    markNudgeShownThisSession();
  }, [nudgeEligible, nudgeActive, nudgeHidden]);

  const showNudge =
    (nudgeActive || nudgeEligible) && !nudgeHidden && completion.percent < 100;

  const openMissingStep = useCallback((step: number | null | undefined) => {
    openProfileStep(step, "home");
  }, []);

  const openFirstMissing = useCallback(() => {
    openMissingStep(firstMissingStep(completion.missing));
  }, [completion.missing, openMissingStep]);

  const onNudgeFinishNow = useCallback(() => {
    setNudgeHidden(true);
    setNudgeActive(false);
    markNudgeShownThisSession();
    openFirstMissing();
  }, [openFirstMissing]);

  const onNudgeNotNow = useCallback(() => {
    const now = Date.now();
    setNudgeHidden(true);
    setNudgeActive(false);
    setNotNowAt(now);
    markNudgeShownThisSession();
    if (userId) void writeNotNowAt(userId, now);
    void snoozeOnboardingPrompt();
  }, [userId]);

  const railJobs: JobCardFields[] = useMemo(() => {
    if (noDirectJobs) {
      return (externalJobsQuery.data?.data ?? [])
        .slice(0, 6)
        .map((job) => jobCardFieldsFromExternal(job, locale));
    }
    const jobs = (jobsQuery.data?.data ?? []).slice(0, 8);
    const mapped = jobs.map((job) => jobCardFieldsFromJob(job, locale));
    if (!signedIn || targetCodes.size === 0) return mapped.slice(0, 6);
    const preferred: JobCardFields[] = [];
    const rest: JobCardFields[] = [];
    for (const item of mapped) {
      const code = item.countryIso2?.toUpperCase();
      if (code && targetCodes.has(code)) preferred.push(item);
      else rest.push(item);
    }
    return [...preferred, ...rest].slice(0, 6);
  }, [
    externalJobsQuery.data,
    jobsQuery.data,
    locale,
    noDirectJobs,
    signedIn,
    targetCodes,
  ]);

  const rolesLoading =
    jobsQuery.isLoading || (noDirectJobs && externalJobsQuery.isLoading);
  const showJobsRail = rolesLoading || railJobs.length > 0;

  const savedRows = savedQuery.data ?? [];
  const savedJobIdByListingId = useMemo(() => {
    const m = new Map<string, string>();
    for (const row of savedRows) {
      const job = jobFromSavedRow(row) ?? (typeof row.job === "object" ? row.job : null);
      const jid = job?._id;
      if (jid) m.set(jid, row.id ?? row._id);
    }
    return m;
  }, [savedRows]);

  const saveMut = useMutation({
    mutationFn: (jobId: string) => saveJob(jobId),
    onSuccess: () => {
      void hapticConfirm();
      void qc.invalidateQueries({ queryKey: ["saved-jobs"] });
    },
  });
  const unsaveMut = useMutation({
    mutationFn: (savedRowId: string) => unsaveJob(savedRowId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["saved-jobs"] });
    },
  });

  const toggleSave = (listingId: string) => {
    if (!signedIn) {
      openSignIn("/(tabs)/home", { kind: "save_job", targetId: listingId });
      return;
    }
    const sid = savedJobIdByListingId.get(listingId);
    if (sid) unsaveMut.mutate(sid);
    else saveMut.mutate(listingId);
  };

  const submitSearch = () => {
    const params: Record<string, string> = {};
    if (search.trim()) params.q = search.trim();
    if (countryCode) {
      params.location =
        GUIDE_JOBS_LOCATION_BY_CODE[countryCode] ||
        countryDisplayName(countryCode, "en");
    }
    router.push({ pathname: "/(tabs)/jobs", params });
  };

  const countryLabel = countryCode
    ? GUIDE_JOBS_LOCATION_BY_CODE[countryCode] ||
      countryDisplayName(countryCode, "en")
    : "Anywhere";

  const unread = (notificationsQuery.data?.unreadCount ?? 0) > 0;
  const refreshing =
    jobsQuery.isRefetching || (signedIn && profileQuery.isRefetching);

  const liveCounts = useLiveRoleCounts().data;
  const idFromHref = (href: string) => decodeURIComponent(href.split("/").pop() ?? href);
  const railWithIds = railJobs.map((j) => ({ ...j, id: idFromHref(j.href) }));
  const mineJobs = railWithIds.filter((j) =>
    j.countryIso2 ? targetCodes.has(j.countryIso2.toUpperCase()) : false,
  );
  const showMine = signedIn && mineJobs.length > 0;
  const rowJobs = showMine ? mineJobs : railWithIds;
  const weekAgo = Date.now() - 7 * 86400000;
  const allThisWeek =
    rowJobs.length > 0 &&
    rowJobs.every((j) => j.postedAt != null && new Date(j.postedAt).getTime() >= weekAgo);
  const savedIds = new Set(savedJobIdByListingId.keys());

  const myCountryCards = COUNTRY_CARDS.filter((c) => targetCodes.has(c.code));
  const countryCards = (signedIn && myCountryCards.length > 0 ? myCountryCards : COUNTRY_CARDS)
    .map((c) => ({ ...c, count: liveCounts?.get(c.code) }))
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  const myCountriesTotal = myCountryCards.reduce(
    (sum, c) => sum + (liveCounts?.get(c.code) ?? 0),
    0,
  );
  const showMyCountries = signedIn && myCountryCards.length > 0;

  const goJobs = (params: Record<string, string>) =>
    router.push({ pathname: "/(tabs)/jobs", params });
  const chips = [
    { label: "Visa sponsorship", onPress: () => goJobs({ benefit: "Visa Sponsorship" }) },
    { label: "Relocation support", onPress: () => goJobs({ benefit: "Relocation Support" }) },
    { label: "Global remote", onPress: () => goJobs({ workMode: "remote" }) },
  ];
  const openCountry = (slug: string) => router.push(`/country/${slug}` as never);

  const countriesBlock = (
    <View style={{ marginTop: 24 }}>
      <RowHead
        title={showMyCountries ? "Your countries" : "Explore countries"}
        sub={
          showMyCountries && liveCounts
            ? `${myCountriesTotal} ${roleCountLine(myCountriesTotal)}`
            : undefined
        }
        onMore={() => router.push("/countries")}
      />
      <CountryRail>
        {countryCards.map((c) => (
          <CountryPhotoCard
            key={c.code}
            slug={c.slug}
            code={c.code}
            name={c.name}
            count={c.count}
            onPress={() => openCountry(c.slug)}
          />
        ))}
      </CountryRail>
    </View>
  );

  const perksBlock = (
    <View style={{ marginTop: 24 }}>
      <RowHead title="Perks and tools" />
      <View style={{ marginTop: 10 }}>
        <GroupCard>
          <NativeRow
            icon="gift"
            label="Relocation perks"
            sub="Offers that help with the move"
            onPress={() => router.push("/relocation-perks")}
          />
          <NativeRow
            icon="sparkles"
            label="Career toolkit"
            sub="CV check, country guides, calculators"
            onPress={() => router.push("/tools-resources")}
            last
          />
        </GroupCard>
      </View>
    </View>
  );

  const jobsBlock = showJobsRail ? (
    <View style={{ marginTop: 24 }}>
      <RowHead
        title={
          showMine
            ? "Latest in your countries"
            : allThisWeek
              ? "New this week"
              : "Latest roles"
        }
        onMore={() => router.push("/(tabs)/jobs")}
      />
      {rolesLoading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={colors.navy} />
        </View>
      ) : (
        <JobRail
          jobs={rowJobs}
          savedIds={savedIds}
          onOpen={(job) => router.push(job.href as never)}
          onToggleSave={noDirectJobs ? undefined : toggleSave}
        />
      )}
    </View>
  ) : null;

  return (
    <GshScreenShell constrainTabletWidth style={{ backgroundColor: colors.white }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: tabBarBottomPadding(insets.bottom),
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0d194e"]}
            progressBackgroundColor="#ffffff"
            tintColor="#0d194e"
          />
        }
      >
        <View style={styles.header}>
          {signedIn ? (
            <Pressable
              onPress={() => router.push("/(tabs)/profile")}
              accessibilityRole="button"
              accessibilityLabel="Your profile"
              style={styles.profileHit}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <Text style={styles.hi} numberOfLines={1}>
                {firstName ? `Hi ${firstName}` : "Hi there"}
              </Text>
            </Pressable>
          ) : (
            <>
              <Image
                source={brandLockupNavy}
                style={styles.logo}
                resizeMode="contain"
                accessibilityLabel="Global Sponsor Hub"
              />
              <View style={{ flex: 1 }} />
            </>
          )}
          {signedIn ? (
            <RoundButton
              icon="bell"
              label="Job alerts"
              dot={unread}
              onPress={() => router.push("/alerts")}
            />
          ) : (
            <Pressable
              onPress={() => openSignIn("/(tabs)/home")}
              style={styles.signIn}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
            >
              <Text style={styles.signInText}>Sign in</Text>
            </Pressable>
          )}
        </View>

        {signedIn ? (
          <>
            <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
              <SearchPill
                value={search}
                onChangeText={setSearch}
                onSubmit={submitSearch}
                onFilters={() => setCountryOpen(true)}
              />
            </View>
            <View style={{ marginTop: 10 }}>
              <QuickChips chips={chips} />
            </View>
            {showNudge ? (
              <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
                <ProfileNudge
                  percent={completion.percent}
                  onFinishNow={onNudgeFinishNow}
                  onNotNow={onNudgeNotNow}
                />
              </View>
            ) : null}
            {countriesBlock}
            {jobsBlock}
            {perksBlock}
          </>
        ) : (
          <>
            <View style={styles.welcome}>
              <GshMark size={190} color={colors.mark} style={styles.welcomeMark} />
              <LineReveal
                accessibilityLabel="Talent moves."
                lines={[
                  <Text key="1" style={styles.welcomeTitle}>
                    Talent moves<Text style={{ color: colors.cyan }}>.</Text>
                  </Text>,
                ]}
              />
              <Settle>
                <Text style={styles.welcomeLine}>
                  Visa sponsorship, relocation or global remote roles, from
                  employers hiring worldwide.
                </Text>
              </Settle>
              <View style={{ marginTop: 18 }}>
                <SearchPill
                  value={search}
                  onChangeText={setSearch}
                  onSubmit={submitSearch}
                  onFilters={() => setCountryOpen(true)}
                />
              </View>
              <View style={{ marginTop: 14, marginHorizontal: -20 }}>
                <QuickChips chips={chips} />
              </View>
            </View>
            {jobsBlock}
            {countriesBlock}
            {perksBlock}
            <View style={styles.join}>
              <Text style={styles.joinTitle} accessibilityRole="header">
                Free for job seekers. <Text style={{ color: colors.coralText }}>Always.</Text>
              </Text>
              <Text style={styles.joinBody}>
                Save roles, track applications made on Global Sponsor Hub and set up job alerts for the roles you want.
              </Text>
              <View style={styles.joinRow}>
                <Pressable
                  onPress={() => openRegister("/(tabs)/home")}
                  style={styles.joinBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Create free profile"
                >
                  <Text style={styles.joinBtnText}>Create free profile</Text>
                </Pressable>
                <Pressable
                  onPress={() => openSignIn("/(tabs)/home")}
                  accessibilityRole="button"
                  accessibilityLabel="Sign in"
                  hitSlop={8}
                >
                  <Text style={styles.joinLink}>Sign in</Text>
                </Pressable>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <Modal
        visible={countryOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCountryOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setCountryOpen(false)}
        >
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Country</Text>
            <ScrollView style={{ maxHeight: 420 }}>
              <Pressable
                onPress={() => {
                  setCountryCode(null);
                  setCountryOpen(false);
                }}
                style={styles.modalRow}
                accessibilityRole="button"
              >
                <CountryFlag iso2={null} size="sm" />
                <Text style={styles.modalRowText}>Anywhere</Text>
              </Pressable>
              {GUIDE_PICKER.map((c) => (
                <Pressable
                  key={c.code}
                  onPress={() => {
                    setCountryCode(c.code);
                    setCountryOpen(false);
                  }}
                  style={styles.modalRow}
                  accessibilityRole="button"
                >
                  <CountryFlag iso2={c.code.toLowerCase()} size="sm" />
                  <Text style={styles.modalRowText}>{c.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </GshScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, minHeight: 58 },
  profileHit: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.navy,
    borderWidth: 2,
    borderColor: colors.cyan,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: fontFamily.heading, fontSize: 16, color: colors.white },
  hi: { flex: 1, fontFamily: fontFamily.headingStrong, fontSize: 24, letterSpacing: -0.6, color: colors.navy },
  logo: { height: 32, width: 142 },
  signIn: { minHeight: 44, paddingHorizontal: 4, justifyContent: "center" },
  signInText: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.navy },
  welcome: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: colors.paleBlue,
    borderRadius: 28,
    padding: 20,
    overflow: "hidden",
  },
  welcomeMark: { position: "absolute", right: -58, top: -62 },
  welcomeTitle: { fontFamily: fontFamily.headingStrong, fontSize: 36, lineHeight: 40, letterSpacing: -1.4, color: colors.navy },
  welcomeLine: { marginTop: 8, maxWidth: 262, fontFamily: fontFamily.medium, fontSize: 14.5, lineHeight: 21, color: colors.navy },
  loadingRow: { height: 232, alignItems: "center", justifyContent: "center" },
  join: { marginHorizontal: 16, marginTop: 24, marginBottom: 8, backgroundColor: colors.coralTint, borderRadius: 24, padding: 20 },
  joinTitle: { fontFamily: fontFamily.headingStrong, fontSize: 21, lineHeight: 25, letterSpacing: -0.5, color: colors.navy },
  joinBody: { marginTop: 8, fontFamily: fontFamily.regular, fontSize: 14.5, lineHeight: 21, color: colors.text2 },
  joinRow: { flexDirection: "row", alignItems: "center", marginTop: 16, gap: 18 },
  joinBtn: { flex: 1, minHeight: 48, borderRadius: 24, backgroundColor: colors.navy, alignItems: "center", justifyContent: "center" },
  joinBtnText: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.white },
  joinLink: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.navy, textDecorationLine: "underline", textDecorationColor: colors.cyan },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(13,25,78,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 18,
    color: colors.navy,
    marginBottom: 12,
  },
  modalRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  modalRowText: {
    fontFamily: fontFamily.medium,
    fontSize: 16,
    color: colors.navy,
  },
});
