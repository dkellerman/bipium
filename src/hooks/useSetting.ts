import { useEffect, useState } from 'react';
import sessionStorage from 'sessionstorage';
import qs from 'query-string';
import type { StorageLike, TransformFn, UseSettingReturn } from '@/types';

const q = qs.parse(window.location.search);
const identityTransform = <T>(value: unknown) => value as T;

export function useSetting<T>(
  id: string,
  defVal: T,
  transform: TransformFn<T> = identityTransform,
  storage: StorageLike = sessionStorage as StorageLike,
  { preserveOnReset = false }: { preserveOnReset?: boolean } = {},
): UseSettingReturn<T> {
  const [val, setVal] = useState<T>(() => {
    if ('reset' in q && !preserveOnReset) return transform(defVal);
    const query = q[id];
    return transform(query || (storage?.getItem(id) ?? defVal));
  });

  useEffect(() => {
    if (!q[id]) storage?.setItem(id, val);
  }, [val, id, storage]);

  return [val, setVal];
}
