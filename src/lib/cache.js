const memoryCache = new Map()
const inFlightRequests = new Map()

export function getCacheKey(resource, scope = 'global') {
  return `${resource}:${scope}`
}

export function readCache(key) {
  const entry = memoryCache.get(key)
  return entry ? entry.data : null
}

export function hasCache(key) {
  return memoryCache.has(key)
}

export function writeCache(key, data) {
  memoryCache.set(key, { data, updatedAt: Date.now() })
}

export function invalidateCache(keyOrKeys) {
  const keys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys]
  for (const key of keys) {
    memoryCache.delete(key)
  }
}

export function clearCache() {
  memoryCache.clear()
  inFlightRequests.clear()
}

export function fetchWithCache(key, fetcher, { force = false } = {}) {
  if (!force) {
    const existing = inFlightRequests.get(key)
    if (existing) return existing
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((data) => {
      writeCache(key, data)
      return data
    })
    .finally(() => {
      if (inFlightRequests.get(key) === promise) {
        inFlightRequests.delete(key)
      }
    })

  inFlightRequests.set(key, promise)
  return promise
}
