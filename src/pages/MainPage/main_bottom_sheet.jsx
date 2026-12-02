import { useEffect, useState, useRef } from "react";
import { RotateCw } from "lucide-react";
import {
    DangerIcon,
    RightIcon,
} from "../../assets/index";
import { GRADE_STYLE } from "../../features/route/utils/formatRoute";

// 시트 크기 (px)
export const PEEK_HEIGHT = 38; // 접었을 때 보이는 높이 (손잡이 부분)
const DRAG_THRESHOLD = 60; // 이만큼 이상 끌어야 열림/닫힘이 바뀜

/**
 * 경로 비교 바텀시트
 * @param {number} height         펼쳤을 때 시트 높이 (화면 크기에 맞춰 부모가 계산)
 * @param {boolean} collapsed     접힘 여부
 * @param {function} onCollapsedChange (collapsed) => void
 * @param {object[]} routes       buildRouteCards 결과
 * @param {object|null} selected  선택된 경로 카드
 * @param {function} onSelect     (mode) => void
 * @param {boolean} loading
 * @param {string|null} error     오류 문구
 * @param {function} onRetry
 * @param {object|null} fallback  경로가 없을 때 임시주거시설
 * @param {string} updatedLabel   "n분 전 갱신"
 * @param {function} onShowRisk   (route) => void
 * @param {function} onFitHeightChange (px) => void  내용이 다 들어가는 시트 높이
 */
export default function RouteBottomSheet({
    height = 400,
    collapsed = false,
    onCollapsedChange,
    routes = [],
    selected = null,
    onSelect,
    loading = false,
    error = null,
    onRetry,
    fallback = null,
    updatedLabel = "",
    onShowRisk,
    onFitHeightChange,
}) {
    const setCollapsed = (next) => onCollapsedChange?.(next);
    const MAX_OFFSET = height - PEEK_HEIGHT; // 최대로 내려가는 거리
    const [dragOffset, setDragOffset] = useState(null); // 드래그 중일 때만 숫자, 아니면 null

    const startY = useRef(0); // 손가락을 처음 댄 위치
    const startOffset = useRef(0); // 드래그 시작 시점의 시트 위치

    // 내용이 다 들어가는 시트 높이를 부모에 알림 (내용이 짧으면 시트를 줄이도록)
    const sectionRef = useRef(null);
    const scrollRef = useRef(null);
    const contentRef = useRef(null);
    useEffect(() => {
        const content = contentRef.current;
        if (!content || !onFitHeightChange) return;
        const observer = new ResizeObserver(() => {
            // 손잡이·아래 여백 = 시트 높이 - 스크롤 영역 높이
            const chrome = sectionRef.current.offsetHeight - scrollRef.current.clientHeight;
            onFitHeightChange(Math.ceil(content.offsetHeight + chrome));
        });
        observer.observe(content);
        return () => observer.disconnect();
    }, [onFitHeightChange]);

    const isDragging = dragOffset !== null;
    const ready = !loading && !error;

    // 지금 시트가 얼마나 내려가 있는지 (0 = 다 펼침, MAX_OFFSET = 다 접음)
    const baseOffset = collapsed ? MAX_OFFSET : 0;
    const offset = isDragging ? dragOffset : baseOffset;

    const handlePointerDown = (e) => {
        e.currentTarget.setPointerCapture(e.pointerId); // 손가락이 손잡이 밖으로 나가도 계속 추적
        startY.current = e.clientY;
        startOffset.current = baseOffset;
        setDragOffset(baseOffset);
    };

    const handlePointerMove = (e) => {
        if (!isDragging) return;
        const delta = e.clientY - startY.current;
        // 0 ~ MAX_OFFSET 범위를 벗어나지 않게 자르기
        const next = Math.min(Math.max(startOffset.current + delta, 0), MAX_OFFSET);
        setDragOffset(next);
    };

    const handlePointerUp = (e) => {
        if (!isDragging) return;
        const delta = e.clientY - startY.current;

        if (Math.abs(delta) < 5) {
        setCollapsed(!collapsed); // 거의 안 움직였으면 탭으로 보고 토글
        } else if (delta > DRAG_THRESHOLD) {
        setCollapsed(true); // 아래로 충분히 끌었으면 접기
        } else if (delta < -DRAG_THRESHOLD) {
        setCollapsed(false); // 위로 충분히 끌었으면 펼치기
        }
        // 조금만 끌었으면 원래 상태로 돌아감
        setDragOffset(null);
    };

    return (
        <section
        ref={sectionRef}
        // 접힐수록 홈 인디케이터(safe-area) 만큼 덜 내려가서 손잡이가 가려지지 않게
        style={{
            height,
            transform: `translateY(calc(${offset}px - ${MAX_OFFSET > 0 ? offset / MAX_OFFSET : 0} * env(safe-area-inset-bottom)))`,
        }}
        className={`pointer-events-auto flex flex-col w-full max-w-[403px] mx-auto px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-white rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.08)] ${
            isDragging ? "" : "transition-[transform,height] duration-300 ease-out"
        }`}
        >
        {/* ── 손잡이: 위아래로 드래그하거나 탭해서 접기/펼치기 ── */}
        <div
            role="button"
            tabIndex={0}
            aria-expanded={!collapsed}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={(e) => e.key === "Enter" && setCollapsed(!collapsed)}
            className="flex flex-col items-center shrink-0 w-full pt-2 pb-1 touch-none select-none cursor-grab active:cursor-grabbing"
        >
            <span className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        {/* ── 내용: 남는 높이를 차지하고, 넘치면 스크롤 ── */}
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
            <div ref={contentRef}>
            {/* 제목 */}
            <div className="flex items-center justify-between mb-3">
            <div className="relative flex items-center gap-1">
                <h2 className="text-xl font-bold text-gray-900">
                    {ready && fallback ? "가까운 임시주거시설로 안내해요" : "추천 경로 비교"}
                </h2>
                {/* 어느 길로 가도 지나야 하는 위험 구간 (값은 모든 경로에 공통) */}
                {ready && routes[0]?.unavoidableDanger > 0 && (
                    <UnavoidableNotice meters={routes[0].unavoidableDanger} />
                )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
                {ready && updatedLabel && <span className="text-xs text-gray-400">{updatedLabel}</span>}
                {ready && onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        aria-label="새로고침"
                        title="새로고침"
                        className="p-1 -m-1 rounded-full text-[#1A2A47] hover:bg-gray-100 active:bg-gray-200"
                    >
                        <RotateCw size={16} />
                    </button>
                )}
            </div>
            </div>

            {loading && (
                <p className="py-10 text-center text-sm text-gray-500">경로를 계산하고 있어요...</p>
            )}

            {!loading && error && (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <p className="text-sm text-[#E24739]">{error}</p>
                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 active:bg-gray-50"
                        >
                            다시 시도
                        </button>
                    )}
                </div>
            )}

            {ready && fallback && <ShelterCard shelter={fallback} />}

            {ready && routes.length > 0 && (
                <>
                {/* 경로 카드 목록 */}
                <div className="flex flex-col gap-2">
                {routes.map((route) => (
                    <RouteCard
                    key={route.mode}
                    route={route}
                    selected={route.mode === selected?.mode}
                    onSelect={() => onSelect?.(route.mode)}
                    />
                ))}
                </div>

                {/* 근거 보기 링크 */}
                <button
                type="button"
                onClick={() => selected && onShowRisk?.(selected)}
                className="flex items-center justify-center gap-1 w-full py-2 text-sm text-gray-600"
                >
                구간별 위험 근거 보기
                <RightIcon className="w-[18px] h-[18px]" />
                </button>
                </>
            )}
            </div>
        </div>
        </section>
    );
}

// ── 제목 옆 안내 아이콘: 누르면 말풍선으로 피할 수 없는 위험 구간 안내 ──
function UnavoidableNotice({ meters }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    // 말풍선 밖을 누르면 닫기
    useEffect(() => {
        if (!open) return;
        const close = (e) => {
            if (!ref.current?.contains(e.target)) setOpen(false);
        };
        document.addEventListener("pointerdown", close);
        return () => document.removeEventListener("pointerdown", close);
    }, [open]);

    return (
        <span ref={ref}>
            <span className="relative flex">
                <button
                    type="button"
                    aria-label="피할 수 없는 위험 구간 안내"
                    aria-expanded={open}
                    onClick={() => setOpen((v) => !v)}
                    className="p-1 rounded-full text-[#D99A00] active:bg-[#FFF6DC]"
                >
                    <DangerIcon className="w-[18px] h-[18px]" />
                </button>
                {/* 말풍선 꼬리 (아이콘 바로 아래) */}
                {open && (
                    <span className="absolute left-1/2 top-full z-20 -translate-x-1/2 size-0 border-x-[6px] border-b-[7px] border-x-transparent border-b-[#FFF6DC]" />
                )}
            </span>
            {open && (
                <p
                    role="tooltip"
                    className="absolute left-0 top-full z-20 mt-[7px] w-64 max-w-[calc(100vw-4rem)] px-3 py-2 rounded-xl bg-[#FFF6DC] text-xs font-normal leading-relaxed text-[#8A6200] shadow-[0_4px_12px_rgba(0,0,0,0.12)]"
                >
                    출발지·도착지 주변이 침수 구역이라 최소 {meters}m는 어느 길로 가도 지나야 해요
                </p>
            )}
        </span>
    );
}

// ── 경로 이름 옆 위험·주의 구간 안내 ──
function DangerSummary({ route }) {
    const [text, color, icon] =
        route.dangerLength > 0
            ? [`위험 ${route.dangerLength}m 통과`, "text-[#E24739]", true]
            : route.cautionLength > 0
              ? [`주의 ${route.cautionLength}m 통과`, "text-[#D99A00]", true]
              : ["위험 구간 없음", "text-gray-500", false];
    return (
        <span className={`flex items-center gap-0.5 min-w-0 text-xs ${color}`}>
            {icon && <DangerIcon className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">{text}</span>
        </span>
    );
}

// ── 경로 카드 하나 ──
function RouteCard({ route, selected, onSelect }) {
    const isSafe = route.safe;
    const gradeStyle = GRADE_STYLE[route.routeGrade] ?? GRADE_STYLE["주의"];

    return (
        <button
        type="button"
        onClick={onSelect}
        className={`flex items-center gap-3 w-full p-3 text-left rounded-2xl border transition-colors ${
            selected ? "border-[#1A2A47] bg-[#F3F5FA]" : "border-gray-200 bg-white"
        }`}
        >
        {/* 라디오 동그라미 */}
        <span
            className={`w-5 h-5 shrink-0 rounded-full ${
            selected ? "border-[6px] border-[#1A2A47]" : "border-2 border-gray-300"
            }`}
        />

        {/* 가운데 내용 */}
        <div className="flex-1 min-w-0">
            {/* 1줄: 경로 이름 · 추천 · 위험 구간 안내 */}
            <div className="flex items-center gap-1.5 min-w-0">
            <span className={`shrink-0 text-sm font-bold ${isSafe ? "text-[#1A2A47]" : "text-gray-900"}`}>
                {route.name}
            </span>
            {route.recommended && (
                <span className="shrink-0 px-1.5 py-px rounded-full bg-[#1A2A47] text-[11px] font-medium text-white">
                추천
                </span>
            )}
            <DangerSummary route={route} />
            </div>

            {/* 2줄: 시간 · 거리 · (안전 경로) 추가 시간, 줄어든 위험 구간 */}
            <div className="flex flex-wrap items-baseline gap-x-2 mt-0.5">
            <span className="text-xl leading-6 font-bold text-gray-900">{route.time}분</span>
            <span className="text-xs text-gray-500">{route.distanceKm}km</span>
            {isSafe && <span className="text-xs text-gray-600">+{route.detourMin}분</span>}
            </div>
        </div>

        {/* 오른쪽 위험도 박스 (경로 대표 등급) */}
        <div
            className={`flex flex-col items-center justify-center w-12 h-12 shrink-0 rounded-xl ${gradeStyle.box}`}
        >
            <span className="text-[10px] leading-3">위험도</span>
            <span className={`font-bold leading-5 ${route.routeGrade?.length > 2 ? "text-sm" : "text-base"}`}>
                {route.routeGrade}
            </span>
        </div>
        </button>
    );
}

// ── 경로가 없을 때 임시주거시설 카드 ──
function ShelterCard({ shelter }) {
    const km = (shelter.distance_m / 1000).toFixed(1);

    return (
        <div className="flex flex-col gap-2 p-4 rounded-2xl border border-gray-200">
            <p className="flex items-start gap-1.5 text-xs text-[#E24739]">
                <DangerIcon className="w-[18px] h-[18px] shrink-0" />
                {shelter.reason}
            </p>
            <div>
                <h3 className="text-base font-bold text-gray-900">{shelter.name}</h3>
                <p className="mt-0.5 text-xs text-gray-500">{shelter.address}</p>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-700">
                {shelter.reachable ? (
                    <span>
                        도보 <b>{shelter.duration_min}분</b> · {km}km
                    </span>
                ) : (
                    <span>직선거리 {km}km · 걸어갈 수 있는 경로가 없어요</span>
                )}
                {shelter.capacity != null && <span>수용 {shelter.capacity}명</span>}
            </div>
        </div>
    );
}
