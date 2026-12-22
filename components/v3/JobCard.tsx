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
  /**
   * Jobs list tag, as on the website jobs page: "featured" shows "Featured role"
   * and "Posted on Global Sponsor Hub" on a lifted navy card with a coral shadow;
   * "posted" shows "Posted on Global Sponsor Hub".
   */
  boardTag?: "featured" | "posted" | null;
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
  boardTag,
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
      style={[
        styles.card,
        rail ? [styles.rail, width ? { width } : null] : null,
        boardTag === "posted" ? styles.postedCard : null,
        boardTag === "featured" ? styles.featuredCard : null,
      ]}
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

      {boardTag ? (
        <View style={styles.boardTags}>
          {boardTag === "featured" ? (
            <View style={styles.featuredTag}>
              <View style={styles.featuredDot} />
              <Text style={styles.featuredTagText}>Featured role</Text>
            </View>
          ) : null}
          <Text style={boardTag === "featured" ? styles.postedNote : styles.postedTag}>
            Posted on Global Sponsor Hub
          </Text>
        </View>
      ) : null}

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
  postedCard: {
    backgroundColor: "#f5f8ff",
    borderWidth: 1.5,
    borderColor: "rgba(13,25,78,0.18)",
    borderLeftWidth: 4,
    borderLeftColor: "#42e0e3",
  },
  featuredCard: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.navy,
    borderRadius: 16,
    shadowColor: colors.coral,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  boardTags: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 14 },
  featuredTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.coral,
    borderWidth: 1.5,
    borderColor: colors.navy,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
  featuredDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.navy },
  featuredTagText: { fontFamily: fontFamily.bold, fontSize: 12, color: colors.navy },
  postedTag: {
    fontFamily: fontFamily.semiBold,
    fontSize: 11.5,
    color: colors.navy,
    backgroundColor: "rgba(66,224,227,0.18)",
    borderWidth: 1,
    borderColor: "rgba(66,224,227,0.55)",
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 9,
    overflow: "hidden",
  },
  postedNote: {
    fontFamily: fontFamily.semiBold,
    fontSize: 12,
    color: colors.navy,
    borderLeftWidth: 2.5,
    borderLeftColor: "#42e0e3",
    paddingLeft: 8,
  },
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
