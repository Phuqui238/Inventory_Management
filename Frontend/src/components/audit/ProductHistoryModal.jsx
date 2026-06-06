import React, { useState, useEffect } from 'react';
import { getProductHistory } from '../../api/auditApi';

const ProductHistoryModal = ({ isOpen, onClose, auditItems }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterBySku, setFilterBySku] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchHistory();
    }
  }, [isOpen]);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getProductHistory();
      console.log('Toàn bộ dữ liệu từ API:', data);
      // Chỉ hiển thị lịch sử Audit
      const auditHistory = data.filter(item => 
        item.type === 'AUDIT' || item.type === 'AUDIT_DRAFT'
      );
      console.log('Dữ liệu Audit sau khi filter:', auditHistory);
      setHistory(auditHistory || []);
    } catch (err) {
      console.error('Lỗi khi lấy lịch sử:', err);
      setError('Không thể tải lịch sử sản phẩm. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  // Filter history by product SKU
  const filteredHistory = filterBySku 
    ? history.filter(item => item.sku === filterBySku)
    : history;

  // Get unique SKUs from audit items
  const skus = [...new Set(auditItems.map(item => item.sku))];

  const getTypeLabel = (type) => {
    const labels = {
      'IN': 'Nhập hàng',
      'OUT': 'Xuất hàng',
      'ADJUST': 'Điều chỉnh',
      'AUDIT': 'Kiểm kê',
      'AUDIT_DRAFT': 'Nháp kiểm kê',
      'TRANSFER_IN': 'Nhập chuyển',
      'TRANSFER_OUT': 'Xuất chuyển'
    };
    return labels[type] || type;
  };

  const getTypeBadgeColor = (type) => {
    const colors = {
      'IN': 'bg-blue-50 text-blue-700',
      'OUT': 'bg-orange-50 text-orange-700',
      'ADJUST': 'bg-purple-50 text-purple-700',
      'AUDIT': 'bg-green-50 text-green-700',
      'AUDIT_DRAFT': 'bg-yellow-50 text-yellow-700',
      'TRANSFER_IN': 'bg-cyan-50 text-cyan-700',
      'TRANSFER_OUT': 'bg-rose-50 text-rose-700'
    };
    return colors[type] || 'bg-slate-50 text-slate-700';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6 flex justify-between items-center z-10">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center space-x-2">
              <span className="material-symbols-outlined">history</span>
              <span>Lịch sử kiểm kê</span>
            </h2>
            <p className="text-blue-100 text-sm mt-1">Xem lịch sử tất cả những phiên kiểm kê sản phẩm</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-blue-500 p-2 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Filter Section */}
          <div className="sticky top-0 bg-slate-50 border-b border-slate-200 px-8 py-4">
            <label className="block text-sm font-bold text-slate-700 mb-2">Lọc theo sản phẩm:</label>
            <select
              value={filterBySku}
              onChange={(e) => setFilterBySku(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="">-- Tất cả sản phẩm --</option>
              {skus.map(sku => (
                <option key={sku} value={sku}>{sku}</option>
              ))}
            </select>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin">
                <span className="material-symbols-outlined text-4xl text-blue-500">loading</span>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="m-8 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center space-x-2">
              <span className="material-symbols-outlined">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* History Table */}
          {!loading && !error && (
            <>
              {filteredHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-8">
                  <span className="material-symbols-outlined text-5xl text-slate-300 mb-4">inbox</span>
                  <p className="text-slate-500 text-center">
                    {filterBySku 
                      ? `Sản phẩm này chưa được kiểm kê`
                      : 'Chưa có phiên kiểm kê nào được thực hiện'}
                  </p>
                </div>
              ) : (
                <div className="px-8 py-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50">
                          <th className="px-4 py-3 text-left font-bold text-slate-700 text-xs uppercase">SKU</th>
                          <th className="px-4 py-3 text-left font-bold text-slate-700 text-xs uppercase">Tên sản phẩm</th>
                          <th className="px-4 py-3 text-left font-bold text-slate-700 text-xs uppercase">Loại giao dịch</th>
                          <th className="px-4 py-3 text-center font-bold text-slate-700 text-xs uppercase">Số lượng</th>
                          <th className="px-4 py-3 text-left font-bold text-slate-700 text-xs uppercase">Tham chiếu</th>
                          <th className="px-4 py-3 text-left font-bold text-slate-700 text-xs uppercase">Ghi chú</th>
                          <th className="px-4 py-3 text-left font-bold text-slate-700 text-xs uppercase">Thời gian</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredHistory.map((item, idx) => (
                          <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                            <td className="px-4 py-3">
                              <span className="font-mono font-bold text-blue-600">{item.sku}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-semibold text-slate-800">{item.product_name}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${getTypeBadgeColor(item.type)}`}>
                                {getTypeLabel(item.type)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`font-bold ${
                                item.quantity > 0 ? 'text-green-600' : 
                                item.quantity < 0 ? 'text-red-600' : 
                                'text-slate-500'
                              }`}>
                                {item.quantity > 0 ? `+${item.quantity}` : item.quantity}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-slate-600">{item.reference || '-'}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-slate-600 italic">{item.note || '-'}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-slate-500 text-xs">{formatDate(item.created_at)}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 text-xs text-slate-500 text-right">
                    Tổng cộng: <span className="font-bold text-slate-700">{filteredHistory.length}</span> giao dịch
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-8 py-4 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Đóng
          </button>
          <button
            onClick={fetchHistory}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-1"
          >
            <span className="material-symbols-outlined text-sm">refresh</span>
            <span>Làm mới</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductHistoryModal;
