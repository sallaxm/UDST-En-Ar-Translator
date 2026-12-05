import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "How the Lecture Translator works, its privacy notice and terms of use.",
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
