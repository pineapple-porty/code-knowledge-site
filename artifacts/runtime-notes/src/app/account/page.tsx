"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useClerk, useUser } from "@clerk/react";
import { useEffect, useState, type FormEvent } from "react";
import { loadMyProfile, saveMyDisplayName } from "../../lib/profile-api";

export default function AccountPage() {
  const router = useRouter();
  const { signOut } = useClerk();
  const { isLoaded, user } = useUser();
  const [displayName, setDisplayName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      router.replace("/");
      return;
    }

    let cancelled = false;
    loadMyProfile()
      .then((profile) => {
        if (cancelled) return;
        setDisplayName(profile.displayName ?? user.fullName ?? "");
        setIsAdmin(profile.isAdmin);
        setMessage(profile.displayName ? "Your profile is saved." : "");
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setMessage("Could not load your profile. Try refreshing the page.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, router, user]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(false);
    setMessage("");

    try {
      const result = await saveMyDisplayName(displayName.trim());
      setDisplayName(result.displayName ?? displayName.trim());
      setMessage("Your name is saved.");
    } catch (saveError) {
      setError(true);
      setMessage(saveError instanceof Error ? saveError.message : "Could not save your name.");
    } finally {
      setSaving(false);
    }
  }

  if (!isLoaded || !user || loading) {
    return <div className="loading-state">Loading your profile…</div>;
  }

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link href="/" className="brand">
          <img src="/logo.svg" alt="" />
          <span>Code Site</span>
        </Link>
        <nav className="header-links" aria-label="Account">
          <Link href="/main/forum">Forum</Link>
          <button className="text-button" onClick={() => signOut({ redirectUrl: "/" })}>
            Sign out
          </button>
        </nav>
      </header>

      <section className="account-card">
        <p className="eyebrow">Account</p>
        <h1>Welcome{displayName ? `, ${displayName}` : ""}.</h1>
        <p className="account-email">
          {user.primaryEmailAddress?.emailAddress ?? "Email address not available"}
        </p>
        {isAdmin && <p className="admin-account-badge">Administrator account</p>}
        <form className="profile-form" onSubmit={saveProfile}>
          <label htmlFor="display-name">Name</label>
          <input
            id="display-name"
            name="displayName"
            autoComplete="name"
            maxLength={100}
            required
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Your name"
          />
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save name"}
          </button>
          <p className={"form-message" + (error ? " error" : "")} role="status" aria-live="polite">
            {message}
          </p>
        </form>
        <footer className="account-footer">
          <span className="text-button">Password and sign-in are handled securely by Clerk.</span>
        </footer>
      </section>
    </main>
  );
}
