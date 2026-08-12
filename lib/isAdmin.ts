import { Session } from "next-auth";

export function isAdmin(session: Session | null | undefined): boolean {
  if (!session?.user?.email || !process.env.ADMIN_EMAIL) {
    return false;
  }
  return (
    session.user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase()
  );
}
