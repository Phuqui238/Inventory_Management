import React, { useState } from 'react';

const fmt    = (n) => Number(n ?? 0).toLocaleString('vi-VN');
const fmtVND = (n) => `${fmt(n)} ₫`;

/* ─── Skeleton row ─────────────────────────────────────── */
const SkeletonRow = ({ cols }) => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="h-4 bg-slate-100 rounded animate-pulse" />
      </td>
    ))}
  </tr>
);

/* ─── Table: Xuất - Nhập - Tồn ─────────────────────────── */
const InOutStockTable = ({ data }) => (
  <table className="w-full text-left text-sm">
    <thead className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide sticky top-0">
      <tr>
        <th className="px-4 py-3">SKU</th>
        <th className="px-4 py-3">Tên sản phẩm</th>
        <th className="px-4 py-3 text-right">Tồn đầu kỳ</th>
        <th className="px-4 py-3 text-right">Nhập trong kỳ</th>
        <th className="px-4 py-3 text-right">Xuất trong kỳ</th>
        <th className="px-4 py-3 text-right">Tồn cuối kỳ</th>
        <th className="px-4 py-3 text-right">Giá trị tồn</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-slate-50">
      {data.map((r, i) => (
        <tr key={i} className="hover:bg-blue-50/20 transition-colors">
          <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.sku}</td>
          <td className="px-4 py-3 font-semibold text-slate-800 max-w-[220px] truncate">{r.name}</td>
          <td className="px-4 py-3 text-right text-slate-600">{fmt(r.open_stock)}</td>
          <td className="px-4 py-3 text-right">
            <span className={`font-bold ${r.total_in > 0 ? 'text-green-600' : 'text-slate-400'}`}>
              {r.total_in > 0 ? `+${fmt(r.total_in)}` : '—'}
            </span>
          </td>
          <td className="px-4 py-3 text-right">
            <span className={`font-bold ${r.total_out > 0 ? 'text-red-500' : 'text-slate-400'}`}>
              {r.total_out > 0 ? `-${fmt(r.total_out)}` : '—'}
            </span>
          </td>
          <td className="px-4 py-3 text-right font-black text-slate-900">{fmt(r.close_stock)}</td>
          <td className="px-4 py-3 text-right font-bold text-[#1E56A0]">{fmtVND(r.total_value)}</td>
        </tr>
      ))}
    </tbody>
    <tfoot className="border-t-2 border-slate-200 bg-slate-50/80">
      <tr className="text-sm font-black text-slate-700">
        <td className="px-4 py-3" colSpan={2}>Tổng cộng</td>
        <td className="px-4 py-3 text-right">{fmt(data.reduce((s,r)=>s+r.open_stock,0))}</td>
        <td className="px-4 py-3 text-right text-green-600">+{fmt(data.reduce((s,r)=>s+r.total_in,0))}</td>
        <td className="px-4 py-3 text-right text-red-500">-{fmt(data.reduce((s,r)=>s+r.total_out,0))}</td>
        <td className="px-4 py-3 text-right">{fmt(data.reduce((s,r)=>s+r.close_stock,0))}</td>
        <td className="px-4 py-3 text-right text-[#1E56A0]">{fmtVND(data.reduce((s,r)=>s+r.total_value,0))}</td>
      </tr>
    </tfoot>
  </table>
);

/* ─── Table: Giá trị tồn kho ───────────────────────────── */
const InventoryValueTable = ({ data }) => {
  const maxVal = Math.max(...data.map(r => r.total_value), 1);
  return (
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide sticky top-0">
        <tr>
          <th className="px-4 py-3">SKU</th>
          <th className="px-4 py-3">Tên sản phẩm</th>
          <th className="px-4 py-3">Danh mục</th>
          <th className="px-4 py-3 text-right">Tồn kho</th>
          <th className="px-4 py-3 text-right">Đơn giá</th>
          <th className="px-4 py-3 text-right">Giá trị</th>
          <th className="px-4 py-3 w-40">Tỷ trọng</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-50">
        {data.map((r, i) => {
          const pct = Math.round((r.total_value / maxVal) * 100);
          return (
            <tr key={i} className="hover:bg-blue-50/20 transition-colors">
              <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.sku}</td>
              <td className="px-4 py-3 font-semibold text-slate-800 max-w-[200px] truncate">{r.name}</td>
              <td className="px-4 py-3">
                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[11px] font-medium">
                  {r.category_name || '—'}
                </span>
              </td>
              <td className="px-4 py-3 text-right font-bold text-slate-700">{fmt(r.stock_count)}</td>
              <td className="px-4 py-3 text-right text-slate-600">{fmtVND(r.price)}</td>
              <td className="px-4 py-3 text-right font-black text-[#1E56A0]">{fmtVND(r.total_value)}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#1E56A0] rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 w-8 text-right">{pct}%</span>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot className="border-t-2 border-slate-200 bg-slate-50/80">
        <tr className="text-sm font-black text-slate-700">
          <td className="px-4 py-3" colSpan={5}>Tổng giá trị tồn kho</td>
          <td className="px-4 py-3 text-right text-[#1E56A0]">
            {fmtVND(data.reduce((s, r) => s + r.total_value, 0))}
          </td>
          <td />
        </tr>
      </tfoot>
    </table>
  );
};

/* ─── Table: Cảnh báo sắp hết ──────────────────────────── */
const LowStockTable = ({ data }) => (
  <table className="w-full text-left text-sm">
    <thead className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide sticky top-0">
      <tr>
        <th className="px-4 py-3">SKU</th>
        <th className="px-4 py-3">Tên sản phẩm</th>
        <th className="px-4 py-3">Danh mục</th>
        <th className="px-4 py-3 text-center">Tồn hiện tại</th>
        <th className="px-4 py-3 text-center">Tồn tối thiểu</th>
        <th className="px-4 py-3 text-center">Mức độ</th>
        <th className="px-4 py-3 text-right">Cần bổ sung</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-slate-50">
      {data.map((r, i) => {
        const pct = r.min_stock_level > 0 ? Math.round((r.stock_count / r.min_stock_level) * 100) : 0;
        const level = r.stock_count === 0 ? 'empty' : pct < 50 ? 'critical' : 'low';
        const badge = {
          empty:    { text: 'Hết hàng',   cls: 'bg-red-100 text-red-700'        },
          critical: { text: 'Nguy hiểm',  cls: 'bg-orange-100 text-orange-700'  },
          low:      { text: 'Thấp',       cls: 'bg-yellow-100 text-yellow-700'  },
        }[level];
        return (
          <tr key={i} className={`transition-colors ${level === 'empty' ? 'bg-red-50/30' : 'hover:bg-orange-50/20'}`}>
            <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.sku}</td>
            <td className="px-4 py-3 font-semibold text-slate-800 max-w-[200px] truncate">{r.name}</td>
            <td className="px-4 py-3">
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[11px] font-medium">
                {r.category_name || '—'}
              </span>
            </td>
            <td className="px-4 py-3 text-center">
              <span className={`font-black text-lg ${level === 'empty' ? 'text-red-600' : 'text-orange-600'}`}>
                {fmt(r.stock_count)}
              </span>
            </td>
            <td className="px-4 py-3 text-center text-slate-500 font-medium">{fmt(r.min_stock_level)}</td>
            <td className="px-4 py-3 text-center">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.cls}`}>
                {badge.text}
              </span>
            </td>
            <td className="px-4 py-3 text-right font-bold text-red-600">
              +{fmt(Math.max(0, r.min_stock_level - r.stock_count))}
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

/* ─── ReportTable (wrapper) ─────────────────────────────── */
const TITLE = {
  in_out_stock:    'Chi tiết Xuất - Nhập - Tồn',
  inventory_value: 'Giá trị tồn kho hiện tại',
  low_stock:       'Cảnh báo hàng sắp hết',
};
const COLS = { in_out_stock: 7, inventory_value: 7, low_stock: 7 };

const ReportTable = ({ reportType, data, loading }) => {
  const [search, setSearch] = useState('');

  const filtered = data.filter(r =>
    r.name?.toLowerCase().includes(search.toLowerCase()) ||
    r.sku?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h3 className="font-bold text-slate-800">{TITLE[reportType]}</h3>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">
            {loading ? '...' : `${filtered.length} mục`}
          </span>
        </div>
        <div className="relative w-56">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">search</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Lọc theo tên / SKU..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
        {loading ? (
          <table className="w-full">
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonRow key={i} cols={COLS[reportType]} />
              ))}
            </tbody>
          </table>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <span className="material-symbols-outlined text-5xl mb-3 opacity-20">table_rows</span>
            <p className="font-semibold text-slate-500">Không có dữ liệu</p>
            <p className="text-sm mt-1">Thử thay đổi bộ lọc hoặc khoảng thời gian</p>
          </div>
        ) : reportType === 'in_out_stock'    ? <InOutStockTable    data={filtered} />
          : reportType === 'inventory_value' ? <InventoryValueTable data={filtered} />
          :                                    <LowStockTable       data={filtered} />
        }
      </div>
    </section>
  );
};

export default ReportTable;
