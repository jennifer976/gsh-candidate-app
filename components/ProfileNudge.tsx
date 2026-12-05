import { Pressable, StyleSheet, Text, View } from "react-native";
import { Eyebrow } from "@/components/gsh-brand";
import { RiseIn } from "@/lib/motion";
import { colors, fontFamily, shadows } from "@/lib/theme";

type Props = {
  percent: number;
  onFinishNow: () => void;
  onNotNow: () => void;
};

/**
 * Finish-profile card on Home (Pack 183b wording D1 to D4, site card style).
 * "Remind me later" hides it for 7 days on this phone and on the server.
 */
export function ProfileNudge({ percent, onFinishNow, onNotNow }: Props) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <RiseIn delay={80}>
      <View
        style={styles.card}
        accessibilityLiveRegion="polite"
        accessibilityRole="summary"
      >
        <View style={styles.headRow}>
          <View style={{ flex: 1 }}>
            <Eyebrow>Your profile</Eyebrow>
            <Text style={styles.title} accessibilityRole="header">
              Finish your profile
            </Text>
          </View>
          <Text style={styles.percent}>
            {clamped}
            <Text style={styles.percentSign}>%</Text>
          </Text>
        </View>
        <View style={styles.track} accessibilityElementsHidden>
          <View style={[styles.fill, { width: `${clamped}%` }]} />
        </View>
        <Text style={styles.body}>
          Your profile isn't finished yet. A complete profile gives employers
          more to go on.
        </Text>
        <Pressable
          onPress={onFinishNow}
          style={styles.finishBtn}
          accessibilityRole="button"
          accessibilityLabel="Finish your profile now"
        >
          <Text style={styles.finishText}>Finish your profile now</Text>
        </Pressable>
        <Pressable
          onPress={onNotNow}
          style={styles.laterBtn}
          accessibilityRole="button"
          accessibilityLabel="Remind me later"
        >
          <Text style={styles.laterText}>Remind me later</Text>
        </Pressable>
      </View>
    </RiseIn>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    marginBottom: 16,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderTopWidth: 3,
    borderTopColor: colors.coral,
    padding: 16,
    ...shadows.card,
  },
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  title: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 21,
    lineHeight: 25,
    letterSpacing: -0.6,
    color: colors.navy,
  },
  percent: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1,
    color: colors.coralText,
  },
  percentSign: { fontSize: 16, color: colors.text2 },
  track: {
    marginTop: 12,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    overflow: "hidden",
  },
  fill: { height: 4, borderRadius: 2, backgroundColor: colors.cyan },
  body: {
    marginTop: 10,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text2,
  },
  finishBtn: {
    marginTop: 14,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  finishText: { fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.white },
  laterBtn: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  laterText: { fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.navy },
});
