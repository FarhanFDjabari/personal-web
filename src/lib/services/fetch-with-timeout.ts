const FETCH_TIMEOUT_MS = 15000

export async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const timeoutController = new AbortController()
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs)

  const signal = options.signal
    ? AbortSignal.any([options.signal, timeoutController.signal])
    : timeoutController.signal

  try {
    const response = await fetch(url, {
      ...options,
      signal,
    })
    return response
  } finally {
    clearTimeout(timeoutId)
  }
}
