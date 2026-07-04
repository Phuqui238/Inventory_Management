import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import TransferTable from '../components/transfers/TransferTable';
import TransferDetailPanel from '../components/transfers/TransferDetailPanel';

const API = 'http://localhost:5000/api/transfers';

/* ─── Toast ──────────────────────────────────────────────── */
const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  const bg = { success: 'bg-green-600', error: 'bg-red-600', info: 'bg-[#1E56A0]' };
  return (
    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl text-white animate-in slide-in-from-top-2 duration-300 ${bg[toast.type] ?? bg.info}`}>
      <span className="material-symbols-outlined text-[18px]">
        {toast.type === 'error' ? 'error' : 'check_circle'}
      </span>
      <span className="font-semibold text-sm">{toast.message}</span>
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100">
        <span className="material-symbols-outlined text-[15px]">close</span>
      </button>
    </div>
  );
};

/* ─── Format helper ──────────────────────────────────────── */
const formatTransfer = (t) => ({
  id:         t.transfer_code,
  db_id:      t.id,
  date:       new Date(t.created_at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
  from:       t.from_warehouse_name || `Kho ${t.from_warehouse_id}`,
  to:         t.to_warehouse_name   || `Kho ${t.to_warehouse_id}`,
  itemsCount: t.total_items || 0,
  status:     t.status === 'IN_TRANSIT' ? 'In Transit'
            : t.status === 'PENDING'    ? 'Pending'
            : t.status === 'COMPLETED'  ? 'Completed'
            : 'Cancelled',
  progress:   t.status === 'IN_TRANSIT' ? 66
            : t.status === 'PENDING'    ? 33
            : t.status === 'COMPLETED'  ? 100 : 0,
  carrier: 'Internal Fleet',
  driver:  t.creator_name || 'System User',
  plate:   '---',
  skus: (t.items || []).map(i => ({
    name: i.product_name,
    sku:  i.sku,
    qty:  i.quantity,
  })),
});

/* ─── TransferScreen ─────────────────────────────────────── */
const TransferScreen = () => {
  const navigate = useNavigate();

  const [transfers, setTransfers]           = useState([]);
  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [statusLoading, setStatusLoading]   = useState(false);
  const [toast, setToast]                   = useState(null);
  const toastTimer                          = useRef(null);

  const showToast = (message, type = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const fetchTransfers = async () => {
    try {
      const res = await axios.get(API);
      const formatted = res.data.map(formatTransfer);
      setTransfers(formatted);
      // Cập nhật selectedTransfer nếu đang xem
      setSelectedTransfer(prev => {
        if (!prev) return formatted[0] ?? null;
        const updated = formatted.find(t => t.db_id === prev.db_id);
        return updated ?? formatted[0] ?? null;
      });
    } catch {
      // keep current state
    }
  };

  useEffect(() => {
    fetchTransfers();
  }, []);

  /* Cập nhật trạng thái từ detail panel */
  const handleStatusChange = async (dbId, newStatus) => {
    setStatusLoading(true);
    try {
      await axios.put(`${API}/${dbId}/status`, { status: newStatus });
      await fetchTransfers();
      const labels = {
        IN_TRANSIT: 'Bắt đầu điều chuyển! Tồn kho kho nguồn đã được trừ.',
        COMPLETED:  'Hoàn tất nhận hàng! Tồn kho kho đích đã được cộng.',
        CANCELLED:  'Đã hủy điều chuyển. Tồn kho đã được hoàn lại.',
      };
      showToast(labels[newStatus] || 'Cập nhật thành công', 'success');
      // Báo cho notification bell refresh ngay lập tức
      window.dispatchEvent(new CustomEvent('notifications:new'));
    } catch (err) {
      showToast(err.response?.data?.error || 'Lỗi cập nhật trạng thái', 'error');
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="px-6 py-4 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-slate-800">Quản lý Điều Chuyển</h2>
        <button
          onClick={() => navigate('/transfers/create')}
          className="bg-[#1E56A0] text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:bg-[#16427d] transition-all shadow-md active:scale-95"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          Tạo đơn mới
        </button>
      </div>

      <div className="flex-1 px-6 pb-6 flex gap-6 overflow-hidden">
        <TransferTable
          data={transfers}
          onSelect={setSelectedTransfer}
          activeId={selectedTransfer?.id}
        />
        <TransferDetailPanel
          data={selectedTransfer}
          onStatusChange={handleStatusChange}
          statusLoading={statusLoading}
        />
      </div>
    </>
  );
};

export default TransferScreen;
