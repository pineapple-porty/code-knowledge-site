import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ForumBoardPage from "../../../../components/forum-board-page";
import { FORUM_BOARDS, getForumBoard } from "../../../../lib/forum-boards";

export const dynamicParams = false;

export function generateStaticParams() {
  return FORUM_BOARDS.map((board) => ({ boardSlug: board.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ boardSlug: string }>;
}): Promise<Metadata> {
  const { boardSlug } = await params;
  const board = getForumBoard(boardSlug);
  if (!board) return { title: "Forum board | Code Site" };
  return { title: `${board.name} | Code Site Forum`, description: board.description };
}

export default async function ForumBoardRoute({
  params,
}: {
  params: Promise<{ boardSlug: string }>;
}) {
  const { boardSlug } = await params;
  const board = getForumBoard(boardSlug);
  if (!board) notFound();
  return <ForumBoardPage board={board} />;
}
