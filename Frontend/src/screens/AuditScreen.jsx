import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import AuditScanner from '../components/audit/AuditScanner';
import AuditTable from '../components/audit/AuditTable';
import AuditFooter from '../components/audit/AuditFooter';
import { getProducts, completeAudit, saveAuditDraft } from '../api/auditApi';
import { AuthContext } from '../contexts/AuthContext';
import { useWarehouse } from '../contexts/WarehouseContext';

/* ─── Toast ─────────────────────────────────────────────── */
const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  const styles = {
    success: 'bg-green-600 text-white',
    error:   'bg-red-600   text-white',
    info:    'bg-[#1E56A0] text-white',
  };
  return (
    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl animate-in slide-in-from-top-2 duration-300 ${styles[toast.type] || styles.info}`}>
      <span className="material-symbols-outlined text-[20px]">
        {toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'info'}
      </span>
      <span className="font-semibold text-sm">{toast.message}</span>
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
        <span className="material-symbols-outlined text-[16px]">close</span>
      </button>
    </div>
  );
};

/* ─── Summary modal sau hoàn tất ─────────────────────────── */
const CompletionModal = ({ summary, onClose }) => {
  if (!summary) return null;
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 animate-in fade-in zoom-in-95 duration-200 text-center">
        {/* Icon thành công */}
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
          <span className="material-symbols-outlined text-4xl text-green-600">task_alt</span>
        </div>
        <h2 className="text-xl font-black text-slate-800 mb-1">Kiểm kê hoàn tất!</h2>
        <p className="text-slate-400 text-sm mb-6">Tồn kho đã được cập nhật theo số liệu thực tế</p>

        {/* Thống kê */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 rounded-xl p-4">
            <p className="text-2xl font-black text-[#1E56A0]">{summary.totalScanned}</p>
            <p className="text-[11px] text-slate-500 font-bold uppercase mt-1">Đã quét</p>
          </div>
          <div className={`rounded-xl p-4 ${summary.discrepancies > 0 ? 'bg-orange-50' : 'bg-green-50'}`}>
            <p className={`text-2xl font-black ${summary.discrepancies > 0 ? 'text-orange-500' : 'text-green-600'}`}>
              {summary.discrepancies}
            </p>
            <p className="text-[11px] text-slate-500 font-bold uppercase mt-1">Chênh lệch</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="text-2xl font-black text-slate-700">{summary.reference}</p>
            <p className="text-[11px] text-slate-500 font-bold uppercase mt-1">Mã phiên</p>
          </div>
        </div>

        {/* Danh sách sản phẩm lệch nếu có */}
        {summary.discrepancyItems?.length > 0 && (
          <div className="bg-orange-50 rounded-xl p-4 mb-6 text-left max-h-40 overflow-y-auto">
            <p className="text-xs font-bold text-orange-700 uppercase mb-2">Sản phẩm có chênh lệch:</p>
            {summary.discrepancyItems.map((item, i) => (
              <div key={i} className="flex justify-between items-center text-xs py-1 border-b border-orange-100 last:border-0">
                <span className="font-mono font-bold text-slate-700">{item.sku}</span>
                <span className="text-slate-600 flex-1 px-2 truncate">{item.name}</span>
                <span className={`font-black ${item.diff > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {item.diff > 0 ? `+${item.diff}` : item.diff}
                </span>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full py-3 bg-[#1E56A0] text-white font-bold rounded-xl hover:bg-blue-800 transition-colors active:scale-95"
        >
          Bắt đầu phiên mới
        </button>
      </div>
    </div>
  );
};

/* ─── Main Screen ─────────────────────────────────────────── */
const AuditScreen = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { currentWarehouse } = useWarehouse();
  const warehouseId = currentWarehouse?.db_id;
  const [auditItems, setAuditItems] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [lastScannedItem, setLastScannedItem] = useState(null);
  const [toast, setToast] = useState(null);
  const [completionSummary, setCompletionSummary] = useState(null);
  const toastTimer = React.useRef(null);

  const showToast = (message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  const fetchTotalProducts = async () => {
    try {
      const products = await getProducts(warehouseId);
      setTotalProducts(products.length);
    } catch (err) {
      console.error('Lỗi khi lấy danh sách sản phẩm:', err);
    }
  };

  useEffect(() => {
    fetchTotalProducts();
    return () => clearTimeout(toastTimer.current);
  }, [warehouseId]);

  // Reset phiên khi đổi kho
  useEffect(() => {
    const handler = () => {
      setAuditItems([]);
      setLastScannedItem(null);
      fetchTotalProducts();
    };
    window.addEventListener('warehouse:changed', handler);
    return () => window.removeEventListener('warehouse:changed', handler);
  }, [warehouseId]);

  const discrepancies = auditItems.filter(item => item.diff !== 0).length;

  const handleAddItem = (newItem) => {
    const existingIndex = auditItems.findIndex(item => item.id === newItem.id);
    if (existingIndex !== -1) {
      showToast(`"${newItem.name}" đã có trong danh sách`, 'info');
      return;
    }
    setAuditItems(prev => [...prev, newItem]);
    setLastScannedItem(newItem);
  };

  const handleUpdateItem = (index, updatedItem) => {
    setAuditItems(prev => {
      const next = [...prev];
      next[index] = updatedItem;
      return next;
    });
  };

  const handleRemoveItem = (index) => {
    const removed = auditItems[index];
    setAuditItems(prev => prev.filter((_, i) => i !== index));
    showToast(`Đã xóa "${removed?.name}" khỏi danh sách`, 'info');
  };

  const handleSaveDraft = async () => {
    if (!user) {
      showToast('Bạn phải đăng nhập để lưu', 'error');
      navigate('/login');
      return;
    }
    setIsLoading(true);
    try {
      const auditData = {
        items: auditItems.map(item => ({
          product_id: item.id,
          quantity: item.actual,
          note: item.note,
        })),
        user_id: user.id,
        warehouse_id: warehouseId,
      };
      await saveAuditDraft(auditData);
      showToast(`Đã lưu nháp ${auditItems.length} sản phẩm`, 'success');
    } catch (err) {
      console.error('Lỗi khi lưu bản nháp:', err);
      showToast('Lỗi khi lưu bản nháp. Vui lòng thử lại.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteAudit = async () => {
    if (!user) {
      showToast('Bạn phải đăng nhập để hoàn tất', 'error');
      navigate('/login');
      return;
    }
    setIsLoading(true);
    const reference = `AUDIT_${Date.now()}`;
    try {
      const auditData = {
        items: auditItems.map(item => ({
          product_id: item.id,
          quantity: item.actual,
          note: item.note,
          diff: item.diff,
        })),
        user_id: user.id,
        total_discrepancies: discrepancies,
        reference,
        warehouse_id: warehouseId,
      };
      await completeAudit(auditData);

      // Hiện summary modal với kết quả
      setCompletionSummary({
        totalScanned: auditItems.length,
        discrepancies,
        reference: `#${String(Date.now()).slice(-5)}`,
        discrepancyItems: auditItems
          .filter(item => item.diff !== 0)
          .map(item => ({ sku: item.sku, name: item.name, diff: item.diff })),
      });
    } catch (err) {
      console.error('Lỗi khi hoàn tất kiểm kê:', err);
      showToast('Lỗi khi hoàn tất kiểm kê. Vui lòng thử lại.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseCompletion = () => {
    setCompletionSummary(null);
    setAuditItems([]);
    setLastScannedItem(null);
    showToast('Phiên kiểm kê mới đã sẵn sàng', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] animate-in fade-in duration-500 pb-32">
      {/* Toast */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Summary Modal */}
      <CompletionModal summary={completionSummary} onClose={handleCloseCompletion} />

      {/* Breadcrumb */}
      <div className="px-8 pt-6 flex items-center text-slate-500 text-sm mb-4">
        <span className="material-symbols-outlined text-sm mr-1">location_on</span>
        <span>{currentWarehouse?.name || 'Kho hàng'}</span>
        <span className="mx-2">/</span>
        <span className="font-bold text-[#1E56A0]">Phiên Kiểm Kê</span>
      </div>

      <main className="px-8">
        <AuditScanner
          auditItems={auditItems}
          onAddItem={handleAddItem}
          totalProducts={totalProducts}
          discrepancies={discrepancies}
          lastScannedItem={lastScannedItem}
          warehouseId={warehouseId}
        />
        <AuditTable
          auditItems={auditItems}
          onUpdateItem={handleUpdateItem}
          onRemoveItem={handleRemoveItem}
          isLoading={isLoading}
        />
      </main>

      <AuditFooter
        auditItems={auditItems}
        currentCount={auditItems.length}
        totalProducts={totalProducts}
        onSaveDraft={handleSaveDraft}
        onCompleteAudit={handleCompleteAudit}
        isLoading={isLoading}
      />
    </div>
  );
};

export default AuditScreen;
