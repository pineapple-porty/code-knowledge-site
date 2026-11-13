"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/react";
import { useEffect } from "react";

export default function Home() {
  const router = useRouter();
  const { isLoaded, user } = useUser();

  useEffect(() => {
    if (isLoaded && user) router.replace("/account");
  }, [isLoaded, router, user]);

  if (!isLoaded || user) {
    return <div className="loading-state">Loading your account…</div>;
  }

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link href="/" className="brand">
          <img src="/logo.svg" alt="" />
          <span>Code Site</span>
        </Link>
        <nav className="header-links" aria-label="Account">
          <Link href="/sign-in">Sign in</Link>
          <Link className="button-link" href="/sign-up">Create account</Link>
        </nav>
      </header>

      <section className="home-content">
        <p className="eyebrow">A fresh start</p>
        <h1>Your account,<br />ready when you are.</h1>
        <p className="home-description">
          Create an account with your email and password, then choose the name
          that appears on your profile.
        </p>
        <div className="home-actions">
          <Link className="button-link" href="/sign-up">Create account</Link>
          <Link className="secondary-link" href="/sign-in">I already have an account</Link>
        </div>
      </section>
    </main>
  );
}
