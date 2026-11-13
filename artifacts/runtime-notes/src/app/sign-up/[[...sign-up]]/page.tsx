import SignUpContent from "./sign-up-content";

const signUpPaths = [
  [],
  ["sso-callback"],
  ["verify-email-address"],
  ["verify-phone-number"],
  ["factor-one"],
];

export const dynamicParams = false;

export function generateStaticParams() {
  return signUpPaths.map((segments) => ({ "sign-up": segments }));
}

export default function SignUpPage() {
  return <SignUpContent />;
}
