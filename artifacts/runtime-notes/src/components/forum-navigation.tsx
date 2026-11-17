"use client";

import Link from "next/link";
import { useUser } from "@clerk/react";

export default function ForumNavigation() {
  const { isLoaded, user } = useUser();

  return (
    <header className="forum-header">
      <Link href="/" className="forum-brand">
        Code Site
      </Link>
      <nav className="forum-nav" aria-label="Main navigation">
        <Link href="/main/forum">Forum</Link>
        {isLoaded && user ? (
          <Link href="/account">Account</Link>
        ) : (
          <>
            <Link href="/sign-in">Sign in</Link>
            <Link href="/sign-up">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
