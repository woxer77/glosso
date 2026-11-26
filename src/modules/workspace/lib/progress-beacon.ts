/**
 * Sends lesson playback progress via navigator.sendBeacon during page hide or tab switch.
 */
export function sendProgressBeacon(
  lessonId: string,
  courseId: string,
  timecode: number
): boolean {
  if (
    !lessonId ||
    typeof navigator === "undefined" ||
    typeof navigator.sendBeacon !== "function"
  ) {
    return false;
  }

  if (!Number.isFinite(timecode)) {
    return false;
  }

  const normalizedTimecode = Math.floor(timecode);
  if (normalizedTimecode <= 0) {
    return false;
  }

  const payload = JSON.stringify({
    courseId,
    timecode: normalizedTimecode,
  });

  const blob = new Blob([payload], { type: "application/json" });
  return navigator.sendBeacon(`/api/lessons/${lessonId}/progress`, blob);
}
