const DEBUG_ENDPOINT =
  'http://127.0.0.1:7515/ingest/d2c4ef14-b26c-489b-be98-a145bc4cec57';

export function debugLog(
  location: string,
  message: string,
  data: Record<string, unknown>,
  hypothesisId: string,
  runId = 'pre-fix',
) {
  // #region agent log
  fetch(DEBUG_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Debug-Session-Id': '517160',
    },
    body: JSON.stringify({
      sessionId: '517160',
      runId,
      hypothesisId,
      location,
      message,
      data,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
}
