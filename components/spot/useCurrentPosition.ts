"use client";

import { useCallback, useEffect, useState } from "react";

export type PositionState =
  | { status: "locating" }
  | { status: "ok"; lat: number; lng: number; accuracy: number }
  | { status: "error"; message: string };

const OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 30000,
};

export function useCurrentPosition() {
  const [state, setState] = useState<PositionState>({ status: "locating" });

  // Only touches state from the geolocation callbacks (never synchronously).
  const request = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      queueMicrotask(() =>
        setState({ status: "error", message: "이 기기에서는 위치를 사용할 수 없어요" }),
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setState({
          status: "ok",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }),
      (err) =>
        setState({
          status: "error",
          message:
            err.code === err.PERMISSION_DENIED
              ? "위치 권한이 필요해요. 브라우저 설정에서 허용해 주세요."
              : "위치를 확인하지 못했어요",
        }),
      OPTIONS,
    );
  }, []);

  useEffect(() => {
    request();
  }, [request]);

  const relocate = useCallback(() => {
    setState({ status: "locating" });
    request();
  }, [request]);

  return { position: state, relocate };
}
