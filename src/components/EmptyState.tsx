import type { ReactNode } from "react";

/*
 * 빈 화면 문구: 굵은 제목 16px + 회색 설명 14px, 가운데 정렬.
 * 프로젝트 목록·피드백 빈 화면과 같은 글자 모양 (ProjectHome·ConnectionHome). 위치(위 여백 등)는 쓰는 곳에서 className으로
 */
export default function EmptyState({
  title,
  desc,
  className = "",
}: {
  title: string;
  desc?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center gap-[6px] text-center font-semibold break-keep ${className}`}
    >
      <p className="text-[16px] leading-[20px] font-bold text-ink-sub">
        {title}
      </p>
      {desc && (
        <p className="text-[14px] leading-[17.5px] text-ink-muted">{desc}</p>
      )}
    </div>
  );
}
