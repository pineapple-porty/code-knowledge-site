"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/react";
import { useEffect, useState, type FormEvent } from "react";
import type { ForumBoard, ForumBoardSlug } from "../lib/forum-boards";
import { createForumPost, loadForumPosts } from "../lib/forum-api";
import type { ForumPostSummary } from "@workspace/api-zod";
import ForumNavigation from "./forum-navigation";

function formatDate(value: Date | string): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ForumBoardPage({ board }: { board: ForumBoard }) {
  const router = useRouter();
  const { isLoaded, user } = useUser();
  const [posts, setPosts] = useState<ForumPostSummary[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [formError, setFormError] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  useEffect(() => {
    let active = true;
    setPosts(null);
    setLoadError("");
    loadForumPosts(board.slug)
      .then((items) => {
        if (active) setPosts(items);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError(cause instanceof Error ? cause.message : "Could not load this board.");
          setPosts([]);
        }
      });
    return () => {
      active = false;
    };
  }, [board.slug]);

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setIsPosting(true);
    try {
      const post = await createForumPost({
        boardSlug: board.slug as ForumBoardSlug,
        title,
        content,
      });
      router.push(`/main/forum/thread?id=${encodeURIComponent(post.id)}`);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Could not publish your thread.");
      setIsPosting(false);
    }
  }

  return (
    <main className="forum-page">
      <ForumNavigation />
      <div className="forum-main">
        <p className="forum-breadcrumb">
          <Link href="/main/forum">Main forum</Link> / {board.name}
        </p>
        <section aria-labelledby="board-title">
          <p className="forum-kicker">Discussion board</p>
          <h1 className="forum-title" id="board-title">{board.name}</h1>
          <p className="forum-intro">{board.description}</p>
        </section>

        <section className="forum-board-content" aria-labelledby="threads-title">
          <div className="forum-section-heading">
            <h2 id="threads-title">Threads</h2>
            <span>{posts?.length ?? "—"} shown</span>
          </div>
          {posts === null ? (
            <p className="forum-state" role="status">Loading threads…</p>
          ) : loadError ? (
            <p className="forum-state forum-error" role="alert">{loadError}</p>
          ) : posts.length === 0 ? (
            <p className="forum-state">There are no threads here yet.</p>
          ) : (
            <div className="forum-thread-list">
              {posts.map((post) => (
                <Link
                  className="forum-thread-row"
                  href={`/main/forum/thread?id=${encodeURIComponent(post.id)}`}
                  key={post.id}
                >
                  <span className="forum-thread-row-main">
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
              ))}
            </div>
          )}
        </section>

        <section className="forum-compose-section" aria-labelledby="new-thread-title">
          <h2 id="new-thread-title">Start a thread</h2>
          {isLoaded && user ? (
            <form className="forum-form" onSubmit={submitPost}>
              <label htmlFor="forum-post-title">Title</label>
              <input
                id="forum-post-title"
                maxLength={200}
                onChange={(event) => setTitle(event.target.value)}
                required
                value={title}
              />
              <label htmlFor="forum-post-content">Post</label>
              <textarea
                id="forum-post-content"
                maxLength={20000}
                onChange={(event) => setContent(event.target.value)}
                required
                rows={6}
                value={content}
              />
              {formError && <p className="forum-error" role="alert">{formError}</p>}
              <button
                className="primary-button forum-submit"
                disabled={isPosting || !title.trim() || !content.trim()}
                type="submit"
              >
                {isPosting ? "Posting…" : "Post thread"}
              </button>
            </form>
          ) : isLoaded ? (
            <p className="forum-sign-in-prompt">
              <Link href="/sign-in">Sign in</Link> to start a discussion.
            </p>
          ) : (
            <p className="forum-state" role="status">Checking your account…</p>
          )}
        </section>
      </div>
    </main>
  );
}
