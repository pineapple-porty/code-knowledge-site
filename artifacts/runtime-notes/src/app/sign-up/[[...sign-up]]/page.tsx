import { SignUp } from "@clerk/react";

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
  return (
    <main className="auth-page">
      <header className="site-header">
        <a href="/" className="brand">
          <img src="/logo.svg" alt="" />
          <span>Code Site</span>
        </a>
      </header>
      <div className="auth-title">
        <h1>Create an account</h1>
        <p>After verifying your email, add a name to your profile.</p>
      </div>
      <div className="auth-widget">
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          forceRedirectUrl="/account"
          fallbackRedirectUrl="/account"
        />
      </div>
    </main>
  );
}
