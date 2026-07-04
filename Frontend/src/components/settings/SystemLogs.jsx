import React, { useState, useEffect, useCallback } from 'react';

const API = 'http://localhost:5000/api/system-logs';

/* ─── Type metadata ─────────────────────────────────────── */
const TYPE_META = {
  INBOUND:         { label: 'Nhập kho',       icon: 'vertical_align_bottom', bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  OUTBOUND:        { label: 'Xuất kho',        icon: 'vertical_align_top',    bg: 'bg-rose-100',    text: 'text-rose-700',    dot: 'bg-rose-500'    },
  ADJUST:          { label: 'Điều chỉnh',      icon: 'tune',                  bg: 'bg-amber-100',   text: 'text-amber-700',   dot: 'bg-amber-500'   },
  TRANSFER:        { label: 'Điều chuyển',     icon: 'swap_horiz',            bg: 'bg-blue-100',    text: 'text-blue-700',    dot: 'bg-blue-500'    },
  TRANSFER_ORDER:  { label: 'Đơn vận chuyển',  icon: 'local_shipping',        bg: 'bg-indigo-100',  text: 'text-indigo-700',  dot: 'bg-indigo-500'  },
  AUDIT:           { label: 'Kiểm kê',         icon: 'fact_check',            bg: 'bg-purple-100',  text: 'text-purple-700',  dot: 'bg-purple-500'  },
  LOW_STOCK:       { label: 'Sắp hết hàng',    icon: 'warning',               bg: 'bg-orange-100',  text: 'text-orange-700',  dot: 'bg-orange-500'  },
  PRODUCT_CREATED: { label: 'Sản phẩm mới',    icon: 'add_box',               bg: 'bg-teal-100',    text: 'text-teal-700',    dot: 'bg-teal-500'    },
  SYSTEM:          { label: 'Hệ thống',        icon: 'settings',              bg: 'bg-slate-100',   text: 'text-slate-600',   dot: 'bg-slate-400'   },
};

const getMeta = (type) => TYPE_META[type] || TYPE_META.SYSTEM;

const TYPE_FILTERS = [
  { id: 'all',            label: 'Tất cả'        },
  { id: 'INBOUND',        label: 'Nhập kho'      },
  { id: 'OUTBOUND',       label: 'Xuất kho'      },
  { id: 'ADJUST',         label: 'Điều chỉnh'   },
  { id: 'TRANSFER_ORDER', label: 'Đơn vận chuyển'},
  { id: 'TRANSFER',       label: 'Điều chuyển'  },
  { id: 'AUDIT',          label: 'Kiểm kê'      },
  { id: 'LOW_STOCK',      label: 'Cảnh báo'     },
];

/* ─── Helpers ───────────────────────────────────────────── */
const fmtDate = (d) => new Date(d).toLocaleString('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});

const today = () => new Date().toISOString().split('T')[0];
const daysAgo = (n) => {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
};

/* ─── Skeleton row ──────────────────────────────────────── */
const SkeletonRow = () => (
  <tr className="border-b border-slate-50 animate-pulse">
    {[1,2,3,4,5,6].map(i => (
      <td key={i} className="px-4 py-3">
        <div className="h-3 bg-slate-100 rounded w-full" />
      </td>
    ))}
  </tr>
);

/* ─── SystemLogs ────────────────────────────────────────── */
const SystemLogs = () => {
  const [logs, setLogs]         = useState([]);
  const [stats, setStats]       = useState({});
  const [total, setTotal]       = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [filters, setFilters] = useState({
    type:   'all',
    from:   daysAgo(30),
    to:     today(),
    search: '',
    page:   1,
    limit:  50,
  });

  const [searchInput, setSearchInput] = useState('');

  /* ─── Fetch ─── */
  const fetchLogs = useCallback(async (f = filters, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const params = new URLSearchParams({
        type:  f.type,
        from:  f.from,
        to:    f.to,
        page:  f.page,
        limit: f.limit,
        ...(f.search ? { search: f.search } : {}),
      });
      const res  = await fetch(`${API}?${params}`);
      const data = await res.json();
      setLogs(data.logs || []);
      setStats(data.stats || {});
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchLogs(filters); }, [filters]);

  const setFilter = (key, value) => setFilters(prev => ({ ...prev, [key]: value, page: 1 }));

  /* ─── Search (debounce 400ms) ─── */
  useEffect(() => {
    const timer = setTimeout(() => setFilter('search', searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  /* ─── Export CSV ─── */
  const exportCSV = () => {
    const cols = ['Thời gian', 'Loại', 'Hành động', 'Mô tả', 'Kho', 'Người thực hiện', 'Mã tham chiếu'];
    const rows = logs.map(l => [
      fmtDate(l.created_at),
      getMeta(l.action_type).label,
      l.action_label,
      l.description,
      l.warehouse_name || '',
      l.actor_name || 'Hệ thống',
      l.ref || '',
    ]);
    const csv = [cols, ...rows].map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `nhat-ky-he-thong-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalAll = Object.values(stats).reduce((s, v) => s + v, 0);

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-manrope">Nhật ký hệ thống</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            Theo dõi toàn bộ hoạt động: nhập/xuất, điều chuyển, kiểm kê, cảnh báo
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => fetchLogs(filters, true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            <span className={`material-symbols-outlined text-[16px] ${refreshing ? 'animate-spin' : ''}`}>refresh</span>
            {refreshing ? 'Đang tải...' : 'Làm mới'}
          </button>
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#1E56A0] text-white rounded-lg text-sm font-semibold hover:bg-blue-800 transition-colors active:scale-95 shadow-sm shadow-blue-200"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            Xuất CSV
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { key: null,      label: 'Tổng hoạt động', count: totalAll,              icon: 'monitoring',           bg: 'bg-slate-50',    text: 'text-slate-700' },
          { key: 'INBOUND', label: 'Nhập kho',        count: stats.INBOUND  || 0,  icon: 'vertical_align_bottom', bg: 'bg-emerald-50',  text: 'text-emerald-700' },
          { key: 'OUTBOUND',label: 'Xuất kho',         count: stats.OUTBOUND || 0,  icon: 'vertical_align_top',   bg: 'bg-rose-50',     text: 'text-rose-700' },
          { key: 'TRANSFER',label: 'Điều chuyển',      count: (stats.TRANSFER || 0) + (stats.TRANSFER_ORDER || 0), icon: 'swap_horiz', bg: 'bg-blue-50', text: 'text-blue-700' },
          { key: 'AUDIT',   label: 'Kiểm kê',          count: stats.AUDIT    || 0,  icon: 'fact_check',           bg: 'bg-purple-50',   text: 'text-purple-700' },
          { key: 'LOW_STOCK',label: 'Cảnh báo',        count: stats.LOW_STOCK|| 0,  icon: 'warning',              bg: 'bg-orange-50',   text: 'text-orange-700' },
        ].map(s => (
          <button
            key={s.label}
            onClick={() => s.key && setFilter('type', filters.type === s.key ? 'all' : s.key)}
            className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
              s.key && filters.type === s.key
                ? 'border-[#1E56A0] ring-1 ring-blue-200 bg-blue-50'
                : `${s.bg} border-transparent hover:border-slate-200`
            }`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-white/70`}>
              <span className={`material-symbols-outlined text-[18px] ${s.text}`}>{s.icon}</span>
            </div>
            <div>
              <p className="text-lg font-black text-slate-900 leading-none">{s.count.toLocaleString('vi-VN')}</p>
              <p className={`text-[10px] font-semibold ${s.text} mt-0.5`}>{s.label}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm space-y-3">
        {/* Type chips */}
        <div className="flex flex-wrap gap-2">
          {TYPE_FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setFilter('type', f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                filters.type === f.id
                  ? 'bg-[#1E56A0] text-white border-[#1E56A0]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#1E56A0] hover:text-[#1E56A0]'
              }`}
            >
              {f.label}
              {f.id !== 'all' && stats[f.id] !== undefined && (
                <span className="ml-1.5 opacity-70">({stats[f.id] || 0})</span>
              )}
            </button>
          ))}
        </div>

        {/* Date + Search */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
            <span className="material-symbols-outlined text-[15px]">calendar_today</span>
            Từ
          </div>
          <input
            type="date"
            value={filters.from}
            onChange={e => setFilter('from', e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:border-[#1E56A0] focus:ring-1 focus:ring-blue-100 outline-none"
          />
          <span className="text-xs text-slate-400 font-semibold">—</span>
          <input
            type="date"
            value={filters.to}
            onChange={e => setFilter('to', e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:border-[#1E56A0] focus:ring-1 focus:ring-blue-100 outline-none"
          />
          {/* Quick ranges */}
          {[
            { label: 'Hôm nay',    from: today(),      to: today()      },
            { label: '7 ngày',     from: daysAgo(7),   to: today()      },
            { label: '30 ngày',    from: daysAgo(30),  to: today()      },
          ].map(r => (
            <button
              key={r.label}
              onClick={() => setFilters(p => ({ ...p, from: r.from, to: r.to, page: 1 }))}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                filters.from === r.from && filters.to === r.to
                  ? 'bg-blue-50 border-[#1E56A0] text-[#1E56A0]'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              {r.label}
            </button>
          ))}

          <div className="relative ml-auto">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">search</span>
            <input
              type="text"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Tìm theo mô tả, mã, kho..."
              className="pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-sm w-56 focus:border-[#1E56A0] focus:ring-1 focus:ring-blue-100 outline-none"
            />
            {searchInput && (
              <button
                onClick={() => { setSearchInput(''); setFilter('search', ''); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Log table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Table header info */}
        <div className="px-5 py-3 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            {loading ? 'Đang tải...' : `${total.toLocaleString('vi-VN')} mục`}
            {filters.search && <span className="ml-1 font-normal text-[#1E56A0]">· lọc: "{filters.search}"</span>}
          </p>
          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Dữ liệu thực từ DB
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Thời gian</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Loại</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mô tả</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Kho</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Người TH</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Mã tham chiếu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => <SkeletonRow key={i} />)
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <span className="material-symbols-outlined text-4xl opacity-20">search_off</span>
                      <p className="text-sm font-medium">Không có dữ liệu phù hợp</p>
                      <p className="text-xs">Thử thay đổi bộ lọc hoặc khoảng thời gian</p>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const meta = getMeta(log.action_type);
                  return (
                    <tr key={log.log_id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Timestamp */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-xs font-mono text-slate-600">
                          {new Date(log.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {new Date(log.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </p>
                      </td>

                      {/* Type badge */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold ${meta.bg} ${meta.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${meta.dot}`} />
                          {meta.label}
                        </span>
                      </td>

                      {/* Description */}
                      <td className="px-4 py-3 max-w-xs">
                        <div className="flex items-start gap-2">
                          <span className={`material-symbols-outlined text-[15px] flex-shrink-0 mt-0.5 ${meta.text}`}>{meta.icon}</span>
                          <div>
                            <p className="text-xs font-semibold text-slate-700 leading-snug">{log.action_label}</p>
                            <p className="text-[11px] text-slate-500 leading-snug line-clamp-2 mt-0.5">{log.description}</p>
                          </div>
                        </div>
                      </td>

                      {/* Warehouse */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {log.warehouse_name ? (
                          <span className="flex items-center gap-1 text-xs text-slate-600">
                            <span className="material-symbols-outlined text-[13px] text-slate-400">warehouse</span>
                            {log.warehouse_name}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>

                      {/* Actor */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`text-xs font-medium ${log.actor_name ? 'text-slate-700' : 'text-slate-400 italic'}`}>
                          {log.actor_name || 'Hệ thống'}
                        </span>
                      </td>

                      {/* Reference */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {log.ref ? (
                          <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            {log.ref}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-50 flex items-center justify-between bg-slate-50/30">
            <p className="text-xs text-slate-500">
              Trang {filters.page} / {totalPages} · {total.toLocaleString('vi-VN')} mục
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setFilter('page', 1)}
                disabled={filters.page === 1}
                className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">first_page</span>
              </button>
              <button
                onClick={() => setFilter('page', filters.page - 1)}
                disabled={filters.page === 1}
                className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">chevron_left</span>
              </button>

              {/* Page numbers */}
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let p;
                if (totalPages <= 5) {
                  p = i + 1;
                } else if (filters.page <= 3) {
                  p = i + 1;
                } else if (filters.page >= totalPages - 2) {
                  p = totalPages - 4 + i;
                } else {
                  p = filters.page - 2 + i;
                }
                return (
                  <button
                    key={p}
                    onClick={() => setFilter('page', p)}
                    className={`w-8 h-8 rounded border text-xs font-bold transition-all ${
                      p === filters.page
                        ? 'bg-[#1E56A0] text-white border-[#1E56A0]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                onClick={() => setFilter('page', filters.page + 1)}
                disabled={filters.page === totalPages}
                className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
              <button
                onClick={() => setFilter('page', totalPages)}
                disabled={filters.page === totalPages}
                className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">last_page</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer info */}
      <div className="flex items-center gap-2 text-xs text-slate-400 pb-2">
        <span className="material-symbols-outlined text-[14px]">info</span>
        Nhật ký tổng hợp từ: giao dịch nhập/xuất · phiếu điều chuyển · kiểm kê · cảnh báo tồn kho · sản phẩm mới
      </div>
    </div>
  );
};

export default SystemLogs;
