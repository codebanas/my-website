import { notFound } from "next/navigation";
import ArHarness from "../ar/ar-harness";
import { isValidUserCode } from "./user-code.mjs";

export const metadata = {
  title: "Banas — 3D Studio",
  description: "Interactive Banas 3D studio for desktop, tablet and phone.",
};

export default async function UserStudioPage({ params }) {
  const { code } = await params;
  if (!isValidUserCode(code)) {
    notFound();
  }

  return <ArHarness userCode={code} />;
}
