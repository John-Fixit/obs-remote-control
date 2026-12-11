/** 3_725_000 → "1:02:05". */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/** "12 (0.4%)" */
export function formatDroppedFrames(dropped: number, total: number): string {
  const percent = total > 0 ? (dropped / total) * 100 : 0
  return `${dropped.toLocaleString()} (${percent < 10 ? percent.toFixed(1) : Math.round(percent)}%)`
}
