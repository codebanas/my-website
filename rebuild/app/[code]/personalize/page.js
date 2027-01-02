import { notFound } from "next/navigation";
import ArHarness from "../../ar/ar-harness";
import { isValidUserCode } from "../user-code.mjs";

export const metadata = { title: "Personalize Banas" };

export default async function PersonalizePage({ params }) {
  const { code } = await params;
  if (!isValidUserCode(code)) notFound();
  return <ArHarness userCode={code} sceneMode />;
}
