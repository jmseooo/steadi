import { notFound } from "next/navigation";
import MomentDetail from "@/components/growth/MomentDetail";
import { MOMENTS } from "@/components/growth/moments";
import { getMoment } from "@/lib/data";

export const dynamicParams = false;

// 카테고리 5개는 고정 (로그인 여부와 상관없이 같은 주소)
export function generateStaticParams() {
  return MOMENTS.map((m) => ({ slug: m.slug }));
}

export default async function MomentPage({ params }: PageProps<"/growth/moments/[slug]">) {
  const { slug } = await params;
  const found = await getMoment(slug);
  if (!found) notFound();
  return <MomentDetail moment={found.moment} cards={found.cards} />;
}
