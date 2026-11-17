import type { Metadata } from "next";
import ForumThreadPage from "../../../../components/forum-thread-page";

export const metadata: Metadata = {
  title: "Forum thread | Code Site",
  description: "Read and reply to a public discussion thread.",
};

export default function ForumThreadRoute() {
  return <ForumThreadPage />;
}
