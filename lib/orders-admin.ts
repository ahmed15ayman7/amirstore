import "server-only";
import { prisma } from "@/lib/db";

/**
 * Status changes and their effect on points:
 * - to "paid" or "done": credit the earned points once (pointsCredited)
 * - to "cancel": take back credited earned points and refund the points the customer used
 * - out of "cancel" again: charge the used points again
 * noPoints: mark paid/done without giving the earned points (the order's pointsEarned is zeroed, so a later cancel takes nothing back)
 */
export async function setOrderStatus(id: string, status: string, by: string, opts: { noPoints?: boolean } = {}) {
  return prisma.$transaction(async (tx) => {
    const o = await tx.order.findUniqueOrThrow({ where: { id } });
    const from = ["new", "paid", "done", "cancel"].includes(o.status) ? o.status : "new";
    if (from === status) return o;
    if (opts.noPoints && (status === "paid" || status === "done") && !o.pointsCredited && o.pointsEarned) {
      o.pointsEarned = 0;
      await tx.order.update({ where: { id }, data: { pointsEarned: 0 } });
    }
    let credited = o.pointsCredited, delta = 0;
    const log: { amount: number; reason: string }[] = [];
    if ((status === "paid" || status === "done") && !credited && o.pointsEarned) {
      delta += o.pointsEarned; credited = true; log.push({ amount: o.pointsEarned, reason: `طلب #${o.id} اتدفع` });
    }
    if (status === "cancel") {
      if (credited && o.pointsEarned) { delta -= o.pointsEarned; credited = false; log.push({ amount: -o.pointsEarned, reason: `إلغاء طلب #${o.id}` }); }
      if (o.pointsUsed) { delta += o.pointsUsed; log.push({ amount: o.pointsUsed, reason: `رجوع النقاط المستخدمة في #${o.id}` }); }
    }
    if (from === "cancel" && status !== "cancel" && o.pointsUsed) {
      delta -= o.pointsUsed; log.push({ amount: -o.pointsUsed, reason: `إعادة تفعيل طلب #${o.id}` });
    }
    if (delta) {
      const u = await tx.user.findUniqueOrThrow({ where: { id: o.userId }, select: { points: true } });
      await tx.user.update({ where: { id: o.userId }, data: { points: Math.max(0, u.points + delta) } });
      await tx.pointsLog.createMany({ data: log.map((l) => ({ ...l, userId: o.userId, by })) });
    }
    return tx.order.update({ where: { id }, data: { status, pointsCredited: credited } });
  });
}
