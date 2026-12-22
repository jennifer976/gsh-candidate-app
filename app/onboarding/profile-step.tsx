import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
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
import { Icon } from "@/components/Icon";
import { DepthButton } from "@/components/gsh-brand";
import {
  fetchOnboardingState,
  fetchOccupationTitles,
  putOnboardingProfileStep,
  type ProfileStepRole,
} from "@/lib/api-client";
import { getApiErrorStatus } from "@/lib/api-error";
import { brandLockupNavy } from "@/lib/brand-assets";
import { markCandidateOnboardingComplete } from "@/lib/candidate-onboarding";
import { countryDisplayName } from "@/lib/countries";
import { SKILLS_DATA } from "@/lib/skills-data";
import { colors, fontFamily } from "@/lib/theme";

type Search = typeof import("@/lib/occupations/search");
type RoleSuggestion = import("@/lib/occupations/search").RoleSuggestion;

const MIN_SKILLS = 3;
const MAX_SKILLS = 5;
const MAX_COUNTRIES = 12;
const SUGGESTED_COUNTRIES = ["DE", "NO", "AU", "NL"];
const ALL_SKILLS = Array.from(new Set(Object.values(SKILLS_DATA).flat()));
const ALL_CODES = Object.keys((countryNames as { en: Record<string, string> }).en).filter((c) => /^[A-Z]{2}$/.test(c));
const nameOf = (code: string) => countryDisplayName(code, "en");

export type RightToWork = "needs_sponsorship" | "has_right" | "both";
const RIGHT_TO_WORK: { key: RightToWork; label: string }[] = [
  { key: "needs_sponsorship", label: "I need visa sponsorship" },
  { key: "has_right", label: "I already have the right to work in my target countries" },
  { key: "both", label: "Both, depending on the country" },
];

type CatalogueRole = { code: string; label: string; aliases: string[] };
let CATALOGUE: CatalogueRole[] = [];

const normalise = (value: string) =>
  value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim().replace(/\s+/g, " ");

/** Same everyday-title rule as the website profile step. */
function displayTitleFor(code: string | undefined, label: string, typed: string): string {
  const role = code ? CATALOGUE.find((item) => item.code === code) : CATALOGUE.find((item) => item.label === label);
  if (!role) return label;
  const t = normalise(typed);
  if (t) {
    const alias = role.aliases.find((a) => normalise(a) === t);
    if (alias) return alias.replace(/\s*\([^)]*\)\s*$/, "").trim();
    if (normalise(role.label) === t) return role.label;
  }
  const words = label.split(" ");
  const last = words[words.length - 1];
  if (/[^s]s$/.test(last) && !/(ss|us|is)$/.test(last)) {
    const singular = [...words.slice(0, -1), last.slice(0, -1)].join(" ");
    const hit = role.aliases.find((a) => normalise(a) === normalise(singular));
    if (hit) return hit;
  }
  return label;
}

function rankSuggestions(search: Search, query: string): RoleSuggestion[] {
  const q = normalise(query);
  const found = search.roleSuggestions(query, 20);
  const singular = (label: string) => displayTitleFor(undefined, label, "");
  const score = (item: RoleSuggestion) => {
    const role = CATALOGUE.find((r) => r.code === item.code);
    const names = [item.label, singular(item.label)].map(normalise);
    const aliases = (role?.aliases || []).map(normalise);
    if (names.some((t) => t === q) || aliases.some((t) => t === q)) return 0;
    if (names.some((t) => t.startsWith(q))) return 1;
    if (aliases.some((t) => t.startsWith(q))) return 2;
    if ([...names, ...aliases].some((t) => t.split(" ").some((w) => w.startsWith(q)))) return 3;
    return 4;
  };
  const seen = new Set<string>();
  return found
    .map((item, index) => ({ item, index, s: score(item) }))
    .sort((a, b) => a.s - b.s || a.index - b.index)
    .map(({ item }) => ({ ...item, label: displayTitleFor(item.code, item.label, query) }))
    .filter((item) => {
      const key = normalise(item.label);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
}

/** Slashes, bars and ampersands mean two titles. */
const titleHasSeveralRoles = (value: string) => /[/|&]/.test(value);

/** Keeps a library role when the typed title already exists; otherwise the typed title goes for review. */
function titleToKeep(query: string, results: RoleSuggestion[], saved: string[]): (ProfileStepRole & { pendingApproval: boolean }) | null {
  const label = query.trim().replace(/\s+/g, " ");
  if (label.length < 2 || label.length > 240) return null;
  const n = normalise(label);
  const exact = results.filter((item) => item.reason === "exact" || normalise(item.label) === n);
  if (exact.length === 1) return { scheme: "ONET", code: exact[0].code, label: exact[0].label, pendingApproval: false };
  const savedHit = saved.find((title) => normalise(title) === n);
  if (savedHit) return { scheme: "free_text", label: savedHit.trim(), pendingApproval: true };
  if (exact.length > 1) return null;
  return { scheme: "free_text", label, pendingApproval: true };
}

function canAddOwnTitle(query: string, results: RoleSuggestion[], saved: string[]): boolean {
  const choice = titleToKeep(query, results, saved);
  if (!choice || choice.scheme !== "free_text") return false;
  if (saved.some((title) => normalise(title) === normalise(query))) return false;
  return normalise(choice.label) === normalise(query);
}

function matchCountries(query: string, exclude: string[]): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ALL_CODES.filter((code) => !exclude.includes(code) && nameOf(code).toLowerCase().includes(q))
    .sort((a, b) => Number(!nameOf(a).toLowerCase().startsWith(q)) - Number(!nameOf(b).toLowerCase().startsWith(q)))
    .slice(0, 8);
}

/**
 * The one-screen job seeker profile step, the same five questions and wording as the website.
 * Shown right after sign-up. Saves to PUT /candidate/onboarding/profile-step.
 */
export default function ProfileStepScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const stateQ = useQuery({ queryKey: ["candidate-onboarding-state"], queryFn: fetchOnboardingState, retry: false });

  const [role, setRole] = useState<ProfileStepRole | null>(null);
  const [rolePending, setRolePending] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [remote, setRemote] = useState(false);
  const [rightToWork, setRightToWork] = useState<RightToWork | null>(null);
  const [optIn, setOptIn] = useState(false);
  const filled = useRef(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Fill in answers already saved, including older answers the backend maps into profileStep.
  useEffect(() => {
    const saved = stateQ.data?.profileStep;
    if (filled.current || !saved) return;
    filled.current = true;
    if (saved.role?.label) {
      const { scheme, code, label, schemeVersion } = saved.role;
      setRole({ scheme: scheme || "free_text", label, ...(code ? { code } : {}), ...(schemeVersion ? { schemeVersion } : {}) });
      setRolePending(saved.role.scheme === "free_text");
    }
    setSkills((saved.skills || []).filter((s) => s && s.trim()).slice(0, MAX_SKILLS));
    setCountries(Array.from(new Set((saved.countries || []).filter(Boolean))).slice(0, MAX_COUNTRIES));
    setRemote(saved.remoteAnywhere === true);
    setRightToWork(saved.rightToWork ?? null);
    setOptIn(saved.optIn === true);
  }, [stateQ.data]);

  const signedOut = stateQ.isError && getApiErrorStatus(stateQ.error) === 401;

  const answered = [
    Boolean(role),
    skills.length >= MIN_SKILLS,
    countries.length > 0 || remote,
    Boolean(rightToWork),
    optIn,
  ].filter(Boolean).length;

  const leave = () => {
    void markCandidateOnboardingComplete();
    router.replace("/(tabs)/jobs");
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await putOnboardingProfileStep({
        role: role ? { ...role, pendingApproval: rolePending } : null,
        skills,
        countries,
        remoteAnywhere: remote,
        rightToWork,
        optIn,
      });
      leave();
    } catch (error) {
      const status = getApiErrorStatus(error);
      if (status === 401) router.replace("/login");
      else setSaveError("Your profile did not save. Please try again.");
      setSaving(false);
    }
  };

  if (stateQ.isLoading) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={colors.navy} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Image source={brandLockupNavy} style={styles.logo} resizeMode="contain" accessibilityLabel="Global Sponsor Hub" />
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 24) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {signedOut ? (
            <Text style={styles.error} accessibilityRole="alert">
              You have been signed out.{" "}
              <Text style={styles.link} onPress={() => router.replace("/login")}>Sign in</Text>
            </Text>
          ) : null}
          {stateQ.isError && !signedOut ? (
            <Text style={styles.error} accessibilityRole="alert">
              We could not load your answers.{" "}
              <Text style={styles.link} onPress={() => void stateQ.refetch()}>Try again</Text>
            </Text>
          ) : null}

          <View style={styles.top}>
            <View style={styles.pill}>
              <View style={styles.pillDot} />
              <Text style={styles.pillText}>Account created</Text>
            </View>
            <Text style={styles.time}>Takes about a minute</Text>
          </View>
          <Text style={styles.h1} accessibilityRole="header">Finish your profile</Text>
          <Text style={styles.lead}>Five quick answers help employers looking for your skills find you.</Text>
          <View style={styles.progressRow}>
            <View style={styles.progress} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {[0, 1, 2, 3, 4].map((i) => (
                <View key={i} style={[styles.progressPart, i < answered && styles.progressOn]} />
              ))}
            </View>
            <Text style={styles.progressNote} accessibilityLiveRegion="polite">{answered} of 5 answered</Text>
          </View>

          <RoleQuestion
            role={role}
            pending={rolePending}
            onChange={(choice, pending) => {
              setRole(choice);
              setRolePending(pending);
            }}
          />
          <SkillsQuestion skills={skills} onChange={setSkills} />
          <CountriesQuestion
            countries={countries}
            remote={remote}
            quick={stateQ.data?.options?.categories?.targetQuickCountries || []}
            onCountries={setCountries}
            onRemote={setRemote}
          />

          <Question n={4} title="Right to work">
            <View style={styles.radios} accessibilityRole="radiogroup">
              {RIGHT_TO_WORK.map((option) => {
                const on = rightToWork === option.key;
                return (
                  <Pressable
                    key={option.key}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[styles.radio, on && styles.radioOn]}
                    onPress={() => setRightToWork(on ? null : option.key)}
                  >
                    <View style={[styles.radioDot, on && styles.radioDotOn]}>{on ? <View style={styles.radioDotInner} /> : null}</View>
                    <Text style={[styles.radioText, on && styles.radioTextOn]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Question>

          <Question n={5} title="Happy to be seen by employers?" optional last>
            <View style={styles.optin}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: optIn }}
                style={styles.optinRow}
                onPress={() => setOptIn((v) => !v)}
              >
                <View style={[styles.checkbox, optIn && styles.checkboxOn]}>
                  {optIn ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
                </View>
                <Text style={styles.optinTitle}>Yes, let employers find my profile</Text>
              </Pressable>
              <Text style={styles.optinText}>
                Employers and recruitment agencies who have paid to search can see a summary of your profile, without your name or contact details. Only complete, opted-in profiles are shown. You can turn this off any time in Settings.
              </Text>
            </View>
          </Question>

          {saveError ? <Text style={styles.error} accessibilityRole="alert">{saveError}</Text> : null}
          <DepthButton
            title={saving ? "Saving..." : "Save profile and browse jobs"}
            onPress={() => void save()}
            variant="navy"
            size="lg"
            icon={null}
            disabled={saving || signedOut}
            loading={saving}
            style={styles.save}
          />
          <Pressable onPress={leave} disabled={saving} style={styles.skip} accessibilityRole="button">
            <Text style={styles.skipText}>Skip for now</Text>
          </Pressable>
          <View style={styles.note}>
            <Icon name="lock" size={14} color={colors.text2} />
            <Text style={styles.noteText}>Your profile stays hidden from employers until it is complete and you choose to be seen.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Question({ n, title, optional, last, children }: { n: number; title: string; optional?: boolean; last?: boolean; children: React.ReactNode }) {
  return (
    <View style={[styles.q, last && styles.qLast]}>
      <View style={styles.qh}>
        <View style={styles.num}><Text style={styles.numText}>{n}</Text></View>
        <Text style={styles.qt} accessibilityRole="header">
          {title}
          {optional ? <Text style={styles.opt}>  Optional</Text> : null}
        </Text>
      </View>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

function Chip({ label, on, add, flag, onPress, onRemove, expanded }: {
  label: string;
  on?: boolean;
  add?: boolean;
  flag?: string;
  onPress?: () => void;
  onRemove?: () => void;
  expanded?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress ?? onRemove}
      disabled={!onPress && !onRemove}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(on), ...(expanded !== undefined ? { expanded } : {}) }}
      accessibilityLabel={onRemove ? "Remove " + label : label}
      style={[styles.chip, on && styles.chipOn, add && styles.chipAdd]}
    >
      {flag ? <CountryFlag iso2={flag} width={18} /> : null}
      <Text style={[styles.chipText, on && styles.chipTextOn, add && styles.chipAddText]}>{label}</Text>
      {on && (onRemove || onPress) ? <Ionicons name="close" size={14} color={colors.white} /> : null}
    </Pressable>
  );
}

function RoleQuestion({ role, pending, onChange }: {
  role: ProfileStepRole | null;
  pending: boolean;
  onChange: (role: ProfileStepRole | null, pending: boolean) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>();
  const [failed, setFailed] = useState(false);
  const [results, setResults] = useState<RoleSuggestion[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    let active = true;
    Promise.all([import("@/lib/occupations/search"), import("@/lib/occupations/catalogue.json")])
      .then(([module, file]) => {
        const data = file as unknown as { default?: { roles: CatalogueRole[] }; roles?: CatalogueRole[] };
        CATALOGUE = data.default?.roles || data.roles || [];
        if (active) setSearch(module);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setResults(search && !titleHasSeveralRoles(query) ? rankSuggestions(search, query) : []), 180);
    return () => clearTimeout(timer);
  }, [query, search]);

  useEffect(() => {
    const typed = query.trim();
    if (typed.length < 2) return;
    let active = true;
    const timer = setTimeout(() => {
      fetchOccupationTitles(typed)
        .then((titles) => {
          if (active) setSaved(titles);
        })
        .catch(() => {
          if (active) setSaved([]);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const showInput = !role || editing;
  const blocked = titleHasSeveralRoles(query);
  const typed = query.trim();
  const showList = showInput && !blocked && typed.length >= 2;
  const showAdd = (Boolean(search) || failed) && canAddOwnTitle(query, results, saved);

  const pick = (choice: ProfileStepRole, isPending: boolean) => {
    onChange(choice, isPending);
    setQuery("");
    setEditing(false);
    setResults([]);
  };
  const pickSuggestion = (item: RoleSuggestion) => {
    if (!search) return;
    pick({ scheme: "ONET", schemeVersion: search.OCCUPATION_VERSION, code: item.code, label: item.label }, false);
  };
  const keepTyped = () => {
    const choice = titleToKeep(query, results, saved);
    if (!choice?.label) return;
    const { pendingApproval, ...rest } = choice;
    pick(pendingApproval ? rest : { ...rest, schemeVersion: search?.OCCUPATION_VERSION }, pendingApproval);
  };
  const startEdit = () => {
    setEditing(true);
    setQuery("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  return (
    <Question n={1} title="What is your latest role?">
      <View style={styles.roleBox}>
        {role && !editing ? (
          <>
            <View style={[styles.chip, styles.chipOn, styles.roleChip]}>
              <Text style={[styles.chipText, styles.chipTextOn]} numberOfLines={1}>{role.label}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Remove " + role.label}
                hitSlop={8}
                onPress={() => {
                  onChange(null, false);
                  startEdit();
                }}
              >
                <Ionicons name="close" size={14} color={colors.white} />
              </Pressable>
            </View>
            <Pressable onPress={startEdit} style={styles.roleChange} accessibilityRole="button">
              <Text style={styles.roleChangeText}>Change</Text>
            </Pressable>
          </>
        ) : (
          <TextInput
            ref={inputRef}
            value={query}
            maxLength={240}
            autoCorrect={false}
            placeholder="Start typing your role"
            placeholderTextColor={colors.placeholder}
            accessibilityLabel="What is your latest role?"
            style={styles.roleInput}
            onChangeText={setQuery}
            onBlur={() => {
              if (role && !query.trim()) setEditing(false);
            }}
            onSubmitEditing={() => {
              if (results.length && results.some((item) => item.reason === "exact")) pickSuggestion(results[0]);
              else if (showAdd) keepTyped();
            }}
          />
        )}
        <Ionicons name="search" size={17} color={colors.text2} />
      </View>
      {role && !editing && pending ? <Text style={styles.help}>Thanks. We will check this title and match it to our library.</Text> : null}
      {blocked ? <Text style={styles.help} accessibilityLiveRegion="polite">Please add one role title only.</Text> : null}
      {showList ? (
        <View style={styles.suggest}>
          {!search && !failed ? <Text style={styles.help}>Loading role suggestions...</Text> : null}
          {results.length ? (
            results.map((item) => (
              <Pressable key={item.code} onPress={() => pickSuggestion(item)} style={styles.suggestRow} accessibilityRole="button">
                <Text style={styles.suggestText}>{item.label}</Text>
              </Pressable>
            ))
          ) : search || failed ? (
            <Text style={styles.help}>No close match yet.</Text>
          ) : null}
          {showAdd ? (
            <Pressable onPress={keepTyped} style={[styles.chip, styles.chipAdd, styles.suggestAdd]} accessibilityRole="button">
              <Text style={[styles.chipText, styles.chipAddText]}>Suggest "{typed}" for approval</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <Text style={styles.help}>Pick one role title. Start typing to choose from our library, or suggest yours for approval.</Text>
    </Question>
  );
}

function SkillsQuestion({ skills, onChange }: { skills: string[]; onChange: (skills: string[]) => void }) {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const full = skills.length >= MAX_SKILLS;
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_SKILLS.filter((skill) => skill.toLowerCase().includes(q) && !skills.some((s) => s.toLowerCase() === skill.toLowerCase())).slice(0, 8);
  }, [query, skills]);
  const add = (skill: string) => {
    const clean = skill.trim().replace(/\s+/g, " ").slice(0, 60);
    if (!clean || full) return;
    if (!skills.some((item) => item.toLowerCase() === clean.toLowerCase())) onChange([...skills, clean]);
    setQuery("");
  };
  const ownSkill = Boolean(query.trim()) && !matches.some((skill) => skill.toLowerCase() === query.trim().toLowerCase());
  return (
    <Question n={2} title="What are your main skills?">
      <View style={styles.chips}>
        {skills.map((skill) => (
          <Chip key={skill} label={skill} on onRemove={() => onChange(skills.filter((item) => item !== skill))} />
        ))}
        {!full ? <Chip label="+ Add a skill" add expanded={adding} onPress={() => setAdding((v) => !v)} /> : null}
      </View>
      {adding && !full ? (
        <View style={styles.suggest}>
          <TextInput
            value={query}
            autoFocus
            accessibilityLabel="Add a skill"
            placeholder="Type a skill"
            placeholderTextColor={colors.placeholder}
            style={styles.smallInput}
            onChangeText={setQuery}
            onSubmitEditing={() => add(matches[0] && matches[0].toLowerCase().startsWith(query.trim().toLowerCase()) ? matches[0] : query)}
          />
          {matches.length || ownSkill ? (
            <View style={[styles.chips, { marginTop: 8 }]}>
              {matches.map((skill) => (
                <Chip key={skill} label={skill} onPress={() => add(skill)} />
              ))}
              {ownSkill ? <Chip label={'+ Add "' + query.trim() + '"'} add onPress={() => add(query)} /> : null}
            </View>
          ) : null}
        </View>
      ) : null}
      <Text style={styles.help}>Add three to five skills you use most.</Text>
    </Question>
  );
}

function CountriesQuestion({ countries, remote, quick, onCountries, onRemote }: {
  countries: string[];
  remote: boolean;
  quick: string[];
  onCountries: (countries: string[]) => void;
  onRemote: (remote: boolean) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const base = [...SUGGESTED_COUNTRIES, ...quick.filter((code) => !SUGGESTED_COUNTRIES.includes(code))];
    return Array.from(new Set([...countries, ...base])).slice(0, Math.max(4, countries.length));
  }, [countries, quick]);
  const options = useMemo(() => matchCountries(query, countries), [query, countries]);
  const toggle = (code: string) => {
    if (countries.includes(code)) onCountries(countries.filter((item) => item !== code));
    else if (countries.length < MAX_COUNTRIES) onCountries([...countries, code]);
  };
  return (
    <Question n={3} title="Where would you like to work?">
      <View style={styles.chips}>
        {shown.map((code) => (
          <Chip key={code} label={nameOf(code)} flag={code} on={countries.includes(code)} onPress={() => toggle(code)} />
        ))}
        <Chip label="Open to global remote" on={remote} onPress={() => onRemote(!remote)} />
        <Chip label="+ Another country" add expanded={adding} onPress={() => setAdding((v) => !v)} />
      </View>
      {adding ? (
        <View style={styles.suggest}>
          <TextInput
            value={query}
            autoFocus
            accessibilityLabel="Another country"
            placeholder="Type a country"
            placeholderTextColor={colors.placeholder}
            style={styles.smallInput}
            onChangeText={setQuery}
            onSubmitEditing={() => {
              if (options[0]) {
                toggle(options[0]);
                setQuery("");
              }
            }}
          />
          {options.length ? (
            <View style={[styles.chips, { marginTop: 8 }]}>
              {options.map((code) => (
                <Chip
                  key={code}
                  label={nameOf(code)}
                  flag={code}
                  onPress={() => {
                    toggle(code);
                    setQuery("");
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Question>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: 20, paddingVertical: 10, minHeight: 48, justifyContent: "center" },
  logo: { width: 150, height: 36 },
  scroll: { paddingHorizontal: 20 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.coralTint, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  pillDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.coral },
  pillText: { fontFamily: fontFamily.semiBold, fontSize: 12, color: colors.coralText },
  time: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.text2 },
  h1: { marginTop: 12, fontFamily: fontFamily.headingStrong, fontSize: 28, lineHeight: 33, color: colors.navy },
  lead: { marginTop: 6, fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, color: colors.text2 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, marginBottom: 8 },
  progress: { flex: 1, flexDirection: "row", gap: 6 },
  progressPart: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.line },
  progressOn: { backgroundColor: colors.cyan },
  progressNote: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.text2 },
  q: { paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: colors.line },
  qLast: { borderBottomWidth: 0 },
  qh: { flexDirection: "row", alignItems: "center", gap: 10 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.paleBlue, alignItems: "center", justifyContent: "center" },
  numText: { fontFamily: fontFamily.bold, fontSize: 13, color: colors.navy },
  qt: { flex: 1, fontFamily: fontFamily.heading, fontSize: 17, lineHeight: 23, color: colors.navy },
  opt: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.text2 },
  body: { marginTop: 12 },
  help: { marginTop: 8, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 19, color: colors.text2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipAdd: { borderStyle: "dashed", borderColor: colors.borderStrong },
  chipText: { fontFamily: fontFamily.medium, fontSize: 14, color: colors.navy },
  chipTextOn: { color: colors.white },
  chipAddText: { color: colors.navy },
  roleBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 10,
    backgroundColor: colors.white,
  },
  roleChip: { flexShrink: 1, minHeight: 36 },
  roleInput: { flex: 1, fontFamily: fontFamily.regular, fontSize: 16, color: colors.navy, paddingVertical: 12 },
  roleChange: { flex: 1, minHeight: 44, justifyContent: "center" },
  roleChangeText: { fontFamily: fontFamily.regular, fontSize: 15, color: colors.placeholder },
  suggest: { marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, padding: 10 },
  suggestRow: { minHeight: 44, justifyContent: "center", borderBottomWidth: 1, borderBottomColor: colors.line },
  suggestText: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.navy },
  suggestAdd: { alignSelf: "flex-start", marginTop: 10, backgroundColor: colors.white },
  smallInput: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    color: colors.navy,
  },
  radios: { gap: 8 },
  radio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  radioOn: { borderColor: colors.navy, borderWidth: 2, backgroundColor: colors.paleBlue },
  radioDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
  radioDotOn: { borderColor: colors.navy },
  radioDotInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.navy },
  radioText: { flex: 1, fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 21, color: colors.navy },
  radioTextOn: { fontFamily: fontFamily.semiBold },
  optin: { borderRadius: 14, borderWidth: 1, borderColor: colors.line, borderLeftWidth: 4, borderLeftColor: colors.cyan, padding: 14 },
  optinRow: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 32 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
  checkboxOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  optinTitle: { flex: 1, fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.navy },
  optinText: { marginTop: 8, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 19, color: colors.text2 },
  error: { marginTop: 12, fontFamily: fontFamily.medium, fontSize: 14, color: colors.error },
  link: { textDecorationLine: "underline", color: colors.navy },
  save: { marginTop: 16 },
  skip: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 6 },
  skipText: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.navy, textDecorationLine: "underline" },
  note: { flexDirection: "row", alignItems: "flex-start", gap: 6, marginTop: 4 },
  noteText: { flex: 1, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 19, color: colors.text2 },
});
