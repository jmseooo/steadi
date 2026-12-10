"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import { disconnectService } from "@/lib/connections/actions";
import { loadServiceConnections } from "@/lib/profile/actions";
import Modal from "./Modal";
import { ALERT_ITEMS, type AlertKey, type Profile, type ProfileService } from "./profileData";

// 프로필 (Figma "프로필" 153:4984): GNB 프로필 사진을 누르면 메뉴(153:5823),
// 메뉴에서 프로필·서비스 연결·알림 설정을 누르면 설정 창(800×650)이 그 탭으로 열린다
export type ProfileTab = "프로필" | "서비스 연결" | "알림 설정";

// 이름·이메일·알림 설정은 GNB가 데이터 함수(getProfile)에서 받아 넘긴다. 받기 전에는 빈 칸
const EMPTY: Profile = { name: "", email: "", alerts: { change: false, connected: false, feedback: false } };

// 350×335 메뉴. 프로필 버튼 기준 왼쪽 -302 · 위 51 (Figma 프레임에서 버튼 1288,14 → 메뉴 986,65)
// 프로필 버튼 위치(왼쪽 318px)를 기준으로 0.97배에서 커져 나온다 (닫힘은 더 빠르게)
export function ProfileMenu({
  open,
  onSelect,
  onLogout,
  onWithdraw,
  profile,
}: {
  open: boolean;
  onSelect: (tab: ProfileTab) => void;
  onLogout: () => void;
  onWithdraw: () => void;
  profile: Profile | null;
}) {
  const { name, email } = profile ?? EMPTY;
  const item = "w-fit text-[14px] leading-[20.3px] text-ink-muted transition-colors duration-200 hover:scale-100 hover:text-ink";
  return (
    <div
      id="profile-menu"
      role="menu"
      inert={!open}
      className={`absolute top-[51px] -left-[302px] z-40 w-[350px] flex-col gap-[15px] rounded-[36px] bg-white/95 px-[30px] pt-[26px] pb-[28px] shadow-[0_4px_30px_rgba(0,0,0,0.06)] origin-[318px_0] transition-[opacity,translate,scale,display] transition-discrete ease-out ${
        open
          ? "flex duration-180 starting:-translate-y-[4px] starting:scale-97 starting:opacity-0"
          : "hidden -translate-y-[4px] scale-97 opacity-0 duration-120"
      }`}
    >
      <div className="flex flex-col gap-[4px]">
        <p className="text-[18px] leading-[26.1px] font-bold">{name}</p>
        <p className="text-[14px] leading-[20.3px] text-ink-muted">{email}</p>
      </div>
      <hr className="mx-[13px] border-toggle" />
      <div className="flex flex-col gap-[8px]">
        <p className="text-[16px] leading-[23.2px] font-semibold">내 프로필</p>
        <button type="button" role="menuitem" className={item} onClick={() => onSelect("프로필")}>
          프로필
        </button>
      </div>
      <div className="flex flex-col gap-[8px]">
        <p className="text-[16px] leading-[23.2px] font-semibold">설정</p>
        <button type="button" role="menuitem" className={item} onClick={() => onSelect("서비스 연결")}>
          서비스 연결
        </button>
        <button type="button" role="menuitem" className={item} onClick={() => onSelect("알림 설정")}>
          알림 설정
        </button>
        {/* 로그아웃·회원 탈퇴는 확인 창을 거친다 (GNB) */}
        <button type="button" role="menuitem" className={item} onClick={onLogout}>
          로그아웃
        </button>
        <button type="button" role="menuitem" className={item} onClick={onWithdraw}>
          회원 탈퇴
        </button>
      </div>
    </div>
  );
}

// 설정 창: 왼쪽 탭, 오른쪽 내용 (틀은 Modal)
export function ProfileModal({
  tab,
  onTab,
  onClose,
  profile,
}: {
  tab: ProfileTab | null;
  onTab: (t: ProfileTab) => void;
  onClose: () => void;
  profile: Profile | null;
}) {
  if (tab === null) return null;
  const p = profile ?? EMPTY;
  return (
    <Modal label={tab} onClose={onClose}>
      <nav className="box-content flex w-[175px] shrink-0 flex-col gap-[15px] pt-[37px] pl-[35px]">
        <div className="flex flex-col gap-[12px]">
          <h2 className="px-[8px] text-[22px] leading-[32px] font-semibold">내 프로필</h2>
          <TabButton tab="프로필" current={tab} onTab={onTab} />
        </div>
        <div className="flex flex-col gap-[12px]">
          <h2 className="px-[8px] text-[18px] leading-[26px] font-semibold">설정</h2>
          <div className="flex flex-col">
            <TabButton tab="서비스 연결" current={tab} onTab={onTab} />
            <TabButton tab="알림 설정" current={tab} onTab={onTab} />
          </div>
        </div>
      </nav>

      <div className={`min-w-0 flex-1 overflow-y-auto pt-[37px] pb-[42px] ${tab === "프로필" ? "pr-[45px] pl-[35px]" : "pr-[40px] pl-[40px]"}`}>
        {tab === "프로필" && <ProfileTabView name={p.name} email={p.email} />}
        {tab === "서비스 연결" && <ServicesTabView />}
        {tab === "알림 설정" && <AlertsTabView alerts={p.alerts} />}
      </div>
    </Modal>
  );
}

function TabButton({ tab, current, onTab }: { tab: ProfileTab; current: ProfileTab; onTab: (t: ProfileTab) => void }) {
  const active = tab === current;
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={() => onTab(tab)}
      className={`h-[40px] rounded-[12px] px-[14px] text-left text-[14px] leading-[21px] font-medium transition-colors duration-200 hover:scale-100 ${
        active ? "bg-toggle text-ink" : "text-ink-muted hover:text-ink"
      }`}
    >
      {tab}
    </button>
  );
}

const Heading = ({ title, desc }: { title: string; desc?: string }) => (
  <div className="flex flex-col gap-[5px]">
    <h3 className="text-[18px] leading-[26.1px] font-semibold">{title}</h3>
    {desc && <p className="text-[15px] leading-[21.75px] font-medium text-ink-sub">{desc}</p>}
  </div>
);

function ProfileTabView({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex flex-col gap-[25px]">
      <Heading title="프로필" />
      <div className="relative size-[90px]">
        <Image src="/assets/profile/photo.png" alt="프로필 사진" width={91} height={91} className="size-[91px] max-w-none" />
        <button type="button" aria-label="프로필 사진 바꾸기" className="absolute top-[67px] left-[67px] size-[24px]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <rect x="0.25" y="0.25" width="23.5" height="23.5" rx="11.75" fill="white" stroke="#EBEDEF" strokeWidth="0.5" />
            <path d="M10.47 12.35a1.74 1.74 0 1 1 3.48 0 1.74 1.74 0 0 1-3.48 0Z" fill="#B9BBC0" />
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              fill="#B9BBC0"
              d="M8.71 8.21a2.43 2.43 0 0 1 2.43-2.43h2.14a2.43 2.43 0 0 1 2.43 2.43l1.74.16c.77.06 1.4.63 1.55 1.4.37 1.94.39 3.93.08 5.88l-.07.47a2 2 0 0 1-1.76 1.62l-1.5.12c-2.36.19-4.73.19-7.08 0l-1.5-.12a2 2 0 0 1-1.75-1.62l-.08-.47c-.31-1.95-.29-3.94.08-5.88a1.73 1.73 0 0 1 1.55-1.4l1.74-.16Zm3.5 1.24a2.9 2.9 0 1 0 0 5.8 2.9 2.9 0 0 0 0-5.8Z"
            />
          </svg>
        </button>
      </div>
      <Field label="이름" defaultValue={name} />
      <Field label="이메일" defaultValue={email} type="email" regular />
    </div>
  );
}

function Field({ label, defaultValue, type = "text", regular }: { label: string; defaultValue: string; type?: string; regular?: boolean }) {
  return (
    <label className="flex flex-col gap-[5px]">
      <span className="px-[10px] text-[13px] leading-[19.5px] font-medium text-ink-muted">{label}</span>
      <input
        type={type}
        defaultValue={defaultValue}
        className={`h-[47px] rounded-[14px] border border-line bg-transparent px-[14px] text-[14px] leading-[21px] outline-none focus:border-ink-muted ${
          regular ? "" : "font-medium"
        }`}
      />
    </label>
  );
}

// 50×28 스위치: 켜짐 검정 바탕·흰 손잡이 오른쪽, 꺼짐 #d8dade 바탕·손잡이 왼쪽
function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-[28px] w-[50px] shrink-0 rounded-[21px] transition-colors duration-200 hover:scale-100 ${on ? "bg-ink" : "bg-line"}`}
    >
      <span
        className="absolute top-[3px] left-[3px] size-[22px] rounded-full bg-white shadow-[0_4px_30px_rgba(0,0,0,0.03)] transition-[translate] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ translate: on ? "22px 0" : "0 0" }}
      />
    </button>
  );
}

const Divider = () => <hr className="mx-[17px] border-toggle" />;

// 서비스 목록·연결 상태는 데이터 함수 getServiceConnections에서 (로그인했으면 내 connections, 아니면 시연 목록).
// 탭이 열릴 때마다 새로 읽는다. 받기 전에는 목록 칸을 비워 둔다 (잘못된 상태가 잠깐 보이지 않게)
// 끊긴 연결은 "다시 연결"을 누르면 그 서비스 허용 화면을 거쳐 지금 페이지로 돌아온다
// 토글 (로그인한 실제 연결만. 시연 목록은 화면에서만 바뀐다):
// - 끄기: 확인 창 → 확인하면 disconnectService (연결은 꺼짐으로 남고 토큰만 지움, 기록·카드는 그대로). 실패하면 켜짐으로 되돌리고 안내
// - 켜기: 연결 흐름이 있으면(노션) 그 연결 화면으로, 없으면 켜지지 않고 "아직 연결할 수 없어요"를 잠깐 보여 준다
function ServicesTabView() {
  const pathname = usePathname();
  const [services, setServices] = useState<ProfileService[]>([]);
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [asking, setAsking] = useState<ProfileService | null>(null); // 해제 확인 창을 띄운 서비스
  const [busy, setBusy] = useState<string | null>(null); // 해제 중인 서비스 (그동안 토글을 못 누름)
  const [notice, setNotice] = useState<{ key: string; text: string; error?: true } | null>(null);

  const show = (list: ProfileService[]) => {
    setServices(list);
    setOn(Object.fromEntries(list.map((s) => [s.key, s.state === "on"])));
  };

  useEffect(() => {
    let alive = true;
    startTransition(async () => {
      try {
        const list = await loadServiceConnections(pathname);
        if (alive) show(list);
      } catch (e) {
        console.error("서비스 연결 목록을 못 읽었어요", e);
      }
    });
    return () => {
      alive = false;
    };
  }, [pathname]);

  // 안내 문구는 3초 뒤 사라진다
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const toggle = (s: ProfileService, v: boolean) => {
    if (!s.live) return setOn((o) => ({ ...o, [s.key]: v })); // 시연
    if (!v) return setAsking(s);
    if (s.href) window.location.assign(s.href); // 서버 경로라 페이지째 이동 (허용 화면 → 지금 페이지로 돌아옴)
    else setNotice({ key: s.key, text: "아직 연결할 수 없어요" });
  };

  const disconnect = (s: ProfileService) => {
    setAsking(null);
    setBusy(s.key);
    setOn((o) => ({ ...o, [s.key]: false }));
    const fail = () => {
      setOn((o) => ({ ...o, [s.key]: true }));
      setNotice({ key: s.key, text: "연결을 해제하지 못했어요. 다시 시도해 주세요", error: true });
    };
    startTransition(async () => {
      try {
        const result = await disconnectService(s.key);
        // demo: 그사이 로그아웃됨 → 화면에서만 끈다. not-connected: 이미 연결이 없음 → 꺼짐이 맞다
        if (!result.ok && result.error === "failed") fail();
        else if (result.ok) show(await loadServiceConnections(pathname)); // 다시 켤 주소(href)까지 새로 받기
      } catch (e) {
        console.error("서비스 연결을 해제하지 못했어요", e);
        fail();
      } finally {
        setBusy(null);
      }
    });
  };

  return (
    <div className="flex h-full flex-col justify-between gap-[25px]">
      <div className="flex flex-col gap-[25px]">
        <Heading title="서비스 연결" desc="연결된 서비스에서 프로젝트 기록을 불러와요" />
        <ul className="flex flex-col gap-[16px]">
          {services.map((s) => (
            <li key={s.key} className="flex flex-col gap-[16px]">
              <div className="flex items-center justify-between gap-[5px]">
                <div className="flex items-center gap-[18px]">
                  <Image src={`/assets/profile/svc-${s.key}.png`} alt="" width={42} height={42} className="size-[42px] rounded-[12px]" />
                  <div className="flex flex-col gap-[2px]">
                    <p className={`text-[15px] leading-[22.5px] ${s.medium ? "font-medium" : ""}`}>{s.name}</p>
                    {notice?.key === s.key ? (
                      <p role="status" className={`text-[14px] leading-[21px] ${notice.error ? "text-[#ff4a65]" : "text-ink-muted"}`}>
                        {notice.text}
                      </p>
                    ) : s.state === "check" ? (
                      <p className="text-[14px] leading-[21px] text-[#ff4a65]">연결 확인 필요</p>
                    ) : (
                      <p className="text-[14px] leading-[21px] text-ink-muted">{on[s.key] ? "연결됨" : "연결 해제됨"}</p>
                    )}
                  </div>
                </div>
                {s.state === "check" ? (
                  // 다시 연결 주소가 있으면 링크(서버 경로라 Link 대신 a — 페이지째 이동), 없으면(시연) 예전처럼 버튼
                  s.href ? (
                    <a
                      href={s.href}
                      className="flex h-[32px] items-center rounded-[10px] bg-disabled px-[12px] text-[13px] leading-[19.5px] font-semibold text-white"
                    >
                      다시 연결
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="h-[32px] rounded-[10px] bg-disabled px-[12px] text-[13px] leading-[19.5px] font-semibold text-white"
                    >
                      다시 연결
                    </button>
                  )
                ) : (
                  <Toggle label={`${s.name} 연결`} on={on[s.key]} disabled={busy === s.key} onChange={(v) => toggle(s, v)} />
                )}
              </div>
              <Divider />
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        className="flex h-[36px] items-center gap-[10px] self-end rounded-[10px] bg-ink-sub px-[16px] text-[14px] leading-[19.6px] font-semibold text-white"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
          <path d="M0 5H10M5 0V10" stroke="white" strokeWidth="1.2" />
        </svg>
        새 서비스 연결하기
      </button>

      {asking && <DisconnectConfirm name={asking.name} onCancel={() => setAsking(null)} onConfirm={() => disconnect(asking)} />}
    </div>
  );
}

// 연결 해제 확인 창: 설정 창 판(Modal의 relative 판) 위를 덮는다. 디자인(다현) 전 임시 모양 — 설정 창 색·모서리를 따랐다
function DisconnectConfirm({ name, onCancel, onConfirm }: { name: string; onCancel: () => void; onConfirm: () => void }) {
  // Esc는 확인 창만 닫는다: 설정 창(Modal)은 document에서 Esc를 듣기 때문에, 그보다 먼저(window 캡처) 받아 전파를 멈춘다
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onCancel();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onCancel]);
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/20" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal
        aria-labelledby="disconnect-title"
        aria-describedby="disconnect-desc"
        onClick={(e) => e.stopPropagation()}
        className="flex w-[360px] max-w-[calc(100%-32px)] flex-col gap-[20px] rounded-[28px] bg-white px-[28px] pt-[28px] pb-[24px] shadow-[0_4px_30px_rgba(0,0,0,0.06)]"
      >
        <div className="flex flex-col gap-[8px]">
          <h4 id="disconnect-title" className="text-[17px] leading-[25px] font-semibold">
            {name} 연결을 해제할까요?
          </h4>
          <p id="disconnect-desc" className="text-[14px] leading-[21px] text-ink-sub">
            앞으로 새 기록을 가져오지 않아요.
            <br />
            지금까지 가져온 기록과 경험 카드는 그대로 남아요.
          </p>
        </div>
        <div className="flex justify-end gap-[8px]">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="h-[36px] rounded-[10px] bg-toggle px-[16px] text-[14px] leading-[19.6px] font-semibold text-ink-sub"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-[36px] rounded-[10px] bg-ink px-[16px] text-[14px] leading-[19.6px] font-semibold text-white"
          >
            연결 해제
          </button>
        </div>
      </div>
    </div>
  );
}

// 켜고 끄기는 아직 화면에서만 (저장은 profiles.alert_settings — 저장 액션이 생기면 연결)
function AlertsTabView({ alerts }: { alerts: Record<AlertKey, boolean> }) {
  const [on, setOn] = useState(alerts);
  return (
    <div className="flex flex-col gap-[25px]">
      <Heading title="알림 설정" desc="알림으로 받을 내용을 선택해 주세요" />
      <ul className="flex flex-col gap-[18px]">
        {ALERT_ITEMS.map((a, i) => (
          <li key={a.title} className="flex flex-col gap-[18px]">
            <div className="flex items-center justify-between gap-[5px]">
              <div className="flex flex-col gap-[2px]">
                <p className="text-[15px] leading-[22.5px] font-medium">{a.title}</p>
                <p className="text-[14px] leading-[21px] text-ink-muted">{a.desc}</p>
              </div>
              <Toggle label={a.title} on={on[a.key]} onChange={(v) => setOn((o) => ({ ...o, [a.key]: v }))} />
            </div>
            {i < ALERT_ITEMS.length - 1 && <Divider />}
          </li>
        ))}
      </ul>
    </div>
  );
}
