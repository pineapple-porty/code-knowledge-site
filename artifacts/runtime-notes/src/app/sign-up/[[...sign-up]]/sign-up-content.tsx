"use client";

import { SignUp } from "@clerk/react";

export default function SignUpContent() {
  return (
    <main className="auth-page">
      <header className="site-header">
        <a href="/" className="brand">
          <img src="/logo.svg" alt="" />
          <span>Code Site</span>
        </a>
        <nav className="header-links" aria-label="Main navigation">
          <a href="/main/forum">Go to forum</a>
        </nav>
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
