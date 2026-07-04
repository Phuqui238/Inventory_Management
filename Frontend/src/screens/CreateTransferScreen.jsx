import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../contexts/AuthContext';
import TransferFormHeader from '../components/transfers/TransferFormHeader';
import TransferItemsTable from '../components/transfers/TransferItemsTable';

const API = 'http://localhost:5000/api';

/* ─── Toast ──────────────────────────────────────────────── */
const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  const bg = { success: 'bg-green-600', error: 'bg-red-600', info: 'bg-[#1E56A0]' };
  return (
    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl text-white animate-in slide-in-from-top-2 duration-300 ${bg[toast.type] ?? bg.info}`}>
      <span className="material-symbols-outlined text-[18px]">
        {toast.type === 'error' ? 'error' : toast.type === 'success' ? 'check_circle' : 'info'}
      </span>
      <span className="font-semibold text-sm">{toast.message}</span>
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100">
        <span className="material-symbols-outlined text-[15px]">close</span>
      </button>
    </div>
  );
};

/* ─── CreateTransferScreen ───────────────────────────────── */
const CreateTransferScreen = () => {
  const navigate  = useNavigate();
  const { user }  = useContext(AuthContext);

  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts]     = useState([]);
  const [loading, setLoading]       = useState(false);
  const [toast, setToast]           = useState(null);
  const toastTimer                  = useRef(null);

  const [formData, setFormData] = useState({
    from_warehouse_id: '',
    to_warehouse_id:   '',
    transfer_date:     new Date().toISOString().slice(0, 10),
    items:             [],
  });

  const showToast = (message, type = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    axios.get(`${API}/warehouses`).then(r => setWarehouses(r.data)).catch(() => {});
  }, []);

  /* Khi đổi kho nguồn: xóa items cũ + fetch sản phẩm của kho đó */
  const handleFromWarehouseChange = async (warehouseId) => {
    setFormData(prev => ({ ...prev, from_warehouse_id: warehouseId, items: [] }));
    setProducts([]);
    if (!warehouseId) return;
    try {
      const res = await axios.get(`${API}/products?warehouse_id=${warehouseId}`);
      setProducts(res.data);
    } catch {
      showToast('Không thể tải danh sách sản phẩm', 'error');
    }
  };

  const handleSubmit = async (isDraft = false) => {
    if (!formData.from_warehouse_id || !formData.to_warehouse_id) {
      showToast('Vui lòng chọn kho đi và kho đến.', 'error'); return;
    }
    if (formData.from_warehouse_id === formData.to_warehouse_id) {
      showToast('Kho đi và kho đến không được trùng nhau.', 'error'); return;
    }
    if (formData.items.length === 0) {
      showToast('Vui lòng chọn ít nhất một sản phẩm.', 'error'); return;
    }

    // Kiểm tra vượt tồn kho (chỉ khi bắt đầu điều chuyển, không phải nháp)
    if (!isDraft) {
      const overItems = formData.items.filter(i => i.quantity > (i.available ?? 0));
      if (overItems.length > 0) {
        showToast(
          `Vượt tồn kho: ${overItems.map(i => `${i.name} (có ${i.available}, cần ${i.quantity})`).join('; ')}`,
          'error'
        );
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        transfer_code:     'TRF-' + Date.now().toString().slice(-6),
        from_warehouse_id: formData.from_warehouse_id,
        to_warehouse_id:   formData.to_warehouse_id,
        created_by:        user?.id || 1,
        status:            isDraft ? 'PENDING' : 'IN_TRANSIT',
        notes:             'Điều chuyển ngày: ' + formData.transfer_date,
        items: formData.items.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
      };
      await axios.post(`${API}/transfers`, payload);
      showToast(isDraft ? 'Đã lưu bản nháp!' : 'Bắt đầu điều chuyển thành công! Tồn kho kho nguồn đã được cập nhật.', 'success');
      window.dispatchEvent(new CustomEvent('notifications:new'));
      setTimeout(() => navigate('/transfers'), 1500);
    } catch (err) {
      showToast(err.response?.data?.error || 'Có lỗi xảy ra khi tạo đơn điều chuyển.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const hasStockError = formData.items.some(i => i.quantity > (i.available ?? 0));

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Back */}
      <button
        onClick={() => navigate('/transfers')}
        className="flex items-center gap-1 text-slate-500 hover:text-[#1E56A0] transition-colors"
      >
        <span className="material-symbols-outlined text-lg">arrow_back</span>
        <span className="text-sm font-medium">Quay lại danh sách</span>
      </button>

      <TransferFormHeader
        formData={formData}
        setFormData={setFormData}
        warehouses={warehouses}
        onFromWarehouseChange={handleFromWarehouseChange}
      />

      <TransferItemsTable formData={formData} setFormData={setFormData} products={products} />

      {/* Actions */}
      <div className="flex items-center justify-between pt-2">
        <p className="flex items-center gap-1.5 text-slate-500 italic text-[13px]">
          <span className="material-symbols-outlined text-sm">info</span>
          Mã điều chuyển sẽ được hệ thống tạo tự động.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => handleSubmit(true)}
            disabled={loading}
            className="px-6 py-2.5 bg-white border border-slate-300 text-[#1E56A0] font-semibold rounded-lg hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50"
          >
            Lưu bản nháp
          </button>
          <button
            onClick={() => handleSubmit(false)}
            disabled={loading || hasStockError}
            className={`px-8 py-2.5 font-semibold rounded-lg transition-all shadow active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${
              hasStockError
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                : 'bg-[#1E56A0] text-white hover:bg-[#16427d] shadow-blue-200'
            }`}
          >
            {loading ? (
              <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span> Đang xử lý...</>
            ) : (
              <><span className="material-symbols-outlined text-[16px]">local_shipping</span> Bắt đầu điều chuyển</>
            )}
          </button>
        </div>
      </div>

      {/* Hints */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
        <div className="bg-blue-50/50 p-5 rounded-xl border border-blue-100 flex gap-4">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center shrink-0 text-blue-700">
            <span className="material-symbols-outlined">local_shipping</span>
          </div>
          <div>
            <h4 className="font-bold text-blue-900 mb-1">Thời gian vận chuyển dự kiến</h4>
            <p className="text-[13px] text-blue-800/70">Vận chuyển nội bộ giữa các kho khu vực thường mất từ 2–4 ngày làm việc.</p>
          </div>
        </div>
        <div className="bg-slate-100/50 p-5 rounded-xl border border-slate-200 flex gap-4">
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shrink-0 text-slate-600">
            <span className="material-symbols-outlined">inventory</span>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 mb-1">Giữ chỗ tồn kho</h4>
            <p className="text-[13px] text-slate-600">
              Lưu bản nháp không trừ tồn kho. Tồn kho chỉ bị trừ khi bấm <strong>"Bắt đầu điều chuyển"</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTransferScreen;
