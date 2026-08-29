const dateParts = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 2026.08.29 */
export function formatDate(input: string | Date): string {
  const d = typeof input === "string" ? new Date(input) : input;
  const parts = Object.fromEntries(
    dateParts.formatToParts(d).map((p) => [p.type, p.value]),
  );
  return `${parts.year}.${parts.month}.${parts.day}`;
}
