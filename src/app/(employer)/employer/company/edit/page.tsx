import { requireEmployerCompanyPage } from "@/lib/authz/pages";
import { getMyCompany } from "@/modules/employer/company/service";
import { ProfileEditForm } from "@/components/employer/ProfileEditForm";

export default async function EditProfilePage() {
  const { companyId } = await requireEmployerCompanyPage();
  const c = await getMyCompany(companyId);
  return (
    <main className="p-6">
      <h1 className="mb-6 text-center text-2xl font-semibold">Modifier mon profil</h1>
      <ProfileEditForm tagline={c.tagline ?? ""} description={c.description ?? ""} />
    </main>
  );
}