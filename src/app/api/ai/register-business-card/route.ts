import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

async function saveCardImageAsAttachment(
  file: File,
  accountId: string,
  userId: string
) {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return;
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._\-\u3040-\u30ff\u4e00-\u9faf]/g, '_');
  const pathname = `attachments/accounts/${accountId}/${Date.now()}-card-${safeName}`;
  const mimeType = file.type || 'image/png';

  const blob = await put(pathname, file, {
    access: 'private',
    contentType: mimeType,
  });

  await prisma.attachment.create({
    data: {
      fileName: `名刺_${file.name}`,
      mimeType,
      size: file.size,
      blobPath: blob.pathname,
      blobUrl: blob.url,
      accountId,
      uploadedById: userId,
    },
  });
}

export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const formData = await request.formData();
  const payloadRaw = formData.get('payload') as string | null;
  const file = formData.get('file') as File | null;
  if (!payloadRaw) {
    return NextResponse.json({ error: '登録データがありません' }, { status: 400 });
  }

  const body = JSON.parse(payloadRaw);
  const registerMode: 'ACCOUNT_CONTACT' | 'LEAD' =
    body.registerMode === 'LEAD' ? 'LEAD' : 'ACCOUNT_CONTACT';

  const companyName = String(body.companyName || '').trim();
  const lastName = String(body.lastName || '').trim();
  const firstName = String(body.firstName || '').trim();

  if (!companyName || !lastName) {
    return NextResponse.json({ error: '会社名と担当者（姓）は必須です' }, { status: 400 });
  }

  if (registerMode === 'LEAD') {
    const noteParts = [
      body.department ? `部署: ${body.department}` : '',
      body.address ? `住所: ${body.address}` : '',
      body.website ? `Web: ${body.website}` : '',
      body.mobile ? `携帯: ${body.mobile}` : '',
      '名刺スキャンより自動登録',
    ].filter(Boolean);

    const lead = await prisma.lead.create({
      data: {
        company: companyName,
        lastName,
        firstName,
        title: body.title || null,
        email: body.email || null,
        phone: body.phone || body.mobile || body.companyPhone || null,
        industry: body.industry || null,
        source: 'EXHIBITION',
        status: 'NEW',
        rating: body.isKeyPerson ? 'HOT' : 'WARM',
        notes: noteParts.join(' / '),
        ownerId: session.id,
      },
    });

    return NextResponse.json({ registerMode: 'LEAD', leadId: lead.id }, { status: 201 });
  }

  // ACCOUNT_CONTACT mode
  let accountId = String(body.existingAccountId || '').trim();
  let createdNewAccount = false;

  if (!accountId) {
    const accCount = await prisma.account.count();
    const code = `ACC-${1001 + accCount}`;
    const newAccount = await prisma.account.create({
      data: {
        code,
        name: companyName,
        nameEn: body.companyNameEn || null,
        industry: body.industry || null,
        website: body.website || null,
        phone: body.companyPhone || body.phone || null,
        address: body.address || null,
        rank: 'B',
        ownerId: session.id,
        description: '名刺スキャンから自動作成された取引先',
      },
    });
    accountId = newAccount.id;
    createdNewAccount = true;
  }

  const contact = await prisma.contact.create({
    data: {
      accountId,
      lastName,
      firstName,
      department: body.department || null,
      title: body.title || null,
      email: body.email || null,
      phone: body.phone || body.companyPhone || null,
      mobile: body.mobile || null,
      isKeyPerson: Boolean(body.isKeyPerson),
      notes: '名刺スキャンより自動登録',
    },
  });

  if (file && body.attachCardImage !== false) {
    try {
      await saveCardImageAsAttachment(file, accountId, session.id);
    } catch {
      // Non-fatal: still succeed with Account/Contact registration
    }
  }

  return NextResponse.json(
    {
      registerMode: 'ACCOUNT_CONTACT',
      accountId,
      contactId: contact.id,
      createdNewAccount,
    },
    { status: 201 }
  );
}
