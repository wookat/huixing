import { redirect } from "next/navigation";

export default async function LegacyBudgetRedirectPage({
  params,
}: {
  params: Promise<{ conf: string }>;
}) {
  const { conf } = await params;
  redirect(`/c/${encodeURIComponent(conf)}`);
}
