import { Spinner, StatusScreen } from "@/components/StatusScreen";

// 페이지를 여는 동안 (데이터 함수가 DB를 읽는 동안) 가운데 돌아가는 표시
export default function Loading() {
  return (
    <StatusScreen>
      <Spinner />
      <p role="status" className="text-[14px] leading-[17.5px] font-semibold text-ink-muted">
        불러오는 중이에요
      </p>
    </StatusScreen>
  );
}
