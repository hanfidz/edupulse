export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatMoney(sen: number, currency = 'MYR'): string {
  const prefix = currency === 'MYR' ? 'RM' : `${currency} `;
  const val = (sen / 100).toFixed(2);
  return `${prefix}${val}`;
}

export function toSen(amountStr: string | number): number {
  const num = typeof amountStr === 'number' ? amountStr : parseFloat(amountStr);
  if (Number.isNaN(num)) return 0;
  return Math.round(num * 100);
}
