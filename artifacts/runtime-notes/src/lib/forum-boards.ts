import type { ForumBoardSlug as ApiForumBoardSlug } from "@workspace/api-zod";

export type ForumBoardSlug = ApiForumBoardSlug;

export const FORUM_BOARDS: {
  slug: ForumBoardSlug;
  name: string;
  description: string;
}[] = [
  {
    slug: "shell-language",
    name: "Shell language",
    description: "Bash, Zsh, Fish, PowerShell, terminal tools, and shell scripts.",
  },
  {
    slug: "ruby",
    name: "Ruby",
    description: "Ruby scripting, small tools, and experiments.",
  },
  {
    slug: "lua",
    name: "Lua",
    description: "Lua scripts, embedded projects, and Lua-powered tools.",
  },
  {
    slug: "javascript",
    name: "JavaScript",
    description: "JavaScript projects, browser ideas, and server-side scripts.",
  },
  {
    slug: "python",
    name: "Python",
    description: "Automation, prototypes, scripts, and Python projects.",
  },
  {
    slug: "other-projects",
    name: "Other projects",
    description: "Projects and topics that do not fit the other boards.",
  },
];

export type ForumBoard = (typeof FORUM_BOARDS)[number];

export function getForumBoard(slug: string) {
  return FORUM_BOARDS.find((board) => board.slug === slug);
}
