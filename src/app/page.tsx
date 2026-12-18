import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function RootPage() {
  const session = await auth();
  if (session?.user) redirect("/home");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <p>You are not logged in.</p>
      <Link href="/login" className="underline">
        Log in
      </Link>
    </main>
  );
}