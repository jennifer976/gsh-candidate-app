import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import * as NavigationBar from "expo-navigation-bar";
import { colors } from "@/lib/theme";

/** Every screen now has a white top edge (native white header), so the status bar icons are always dark. */

async function applyAndroidChrome() {
  if (Platform.OS !== "android") return;
  try {
    // Prefer inline (relative) nav so tabs/scroll aren't covered. No-ops if edge-to-edge locks it.
    await NavigationBar.setPositionAsync("relative");
  } catch {
    /* edge-to-edge / unsupported */
  }
  try {
    await NavigationBar.setBackgroundColorAsync(colors.white);
    await NavigationBar.setButtonStyleAsync("dark");
  } catch {
    /* ignore */
  }
}

/**
 * Keep system chrome from covering Native Tabs / scroll content.
 * Re-apply on resume — some OEMs reset overlay mode after splash.
 */
export function AndroidSystemUiBootstrap() {

  useEffect(() => {
    void applyAndroidChrome();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void applyAndroidChrome();
    });
    return () => sub.remove();
  }, []);

  return <StatusBar style="dark" hidden={false} />;
}
