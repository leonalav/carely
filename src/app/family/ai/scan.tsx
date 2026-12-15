import { Redirect } from 'expo-router';

/** Old "Pill scanner" route: scanning now happens inside the chat, as an attachment. */
export default function MedLookup() {
  return <Redirect href="/family/ai?camera=medicine" />;
}
