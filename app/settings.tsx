import { withSignIn } from "@/components/SignInGate";
import { AppLanguageSetting } from "@/components/AppLanguageSetting";
import { useAppCopy } from "@/lib/i18n";
import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DepthButton } from "@/components/gsh-brand";
import { BackBar, LargeTitle } from "@/components/native/NativeKit";
import { GshLinkRow, GshSectionTitle } from "@/components/gsh-ui-kit";
import { GshScreenBackground } from "@/components/GshScreenBackground";
import { changePassword, deleteCandidateAccount } from "@/lib/api-client";
import {
  messageForDeleteAccountError,
  permanentDeleteButtonDisabled,
} from "@/lib/delete-account";
import { useAuthStore } from "@/lib/auth-store";
import { useHapticsPreference } from "@/lib/haptics";
import { stackScrollContentStyle } from "@/lib/screen-layout";
import { colors, fontFamily, radii } from "@/lib/theme";

function SettingsScreen() {
  const { t } = useAppCopy();
  const ac = useAccountCopy();
  const router = useRouter();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const hapticsEnabled = useHapticsPreference((s) => s.enabled);
  const setHapticsEnabled = useHapticsPreference((s) => s.setEnabled);

  const deleteMut = useMutation({
    mutationFn: () =>
      deleteCandidateAccount(deletePassword, deleteReason.trim()),
    onSuccess: () => {
      setDeletePassword("");
      setDeleteReason("");
      setDeleteConfirmed(false);
      clearAuth();
      Alert.alert(t("deleted"), t("deletedHelp"), [
        { text: t("ok"), onPress: () => router.replace("/login") },
      ]);
    },
    onError: (error: unknown) =>
      Alert.alert(
        t("deleteError"),
        messageForDeleteAccountError(error, t("retrySupport")),
      ),
  });

  const deleteLocked = permanentDeleteButtonDisabled(
    deleteConfirmed,
    deleteMut.isPending,
  );

  const mut = useMutation({
    mutationFn: () => changePassword(currentPassword, newPassword),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
      Alert.alert(t("updated"), t("updatedHelp"));
    },
    onError: () => Alert.alert(t("updateError"), t("retry")),
  });

  function confirmDeleteAccount() {
    if (!deleteConfirmed) {
      Alert.alert(t("confirmationRequired"), t("confirmationHelp"));
      return;
    }
    if (deleteReason.trim().length < 10) {
      Alert.alert(t("reasonRequired"), t("reasonHelp"));
      return;
    }
    if (deletePassword.length < 1) {
      Alert.alert(t("passwordRequired"), t("passwordHelp"));
      return;
    }
    Alert.alert(t("confirmDelete"), t("confirmDeleteHelp"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("deleteAccount"),
        style: "destructive",
        onPress: () => deleteMut.mutate(),
      },
    ]);
  }

  function savePw() {
    if (newPassword.length < 8) {
      Alert.alert(t("tooShort"), t("tooShortHelp"));
      return;
    }
    if (newPassword !== confirm) {
      Alert.alert(t("mismatch"), t("mismatchHelp"));
      return;
    }
    mut.mutate();
  }

  return (
    <GshScreenBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <BackBar onBack={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/profile"))} />
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.pad}
            showsVerticalScrollIndicator={false}
          >
            <View style={{ marginHorizontal: -16, marginBottom: 8 }}>
              <LargeTitle title={t("settings")} sub={t("intro")} />
            </View>

            <AppLanguageSetting />
            {Platform.OS !== "web" ? (
              <>
                <GshSectionTitle title={t("notifications")} topSpacing="none" />
                <View style={styles.hapticsRow}>
                  <View style={styles.hapticsCopy}>
                    <Text style={styles.hapticsTitle}>{t("vibration")}</Text>
                    <Text style={styles.hapticsHelp}>{t("vibrationHelp")}</Text>
                  </View>
                  <Switch
                    accessibilityLabel={t("vibration")}
                    value={hapticsEnabled}
                    onValueChange={setHapticsEnabled}
                    trackColor={{ false: "#d5dae6", true: "#0d194e" }}
                    thumbColor={colors.white}
                  />
                </View>
                <GshLinkRow
                  title={t("deviceSettings")}
                  subtitle={t("deviceHelp")}
                  icon="phone-portrait-outline"
                  accent="ocean"
                  onPress={() => void Linking.openSettings()}
                />
              </>
            ) : null}

            <GshSectionTitle title={t("security")} hint={t("securityHelp")} />
            <Text style={styles.label}>{t("currentPassword")}</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              accessibilityLabel={t("currentPassword")}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              autoCapitalize="none"
            />
            <Text style={styles.label}>{t("newPassword")}</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              accessibilityLabel={t("newPassword")}
              value={newPassword}
              onChangeText={setNewPassword}
              autoCapitalize="none"
            />
            <Text style={styles.label}>{t("confirmPassword")}</Text>
            <TextInput
              style={styles.input}
              secureTextEntry
              accessibilityLabel={t("confirmPassword")}
              value={confirm}
              onChangeText={setConfirm}
              autoCapitalize="none"
            />

            <DepthButton
              title={mut.isPending ? t("saving") : t("updatePassword")}
              onPress={savePw}
              disabled={mut.isPending}
              variant="navy"
              size="md"
              icon={null}
              style={{ marginTop: 8 }}
            />

            <GshSectionTitle title={ac("Your data")} />
            <Text style={styles.sectionHint}>
              {ac("To request a copy of your data or help deleting your account, email:")}{" "}
              <Text
                style={styles.dataLink}
                accessibilityRole="link"
                onPress={() =>
                  void Linking.openURL(
                    "mailto:info@globalsponsorhub.com?subject=Data%20request%20%E2%80%94%20Global%20Sponsor%20Hub",
                  )
                }
              >
                info@globalsponsorhub.com
              </Text>
            </Text>

            <GshSectionTitle title={t("closeAccount")} />
            <View style={styles.dangerCard}>
              <Text style={styles.dangerTitle}>{t("deleteAccount")}</Text>
              <Text style={styles.sectionHint}>{t("deleteHelp")}</Text>
              <Text style={styles.label}>{t("reason")}</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={deleteReason}
                onChangeText={setDeleteReason}
                editable={!deleteMut.isPending}
                placeholder={t("reasonPlaceholder")}
                placeholderTextColor={colors.placeholder}
                multiline
                maxLength={4000}
                textAlignVertical="top"
              />
              <Text style={styles.label}>{t("currentPassword")}</Text>
              <TextInput
                style={styles.input}
                secureTextEntry
                value={deletePassword}
                onChangeText={setDeletePassword}
                autoCapitalize="none"
                editable={!deleteMut.isPending}
                placeholder={t("currentPassword")}
                placeholderTextColor={colors.placeholder}
              />
              <Pressable
                style={styles.understandRow}
                onPress={() => setDeleteConfirmed((v) => !v)}
                disabled={deleteMut.isPending}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: deleteConfirmed }}
              >
                <View
                  style={[
                    styles.checkboxOuter,
                    deleteConfirmed && styles.checkboxOuterOn,
                  ]}
                >
                  {deleteConfirmed ? (
                    <Ionicons
                      name="checkmark"
                      size={16}
                      color={colors.background}
                    />
                  ) : null}
                </View>
                <Text style={styles.understandText}>{t("acknowledge")}</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.deleteAccountBtn,
                  deleteLocked && styles.deleteAccountBtnDisabled,
                ]}
                onPress={confirmDeleteAccount}
                disabled={deleteLocked}
                accessibilityRole="button"
                accessibilityState={{ disabled: deleteLocked }}
                accessibilityLabel={t("permanentDelete")}
              >
                <Text style={styles.deleteAccountBtnText}>
                  {deleteMut.isPending ? t("deleting") : t("permanentDelete")}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GshScreenBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  hapticsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 10,
  },
  hapticsCopy: { flex: 1, gap: 4 },
  hapticsTitle: { fontFamily: fontFamily.semiBold, fontSize: 16, color: colors.navy },
  hapticsHelp: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, color: colors.textMarketing },
  pad: { ...stackScrollContentStyle, paddingBottom: 40 },
  sectionHint: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textMarketing,
    marginBottom: 12,
    lineHeight: 20,
  },
  dataLink: {
    fontFamily: fontFamily.semiBold,
    color: colors.navy,
    textDecorationLine: "underline",
  },
  label: {
    fontSize: 13,
    fontFamily: fontFamily.semiBold,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 14 : 12,
    fontSize: 16,
    fontFamily: fontFamily.regular,
    backgroundColor: colors.panel,
    marginBottom: 12,
    color: colors.textPrimary,
  },
  dangerCard: {
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 22,
    padding: 16,
    backgroundColor: "rgba(220, 38, 38, 0.05)",
  },
  dangerTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.error,
    marginBottom: 4,
  },
  textArea: {
    minHeight: 96,
    paddingTop: 12,
  },
  understandRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 4,
    marginBottom: 12,
  },
  checkboxOuter: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.error,
    marginTop: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  checkboxOuterOn: {
    backgroundColor: colors.error,
    borderColor: colors.error,
  },
  understandText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  deleteAccountBtn: {
    marginTop: 4,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: colors.error,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  deleteAccountBtnDisabled: { opacity: 0.55 },
  deleteAccountBtnText: {
    fontFamily: fontFamily.semiBold,
    fontSize: 15,
    color: colors.error,
  },
});

export default withSignIn(SettingsScreen, {
  icon: "settings-outline",
  title: "Account settings",
  body: "Sign in to manage your account, notifications and privacy.",
});
