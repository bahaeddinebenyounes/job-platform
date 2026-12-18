import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Circle } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.user.id },
    include: {
      _count: { select: { skills: true, experiences: true, educations: true } },
    },
  });
  if (!profile) redirect("/");

  const steps: { label: string; done: boolean; href?: string }[] = [
    { label: "Add a headline", done: !!profile.headline },
    { label: "Add your location", done: !!profile.location },
    { label: "Write your bio", done: !!profile.bio },
    { label: "Add a skill", done: profile._count.skills > 0, href: "/candidate/cv" },
    {
      label: "Add an experience",
      done: profile._count.experiences > 0,
      href: "/candidate/cv",
    },
    {
      label: "Add your education",
      done: profile._count.educations > 0,
      href: "/candidate/cv",
    },
  ];
  const percent = Math.round(
    (steps.filter((s) => s.done).length / steps.length) * 100
  );

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">My profile</h1>
        <p className="text-sm text-muted">This is what employers see first.</p>
      </div>

      <ProfileForm
        name={session.user.name ?? ""}
        profile={{
          phone: profile.phone,
          location: profile.location,
          headline: profile.headline,
          bio: profile.bio,
        }}
      >
        <section className="rounded-2xl border border-line bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Profile strength</h2>
            <span className="text-sm font-semibold text-brand">{percent}%</span>
          </div>
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${percent}%` }}
            />
          </div>

          <ul className="flex flex-col gap-2">
            {steps.map((step) => {
              const row = (
                <>
                  {step.done ? (
                    <CheckCircle2 size={18} className="text-brand" />
                  ) : (
                    <Circle size={18} className="text-line" />
                  )}
                  {step.label}
                </>
              );
              const rowClass = `flex items-center gap-2 text-sm ${
                step.done ? "text-muted line-through" : ""
              }`;

              return (
                <li key={step.label}>
                  {step.href && !step.done ? (
                    <Link
                      href={step.href}
                      className={`${rowClass} transition hover:text-brand`}
                    >
                      {row}
                    </Link>
                  ) : (
                    <span className={rowClass}>{row}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </ProfileForm>
    </main>
  );
}