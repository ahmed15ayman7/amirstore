import { prisma } from "@/lib/db";
import { ownerPage } from "@/lib/admin-page";
import { getSite } from "@/lib/settings";
import ContentClient from "@/components/admin/ContentClient";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await ownerPage();
  const [site, faq, services, plats] = await Promise.all([
    getSite(),
    prisma.faq.findMany({ orderBy: { sort: "asc" } }),
    prisma.service.findMany({ orderBy: { sort: "asc" } }),
    prisma.platform.findMany({ orderBy: { sort: "asc" }, select: { key: true, label: true } }),
  ]);
  return <ContentClient site={site} faq={faq.map((f) => ({ id: f.id, question: f.question, answer: f.answer }))} services={services.map((s) => ({ id: s.id, emoji: s.emoji, title: s.title, desc: s.desc, tab: s.tab }))} plats={plats} />;
}
