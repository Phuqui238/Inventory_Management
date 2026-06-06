import React from 'react';

const REPORT_TYPES = [
  { value: 'inventory_value', label: 'Giá trị tồn kho',       icon: 'payments' },
  { value: 'low_stock',       label: 'Cảnh báo sắp hết hàng', icon: 'warning'  },
];

const QUICK_RANGES = [
  { label: 'Hôm nay',    days: 0  },
  { label: '7 ngày',     days: 7  },
  { label: '30 ngày',    days: 30 },
  { label: 'Tháng này',  days: -1 },
];

const ReportFilters = ({ filters, setFilters, warehouses = [], onApply, onExportCSV, onPrint, loading }) => {

  const set = (k, v) => setFilters(f => ({ ...f, [k]: v }));

  const applyQuickRange = (days) => {
    const today = new Date();
    const end   = today.toISOString().split('T')[0];
    let start;
    if (days === -1) {
      start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    } else if (days === 0) {
      start = end;
    } else {
      const d = new Date(today);
      d.setDate(d.getDate() - days);
      start = d.toISOString().split('T')[0];
    }
    setFilters(f => ({ ...f, start, end }));
  };

  return (
    <section className="bg-white rounded-xl shadow-sm border border-slate-100 p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px] text-[#1E56A0]">analytics</span>
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Báo cáo kho hàng</h2>
            <p className="text-xs text-slate-400">Phân tích dữ liệu xuất nhập tồn theo thời gian</p>
          </div>
        </div>
        {/* Export / Print */}
        <div className="flex gap-2">
          <button
            onClick={onExportCSV}
            disabled={loading}
            className="flex items-center gap-2 bg-[#107c41] hover:bg-[#0e6b38] disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">table_view</span>
            Xuất CSV
          </button>
          <button
            onClick={onPrint}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-50 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            In
          </button>
        </div>
      </div>

      {/* Report type tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {REPORT_TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => set('reportType', t.value)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
              filters.reportType === t.value
                ? 'bg-[#1E56A0] text-white border-[#1E56A0] shadow-md shadow-blue-100'
                : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span className="material-symbols-outlined text-[17px]">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Kho hàng */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Kho hàng</label>
          <select
            value={filters.warehouseId}
            onChange={e => set('warehouseId', e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0] cursor-pointer"
          >
            <option value="">Tất cả kho</option>
            {warehouses.map(w => (
              <option key={w.db_id} value={w.db_id}>{w.name}</option>
            ))}
          </select>
        </div>

        {/* Từ ngày */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Từ ngày</label>
          <input
            type="date"
            value={filters.start}
            onChange={e => set('start', e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0]"
          />
        </div>

        {/* Đến ngày */}
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Đến ngày</label>
          <input
            type="date"
            value={filters.end}
            onChange={e => set('end', e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0]"
          />
        </div>
      </div>

      {/* Quick range + Apply */}
      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Nhanh:</span>
          {QUICK_RANGES.map(r => (
            <button
              key={r.label}
              onClick={() => applyQuickRange(r.days)}
              className="px-3 py-1 text-xs font-bold rounded-lg border border-slate-200 text-slate-500 hover:bg-blue-50 hover:border-[#1E56A0] hover:text-[#1E56A0] transition-all"
            >
              {r.label}
            </button>
          ))}
        </div>
        <button
          onClick={onApply}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2 bg-[#1E56A0] text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition-all active:scale-95 shadow-md shadow-blue-100 disabled:opacity-60"
        >
          {loading
            ? <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span> Đang tải...</>
            : <><span className="material-symbols-outlined text-[16px]">refresh</span> Cập nhật</>}
        </button>
      </div>
    </section>
  );
};

export default ReportFilters;
