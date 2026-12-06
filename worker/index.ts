const DEFAULT_TARGET = 'https://music.prashantshirke.me';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  NAVIDROME_PROXY_TARGET?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/navidrome/')) {
      const targetBase = (env.NAVIDROME_PROXY_TARGET || DEFAULT_TARGET).replace(/\/+$/, '');
      const strippedPath = url.pathname.slice('/api/navidrome'.length);
      const upstreamUrl = `${targetBase}${strippedPath}${url.search}`;

      const headers = new Headers(request.headers);
      headers.delete('host');

      const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
      try {
        const upstreamRes = await fetch(upstreamUrl, {
          method: request.method,
          headers,
          body: hasBody ? request.body : undefined,
        });

        const resHeaders = new Headers(upstreamRes.headers);
        return new Response(upstreamRes.body, {
          status: upstreamRes.status,
          statusText: upstreamRes.statusText,
          headers: resHeaders,
        });
      } catch (err) {
        return Response.json(
          {
            error: 'Bad Gateway',
            message: 'Failed to reach upstream music server',
            detail: err instanceof Error ? err.message : String(err),
          },
          { status: 502 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
