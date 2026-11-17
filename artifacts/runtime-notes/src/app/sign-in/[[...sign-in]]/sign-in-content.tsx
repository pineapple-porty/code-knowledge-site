"use client";

import { SignIn } from "@clerk/react";

export default function SignInContent() {
  return (
    <main className="auth-page">
      <header className="site-header">
        <a href="/" className="brand">
          <img src="/logo.svg" alt="" />
          <span>Code Site</span>
        </a>
        <nav className="header-links" aria-label="Main navigation">
          <a href="/main/forum">Forum</a>
        </nav>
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
