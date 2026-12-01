import "server-only";
import { redirect } from "next/navigation";
import { getAdmin, type AdminUser } from "@/lib/admin-auth";

/** for owner-only pages: staff get sent to the orders page */
export async function ownerPage(): Promise<AdminUser> {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  if (a.role !== "owner") redirect("/admin/orders");
  return a;
}

export async function staffPage(): Promise<AdminUser> {
  const a = await getAdmin();
  if (!a) redirect("/admin/login");
  return a;
}
