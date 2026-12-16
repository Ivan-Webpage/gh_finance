// --- API Response Models (與後端 API 對應的資料結構) ---

/**
 * 流水帳記錄（從後端 API 返回的完整資料）
 */
export interface LedgerEntry {
  entry_id?: number;
  entry_date?: string;
  item_group?: string;
  subject_name?: string;
  amount?: number;
  description?: string;
  invoice_no?: string;
  vendor_id?: number;
  vendor_name?: string;
  vendor_tax_id?: string;
  gl_account_id?: number;
  account_code?: string;
  account_name?: string;
  account_type?: string;
  is_sigh_off?: boolean;
  created_at?: string;
  updated_at?: string;
  updated_editor?: string;
  
  // 為了相容性，允許使用舊欄位名稱（用於前端假資料）
  date?: string;
  category?: string;
  income?: number;
  expense?: number;
}

/**
 * 會計科目（GL Account）
 */
export interface GLAccount {
  gl_account_id: number;
  account_code: string;
  account_name: string;
  account_type: string;
  level: number;
  parent_account_id?: number | null; // 一級科目則為 null，二級及以上會有值
  created_at: string;
  updated_at: string;
}

/**
 * 收入分類詳情 - 用於表示收入中的銷貨收入和其他收入
 */
export interface RevenueBreakdown {
  salesRevenue: Record<number, number> & { total: number }; // 銷貨收入
  otherRevenue: Record<number, number> & { total: number }; // 其他收入
}

/**
 * 支出分類詳情 - 用於表示支出中的商品和雜項變動
 */
export interface ExpenseBreakdown {
  merchandise: Record<number, number> & { total: number }; // 商品：存貨-餐飲、存貨-酒水、存貨-雪茄
  miscellaneous: Record<number, number> & { total: number }; // 雜項變動：所有營業費用項目加總
}

/**
 * 未付分類詳情 - 用於表示未付款項的各種類型
 */
export interface UnpaidBreakdown {
  accountsPayable: Record<number, number> & { total: number }; // 應付帳款
  payableForRenovation: Record<number, number> & { total: number }; // 應付裝潢款
  payableSalary: Record<number, number> & { total: number }; // 應付薪資
  payableShareholderRebate: Record<number, number> & { total: number }; // 應付股東回饋金
  payableForGoods: Record<number, number> & { total: number }; // 應付貨款
}

/**
 * 年度總表報告（財務報表總表）
 * 包含收入、支出和未付的詳細分類
 */
export interface AnnualSummaryReport {
  years: number[];
  revenue: Record<number, number> & { total: number };
  salesDiscount?: Record<number, number> & { total: number }; // 新增：銷貨折讓（減項）
  revenueBreakdown?: RevenueBreakdown; // 收入詳細分類（可選，用於顯示銷貨收入和其他收入）
  expense: Record<number, number> & { total: number };
  expenseBreakdown?: ExpenseBreakdown; // 支出詳細分類（可選，用於顯示商品和雜項變動）
  net: Record<number, number> & { total: number };
  unpaid: Record<number, number> & { total: number };
  unpaidBreakdown?: UnpaidBreakdown; // 未付詳細分類（可選，用於顯示各種未付款項）
  cashEstimate?: CashEstimate; // 現金推算（業主存入＋貸款淨額＋總計−資本支出）
}

/** 總表的現金推算（每年為當年增減，total 為累計） */
export interface CashEstimate {
  ownerContribution: Record<number, number> & { total: number }; // 業主存入
  loanNet: Record<number, number> & { total: number }; // 銀行借款（撥款 − 已還本金）
  capitalExpenditure: Record<number, number> & { total: number }; // 資本支出合計
  capitalBreakdown: {
    equipment: Record<number, number> & { total: number }; // 營業設備
    deposit: Record<number, number> & { total: number }; // 押金
    renovation: Record<number, number> & { total: number }; // 裝潢
  };
  estimatedCash: Record<number, number> & { total: number }; // 當年現金增減
}

/**
 * 月度明細報告（點擊總表數字後顯示）
 */
export type MonthlyDetailReport = {
  year: number;
  type: string;
  openingCash?: number; // 現金推算：當年 1 月 1 日之前累計的推算現金
  data: Array<{
    month: number;
    total: number;
    items: Array<{
      name: string;
      amount: number;
    }>;
  }>;
};

// --- Original UI Models (保留原有的前端顯示用資料結構) ---

export interface PurchaseEntry {
  date: string;
  category: string;
  amount: number;
}

export interface POSSale {
  transactionId: string;
  customerId: string;
  date: string;
  items: { name: string; price: number; quantity: number }[];
  total: number;
}

export interface FinancialSummary {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  equity: number;
  totalPurchases: number;
  totalAllowance: number;
}

export interface MonthlyData {
  month: string;
  revenue: number;
  expenses: number;
  accountsPayable: number;
}

export interface ExpenseByCategory {
  category: string;
  amount: number;
}

export interface PurchaseByCategory {
  category: string;
  amount: number;
}

export interface TopProduct {
    name: string;
    quantitySold: number;
    revenue: number;
}

export interface ProductAnalysis {
    name: string;
    category: string;
    quantitySold: number;
    revenue: number;
    avgPrice: number;
    revenueShare: number;
}

// --- Detailed Financial Statement Models ---

export interface ReportLineItem {
  account: string;
  amount: number;
}

export interface IncomeStatement {
  operatingRevenue: {
    items: ReportLineItem[];
    total: number;
  };
  operatingExpenses: {
    items: ReportLineItem[];
    total: number;
  };
  netIncome: number;
}

export interface BalanceSheet {
  assets: {
    items: ReportLineItem[];
    total: number;
  };
  liabilities: {
    items: ReportLineItem[];
    total: number;
  };
  equity: {
    items: ReportLineItem[];
    total: number;
  };
  totalLiabilitiesAndEquity: number;
}

// --- New Monthly Report Models ---

export interface MonthlyReportLineItem {
  account: string;
  // Key is month string 'YYYY-MM', value is the amount for that month
  monthlyAmounts: { [month: string]: number };
  total: number; // For balance sheet, this is the end-of-period value. For income statement, it's the sum.
  percentage?: number; 
}

export interface MonthlyReportSection {
  items: MonthlyReportLineItem[];
  // Key is month string 'YYYY-MM', value is the total for that month
  monthlyTotals: { [month: string]: number };
  grandTotal: number; // Same logic as 'total' above
}

export interface MonthlyBalanceSheetReport {
  months: string[]; // An ordered array of month strings, e.g., ['2026-01', '2026-02']
  assets: MonthlyReportSection;
  liabilities: MonthlyReportSection;
  equity: MonthlyReportSection;
  totalLiabilitiesAndEquity: MonthlyReportSection;
}

export interface MonthlyIncomeStatementReport {
  months: string[];
  operatingRevenue: MonthlyReportSection;
  operatingExpenses: MonthlyReportSection;
  netIncome: {
    monthlyTotals: { [month: string]: number };
    grandTotal: number;
  };
}


// --- New Models for Monthly Product Analysis Report ---

export interface MonthlyProductMetrics {
  quantitySold: number;
  revenue: number;
  revenueShare: number; // Share of that month's total revenue
  costRate: number;     
}

export interface ProductAnalysisRow {
  name: string;
  category: string;
  totalRevenue: number;
  totalQuantity: number;
  totalRevenueShare: number; // Share of grand total revenue
  monthlyMetrics: { [month: string]: MonthlyProductMetrics };
}

export interface ProductCategoryGroup {
  category: string;
  products: ProductAnalysisRow[];
  subtotal: ProductAnalysisRow; // A special row for subtotals
}

export interface ProductAnalysisReport {
    months: string[]; // An ordered array of month strings, e.g., ['2026-01', '2026-02']
    categoryGroups: ProductCategoryGroup[];
    grandTotal: ProductAnalysisRow; // A special row for the grand total
}

// --- New Model for Ledger Transactions ---

export type TransactionItem = '資產' | '負債' | '業主權益' | '營業收入' | '營業費用';

export interface TransactionEntry {
  id: string; 
  date: string;
  item: TransactionItem;
  category: string; // 科目
  amount: number; // 總金額 (+ for income/revenue, - for expense/asset purchase)
  invoiceNumber?: string;
  vendorTaxId?: string;
  vendorName?: string;
  description?: string;
  approved: boolean; // 簽核
}

// --- New Model for Events ---

export type EventStatus = 'active' | 'pending' | 'cancelled';

export type ReminderStatus = 'active' | 'pending' | 'cancelled';

export interface ReminderEntry {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string | null;
  category?: string | null;
  event: string; // 事件
  status?: ReminderStatus | string | null;
}

export interface EventEntry {
  id: string;
  type: string; // 類型
  status: EventStatus;
  useSpace?: string;
  date: string; // YYYY-MM-DD
  time?: string;
  name: string; // 名稱
  organizer?: string; // 介紹人
  attendees: string; // 人數, as string to support ranges like '10~15'
  estimatedRevenue: number;
  deposit?: number;
  actualRevenue: number;
  notes?: string;
  /** 官網活動文章網址（手動填寫，或勾選官網同步後由官網部署完成時自動回寫） */
  websiteUrl?: string | null;
  /** 官網文章編號（thegalaxyhouse.com/article/{id}） */
  websiteArticleId?: number | null;
}

// --- New Model for Holidays ---
export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string;
}

// --- New Model for Daily Revenue ---
export interface DailyRevenueEntry {
  date: string; // YYYY-MM-DD
  nonEventRevenue: number;
  isDayOff: boolean;
}

// --- Models for Daily Revenue from POS ---
export interface DailyAccountRecord {
  dailyUuid: string;
  type: string; // 'daily' or 'close'
  timestamp: string;
  timestampText: string;
  manager: string;
  totalAmount: number;
  cancelledInvoiceCount: number;
  shortAmount: number;
}

export interface DailyRevenueReport {
  day: number;
  date: string;
  totalRevenue: number;
  cancelledInvoiceCount: number;
  shortAmount: number;
  recordCount: number;
  records: DailyAccountRecord[];
}

export interface MonthlyRevenueResponse {
  year: number;
  month: number;
  dailyReports: DailyRevenueReport[];
  summary: {
    totalRevenue: number;
    totalCancelledInvoices: number;
    totalShortAmount: number;
    workingDays: number;
  };
}

// --- New Models for Payroll ---

export type EmployeeType = 'part-time' | 'full-time';

export interface Employee {
  id: string;
  name: string;
  type: EmployeeType;
  hourlyRate?: number;
  monthlySalary?: number;
}

export interface PunchRecord {
  employeeId: string;
  date: string; // YYYY-MM-DD
  clockIn: string | null; // HH:mm
  clockOut: string | null; // HH:mm
  isDoublePay: boolean;
}

export interface ShiftScheduleEntry {
  id: string;
  employee_id?: number | null;
  employee_name: string;
  employee_type: 'full-time' | 'part-time';
  date: string;
  start_time: string;
  end_time: string;
  estimated_hourly_rate?: number | null;
  notes?: string | null;
  is_active?: boolean;
}

export interface ShiftUnavailabilityEntry {
  id: string;
  employee_id?: number | null;
  employee_name: string;
  date: string;
  is_all_day: boolean;
  start_time?: string | null;
  end_time?: string | null;
  reason?: string | null;
  is_active?: boolean;
}

export interface ShiftAiImportedScheduleDraft {
  employee_id?: number | null;
  employee_name: string;
  employee_type: 'full-time' | 'part-time';
  date: string;
  start_time: string;
  end_time: string;
  estimated_hourly_rate?: number | null;
  notes?: string | null;
  raw_alias?: string | null;
  matched?: boolean;
  enabled?: boolean;
}

export interface ShiftAiImportedUnavailabilityDraft {
  employee_id?: number | null;
  employee_name: string;
  date: string;
  is_all_day: boolean;
  start_time?: string | null;
  end_time?: string | null;
  reason?: string | null;
  raw_alias?: string | null;
  matched?: boolean;
  enabled?: boolean;
}

export interface ShiftAiImportAnalysisResult {
  filename?: string;
  month?: number | null;
  year?: number | null;
  schedules: ShiftAiImportedScheduleDraft[];
  unavailability: ShiftAiImportedUnavailabilityDraft[];
  warnings?: string[];
}

// --- New Models for Purchasing & Vendors ---

/**
 * 廠商資料（與後端 API 對應）
 * 支援新格式（vendor_id, vendor_name）和舊格式（id, name）以保持向後相容
 */
export interface Vendor {
  // 新格式（來自後端 API）
  vendor_id?: string | number;
  vendor_name?: string;
  created_at?: string;
  updated_at?: string;
  
  // 舊格式（前端組件使用）
  id?: string | number;
  name?: string;
  
  // 共用欄位
  tax_id?: string;
  taxId?: string;  // 相容舊名稱
  category?: string;
  aliases?: string[];
  contact_info?: string;
  contactInfo?: string;  // 相容舊名稱
  rest_days?: string[];
  restDays?: string;  // 相容舊名稱
  remark?: string;
}

export interface PurchaseOrderItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  vendorId: string;
  date: string; // YYYY-MM-DD
  items: PurchaseOrderItem[];
  totalAmount: number;
}

// --- New Model for Product Cost ---
export interface ProductCost {
  id: string;
  productId: string; // 商品編號
  productName: string; // 商品名稱
  vendorId: string;
  category: string; // 品項
  itemQuantity: number; // 細項數量
  itemUnit: string; // 細項單位 (ml, g)
  totalUnit: string; // 總單位 (瓶, 包)
  price: number; // 價格
  notes?: string; // 備註
}

/**
 * 雪茄產地選項：茄芯／茄套／茄衣 共用，可複選（同一支雪茄常混合多國產地）。
 * 除了使用者指定的 8 個國家，另補上實際資料（Canva「雪茄價格牌」）核對時出現、
 * 但原本清單沒有的「哥倫比亞」「墨西哥」，避免這兩國的既有資料無法透過下拉選單編輯。
 * 「印度」也是核對時發現的資料（Flor De Oliva 茄衣標示），該品牌常見的其實是印尼
 * 茄衣、懷疑是價格牌上的手誤，但使用者確認要保留原文「印度」寫入，故一併加入選項。
 */
export const CIGAR_ORIGIN_OPTIONS = [
  '尼加拉瓜',
  '宏都拉斯',
  '多明尼加',
  '印尼',
  '巴西',
  '美國',
  '厄瓜多',
  '喀麥隆',
  '哥倫比亞',
  '墨西哥',
  '印度',
  '古巴',
] as const;

export interface CigarCost {
  id: string;
  brand: string;
  productName: string;
  size: string;
  quantityPerBox: number;
  lishengCost: number; // 理晟成本
  baijiaCost: number; // 百泇進貨成本
  sellingPrice: number;
  flavorNotes?: string; // 風味，例如「可可 堅果 奶油」
  fillerOrigin?: string[]; // 茄芯產地（可複選）
  binderOrigin?: string[]; // 茄套產地（可複選）
  wrapperOrigin?: string[]; // 茄衣產地（可複選）
  strength?: number; // 濃度，1(最低)~5(最高)
}

/** 從貨單明細（vendor.shipment_items）反查到的最近一筆進貨單價，僅供對照參考 */
export interface LatestShipmentPrice {
  unitPrice: number;
  unit: string | null;
  issueDate: string;
  vendorName: string | null;
}

export interface WineCost {
  id: string;
  vendorId?: number | null;
  vendor: string; // 廠商
  productName: string;
  type: string; // 類型
  cost: number; // 進貨成本
  sellingPrice: number; // 售價
  latestShipmentPrice?: LatestShipmentPrice | null;
}


// --- New Models for Customer Management ---
export type Gender = '男性' | '女性' | '其他';

export interface CustomerFeedback {
  id: string;
  customerId: string;
  date: string; // YYYY-MM-DD
  rating: number; // 1-5
  comment: string;
}

// --- New Models for Product Gross Margin Report ---
export interface GrossMarginCategorySummary {
  totalPurchases: number;
  totalSales: number;
  grossMargin: number;
  grossMarginRate: number;
}

export interface MonthlySalesRow {
  month: string; // 'YYYY/MM'
  dining: number;
  drinks: number;
  cigars: number;
  venue: number;
  total: number;
}

export interface ProductGrossMarginReport {
  summary: {
    dining: GrossMarginCategorySummary;
    drinks: GrossMarginCategorySummary;
    cigars: GrossMarginCategorySummary;
    venue: GrossMarginCategorySummary;
    total: GrossMarginCategorySummary;
  };
  monthlySales: MonthlySalesRow[];
}

// --- New Model for Shareholder Rebates ---
export interface ShareholderRebate {
  name: string;
  currentMonthRebate: number;
  unpaidRebate: number;
  cumulativeRebate: number;
}

// --- New Model for Shareholder Rebate Details ---
export interface RebateTransaction {
  id: string;
  shareholderName: string;
  checkoutTime: string; // 'YYYY/MM/DD HH:mm:ss'
  discountDetails: string;
  invoiceAmount: number;
  rebatePercentage: number;
  rebateAmount: number;
  discountUsed: string;
  isEdited?: boolean;
}

// --- New Models for Goal Progress ---
export type GoalStatus = '進行中' | '已完成' | '落後' | '已擱置';

export interface KeyResult {
  id: string;
  description: string;
  isCompleted: boolean;
}

export interface Goal {
  id: string;
  title: string;
  ownerId: string;
  dueDate: string; // YYYY-MM-DD
  status: GoalStatus;
  progress: number; // 0-100
  keyResults: KeyResult[];
  period: 'monthly' | 'weekly';
}

// --- New Models for User Management ---
export type UserRole = '超級管理員' | '管理員' | '財務' | '營運';
export type UserStatus = '啟用' | '停用';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  lastLogin: string; // YYYY-MM-DD HH:mm
}

// --- New Models for Goal Setting ---
export type TargetGoalType = '店內' | '財務' | '活動' | '行銷' | '系統' | '會員' | '加盟' | '營收' | '顧客' | '其他';
export type TargetGoalStatus = '進行中' | '已達成' | '未達成';

export interface TargetGoal {
  id: string;
  title: string;
  type: TargetGoalType;
  targetValue: number;
  currentValue: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: TargetGoalStatus;
  unit: string; // e.g., '元', '場', '人'
  assigneeId?: string;
  period: 'monthly' | 'yearly';
}
// --- Customer Models (顧客管理) ---

/**
 * 顧客資料（從 pos.members 表映射而來）
 * 對應欄位映射：
 *   member_uuid → id
 *   name → name
 *   mobile → phone
 *   gender → gender
 *   birth/birth_year → birthday/birthYear
 *   loyalty_points → loyaltyPoints
 *   origin_store_name → originStore
 *   last_checkout_at → lastCheckoutAt
 */
export interface Customer {
  id: string; // member_uuid
  name: string; // 顧客名稱
  phone: string | null; // 行動電話
  note: string | null; // 備註
  gender: string | null; // 性別
  birthday: string | null; // 生日 (MM/DD格式)
  birthYear: string | null; // 出生年份
  loyaltyPoints: number; // 積分點數
  originStore: string | null; // 原始門店
  lastCheckoutAt: string | null; // 最後結帳時間 (ISO 8601格式)
  isDeleted: boolean; // 是否已刪除
  memberNo: number | null; // 雪茄會員編號（只有雪茄會員／前雪茄會員有值，pos.members.member_no）
  totalSpent: number; // 累積總消費金額（pos.invoices 有效交易加總）
  invoiceCount: number; // 累積消費筆數
  lineLinked: boolean; // 已在「LINE 用戶」頁面連結 LINE 帳號（mkt.line_users.member_uuid）
  lineDisplayName: string | null; // LINE 顯示名稱
  lineIsFollowing: boolean | null; // false＝已封鎖官方帳號
  tags: CustomerTagRef[]; // 會員分類標籤（可多個），依標籤排序
}

/** 顧客身上的標籤（/api/customers 回傳） */
export interface CustomerTagRef {
  id: number;
  name: string; // 不含 #
  color: MemberTagColor;
}

/** 標籤顏色代碼（後端 MEMBER_TAG_COLORS 同一份清單） */
export type MemberTagColor = 'gray' | 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'indigo' | 'purple' | 'pink';

/** 會員分類標籤主檔（/api/member-tags） */
export interface MemberTag extends CustomerTagRef {
  description: string | null;
  sortOrder: number;
  memberCount: number; // 目前貼了這個標籤的會員數
  updatedAt: string | null;
  updatedBy: string | null;
}

/**
 * 顧客列表API響應
 */
export interface CustomerListResponse {
  success: boolean;
  data: Customer[];
  total: number; // 符合條件的總顧客數
  count: number; // 本次返回的顧客數
  offset: number; // 分頁偏移量
  limit: number; // 單頁限制數量
}

/**
 * 顧客消費統計 - 單一年度消費金額
 */
export interface CustomerMonthlyConsumption {
  month: number; // 月份（1-12）
  amount: number; // 該月消費總額
  invoiceCount: number; // 該月交易筆數
}

export interface CustomerYearlyConsumption {
  year: number; // 年份
  amount: number; // 該年度消費總額
  invoiceCount: number; // 該年度交易筆數
  months: CustomerMonthlyConsumption[]; // 該年度依月份分組的消費明細（由 1 月到 12 月）
}

/**
 * 顧客消費統計回應
 * 資料來源：pos.invoices（依會員 UUID 對應，僅計入未刪除的交易）
 */
export interface CustomerConsumptionSummary {
  memberUuid: string;
  byYear: CustomerYearlyConsumption[]; // 依年份分組的消費金額（由舊到新）
  totalAmount: number; // 加入至今的累積消費總額
  totalInvoiceCount: number; // 加入至今的累積交易筆數
}

/**
 * 交易品項明細（來源 pos.customer_group_orders，依 cg_uuid 對應）
 */
export interface CustomerTransactionItem {
  itemName: string;
  checkoutPrice: number;
  originPrice: number;
}

/**
 * 顧客單筆交易紀錄
 * 資料來源：pos.invoices（發票層級）+ pos.customer_group_orders（品項明細，依 cg_uuid 對應）
 * ⚠️ 同一桌分帳時，多張發票會共用同一個 cg_uuid、看到相同的品項清單——
 * 這是資料來源本身的顆粒度限制。部分尚未回填品項資料的發票 items 會是空陣列。
 */
export interface CustomerTransaction {
  invoiceId: string;
  invoiceNumber: string | null;
  date: string; // ISO 8601
  totalAmount: number;
  salesAmount: number;
  discountAmount: number;
  tableName: string | null;
  peopleCount: number | null;
  items: CustomerTransactionItem[];
}

/**
 * 顧客交易歷史查詢的篩選條件
 */
export interface CustomerTransactionFilters {
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  minAmount?: number;
  maxAmount?: number;
  product?: string; // 依商品名稱模糊篩選
}

/**
 * 顧客交易歷史回應（分頁）
 */
export interface CustomerTransactionListResponse {
  memberUuid: string;
  transactions: CustomerTransaction[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * 本月來店會員數
 * 資料來源：pos.invoices，本月（台北時區）內有對應到會員的有效交易，依會員 UUID 去重
 */
export interface MonthlyVisitorCount {
  count: number;
}

/**
 * LINE 官方帳號互動過的使用者（mkt.line_users），人工對應到 iChef 會員
 */
export interface LineUser {
  line_user_id: string;
  display_name: string | null;
  picture_url: string | null;
  first_seen_at: string;
  last_seen_at: string;
  last_event_type: string | null;
  /** 最新一則訊息（截 100 字），只用來辨認身分 */
  last_message: string | null;
  event_count: number;
  /** 封鎖官方帳號後為 false */
  is_following: boolean;
  member_uuid: string | null;
  member_name: string | null;
  is_ignored: boolean;
  note: string | null;
  linked_at: string | null;
  linked_by: string | null;
}

/**
 * 待重置點數的股東（儀表板提醒）
 * 規則見 backend/src/lib/shareholder-points.ts：重置日在 30 天內，或已過但還沒標記「已重置」
 */
export interface PendingPointReset {
  shareholder_id: number;
  shareholder_name: string;
  share_percentage: number;
  joined_at: string;
  cycle_date: string;
  /** 距離重置日的天數，負數代表已逾期 */
  days_until: number;
  points: number;
  /** iChef 目前點數餘額（每天早上同步）；股東沒對應 iChef 會員時為 null */
  current_points: number | null;
}

/**
 * 購物籃分析 - 商品配對（關聯規則探勘，非 AI）
 */
export interface BasketAnalysisPair {
  itemA: string;
  itemB: string;
  coCount: number; // 同時購買次數
  supportPct: number; // 支持度（佔全部購物籃的百分比）
  lift: number; // 共購指數（統計學上稱為 lift/提升度），>1 代表關聯性高於巧合期望值
}

/**
 * 購物籃分析回應
 * 資料來源：pos.customer_group_orders，以「客群/桌次」為購物籃單位
 */
export interface BasketAnalysisResult {
  totalOrdersAnalyzed: number;
  ordersWithMultipleItems: number;
  avgItemsPerOrder: number;
  uniqueItemCount: number;
  topItems: { itemName: string; count: number }[];
  topPairs: BasketAnalysisPair[];
  minCoCount: number;
}

// --- Product Sales Models (商品銷售) ---

/**
 * 商品銷售摘要資料（從 pos.item_sales_summary 表映射而來）
 * 每一筆記錄代表一個商品在某個月的銷售數據
 */
export interface ItemSalesSummary {
  itemUuid: string; // 商品唯一識別符
  reportMonth: string; // 報表月份 (YYYY-MM)
  itemName: string; // 商品名稱
  type: string; // 商品類型 (item/combo)
  categoryUuid: string; // 分類唯一識別符
  categoryName: string; // 分類名稱 (餐飲/酒水/雪茄/其他)
  salesAmount: number; // 銷售金額 (該商品該月營收)
  salesNumber: number; // 銷售數量 (售出件數)
  averagePrice: number; // 平均單價 (金額/數量)
  orderRate: number; // 點單率 (%)
  salesNumberRate: number; // 數量占比 (%)
  salesNumberRank: number; // 數量排名
  salesAmountRate: number; // 金額占比 (%)
  salesAmountRank: number; // 金額排名
  hasNameChanged: boolean; // 名稱是否變更
}

/**
 * 分類銷售摘要資料（聚合）
 * 將同分類的商品銷售數據聚合展示
 */
export interface CategorySalesSummary {
  categoryName: string; // 分類名稱
  categoryUuid: string; // 分類唯一識別符
  reportMonth: string; // 報表月份
  salesAmount: number; // 該分類總銷售金額
  salesNumber: number; // 該分類總銷售數量
  averagePrice: number; // 該分類平均單價
  orderRate: number; // 該分類點單率
  salesNumberRate: number; // 該分類數量占比
  salesAmountRate: number; // 該分類金額占比
  items: ItemSalesSummary[]; // 該分類下所有商品
}

/**
 * 商品銷售查詢API響應
 */
export interface ProductSalesResponse {
  success: boolean;
  data: ItemSalesSummary[]; // 商品銷售列表
  categories: CategorySalesSummary[]; // 按分類分組的銷售數據
  total: number; // 符合條件的總商品數
  count: number; // 本次返回的商品數
  offset: number; // 分頁偏移量
  limit: number; // 單頁限制數量
  startMonth: string; // 查詢起始月份
  endMonth: string; // 查詢結束月份
}

// ─────────────────────────────────────────────────────────────
// 進貨單資料模型

/**
 * 進貨單項目資料（來自 vendor.shipment_items 表）
 * 包含進貨的單一品項資訊
 */
export interface ShipmentItem {
  shipment_id: number; // 進貨單項目 ID
  entryId?: number | null; // 對應流水帳 entry_id（可選）
  issueDate: string; // 開立日期 (YYYY-MM-DD)
  vendorId: number; // 廠商 ID
  vendorName: string; // 廠商名稱
  documentNo: string | null; // 單據編號
  itemName: string; // 品項名稱
  qty: number | null; // 數量
  unitPrice: number | null; // 單價
  unit: string | null; // 單位（瓶、盒、包等）
  lineAmount: number | null; // 小計（數量 × 單價）
  remark: string | null; // 備註
  createdAt: string; // 建立時間
  updatedAt: string; // 更新時間
  productType: 'wine' | 'ingredient' | null; // 對應到酒水成本還是餐飲食材，null 代表尚未對應
  productId: number | null; // 依 productType 指向 vendor.wines.id 或 vendor.ingredients.id
  mappedProductName: string | null; // 對應商品的名稱（唯讀，方便顯示）
}

/**
 * 進貨單 API 回應
 */
export interface ShipmentItemsResponse {
  success: boolean; // 是否成功
  data?: ShipmentItem[]; // 進貨單項目陣列
  error?: string; // 錯誤訊息
  total?: number; // 符合條件的總記錄數
  count?: number; // 本次返回的記錄數
}

export interface PurchaseOrderAiScanFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  createdDateTime: string;
}

export interface PurchaseOrderAiImportRow {
  fileId: string;
  fileName: string;
  success: boolean;
  reason?: string;
  invoiceNo?: string;
  issueDate?: string;
  vendorName?: string;
  amount?: number;
  itemGroup?: string;
  subjectName?: string;
  itemCount?: number;
  movedTo?: string;
}

/** 已存在日期+金額皆相同分錄，掃描時先不匯入、待使用者確認的一筆發票資料。 */
export interface PurchaseOrderAiDuplicateMatch {
  entryId: number;
  entryDate: string;
  amount: number;
  itemGroup: string | null;
  subjectName: string | null;
  description: string | null;
  vendorName: string | null;
}

export interface PurchaseOrderAiPendingRow {
  fileId: string;
  fileName: string;
  issueDate: string;
  amount: number;
  invoiceNo: string | null;
  vendorId: number | null;
  vendorName: string;
  vendorTaxId: string;
  /** AI 從發票 OCR 出來的原始廠商名稱（比對前）。`vendorId` 為 null 時，畫面用這個欄位顯示「原始辨識」供使用者對照挑選正確廠商。 */
  aiVendorName: string | null;
  itemGroup: string;
  subjectName: string;
  glAccountId: number | null;
  description: string | null;
  items: Array<{ 品名?: string; 數量?: string | number; 單價?: string | number; 單位?: string; 小計?: string | number }>;
  remarkText: string | null;
  duplicates: PurchaseOrderAiDuplicateMatch[];
  /** 前端專用：使用者是否已經在待確認畫面對這筆的廠商做出選擇（含明確選「不指定」）。後端不會送這個欄位。 */
  vendorDecided?: boolean;
}

export interface PurchaseOrderAiImportResult {
  total: number;
  successCount: number;
  failedCount: number;
  pendingCount?: number;
  rows: PurchaseOrderAiImportRow[];
  pending?: PurchaseOrderAiPendingRow[];
  /** 這次請求是否因為 MAX_FILES_PER_REQUEST 而被後端截斷（還有候選檔案沒處理到）。 */
  truncated?: boolean;
  /** Gemini 每日額度已用完，前端應停止送出後續批次。 */
  quotaExhausted?: boolean;
}

// ========== 未來計畫 (collaboration/future-plans) ==========

export interface FuturePlan {
  id: number;
  title: string;
  content: string;
  ownerEmployeeId: number;
  ownerEmployeeName: string | null;
  createdAt: string;
  updatedAt: string;
  updatedEditor: string | null;
}

// ========== 商品成本管理：食材/食譜/iChef品項對應 ==========

export interface Ingredient {
  id: string;
  vendorId: number | null;
  vendor: string;
  ingredientName: string;
  purchaseQty: number;
  purchaseUnit: string | null;
  price: number;
  costUnit: string | null;
  unitCost: number;
  countUnit: string | null;
  isActive: boolean;
  remark: string | null;
  latestShipmentPrice?: LatestShipmentPrice | null;
}

export type RecipeComponentType = 'ingredient' | 'recipe';
export type RecipeType = 'dish' | 'sub_recipe';
export type RecipeTopLevelCategory = '酒水' | '餐飲';

export interface RecipeItem {
  id: string;
  lineNo: number;
  componentType: RecipeComponentType;
  componentId: number;
  componentName: string | null;
  quantity: number;
  unit: string | null;
  ingredientUnitCost: number | null;
}

export interface Recipe {
  id: string;
  name: string;
  menuCategory: string | null;
  recipeType: RecipeType;
  topLevelCategory: RecipeTopLevelCategory | null;
  yieldQuantity: number;
  yieldUnit: string | null;
  batchCost: number | null;
  unitCost: number | null;
  sellingPrice: number | null;
  marginRate: number | null;
  isActive: boolean;
  items: RecipeItem[];
}

export type ItemCostLinkProductType = 'wine' | 'cigar' | 'recipe';

export interface ItemCostLink {
  itemUuid: string;
  itemName: string;
  categoryName: string | null;
  totalSalesAmount: number;
  totalSalesNumber: number;
  linkId: string | null;
  productType: ItemCostLinkProductType | null;
  productId: number | null;
  unitDivisor: number | null;
  linkIsActive: boolean | null;
  mappedProductName: string | null;
  mappedCategory: string | null;
  /** false = 已在 iChef 端刪除；null = 排程尚未同步過品項主檔 */
  isActiveInIchef: boolean | null;
  enabledInIchef: boolean | null;
}

// ========== 太魯閣威士忌銷售追蹤 (tarakou-whisky-sales) ==========

export type TarakouExternalOperation = '廠商入倉' | '銀河提貨' | '廠商客戶提貨' | '客人內用' | '客人外帶';

export interface TarakouExternalInventory {
  id: number;
  inventory_date: string;
  operation: TarakouExternalOperation;
  quantity: number;
  unit_price: number;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface TarakouShareholderPurchase {
  id: number;
  purchase_date: string;
  quantity: number;
  unit_price: number;
  is_tax_included: boolean;
  purchaser: string;
  is_settled: boolean;
  is_delivered: boolean;
  created_at: string;
  updated_at: string;
}

export interface TarakouMonthlySales {
  month: string;
  salesAmount: number;
}

export interface TarakouWhiskySalesData {
  startYear: number;
  endYear: number;
  monthlySales: TarakouMonthlySales[];
  externalInventory: TarakouExternalInventory[];
  shareholderPurchases: TarakouShareholderPurchase[];
  currentStockQty: number;
}

// ========== 月營收表 (financial-statements?type=monthlyRevenue) ==========

export type MonthlyRevenueRowKey =
  | 'revenue' | 'discount' | 'drinksActualCost' | 'diningActualCost' | 'cigarActualCost'
  | 'expense' | 'subtotal';

export interface MonthlyRevenueTableRow {
  key: MonthlyRevenueRowKey;
  label: string;
  monthlyAmounts: Record<string, number>;
  total: number;
}

export interface MonthlyRevenueTable {
  months: string[];
  rows: MonthlyRevenueTableRow[];
}

// 財務報表數字點擊後的流水帳來源明細（/api/financial-statements/ledger-details）
export interface FinancialStatementLedgerRow {
  entry_id: number;
  entry_date: string;
  item_group: string;
  subject_name: string;
  account_name: string;
  gl_account_id: number | null;
  vendor_name: string;
  invoice_no: string;
  description: string;
  raw_amount: number;
  report_amount: number;
}

export interface FinancialStatementLedgerDetails {
  statement: string;
  section: string;
  month: string;
  account: string;
  total: number;
  count: number;
  rows: FinancialStatementLedgerRow[];
}

// ========== 401報表 (tax-401-reports) ==========

export interface Tax401Report {
  report_id: number;
  period_label: string;
  period_start_date: string;
  input_amount: number;
  output_amount: number;
  tax_amount: number;
  remark: string | null;
}

export interface Tax401AiScanResult {
  period_label: string;
  period_start_date: string;
  output_amount: number;
  input_amount: number;
  tax_amount: number;
  remark: string | null;
  raw: Record<string, unknown>;
  filename: string;
}

// ========== 外帳財務 (off-book-finance) ==========

export interface OffBookInvoice {
  invoice_id: number;
  invoice_name: string;
  amount: number;
  invoice_date: string;
}

export type FinancialPlanTaskStatus = '未開始' | '進行中' | '已完成' | '延遲';

export interface FinancialPlanTask {
  task_id: number;
  period_label: string | null;
  task_content: string | null;
  status: FinancialPlanTaskStatus;
  owner_employee_id: number | null;
  owner_employee_name: string | null;
  planned_complete_date: string;
  actual_complete_date: string | null;
  estimated_amount: number | null;
  actual_amount: number | null;
  remark: string | null;
  sort_order: number;
}

// --- LINE 推播（/line-push） ---

/** 送給 LINE 的訊息物件（後端 normalizeMessages 同一份格式） */
export type LinePushMessage =
  | { type: 'text'; text: string }
  | { type: 'image'; originalContentUrl: string; previewImageUrl: string }
  | { type: 'video'; originalContentUrl: string; previewImageUrl: string }
  | { type: 'flex'; altText: string; contents: Record<string, any> };

export interface LinePushTagAudience {
  id: number;
  name: string;
  color: MemberTagColor;
  memberCount: number; // 貼了這個標籤的會員數
  reachableMembers: { memberUuid: string; name: string }[]; // 其中已連結 LINE、仍是好友的會員
}

export interface LinePushAdmin {
  adminId: number;
  name: string;
  email: string;
  roleNames: string[];
  memberUuid: string | null;
  memberName: string | null;
  lineLinked: boolean;
  lineDisplayName: string | null;
  lineIsFollowing: boolean | null;
}

export interface LinePushOverview {
  currentAdminId: number | null;
  tags: LinePushTagAudience[];
  admins: LinePushAdmin[];
  lineMembers: { memberUuid: string; name: string; lineDisplayName: string | null }[];
}

export interface LinePushQuota {
  type: string; // none：沒有上限；limited：有上限
  limit: number | null;
  used: number;
}

export interface LinePushTestStatus {
  testId: number;
  sentBy: string | null;
  sentAt: string;
  expiresAt: string;
}

export interface LinePushTestResult {
  testId: number;
  sentAt: string;
  contentHash: string;
  successCount: number;
  results: { adminId: number; name: string; ok: boolean; error: string | null }[];
}

export interface LinePushSendResult {
  pushId: number;
  status: 'sent' | 'partial' | 'failed';
  recipientCount: number;
  successCount: number;
  failedCount: number;
}

export interface LinePushHistory {
  pushes: {
    pushId: number;
    messages: LinePushMessage[];
    tagNames: string[];
    recipientCount: number;
    successCount: number;
    failedCount: number;
    status: 'sending' | 'sent' | 'partial' | 'failed';
    error: string | null;
    sentBy: string | null;
    createdAt: string;
  }[];
  tests: {
    testId: number;
    contentHash: string;
    successCount: number;
    error: string | null;
    sentBy: string | null;
    sentAt: string;
    adminNames: string[];
  }[];
}

/** 進貨明細 AI 自動對應商品：一組（同廠商＋類型＋品名）的建議 */
export interface ShipmentAiLinkSuggestion {
  key: string;
  vendorId: number | null;
  vendorName: string | null;
  productType: 'wine' | 'ingredient';
  itemName: string;
  normalizedName: string;
  itemCount: number;
  unit: string | null;
  lastUnitPrice: number | null;
  firstDate: string;
  lastDate: string;
  productId: number | null;
  productName: string | null;
  productVendorName: string | null;
  confidence: 'high' | 'medium' | 'low' | null;
  reason: string;
  error?: string;
}

export interface ShipmentAiLinkSuggestResult {
  suggestions: ShipmentAiLinkSuggestion[];
  nextBatch: number | null;
  totalBatches: number;
  totalGroups: number;
  totalItems: number;
}

export interface ShipmentAiLinkApplyInput {
  vendorId: number | null;
  productType: 'wine' | 'ingredient';
  normalizedName: string;
  productId: number;
}
