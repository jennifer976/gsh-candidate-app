import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { useAppCopy } from "@/lib/i18n";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/components/Icon";
import { JobCardSkeleton } from "@/components/SkeletonLoader";
import { GshScreenShell } from "@/components/GshScreenShell";
import { DepthButton } from "@/components/gsh-brand";
import { JobCard } from "@/components/v3/JobCard";
import {
  JobsFilterSheet,
  type JobsFilterDraft,
} from "@/components/v3/JobsFilterSheet";
import { tabBarBottomPadding } from "@/lib/android-insets";
import {
  fetchPublicExternalJobListings,
  fetchPublicJobs,
  fetchSavedJobs,
  saveJob,
  unsaveJob,
} from "@/lib/api-client";
import { hapticConfirm } from "@/lib/haptics";
import {
  jobCardFieldsFromExternal,
  jobCardFieldsFromJob,
} from "@/lib/jobCardFields";
import { useSignInPrompt } from "@/lib/useSignInPrompt";
import { colors, fontFamily, shadows } from "@/lib/theme";
import {
  buildOneJobsList,
  fetchAllPages,
  isFeaturedEntry,
  isPostedOnHub,
  type JobsListEntry,
} from "@/lib/jobsOneList";
import type { Job } from "@/types/models";

type SortMode = "newest" | "salary";

type ListRow =
  | { kind: "search" }
  | { kind: "meta" }
  | { kind: "job"; entry: JobsListEntry };

function countActiveFilters(draft: JobsFilterDraft): number {
  return (
    (draft.location.trim() ? 1 : 0) +
    (draft.mobility ? 1 : 0) +
    (draft.workMode ? 1 : 0)
  );
}

export default function JobsTabScreen() {
  const { t, locale, intlLocale } = useAppCopy();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { signedIn, openSignIn } = useSignInPrompt();
  const params = useLocalSearchParams<{
    q?: string;
    location?: string;
    benefit?: string;
    workMode?: string;
  }>();
  const qc = useQueryClient();

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [workModeFilter, setWorkModeFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [mobilityFilter, setMobilityFilter] = useState("");
  const [visaRouteFilter, setVisaRouteFilter] = useState("");
  const [draft, setDraft] = useState<JobsFilterDraft>({
    location: "",
    mobility: "",
    workMode: "",
  });

  useEffect(() => {
    if (typeof params.q === "string") setQ(params.q.trim());
    if (typeof params.location === "string")
      setLocationFilter(params.location.trim());
    if (typeof params.benefit === "string")
      setMobilityFilter(params.benefit.trim());
    if (typeof params.workMode === "string") {
      setWorkModeFilter(
        ["remote", "hybrid", "onsite"].includes(params.workMode)
          ? params.workMode
          : "",
      );
    }
  }, [params.q, params.location, params.benefit, params.workMode]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 400);
    return () => clearTimeout(timer);
  }, [q]);

  const hubJobsQuery = useQuery({
    queryKey: [
      "public-jobs",
      "one-list",
      debouncedQ,
      locationFilter,
      mobilityFilter,
      workModeFilter,
      visaRouteFilter,
    ],
    queryFn: () =>
      fetchAllPages((page) =>
        fetchPublicJobs({
          q: debouncedQ || undefined,
          location: locationFilter.trim() || undefined,
          benefit: mobilityFilter.trim() || undefined,
          workMode: workModeFilter || undefined,
          visaRoute: visaRouteFilter.trim() || undefined,
          page,
          perPage: 50,
        }),
      ),
    staleTime: 60_000,
  });

  // Every external listing, as the website jobs page loads them (no source filter).
  const externalJobsQuery = useQuery({
    queryKey: [
      "external-job-listings",
      "one-list",
      debouncedQ,
      locationFilter,
      mobilityFilter,
      workModeFilter,
    ],
    queryFn: () =>
      fetchAllPages((page) =>
        fetchPublicExternalJobListings({
          q: debouncedQ || undefined,
          location: locationFilter.trim() || undefined,
          benefit: mobilityFilter || undefined,
          workMode: workModeFilter || undefined,
          page,
          perPage: 50,
        }),
      ),
    staleTime: 60_000,
  });

  // Agency roles submitted on Global Sponsor Hub, which the website puts with its own roles.
  const agencyJobsQuery = useQuery({
    queryKey: [
      "external-job-listings",
      "agency-submitted",
      debouncedQ,
      locationFilter,
      mobilityFilter,
      workModeFilter,
    ],
    queryFn: () =>
      fetchAllPages((page) =>
        fetchPublicExternalJobListings({
          q: debouncedQ || undefined,
          location: locationFilter.trim() || undefined,
          benefit: mobilityFilter || undefined,
          workMode: workModeFilter || undefined,
          sourceType: "agency_submitted",
          page,
          perPage: 50,
        }),
      ),
    staleTime: 60_000,
  });

  // Preview count for the filter sheet: the same one list, with the draft filters.
  const draftPreviewQuery = useQuery({
    queryKey: [
      "jobs-filter-preview",
      debouncedQ,
      draft.location,
      draft.mobility,
      draft.workMode,
      visaRouteFilter,
    ],
    enabled: filterOpen,
    queryFn: async () => {
      const common = {
        q: debouncedQ || undefined,
        location: draft.location.trim() || undefined,
        benefit: draft.mobility.trim() || undefined,
        workMode: draft.workMode || undefined,
      };
      const [direct, external, agency] = await Promise.all([
        fetchAllPages((page) =>
          fetchPublicJobs({ ...common, visaRoute: visaRouteFilter.trim() || undefined, page, perPage: 50 }),
        ),
        fetchAllPages((page) => fetchPublicExternalJobListings({ ...common, page, perPage: 50 })),
        fetchAllPages((page) =>
          fetchPublicExternalJobListings({ ...common, sourceType: "agency_submitted", page, perPage: 50 }),
        ),
      ]);
      return buildOneJobsList(direct.data, external.data, agency.data, "newest").length;
    },
    staleTime: 15_000,
  });

  const savedJobsQuery = useQuery({
    queryKey: ["saved-jobs"],
    queryFn: fetchSavedJobs,
    enabled: signedIn,
    staleTime: 60_000,
  });

  const saveJobMut = useMutation({
    mutationFn: (jobId: string) => saveJob(jobId),
    onSuccess: () => {
      void hapticConfirm();
      void qc.invalidateQueries({ queryKey: ["saved-jobs"] });
      void qc.invalidateQueries({
        queryKey: ["analytics", "candidate-dashboard"],
      });
    },
    onError: () => Alert.alert(t("jobsSaveError"), t("jobsActionError")),
  });

  const unsaveJobMut = useMutation({
    mutationFn: (savedRowId: string) => unsaveJob(savedRowId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["saved-jobs"] });
      void qc.invalidateQueries({
        queryKey: ["analytics", "candidate-dashboard"],
      });
    },
    onError: () => Alert.alert(t("jobsUpdateError"), t("jobsActionError")),
  });

  const savedJobIdByListingId = useMemo(() => {
    const m = new Map<string, string>();
    for (const row of savedJobsQuery.data ?? []) {
      const jobRef = row.job ?? row.jobId;
      const jid =
        typeof jobRef === "string" ? jobRef : (jobRef?._id ?? jobRef?.id);
      const savedRowId = row.id ?? row._id;
      if (jid && savedRowId) m.set(jid, savedRowId);
    }
    return m;
  }, [savedJobsQuery.data]);

  const listRows = useMemo(
    () =>
      buildOneJobsList(
        hubJobsQuery.data?.data ?? [],
        externalJobsQuery.data?.data ?? [],
        agencyJobsQuery.data?.data ?? [],
        sortMode,
      ),
    [hubJobsQuery.data, externalJobsQuery.data, agencyJobsQuery.data, sortMode],
  );

  const listBootloading =
    (hubJobsQuery.isLoading && !hubJobsQuery.data) ||
    (externalJobsQuery.isLoading && !externalJobsQuery.data) ||
    (agencyJobsQuery.isLoading && !agencyJobsQuery.data);
  // Only an error from every source leaves the list empty; one failed source still shows the others.
  const activeError = hubJobsQuery.isError && externalJobsQuery.isError && agencyJobsQuery.isError;

  const onRefresh = useCallback(() => {
    setPullRefreshing(true);
    void Promise.all([
      hubJobsQuery.refetch(),
      externalJobsQuery.refetch(),
      agencyJobsQuery.refetch(),
      ...(signedIn ? [savedJobsQuery.refetch()] : []),
    ]).finally(() => setPullRefreshing(false));
  }, [hubJobsQuery, externalJobsQuery, agencyJobsQuery, savedJobsQuery, signedIn]);

  const resultCount = listBootloading || activeError ? null : listRows.length;

  const appliedFilters: JobsFilterDraft = {
    location: locationFilter,
    mobility: mobilityFilter,
    workMode: workModeFilter,
  };
  const filterCount = countActiveFilters(appliedFilters);
  const narrowed = Boolean(debouncedQ) || filterCount > 0;

  const previewCount = typeof draftPreviewQuery.data === "number" ? draftPreviewQuery.data : null;

  const openFilters = useCallback(() => {
    setDraft({
      location: locationFilter,
      mobility: mobilityFilter,
      workMode: workModeFilter,
    });
    setFilterOpen(true);
  }, [locationFilter, mobilityFilter, workModeFilter]);

  const clearFiltersOnly = useCallback(() => {
    setLocationFilter("");
    setMobilityFilter("");
    setWorkModeFilter("");
    setVisaRouteFilter("");
    setDraft({ location: "", mobility: "", workMode: "" });
  }, []);

  const clearAllFilters = useCallback(() => {
    setQ("");
    clearFiltersOnly();
  }, [clearFiltersOnly]);

  const applyDraft = useCallback(() => {
    setLocationFilter(draft.location);
    setMobilityFilter(draft.mobility);
    setWorkModeFilter(draft.workMode);
    setFilterOpen(false);
  }, [draft]);

  const workModeChipLabel =
    workModeFilter === "remote"
      ? "Remote"
      : workModeFilter === "hybrid"
        ? "Hybrid"
        : workModeFilter === "onsite"
          ? "On-site"
          : "Work mode";

  const countryChipLabel = locationFilter.trim() || "Country";

  const locationSuffix = locationFilter.trim()
    ? ` in ${locationFilter.trim()}`
    : " everywhere";

  const toggleSort = () =>
    setSortMode((s) => (s === "newest" ? "salary" : "newest"));

  const listData: ListRow[] = useMemo(() => {
    const head: ListRow[] = [{ kind: "search" }, { kind: "meta" }];
    if (activeError || listBootloading) return head;
    return [
      ...head,
      ...listRows.map((entry) => ({
        kind: "job" as const,
        entry,
      })),
    ];
  }, [activeError, listBootloading, listRows]);

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <View style={styles.headerTop}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.largeTitle} accessibilityRole="header">
            Jobs<Text style={{ color: colors.cyan }}>.</Text>
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/alerts")}
          style={styles.alertsButton}
          accessibilityRole="button"
          accessibilityLabel="Job alerts"
        >
          <Icon name="bell" size={20} color={colors.navy} strokeWidth={1.9} />
        </Pressable>
      </View>

    </View>
  );

  const renderSearch = () => (
    <View style={styles.stickyBlock}>
      <View style={styles.searchRow}>
        <View style={styles.searchPill}>
          <Icon name="search" size={20} color={colors.text2} strokeWidth={1.8} />
          <TextInput
            style={styles.searchInput}
            placeholder="Job title, skill or company"
            placeholderTextColor={colors.muted}
            value={q}
            onChangeText={setQ}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search jobs"
          />
          {q.length > 0 ? (
            <Pressable
              onPress={() => setQ("")}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearSearchHit}
            >
              <Icon name="x" size={18} color={colors.muted} strokeWidth={1.8} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={openFilters}
          style={styles.filterBtn}
          accessibilityRole="button"
          accessibilityLabel="Filters"
        >
          <Icon name="sliders-horizontal" size={22} color={colors.white} strokeWidth={1.8} />
          {filterCount > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{filterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );

  const renderMeta = () => (
    <View style={styles.metaBlock}>
      <View style={styles.chipFadeHost}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {(
            [
              {
                id: "visa",
                label: "Visa sponsorship",
                active: mobilityFilter === "Visa Sponsorship",
                onPress: () =>
                  setMobilityFilter((v) =>
                    v === "Visa Sponsorship" ? "" : "Visa Sponsorship",
                  ),
              },
              {
                id: "relocation",
                label: "Relocation support",
                active: mobilityFilter === "Relocation Support",
                onPress: () =>
                  setMobilityFilter((v) =>
                    v === "Relocation Support" ? "" : "Relocation Support",
                  ),
              },
              {
                id: "remote",
                label: "Global remote",
                active: workModeFilter === "remote",
                onPress: () =>
                  setWorkModeFilter((v) => (v === "remote" ? "" : "remote")),
              },
            ] as const
          ).map((chip) => (
            <Pressable
              key={chip.id}
              onPress={chip.onPress}
              style={[styles.quickChip, chip.active && styles.quickChipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: chip.active }}
            >
              <Text
                style={[
                  styles.quickChipText,
                  chip.active && styles.quickChipTextOn,
                ]}
              >
                {chip.label}
              </Text>
            </Pressable>
          ))}
          <Pressable
            onPress={openFilters}
            style={[
              styles.quickChip,
              Boolean(locationFilter.trim()) && styles.quickChipOn,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Country"
          >
            <Text
              style={[
                styles.quickChipText,
                Boolean(locationFilter.trim()) && styles.quickChipTextOn,
              ]}
              numberOfLines={1}
            >
              {countryChipLabel}
            </Text>
            <Icon
              name="chevron-down"
              size={16}
              color={locationFilter.trim() ? colors.white : colors.navy}
              strokeWidth={1.8}
            />
          </Pressable>
          <Pressable
            onPress={openFilters}
            style={[
              styles.quickChip,
              Boolean(workModeFilter) && styles.quickChipOn,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Work mode"
          >
            <Text
              style={[
                styles.quickChipText,
                Boolean(workModeFilter) && styles.quickChipTextOn,
              ]}
              numberOfLines={1}
            >
              {workModeChipLabel}
            </Text>
            <Icon
              name="chevron-down"
              size={16}
              color={workModeFilter ? colors.white : colors.navy}
              strokeWidth={1.8}
            />
          </Pressable>
        </ScrollView>
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(243,245,249,0)", "#f3f5f9"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.chipFade}
        />
      </View>

      <View style={styles.resultsRow}>
        <View style={styles.resultsTextWrap}>
          {resultCount != null ? (
            <Text style={styles.resultsLine}>
              <Text style={styles.resultsCount}>
                {resultCount === 1
                  ? "1 role"
                  : `${new Intl.NumberFormat(intlLocale).format(resultCount)} roles`}
              </Text>
              <Text style={styles.resultsWhere}>{locationSuffix}</Text>
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={toggleSort}
          style={styles.sortHit}
          accessibilityRole="button"
          accessibilityLabel={
            sortMode === "newest" ? "Newest" : "Highest salary"
          }
        >
          <Text style={styles.sortText}>
            {sortMode === "newest" ? "Newest" : "Highest salary"}
          </Text>
          <Icon name="chevron-down" size={16} color={colors.navy} strokeWidth={1.8} />
        </Pressable>
      </View>

      {listBootloading ? (
        <View style={styles.skeletonList}>
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </View>
      ) : null}

      {activeError ? (
        <View style={styles.errorWrap}>
          <Text style={styles.emptyTitle}>{t("jobsError")}</Text>
          <Text style={styles.emptyBody}>{t("newsErrorHelp")}</Text>
          <DepthButton
            title={t("retry")}
            onPress={() => {
              void hubJobsQuery.refetch();
              void externalJobsQuery.refetch();
              void agencyJobsQuery.refetch();
            }}
            variant="navy"
            size="md"
            icon={null}
          />
        </View>
      ) : null}

      {!listBootloading && !activeError && listRows.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyTile}>
            <Icon name="search" size={26} color={colors.text2} strokeWidth={1.8} />
          </View>
          <Text style={styles.emptyTitle}>No roles match yet</Text>
          <Text style={styles.emptyBody}>
            Try fewer filters or a different search.
          </Text>
          {narrowed ? (
            <Pressable
              onPress={clearAllFilters}
              style={styles.ghostHit}
              accessibilityRole="button"
              accessibilityLabel="Clear all filters"
            >
              <Text style={styles.ghostText}>Clear all filters</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <GshScreenShell constrainTabletWidth style={styles.shell}>
      <FlatList
        data={listData}
        keyExtractor={(item, index) => {
          if (item.kind === "search") return "search";
          if (item.kind === "meta") return "meta";
          return `${item.entry.source}-${item.entry.job._id}` || `job-${index}`;
        }}
        stickyHeaderIndices={[0]}
        ListHeaderComponent={header}
        style={styles.listFlex}
        refreshControl={
          <RefreshControl
            refreshing={pullRefreshing}
            onRefresh={onRefresh}
            colors={["#0d194e"]}
            progressBackgroundColor="#ffffff"
            tintColor="#0d194e"
          />
        }
        contentContainerStyle={{
          paddingBottom: tabBarBottomPadding(insets.bottom),
        }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => {
          if (item.kind === "search") return renderSearch();
          if (item.kind === "meta") return renderMeta();

          const entry = item.entry;
          const direct = entry.source === "direct";
          const fields = direct
            ? jobCardFieldsFromJob(entry.job, locale)
            : jobCardFieldsFromExternal(entry.job, locale);
          const jobId = entry.job._id;
          const postedOnHub = isPostedOnHub(entry);
          const featured = postedOnHub && isFeaturedEntry(entry);
          const savedRowId = savedJobIdByListingId.get(jobId);
          const cardIndex = Math.max(0, index - 2);

          return (
            <View style={styles.listRow}>
              <JobCard
                index={cardIndex}
                title={fields.title}
                company={fields.company}
                logoUrl={fields.logoUrl}
                countryIso2={fields.countryIso2}
                countryLabel={fields.countryLabel}
                locationLabel={fields.locationLabel}
                remote={fields.remote}
                salaryLabel={fields.salaryLabel}
                visaSponsorship={fields.visaSponsorship}
                relocationSupport={fields.relocationSupport}
                remoteTag={fields.remoteTag}
                jobType={fields.jobType}
                postedLabel={fields.postedLabel}
                postedSpoken={fields.postedSpoken}
                saved={Boolean(savedRowId)}
                onPress={() => router.push(fields.href as never)}
                boardTag={featured ? "featured" : postedOnHub ? "posted" : null}
                onToggleSave={
                  direct
                    ? () => {
                        if (!signedIn) {
                          openSignIn("/(tabs)/jobs", {
                            kind: "save_job",
                            targetId: jobId,
                          });
                          return;
                        }
                        if (savedRowId) unsaveJobMut.mutate(savedRowId);
                        else saveJobMut.mutate(jobId);
                      }
                    : undefined
                }
              />
            </View>
          );
        }}
      />

      <JobsFilterSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        draft={draft}
        onChangeDraft={setDraft}
        onClearAll={clearFiltersOnly}
        onShow={applyDraft}
        resultCount={previewCount}
      />
    </GshScreenShell>
  );
}

const styles = StyleSheet.create({
  shell: { backgroundColor: colors.white },
  listFlex: { flex: 1 },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 48,
  },
  largeTitle: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 30,
    letterSpacing: -0.9,
    color: colors.navy,
  },
  alertsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentTrack: {
    marginTop: 16,
    backgroundColor: colors.panel,
    borderRadius: 14,
    padding: 4,
    flexDirection: "row",
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentOn: {
    backgroundColor: colors.white,
    shadowColor: "#0d194e",
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.text2,
    textAlign: "center",
  },
  segmentTextOn: { color: colors.navy },
  stickyBlock: {
    backgroundColor: colors.white,
    paddingTop: 12,
    paddingBottom: 2,
    paddingHorizontal: 16,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchPill: {
    flex: 1,
    minWidth: 0,
    height: 56,
    borderRadius: 999,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...shadows.card,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.medium,
    fontSize: 16,
    color: colors.navy,
    paddingVertical: 0,
  },
  clearSearchHit: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 4,
    backgroundColor: colors.cyan,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    color: colors.navy,
  },
  metaBlock: {
    backgroundColor: colors.white,
    paddingBottom: 8,
  },
  chipFadeHost: { position: "relative" },
  chipRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  chipFade: {
    position: "absolute",
    top: 12,
    right: 0,
    bottom: 8,
    width: 32,
  },
  quickChip: {
    height: 44,
    borderRadius: 999,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    ...shadows.card,
  },
  quickChipOn: { backgroundColor: colors.navy },
  quickChipText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.navy,
  },
  quickChipTextOn: { color: colors.white },
  resultsRow: {
    marginTop: 4,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  resultsTextWrap: { flex: 1, minWidth: 0 },
  resultsLine: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    color: colors.text2,
  },
  resultsCount: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.navy,
  },
  resultsWhere: {
    fontFamily: fontFamily.medium,
    fontSize: 15,
    color: colors.text2,
  },
  fallbackHint: {
    marginTop: 2,
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.muted,
  },
  sortHit: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 4,
  },
  sortText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
    color: colors.navy,
  },
  listRow: { paddingHorizontal: 16 },
  skeletonList: { paddingHorizontal: 16, paddingTop: 12 },
  paginationLoader: { paddingVertical: 22, alignItems: "center" },
  emptyWrap: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 16,
    gap: 10,
  },
  emptyTile: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.card,
  },
  emptyTitle: {
    fontFamily: fontFamily.heading,
    fontSize: 18,
    color: colors.navy,
    textAlign: "center",
  },
  emptyBody: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text2,
    textAlign: "center",
  },
  ghostHit: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  ghostText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.navy,
    textDecorationLine: "underline",
  },
  errorWrap: {
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 12,
    alignItems: "center",
  },
});
