import { Stack, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { GshScreenShell } from "@/components/GshScreenShell";
import {
  BackBar,
  CountryPhotoCard,
  GroupCard,
  LargeTitle,
  NATIVE_PAD,
  NativeRow,
  SearchPill,
} from "@/components/native/NativeKit";
import { useAccountCopy } from "@/lib/i18n/useAccountCopy";
import { PUBLIC_COUNTRIES } from "@/lib/publicResources";
import { useLiveRoleCounts } from "@/lib/useLiveRoleCounts";
import { colors, fontFamily } from "@/lib/theme";

const GAP = 12;

export default function CountriesScreen() {
  const ac = useAccountCopy();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const counts = useLiveRoleCounts().data;
  const [query, setQuery] = useState("");

  const cardW = Math.floor((Math.min(width, 560) - NATIVE_PAD * 2 - GAP) / 2);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = PUBLIC_COUNTRIES.filter((c) => !q || ac(c.name).toLowerCase().includes(q));
    // Most live roles first; countries without a live count keep the guide order after them.
    return [...rows].sort((a, b) => (counts?.get(b.iso2.toUpperCase()) ?? -1) - (counts?.get(a.iso2.toUpperCase()) ?? -1));
  }, [query, counts, ac]);

  return (
    <GshScreenShell constrainTabletWidth style={styles.shell}>
      <Stack.Screen options={{ headerShown: false }} />
      <BackBar onBack={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))} />
      <ScrollView contentContainerStyle={styles.pad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <LargeTitle
          title={ac("Know before you go")}
          sub={ac("Explore jobs, everyday life and the practical steps of a move. Find a place that fits you.")}
        />
        <View style={styles.search}>
          <SearchPill
            value={query}
            onChangeText={setQuery}
            onSubmit={() => undefined}
            placeholder="Search countries"
          />
        </View>

        <View style={{ marginTop: 16, marginHorizontal: -4 }}>
          <GroupCard>
            <NativeRow
              icon="git-compare"
              label={ac("Compare destinations")}
              sub={ac("Two or three countries, side by side.")}
              onPress={() => router.push("/compare-countries")}
              last
            />
          </GroupCard>
        </View>

        <View style={styles.grid}>
          {list.map((country) => (
            <CountryPhotoCard
              key={country.slug}
              slug={country.slug}
              code={country.iso2.toUpperCase()}
              name={ac(country.name)}
              count={counts?.get(country.iso2.toUpperCase())}
              fallbackLine={country.currencyCode}
              width={cardW}
              twoLineName
              onPress={() => router.push(`/country/${country.slug}`)}
            />
          ))}
        </View>
        {list.length === 0 ? <Text style={styles.none}>No country matches that search.</Text> : null}

      </ScrollView>
    </GshScreenShell>
  );
}

const styles = StyleSheet.create({
  shell: { backgroundColor: colors.white },
  pad: { paddingBottom: 40 },
  search: { marginTop: 16, paddingHorizontal: NATIVE_PAD },
  grid: {
    marginTop: 18,
    paddingHorizontal: NATIVE_PAD,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
  },
  none: { marginTop: 16, paddingHorizontal: NATIVE_PAD, fontFamily: fontFamily.regular, fontSize: 15, color: colors.text2 },
});
