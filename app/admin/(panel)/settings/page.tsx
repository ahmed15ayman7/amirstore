import { ownerPage } from "@/lib/admin-page";
import { getSecrets, getSite } from "@/lib/settings";
import SettingsClient from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await ownerPage();
  const [site, sec] = await Promise.all([getSite(), getSecrets()]);
  return (
    <SettingsClient
      site={site}
      secrets={{ tgChat: sec.tgChat ?? "", tgTokenSet: !!sec.tgToken, gaProperty: sec.gaProperty ?? "", gaClientEmail: sec.gaClientEmail ?? "", gaKeySet: !!sec.gaPrivateKey }}
    />
  );
}
