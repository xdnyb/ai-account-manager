import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
const cache = globalThis as typeof globalThis & { aamDb?: PrismaClient };
export const db = (cache.aamDb ??= new PrismaClient());
export const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export async function currentUser() {
  const token = (await cookies()).get("aam-session")?.value;
  const session =
    token &&
    /^[a-f0-9]{64}$/.test(token) &&
    (await db.session.findUnique({
      where: { digest: digest(token) },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            employment: true,
          },
        },
      },
    }));
  if (
    !session ||
    session.user.employment === "已离职" ||
    session.expires <= new Date()
  )
    redirect("/login");
  return session.user;
}

export async function rememberedUser() {
  const token = (await cookies()).get("aam-remember")?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const saved = await db.session.findUnique({
    where: { digest: digest("remember:" + token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          employment: true,
        },
      },
    },
  });
  return saved &&
    saved.user.employment !== "已离职" &&
    saved.expires > new Date()
    ? saved.user
    : null;
}
