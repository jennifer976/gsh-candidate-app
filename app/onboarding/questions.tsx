import { Redirect } from "expo-router";

/** The old sign-up questions are replaced by the one-screen profile step. */
export default function OnboardingQuestions() {
  return <Redirect href="/onboarding/profile-step" />;
}
