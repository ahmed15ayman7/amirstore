import { ownerPage } from "@/lib/admin-page";
import { getSite } from "@/lib/settings";
import ExtrasClient from "@/components/admin/ExtrasClient";

export const dynamic = "force-dynamic";

export default async function ExtrasPage() {
  await ownerPage();
  return <ExtrasClient site={await getSite()} />;
}
