import type { Metadata } from "next";
import ForumHome from "../../components/forum-home";

export const metadata: Metadata = {
  title: "Forum | Code Site",
  description: "Browse public discussion boards and threads on Code Site.",
};

export default function ForumRoute() {
  return <ForumHome />;
}
