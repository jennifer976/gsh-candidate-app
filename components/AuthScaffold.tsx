import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { brandMarkNavy } from "@/lib/brand-assets";
import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { colors, fontFamily } from "@/lib/theme";

type Mode = "register" | "signin";

/** Navy onboarding frame shared by sign in and create account. */
export function AuthScaffold({
  mode,
  onSwitchMode,
  lead,
  highlight,
  subtitle,
  children,
  footer,
}: {
  mode?: Mode;
  onSwitchMode?: (mode: Mode) => void;
  lead?: string;
  highlight: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const router = useRouter();
  const ac = useAccountCopy();
  const canGoBack = router.canGoBack();

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.topRow}>
              {canGoBack ? (
                <Pressable
                  onPress={() => router.back()}
                  style={styles.back}
                  accessibilityRole="button"
                  accessibilityLabel={ac("Back")}
                  hitSlop={6}
                >
                  <Ionicons name="arrow-back" size={20} color={colors.navy} />
                </Pressable>
              ) : null}
            </View>

            <Image
              source={brandMarkNavy}
              style={styles.mark}
              resizeMode="contain"
              accessibilityLabel="Global Sponsor Hub"
            />
            <Text style={styles.title} accessibilityRole="header">
              {[lead, highlight].filter(Boolean).join(" ").replace(/\.$/, "")}
              <Text style={{ color: colors.cyan }}>.</Text>
            </Text>
            <Text style={styles.subtitle}>{subtitle}</Text>

            {mode && onSwitchMode ? (
              <View style={styles.switch} accessibilityRole="tablist">
                {(
                  [
                    ["register", ac("Create account")],
                    ["signin", ac("Sign in")],
                  ] as const
                ).map(([id, label]) => {
                  const active = mode === id;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => (active ? undefined : onSwitchMode(id))}
                      style={[styles.switchCell, active && styles.switchCellOn]}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={[styles.switchText, active && styles.switchTextOn]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <View style={styles.body}>{children}</View>
            {footer}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

export function AuthField({
  label,
  trailing,
  ...input
}: TextInputProps & { label: string; trailing?: ReactNode }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputWrap, focused && styles.inputWrapFocused]}>
        <TextInput
          {...input}
          accessibilityLabel={input.accessibilityLabel ?? label}
          placeholderTextColor={colors.text2}
          selectionColor={colors.navy}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={styles.input}
        />
        {trailing}
      </View>
    </View>
  );
}

export function AuthFeedback({ children }: { children: string }) {
  return (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.feedback}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 },
  topRow: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  mark: { width: 44, height: 44, marginTop: 14 },
  title: { marginTop: 14, fontFamily: fontFamily.headingStrong, fontSize: 30, lineHeight: 36, letterSpacing: -0.9, color: colors.navy },
  subtitle: {
    marginTop: 8,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text2,
  },
  switch: {
    marginTop: 20,
    flexDirection: "row",
    padding: 4,
    gap: 4,
    borderRadius: 14,
    backgroundColor: colors.panel,
  },
  switchCell: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  switchCellOn: { backgroundColor: colors.white, shadowColor: colors.navy, shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  switchText: { fontFamily: fontFamily.semiBold, fontSize: 13.5, color: colors.text2 },
  switchTextOn: { color: colors.navy },
  body: { marginTop: 20 },
  field: { marginBottom: 14 },
  fieldLabel: {
    marginBottom: 6,
    fontFamily: fontFamily.semiBold,
    fontSize: 13,
    color: colors.navy,
  },
  inputWrap: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.panel,
    backgroundColor: colors.panel,
  },
  inputWrapFocused: { borderColor: colors.navy, backgroundColor: colors.white },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 15 : 12,
    fontSize: 16,
    fontFamily: fontFamily.medium,
    color: colors.navy,
  },
  feedback: {
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.coralTint,
    color: colors.coralText,
    fontFamily: fontFamily.medium,
    lineHeight: 21,
  },
});
