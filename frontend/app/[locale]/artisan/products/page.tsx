import { redirect } from "next/navigation";

export default function ArtisanProductsRedirect({ params }: { params: { locale: string } }) {
  redirect(`/${params.locale}/artisan/dashboard`);
}
