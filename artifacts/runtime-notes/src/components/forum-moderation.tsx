"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  deleteForumPost, deleteForumReply, editForumPost, editForumReply,
} from "../lib/forum-api";

type Props = {
  postId: string;
  boardSlug: string;
  messageId?: string;
  title?: string;
  content: string;
  onSaved: (content: string, title?: string) => void;
  onDeleted?: () => void;
};

export default function ForumModeration(props: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const kind = props.messageId ? "reply" : "thread";
  const fieldId = `moderate-${props.messageId ?? props.postId}`;

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (props.messageId) await editForumReply(props.postId, props.messageId, content);
      else await editForumPost(props.postId, { title, content });
      props.onSaved(content.trim(), title.trim());
      setEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const warning = props.messageId
      ? "Delete this reply? This cannot be undone."
      : "Delete this entire thread and all of its replies? This cannot be undone.";
    if (!window.confirm(warning)) return;
    setBusy(true);
    setError("");
    try {
      if (props.messageId) {
        await deleteForumReply(props.postId, props.messageId);
        props.onDeleted?.();
      } else {
        await deleteForumPost(props.postId);
        router.push(`/main/forum/${props.boardSlug}`);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete content.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="forum-moderation">
      {editing ? (
        <form className="forum-form moderation-form" onSubmit={save}>
          <fieldset disabled={busy}>
            {!props.messageId && <>
              <label htmlFor={`${fieldId}-title`}>Thread title</label>
              <input id={`${fieldId}-title`} value={title} required maxLength={200}
                onChange={(event) => setTitle(event.target.value)} />
            </>}
            <label htmlFor={fieldId}>{props.messageId ? "Reply text" : "Opening post"}</label>
            <textarea id={fieldId} value={content} rows={6} required
              maxLength={props.messageId ? 10000 : 20000}
              onChange={(event) => setContent(event.target.value)} />
            <div className="moderation-actions">
              <button className="primary-button" type="submit"
                disabled={!content.trim() || (!props.messageId && !title.trim())}>
                {busy ? "Saving…" : `Save ${kind}`}
              </button>
              <button className="moderation-button" type="button" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <div className="moderation-actions">
          <button className="moderation-button" type="button" disabled={busy} onClick={() => {
            setTitle(props.title ?? "");
            setContent(props.content);
            setError("");
            setEditing(true);
          }}>Edit {kind}</button>
          <button className="moderation-button moderation-danger" type="button" disabled={busy} onClick={remove}>
            {busy ? "Deleting…" : `Delete ${kind}`}
          </button>
        </div>
      )}
      {error && <p className="forum-error" role="alert">{error}</p>}
    </div>
  );
}
