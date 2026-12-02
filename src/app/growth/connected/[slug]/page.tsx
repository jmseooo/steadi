import { notFound } from "next/navigation";
import ConnectedStory from "@/components/growth/ConnectedStory";
import { getStory, getStorySlugs } from "@/lib/data";

// 연결된 경험 이야기. 시연은 이야기 5개(Figma 181:1226)를 미리 만들고, 로그인 사용자는 연결된 경험 id로 들어올 때 만든다
// 성장 바퀴·프로젝트 세부의 연결된 경험 카드·홈 브리핑에서 들어온다
export const generateStaticParams = async () => (await getStorySlugs()).map((slug) => ({ slug }));

export default async function StoryPage({ params, searchParams }: PageProps<"/growth/connected/[slug]">) {
  const { slug } = await params;
  const found = await getStory(slug);
  if (!found) notFound();
  const { story, suggestions } = found;
  // 개발 모드에서만 ?scene= 으로 원하는 장면부터 (화면 확인용)
  const q = process.env.NODE_ENV === "production" ? {} : await searchParams;
  return <ConnectedStory key={slug} story={story} suggestions={suggestions} startScene={Number(q.scene) || 1} />;
}
