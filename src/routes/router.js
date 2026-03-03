import { parseUrl } from '../utils/http.js';

function compilePath(pathPattern) {
  const keys = [];
  const regex = new RegExp(
    `^${pathPattern
      .split('/')
      .map((part) => {
        if (!part) {
          return '';
        }
        if (part.startsWith(':')) {
          keys.push(part.slice(1));
          return '([^/]+)';
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('/')}$`
  );

  return { regex, keys };
}

export function createRouter() {
  const routes = [];

  function register(method, pathPattern, handler) {
    const { regex, keys } = compilePath(pathPattern);
    routes.push({
      method: method.toUpperCase(),
      pathPattern,
      regex,
      keys,
      handler,
    });
  }

  async function handle(req, res, context) {
    const url = parseUrl(req);
    const pathname = url.pathname;
    const method = req.method.toUpperCase();

    for (const route of routes) {
      if (route.method !== method) {
        continue;
      }

      const match = pathname.match(route.regex);
      if (!match) {
        continue;
      }

      const params = {};
      for (let i = 0; i < route.keys.length; i += 1) {
        params[route.keys[i]] = decodeURIComponent(match[i + 1]);
      }

      context.params = params;
      context.query = Object.fromEntries(url.searchParams.entries());

      await route.handler(context);
      return true;
    }

    return false;
  }

  return { register, handle };
}
