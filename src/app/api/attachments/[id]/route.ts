import { NextRequest, NextResponse } from 'next/server';
import { del } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { canDeleteRecords, getSessionUser } from '@/lib/auth';

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const { id } = await context.params;
  const attachment = await prisma.attachment.findUnique({ where: { id } });
  if (!attachment) {
    return NextResponse.json({ error: '添付ファイルが見つかりません' }, { status: 404 });
  }

  // Allow uploader themselves or ADMIN/MANAGER to delete
  if (attachment.uploadedById !== session.id && !canDeleteRecords(session.role)) {
    return NextResponse.json(
      { error: '削除権限がありません（登録者本人または管理者・マネージャーのみ）' },
      { status: 403 }
    );
  }

  try {
    await del(attachment.blobUrl);
  } catch {
    // Continue DB cleanup even if blob was already removed
  }

  await prisma.attachment.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
