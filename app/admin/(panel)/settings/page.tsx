import { ownerPage } from "@/lib/admin-page";
import { getSecrets, getSite } from "@/lib/settings";
import SettingsClient from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await ownerPage();
  const [site, sec] = await Promise.all([getSite(), getSecrets()]);
  // secrets never reach the browser: only whether they're set
  return (
    <SettingsClient
      site={site}
      integrations={{ tgBot: sec.tgBot ?? "", tgLinked: !!(sec.tgToken && sec.tgChat), gaProperty: sec.gaProperty ?? "", gaEmail: sec.gaClientEmail ?? "", gaKey: !!sec.gaPrivateKey }}
    />
  );
}
