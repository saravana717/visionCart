export function createNetlifyRedirects(apiBaseUrl, isNetlifyBuild) {
  if (isNetlifyBuild && !apiBaseUrl) {
    throw new Error('Set VITE_API_BASE_URL in Netlify to the public HTTPS URL of the VisionCart API.');
  }

  const redirects = [];
  if (apiBaseUrl) {
    let apiUrl;
    try {
      apiUrl = new URL(apiBaseUrl);
    } catch {
      throw new Error('VITE_API_BASE_URL is not a valid URL. Use the actual Railway HTTPS domain, without angle brackets or backslashes.');
    }
    const isLocal = ['localhost', '127.0.0.1'].includes(apiUrl.hostname);
    if (!['https:', ...(isLocal ? ['http:'] : [])].includes(apiUrl.protocol)) {
      throw new Error('VITE_API_BASE_URL must use HTTPS outside local development.');
    }
    if (apiUrl.username || apiUrl.password || apiUrl.pathname !== '/' || apiUrl.search || apiUrl.hash) {
      throw new Error('VITE_API_BASE_URL must contain only the API origin, without credentials, path, query, or fragment.');
    }

    const origin = apiUrl.origin;
    redirects.push(
      `/api/* ${origin}/api/:splat 200`,
      `/images/* ${origin}/images/:splat 200`,
    );
  }

  redirects.push('/* /index.html 200', '');
  return redirects.join('\n');
}
