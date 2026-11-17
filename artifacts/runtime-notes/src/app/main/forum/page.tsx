import type { Metadata } from "next";
import ForumHome from "../../../components/forum-home";

export const metadata: Metadata = {
  title: "Main Forum | Code Site",
  description: "Browse public discussion boards and threads on Code Site.",
};

export default function MainForumPage() {
  return <ForumHome />;
}
