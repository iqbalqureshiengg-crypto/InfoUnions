import { redirect } from "next/navigation";
import { SignInForm } from "@/components/account/AuthForms";
import { getCurrentVendorUser } from "@/lib/member-auth";

export const metadata = { title: "Vendor portal" };

export default async function VendorLogin() {
  if (await getCurrentVendorUser()) redirect("/vendor-portal");
  return (
    <>
      <h1 className="text-xl font-bold">Vendor portal</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Review enquiries and confirm meetings. Access is by invitation from our team.</p>
      <SignInForm area="vendor" />
    </>
  );
}
