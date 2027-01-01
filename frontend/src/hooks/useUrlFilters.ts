import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';

/**
 * Filters kept in the address. The router applies address changes in the
 * background, so building each change on the current address could lose one made
 * just before it. Changes are applied to local state first, then copied to the
 * address. When something else changes the address, such as Back, the address wins.
 * After a view transition the router can show an earlier navigation once more. It has the same key, so it is ignored.
 */
export function useUrlFilters() {
  const [params, setParams] = useSearchParams();
  const { key } = useLocation();
  const address = params.toString();
  const [state, setState] = useState({ value: address, address, sent: [] as string[], keys: [key] });

  let { value } = state;
  if (key !== state.keys.at(-1) || address !== state.address) {
    const own = state.sent.indexOf(address);
    // If this is our own change arriving, a newer one may already be on its way, so keep it.
    const repeated = state.keys.includes(key);
    if (own === -1 && !repeated && address !== state.address) value = address;
    const sent = own !== -1 ? state.sent.slice(own + 1) : repeated ? state.sent : [];
    setState({ value, address, sent, keys: [...state.keys.filter((item) => item !== key), key].slice(-20) });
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
