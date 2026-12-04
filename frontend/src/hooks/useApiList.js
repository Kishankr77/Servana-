import { useCallback, useEffect, useState } from 'react'

import { getApiErrorMessage } from '../services/api'

/** Small helper for role-specific list screens backed by the Django API. */
export default function useApiList(loader, deps = [], fallback = 'Unable to load this list.') {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => setReloadKey((value) => value + 1), [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.resolve()
      .then(loader)
      .then((data) => {
        if (active) {
          const results = Array.isArray(data) ? data : data?.results
          setItems(Array.isArray(results) ? results : [])
        }
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, fallback))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey])

  return { items, setItems, loading, error, reload }
}
