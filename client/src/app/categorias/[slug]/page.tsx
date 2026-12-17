import { redirect } from "next/navigation";

export interface CategoryRedirectPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CategoryRedirectPage({
  params,
}: CategoryRedirectPageProps) {
  const { slug } = await params;
  redirect(`/productos?pet_type=${encodeURIComponent(slug)}`);
}
