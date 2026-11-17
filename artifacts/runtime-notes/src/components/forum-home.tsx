"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadForumPosts } from "../lib/forum-api";
import { FORUM_BOARDS } from "../lib/forum-boards";
import type { ForumPostSummary } from "@workspace/api-zod";
import ForumNavigation from "./forum-navigation";

function formatDate(value: Date | string): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ForumHome() {
  const [posts, setPosts] = useState<ForumPostSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadForumPosts()
      .then((items) => {
        if (active) setPosts(items);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load forum posts.");
          setPosts([]);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="forum-page">
      <ForumNavigation />
      <div className="forum-main">
        <section aria-labelledby="forum-title">
          <p className="forum-kicker">Public discussion boards</p>
          <h1 className="forum-title" id="forum-title">Main forum</h1>
          <p className="forum-intro">
            Browse discussions and threads without an account. Sign in when you want to start a
            discussion or reply.
          </p>
        </section>

        <section aria-labelledby="boards-title">
          <div className="forum-section-heading">
            <h2 id="boards-title">Boards</h2>
            <span>{FORUM_BOARDS.length} topics</span>
          </div>
          <div className="forum-board-list" aria-label="Forum boards">
            {FORUM_BOARDS.map((board, index) => (
              <Link
                className="forum-board"
                href={`/main/forum/${board.slug}`}
                key={board.slug}
              >
                <span className="forum-board-number" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="forum-board-copy">
                  <strong>{board.name}</strong>
                  <span className="forum-board-description">{board.description}</span>
                </span>
                <span className="forum-board-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="forum-recent-section" aria-labelledby="recent-posts-title">
          <div className="forum-section-heading">
            <h2 id="recent-posts-title">Recent threads</h2>
            <span>Latest activity</span>
          </div>
          {posts === null ? (
            <p className="forum-state" role="status">Loading threads…</p>
          ) : error ? (
            <p className="forum-state forum-error" role="alert">{error}</p>
          ) : posts.length === 0 ? (
            <p className="forum-state">No threads yet. Choose a board to start a discussion.</p>
          ) : (
            <div className="forum-thread-list">
              {posts.map((post) => {
                const board = FORUM_BOARDS.find((item) => item.slug === post.boardSlug);
                return (
                  <Link
                    className="forum-thread-row"
                    href={`/main/forum/thread?id=${encodeURIComponent(post.id)}`}
                    key={post.id}
                  >
                    <span className="forum-thread-row-main">
                      <span className="forum-thread-board">{board?.name ?? "Forum"}</span>
                      <strong>{post.title}</strong>
                      <span className="forum-thread-excerpt">{post.excerpt}</span>
                      <span className="forum-thread-meta">
                        {post.authorName} · started {formatDate(post.createdAt)} · last activity{" "}
                        {formatDate(post.lastActivityAt)}
                      </span>
                    </span>
                    <span className="forum-reply-count">
                      {post.replyCount} {post.replyCount === 1 ? "reply" : "replies"}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
