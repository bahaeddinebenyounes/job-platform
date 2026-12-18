import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { getEmployerContext } from "@/lib/authz/employer";
import { CompanyForm } from "@/components/employer/CompanyForm";
import { card, pageTitle, pageSubtitle } from "@/components/ui/styles";

export default async function NewCompanyPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "EMPLOYER") redirect("/");

  const ctx = await getEmployerContext();
  if (ctx.companyId) redirect("/employer/company");

  const places = await prisma.place.findMany({
    orderBy: [{ governorate: "asc" }, { name: "asc" }],
    select: { id: true, name: true, governorate: true },
  });

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className={pageTitle}>Créer le compte de mon entreprise</h1>
        <p className={pageSubtitle}>Quelques informations pour commencer à recruter.</p>
      </header>
      <div className={`${card} p-5`}>
        <CompanyForm places={places} />
      </div>
    </div>
  );
}