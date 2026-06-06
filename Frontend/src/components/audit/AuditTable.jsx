import React, { useState, useRef, useEffect } from 'react';
import ProductHistoryModal from './ProductHistoryModal';

const FILTER_LABELS = {
  ALL:      { label: 'Tất cả',  color: 'text-slate-600' },
  POSITIVE: { label: 'Tăng (+)', color: 'text-green-600' },
  NEGATIVE: { label: 'Giảm (-)', color: 'text-red-600'   },
  ZERO:     { label: 'Khớp (0)', color: 'text-slate-400' },
};

const AuditTable = ({ auditItems, onUpdateItem, onRemoveItem, isLoading }) => {
  const [filterType, setFilterType] = useState('ALL');
  const [showFilter, setShowFilter] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const filterRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setShowFilter(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleActualChange = (index, newValue) => {
    const actual = parseInt(newValue) || 0;
    const item = auditItems[index];
    const diff = actual - item.system;
    
    onUpdateItem(index, {
      ...item,
      actual,
      diff,
    });
  };

  const handleNoteChange = (index, newNote) => {
    const item = auditItems[index];
    onUpdateItem(index, {
      ...item,
      note: newNote,
    });
  };

  const filteredItems = auditItems.filter(item => {
    if (filterType === 'POSITIVE') return item.diff > 0;
    if (filterType === 'NEGATIVE') return item.diff < 0;
    if (filterType === 'ZERO') return item.diff === 0;
    return true;
  });

  const exportToExcel = () => {
    const header = ['SKU', 'Tên sản phẩm', 'Tồn hệ thống', 'Thực tế', 'Chênh lệch', 'Ghi chú'];
    const data = auditItems.map(item => [
      item.sku,
      item.name,
      item.system,
      item.actual,
      item.diff,
      item.note || '',
    ]);

    const csv = [header, ...data]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_${new Date().getTime()}.csv`);
    link.click();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-50 flex justify-between items-center bg-white">
        <div className="flex items-center space-x-2">
          <h3 className="font-bold text-slate-800">Danh sách đối soát tồn kho</h3>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-bold">
            {filteredItems.length} / {auditItems.length}
          </span>
        </div>
        <div className="flex space-x-2">
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => setShowFilter(v => !v)}
              className={`flex items-center space-x-1 px-3 py-1.5 border rounded-lg text-xs font-bold transition-colors ${
                filterType !== 'ALL'
                  ? 'border-[#1E56A0] bg-blue-50 text-[#1E56A0]'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="material-symbols-outlined text-sm">filter_list</span>
              <span>Lọc{filterType !== 'ALL' ? `: ${FILTER_LABELS[filterType].label}` : ''}</span>
            </button>
            {showFilter && (
              <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl z-20 py-1 animate-in fade-in zoom-in-95 duration-100">
                {Object.entries(FILTER_LABELS).map(([key, { label, color }]) => (
                  <button
                    key={key}
                    onClick={() => { setFilterType(key); setShowFilter(false); }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 hover:bg-slate-50 text-sm transition-colors ${
                      filterType === key ? 'font-bold text-[#1E56A0] bg-blue-50' : `font-medium ${color}`
                    }`}
                  >
                    <span>{label}</span>
                    {filterType === key && <span className="material-symbols-outlined text-sm">check</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button 
            onClick={() => setShowHistoryModal(true)}
            disabled={isLoading}
            className="flex items-center space-x-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-sm">history</span>
            <span>Lịch sử</span>
          </button>
          <button
            onClick={exportToExcel}
            disabled={isLoading || auditItems.length === 0}
            className="flex items-center space-x-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-sm">download</span>
            <span>Xuất CSV</span>
          </button>
        </div>
      </div>
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase">
            <th className="px-6 py-3 w-20"></th>
            <th className="px-6 py-3">SKU</th>
            <th className="px-6 py-3">Tên sản phẩm</th>
            <th className="px-6 py-3 text-center">Tồn hệ thống</th>
            <th className="px-6 py-3 text-center">Thực tế</th>
            <th className="px-6 py-3 text-center">Chênh lệch</th>
            <th className="px-6 py-3">Ghi chú</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 text-sm">
          {filteredItems.length === 0 ? (
            <tr>
              <td colSpan="7" className="px-6 py-8 text-center text-slate-400">
                <span className="material-symbols-outlined text-4xl block mb-2 opacity-30">inbox</span>
                Chưa có mục kiểm kê. Hãy quét sản phẩm ở trên.
              </td>
            </tr>
          ) : (
            filteredItems.map((item, idx) => {
              const originalIdx = auditItems.indexOf(item);
              return (
                <tr key={originalIdx} className="hover:bg-blue-50/30 transition-colors">
                  <td className="px-6 py-4">
                    <button
                      onClick={() => onRemoveItem(originalIdx)}
                      className="text-red-500 hover:text-red-700 font-bold text-lg transition-colors"
                      title="Xóa dòng"
                    >
                      ×
                    </button>
                  </td>
                  <td className="px-6 py-4 font-mono font-bold text-[#1E56A0]">{item.sku}</td>
                  <td className="px-6 py-4 font-semibold text-slate-800">{item.name}</td>
                  <td className="px-6 py-4 text-center text-slate-500 bg-slate-50/30">{item.system}</td>
                  <td className="px-6 py-4 text-center">
                    <input 
                      className={`w-20 text-center py-1 border-2 rounded-lg font-bold outline-none transition-all ${
                        item.diff < 0 ? 'border-red-100 text-red-600 focus:border-red-500' : 
                        item.diff > 0 ? 'border-green-100 text-green-600 focus:border-green-500' : 
                        'border-transparent hover:border-slate-200 focus:border-[#1E56A0]'
                      }`}
                      value={item.actual}
                      onChange={(e) => handleActualChange(originalIdx, e.target.value)}
                      type="number"
                      disabled={isLoading}
                    />
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-1 rounded text-[10px] font-black ${
                      item.diff < 0 ? 'bg-red-50 text-red-600' : 
                      item.diff > 0 ? 'bg-green-50 text-green-600' : 
                      'bg-slate-100 text-slate-400'
                    }`}>
                      {item.diff > 0 ? `+${item.diff}` : item.diff}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <input 
                      className="w-full bg-transparent border-none focus:ring-0 text-xs italic text-slate-400 placeholder:text-slate-200" 
                      placeholder="Thêm ghi chú..." 
                      value={item.note || ''}
                      onChange={(e) => handleNoteChange(originalIdx, e.target.value)}
                      type="text"
                      disabled={isLoading}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* Product History Modal */}
      {showHistoryModal && (
        <ProductHistoryModal 
          isOpen={showHistoryModal}
          onClose={() => setShowHistoryModal(false)}
          auditItems={auditItems}
        />
      )}
    </div>
  );
};

export default AuditTable;