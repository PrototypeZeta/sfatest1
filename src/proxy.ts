import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const BASIC_AUTH_USER = process.env.BASIC_AUTH_USER || 'DEMO';
const BASIC_AUTH_PASS = process.env.BASIC_AUTH_PASS || 'DEMO';

export function proxy(request: NextRequest) {
  if (process.env.BASIC_AUTH_ENABLED === 'false') {
    return NextResponse.next();
  }

  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Basic ')) {
    try {
      const encoded = authHeader.slice(6).trim();
      const decoded = atob(encoded);
      const separatorIdx = decoded.indexOf(':');
      if (separatorIdx !== -1) {
        const user = decoded.slice(0, separatorIdx);
        const pass = decoded.slice(separatorIdx + 1);
        if (user === BASIC_AUTH_USER && pass === BASIC_AUTH_PASS) {
          return NextResponse.next();
        }
      }
    } catch {
      // Invalid base64 header -> fall through to 401
    }
  }

  return new NextResponse('Authentication required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Zeta SFA Demo"',
    },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
