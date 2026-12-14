// Presence reflects recent authenticated heartbeats, not an exact browser-close
// signal. No game progress, session secrets or client-supplied clocks are stored.
export const STUDENT_HEARTBEAT_INTERVAL_MS = 30_000;
export const STUDENT_ONLINE_WINDOW_MS = 90_000;

export function isStudentOnline(lastSeenAt, serverNow, hasActiveSession) {
  return Boolean(hasActiveSession && Number.isSafeInteger(lastSeenAt) && lastSeenAt >= 0
    && lastSeenAt <= serverNow && serverNow - lastSeenAt <= STUDENT_ONLINE_WINDOW_MS);
}
