import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppLanguageSetting } from "@/components/AppLanguageSetting";
import { GshScreenShell } from "@/components/GshScreenShell";
import { DepthButton } from "@/components/gsh-brand";
import {
  GroupCard,
  GroupLabel,
  LargeTitle,
  NativeEmpty,
  NativeRow,
} from "@/components/native/NativeKit";
import { tabBarBottomPadding } from "@/lib/android-insets";
import { useSignInPrompt } from "@/lib/useSignInPrompt";
import { colors, fontFamily } from "@/lib/theme";

/** Profile tab for signed-out visitors: sign in or register, perks and tools, language. */
export function GuestProfileHub() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { openSignIn, openRegister } = useSignInPrompt();

  return (
    <GshScreenShell constrainTabletWidth style={{ backgroundColor: colors.white }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: tabBarBottomPadding(insets.bottom),
        }}
        showsVerticalScrollIndicator={false}
      >
        <LargeTitle title="Profile" />

        <View style={styles.pad}>
          <NativeEmpty
            icon="user"
            title="Create your profile"
            body="Create a free account to save jobs, apply and hear from employers."
          >
            <DepthButton
              title="Create a free account"
              onPress={() => openRegister("/(tabs)/profile")}
              variant="navy"
              size="md"
            />
            <Pressable
              onPress={() => openSignIn("/(tabs)/profile")}
              style={styles.signInHit}
              accessibilityRole="button"
              accessibilityLabel="Sign in"
            >
              <Text style={styles.signInText}>Sign in</Text>
            </Pressable>
            <Text style={styles.trust}>Free for job seekers. Private by default.</Text>
          </NativeEmpty>
        </View>

        <GroupLabel>Useful now</GroupLabel>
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

        <GroupLabel>Language</GroupLabel>
        <View style={styles.langCard}>
          <AppLanguageSetting />
        </View>
      </ScrollView>
    </GshScreenShell>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, marginTop: 8 },
  signInHit: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  signInText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.navy,
    textDecorationLine: "underline",
  },
  trust: {
    marginTop: 4,
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.text2,
    textAlign: "center",
  },
  langCard: {
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
