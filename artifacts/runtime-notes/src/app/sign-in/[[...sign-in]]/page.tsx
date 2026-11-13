import { SignIn } from "@clerk/react";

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
  return (
    <main className="auth-page">
      <header className="site-header">
        <a href="/" className="brand">
          <img src="/logo.svg" alt="" />
          <span>Code Site</span>
        </a>
      </header>
      <div className="auth-title">
        <h1>Sign in</h1>
        <p>Use the email and password for your account.</p>
      </div>
      <div className="auth-widget">
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          forceRedirectUrl="/account"
          fallbackRedirectUrl="/account"
        />
      </div>
    </main>
  );
}
