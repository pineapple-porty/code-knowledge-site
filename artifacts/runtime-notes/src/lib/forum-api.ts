import {
  CreateForumPostBody,
  CreateForumPostResponse,
  CreateForumReplyBody,
  CreateForumReplyParams,
  CreateForumReplyResponse,
  GetForumThreadParams,
  GetForumThreadResponse,
  ListForumPostsQueryParams,
  ListForumPostsResponse,
} from "@workspace/api-zod";
import type {
  ForumBoardSlug,
  ForumMessage,
  ForumPostSummary,
  ForumThread,
} from "@workspace/api-zod";

async function readError(response: Response): Promise<Error> {
  try {
    const payload: unknown = await response.json();
    if (
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
    ) {
      return new Error(payload.error);
    }
  } catch {
    // Use a stable message for empty or non-JSON responses.
  }
  return new Error(`Request failed (${response.status}).`);
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) throw await readError(response);
  return response.json();
}

export async function loadForumPosts(
  boardSlug?: ForumBoardSlug,
): Promise<ForumPostSummary[]> {
  const params = ListForumPostsQueryParams.parse(boardSlug ? { boardSlug } : {});
  const query = params.boardSlug
    ? `?boardSlug=${encodeURIComponent(params.boardSlug)}`
    : "";
  return ListForumPostsResponse.parse(
    await request(`/api/forum/posts${query}`),
  );
}

export async function loadForumThread(postId: string): Promise<ForumThread> {
  const params = GetForumThreadParams.parse({ postId });
  return GetForumThreadResponse.parse(
    await request(`/api/forum/posts/${encodeURIComponent(params.postId)}`),
  );
}

export async function createForumPost(input: {
  boardSlug: ForumBoardSlug;
  title: string;
  content: string;
}): Promise<{ id: string }> {
  const body = CreateForumPostBody.parse(input);
  return CreateForumPostResponse.parse(
    await request("/api/forum/posts", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );
}

export async function createForumReply(
  postId: string,
  content: string,
): Promise<ForumMessage> {
  const params = CreateForumReplyParams.parse({ postId });
  const body = CreateForumReplyBody.parse({ content });
  return CreateForumReplyResponse.parse(
    await request(
      `/api/forum/posts/${encodeURIComponent(params.postId)}/messages`,
      { method: "POST", body: JSON.stringify(body) },
    ),
  );
}
