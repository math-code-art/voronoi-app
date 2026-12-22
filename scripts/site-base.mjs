// The path the site is served under, such as `/` or `/voronoi-app/`.
// It always starts and ends with a slash. Without the last one, links that join `base` and a
// page name come out broken (`/voronoi-apptutorial`).
export function normalizeBase(value) {
  const text = (value ?? '').trim();
  if (/^[a-z][a-z\d+.-]*:|^\/\/|[\s?#\\]/i.test(text)) {
    throw new Error(`SITE_BASE must be a path such as /voronoi-app/, not "${text}".`);
  }
  const parts = text.split('/').filter(Boolean);
  return parts.length ? `/${parts.join('/')}/` : '/';
}
