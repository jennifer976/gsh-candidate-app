import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GuestProfileHub } from "@/components/GuestProfileHub";
import { GshScreenShell } from "@/components/GshScreenShell";
import { Icon, type IconName } from "@/components/Icon";
import {
  GroupCard,
  GroupLabel,
  LargeTitle,
  NATIVE_PAD,
  NativeRow,
  RoundButton,
} from "@/components/native/NativeKit";
import { AppLanguageSetting } from "@/components/AppLanguageSetting";
import { DepthButton } from "@/components/gsh-brand";
import { fetchOwnProfile } from "@/lib/api-client";
import { tabBarBottomPadding } from "@/lib/android-insets";
import { useAuthStore } from "@/lib/auth-store";
import { useAppLanguage } from "@/lib/i18n";
import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { useCountUp } from "@/lib/motion";
import { firstMissingStep } from "@/lib/onboardingFlow";
import { openProfileStep } from "@/lib/openProfileStep";
import { getCandidateCompletionBreakdown } from "@/lib/profile-completion";
import { colors, fontFamily, shadows } from "@/lib/theme";

const EDIT_ROWS: Array<{
  icon: IconName;
  label: string;
  step?: number;
  href?: string;
}> = [
  { icon: "user", label: "Name", step: 1 },
  { icon: "map-pin", label: "Where you live", step: 2 },
  { icon: "circle-check", label: "Sponsorship and visa status", step: 3 },
  { icon: "globe", label: "Where you want to work", step: 4 },
  { icon: "briefcase-business", label: "Roles and experience", step: 6 },
  { icon: "banknote", label: "Expected salary", step: 10 },
  { icon: "file-text", label: "CV and career summary", step: 11 },
  { icon: "users-round", label: "Who can find you", step: 13 },
  { icon: "bell", label: "Job alerts", href: "/alerts" },
];

export default function ProfileTab() {
  const signedIn = Boolean(useAuthStore((s) => s.token));
  return signedIn ? <ProfileScreen /> : <GuestProfileHub />;
}

function ProgressBar({ percent }: { percent: number }) {
  const fill = useCountUp(Math.max(0, Math.min(100, percent)), {
    duration: 1000,
    delay: 80,
  });
  const width = Number(String(fill).replace(/,/g, "")) || 0;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(4, width)}%` }]} />
    </View>
  );
}

function ProfileScreen() {
  const ac = useAccountCopy();
  const locale = useAppLanguage((s) => s.locale);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const user = useAuthStore((s) => s.user);

  const profileQuery = useQuery({
    queryKey: ["profile", "me"],
    queryFn: fetchOwnProfile,
  });

  const profile = profileQuery.data as Record<string, unknown> | undefined;
  const firstName =
    typeof profile?.firstName === "string" ? profile.firstName.trim() : "";
  const lastName =
    typeof profile?.lastName === "string" ? profile.lastName.trim() : "";
  const displayName =
    [firstName, lastName].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Your profile";
  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() ||
    displayName.charAt(0).toUpperCase();
  const email =
    (typeof profile?.email === "string" && profile.email) ||
    user?.email ||
    "";

  const completion = useMemo(
    () => getCandidateCompletionBreakdown(profile, locale),
    [profile, locale],
  );
  const missing = completion.missing.filter((item) => !item.filled);
  const percentUp = useCountUp(completion.percent, {
    duration: 1000,
    delay: 150,
  });

  function logout() {
    Alert.alert(ac("Sign out"), ac("You can keep browsing jobs without an account."), [
      { text: ac("Cancel"), style: "cancel" },
      {
        text: ac("Sign out"),
        style: "destructive",
        onPress: () => {
          qc.clear();
          clearAuth();
          router.navigate("/(tabs)/home");
        },
      },
    ]);
  }

  if (profileQuery.isLoading) {
    return (
      <GshScreenShell constrainTabletWidth style={{ backgroundColor: colors.panel }}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={colors.navy} size="large" />
        </View>
      </GshScreenShell>
    );
  }

  return (
    <GshScreenShell constrainTabletWidth style={{ backgroundColor: colors.white }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: tabBarBottomPadding(insets.bottom),
        }}
        showsVerticalScrollIndicator={false}
      >
        <LargeTitle
          title="Profile"
          right={
            <RoundButton
              icon="sliders-horizontal"
              label="Settings"
              onPress={() => router.push("/settings")}
            />
          }
        />

        <View style={styles.identityRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>

        <View style={styles.finishCard}>
          <View style={styles.statsRow}>
            <View>
              <Text style={styles.bigPct}>
                {percentUp}
                <Text style={styles.bigPctMark}>%</Text>
              </Text>
              <Text style={styles.pctLabel}>Profile {completion.percent}% done</Text>
            </View>
            <Text style={styles.fieldsLabel}>{completion.filledCount} of 19 fields</Text>
          </View>
          <View style={{ marginTop: 14 }}>
            <ProgressBar percent={completion.percent} />
          </View>
          {missing.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              <DepthButton
                title="Finish"
                onPress={() =>
                  openProfileStep(firstMissingStep(completion.missing), "profile")
                }
                variant="navy"
                size="md"
              />
            </View>
          ) : null}
        </View>

        {missing.length > 0 ? (
          <>
            <GroupLabel>Still to add</GroupLabel>
            <GroupCard>
              {missing.map((item, index) => (
                <NativeRow
                  key={item.path}
                  icon="pen-line"
                  label={item.label}
                  last={index === missing.length - 1}
                  onPress={() => openProfileStep(item.onboardingStep, "profile")}
                />
              ))}
            </GroupCard>
          </>
        ) : null}

        <GroupLabel>Your details</GroupLabel>
        <GroupCard>
          {EDIT_ROWS.map((row, index) => (
            <NativeRow
              key={row.label}
              icon={row.icon}
              label={row.label}
              last={index === EDIT_ROWS.length - 1}
              onPress={() => {
                if (row.href) {
                  router.push(row.href as never);
                  return;
                }
                openProfileStep(row.step, "profile");
              }}
            />
          ))}
        </GroupCard>

        <GroupLabel>More</GroupLabel>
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
          />
          <NativeRow
            icon="sliders-horizontal"
            label="Settings"
            sub="Language, security and delete account"
            onPress={() => router.push("/settings")}
            last
          />
        </GroupCard>

        <GroupLabel>Language</GroupLabel>
        <View style={styles.langCard}>
          <AppLanguageSetting />
        </View>

        <Pressable
          onPress={logout}
          style={styles.signOut}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </GshScreenShell>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  identityRow: {
    marginTop: 12,
    paddingHorizontal: NATIVE_PAD,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: fontFamily.headingStrong, fontSize: 21, color: colors.white },
  name: { fontFamily: fontFamily.headingStrong, fontSize: 20, color: colors.navy },
  email: { marginTop: 2, fontFamily: fontFamily.regular, fontSize: 14, color: colors.text2 },
  finishCard: {
    marginTop: 20,
    marginHorizontal: 16,
    padding: 18,
    borderRadius: 22,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.card,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  bigPct: { fontFamily: fontFamily.headingStrong, fontSize: 38, lineHeight: 40, color: colors.navy },
  bigPctMark: { fontSize: 26 },
  pctLabel: { marginTop: 4, fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20, color: colors.text2 },
  fieldsLabel: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.text2, marginBottom: 4 },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: colors.paleBlue, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4, backgroundColor: colors.cyan },
  langCard: {
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  signOut: {
    marginTop: 26,
    marginHorizontal: 16,
    minHeight: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: { fontFamily: fontFamily.semiBold, fontSize: 15, color: colors.error },
});
