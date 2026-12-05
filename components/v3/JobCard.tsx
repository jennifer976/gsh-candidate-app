import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { CompanyLogo } from "@/components/CompanyLogo";
import { Icon } from "@/components/Icon";
import { useHeartPop } from "@/lib/motion";
import { colors, fontFamily, shadows } from "@/lib/theme";

export type JobCardProps = {
  title: string;
  company: string;
  logoUrl?: string;
  countryIso2?: string | null;
  countryLabel: string;
  /** Town and country, shown when there is no salary. */
  locationLabel?: string;
  remote?: boolean;
  salaryLabel?: string | null;
  visaSponsorship?: boolean;
  relocationSupport?: boolean;
  remoteTag?: boolean;
  jobType?: string | null;
  postedLabel?: string | null;
  postedSpoken?: string | null;
  saved?: boolean;
  onPress: () => void;
  onToggleSave?: () => void;
  /** Full list card (default) or a fixed-height card for a swipeable row. */
  variant?: "full" | "rail";
  /** Card width for the swipeable row. */
  width?: number;
  /** Kept for callers; cards no longer animate in one by one. */
  index?: number;
};

/** Kept for older callers. Cards no longer stagger in. */
export function cardInDelay(index: number): number {
  return Math.min(Math.max(index, 0), 7) * 45;
}

/** Fixed height so every card in a swipeable row lines up. */
export const RAIL_CARD_HEIGHT = 232;

/** The one support tag a card shows: visa first, then relocation, then remote. */
export function supportTagLabel(p: Pick<JobCardProps, "visaSponsorship" | "relocationSupport" | "remoteTag" | "remote">): string | null {
  if (p.visaSponsorship) return "Visa sponsorship";
  if (p.relocationSupport) return "Relocation support";
  if (p.remoteTag || p.remote) return "Remote";
  return null;
}

export function JobCard({
  title,
  company,
  logoUrl,
  countryLabel,
  locationLabel,
  remote,
  salaryLabel,
  visaSponsorship,
  relocationSupport,
  remoteTag,
  postedLabel,
  postedSpoken,
  saved,
  onPress,
  onToggleSave,
  variant = "full",
  width,
}: JobCardProps) {
  const heart = useHeartPop();
  const rail = variant === "rail";
  const fact = salaryLabel?.trim() || locationLabel?.trim() || countryLabel;
  const tag = supportTagLabel({ visaSponsorship, relocationSupport, remoteTag, remote });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={postedSpoken ? `${title} at ${company}, ${postedSpoken.charAt(0).toLowerCase()}${postedSpoken.slice(1)}` : `${title} at ${company}`}
      style={[styles.card, rail ? [styles.rail, width ? { width } : null] : null]}
    >
      <View style={styles.top}>
        <View style={styles.logoWell}>
          <CompanyLogo logoUrl={logoUrl ?? ""} companyName={company} size={50} radius={8} />
        </View>
        <Text style={styles.company} numberOfLines={rail ? 2 : 1}>
          {company}
        </Text>
        {onToggleSave ? (
          <Pressable
            onPress={() => {
              heart.trigger();
              onToggleSave();
            }}
            hitSlop={10}
            style={styles.heartHit}
            accessibilityRole="button"
            accessibilityLabel={saved ? "Remove from saved" : "Save job"}
          >
            <Animated.View style={heart.style}>
              <Icon
                name="heart"
                size={22}
                color={saved ? colors.coral : colors.navy}
                strokeWidth={1.8}
                fill={saved ? colors.coral : "none"}
              />
            </Animated.View>
          </Pressable>
        ) : null}
      </View>

      <Text style={[styles.title, rail && styles.titleRail]} numberOfLines={2}>
        {title}
      </Text>
      {fact ? (
        <Text style={styles.fact} numberOfLines={1}>
          {fact}
        </Text>
      ) : null}

      <View style={[styles.meta, rail && styles.metaRail]}>
        {tag ? (
          <View style={styles.tag}>
            <View style={styles.dot} />
            <Text style={styles.tagText} numberOfLines={1}>
              {tag}
            </Text>
          </View>
        ) : null}
        {postedLabel ? (
          <Text style={styles.posted} accessibilityLabel={postedSpoken ?? undefined}>
            {postedLabel}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  rail: { height: RAIL_CARD_HEIGHT, marginBottom: 0 },
  top: { flexDirection: "row", alignItems: "center" },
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
  company: {
    flex: 1,
    marginHorizontal: 12,
    fontFamily: fontFamily.semiBold,
    fontSize: 13.5,
    lineHeight: 18,
    color: colors.navy,
  },
  heartHit: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  title: {
    marginTop: 14,
    fontFamily: fontFamily.headingStrong,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.4,
    color: colors.navy,
  },
  titleRail: { height: 48 },
  fact: {
    marginTop: 8,
    fontFamily: fontFamily.bold,
    fontSize: 15,
    lineHeight: 20,
    color: colors.navy,
  },
  meta: { flexDirection: "row", alignItems: "center", marginTop: 12, minHeight: 26 },
  metaRail: { marginTop: "auto" },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.coralTint,
    borderRadius: 13,
    paddingHorizontal: 9,
    height: 26,
    marginRight: 8,
    maxWidth: "64%",
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.coral, marginRight: 6 },
  tagText: { fontFamily: fontFamily.semiBold, fontSize: 12, color: colors.navy },
  posted: { marginLeft: "auto", fontFamily: fontFamily.medium, fontSize: 12.5, color: colors.text2 },
});
