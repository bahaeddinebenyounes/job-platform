import Link from "next/link";
import ResetPasswordForm from "./ResetPasswordForm";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>

      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p className="text-sm text-red-600">
          This link is invalid.{" "}
          <Link href="/forgot-password" className="underline">
            Request a new one
          </Link>
        </p>
      )}

      <Link href="/login" className="text-sm underline">
        Back to log in
      </Link>
    </main>
  );
}
