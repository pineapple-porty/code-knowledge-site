"use client";

import Link from "next/link";
import { useUser } from "@clerk/react";
import { useEffect, useState, type FormEvent } from "react";
import type { ForumMessage, ForumThread } from "@workspace/api-zod";
import { createForumReply, loadForumThread } from "../lib/forum-api";
import { getForumBoard } from "../lib/forum-boards";
import ForumNavigation from "./forum-navigation";
import ForumModeration from "./forum-moderation";
import { loadMyProfile } from "../lib/profile-api";

function formatDate(value: Date | string): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function ForumThreadPage() {
  const { isLoaded, user } = useUser();
  const [thread, setThread] = useState<ForumThread | null>(null);
  const [postId, setPostId] = useState("");
  const [loadError, setLoadError] = useState("");
  const [reply, setReply] = useState("");
  const [replyError, setReplyError] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [adminIdentity, setAdminIdentity] = useState<string | null>(null);
  const isAdmin = isLoaded && Boolean(user && adminIdentity === user.id);

  useEffect(() => {
    let active = true;
    setAdminIdentity(null);
    if (isLoaded && user) {
      loadMyProfile().then((profile) => {
        if (active) setAdminIdentity(profile.isAdmin ? user.id : null);
      }).catch(() => {
        if (active) setAdminIdentity(null);
      });
    }
    return () => { active = false; };
  }, [isLoaded, user?.id]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id") ?? "";
    setPostId(id);
    if (!id) {
      setLoadError("This thread link is missing its post id.");
      return;
    }

    let active = true;
    loadForumThread(id)
      .then((value) => {
        if (active) setThread(value);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError(cause instanceof Error ? cause.message : "Could not load this thread.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!postId) return;
    setReplyError("");
    setIsReplying(true);
    try {
      const created = await createForumReply(postId, reply);
      setThread((current) =>
        current ? { ...current, messages: [...current.messages, created] } : current,
      );
      setReply("");
    } catch (cause) {
      setReplyError(cause instanceof Error ? cause.message : "Could not publish your reply.");
    } finally {
      setIsReplying(false);
    }
  }

  const board = thread ? getForumBoard(thread.post.boardSlug) : undefined;

  return (
    <main className="forum-page">
      <ForumNavigation />
      <div className="forum-main forum-thread-page">
        {thread && board && (
          <p className="forum-breadcrumb">
            <Link href="/main/forum">Main forum</Link> /{" "}
            <Link href={`/main/forum/${board.slug}`}>{board.name}</Link>
          </p>
        )}
        {loadError ? (
          <p className="forum-state forum-error" role="alert">{loadError}</p>
        ) : !thread ? (
          <p className="forum-state" role="status">Loading thread…</p>
        ) : (
          <>
            <article className="forum-original-post">
              <p className="forum-kicker">{board?.name ?? "Forum thread"}</p>
              <h1 className="forum-title">{thread.post.title}</h1>
              <p className="forum-thread-meta">
                Posted by {thread.post.authorName} · {formatDate(thread.post.createdAt)}
              </p>
              <div className="forum-post-content">{thread.post.content}</div>
              {isAdmin && <ForumModeration
                key={`post-${user?.id}-${thread.post.id}`}
                postId={thread.post.id} boardSlug={thread.post.boardSlug}
                title={thread.post.title} content={thread.post.content}
                onSaved={(content, title) => setThread((current) => current ? {
                  ...current, post: { ...current.post, content, title: title ?? current.post.title },
                } : current)}
              />}
            </article>

            <section className="forum-replies" aria-labelledby="replies-title">
              <div className="forum-section-heading">
                <h2 id="replies-title">Replies</h2>
                <span>{thread.messages.length}</span>
              </div>
              {thread.messages.length === 0 ? (
                <p className="forum-state">No replies yet.</p>
              ) : (
                <div className="forum-reply-list">
                  {thread.messages.map((message: ForumMessage) => (
                    <article className="forum-reply" key={message.id}>
                      <p className="forum-thread-meta">
                        {message.authorName} · {formatDate(message.createdAt)}
                      </p>
                      <div className="forum-post-content">{message.content}</div>
                      {isAdmin && <ForumModeration
                        key={`reply-${user?.id}-${message.id}`}
                        postId={thread.post.id} boardSlug={thread.post.boardSlug}
                        messageId={message.id} content={message.content}
                        onSaved={(content) => setThread((current) => current ? {
                          ...current,
                          messages: current.messages.map((item) => item.id === message.id ? { ...item, content } : item),
                        } : current)}
                        onDeleted={() => setThread((current) => current ? {
                          ...current, messages: current.messages.filter((item) => item.id !== message.id),
                        } : current)}
                      />}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="forum-compose-section" aria-labelledby="reply-title">
              <h2 id="reply-title">Write a reply</h2>
              {isLoaded && user ? (
                <form className="forum-form" onSubmit={submitReply}>
                  <label htmlFor="forum-reply-content">Your reply</label>
                  <textarea
                    id="forum-reply-content"
                    maxLength={10000}
                    onChange={(event) => setReply(event.target.value)}
                    required
                    rows={5}
                    value={reply}
                  />
                  {replyError && <p className="forum-error" role="alert">{replyError}</p>}
                  <button
                    className="primary-button forum-submit"
                    disabled={isReplying || !reply.trim()}
                    type="submit"
                  >
                    {isReplying ? "Replying…" : "Post reply"}
                  </button>
                </form>
              ) : isLoaded ? (
                <p className="forum-sign-in-prompt">
                  <Link href="/sign-in">Sign in</Link> to reply to this thread.
                </p>
              ) : (
                <p className="forum-state" role="status">Checking your account…</p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
