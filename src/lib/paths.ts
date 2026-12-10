/** Rutas internas y recursos locales bajo la base configurada en Astro. */
export function pathFor(path: string, configuredBase = import.meta.env?.BASE_URL || '/'): string {
  const base = configuredBase.replace(/\/$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}

export function localizedPath(path: string, context: unknown) {
  const values = context as { locale?: string; localizedPaths?: Set<string> };
  if (!values.locale || values.locale === 'es' || !path.startsWith('/') || path.startsWith('//')) return pathFor(path);
  const local = '/' + path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '') + '/';
  if (!values.localizedPaths?.has(local === '//' ? '/' : local)) return pathFor(path);
  return pathFor('/' + values.locale + path);
}
