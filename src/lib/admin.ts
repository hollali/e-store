import { auth } from "@/lib/auth/server";

export function isAdminEmail(email: unknown): boolean {
  if (typeof email !== "string") return false;
  const admins = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}

export async function requireAdmin() {
  const { data: session } = await auth.getSession();
  const email = (session?.user as any)?.email;
  if (!session?.user?.id || !isAdminEmail(email)) return null;
  return { userId: session.user.id, email: String(email) };
}
