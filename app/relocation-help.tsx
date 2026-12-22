import Screen from "@/components/RelocationHelpRequestsScreen";
import { withSignIn } from "@/components/SignInGate";

export default withSignIn(Screen, {
  icon: "compass-outline",
  title: "Relocation help",
  body: "Sign in to see your earlier specialist requests.",
});
