import { Pressable, StyleSheet, Text, View } from "react-native";
import { Eyebrow } from "@/components/gsh-brand";
import { BottomSheet, LineReveal, Settle } from "@/lib/motion";
import { colors, fontFamily } from "@/lib/theme";

const BENEFITS = [
  "Save roles and come back to them",
  "Track applications made on Global Sponsor Hub",
  "Set up job alerts for the roles you want",
] as const;

/**
 * Shown to signed-out job seekers after they open an outside advert from the app.
 * The person has only opened the advert, so it wishes them luck rather than saying the application was sent.
 */
export function JobSeekerBenefitsSheet({
  visible,
  onClose,
  onCreateProfile,
}: {
  visible: boolean;
  onClose: () => void;
  onCreateProfile: () => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.wrap}>
        <Eyebrow>Free for job seekers</Eyebrow>
        <LineReveal
          accessibilityLabel="Good luck with your application."
          lines={[
            <Text key="1" style={styles.title}>
              Good luck with your
            </Text>,
            <Text key="2" style={styles.title}>
              application<Text style={{ color: colors.cyan }}>.</Text>
            </Text>,
          ]}
        />
        <Settle>
          <Text style={styles.body}>
            Global Sponsor Hub is always free for job seekers. With a free account you can:
          </Text>
          {BENEFITS.map((line) => (
            <View key={line} style={styles.row}>
              <View style={styles.rule} />
              <Text style={styles.rowText}>{line}</Text>
            </View>
          ))}
          <View style={styles.note}>
            <Text style={styles.noteText}>
              Global Sponsor Hub doesn't pull in jobs automatically from other sites. Roles from other sites are picked by hand.
            </Text>
          </View>
        </Settle>
        <Pressable
          onPress={onCreateProfile}
          style={styles.primary}
          accessibilityRole="button"
          accessibilityLabel="Create free profile"
        >
          <Text style={styles.primaryText}>Create free profile</Text>
        </Pressable>
        <Pressable
          onPress={onClose}
          style={styles.secondary}
          accessibilityRole="button"
          accessibilityLabel="Not now"
        >
          <Text style={styles.secondaryText}>Not now</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 4, paddingBottom: 8 },
  title: {
    fontFamily: fontFamily.headingStrong,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.7,
    color: colors.navy,
  },
  body: {
    marginTop: 10,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text2,
  },
  row: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  rule: { width: 14, height: 2, backgroundColor: colors.cyan, marginRight: 12 },
  rowText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 15,
    lineHeight: 21,
    color: colors.navy,
  },
  note: {
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.coralTint,
    borderLeftWidth: 3,
    borderLeftColor: colors.coral,
  },
  noteText: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.navy,
  },
  primary: {
    marginTop: 18,
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { fontFamily: fontFamily.semiBold, fontSize: 15.5, color: colors.white },
  secondary: { minHeight: 44, alignItems: "center", justifyContent: "center", marginTop: 6 },
  secondaryText: { fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.navy },
});
