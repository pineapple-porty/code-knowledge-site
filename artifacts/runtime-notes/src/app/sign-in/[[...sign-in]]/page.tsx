import SignInContent from "./sign-in-content";

const signInPaths = [
  [],
  ["sso-callback"],
  ["factor-one"],
  ["factor-two"],
  ["reset-password"],
];

export const dynamicParams = false;

export function generateStaticParams() {
  return signInPaths.map((segments) => ({ "sign-in": segments }));
}

export default function SignInPage() {
  return <SignInContent />;
}
