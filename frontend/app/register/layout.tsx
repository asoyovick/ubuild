import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create account | UBuild",
  description: "Create a UBuild account to set up a project workspace and manage team access.",
  other: {
    "color-scheme": "dark",
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
