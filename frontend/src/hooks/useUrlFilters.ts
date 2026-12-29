import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Filters kept in the address. The router applies address changes in the
 * background, so building each change on the current address could lose one made
 * just before it. Changes are applied to local state first, then copied to the
 * address. When something else changes the address, such as Back, the address wins.
 */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const address = params.toString();
  const [state, setState] = useState({ value: address, address, sent: [] as string[] });

  let { value } = state;
  if (address !== state.address) {
    const own = state.sent.indexOf(address);
    // If this is our own change arriving, a newer one may already be on its way, so keep it.
    if (own === -1) value = address;
    setState({ value, address, sent: own === -1 ? [] : state.sent.slice(own + 1) });
  }

  useEffect(() => {
    if (value !== address) setParams(value, { replace: true, preventScrollReset: true });
  }, [value, address, setParams]);

  const change = (edit: (next: URLSearchParams) => void) =>
    setState((current) => {
      const next = new URLSearchParams(current.value);
      edit(next);
      return { ...current, value: next.toString(), sent: [...current.sent, next.toString()] };
    });

  return {
    params: new URLSearchParams(value),
    /** An empty value removes the filter. */
    update: (key: string, text: string) => change((next) => (text ? next.set(key, text) : next.delete(key))),
    clear: () => change((next) => [...next.keys()].forEach((key) => next.delete(key))),
  };
}
