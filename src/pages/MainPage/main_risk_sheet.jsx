import { useEffect } from "react";
import { DangerIcon, RouteIcon, XIcon } from "../../assets/index";

// 위험 등급별 스타일
const LEVEL_STYLE = {
    danger: {
        label: "위험",
        card: "bg-[#FFF0ED]",
        icon: "text-[#E24739]",
        badge: "text-[#E24739]",
    },
    caution: {
        label: "주의",
        card: "bg-[#FFF6DC]",
        icon: "text-[#D99A00]",
        badge: "text-[#D99A00]",
    },
};

// 위험 유형별 아이콘
const HAZARD_ICON = {
    danger: DangerIcon,
    route: RouteIcon,
};

/**
 * 위험 근거 바텀시트 모달
 * - 경로 전체: 그 경로가 피하는(또는 지나는) 모든 위험 구간
 * - 지도 원·통행 제외 아이콘 클릭: 그 구간 하나만
 * @param {boolean} open        열림 여부
 * @param {function} onClose    닫기 콜백
 * @param {string} title        시트 제목
 * @param {object[]} hazards    표시할 위험 구간 목록
 */
export default function RiskReasonSheet({ open, onClose, title, hazards = [], sourceDescription }) {
    // ESC 키로 닫기
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    return (
        <div
            className={`absolute inset-0 z-30 ${open ? "" : "pointer-events-none"}`}
            inert={!open}
        >
            {/* ── 배경 딤 ── */}
            <div
                onClick={onClose}
                className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
                    open ? "opacity-100" : "opacity-0"
                }`}
            />

            {/* ── 시트 ── */}
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="risk-sheet-title"
                className={`absolute bottom-0 left-0 right-0 flex flex-col max-w-[403px] max-h-[85%] mx-auto bg-white rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-out ${
                    open ? "translate-y-0" : "translate-y-full"
                }`}
            >
                {/* 헤더 */}
                <div className="flex items-center justify-between shrink-0 px-5 pt-5 pb-3">
                    <h2 id="risk-sheet-title" className="text-lg font-bold text-gray-900">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="닫기"
                        className="p-1 -mr-1 text-[#1A2A47]"
                    >
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>

                {/* 내용 (넘치면 스크롤) */}
                <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-5 flex flex-col gap-3">
                    {hazards.length === 0 ? (
                        <p className="py-6 text-center text-sm text-gray-500">
                            표시할 위험 구간이 없어요.
                        </p>
                    ) : (
                        hazards.map((hazard) => <HazardCard key={hazard.id} hazard={hazard} />)
                    )}

                    <SourceCard description={sourceDescription} />
                </div>
            </section>
        </div>
    );
}

// ── 위험 구간 카드 ──
function HazardCard({ hazard }) {
    const style = LEVEL_STYLE[hazard.level] ?? LEVEL_STYLE.caution;
    const Icon = HAZARD_ICON[hazard.type] ?? DangerIcon;

    return (
        <div className={`flex gap-3 p-4 rounded-2xl ${style.card}`}>
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.icon}`} />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-bold text-gray-900">{hazard.name}</h3>
                    <span className={`text-xs font-medium ${style.badge}`}>{hazard.label ?? style.label}</span>
                </div>
                <p className="mt-1 text-xs leading-5 text-gray-600">{hazard.description}</p>
                {hazard.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {hazard.tags.map((tag) => (
                            <span
                                key={tag}
                                className="px-2 py-1 rounded-md bg-white border border-gray-200 text-[11px] text-gray-700"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

// ── 데이터 출처 카드 ──
function SourceCard({ description = "기상청 강우 · 침수흔적도 · 지형 고도" }) {
    return (
        <div className="px-4 rounded-2xl">
            <div className="min-w-0">
                <p className="text-xs font-medium text-gray-900">공공데이터 기반 추정</p>
                <p className="mt-0.5 text-[11px] text-gray-500">
                    {description}
                </p>
            </div>
        </div>
    );
}
