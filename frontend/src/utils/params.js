/** Drop empty values (and page=1) so the URL stays short: ?status=pending&page=2 */
export function cleanParams(obj) {
  const out = {}
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null || value === '') continue
    if (key === 'page' && String(value) === '1') continue
    out[key] = String(value)
  }
  return out
}
