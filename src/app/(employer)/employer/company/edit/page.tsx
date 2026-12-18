import { requireEmployerCompanyPage } from "@/lib/authz/pages";
import { logoUrl } from "@/lib/storage/logo";
import { getMyCompany } from "@/modules/employer/company/service";
import { ProfileEditForm } from "@/components/employer/ProfileEditForm";
import { card, pageTitle, pageSubtitle } from "@/components/ui/styles";

export default async function EditProfilePage() {
  const { companyId } = await requireEmployerCompanyPage();
  const c = await getMyCompany(companyId);
  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className={pageTitle}>Modifier mon profil</h1>
        <p className={pageSubtitle}>Modifiez le nom, le logo, la bannière et la présentation de votre entreprise.</p>
      </header>
      <div className={`${card} p-5`}>
        <ProfileEditForm
          name={c.name}
          tagline={c.tagline ?? ""}
          description={c.description ?? ""}
          logoSrc={logoUrl(c.logoKey)}
          bannerSrc={logoUrl(c.bannerKey)}
        />
      </div>
    </div>
  );
}