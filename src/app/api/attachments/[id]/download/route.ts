import { NextRequest, NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const { id } = await context.params;
  const attachment = await prisma.attachment.findUnique({ where: { id } });
  if (!attachment) {
    return NextResponse.json({ error: 'ファイルが見つかりません' }, { status: 404 });
  }

  const result = await get(attachment.blobPath, { access: 'private' });
  if (!result || result.statusCode !== 200) {
    return NextResponse.json({ error: 'ストレージ上にファイルが見つかりません' }, { status: 404 });
  }

  const disposition =
    request.nextUrl.searchParams.get('inline') === '1' ? 'inline' : 'attachment';
  const encodedName = encodeURIComponent(attachment.fileName);

  return new NextResponse(result.stream, {
    status: 200,
    headers: {
      'Content-Type': attachment.mimeType || 'application/octet-stream',
      'Content-Disposition': `${disposition}; filename*=UTF-8''${encodedName}`,
      'Cache-Control': 'private, max-age=60',
    },
  });
}
