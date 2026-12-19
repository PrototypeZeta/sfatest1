import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/auth';

const prisma = new PrismaClient();

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    // Backfill newly introduced columns on seeded demo records without touching user data
    await prisma.account.updateMany({
      where: { code: 'ACC-1001', monthlyVisitTarget: null },
      data: { monthlyVisitTarget: 2 },
    });
    await prisma.account.updateMany({
      where: { code: 'ACC-1002', monthlyVisitTarget: null },
      data: { monthlyVisitTarget: 4 },
    });
    await prisma.account.updateMany({
      where: { code: 'ACC-1003', monthlyVisitTarget: null },
      data: { monthlyVisitTarget: 2 },
    });
    await prisma.account.updateMany({
      where: { code: 'ACC-1004', monthlyVisitTarget: null },
      data: { monthlyVisitTarget: 1 },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-001', monthlyVisitTarget: null },
      data: {
        dealType: 'MASS_PRODUCTION',
        monthlyVisitTarget: 4,
        massProdStartMonth: '2027-04',
        annualVolume: 120000,
      },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-002', monthlyVisitTarget: null },
      data: {
        dealType: 'SPOT',
        monthlyVisitTarget: 2,
      },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-003', monthlyVisitTarget: null },
      data: {
        dealType: 'RECURRING',
        monthlyVisitTarget: 1,
      },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-004', monthlyVisitTarget: null },
      data: {
        dealType: 'MASS_PRODUCTION',
        monthlyVisitTarget: 2,
        massProdStartMonth: '2027-09',
        annualVolume: 45000,
      },
    });
    // Backfill 3-axis classification (businessCategory & salesType) on seeded demo records
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-001', businessCategory: 'PRODUCT_SALES', salesType: 'NEW_BUSINESS' },
      data: { businessCategory: 'PRODUCT_SALES', salesType: 'EXISTING_EXPANSION' },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-002', businessCategory: 'PRODUCT_SALES', salesType: 'NEW_BUSINESS' },
      data: { businessCategory: 'SERVICE', salesType: 'EXISTING_EXPANSION' },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-003', businessCategory: 'PRODUCT_SALES', salesType: 'NEW_BUSINESS' },
      data: { businessCategory: 'MAINTENANCE', salesType: 'RENEWAL' },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-004', businessCategory: 'PRODUCT_SALES', salesType: 'NEW_BUSINESS' },
      data: { businessCategory: 'PRODUCT_SALES', salesType: 'EXISTING_EXPANSION' },
    });
    await prisma.opportunity.updateMany({
      where: { code: 'OPP-2026-005', businessCategory: 'PRODUCT_SALES', salesType: 'NEW_BUSINESS' },
      data: { businessCategory: 'CUSTOM_DEV', salesType: 'NEW_BUSINESS' },
    });
    console.log(`Database already has ${existingUsers} users. Applied non-destructive backfill.`);
    return;
  }

  const defaultPass = hashPassword('password123');

  // Users (ADMIN / MANAGER / SALES)
  const tanaka = await prisma.user.create({
    data: {
      code: 'EMP-001',
      name: '田中 健太',
      email: 'k.tanaka@example-corp.jp',
      passwordHash: defaultPass,
      department: 'エンタープライズ営業第一部',
      role: 'ADMIN',
    },
  });

  const sato = await prisma.user.create({
    data: {
      code: 'EMP-002',
      name: '佐藤 美咲',
      email: 'm.sato@example-corp.jp',
      passwordHash: defaultPass,
      department: 'エンタープライズ営業第一部',
      role: 'MANAGER',
    },
  });

  const suzuki = await prisma.user.create({
    data: {
      code: 'EMP-003',
      name: '鈴木 大輔',
      email: 'd.suzuki@example-corp.jp',
      passwordHash: defaultPass,
      department: 'グローバル営業部',
      role: 'SALES',
    },
  });

  // Accounts (with parent-child group hierarchy)
  const apexHoldings = await prisma.account.create({
    data: {
      code: 'ACC-1001',
      name: 'アペックス・ホールディングス株式会社',
      nameEn: 'Apex Holdings Inc.',
      industry: '精密機器・製造',
      website: 'https://apex-holdings.example.com',
      phone: '03-5555-0100',
      address: '東京都千代田区丸の内1-1-1',
      employeeCount: 4200,
      annualRevenue: 185000000000,
      rank: 'S',
      description: '国内大手製造業グループ本社。グループ全体のDX・調達刷新を推進中。',
      ownerId: tanaka.id,
    },
  });

  const apexAuto = await prisma.account.create({
    data: {
      code: 'ACC-1002',
      name: 'アペックス・モビリティ株式会社',
      nameEn: 'Apex Mobility Co., Ltd.',
      industry: '自動車・車載システム',
      website: 'https://mobility.apex.example.com',
      phone: '052-555-0120',
      address: '愛知県名古屋市中村区名駅2-2-2',
      employeeCount: 1500,
      annualRevenue: 62000000000,
      rank: 'S',
      parentAccountId: apexHoldings.id,
      description: '次世代EV制御ユニット開発部門が主要ターゲット。',
      ownerId: sato.id,
    },
  });

  const novaTech = await prisma.account.create({
    data: {
      code: 'ACC-1003',
      name: 'ノヴァテック・ソリューションズ株式会社',
      nameEn: 'NovaTech Solutions Ltd.',
      industry: 'IT・クラウドサービス',
      website: 'https://novatech.example.jp',
      phone: '03-5555-0240',
      address: '東京都港区六本木3-3-3',
      employeeCount: 380,
      annualRevenue: 8400000000,
      rank: 'A',
      description: '急成長中のSaaS・クラウドインフラ企業。データセンター向け製品・保守契約を検討。',
      ownerId: sato.id,
    },
  });

  const horizonEnergy = await prisma.account.create({
    data: {
      code: 'ACC-1004',
      name: 'ホライズン・エナジー株式会社',
      nameEn: 'Horizon Energy Corp.',
      industry: 'エネルギー・再生可能電力',
      website: 'https://horizon-energy.example.jp',
      phone: '06-5555-0310',
      address: '大阪府大阪市北区梅田4-4-4',
      employeeCount: 920,
      annualRevenue: 31000000000,
      rank: 'A',
      description: '蓄電システムおよび太陽光インバータの大手メーカー。',
      ownerId: suzuki.id,
    },
  });

  const kantoLogistics = await prisma.account.create({
    data: {
      code: 'ACC-1005',
      name: '関東ロジスティクス株式会社',
      nameEn: 'Kanto Logistics Inc.',
      industry: '物流・倉庫オートメーション',
      phone: '045-555-0480',
      address: '神奈川県横浜市西区みなとみらい5-5-5',
      employeeCount: 640,
      annualRevenue: 14500000000,
      rank: 'B',
      description: '自動倉庫ロボット導入に伴う基幹システム刷新案件。',
      ownerId: tanaka.id,
    },
  });

  // Contacts
  await prisma.contact.createMany({
    data: [
      {
        lastName: '高橋',
        firstName: '誠',
        department: '経営企画部',
        title: '部長',
        email: 'm.takahashi@apex-holdings.example.com',
        phone: '03-5555-0101',
        isKeyPerson: true,
        accountId: apexHoldings.id,
        notes: '予算決裁権者。ROIと導入実績を重視。',
      },
      {
        lastName: '中村',
        firstName: '由紀',
        department: '次世代開発本部',
        title: 'チーフエンジニア',
        email: 'y.nakamura@mobility.apex.example.com',
        phone: '052-555-0125',
        isKeyPerson: true,
        accountId: apexAuto.id,
        notes: '技術評価の最終責任者。信頼性データに強い関心。',
      },
      {
        lastName: '小林',
        firstName: '亮太',
        department: 'インフラ基盤部',
        title: 'マネージャー',
        email: 'r.kobayashi@novatech.example.jp',
        phone: '03-5555-0245',
        isKeyPerson: true,
        accountId: novaTech.id,
      },
      {
        lastName: '渡辺',
        firstName: '直樹',
        department: '調達部',
        title: '課長',
        email: 'n.watanabe@horizon-energy.example.jp',
        phone: '06-5555-0318',
        isKeyPerson: false,
        accountId: horizonEnergy.id,
      },
      {
        lastName: '伊藤',
        firstName: '沙織',
        department: 'DX推進室',
        title: '室長',
        email: 's.ito@kanto-logi.example.jp',
        phone: '045-555-0482',
        isKeyPerson: true,
        accountId: kantoLogistics.id,
      },
    ],
  });

  // Leads
  await prisma.lead.createMany({
    data: [
      {
        company: 'ミライロボティクス株式会社',
        lastName: '山本',
        firstName: '拓海',
        title: '開発部長',
        email: 't.yamamoto@mirai-robotics.example.jp',
        phone: '03-5555-0911',
        source: 'EXHIBITION',
        status: 'QUALIFIED',
        rating: 'HOT',
        estimatedAmount: 12000000,
        industry: 'ロボティクス・FA',
        notes: '展示会ブースにて詳細ヒアリング済。来月デモ希望。',
        ownerId: sato.id,
      },
      {
        company: 'サンライズ医療機器株式会社',
        lastName: '加藤',
        firstName: '恵子',
        title: '品質保証マネージャー',
        email: 'k.kato@sunrise-med.example.jp',
        phone: '044-555-0822',
        source: 'WEB',
        status: 'CONTACTED',
        rating: 'WARM',
        estimatedAmount: 6500000,
        industry: '医療機器',
        notes: 'Webフォームより資料請求。初回Web会議の日程調整中。',
        ownerId: tanaka.id,
      },
      {
        company: 'グローバル・マテリアルズ株式会社',
        lastName: '吉田',
        firstName: '健一',
        title: '営業企画課長',
        email: 'k.yoshida@global-mat.example.jp',
        phone: '06-5555-0733',
        source: 'REFERRAL',
        status: 'NEW',
        rating: 'WARM',
        estimatedAmount: 8000000,
        industry: '素材・化学',
        notes: 'パートナー企業からの紹介案件。今週中に初回連絡予定。',
        ownerId: suzuki.id,
      },
    ],
  });

  // Products
  const prodCore = await prisma.product.create({
    data: {
      code: 'PRD-100',
      name: 'Enterprise Core プラットフォーム',
      category: 'ソフトウェアライセンス',
      series: 'Core-X',
      unitPrice: 1200000,
      unit: '年額/式',
      specSummary: '標準業務基盤・SSO・監査ログ・API連携込み',
    },
  });

  const prodModule = await prisma.product.create({
    data: {
      code: 'PRD-200',
      name: '高信頼パワーユニットモジュール',
      category: 'ハードウェア・産業機器',
      series: 'HV-Pro',
      unitPrice: 45000,
      unit: '台',
      specSummary: '定格450V / 動作温度 -40〜125℃ / 長寿命設計',
    },
  });

  const prodSupport = await prisma.product.create({
    data: {
      code: 'PRD-300',
      name: '導入支援・カスタム連携パッケージ',
      category: 'プロフェッショナルサービス',
      series: 'PS-Std',
      unitPrice: 2500000,
      unit: '式',
      specSummary: '要件定義・データ移行・既存ERP連携・定着化トレーニング',
    },
  });

  // Opportunities
  const now = new Date();
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 86400000);

  const opp1 = await prisma.opportunity.create({
    data: {
      code: 'OPP-2026-001',
      name: '次世代EV制御プラットフォーム向けパワーユニット採用案件',
      accountId: apexAuto.id,
      ownerId: sato.id,
      businessCategory: 'PRODUCT_SALES',
      dealType: 'MASS_PRODUCTION',
      salesType: 'EXISTING_EXPANSION',
      monthlyVisitTarget: 4,
      massProdStartMonth: '2027-04',
      annualVolume: 120000,
      stage: 'NEGOTIATION',
      probability: 80,
      amount: 18500000,
      closeDate: daysFromNow(18),
      rank: 'A',
      competitor: '競合A社（国内大手）',
      nextStep: '最終見積条件の合意と品質保証書の提出',
      nextActionDate: daysFromNow(3),
      description: '2027年量産モデル向けの基幹ユニット。技術評価は合格済で価格・納期条件の最終調整フェーズ。',
    },
  });

  const opp2 = await prisma.opportunity.create({
    data: {
      code: 'OPP-2026-002',
      name: 'グループ横断 営業・調達データ統合基盤の刷新',
      accountId: apexHoldings.id,
      ownerId: tanaka.id,
      businessCategory: 'SERVICE',
      dealType: 'SPOT',
      salesType: 'EXISTING_EXPANSION',
      monthlyVisitTarget: 2,
      stage: 'PROPOSAL',
      probability: 55,
      amount: 24000000,
      closeDate: daysFromNow(45),
      rank: 'A',
      competitor: '外資系CRMベンダーB社',
      nextStep: '経営企画部向けPoCデモンストレーション実施',
      nextActionDate: daysFromNow(5),
      description: '子会社5社を含むグループ全体の案件可視化と見積承認フローの統一。',
    },
  });

  const opp3 = await prisma.opportunity.create({
    data: {
      code: 'OPP-2026-003',
      name: 'クラウド基盤監視・保守パッケージ年間契約',
      accountId: novaTech.id,
      ownerId: sato.id,
      businessCategory: 'MAINTENANCE',
      dealType: 'RECURRING',
      salesType: 'RENEWAL',
      monthlyVisitTarget: 1,
      stage: 'CLOSED_WON',
      probability: 100,
      amount: 7200000,
      closeDate: daysFromNow(-5),
      rank: 'A',
      nextStep: 'キックオフMTGとアカウント発行',
      description: '3年長期契約の初年度分を受注。アップセル余地あり。',
    },
  });

  const opp4 = await prisma.opportunity.create({
    data: {
      code: 'OPP-2026-004',
      name: '系統用蓄電所向け高耐久ユニット第2期納入',
      accountId: horizonEnergy.id,
      ownerId: suzuki.id,
      businessCategory: 'PRODUCT_SALES',
      dealType: 'MASS_PRODUCTION',
      salesType: 'EXISTING_EXPANSION',
      monthlyVisitTarget: 2,
      massProdStartMonth: '2027-09',
      annualVolume: 45000,
      stage: 'DISCOVERY',
      probability: 30,
      amount: 15000000,
      closeDate: daysFromNow(75),
      rank: 'B',
      competitor: '海外メーカーC社',
      nextStep: '技術仕様書とサンプル評価スケジュールの確定',
      nextActionDate: daysFromNow(7),
      description: '九州エリアの新設蓄電所プロジェクト向け。要求スペックの精査中。',
    },
  });

  const opp5 = await prisma.opportunity.create({
    data: {
      code: 'OPP-2026-005',
      name: '自動倉庫ロボット制御システム連携案件',
      accountId: kantoLogistics.id,
      ownerId: tanaka.id,
      businessCategory: 'CUSTOM_DEV',
      dealType: 'SPOT',
      salesType: 'NEW_BUSINESS',
      stage: 'QUALIFICATION',
      probability: 15,
      amount: 9500000,
      closeDate: daysFromNow(90),
      rank: 'C',
      nextStep: 'DX推進室との要件ヒアリング',
      nextActionDate: daysFromNow(10),
      description: '初期情報収集フェーズ。既存WMSとの連携可否を確認中。',
    },
  });

  // Activities
  await prisma.activity.createMany({
    data: [
      {
        type: 'VISIT',
        subject: '最終価格条件および納期スケジュール協議',
        description:
          '中村チーフエンジニア・購買担当と面談。技術評価はすべてクリア。数量ボリュームディスカウント5%適用を条件に今月末の内示獲得見込み。',
        activityDate: daysFromNow(-1),
        nextActionDate: daysFromNow(3),
        attendees: '中村 由紀 氏（次世代開発本部）',
        companions: '田中 健太（営業部長）',
        status: 'COMPLETED',
        accountId: apexAuto.id,
        opportunityId: opp1.id,
        ownerId: sato.id,
      },
      {
        type: 'ONLINE',
        subject: 'グループ横断基盤 PoC要件すり合わせMTG',
        description:
          '高橋部長へ画面プロトタイプを共有。見積一括取込とステージ別集計レポートの評価が非常に高い。次回役員向けデモの日程を仮押さえ。',
        activityDate: daysFromNow(-2),
        nextActionDate: daysFromNow(5),
        attendees: '高橋 誠 氏（経営企画部）',
        status: 'COMPLETED',
        accountId: apexHoldings.id,
        opportunityId: opp2.id,
        ownerId: tanaka.id,
      },
      {
        type: 'EMAIL',
        subject: '注文書受領およびキックオフ案内送付',
        description: '正式注文書を受領。来週のオンボーディング日程を送付完了。',
        activityDate: daysFromNow(-5),
        attendees: '小林 亮太 氏（インフラ基盤部）',
        status: 'COMPLETED',
        accountId: novaTech.id,
        opportunityId: opp3.id,
        ownerId: sato.id,
      },
      {
        type: 'CALL',
        subject: '蓄電所プロジェクト仕様確認とサンプル手配相談',
        description: '調達部の渡辺課長へ電話ヒアリング。サンプル10台の評価依頼が来週発生する見込み。',
        activityDate: daysFromNow(-3),
        nextActionDate: daysFromNow(7),
        attendees: '渡辺 直樹 氏（調達部）',
        status: 'COMPLETED',
        accountId: horizonEnergy.id,
        opportunityId: opp4.id,
        ownerId: suzuki.id,
      },
      {
        type: 'TASK',
        subject: 'アペックス・モビリティ向け品質保証書ドラフト作成',
        description: '品質保証部門へ確認依頼を出し、金曜日までに顧客提示版を確定させる。',
        activityDate: daysFromNow(2),
        nextActionDate: daysFromNow(3),
        status: 'PLANNED',
        accountId: apexAuto.id,
        opportunityId: opp1.id,
        ownerId: sato.id,
      },
    ],
  });

  // Quotes
  await prisma.quote.create({
    data: {
      quoteNumber: 'QT-2026-001',
      title: '次世代EVパワーユニット 初期量産ロット見積書',
      status: 'PRESENTED',
      issueDate: daysFromNow(-4),
      validUntil: daysFromNow(26),
      totalAmount: 18500000,
      accountId: apexAuto.id,
      opportunityId: opp1.id,
      notes: 'ボリュームディスカウント適用後の最終提示価格。',
      items: {
        create: [
          {
            productId: prodModule.id,
            productName: prodModule.name,
            quantity: 350,
            unitPrice: 45000,
            targetPrice: 43000,
            subtotal: 15750000,
          },
          {
            productId: prodSupport.id,
            productName: prodSupport.name,
            quantity: 1,
            unitPrice: 2750000,
            targetPrice: 2500000,
            subtotal: 2750000,
          },
        ],
      },
    },
  });

  await prisma.quote.create({
    data: {
      quoteNumber: 'QT-2026-002',
      title: 'グループ横断基盤 初期導入・年間ライセンス概算見積',
      status: 'DRAFT',
      issueDate: daysFromNow(-1),
      validUntil: daysFromNow(30),
      totalAmount: 24000000,
      accountId: apexHoldings.id,
      opportunityId: opp2.id,
      notes: 'PoC完了後に正式版へ更新予定。',
      items: {
        create: [
          {
            productId: prodCore.id,
            productName: prodCore.name,
            quantity: 15,
            unitPrice: 1200000,
            subtotal: 18000000,
          },
          {
            productId: prodSupport.id,
            productName: prodSupport.name,
            quantity: 2,
            unitPrice: 3000000,
            subtotal: 6000000,
          },
        ],
      },
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
