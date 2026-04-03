import { Redirect } from "expo-router";

/** Manager sign-in was removed from mobile; use the web portal, then use the same account here only if your role allows it. */
export default function ManagerLoginRedirect() {
  return <Redirect href="/login" />;
}
