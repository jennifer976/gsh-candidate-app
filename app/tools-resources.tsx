import { useAppCopy } from "@/lib/i18n";
import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { type Href, Stack, useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "@/components/Icon";
import { DepthButton, SupportChip } from "@/components/gsh-brand";
import { BackBar, GroupCard, LargeTitle, NativeRow, RowHead } from "@/components/native/NativeKit";
import { CountryRail, Tile } from "@/components/v3";
import { useLastCvCheck } from "@/lib/cv-check-history";
import { useRelocationPerksNav } from "@/lib/use-relocation-perks-nav";
import { colors, fontFamily } from "@/lib/theme";

type Link = { icon: IconName; label: string; hint?: string; href: Href };

/** The one place for tools, move planning, reading and help. */
export default function ToolsAndResourcesScreen() {
  const { t } = useAppCopy();
  const ac = useAccountCopy();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const relocationPerksNav = useRelocationPerksNav();
  const lastCvCheck = useLastCvCheck();

  const jobReady: Link[] = [
    {
      icon: "git-compare",
      label: ac("CV and job comparison"),
      hint: ac("Match your CV to a role"),
      href: "/ats-assistant",
    },
    {
      icon: "pen-line",
      label: ac("Cover letter template"),
      hint: ac("For visa-sponsored roles"),
      href: "/resources/visa-sponsorship-cover-letter-template",
    },
    {
      icon: "shield-check",
      label: ac("Scam checklist"),
      hint: ac("Spot fake job offers"),
      href: "/resources/job-offer-scam-checklist",
    },
    {
      icon: "building-2",
      label: ac("Company directory"),
      hint: ac("Employers hiring with us"),
      href: "/companies",
    },
  ];

  const move: Link[] = [
    {
      icon: "compass",
      label: ac("Plan the visa, and the move"),
      hint: ac("Visa, housing, and money after a hire."),
      href: "/relocation-help",
    },
    {
      icon: "git-compare",
      label: ac("Compare countries"),
      hint: t("resourcesCompareHelp"),
      href: "/compare-countries",
    },
    {
      icon: "coins",
      label: ac("Currency converter"),
      hint: t("resourcesSalaryHelp"),
      href: "/currency-converter",
    },
    {
      icon: "clipboard-list",
      label: ac("Relocation worksheets"),
      hint: t("resourcesWorksheetsHelp"),
      href: "/relocation-worksheets",
    },
    {
      icon: "users-round",
      label: ac("Specialist help"),
      hint: t("resourcesSpecialistsHelp"),
      href: "/partners",
    },
    {
      icon: "plane",
      label: relocationPerksNav.title,
      hint: relocationPerksNav.subtitle,
      href: "/relocation-perks",
    },
  ];

  const reading: Link[] = [
    {
      icon: "file-text",
      label: ac("Guides"),
      hint: t("resourcesPracticalHelp"),
      href: "/resources",
    },
    {
      icon: "newspaper",
      label: t("resourcesBlog"),
      hint: t("resourcesBlogHelp"),
      href: "/blog",
    },
    {
      icon: "megaphone",
      label: t("resourcesNews"),
      hint: t("resourcesNewsHelp"),
      href: "/news",
    },
  ];

  const help: { icon: IconName; label: string; href: Href }[] = [
    { icon: "circle-help", label: t("screenFAQs"), href: "/faq" },
    { icon: "mail", label: t("screenContact"), href: "/contact" },
    { icon: "message-square", label: t("resourcesFeedback"), href: "/feedback" },
    { icon: "scale", label: t("resourcesLegal"), href: "/legal" },
  ];

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: t("resources"), headerShown: false }} />
      <BackBar onBack={goBack} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 40 }}
        showsVerticalScrollIndicator={false}
      >
        <LargeTitle title={ac("Your career toolkit")} sub={ac("Free for job seekers.")} />

        <View style={styles.pad}>
          <View style={styles.feature}>
            <SupportChip label={ac("Recommended")} />
            <Text style={styles.featureTitle}>{ac("CV quality check")}</Text>
            <Text style={styles.featureBody}>
              {ac("Check structure, contact details, dates, and measurable results.")}
            </Text>
            {lastCvCheck ? (
              <Text style={styles.lastScoreText}>
                {ac("Last score {score}/100", { score: lastCvCheck.score })}
              </Text>
            ) : null}
            <DepthButton
              title={lastCvCheck ? ac("Check again") : ac("Start")}
              onPress={() => router.push("/cv-quality-checker")}
              variant="navy"
              size="md"
              style={{ marginTop: 16 }}
            />
            <View style={styles.featureNote}>
              <Icon name="lock" size={14} color={colors.navy} strokeWidth={1.8} />
              <Text style={styles.featureNoteText}>{ac("Runs on your phone")}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <RowHead title={ac("Get job-ready")} />
          <View style={[styles.pad, styles.grid]}>
            {jobReady.map((item) => (
              <Tile
                key={item.label}
                icon={item.icon}
                title={item.label}
                hint={item.hint}
                onPress={() => router.push(item.href)}
                style={styles.tile}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <RowHead title={ac("Plan your move")} onMore={() => router.push("/countries")} />
          <CountryRail
            onSelectCountry={(slug) => router.push(`/country/${encodeURIComponent(slug)}` as Href)}
          />
          <View style={{ marginTop: 12 }}>
            <GroupCard>
              {move.map((item, index) => (
                <NativeRow
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  sub={item.hint}
                  onPress={() => router.push(item.href)}
                  last={index === move.length - 1}
                />
              ))}
            </GroupCard>
          </View>
        </View>

        <View style={styles.section}>
          <RowHead title={ac("Resources")} />
          <View style={{ marginTop: 10 }}>
            <GroupCard>
              {reading.map((item, index) => (
                <NativeRow
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  sub={item.hint}
                  onPress={() => router.push(item.href)}
                  last={index === reading.length - 1}
                />
              ))}
            </GroupCard>
          </View>
        </View>

        <View style={styles.section}>
          <RowHead title={ac("Questions or feedback")} />
          <View style={{ marginTop: 10 }}>
            <GroupCard>
              {help.map((item, index) => (
                <NativeRow
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  onPress={() => router.push(item.href)}
                  last={index === help.length - 1}
                />
              ))}
            </GroupCard>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  pad: { paddingHorizontal: 16 },
  feature: {
    marginTop: 16,
    backgroundColor: colors.paleBlue,
    borderRadius: 24,
    padding: 20,
  },
  featureTitle: {
    marginTop: 12,
    fontFamily: fontFamily.headingStrong,
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.5,
    color: colors.navy,
  },
  featureBody: {
    marginTop: 6,
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text2,
  },
  lastScoreText: { marginTop: 10, fontFamily: fontFamily.semiBold, fontSize: 14, color: colors.navy },
  featureNote: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  featureNoteText: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.text2 },
  section: { marginTop: 26 },
  grid: { marginTop: 10, flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexBasis: "47%", flexGrow: 1 },
});
