import { ChangeDetectionStrategy, Component, computed, inject, signal, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { DataService } from '../../services/data.service';
import { ApiService } from '../../services/api.service';
import {
  Vendor,
  ShipmentItem,
  PurchaseOrderAiScanFile,
  PurchaseOrderAiImportResult,
  PurchaseOrderAiPendingRow,
  WineCost,
  Ingredient,
  ShipmentAiLinkSuggestion,
} from '../../models/financial.model';

@Component({
  selector: 'app-purchase-orders',
  templateUrl: './purchase-orders.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PurchaseOrdersComponent {
  private dataService = inject(DataService);
  private apiService = inject(ApiService);

  /** 編輯進貨單項目的模態框狀態 */
  isEditModalOpen = signal(false);
  
  /** 當前編輯的進貨單項目 */
  editingShipmentItem = signal<ShipmentItem | null>(null);

  /** 「對應商品」下拉選單資料來源（酒水成本／餐飲食材，供進貨單品項連結用） */
  allWineCostsForLink = signal<WineCost[]>([]);
  allIngredientsForLink = signal<Ingredient[]>([]);
  productLinkSaving = signal(false);
  productLinkError = signal<string | null>(null);

  // ========== 新的進貨單API資料狀態 ==========
  /** 從API獲取的進貨單項目資料 */
  shipmentItems = signal<ShipmentItem[]>([]);

  /**
   * 進貨單廠商篩選選項（動態）
   * 依目前已載入的 API 進貨單資料彙整（去重、排序）。
   */
  shipmentVendors = computed(() => {
    const items = this.shipmentItems();
    const byId = new Map<string, string>();

    for (const item of items) {
      const id = item.vendorId === null || item.vendorId === undefined ? '' : String(item.vendorId);
      const name = String(item.vendorName || '').trim();
      if (!id || !name) continue;
      if (!byId.has(id)) {
        byId.set(id, name);
      }
    }

    return Array.from(byId.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
  });
  
  /** 進貨單項目加載狀態 */
  isLoadingShipments = signal(false);
  
  /** 進貨單項目錯誤訊息 */
  shipmentError = signal<string | null>(null);

  /** AI 掃描/匯入進貨單模態框狀態 */
  isAiImportModalOpen = signal(false);
  isScanningAiFiles = signal(false);
  isAiImporting = signal(false);
  aiImportError = signal<string | null>(null);
  aiScanFiles = signal<PurchaseOrderAiScanFile[]>([]);
  aiImportResult = signal<PurchaseOrderAiImportResult | null>(null);
  /** 分批呼叫 AI 匯入的進度（{done, total}），null 表示目前沒有在跑。 */
  aiImportProgress = signal<{ done: number; total: number } | null>(null);

  aiImportSuccessRows = computed(() => this.aiImportResult()?.rows.filter(row => row.success) ?? []);
  aiImportFailedRows = computed(() => this.aiImportResult()?.rows.filter(row => !row.success) ?? []);

  /** 掃描時偵測到疑似重複（日期+金額皆相同）、或廠商比對不到、暫緩匯入、待使用者確認的項目 */
  aiImportPendingRows = computed(() => this.aiImportResult()?.pending ?? []);
  pendingSelection = signal<Set<string>>(new Set());
  isConfirmingPendingImport = signal(false);
  confirmPendingError = signal<string | null>(null);

  /** 「待確認」畫面用的廠商下拉選單選項——一律走真實 API，跟 dataService.getVendors() 的假資料分開 */
  pendingVendorOptions = signal<Vendor[]>([]);
  isPendingVendorQuickAddOpen = signal(false);
  pendingVendorQuickAddFileId = signal<string | null>(null);
  pendingVendorQuickAddName = signal('');
  pendingVendorQuickAddCategory = signal('');
  pendingVendorQuickAddError = signal<string | null>(null);
  pendingVendorQuickAddSaving = signal(false);
  pendingVendorCategoryOptions = computed(() => [...new Set(this.pendingVendorOptions().map(v => v.category).filter((c): c is string => !!c))].sort());

  // ========== 進貨單篩選條件 ==========
  /** 進貨單搜尋文字 */
  poSearchTerm = signal('');
  
  /** 廠商篩選 */
  selectedPOVendor = signal('');
  
  /** 進貨單起始日期篩選 - 預設為當月1號 */
  private today = new Date();
  private firstDayOfMonth = new Date(this.today.getFullYear(), this.today.getMonth(), 1);
  poStartDate = signal(this.formatDateToISO(this.firstDayOfMonth));
  
  /** 進貨單結束日期篩選 - 預設為今天 */
  poEndDate = signal(this.formatDateToISO(this.today));

  // ========== 進貨單顯示頁籤 ==========
  currentTab = signal<'api' | 'analysis'>('api');

  /** 分頁狀態 */
  shipmentPage = signal(1); // 當前頁碼
  readonly pageSize = 20; // 每頁顯示 20 筆

  /** 取得分頁後的進貨單資料 */
  pagedShipments = computed(() => {
    const all = this.filteredShipments();
    const start = (this.shipmentPage() - 1) * this.pageSize;
    return all.slice(start, start + this.pageSize);
  });

  /** 取得總頁數 */
  shipmentTotalPages = computed(() => {
    const total = this.filteredShipments().length;
    return Math.max(1, Math.ceil(total / this.pageSize));
  });

  /** 切換頁碼 */
  setShipmentPage(page: number) {
    if (page < 1 || page > this.shipmentTotalPages()) return;
    this.shipmentPage.set(page);
  }

  /**
   * 切換頁籤
   */
  setTab(tab: 'api' | 'analysis'): void {
    this.currentTab.set(tab);
  }

  /**
   * 過濾後的進貨單（API資料）
   * 根據搜尋條件、廠商、日期範圍過濾API資料
   */
  filteredShipments = computed(() => {
    const term = this.poSearchTerm().toLowerCase();
    const vendorId = this.selectedPOVendor();
    const startDate = this.poStartDate();
    const endDate = this.poEndDate();
    let items = this.shipmentItems();

    if (vendorId) {
      items = items.filter(item => item.vendorId.toString() === vendorId);
    }

    if (startDate) {
      items = items.filter(item => item.issueDate >= startDate);
    }

    if (endDate) {
      items = items.filter(item => item.issueDate <= endDate);
    }

    if (term) {
      items = items.filter(item =>
        (item.documentNo?.toLowerCase().includes(term) ?? false) ||
        item.itemName.toLowerCase().includes(term) ||
        item.vendorName.toLowerCase().includes(term)
      );
    }

    return items;
  });

  /**
   * API進貨單統計
   * 計算API進貨單資料的統計資訊（總金額、項目數等）
   * 確保使用數字運算，避免字串拼接
   */
  shipmentStats = computed(() => {
    const items = this.filteredShipments();
    const totalAmount = items.reduce((sum, item) => sum + Number(item.lineAmount || 0), 0);
    
    // 計算每個廠商的進貨總金額
    const vendorAmounts: Record<string, number> = {};
    items.forEach(item => {
      const vendorName = item.vendorName;
      vendorAmounts[vendorName] = (vendorAmounts[vendorName] || 0) + Number(item.lineAmount || 0);
    });
    
    return {
      // 使用 Number() 強制轉換為數字，避免字串相加
      totalAmount: totalAmount,
      totalItems: items.length,
      vendorAmounts: vendorAmounts, // 按廠商分類的金額
    };
  });

  /**
   * 圓餅圖資料計算
   */
  pieChartData = computed(() => {
    const stats = this.shipmentStats();
    const vendors = Object.keys(stats.vendorAmounts).sort();
    const totalAmount = stats.totalAmount;
    
    return vendors.map(vendor => ({
      name: vendor,
      amount: stats.vendorAmounts[vendor],
      percentage: totalAmount > 0 ? (stats.vendorAmounts[vendor] / totalAmount) * 100 : 0,
    }));
  });

  /**
   * 懸停的圓餅圖切片
   */
  hoveredVendor = signal<string | null>(null);

  /**
   * 廠商金額清單（用於模板顯示）
   */
  vendorAmountEntries = computed(() => {
    const stats = this.shipmentStats();
    return Object.entries(stats.vendorAmounts)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  });

  constructor() {
    this.loadShipments();
    this.loadProductLinkOptions();
  }

  /**
   * 從API載入進貨單資料（資料庫）
   * 調用 /api/shipment-items 端點獲取進貨單項目資料
   */
  async loadShipments(): Promise<void> {
    this.isLoadingShipments.set(true);
    this.shipmentError.set(null);

    try {
      // 構建查詢選項
      const options: any = {
        limit: 1000,
        offset: 0,
      };

      // 如果有設定日期範圍，則添加到查詢中
      if (this.poStartDate()) {
        options.startDate = this.poStartDate();
      }
      if (this.poEndDate()) {
        options.endDate = this.poEndDate();
      }

      // 調用API
      const response = await this.apiService.getShipmentItems(options);

      if (response.success && response.data) {
        this.shipmentItems.set(response.data);
      } else {
        this.shipmentError.set(response.error || '無法獲取進貨單資料');
      }
    } catch (error) {
      console.error('Error loading shipments:', error);
      this.shipmentError.set('載入進貨單資料失敗，請稍後重試');
    } finally {
      this.isLoadingShipments.set(false);
    }
  }

  /**
   * 套用進貨單篩選
   * 根據設定的篩選條件（日期範圍）重新載入API資料
   */
  async applyShipmentFilter(): Promise<void> {
    await this.loadShipments();
    this.shipmentPage.set(1); // 篩選後回到第 1 頁
  }

  /**
   * 重設進貨單篩選條件
   */
  resetPOFilters(): void {
    this.poSearchTerm.set('');
    this.selectedPOVendor.set('');
    this.poStartDate.set('');
    this.poEndDate.set('');
  }

  async openAiImportModal(): Promise<void> {
    this.isAiImportModalOpen.set(true);
    this.aiImportError.set(null);
    this.aiImportResult.set(null);
    this.pendingSelection.set(new Set());
    this.confirmPendingError.set(null);
    await Promise.all([this.scanAiImportFiles(), this.loadPendingVendorOptions()]);
  }

  /** 「待確認」畫面的廠商下拉選單資料，來自真實 API（不是 dataService 的假資料）。 */
  async loadPendingVendorOptions(): Promise<void> {
    try {
      const response = await this.apiService.getVendors();
      if (response.success && response.data) {
        this.pendingVendorOptions.set(response.data);
      }
    } catch (error) {
      console.error('Error loading vendors for pending confirmation:', error);
    }
  }

  vendorIdOf(vendor: Vendor): number | null {
    return vendor.vendor_id !== undefined && vendor.vendor_id !== null ? Number(vendor.vendor_id) : null;
  }

  /** 待確認列各自選的廠商類別篩選（key: fileId，'' = 全部類別） */
  pendingVendorCategoryFilter = signal<Record<string, string>>({});

  setPendingVendorCategory(fileId: string, category: string): void {
    this.pendingVendorCategoryFilter.update(m => ({ ...m, [fileId]: category }));
  }

  /** 依類別分組的廠商（下拉用 optgroup 顯示）；有選類別就只列該類別 */
  pendingVendorGroups(fileId: string): { category: string; vendors: Vendor[] }[] {
    const filter = this.pendingVendorCategoryFilter()[fileId] || '';
    const groups = new Map<string, Vendor[]>();
    for (const v of this.pendingVendorOptions()) {
      const cat = v.category || '未分類';
      if (filter && cat !== filter) continue;
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(v);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => (a === '未分類' ? 1 : b === '未分類' ? -1 : a.localeCompare(b, 'zh-Hant')))
      .map(([category, vendors]) => ({
        category,
        vendors: vendors.sort((x, y) => (x.vendor_name || x.name || '').localeCompare(y.vendor_name || y.name || '', 'zh-Hant')),
      }));
  }

  /** 篩選用的類別清單（含「未分類」），附每類廠商數 */
  pendingVendorCategoryCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const v of this.pendingVendorOptions()) {
      const cat = v.category || '未分類';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return [...counts.entries()]
      .sort(([a], [b]) => (a === '未分類' ? 1 : b === '未分類' ? -1 : a.localeCompare(b, 'zh-Hant')))
      .map(([category, count]) => ({ category, count }));
  });

  /** 待確認列的廠商下拉選單目前應該顯示的 value：真實廠商 id、`'__raw__'`（明確選擇不指定）、或 `null`（尚未選擇）。 */
  pendingVendorSelectValue(row: PurchaseOrderAiPendingRow): number | '__raw__' | null {
    if (row.vendorId !== null) return row.vendorId;
    if (row.vendorDecided) return '__raw__';
    return null;
  }

  /** 待確認列的廠商是否還沒決定——沒決定前不能勾選匯入，避免又拿 OCR 原始文字誤建新資料夾。 */
  pendingVendorUndecided(row: PurchaseOrderAiPendingRow): boolean {
    return row.vendorId === null && !row.vendorDecided;
  }

  onPendingVendorSelectChange(row: PurchaseOrderAiPendingRow, value: number | '__raw__' | null): void {
    if (value === '__raw__') {
      this.applyPendingRowVendor(row.fileId, { vendorId: null, vendorName: row.aiVendorName || row.vendorName, vendorTaxId: '', decided: true });
      return;
    }
    if (value === null) {
      this.applyPendingRowVendor(row.fileId, { vendorId: null, vendorName: row.aiVendorName || row.vendorName, vendorTaxId: '', decided: false });
      return;
    }
    const vendor = this.pendingVendorOptions().find(v => this.vendorIdOf(v) === value);
    if (!vendor) return;
    this.applyPendingRowVendor(row.fileId, {
      vendorId: this.vendorIdOf(vendor),
      vendorName: vendor.vendor_name || vendor.name || row.vendorName,
      vendorTaxId: vendor.tax_id || vendor.taxId || '',
      decided: true,
    });
  }

  private applyPendingRowVendor(
    fileId: string,
    picked: { vendorId: number | null; vendorName: string; vendorTaxId: string; decided: boolean }
  ): void {
    const current = this.aiImportResult();
    if (!current) return;
    const nextPending = (current.pending ?? []).map(row => row.fileId === fileId
      ? { ...row, vendorId: picked.vendorId, vendorName: picked.vendorName, vendorTaxId: picked.vendorTaxId, vendorDecided: picked.decided }
      : row);
    this.aiImportResult.set({ ...current, pending: nextPending });

    // 廠商還沒決定（或改回未決定）就不該留在勾選清單裡
    if (!picked.decided && picked.vendorId === null) {
      const next = new Set(this.pendingSelection());
      next.delete(fileId);
      this.pendingSelection.set(next);
    }
  }

  openPendingVendorQuickAdd(row: PurchaseOrderAiPendingRow): void {
    this.pendingVendorQuickAddFileId.set(row.fileId);
    this.pendingVendorQuickAddName.set(row.aiVendorName || row.vendorName || '');
    this.pendingVendorQuickAddCategory.set('');
    this.pendingVendorQuickAddError.set(null);
    this.isPendingVendorQuickAddOpen.set(true);
  }

  closePendingVendorQuickAdd(): void {
    this.isPendingVendorQuickAddOpen.set(false);
  }

  async submitPendingVendorQuickAdd(): Promise<void> {
    const name = this.pendingVendorQuickAddName().trim();
    const category = this.pendingVendorQuickAddCategory().trim();
    const fileId = this.pendingVendorQuickAddFileId();
    if (!name || !category || !fileId) {
      this.pendingVendorQuickAddError.set('請輸入廠商名稱與類別');
      return;
    }

    this.pendingVendorQuickAddSaving.set(true);
    this.pendingVendorQuickAddError.set(null);

    try {
      const response = await this.apiService.createVendor({ vendor_name: name, category });
      if (!response.success || !response.data) {
        this.pendingVendorQuickAddError.set(response.error || '新增廠商失敗');
        return;
      }

      await this.loadPendingVendorOptions();
      this.applyPendingRowVendor(fileId, {
        vendorId: this.vendorIdOf(response.data),
        vendorName: response.data.vendor_name || name,
        vendorTaxId: response.data.tax_id || '',
        decided: true,
      });
      this.isPendingVendorQuickAddOpen.set(false);
    } catch (error) {
      console.error('Error creating vendor from pending confirmation:', error);
      this.pendingVendorQuickAddError.set('新增廠商失敗，請稍後再試');
    } finally {
      this.pendingVendorQuickAddSaving.set(false);
    }
  }

  closeAiImportModal(): void {
    this.isAiImportModalOpen.set(false);
    this.aiImportError.set(null);
    this.aiImportResult.set(null);
    this.aiScanFiles.set([]);
    this.pendingSelection.set(new Set());
    this.confirmPendingError.set(null);
    this.isPendingVendorQuickAddOpen.set(false);
  }

  async scanAiImportFiles(): Promise<void> {
    this.isScanningAiFiles.set(true);
    this.aiImportError.set(null);

    try {
      const response = await this.apiService.getPurchaseOrderAiScanFiles();
      if (response.success && response.data) {
        this.aiScanFiles.set(response.data.files ?? []);
      } else {
        this.aiImportError.set(response.error || '掃描待匯入進貨單失敗');
        this.aiScanFiles.set([]);
      }
    } catch (error) {
      console.error('Error scanning AI import files:', error);
      this.aiImportError.set(this.extractApiErrorMessage(error, '掃描待匯入進貨單失敗，請稍後重試'));
      this.aiScanFiles.set([]);
    } finally {
      this.isScanningAiFiles.set(false);
    }
  }

  /**
   * 每批處理的檔案數（需跟後端 MAX_FILES_PER_REQUEST 一致）。
   *
   * 2026-09-01：待掃描資料夾積壓較多檔案（曾發生 25 份）時，一次全部丟給
   * 後端會逐一下載+呼叫 Gemini OCR，單一請求跑太久會被平台閘道逾時中斷，
   * 瀏覽器端只看到 `status 0` 的網路錯誤，看不出真正原因。改成固定小批次
   * 呼叫、迴圈跑到全部處理完，不管積壓多少份都不會讓單一請求跑超過逾時。
   *
   * 2026-10-20 改成 1：Gemini 免費方案每分鐘 5 次，後端每次呼叫會間隔 12 秒，
   * 遇到 503 還會等一下重試；5 份一批可能超過 Cloudflare 的 100 秒回應上限。
   */
  private static readonly AI_IMPORT_BATCH_SIZE = 1;

  async runAiImport(): Promise<void> {
    if (this.isAiImporting()) return;

    const fileIds = this.aiScanFiles().map(f => f.id);
    if (fileIds.length === 0) return;

    this.isAiImporting.set(true);
    this.aiImportError.set(null);
    this.aiImportResult.set(null);
    this.aiImportProgress.set({ done: 0, total: fileIds.length });

    const mergedRows: PurchaseOrderAiImportResult['rows'] = [];
    const mergedPending: PurchaseOrderAiPendingRow[] = [];
    let errorMessage: string | null = null;

    // 每批各自 try/catch：就算某一批途中失敗（例如仍然逾時），前面幾批已經
    // 成功匯入/待確認的結果也不會被丟掉，畫面照樣看得到、資料庫也不會漏記。
    for (let i = 0; i < fileIds.length; i += PurchaseOrdersComponent.AI_IMPORT_BATCH_SIZE) {
      const batch = fileIds.slice(i, i + PurchaseOrdersComponent.AI_IMPORT_BATCH_SIZE);
      try {
        const response = await this.apiService.importPurchaseOrdersByAi(batch);

        if (!response.success || !response.data) {
          errorMessage = response.error || 'AI 匯入進貨單失敗';
          break;
        }

        mergedRows.push(...response.data.rows);
        mergedPending.push(...(response.data.pending ?? []));
        this.aiImportProgress.set({ done: mergedRows.length + mergedPending.length, total: fileIds.length });

        if (response.data.quotaExhausted) {
          // 剩下的檔案不再送出（一定會失敗），列出來讓使用者知道還沒處理，檔案仍在待掃描資料夾
          const handled = new Set([...mergedRows, ...mergedPending].map(row => row.fileId));
          const quotaReason = response.data.rows.find(row => !row.success)?.reason || 'Gemini 每日額度已用完';
          for (const file of this.aiScanFiles()) {
            if (fileIds.includes(file.id) && !handled.has(file.id)) {
              mergedRows.push({ fileId: file.id, fileName: file.name, success: false, reason: `未處理：${quotaReason}` });
            }
          }
          break;
        }
      } catch (error) {
        console.error('Error importing purchase orders by AI:', error);
        errorMessage = this.extractApiErrorMessage(error, 'AI 匯入進貨單失敗，請稍後重試');
        break;
      }
    }

    const merged: PurchaseOrderAiImportResult = {
      total: mergedRows.length + mergedPending.length,
      successCount: mergedRows.filter(row => row.success).length,
      failedCount: mergedRows.filter(row => !row.success).length,
      pendingCount: mergedPending.length,
      rows: mergedRows,
      pending: mergedPending,
    };
    this.aiImportResult.set(merged);
    // 疑似重複的項目預設全選，使用者可以自行取消勾選要略過的項目；
    // 廠商比對不到的項目掃描時一定還沒決定廠商，不能預先勾選（見 pendingVendorUndecided()）
    this.pendingSelection.set(new Set(
      mergedPending.filter(p => !this.pendingVendorUndecided(p)).map(p => p.fileId)
    ));

    if (errorMessage) {
      this.aiImportError.set(errorMessage);
    } else if (merged.failedCount > 0) {
      const firstFailed = merged.rows.find(row => !row.success);
      this.aiImportError.set(firstFailed?.reason || `共有 ${merged.failedCount} 筆匯入失敗`);
    }

    try {
      await this.loadShipments();
    } catch (error) {
      console.error('Error reloading shipments after AI import:', error);
    } finally {
      this.isAiImporting.set(false);
      this.aiImportProgress.set(null);
    }
  }

  isPendingSelected(fileId: string): boolean {
    return this.pendingSelection().has(fileId);
  }

  togglePendingSelection(fileId: string): void {
    const next = new Set(this.pendingSelection());
    if (next.has(fileId)) {
      next.delete(fileId);
    } else {
      next.add(fileId);
    }
    this.pendingSelection.set(next);
  }

  selectAllPending(): void {
    this.pendingSelection.set(new Set(
      this.aiImportPendingRows().filter(p => !this.pendingVendorUndecided(p)).map(p => p.fileId)
    ));
  }

  deselectAllPending(): void {
    this.pendingSelection.set(new Set());
  }

  /**
   * 匯入使用者勾選、確認不是重複記帳的項目。
   * 帶回掃描階段已經解析好的資料（不重新呼叫 Gemini OCR），成功匯入的項目
   * 會併入「成功」清單、從「疑似重複」清單移除；失敗的項目改併入「失敗」清單。
   */
  async confirmSelectedPendingImports(): Promise<void> {
    if (this.isConfirmingPendingImport()) return;

    const selectedIds = this.pendingSelection();
    // 保險起見再擋一次：廠商還沒決定的項目就算勾選狀態被前端邏輯以外的方式改到，也不該送出去匯入
    const itemsToConfirm = this.aiImportPendingRows().filter(p => selectedIds.has(p.fileId) && !this.pendingVendorUndecided(p));
    if (itemsToConfirm.length === 0) return;

    this.isConfirmingPendingImport.set(true);
    this.confirmPendingError.set(null);

    try {
      const response = await this.apiService.confirmPurchaseOrderAiImport(itemsToConfirm);
      if (response.success && response.data) {
        const confirmedFileIds = new Set(itemsToConfirm.map(p => p.fileId));
        const current = this.aiImportResult();
        if (current) {
          const remainingPending = (current.pending ?? []).filter(p => !confirmedFileIds.has(p.fileId));
          const newRows = [...current.rows, ...response.data.rows];
          this.aiImportResult.set({
            ...current,
            rows: newRows,
            successCount: newRows.filter(r => r.success).length,
            failedCount: newRows.filter(r => !r.success).length,
            pendingCount: remainingPending.length,
            pending: remainingPending,
          });
        }

        const nextSelection = new Set(this.pendingSelection());
        confirmedFileIds.forEach(id => nextSelection.delete(id));
        this.pendingSelection.set(nextSelection);

        const failed = response.data.rows.find(row => !row.success);
        if (failed) {
          this.confirmPendingError.set(failed.reason || `共有 ${response.data.failedCount} 筆確認匯入失敗`);
        }

        await this.loadShipments();
      } else {
        this.confirmPendingError.set(response.error || '確認匯入失敗');
      }
    } catch (error) {
      console.error('Error confirming pending AI import:', error);
      this.confirmPendingError.set(this.extractApiErrorMessage(error, '確認匯入失敗，請稍後重試'));
    } finally {
      this.isConfirmingPendingImport.set(false);
    }
  }

  private extractApiErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error;
      if (typeof body === 'string' && body.trim()) return body;
      if (body && typeof body === 'object' && typeof body.error === 'string' && body.error.trim()) {
        return body.error;
      }
      if (typeof error.message === 'string' && error.message.trim()) return error.message;
    }

    if (error && typeof error === 'object' && 'message' in error) {
      const msg = String((error as any).message || '').trim();
      if (msg) return msg;
    }

    return fallback;
  }

  /**
   * 載入「對應商品」下拉選單資料（酒水成本／餐飲食材）
   */
  async loadProductLinkOptions(): Promise<void> {
    try {
      this.allWineCostsForLink.set(await this.dataService.getWineCosts());
    } catch (error) {
      console.error('Error loading wine costs for shipment link:', error);
    }
    try {
      const response = await this.apiService.getIngredients();
      if (response.success && response.data) {
        this.allIngredientsForLink.set(response.data);
      }
    } catch (error) {
      console.error('Error loading ingredients for shipment link:', error);
    }
  }

  /** 「對應商品」的廠商篩選（值為 vendorKey()，空字串＝全部廠商） */
  linkVendorFilter = signal('');

  /** 商品的廠商識別：有 vendorId 用 id，舊資料只有文字就用名稱，都沒有歸到「未填廠商」 */
  private vendorKey(vendorId: number | null | undefined, vendorName: string | null | undefined): string {
    if (vendorId !== null && vendorId !== undefined && Number.isFinite(Number(vendorId))) return `id:${Number(vendorId)}`;
    const name = String(vendorName || '').trim();
    return name ? `name:${name}` : 'none';
  }

  /** 依「對應類型」回傳所有可選商品（含廠商資訊） */
  private allLinkProductsForType(type: 'wine' | 'ingredient' | null): { id: number; name: string; vendorKey: string; vendorName: string }[] {
    if (type === 'wine') {
      return this.allWineCostsForLink().map(w => ({
        id: Number(w.id), name: w.productName, vendorKey: this.vendorKey(w.vendorId, w.vendor), vendorName: String(w.vendor || '').trim(),
      }));
    }
    if (type === 'ingredient') {
      return this.allIngredientsForLink().map(i => ({
        id: Number(i.id), name: i.ingredientName, vendorKey: this.vendorKey(i.vendorId, i.vendor), vendorName: String(i.vendor || '').trim(),
      }));
    }
    return [];
  }

  /** 「廠商」下拉選單：只列出這個對應類型底下真的有商品的廠商 */
  linkVendorOptionsForType(type: 'wine' | 'ingredient' | null): { key: string; label: string; count: number }[] {
    const map = new Map<string, { key: string; label: string; count: number }>();
    for (const p of this.allLinkProductsForType(type)) {
      const existing = map.get(p.vendorKey);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.vendorKey, { key: p.vendorKey, label: p.vendorKey === 'none' ? '（未填廠商）' : p.vendorName, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.key === 'none') return 1;
      if (b.key === 'none') return -1;
      return a.label.localeCompare(b.label, 'zh-Hant');
    });
  }

  /** 依「對應類型」＋「廠商」回傳可選商品清單，供「商品」下拉選單使用 */
  productLinkOptionsForType(type: 'wine' | 'ingredient' | null): { id: number; name: string }[] {
    const vendorFilter = this.linkVendorFilter();
    const selectedId = this.editingShipmentItem()?.productId ?? null;
    return this.allLinkProductsForType(type)
      // 目前已選的商品就算不屬於篩選的廠商也保留，避免下拉選單顯示成「請選擇」而誤以為被清掉
      .filter(p => !vendorFilter || p.vendorKey === vendorFilter || p.id === selectedId)
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'))
      .map(p => ({ id: p.id, name: vendorFilter || !p.vendorName ? p.name : `${p.name}（${p.vendorName}）` }));
  }

  /** 預設篩選：已對應就選該商品的廠商；未對應就選這張進貨單的廠商（該類型底下有這家廠商的商品才選） */
  private defaultLinkVendorFilter(item: ShipmentItem): string {
    const products = this.allLinkProductsForType(item.productType);
    if (item.productId !== null) {
      const linked = products.find(p => p.id === Number(item.productId));
      if (linked) return linked.vendorKey;
    }
    const shipmentVendorKey = this.vendorKey(item.vendorId, item.vendorName);
    return products.some(p => p.vendorKey === shipmentVendorKey) ? shipmentVendorKey : '';
  }

  /** 切換「對應類型」時，先前選的商品不一定還存在於新類型清單裡，一併清空 */
  onShipmentProductTypeChange(newType: 'wine' | 'ingredient' | ''): void {
    const item = this.editingShipmentItem();
    if (!item) return;
    item.productType = newType === '' ? null : newType;
    item.productId = null;
    this.linkVendorFilter.set(this.defaultLinkVendorFilter(item));
  }

  /**
   * 打開進貨單項目編輯模態視窗
   * @param item 要編輯的進貨單項目
   */
  openShipmentEditModal(item: ShipmentItem): void {
    this.productLinkError.set(null);
    // 複製一份，避免使用者在對應區塊按了「取消」之後，list 裡的物件已經被 ngModel 直接改到
    this.editingShipmentItem.set({ ...item });
    this.linkVendorFilter.set(this.defaultLinkVendorFilter(item));
    this.isEditModalOpen.set(true);
  }

  /**
   * 關閉進貨單項目編輯模態視窗
   */
  closeShipmentEditModal(): void {
    this.isEditModalOpen.set(false);
    this.editingShipmentItem.set(null);
  }

  /**
   * 保存進貨單項目編輯
   */
  async saveShipmentEdit(): Promise<void> {
    const item = this.editingShipmentItem();
    if (!item) return;

    try {
      this.isLoadingShipments.set(true);
      
      // 調用 API 更新進貨單項目（productType/productId 一律帶上目前的值——
      // 三態欄位裡「帶值」跟「帶 null」都代表要覆蓋，只有完全不帶這個 key 才是
      // 不變更，這裡永遠知道目前完整狀態，所以直接送出即可）
      const response = await this.apiService.updateShipmentItem(item.shipment_id, {
        itemName: item.itemName,
        qty: item.qty || undefined,
        unitPrice: item.unitPrice || undefined,
        unit: item.unit || undefined,
        remark: item.remark || undefined,
        productType: item.productType,
        productId: item.productId,
      });

      if (response.success && response.data) {
        // 成功更新，直接更新前端 signal，無需重新加載整個列表
        const updatedItems = this.shipmentItems().map(si => 
          si.shipment_id === item.shipment_id ? response.data : si
        );
        this.shipmentItems.set(updatedItems);

        // 重置分頁到第一頁，以防更新後影響排序
        this.shipmentPage.set(1);

        // 關閉模態框
        this.closeShipmentEditModal();

        // 顯示成功訊息
        alert('進貨單項目已成功更新');
      } else {
        throw new Error(response.error || '更新失敗');
      }
    } catch (error) {
      console.error('Error saving shipment item:', error);
      alert('保存進貨單項目失敗：' + (error instanceof Error ? error.message : '未知錯誤'));
    } finally {
      this.isLoadingShipments.set(false);
    }
  }

  /**
   * 建立進貨單品項表單群組
   * @param name 品項名稱
   * @param qty 數量
   * @param price 單價
   * @returns 品項表單群組
   */
  /**
   * 格式化貨幣
   * 將數字轉換為台幣格式（NT$）
   * @param value 要格式化的數值
   * @returns 格式化後的貨幣字串
   */
  formatCurrency(value: number): string {
    if (value === null || value === undefined) return '';
    return value.toLocaleString('zh-TW', { style: 'currency', currency: 'TWD', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  /**
   * 格式化日期為 YYYY-MM-DD 格式
   * @param dateStr 日期字串
   * @returns 格式化後的日期字串 (YYYY-MM-DD)
   */
  formatDate(dateStr: string | null): string {
    if (!dateStr) return '';
    // 如果已經是 YYYY-MM-DD 格式，直接返回
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    // 將其他格式轉換為 YYYY-MM-DD
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '';
    return this.formatDateToISO(date);
  }

  /**
   * 將 Date 物件轉換為 YYYY-MM-DD 格式
   */
  private formatDateToISO(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * 計算圓餅圖顏色 - 根據索引選擇顏色
   */
  getPieColor(index: number, total: number): string {
    const colors = [
      '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899',
      '#14B8A6', '#F97316', '#6366F1', '#06B6D4', '#84CC16', '#D946EF'
    ];
    return colors[index % colors.length];
  }

  /**
   * 依廠商名稱取得圓餅圖顏色
   */
  getVendorColor(vendorName: string): string {
    const data = this.pieChartData();
    const index = data.findIndex(item => item.name === vendorName);
    if (index < 0) {
      return '#9CA3AF';
    }
    return this.getPieColor(index, data.length);
  }

  /**
   * 計算圓餅圖切片路徑 (SVG)
   */
  getPieSlicePath(index: number, data: Array<{percentage: number}>): string {
    const radius = 120;
    const centerX = 200;
    const centerY = 200;
    
    let startAngle = 0;
    for (let i = 0; i < index; i++) {
      startAngle += (data[i].percentage * 360) / 100;
    }
    
    const sliceAngle = (data[index].percentage * 360) / 100;
    const endAngle = startAngle + sliceAngle;
    
    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    
    const x1 = centerX + radius * Math.cos(startRad);
    const y1 = centerY + radius * Math.sin(startRad);
    const x2 = centerX + radius * Math.cos(endRad);
    const y2 = centerY + radius * Math.sin(endRad);
    
    const largeArc = sliceAngle > 180 ? 1 : 0;
    
    return `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  }

  // ========== AI 自動對應商品（2026-12-16） ==========
  isAiLinkModalOpen = signal(false);
  aiLinkRunning = signal(false);
  aiLinkStopRequested = false;
  aiLinkSuggestions = signal<ShipmentAiLinkSuggestion[]>([]);
  aiLinkSelected = signal<Set<string>>(new Set());
  aiLinkProgress = signal<{ done: number; total: number } | null>(null);
  aiLinkTotals = signal<{ groups: number; items: number } | null>(null);
  aiLinkError = signal<string | null>(null);
  aiLinkApplying = signal(false);
  aiLinkApplyResult = signal<string | null>(null);
  aiLinkFilter = signal<'all' | 'matched' | 'high' | 'medium' | 'low' | 'none'>('all');

  aiLinkStats = computed(() => {
    const list = this.aiLinkSuggestions();
    const count = (f: (s: ShipmentAiLinkSuggestion) => boolean) => list.filter(f).length;
    return {
      total: list.length,
      high: count(s => s.confidence === 'high'),
      medium: count(s => s.confidence === 'medium'),
      low: count(s => s.confidence === 'low'),
      none: count(s => s.productId === null),
      errors: count(s => !!s.error),
      selectedGroups: list.filter(s => this.aiLinkSelected().has(s.key)).length,
      selectedItems: list.filter(s => this.aiLinkSelected().has(s.key)).reduce((a, s) => a + s.itemCount, 0),
    };
  });

  aiLinkVisible = computed(() => {
    const f = this.aiLinkFilter();
    const list = this.aiLinkSuggestions();
    if (f === 'all') return list;
    if (f === 'matched') return list.filter(s => s.productId !== null);
    if (f === 'none') return list.filter(s => s.productId === null);
    return list.filter(s => s.confidence === f);
  });

  openAiLinkModal(): void {
    this.isAiLinkModalOpen.set(true);
  }

  closeAiLinkModal(): void {
    if (this.aiLinkRunning() || this.aiLinkApplying()) return;
    this.isAiLinkModalOpen.set(false);
  }

  stopAiLink(): void {
    this.aiLinkStopRequested = true;
  }

  async startAiLink(): Promise<void> {
    this.aiLinkRunning.set(true);
    this.aiLinkStopRequested = false;
    this.aiLinkSuggestions.set([]);
    this.aiLinkSelected.set(new Set());
    this.aiLinkError.set(null);
    this.aiLinkApplyResult.set(null);
    this.aiLinkProgress.set(null);
    let batch: number | null = 0;
    try {
      while (batch !== null && !this.aiLinkStopRequested) {
        const response = await this.apiService.suggestShipmentProductLinks(batch);
        if (!response.success || !response.data) {
          this.aiLinkError.set(response.error || 'AI 建議失敗');
          break;
        }
        const data = response.data;
        this.aiLinkTotals.set({ groups: data.totalGroups, items: data.totalItems });
        this.aiLinkSuggestions.update(list => [...list, ...data.suggestions]);
        this.aiLinkSelected.update(set => {
          const next = new Set(set);
          for (const s of data.suggestions) if (s.productId !== null && s.confidence === 'high') next.add(s.key);
          return next;
        });
        batch = data.nextBatch;
        this.aiLinkProgress.set({ done: batch ?? data.totalBatches, total: data.totalBatches });
      }
    } catch (error) {
      this.aiLinkError.set(this.httpErrorText(error, 'AI 建議失敗'));
    } finally {
      this.aiLinkRunning.set(false);
    }
  }

  toggleAiLinkRow(key: string, checked: boolean): void {
    this.aiLinkSelected.update(set => {
      const next = new Set(set);
      if (checked) next.add(key); else next.delete(key);
      return next;
    });
  }

  selectAiLinkVisible(checked: boolean): void {
    this.aiLinkSelected.update(set => {
      const next = new Set(set);
      for (const s of this.aiLinkVisible()) {
        if (s.productId === null) continue;
        if (checked) next.add(s.key); else next.delete(s.key);
      }
      return next;
    });
  }

  aiLinkConfidenceLabel(c: ShipmentAiLinkSuggestion['confidence']): string {
    return c === 'high' ? '高' : c === 'medium' ? '中' : c === 'low' ? '低' : '-';
  }

  async applyAiLinks(): Promise<void> {
    const chosen = this.aiLinkSuggestions().filter(s => s.productId !== null && this.aiLinkSelected().has(s.key));
    if (chosen.length === 0) return;
    const items = chosen.reduce((a, s) => a + s.itemCount, 0);
    if (!confirm(`將把 ${chosen.length} 組品名（共 ${items} 筆進貨明細）寫上商品對應，確定套用？`)) return;
    this.aiLinkApplying.set(true);
    this.aiLinkError.set(null);
    try {
      let groups = 0;
      let updated = 0;
      for (let i = 0; i < chosen.length; i += 200) {
        const part = chosen.slice(i, i + 200).map(s => ({
          vendorId: s.vendorId, productType: s.productType, normalizedName: s.normalizedName, productId: s.productId as number,
        }));
        const response = await this.apiService.applyShipmentProductLinks(part);
        if (!response.success || !response.data) {
          throw new Error(response.error || '套用失敗');
        }
        groups += response.data.appliedGroups;
        updated += response.data.updatedItems;
      }
      const appliedKeys = new Set(chosen.map(s => s.key));
      this.aiLinkSuggestions.update(list => list.filter(s => !appliedKeys.has(s.key)));
      this.aiLinkSelected.set(new Set());
      this.aiLinkApplyResult.set(`已套用 ${groups} 組、更新 ${updated} 筆進貨明細`);
      await this.loadShipments();
    } catch (error) {
      this.aiLinkError.set(this.httpErrorText(error, '套用失敗'));
    } finally {
      this.aiLinkApplying.set(false);
    }
  }

  downloadAiLinkCsv(): void {
    const header = ['廠商', '類型', '發票品名', '筆數', '單位', '最近單價', '最早日期', '最近日期', 'AI建議商品', '商品所屬廠商', '信心', '理由', '已勾選'];
    const esc = (v: unknown) => {
      const t = v === null || v === undefined ? '' : String(v);
      return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const rows = this.aiLinkSuggestions().map(s => [
      s.vendorName || '(無廠商)', s.productType === 'wine' ? '酒水' : '食材', s.itemName, s.itemCount, s.unit,
      s.lastUnitPrice, s.firstDate, s.lastDate, s.productName || '找不到', s.productVendorName,
      this.aiLinkConfidenceLabel(s.confidence), s.error ? `${s.reason}（${s.error}）` : s.reason,
      this.aiLinkSelected().has(s.key) ? '是' : '',
    ].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [header.join(','), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AI商品對應建議-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private httpErrorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) return error.error?.error || `${fallback}（HTTP ${error.status}）`;
    return error instanceof Error ? error.message : fallback;
  }
}
