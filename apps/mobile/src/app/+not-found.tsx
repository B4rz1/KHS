import { Redirect } from 'expo-router';

/** Old public links (the former home page, find care) and mistyped addresses go to the start: sign-in, or the account. */
export default function NotFound() {
  return <Redirect href="/" />;
}
