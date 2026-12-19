import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import {
  formatCurrency,
  getBusinessCategoryMeta,
  getDealTypeMeta,
  getSalesTypeMeta,
  getStageMeta,
} from '@/lib/constants';
import { extractGeminiText, getFastThinkingConfig, getGeminiModel } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: 'ログインが必要です' }, { status: 401 });
  }

  const body = await request.json();
  const opportunityId = body.opportunityId as string | undefined;
  if (!opportunityId) {
    return NextResponse.json({ error: 'opportunityIdが必要です' }, { status: 400 });
  }

  const opp = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: {
      account: { include: { parentAccount: true, contacts: true } },
      owner: true,
      activities: { orderBy: { activityDate: 'desc' }, take: 8 },
      quotes: { include: { items: true }, orderBy: { issueDate: 'desc' } },
    },
  });

  if (!opp) {
    return NextResponse.json({ error: '商談が見つかりません' }, { status: 404 });
  }

  const now = new Date();
  const visitsThisMonth = opp.activities.filter((a) => {
    const d = new Date(a.activityDate);
    return (
      (a.type === 'VISIT' || a.type === 'ONLINE') &&
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth()
    );
  }).length;

  const stageMeta = getStageMeta(opp.stage);
  const catMeta = getBusinessCategoryMeta(opp.businessCategory);
  const dealMeta = getDealTypeMeta(opp.dealType);
  const salesMeta = getSalesTypeMeta(opp.salesType);

  const fallback = {
    mode: 'analytics' as const,
    diagnosis: `「${opp.name}」（${catMeta.label} / ${dealMeta.label} / ${salesMeta.label}・${stageMeta.label} 確度${opp.probability}%・${formatCurrency(
      opp.amount
    )}）は、${
      opp.activities.length > 0
        ? `直近の活動（${opp.activities[0].subject}）まで順調に前進しています。`
        : 'まだ活動履歴が少なく、早期の初回接触・課題深掘りが必要です。'
    }${
      opp.monthlyVisitTarget && visitsThisMonth < opp.monthlyVisitTarget
        ? ` 今月の訪問は ${visitsThisMonth}/${opp.monthlyVisitTarget} 回のため接点強化が有効です。`
        : ''
    }`,
    winningPoints: [
      opp.competitor
        ? `競合（${opp.competitor}）に対し、価格勝負を避けて「長寿命・国内サポート・供給安定性」のTCO（総保有コスト）で優位性を数値提示する。`
        : '顧客の定量KPI（コスト削減・納期短縮・品質安定）に直結する導入効果試算を1枚シートで提示する。',
      opp.dealType === 'MASS_PRODUCTION'
        ? `量産開始（${opp.massProdStartMonth || '予定時期'}）から逆算し、サンプル評価→信頼性試験→品質保証書締結のスケジュール表を顧客と共同作成する。`
        : `決裁者・キーマン（${
            opp.account.contacts.find((c) => c.isKeyPerson)?.lastName || '責任者'
          }様）が社内稟議を通しやすいよう、投資対効果（ROI）と他社導入事例を添付する。`,
      opp.businessCategory === 'PRODUCT_SALES'
        ? '製品単体の提案に加え、導入支援や年間保守サポートをセット提案することで競合との差別化とLTV最大化を図る。'
        : opp.account.parentAccount
        ? `親グループ「${opp.account.parentAccount.name}」との取引実績を活かし、グループ標準採用としてのボリュームメリットを訴求する。`
        : '初回受注後の保守・アップセルまで見据えた段階導入プランを併記し、初期導入ハードルを下げる。',
    ],
    objectionHandling: [
      {
        objection: '「他社見積りより初期単価が高い」と言われた場合',
        response:
          '単体価格ではなく、故障率低下・交換工数削減・短納期による在庫圧縮を含めた年間トータルコスト（TCO）で優位であることを比較表で説明し、年間コミット数量と引き換えの段階割引を提案する。',
      },
      {
        objection: '「社内稟議・検証に時間がかかる」と言われた場合',
        response:
          '評価用サンプルや小規模PoCの検証項目テンプレートをこちらから先出し提供し、先方担当者の稟議書作成工数を最小化する。',
      },
    ],
    nextBestAction: opp.nextStep
      ? `現在のネクストステップ「${opp.nextStep}」の具体的な実施日と参加者（決裁者同席）を今週中に確定させましょう。`
      : '次回面談日程（決裁者または技術責任者同席）を確定し、提案書・概算見積りを事前送付しましょう。',
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const model = getGeminiModel();
    const prompt = `あなたはトップBtoB営業コーチAIです。以下の商談データから、この案件を受注するための実践的な攻略アドバイスをJSONで出力してください。

【商談データ】
${JSON.stringify({
  name: opp.name,
  account: opp.account.name,
  parentAccount: opp.account.parentAccount?.name,
  businessCategory: catMeta.label,
  dealType: dealMeta.label,
  salesType: salesMeta.label,
  stage: stageMeta.label,
  probability: opp.probability,
  amount: opp.amount,
  monthlyVisitTarget: opp.monthlyVisitTarget,
  visitsThisMonth,
  massProdStartMonth: opp.massProdStartMonth,
  annualVolume: opp.annualVolume,
  competitor: opp.competitor,
  nextStep: opp.nextStep,
  description: opp.description,
  keyPersons: opp.account.contacts.filter((c) => c.isKeyPerson).map((c) => `${c.lastName} ${c.firstName} (${c.title || ''})`),
  activities: opp.activities.map((a) => ({
    date: a.activityDate,
    type: a.type,
    subject: a.subject,
    description: a.description,
  })),
  quotes: opp.quotes.map((q) => ({
    title: q.title,
    status: q.status,
    totalAmount: q.totalAmount,
    items: q.items.map((i) => ({ name: i.productName, qty: i.quantity, unitPrice: i.unitPrice, targetPrice: i.targetPrice })),
  })),
})}

【出力JSONスキーマ】
{
  "diagnosis": "現状診断（強み・リスクを2〜3文で）",
  "winningPoints": ["攻略ポイント1", "攻略ポイント2", "攻略ポイント3"],
  "objectionHandling": [
    { "objection": "想定される顧客の懸念・反論", "response": "切り返しトーク・提案策" }
  ],
  "nextBestAction": "今週中に取るべき具体的な次の一手"
}`;

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.25,
              thinkingConfig: getFastThinkingConfig(model),
            },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const raw = extractGeminiText(data);
        if (raw) {
          const parsed = JSON.parse(raw);
          return NextResponse.json({
            mode: 'gemini',
            diagnosis: parsed.diagnosis || fallback.diagnosis,
            winningPoints:
              Array.isArray(parsed.winningPoints) && parsed.winningPoints.length > 0
                ? parsed.winningPoints
                : fallback.winningPoints,
            objectionHandling:
              Array.isArray(parsed.objectionHandling) && parsed.objectionHandling.length > 0
                ? parsed.objectionHandling
                : fallback.objectionHandling,
            nextBestAction: parsed.nextBestAction || fallback.nextBestAction,
          });
        }
      }
    } catch {
      // fall back to heuristic
    }
  }

  return NextResponse.json(fallback);
}
