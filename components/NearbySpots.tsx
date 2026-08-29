"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SpotCard, type SpotCardData } from "./SpotCard";

type State =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "loading" }
  | { status: "done"; spots: SpotCardData[] }
  | { status: "error"; message: string };

const STORAGE_KEY = "ssampic:geo-granted";

export function NearbySpots() {
  const [state, setState] = useState<State>({ status: "idle" });
  const inFlight = useRef(false);

  // Only updates state from async callbacks, so it is safe to call from an effect.
  const request = useCallback(() => {
    if (inFlight.current) return;
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      queueMicrotask(() =>
        setState({ status: "error", message: "이 기기에서는 위치를 사용할 수 없어요" }),
      );
      return;
    }
    inFlight.current = true;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          localStorage.setItem(STORAGE_KEY, "1");
        } catch {
          // storage unavailable — ignore
        }
        setState({ status: "loading" });
        try {
          const params = new URLSearchParams({
            lat: String(pos.coords.latitude),
            lng: String(pos.coords.longitude),
            limit: "20",
          });
          const res = await fetch(`/api/spots/nearby?${params}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = (await res.json()) as { spots: SpotCardData[] };
          setState({ status: "done", spots: data.spots });
        } catch {
          setState({ status: "error", message: "근처 스팟을 불러오지 못했어요" });
        } finally {
          inFlight.current = false;
        }
      },
      (err) => {
        inFlight.current = false;
        setState({
          status: "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "위치 권한이 거부됐어요. 브라우저 설정에서 허용해 주세요."
              : "위치를 확인하지 못했어요. 다시 시도해 주세요.",
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  const locate = useCallback(() => {
    setState({ status: "locating" });
    request();
  }, [request]);

  useEffect(() => {
    let granted = false;
    try {
      granted = localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      // ignore
    }
    if (granted) request();
  }, [request]);

  return (
    <section className="py-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">내 주변 스팟</h2>
        {state.status !== "idle" && (
          <button
            type="button"
            onClick={locate}
            className="min-h-11 px-2 text-sm text-muted"
          >
            새로고침
          </button>
        )}
      </div>

      {state.status === "idle" && (
        <button
          type="button"
          onClick={locate}
          className="mt-3 flex min-h-12 w-full items-center justify-center rounded-2xl border border-border bg-surface text-sm font-medium"
        >
          📍 내 주변 스팟 보기
        </button>
      )}
      {(state.status === "locating" || state.status === "loading") && (
        <p className="mt-3 text-sm text-muted">
          {state.status === "locating" ? "위치 확인 중…" : "근처 스팟 찾는 중…"}
        </p>
      )}
      {state.status === "error" && (
        <p className="mt-3 text-sm text-muted">{state.message}</p>
      )}
      {state.status === "done" &&
        (state.spots.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            50km 안에 스팟이 없어요. 첫 스팟을 만들어 보세요!
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {state.spots.map((s) => (
              <SpotCard key={s.id} spot={s} />
            ))}
          </div>
        ))}
    </section>
  );
}
