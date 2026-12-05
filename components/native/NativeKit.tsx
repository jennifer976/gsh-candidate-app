import type { ComponentProps, ReactNode } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CountryFlag } from "@/components/CountryFlag";
import { Icon } from "@/components/Icon";
import { JobCard } from "@/components/v3/JobCard";
import type { JobCardFields } from "@/lib/jobCardFields";
import { countryPhoto } from "@/lib/sitePhotos";
import { COUNTRY_CARDS } from "@/lib/useLiveRoleCounts";
import { colors, fontFamily, shadows } from "@/lib/theme";

/** Side padding used by every native screen. */
export const NATIVE_PAD = 20;
const GAP = 12;
const COUNTRY_W = 188;

/** Card width so 1.15 cards show and the next one peeks in. */
export function useRailCardWidth() {
  const { width } = useWindowDimensions();
  return Math.round((Math.min(width, 560) - 32) / 1.15);
}

/** Large page title with the cyan full stop, as on iOS large-title screens. */
export function LargeTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <View style={k.titleWrap}>
      <View style={k.titleRow}>
        <Text style={k.title} accessibilityRole="header">
          {title}
          <Text style={{ color: colors.cyan }}>.</Text>
        </Text>
        {right}
      </View>
      {sub ? <Text style={k.titleSub}>{sub}</Text> : null}
    </View>
  );
}

/** Round white icon button (bell, settings, share). */
export function RoundButton({
  icon,
  label,
  onPress,
  dot,
}: {
  icon: ComponentProps<typeof Icon>["name"];
  label: string;
  onPress: () => void;
  dot?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={k.round} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}>
      <Icon name={icon} size={20} color={colors.navy} strokeWidth={1.9} />
      {dot ? <View style={k.dot} /> : null}
    </Pressable>
  );
}

/** Search pill with a navy filter button. */
export function SearchPill({
  value,
  onChangeText,
  onSubmit,
  onFilters,
  placeholder = "Role or keyword",
}: {
  value: string;
  onChangeText: (v: string) => void;
  onSubmit: () => void;
  onFilters?: () => void;
  placeholder?: string;
}) {
  return (
    <View style={k.pill}>
      <Icon name="search" size={19} color={colors.navy} strokeWidth={1.9} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.text2}
        returnKeyType="search"
        style={k.pillInput}
        accessibilityLabel={placeholder}
      />
      {onFilters ? (
        <Pressable onPress={onFilters} style={k.pillBtn} accessibilityRole="button" accessibilityLabel="Filters">
          <Icon name="sliders-horizontal" size={18} color={colors.white} strokeWidth={1.9} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** One row of quick filter chips that scrolls sideways. */
export function QuickChips({
  chips,
  inset = NATIVE_PAD,
}: {
  chips: { label: string; onPress: () => void; on?: boolean }[];
  inset?: number;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: inset, gap: 8 }}>
      {chips.map((c) => (
        <Pressable
          key={c.label}
          onPress={c.onPress}
          style={[k.chip, c.on && k.chipOn]}
          accessibilityRole="button"
          accessibilityState={{ selected: Boolean(c.on) }}
        >
          <Text style={[k.chipText, c.on && { color: colors.white }]}>{c.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** Row heading with a round arrow to see all. */
export function RowHead({ title, sub, onMore }: { title: string; sub?: string; onMore?: () => void }) {
  return (
    <View style={k.head}>
      <View style={{ flex: 1 }}>
        <Text style={k.h2} accessibilityRole="header">
          {title}
        </Text>
        {sub ? <Text style={k.headSub}>{sub}</Text> : null}
      </View>
      {onMore ? (
        <Pressable onPress={onMore} style={k.arrow} accessibilityRole="button" accessibilityLabel={`See all: ${title}`}>
          <Icon name="arrow-right" size={18} color={colors.navy} strokeWidth={1.9} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Swipeable row of job cards, same height, 1.15 cards on screen. */
export function JobRail({
  jobs,
  savedIds,
  onOpen,
  onToggleSave,
}: {
  jobs: (JobCardFields & { id: string })[];
  savedIds?: Set<string>;
  onOpen: (job: JobCardFields) => void;
  onToggleSave?: (id: string) => void;
}) {
  const width = useRailCardWidth();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={width + GAP}
      decelerationRate="fast"
      contentContainerStyle={{ paddingLeft: NATIVE_PAD, paddingRight: 8, gap: GAP, paddingBottom: 6 }}
    >
      {jobs.map((j) => (
        <JobCard
          key={j.id}
          variant="rail"
          width={width}
          title={j.title}
          company={j.company}
          logoUrl={j.logoUrl}
          countryIso2={j.countryIso2}
          countryLabel={j.countryLabel}
          locationLabel={j.locationLabel}
          remote={j.remote}
          salaryLabel={j.salaryLabel}
          visaSponsorship={j.visaSponsorship}
          relocationSupport={j.relocationSupport}
          remoteTag={j.remoteTag}
          postedLabel={j.postedLabel}
          postedSpoken={j.postedSpoken}
          saved={savedIds?.has(j.id)}
          onPress={() => onOpen(j)}
          onToggleSave={onToggleSave ? () => onToggleSave(j.id) : undefined}
        />
      ))}
    </ScrollView>
  );
}

/** Top bar for pushed screens: round back button on the left, optional round button on the right. */
export function BackBar({ onBack, right }: { onBack: () => void; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[k.backBar, { paddingTop: insets.top + 8 }]}>
      <RoundButton icon="arrow-left" label="Back" onPress={onBack} />
      {right}
    </View>
  );
}

/** Pale blue empty state: round white icon, title, one line, optional actions. */
export function NativeEmpty({
  icon,
  title,
  body,
  children,
}: {
  icon: ComponentProps<typeof Icon>["name"];
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <View style={k.empty}>
      <View style={k.emptyIcon}>
        <Icon name={icon} size={24} color={colors.navy} strokeWidth={1.8} />
      </View>
      <Text style={k.emptyTitle}>{title}</Text>
      <Text style={k.emptyBody}>{body}</Text>
      {children ? <View style={k.emptyActions}>{children}</View> : null}
    </View>
  );
}

/** Small grey group label above a grouped card (Account, Notifications). */
export function GroupLabel({ children }: { children: string }) {
  return (
    <Text style={k.groupLabel} accessibilityRole="header">
      {children}
    </Text>
  );
}

/** Outlined card that holds a group of rows. */
export function GroupCard({ children }: { children: ReactNode }) {
  return <View style={k.group}>{children}</View>;
}

/** One native list row: pale icon square, label, optional line under it, chevron. */
export function NativeRow({
  icon,
  label,
  sub,
  onPress,
  last,
  right,
}: {
  icon: ComponentProps<typeof Icon>["name"];
  label: string;
  sub?: string;
  onPress?: () => void;
  last?: boolean;
  right?: ReactNode;
}) {
  const body = (
    <View style={[k.row, !last && k.rowLine]}>
      <View style={k.rowIcon}>
        <Icon name={icon} size={18} color={colors.navy} strokeWidth={1.9} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={k.rowLabel} numberOfLines={1}>
          {label}
        </Text>
        {sub ? (
          <Text style={k.rowSub} numberOfLines={2}>
            {sub}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron-right" size={18} color={colors.muted} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={sub ? `${label}. ${sub}` : label}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

/** Light segmented control (All, Employers, Agencies). */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <View style={k.seg}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <Pressable
            key={it.id}
            onPress={() => onChange(it.id)}
            style={[k.segCell, on && k.segOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={[k.segText, on && { color: colors.navy }]}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function roleCountLine(count: number): string {
  return count === 1 ? "role open now" : "roles open now";
}

/** Country photo card with flag, name and live role count. */
export function CountryPhotoCard({
  slug,
  code,
  name,
  count,
  onPress,
  width,
  fallbackLine,
  twoLineName,
}: {
  slug: string;
  code: string;
  name: string;
  count?: number;
  onPress: () => void;
  /** Card width; defaults to the rail width. */
  width?: number;
  /** Shown under the name when there is no live count (for example the currency). */
  fallbackLine?: string;
  /** Narrow grid cards: let the name wrap to two lines instead of cutting off. */
  twoLineName?: boolean;
}) {
  // Only countries with a real city photo get one; others get a calm flag tile.
  const photo = COUNTRY_CARDS.some((c) => c.slug === slug) ? countryPhoto(slug) : null;
  const w = width ?? COUNTRY_W;
  const compact = twoLineName === true;
  return (
    <Pressable
      onPress={onPress}
      style={[k.ccard, { width: w }]}
      accessibilityRole="button"
      accessibilityLabel={`${name} country guide`}
    >
      {photo ? (
        <Image source={photo} style={[k.cphoto, { width: w, height: Math.round(w * 0.62) }]} resizeMode="cover" accessibilityIgnoresInvertColors />
      ) : (
        <View style={[k.cphoto, k.cflagWell, { width: w, height: Math.round(w * 0.62) }]}>
          <CountryFlag iso2={code.toLowerCase()} size={56} />
        </View>
      )}
      <View style={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: compact ? "flex-start" : "center", gap: 8 }}>
          <View style={compact ? { marginTop: 1 } : undefined}>
            <CountryFlag iso2={code.toLowerCase()} size="sm" />
          </View>
          {/* Narrow grid cards allow two lines so long names never cut off. */}
          <Text style={[k.cname, compact && k.cnameCompact]} numberOfLines={compact ? 2 : 1}>
            {name}
          </Text>
        </View>
        {count != null ? (
          <Text style={k.ccount}>
            <Text style={k.ccountNum}>{count}</Text>
            {`  ${roleCountLine(count)}`}
          </Text>
        ) : fallbackLine ? (
          <Text style={k.ccount}>{fallbackLine}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function CountryRail({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={COUNTRY_W + GAP}
      decelerationRate="fast"
      contentContainerStyle={{ paddingHorizontal: NATIVE_PAD, gap: GAP }}
    >
      {children}
    </ScrollView>
  );
}

const k = StyleSheet.create({
  backBar: { zIndex: 2, backgroundColor: colors.white, paddingHorizontal: NATIVE_PAD, paddingBottom: 4, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  empty: { marginTop: 8, backgroundColor: colors.paleBlue, borderRadius: 24, paddingHorizontal: 22, paddingVertical: 30, alignItems: "center" },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  emptyTitle: { marginTop: 16, fontFamily: fontFamily.headingStrong, fontSize: 20, color: colors.navy, textAlign: "center" },
  emptyBody: { marginTop: 8, fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, color: colors.text2, textAlign: "center" },
  emptyActions: { marginTop: 20, alignSelf: "stretch", alignItems: "center", gap: 4 },
  groupLabel: { marginTop: 22, marginBottom: 8, paddingHorizontal: NATIVE_PAD + 2, fontFamily: fontFamily.semiBold, fontSize: 13, color: colors.text2 },
  group: { marginHorizontal: 16, backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 62, paddingVertical: 8 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.line },
  rowIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.paleBlue, alignItems: "center", justifyContent: "center" },
  rowLabel: { fontFamily: fontFamily.heading, fontSize: 15, color: colors.navy },
  rowSub: { marginTop: 1, fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, color: colors.text2 },
  seg: { flexDirection: "row", backgroundColor: colors.panel, borderRadius: 14, padding: 4, gap: 4 },
  segCell: { flex: 1, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.white, shadowColor: colors.navy, shadowOpacity: 0.08, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  segText: { fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.text2 },
  titleWrap: { paddingHorizontal: NATIVE_PAD, paddingTop: 10 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  title: { fontFamily: fontFamily.headingStrong, fontSize: 30, letterSpacing: -0.9, color: colors.navy },
  titleSub: { marginTop: 6, fontFamily: fontFamily.regular, fontSize: 14.5, lineHeight: 21, color: colors.text2 },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: { position: "absolute", top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.coral },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    paddingLeft: 18,
    paddingRight: 7,
    ...shadows.card,
  },
  pillInput: { flex: 1, minWidth: 0, marginLeft: 10, fontFamily: fontFamily.medium, fontSize: 15.5, color: colors.navy, paddingVertical: 0 },
  pillBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.navy, alignItems: "center", justifyContent: "center" },
  chip: {
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    justifyContent: "center",
  },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontFamily: fontFamily.semiBold, fontSize: 13.5, color: colors.navy },
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: NATIVE_PAD, marginBottom: 12 },
  h2: { fontFamily: fontFamily.headingStrong, fontSize: 20, lineHeight: 24, letterSpacing: -0.5, color: colors.navy },
  headSub: { marginTop: 2, fontFamily: fontFamily.medium, fontSize: 13, color: colors.text2 },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  ccard: { width: COUNTRY_W, backgroundColor: colors.white, borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: colors.line },
  cflagWell: { backgroundColor: colors.paleBlue, alignItems: "center", justifyContent: "center" },
  cphoto: { width: COUNTRY_W, height: Math.round(COUNTRY_W * 0.62) },
  cname: { flexShrink: 1, fontFamily: fontFamily.heading, fontSize: 15.5, color: colors.navy },
  cnameCompact: { fontSize: 15, lineHeight: 19, minHeight: 38 },
  ccount: { marginTop: 6, fontFamily: fontFamily.regular, fontSize: 13, color: colors.text2 },
  ccountNum: { fontFamily: fontFamily.headingStrong, fontSize: 15, color: colors.coralText },
});
