import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

export async function GET(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const accountId = request.nextUrl.searchParams.get('accountId');
  const opportunityId = request.nextUrl.searchParams.get('opportunityId');
  const activityId = request.nextUrl.searchParams.get('activityId');

  const attachments = await prisma.attachment.findMany({
    where: {
      ...(accountId ? { accountId } : {}),
      ...(opportunityId ? { opportunityId } : {}),
      ...(activityId ? { activityId } : {}),
    },
    include: { uploadedBy: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(attachments);
}

export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  const accountId = (formData.get('accountId') as string | null) || null;
  const opportunityId = (formData.get('opportunityId') as string | null) || null;
  const activityId = (formData.get('activityId') as string | null) || null;

  if (!file) {
    return NextResponse.json({ error: 'ファイルが選択されていません' }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'ファイルサイズは20MB以下にしてください' },
      { status: 400 }
    );
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return NextResponse.json(
      { error: 'Vercel Blob ストレージが接続されていません' },
      { status: 500 }
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._\-\u3040-\u30ff\u4e00-\u9faf]/g, '_');
  const scopePrefix = opportunityId
    ? `opportunities/${opportunityId}`
    : activityId
    ? `activities/${activityId}`
    : accountId
    ? `accounts/${accountId}`
    : 'general';
  const pathname = `attachments/${scopePrefix}/${Date.now()}-${safeName}`;

  const blob = await put(pathname, file, {
    access: 'private',
    contentType: file.type || 'application/octet-stream',
  });

  const record = await prisma.attachment.create({
    data: {
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      blobPath: blob.pathname,
      blobUrl: blob.url,
      accountId,
      opportunityId,
      activityId,
      uploadedById: session.id,
    },
    include: { uploadedBy: { select: { id: true, name: true } } },
  });

  return NextResponse.json(record, { status: 201 });
}
