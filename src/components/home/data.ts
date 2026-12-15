import type { ConnectedCardData } from "../project-detail/Cards";
import type { ProjectColor, ProjectTone } from "../projectColors";
import { STORIES, type Story } from "../growth/stories";

// 홈 (Figma "홈 | 브리핑 받기 전" 100:2968)

export const PROJECT_NAME: Record<ProjectColor, string> = {
  pink: "마케팅 공모전",
  orange: "자기소개서",
  blue: "밴드 동아리",
};

// 원래 오늘의 브리핑 카드 묶음 (Figma "홈 | 브리핑 받기 전" 100:2968): 앞 → 뒤 순서 (파랑이 맨 앞, 주황 가운데, 분홍 맨 뒤).
// 이 카드들은 브리핑 재생이 모두 같은 기본 이야기(아래 HOME_DEFAULT_STORY)
export const ORIGINAL_BRIEFING_CARDS: ConnectedCardData[] = [
  { art: 5, tone: "blue", tags: ["밴드 동아리", "마케팅 공모전"], title: "방법을 바로 확정하지 않고,\n작게 시도해 차이를 확인했어요", evidenceCount: 10 },
  { art: 15, tone: "orange", tags: ["자기소개서", "밴드 동아리", "마케팅 공..."], title: "막연했던 어려움을 나눠,\n먼저 바꿀 부분을 찾았어요", evidenceCount: 5 },
  { art: 23, tone: "pink", tags: ["마케팅 공모전", "밴드 동아리"], title: "예상과 다른 결과를 살펴,\n다음 시도에 바꿀 점을 찾았어요", evidenceCount: 9 },
];

// 지금은 이야기(Figma "성장" 181:1226)가 있는 카드 3장으로 바꿔, 카드마다 자기 이야기를 재생한다.
// 원래 카드로 되돌리려면 USE_STORY_CARDS를 false로
const USE_STORY_CARDS = true;
const STORY_CARD_SLUGS = ["plan", "audience", "feedback"]; // 파랑 · 주황 · 보라 (앞 → 뒤, Figma처럼 첫 화면은 파랑이 맨 앞)

// 원래 홈 카드(ORIGINAL_BRIEFING_CARDS)가 재생하던 기본 이야기. 이야기가 없는 카드는 이걸 재생한다
export const HOME_DEFAULT_STORY: Story = {
  title: "정답이 보이지 않을 때, 먼저 기준부터 세우는 편이에요",
  discovery: "최근 프로젝트를 분석하는 과정에서 이전에는 서로 다른 경험으로 남아 있던 기록들이\n하나의 패턴으로 이어질 가능성을 발견했습니다",
  cards: [
    { tone: "pink", card: { tag: "마케팅 공모전", source: "notion", text: "캠페인 방향이 막연하게 느껴져\n타깃·문제·메시지를 나눠\n살피고 좁힐 대상을 정했어요" } },
    { tone: "orange", card: { tag: "자기소개서", source: "notion", text: "경험을 글로 풀기 어려워\n상황·역할·행동을 나눠 적고\n설명이 부족한 부분을 찾았어요" } },
    { tone: "blue", card: { tag: "밴드 동아리", source: "kakao", text: "합주 소리가 어긋나는 구간을\n박자·음량·시작 신호로 나눠\n먼저 맞춰 볼 부분을 정했어요" } },
  ],
  connected: ORIGINAL_BRIEFING_CARDS[1], // 막연했던 어려움을 나눠, 먼저 바꿀 부분을 찾았어요 (82%)
  common: ["행동하기 전에 기준을 먼저 정의했어요", "여러 선택지를 같은 기준으로 비교했어요", "상황이 바뀌어도 기준을 유지하며 결정했어요"],
  pattern: { highlight: "판단 기준을 먼저 세우는 방식", note: "이는 앞으로 비슷한 선택의 순간에서도 활용될 수 있는" },
  save: "앞으로 비슷한 경험이 생겼을 때",
};

// 브리핑 카드 한 장: 묶음에 보이는 카드, 재생할 이야기, "자세히 보러가기" 주소
export type BriefingItem = { card: ConnectedCardData; story: Story; href: string };

export const BRIEFINGS: BriefingItem[] = USE_STORY_CARDS
  ? STORY_CARD_SLUGS.map((slug) => ({ card: STORIES[slug].connected, story: STORIES[slug], href: `/growth/connected/${slug}` }))
  : ORIGINAL_BRIEFING_CARDS.map((card) => ({ card, story: HOME_DEFAULT_STORY, href: "/growth/connected" }));

/** 홈이 쓰는 프로젝트 목록: 열쇠 → 이름·색. 가짜 데이터는 색 이름이 열쇠, DB는 프로젝트 id. 넣은 순서가 필터 칩 순서 */
export type HomeProjects = Record<string, { name: string; tone: ProjectTone }>;

export const HOME_PROJECTS: HomeProjects = Object.fromEntries(
  (Object.entries(PROJECT_NAME) as [ProjectColor, string][]).map(([tone, name]) => [tone, { name, tone }]),
);

/** draft: 버튼을 누르면 보여 줄 글 (답장 초안·조정안·준비 목록). 비어 있으면 버튼을 숨긴다 */
export type Change = { id: string; project: string; kind: string; title: string; desc: string; action: string; draft?: string };

// 주요 변경 사항. "캠페인 타깃" 카드는 Figma 태그가 자기소개서였지만 내용·필터 개수(마케팅 공모전 2, 자기소개서 1)에 맞춰 마케팅 공모전으로
export const CHANGES: Change[] = [
  { id: "rehearsal-time", project: "blue", kind: "합주 일정 변경", title: "다음 합주는\n오후 7시에 시작해요", desc: "기존 오후 6시에서\n한 시간 늦춰졌어요", action: "참석 여부 답하기", draft: "7시로 바뀐 거 확인했어요! 토요일 합주 [참석할게요 / 이번엔 어려워요]." },
  { id: "deadline", project: "orange", kind: "접수 일정 변경", title: "지원 마감이\n사흘 미뤄졌어요", desc: "남은 문항과 검토 시간을 반영해\n작성 일정 조정안을 준비했어요", action: "일정 조정안 보기", draft: "- 마감이 사흘 미뤄져 남은 2문항을 하루씩 나눠 써요\n- 하루는 전체 문항을 소리 내 읽으며 검토해요\n- 마지막 날은 분량·맞춤법만 확인하고 제출해요" },
  { id: "target", project: "pink", kind: "타깃 변경", title: "캠페인 타깃이\n대학생으로 좁혀졌어요", desc: "기존 메시지에서\n검토할 부분을 정리했어요", action: "검토 내용 보기", draft: "- 첫 화면 문구를 대학생이 자주 쓰는 말로 바꿔요\n- 직장인 사례 2개를 캠퍼스 사례로 바꿔요\n- 할인 혜택을 학생증 인증 기준으로 다시 써요" },
  { id: "pages", project: "pink", kind: "제출 분량 변경", title: "제안서를 15장 이내로\n줄여야 해요", desc: "현재 18장인 구성에서\n합칠 수 있는 내용을 정리했어요", action: "축약안 검토하기", draft: "- 3~4장 시장 분석을 한 장 표로 합쳐요\n- 8장 사례 중 가장 약한 하나를 빼요\n- 부록으로 옮길 수 있는 세부 일정 1장을 옮겨요" },
  { id: "venue", project: "blue", kind: "리허설 장소 변경", title: "리허설 장소가\n학생회관 무대로 바뀌었어요", desc: "새 장소에서 확인할 장비와\n이동 준비를 정리했어요", action: "준비 목록 보기", draft: "- 학생회관 무대 콘센트 위치와 개수 확인\n- 드럼 세트 대여 여부를 학생회에 문의\n- 동아리방에서 무대까지 장비 옮길 사람 3명 정하기" },
  { id: "show-time", project: "blue", kind: "공연 시간 변경", title: "공연 시간이\n20분으로 줄었어요", desc: "기존 곡 구성에서 5분을 줄일\n조정안을 준비했어요", action: "곡 구성안 보기", draft: "- 두 번째 곡 간주를 한 번만 연주해요\n- 곡 사이 멘트를 1분 안으로 줄여요\n- 마지막 곡 반복 후렴을 한 번 줄여요" },
];

// manual: 스테디가 스스로 한 일 ("이어지는 경험 N개를 찾았어요" — 새벽 배치). 화면 이름은 "스테디"
export type Source = "kakao" | "notion" | "calendar" | "drive" | "ai-chat" | "photo" | "manual";

export const SOURCE_NAME: Record<Source, string> = {
  kakao: "카카오톡",
  notion: "노션",
  calendar: "캘린더",
  drive: "Google Drive",
  "ai-chat": "AI 대화",
  photo: "사진",
  manual: "스테디",
};

// 스테디 히스토리: time이 없으면 진행 중. project가 없으면 프로젝트와 상관없는 기록
export type HistoryItem = { id?: string; source: Source; project?: string; text: string; time?: string };

export const HISTORY: HistoryItem[] = [
  { source: "kakao", project: "blue", text: "팀 대화방의 새 메시지에서 공연 준비 논의를 확인했어요.", time: "11:20" },
  { source: "notion", project: "pink", text: "‘공모전 기획’에서 캠페인 수정 내용을 확인했어요.", time: "11:14" },
  { source: "notion", project: "orange", text: "‘문항별 초안’에서 지원 동기 수정 내용을 확인했어요.", time: "11:07" },
  { source: "kakao", project: "blue", text: "팀원들이 제안한 공연 후보곡 3곡을 확인했어요.", time: "11:00" },
  { source: "kakao", project: "blue", text: "곡 선정 기준에 관한 팀원들의 의견을 확인했어요.", time: "10:55" },
  { source: "calendar", project: "blue", text: "공동 캘린더에서 합주 시간이 오후 6시에서 7시로 변경된 것을 확인했어요.", time: "10:48" },
  { source: "notion", project: "pink", text: "‘타깃 분석’에서 주 고객층을 대학생으로 좁힌 내용을 확인했어요.", time: "10:42" },
  { source: "drive", project: "pink", text: "‘공모전 제안서’에 경쟁사 비교 내용이 추가된 것을 확인했어요.", time: "10:35" },
  { source: "notion", project: "pink", text: "‘아이디어 비교’에 캠페인 후보별 장단점이 정리된 것을 확인했어요.", time: "10:28" },
  { source: "notion", project: "orange", text: "‘경험 정리’에 공모전 기획 경험이 추가된 것을 확인했어요.", time: "10:20" },
  { source: "drive", project: "orange", text: "‘자기소개서 초안’에서 문제 해결 사례가 수정된 것을 확인했어요.", time: "10:12" },
  { source: "notion", project: "orange", text: "‘지원 준비’에 자기소개서 문항과 제출 일정이 정리된 것을 확인했어요.", time: "10:05" },
];
