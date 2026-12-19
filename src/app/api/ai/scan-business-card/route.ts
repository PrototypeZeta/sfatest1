import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { extractGeminiText, getFastThinkingConfig, getGeminiModel } from '@/lib/gemini';

export interface ScannedCardData {
  companyName: string;
  companyNameEn: string;
  industry: string;
  website: string;
  companyPhone: string;
  address: string;
  lastName: string;
  firstName: string;
  department: string;
  title: string;
  email: string;
  phone: string;
  mobile: string;
  isKeyPerson: boolean;
}

const EMPTY_CARD: ScannedCardData = {
  companyName: '',
  companyNameEn: '',
  industry: '',
  website: '',
  companyPhone: '',
  address: '',
  lastName: '',
  firstName: '',
  department: '',
  title: '',
  email: '',
  phone: '',
  mobile: '',
  isKeyPerson: false,
};

function detectSampleCardFallback(fileName: string): ScannedCardData | null {
  const lower = fileName.toLowerCase();
  if (lower.includes('card_01') || lower.includes('名刺_01') || lower.includes('apex') || lower.includes('アペックス')) {
    return {
      companyName: 'アペックス・モビリティ株式会社',
      companyNameEn: 'Apex Mobility Co., Ltd.',
      industry: '自動車・車載システム',
      website: 'https://mobility.apex.example.com',
      companyPhone: '052-555-0120',
      address: '〒450-0002 愛知県名古屋市中村区名駅2-2-2',
      lastName: '森田',
      firstName: '浩司',
      department: '電動パワートレイン調達部',
      title: '部長',
      email: 'k.morita@mobility.apex.example.com',
      phone: '052-555-0188',
      mobile: '090-1234-5678',
      isKeyPerson: true,
    };
  }
  if (lower.includes('card_02') || lower.includes('名刺_02') || lower.includes('seiko') || lower.includes('青葉')) {
    return {
      companyName: '株式会社青葉精密エンジニアリング',
      companyNameEn: 'Aoba Precision Engineering Inc.',
      industry: '精密機器・FA装置',
      website: 'https://aoba-precision.example.jp',
      companyPhone: '044-555-7700',
      address: '〒210-0007 神奈川県川崎市川崎区駅前本町12-1',
      lastName: '藤本',
      firstName: '真由美',
      department: '生産技術本部 スマート工場推進室',
      title: '室長',
      email: 'm.fujimoto@aoba-precision.example.jp',
      phone: '044-555-7712',
      mobile: '080-9876-5432',
      isKeyPerson: true,
    };
  }
  if (lower.includes('card_03') || lower.includes('名刺_03') || lower.includes('pacific') || lower.includes('english')) {
    return {
      companyName: 'Pacific Robotics Systems Corp.',
      companyNameEn: 'Pacific Robotics Systems Corp.',
      industry: 'ロボティクス・産業オートメーション',
      website: 'https://pacific-robotics.example.com',
      companyPhone: '+1-408-555-0192',
      address: '2450 Innovation Way, San Jose, CA 95134, USA',
      lastName: 'Chen',
      firstName: 'Daniel',
      department: 'Global Supply Chain & Engineering',
      title: 'VP of Hardware Engineering',
      email: 'd.chen@pacific-robotics.example.com',
      phone: '+1-408-555-0199',
      mobile: '+1-408-555-8821',
      isKeyPerson: true,
    };
  }
  return null;
}

async function scanWithGemini(buffer: Buffer, mimeType: string): Promise<ScannedCardData | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = getGeminiModel();
  const base64 = buffer.toString('base64');

  const prompt = `あなたはBtoB営業支援システム(SFA)の名刺OCR・データ構造化AIです。
添付された名刺画像から会社情報と個人情報を正確に読み取り、以下のJSONスキーマで出力してください。
名刺に記載がない項目は推測で捏造せず、必ず空文字 "" を返してください。
ただし industry（業種）のみ会社名や部署名から自然な業種が判断できる場合は簡潔に補完して構いません。
isKeyPerson は役職が部長・本部長・室長・役員・取締役・社長・VP・Director・チーフ等の決裁関与層なら true、それ以外は false にしてください。

【出力JSONスキーマ】
{
  "companyName": "会社名（日本語があれば日本語、英語名刺なら英語）",
  "companyNameEn": "英語の会社表記（記載がある場合のみ）",
  "industry": "業種（例: 精密機器・製造、IT・クラウド等）",
  "website": "WebサイトURL（https://付き）",
  "companyPhone": "代表電話番号",
  "address": "所在地（郵便番号含む）",
  "lastName": "姓（ファミリーネーム）",
  "firstName": "名（ファーストネーム）",
  "department": "部署名",
  "title": "役職",
  "email": "メールアドレス",
  "phone": "直通電話または代表電話",
  "mobile": "携帯電話番号",
  "isKeyPerson": true または false
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: base64,
                  },
                },
                { text: prompt },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
            thinkingConfig: getFastThinkingConfig(model),
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const raw = extractGeminiText(data);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    return {
      companyName: typeof parsed.companyName === 'string' ? parsed.companyName.trim() : '',
      companyNameEn: typeof parsed.companyNameEn === 'string' ? parsed.companyNameEn.trim() : '',
      industry: typeof parsed.industry === 'string' ? parsed.industry.trim() : '',
      website: typeof parsed.website === 'string' ? parsed.website.trim() : '',
      companyPhone: typeof parsed.companyPhone === 'string' ? parsed.companyPhone.trim() : '',
      address: typeof parsed.address === 'string' ? parsed.address.trim() : '',
      lastName: typeof parsed.lastName === 'string' ? parsed.lastName.trim() : '',
      firstName: typeof parsed.firstName === 'string' ? parsed.firstName.trim() : '',
      department: typeof parsed.department === 'string' ? parsed.department.trim() : '',
      title: typeof parsed.title === 'string' ? parsed.title.trim() : '',
      email: typeof parsed.email === 'string' ? parsed.email.trim() : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone.trim() : '',
      mobile: typeof parsed.mobile === 'string' ? parsed.mobile.trim() : '',
      isKeyPerson: Boolean(parsed.isKeyPerson),
    };
  } catch {
    return null;
  }
}

function normalizeCompany(name: string) {
  return name
    .replace(/株式会社|有限会社|合同会社|\(株\)|（株）|Inc\.?|Corp\.?|Co\.?,?\s*Ltd\.?/gi, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: '名刺画像ファイルを選択してください' }, { status: 400 });
  }

  const mimeType = file.type || 'image/png';
  if (!mimeType.startsWith('image/')) {
    return NextResponse.json(
      { error: '画像ファイル（JPG / PNG / WebP）をアップロードしてください' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let mode: 'gemini' | 'demo' | 'manual' = 'manual';
  let extracted = await scanWithGemini(buffer, mimeType);
  if (extracted) {
    mode = 'gemini';
  } else {
    const sample = detectSampleCardFallback(file.name);
    if (sample) {
      extracted = sample;
      mode = 'demo';
    } else {
      extracted = { ...EMPTY_CARD };
      mode = 'manual';
    }
  }

  // Match against existing accounts to prevent duplicates
  const accounts = await prisma.account.findMany({
    select: { id: true, code: true, name: true, nameEn: true },
    orderBy: { name: 'asc' },
  });

  let matchedAccount: { id: string; code: string; name: string } | null = null;
  const targetNorm = normalizeCompany(extracted.companyName);
  const targetEnNorm = normalizeCompany(extracted.companyNameEn);

  if (targetNorm || targetEnNorm) {
    for (const acc of accounts) {
      const accNorm = normalizeCompany(acc.name);
      const accEnNorm = acc.nameEn ? normalizeCompany(acc.nameEn) : '';
      if (
        (targetNorm && accNorm && (accNorm === targetNorm || accNorm.includes(targetNorm) || targetNorm.includes(accNorm))) ||
        (targetEnNorm && accEnNorm && (accEnNorm === targetEnNorm || accEnNorm.includes(targetEnNorm)))
      ) {
        matchedAccount = { id: acc.id, code: acc.code, name: acc.name };
        break;
      }
    }
  }

  const missingRequiredFields: Array<{ key: keyof ScannedCardData; label: string }> = [];
  if (!extracted.companyName.trim()) missingRequiredFields.push({ key: 'companyName', label: '会社名' });
  if (!extracted.lastName.trim()) missingRequiredFields.push({ key: 'lastName', label: '姓' });

  return NextResponse.json({
    mode,
    fileName: file.name,
    extracted,
    matchedAccount,
    accounts: accounts.map((a) => ({ id: a.id, code: a.code, name: a.name })),
    missingRequiredFields,
  });
}
