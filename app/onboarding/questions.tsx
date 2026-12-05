import { Ionicons } from "@expo/vector-icons";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import countryNames from "@/data/countryNames.json";
import { CountryFlag } from "@/components/CountryFlag";
import { Icon, type IconName } from "@/components/Icon";
import { DepthButton } from "@/components/gsh-brand";
import { GroupCard, NativeRow, RoundButton } from "@/components/native/NativeKit";
import {
  fetchCandidateCategories,
  fetchOnboardingState,
  fetchOwnProfile,
  fetchPublicExternalJobListings,
  postOnboardingChoice,
  putOnboardingAnswer,
} from "@/lib/api-client";
import { getApiErrorStatus } from "@/lib/api-error";
import { markCandidateOnboardingComplete } from "@/lib/candidate-onboarding";
import { countryDisplayName } from "@/lib/countries";
import * as C from "@/lib/onboardingCopy";
import {
  REGISTRATION_KEYS,
  START_KEYS,
  YES_NO_KEYS,
  cardCountry,
  cleanCategories,
  closeListedTitle,
  hasCategories,
  joinCountries,
  mobilityLabel,
  nextPart1,
  nextPart2,
  afterSkip,
  part1Answered,
  part2Kind,
  previousPart1,
  searchJobs,
  sortByCount,
  toggleCountry,
  totalForCountries,
  showRegulator,
  type OnboardingState,
  type Part1Answered,
  type Part1Card,
} from "@/lib/onboardingNative";
import { signupRoute } from "@/lib/onboardingFlow";
import { colors, fontFamily } from "@/lib/theme";

type Stage = "part1" | "choice" | "part2";
type Option = { key: string; label: string; sub?: string };

const PAD = 20;
const ALL_CODES = Object.keys((countryNames as { en: Record<string, string> }).en).filter((c) => /^[A-Z]{2}$/.test(c));
const nameOf = (code: string) => countryDisplayName(code, "en");
const zip = (keys: readonly string[], labels: readonly string[]): Option[] => keys.map((key, i) => ({ key, label: labels[i] }));

function matchCountries(query: string, limit = 6): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ALL_CODES.filter((code) => nameOf(code).toLowerCase().includes(q))
    .sort((a, b) => Number(!nameOf(a).toLowerCase().startsWith(q)) - Number(!nameOf(b).toLowerCase().startsWith(q)))
    .slice(0, limit);
}

/**
 * The native sign-up questions: four questions, then "The basics are done" (finish now or later),
 * then part 2, all saved through the same onboarding API as the website.
 * If the onboarding state or the set lists cannot be loaded, it falls back to today's step flow.
 */
export default function OnboardingQuestions() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const stateQ = useQuery({ queryKey: ["candidate-onboarding-state"], queryFn: fetchOnboardingState, retry: false });
  const catsQ = useQuery({ queryKey: ["candidate-categories"], queryFn: fetchCandidateCategories, retry: 1, staleTime: 60 * 60_000 });
  const profileQ = useQuery({ queryKey: ["profile", "me"], queryFn: fetchOwnProfile, retry: false });

  const [latest, setLatest] = useState<OnboardingState | null>(null);
  const state = latest ?? stateQ.data ?? null;
  const categories = useMemo(() => {
    const fromApi = cleanCategories(catsQ.data);
    return hasCategories(fromApi) ? fromApi : cleanCategories(state?.options?.categories);
  }, [catsQ.data, state]);

  const [stage, setStage] = useState<Stage | null>(null);
  const [current, setCurrent] = useState<Part1Card | null>(null);
  const [answered, setAnswered] = useState<Part1Answered | null>(null);
  const [skipped, setSkipped] = useState<Set<Part1Card>>(new Set());
  const [skipped2, setSkipped2] = useState<Set<string>>(new Set());
  const [part2Card, setPart2Card] = useState<string | null>(null);
  const [part2Value, setPart2Value] = useState<string | null>(null);

  const [job, setJob] = useState<{ familyKey: string | null; title: string | null }>({ familyKey: null, title: null });
  const [jobQuery, setJobQuery] = useState("");
  const [unlisted, setUnlisted] = useState(false);
  const [typed, setTyped] = useState("");
  const [years, setYears] = useState<string | null>(null);
  const [live, setLive] = useState<string | null>(null);
  const [liveQuery, setLiveQuery] = useState("");
  const [countries, setCountries] = useState<string[]>([]);
  const [remote, setRemote] = useState(false);
  const [anywhere, setAnywhere] = useState(false);
  const [targetQuery, setTargetQuery] = useState("");
  const [capped, setCapped] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const pending = useRef<{ card: string; value: unknown; after: "part1" | "part2" } | null>(null);
  const fellBack = useRef(false);

  const ready = stateQ.isSuccess && catsQ.isFetched && !profileQ.isLoading;

  const fallBack = () => {
    if (fellBack.current) return;
    fellBack.current = true;
    router.replace(signupRoute(2) as never);
  };

  const done = () => {
    void markCandidateOnboardingComplete();
    router.replace("/(tabs)/home");
  };

  // Today's step flow stays the fallback whenever the new flow cannot load.
  useEffect(() => {
    if (stateQ.isError) fallBack();
    else if (ready && !hasCategories(categories)) fallBack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateQ.isError, ready, categories]);

  // Work out where to start, once.
  useEffect(() => {
    if (!ready || stage || !state || !hasCategories(categories)) return;
    const a = state.answers || {};
    setJob({ familyKey: state.profileAnswers?.jobFamily ?? null, title: a.jobTitle ?? null });
    setYears(a.yearsBand ?? null);
    const profile = profileQ.data as { currentResidenceCountry?: string | null } | undefined;
    setLive(profile?.currentResidenceCountry ?? null);
    setCountries(a.targetOrder ?? []);
    setRemote(a.remoteAnywhere === true);
    setAnywhere(a.anywhere === true);
    const choice = state.timestamps?.choice ?? null;
    if (choice === "later") {
      done();
      return;
    }
    if (choice === "now") {
      const next = nextPart2(state, new Set());
      if (next) {
        setPart2Card(next);
        setStage("part2");
      } else done();
      return;
    }
    const ans = part1Answered(state, profile);
    setAnswered(ans);
    const first = nextPart1(null, ans, new Set());
    if (first) {
      setCurrent(first);
      setStage("part1");
    } else setStage("choice");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, state, categories]);

  // Live role counts beside each country on question 4, counted like the website.
  const targetCodes = useMemo(
    () => [...new Set([...categories.targetQuickCountries, ...countries])],
    [categories.targetQuickCountries, countries],
  );
  const countQs = useQueries({
    queries: targetCodes.map((code) => ({
      queryKey: ["live-role-count", code],
      staleTime: 10 * 60_000,
      enabled: stage === "part1" || stage === "choice",
      queryFn: async () => {
        const res = await fetchPublicExternalJobListings({ country: code, perPage: 1 });
        const total = Number(res?.total);
        return Number.isFinite(total) ? total : null;
      },
    })),
  });
  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    targetCodes.forEach((code, i) => {
      const v = countQs[i]?.data;
      if (typeof v === "number") out[code] = v;
    });
    return out;
  }, [targetCodes, countQs]);
  const total = totalForCountries(countries, counts);
  const phrase = joinCountries(countries.map(nameOf));

  async function save(card: string, value: unknown, after: "part1" | "part2") {
    pending.current = { card, value, after };
    setSaveError(false);
    setSaving(true);
    try {
      const next = await putOnboardingAnswer({ card, value });
      setLatest(next);
      pending.current = null;
      if (after === "part1" && answered) {
        const key = card as Part1Card;
        const nextAnswered = { ...answered, [key]: true };
        const nextSkipped = new Set(skipped);
        nextSkipped.delete(key);
        setAnswered(nextAnswered);
        setSkipped(nextSkipped);
        const n = nextPart1(key, nextAnswered, nextSkipped);
        if (n) setCurrent(n);
        else setStage("choice");
      } else {
        const n = nextPart2(next, skipped2);
        setPart2Value(null);
        if (n) setPart2Card(n);
        else done();
      }
    } catch (error) {
      if (getApiErrorStatus(error) === 401) router.replace("/login");
      else setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  async function choose(choice: "now" | "later") {
    setSaveError(false);
    setSaving(true);
    try {
      const next = await postOnboardingChoice(choice);
      setLatest(next);
      if (choice === "later") return done();
      const n = nextPart2(next, skipped2);
      if (n) {
        setPart2Card(n);
        setStage("part2");
      } else done();
    } catch (error) {
      if (getApiErrorStatus(error) === 401) router.replace("/login");
      else setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  const retry = () => {
    if (pending.current) void save(pending.current.card, pending.current.value, pending.current.after);
  };

  const unlistedReady = typed.trim().length >= 2 && Boolean(job.familyKey);
  const canContinue = (() => {
    if (stage === "part2") return Boolean(part2Value);
    if (!current) return false;
    if (current === "01-job") return unlisted ? unlistedReady : Boolean(job.familyKey);
    if (current === "02-years") return Boolean(years);
    if (current === "03-live") return Boolean(live);
    return countries.length > 0 || remote || anywhere;
  })();

  function onContinue() {
    if (!canContinue || saving) return;
    if (stage === "part2" && part2Card && part2Value) return void save(part2Card, part2Value, "part2");
    if (current === "01-job") {
      const familyKey = job.familyKey as string;
      const value = unlisted
        ? { family: familyKey, typedTitle: typed.trim() }
        : job.title
          ? { family: familyKey, title: job.title }
          : { family: familyKey };
      void save("01-job", value, "part1");
    } else if (current === "02-years") void save("02-years", years, "part1");
    else if (current === "03-live") void save("03-live", live, "part1");
    else void save("04-targets", { countries, remoteAnywhere: remote, anywhere }, "part1");
  }

  function onSkip() {
    setSaveError(false);
    pending.current = null;
    if (stage === "part2") {
      if (!part2Card) return;
      const nextSkipped = new Set(skipped2);
      nextSkipped.add(part2Card);
      setSkipped2(nextSkipped);
      setPart2Value(null);
      const n = afterSkip(state, part2Card, nextSkipped);
      if (n) setPart2Card(n);
      else done();
      return;
    }
    if (!current || !answered) return;
    const nextSkipped = new Set(skipped);
    nextSkipped.add(current);
    setSkipped(nextSkipped);
    setUnlisted(false);
    const n = nextPart1(current, answered, nextSkipped);
    if (n) setCurrent(n);
    else setStage("choice");
  }

  function onBack() {
    setSaveError(false);
    if (current === "01-job" && unlisted) return setUnlisted(false);
    const prev = current ? previousPart1(current) : null;
    if (prev) setCurrent(prev);
  }

  if (!stage) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={colors.navy} />
        <Text style={styles.loading}>{C.LOADING}</Text>
      </View>
    );
  }

  // ---- The basics are done: finish now or later ----
  if (stage === "choice") {
    const familyLabel = categories.families.find((f) => f.key === job.familyKey)?.label ?? null;
    const yearsLabel = categories.experienceBands.find((b) => b.key === years)?.label ?? null;
    const mobility = mobilityLabel({ countries: countries.length, remote, anywhere });
    const targetsLine = anywhere
      ? countries.length
        ? C.orAnywhere(phrase)
        : C.ANYWHERE
      : countries.length
        ? phrase
        : remote
          ? C.REMOTE_WORK
          : null;
    const summary: { icon: IconName; label: string; value: string | null }[] = [
      { icon: "briefcase-business", label: C.SUMMARY_WORK, value: job.title || familyLabel },
      { icon: "star", label: C.SUMMARY_EXPERIENCE, value: yearsLabel },
      { icon: "map-pin", label: C.SUMMARY_LIVES, value: live ? nameOf(live) : null },
      { icon: "globe", label: C.SUMMARY_TARGETS, value: targetsLine },
      {
        icon: "plane",
        label: C.SUMMARY_MOBILITY,
        value: mobility === "either" ? C.OPEN_TO_EITHER : mobility === "remote" ? C.REMOTE_ONLY : mobility === "moving" ? C.OPEN_TO_MOVING : null,
      },
    ];
    return (
      <View style={styles.root}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
          <View style={{ paddingHorizontal: PAD }}>
            <Text style={styles.bigTitle} accessibilityRole="header">
              {C.BASICS_DONE}
              <Text style={{ color: colors.cyan }}>.</Text>
            </Text>
            <Text style={styles.help}>{C.BASICS_SAVED}</Text>
            {total !== null && total > 0 ? (
              <View style={styles.countCard}>
                <Text style={styles.countNum}>{total}</Text>
                <Text style={styles.countText}>{C.liveRolesIn(phrase)}</Text>
              </View>
            ) : null}
            <Text style={styles.sectionLabel}>{C.SUMMARY_TITLE}</Text>
          </View>
          <GroupCard>
            {summary.map((row, i) => (
              <NativeRow key={row.label} icon={row.icon} label={row.label} sub={row.value ?? C.NOT_ANSWERED} last={i === summary.length - 1} />
            ))}
          </GroupCard>
          <Text style={[styles.note, { paddingHorizontal: PAD }]}>{C.FINISH_HELP}</Text>
          {saveError ? <ErrorLine onRetry={() => void choose("now")} /> : null}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
          <DepthButton title={C.FINISH_NOW} onPress={() => void choose("now")} variant="navy" size="lg" disabled={saving} loading={saving} />
          <DepthButton title={C.DO_LATER} onPress={() => void choose("later")} variant="secondary" size="lg" icon={null} disabled={saving} style={{ marginTop: 10 }} />
        </View>
      </View>
    );
  }

  // ---- One question per screen (part 1 and part 2) ----
  const kind = stage === "part2" ? part2Kind(part2Card) : null;
  const country = part2Card ? cardCountry(part2Card) : "";
  const progress =
    stage === "part1"
      ? { n: current ? (["01-job", "02-years", "03-live", "04-targets"] as const).indexOf(current) + 1 : 1, total: 4 }
      : state?.progress?.part === 2
        ? { n: state.progress.n, total: state.progress.total }
        : null;
  const label =
    stage === "part1" ? C.questionOf4(progress?.n ?? 1) : progress ? C.finishingQuestion(progress.n, progress.total) : null;
  const canGoBack = stage === "part1" && (Boolean(current && previousPart1(current)) || unlisted);

  let body: ReactNode = null;
  if (stage === "part1" && current === "01-job") {
    const matches = searchJobs(jobQuery, categories);
    const families = categories.families.filter((f) => f.key !== "other");
    const suggestion = unlisted ? closeListedTitle(typed, categories) : null;
    body = unlisted ? (
      <>
        <Title text={C.JOB_Q} help={C.UNLISTED_HELP} />
        <Text style={styles.fieldLabel}>{C.YOUR_JOB_TITLE}</Text>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          placeholder={C.TYPED_PLACEHOLDER}
          placeholderTextColor={colors.text2}
          style={styles.input}
          accessibilityLabel={C.YOUR_JOB_TITLE}
        />
        {suggestion ? (
          <View style={styles.suggest}>
            <Text style={styles.suggestText}>{C.didYouMean(suggestion.title)}</Text>
            <Pressable
              onPress={() => {
                setJob({ familyKey: suggestion.familyKey, title: suggestion.title });
                setUnlisted(false);
                setTyped("");
              }}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text style={styles.link}>{C.USE_THIS}</Text>
            </Pressable>
          </View>
        ) : null}
        <Text style={styles.fieldLabel}>{C.CLOSEST_FAMILY}</Text>
        <View style={styles.chips}>
          {families.map((f) => (
            <Chip key={f.key} on={job.familyKey === f.key} label={f.label} onPress={() => setJob({ familyKey: f.key, title: null })} />
          ))}
        </View>
      </>
    ) : (
      <>
        <Title text={C.JOB_Q} help={C.JOB_HELP} />
        <SearchField value={jobQuery} onChange={setJobQuery} label={C.SEARCH_JOBS} />
        <Text style={styles.listLabel}>{jobQuery.trim().length >= 2 ? C.MATCHING_JOBS : C.JOB_FAMILIES_LABEL}</Text>
        <View style={styles.listCard}>
          {jobQuery.trim().length >= 2 && matches.length === 0 ? <Text style={styles.noMatch}>{C.NO_JOB_MATCH}</Text> : null}
          {(jobQuery.trim().length >= 2
            ? matches
            : families.map((f) => ({ title: f.label, familyKey: f.key, familyLabel: f.label, isFamily: true }))
          ).map((m) => {
            const on = m.isFamily ? job.familyKey === m.familyKey && !job.title : job.title === m.title;
            return (
              <Pressable
                key={`${m.familyKey}-${m.title}`}
                onPress={() => setJob({ familyKey: m.familyKey, title: m.isFamily ? null : m.title })}
                style={styles.listRow}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
              >
                <Text style={styles.listTitle} numberOfLines={1}>
                  {m.title}
                </Text>
                {!m.isFamily ? (
                  <Text style={styles.listSub} numberOfLines={1}>
                    {m.familyLabel}
                  </Text>
                ) : null}
                {on ? <Ionicons name="checkmark-circle" size={22} color={colors.navy} /> : null}
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => {
              setUnlisted(true);
              setTyped(jobQuery.trim());
            }}
            style={[styles.listRow, { borderBottomWidth: 0 }]}
            accessibilityRole="button"
          >
            <Ionicons name="add" size={20} color={colors.coral} />
            <Text style={[styles.listTitle, { flex: 1 }]}>{C.NOT_LISTED}</Text>
          </Pressable>
        </View>
      </>
    );
  } else if (stage === "part1" && current === "02-years") {
    body = (
      <>
        <Title text={C.YEARS_Q} help={C.YEARS_HELP} />
        <Options
          label={C.YEARS_Q}
          options={categories.experienceBands.map((b) => ({ key: b.key, label: b.label, sub: b.short }))}
          value={years}
          onPick={setYears}
        />
      </>
    );
  } else if (stage === "part1" && current === "03-live") {
    const quick = categories.liveQuickCountries;
    const shown = live && !quick.includes(live) ? [live, ...quick] : quick;
    body = (
      <>
        <Title text={C.LIVE_Q} help={C.LIVE_HELP} />
        <SearchField value={liveQuery} onChange={setLiveQuery} label={C.SEARCH_COUNTRIES} />
        <CountryResults query={liveQuery} selected={live ? [live] : []} onPick={(code) => { setLive(code); setLiveQuery(""); }} />
        <View style={[styles.chips, { marginTop: 14 }]}>
          {shown.map((code) => (
            <Chip key={code} flag={code} on={live === code} label={nameOf(code)} onPress={() => setLive(code)} />
          ))}
        </View>
      </>
    );
  } else if (stage === "part1" && current === "04-targets") {
    const shown = sortByCount(targetCodes, counts);
    const pick = (code: string) => {
      const r = toggleCountry(countries, code);
      setCountries(r.list);
      setCapped(r.capped);
    };
    body = (
      <>
        <Title text={C.TARGETS_Q} help={C.TARGETS_HELP} />
        <View style={styles.chips}>
          {shown.map((code) => (
            <Chip key={code} flag={code} on={countries.includes(code)} label={nameOf(code)} count={counts[code]} onPress={() => pick(code)} />
          ))}
          <Chip icon="globe" on={remote} label={C.REMOTE_WORK} onPress={() => setRemote((v) => !v)} />
          <Chip icon="plane" on={anywhere} label={C.ANYWHERE} onPress={() => setAnywhere((v) => !v)} />
        </View>
        <View style={{ marginTop: 16 }}>
          <SearchField value={targetQuery} onChange={setTargetQuery} label={C.SEARCH_COUNTRIES} />
          <CountryResults query={targetQuery} selected={countries} onPick={(code) => { pick(code); setTargetQuery(""); }} />
        </View>
        {capped ? <Text style={styles.status}>{C.PICKED_3}</Text> : null}
        {total !== null && total > 0 ? (
          <View style={styles.countCard}>
            <Text style={styles.countNum}>{total}</Text>
            <Text style={styles.countText}>{C.liveRolesIn(phrase)}</Text>
            <Text style={styles.countNote}>{C.COUNT_NOTE}</Text>
          </View>
        ) : null}
      </>
    );
  } else if (kind === "05a-qualification") {
    body = (
      <>
        <Title text={C.QUAL_Q} help={C.QUAL_HELP} />
        <Options label={C.QUAL_Q} options={categories.highestQualifications} value={part2Value} onPick={setPart2Value} />
      </>
    );
  } else if (kind === "05b-sector") {
    body = (
      <>
        <Title text={C.SECTOR_Q} help={C.SECTOR_HELP} />
        <View style={styles.chips}>
          {categories.sectors.map((s) => (
            <Chip key={s.key} on={part2Value === s.key} label={s.label} onPress={() => setPart2Value(s.key)} />
          ))}
        </View>
      </>
    );
  } else if (kind === "05-work") {
    body = (
      <>
        <Title text={C.workQuestion(nameOf(country))} help={C.WORK_EXAMPLE} />
        <Options label={C.workQuestion(nameOf(country))} options={zip(YES_NO_KEYS, C.YES_NO)} value={part2Value} onPick={setPart2Value} />
      </>
    );
  } else if (kind === "06-visa") {
    const q = C.visaQuestion(nameOf(country));
    body = (
      <>
        <Title text={q} help={C.VISA_HELP[country]} extra={part2Value === "not_sure" ? C.NOT_SURE_NOTE : null} />
        <Options label={q} options={zip(YES_NO_KEYS, C.YES_NO)} value={part2Value} onPick={setPart2Value} />
      </>
    );
  } else if (kind === "07-start") {
    body = (
      <>
        <Title text={C.START_Q} help={C.START_HELP} />
        <Options label={C.START_Q} options={zip(START_KEYS, C.START_OPTIONS)} value={part2Value} onPick={setPart2Value} />
      </>
    );
  } else if (kind === "08-registration") {
    const q = C.registrationQuestion(nameOf(country));
    const extra = [
      showRegulator({ familyKey: job.familyKey, occupationCode: state?.answers?.occupationCode, country })
        ? C.REGULATOR[country]
        : null,
      part2Value === "decision_further_steps" ? C.REG_FURTHER : null,
    ].filter(Boolean).join(" ");
    body = (
      <>
        <Title text={q} help={C.REG_HELP} extra={extra || null} />
        <Options label={q} options={zip(REGISTRATION_KEYS, C.REG_OPTIONS)} value={part2Value} onPick={setPart2Value} />
      </>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <View style={styles.topRow}>
          {canGoBack ? <RoundButton icon="arrow-left" label="Back" onPress={onBack} /> : null}
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress ? Math.max(8, (progress.n / progress.total) * 100) : 8}%` }]} />
          </View>
          <Pressable onPress={done} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.later}>{C.SAVE_FINISH_LATER}</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {label ? <Text style={styles.qLabel}>{label}</Text> : null}
        {body}
        {saveError ? <ErrorLine onRetry={retry} /> : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
        <DepthButton
          title={saving ? C.SAVING : C.CONTINUE}
          onPress={onContinue}
          variant="navy"
          size="lg"
          icon={null}
          disabled={!canContinue || saving}
        />
        <Pressable onPress={onSkip} style={styles.skip} accessibilityRole="button" disabled={saving}>
          <Text style={styles.skipText}>{C.SKIP}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function Title({ text, help, extra }: { text: string; help?: string; extra?: string | null }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.h1} accessibilityRole="header">
        {text}
      </Text>
      {help ? <Text style={styles.help}>{help}</Text> : null}
      {extra ? <Text style={styles.extra}>{extra}</Text> : null}
    </View>
  );
}

function Options({ label, options, value, onPick }: { label: string; options: Option[]; value: string | null; onPick: (key: string) => void }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 10 }}>
      {options.map((o) => {
        const on = value === o.key;
        return (
          <Pressable
            key={o.key}
            onPress={() => onPick(o.key)}
            style={[styles.option, on && styles.optionOn]}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.optionText}>{o.label}</Text>
              {o.sub ? <Text style={styles.optionSub}>{o.sub}</Text> : null}
            </View>
            {on ? (
              <Ionicons name="checkmark-circle" size={24} color={colors.navy} />
            ) : (
              <View style={styles.radio} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

function Chip({
  label,
  on,
  onPress,
  flag,
  count,
  icon,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  flag?: string;
  count?: number;
  icon?: IconName;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, on && styles.chipOn]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={count != null ? `${label}, ${count} live roles` : label}
    >
      {flag ? <CountryFlag iso2={flag.toLowerCase()} size="sm" /> : null}
      {icon ? <Icon name={icon} size={16} color={on ? colors.white : colors.navy} strokeWidth={1.9} /> : null}
      <Text style={[styles.chipText, on && { color: colors.white }]}>{label}</Text>
      {count != null ? <Text style={[styles.chipCount, on && { color: colors.cyan }]}>{count}</Text> : null}
      {on ? <Ionicons name="checkmark" size={15} color={colors.white} /> : null}
    </Pressable>
  );
}

function SearchField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <View style={styles.search}>
      <Icon name="search" size={18} color={colors.navy} strokeWidth={1.9} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={label}
        placeholderTextColor={colors.text2}
        style={styles.searchInput}
        accessibilityLabel={label}
        autoCorrect={false}
      />
      {value ? (
        <Pressable onPress={() => onChange("")} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear">
          <Ionicons name="close-circle" size={18} color={colors.text2} />
        </Pressable>
      ) : null}
    </View>
  );
}

function CountryResults({ query, selected, onPick }: { query: string; selected: string[]; onPick: (code: string) => void }) {
  if (!query.trim()) return null;
  const rows = matchCountries(query);
  return (
    <View style={[styles.listCard, { marginTop: 8 }]}>
      {rows.length === 0 ? <Text style={styles.noMatch}>{C.NO_COUNTRY}</Text> : null}
      {rows.map((code, i) => (
        <Pressable
          key={code}
          onPress={() => onPick(code)}
          style={[styles.listRow, i === rows.length - 1 && { borderBottomWidth: 0 }]}
          accessibilityRole="button"
          accessibilityState={{ selected: selected.includes(code) }}
        >
          <CountryFlag iso2={code.toLowerCase()} size="sm" />
          <Text style={[styles.listTitle, { flex: 1 }]}>{nameOf(code)}</Text>
          {selected.includes(code) ? <Ionicons name="checkmark-circle" size={20} color={colors.navy} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

function ErrorLine({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.error}>
      <Text style={styles.errorText}>{C.SAVE_ERROR}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.link}>{C.TRY_AGAIN}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  center: { alignItems: "center", justifyContent: "center", gap: 12 },
  loading: { fontFamily: fontFamily.medium, fontSize: 14, color: colors.text2 },
  top: { paddingHorizontal: PAD, paddingBottom: 6, backgroundColor: colors.white },
  topRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.paleBlue, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3, backgroundColor: colors.cyan },
  later: { fontFamily: fontFamily.semiBold, fontSize: 13, color: colors.navy },
  scroll: { paddingHorizontal: PAD, paddingTop: 14, paddingBottom: 24 },
  qLabel: { fontFamily: fontFamily.semiBold, fontSize: 13, color: colors.text2, marginBottom: 6 },
  h1: { fontFamily: fontFamily.headingStrong, fontSize: 26, lineHeight: 31, letterSpacing: -0.7, color: colors.navy },
  bigTitle: { fontFamily: fontFamily.headingStrong, fontSize: 30, lineHeight: 35, letterSpacing: -0.9, color: colors.navy },
  help: { marginTop: 8, fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, color: colors.text2 },
  extra: { marginTop: 8, fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20, color: colors.navy },
  fieldLabel: { marginTop: 6, marginBottom: 8, fontFamily: fontFamily.semiBold, fontSize: 13, color: colors.text2 },
  input: {
    borderRadius: 14,
    backgroundColor: colors.panel,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 14 : 12,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    color: colors.navy,
    marginBottom: 14,
  },
  suggest: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 14 },
  suggestText: { flex: 1, fontFamily: fontFamily.medium, fontSize: 14, color: colors.navy },
  link: { fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.navy, textDecorationLine: "underline" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: colors.navy,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
  },
  searchInput: { flex: 1, fontFamily: fontFamily.regular, fontSize: 16, color: colors.navy, paddingVertical: 0 },
  listLabel: { marginTop: 18, marginBottom: 8, fontFamily: fontFamily.semiBold, fontSize: 13, color: colors.text2 },
  listCard: { borderRadius: 18, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, backgroundColor: colors.white },
  listRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.line },
  listTitle: { flexShrink: 1, fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.navy },
  listSub: { flex: 1, textAlign: "right", fontFamily: fontFamily.regular, fontSize: 13, color: colors.text2 },
  noMatch: { paddingVertical: 14, fontFamily: fontFamily.regular, fontSize: 14, color: colors.text2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    minHeight: 42,
    paddingHorizontal: 13,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.navy },
  chipCount: { fontFamily: fontFamily.headingStrong, fontSize: 13, color: colors.coralText },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  optionOn: { borderColor: colors.navy, borderWidth: 2, backgroundColor: colors.paleBlue, paddingHorizontal: 15 },
  optionText: { fontFamily: fontFamily.semiBold, fontSize: 15, lineHeight: 20, color: colors.navy },
  optionSub: { marginTop: 2, fontFamily: fontFamily.regular, fontSize: 13, color: colors.text2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.line },
  status: { marginTop: 12, fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.text2 },
  countCard: { marginTop: 18, borderRadius: 22, backgroundColor: colors.coralTint, padding: 18 },
  countNum: { fontFamily: fontFamily.headingStrong, fontSize: 40, lineHeight: 44, color: colors.coralText },
  countText: { marginTop: 2, fontFamily: fontFamily.headingStrong, fontSize: 17, lineHeight: 22, color: colors.navy },
  countNote: { marginTop: 8, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, color: colors.text2 },
  sectionLabel: { marginTop: 22, marginBottom: 8, fontFamily: fontFamily.semiBold, fontSize: 13, color: colors.text2 },
  note: { marginTop: 14, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 19, color: colors.text2 },
  error: { marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: "rgba(220, 38, 38, 0.06)", gap: 8 },
  errorText: { fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20, color: colors.error },
  footer: { paddingHorizontal: PAD, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white },
  skip: { minHeight: 44, alignItems: "center", justifyContent: "center", marginTop: 4 },
  skipText: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.navy },
});
