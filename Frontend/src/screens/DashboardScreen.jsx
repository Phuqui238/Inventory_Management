import React, { useState, useEffect } from 'react';
import { useWarehouse } from '../contexts/WarehouseContext';

const API = 'http://localhost:5000/api';

/* ─── FlowChart ──────────────────────────────────────────── */
const FlowChart = ({ data, period, onPeriodChange, loading }) => {
  const maxVal = Math.max(...data.flatMap(d => [d.in_qty, d.out_qty]), 1);

  const fmtY = (v) => {
    if (v === 0) return '0';
    if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
    return `${v}`;
  };

  const getXLabel = (dateStr, idx) => {
    if (period === 7) {
      return ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(dateStr).getDay()];
    }
    if (idx % 5 === 0 || idx === data.length - 1) {
      const d = new Date(dateStr);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    }
    return '';
  };

  const ySteps = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h4 className="font-bold text-slate-900 text-lg leading-tight">Lưu lượng Nhập / Xuất</h4>
          <p className="text-xs text-slate-500 mt-0.5">Hoạt động kho trong {period} ngày qua</p>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-emerald-400" />
              <span className="text-xs text-slate-500 font-medium">Nhập kho</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-rose-400" />
              <span className="text-xs text-slate-500 font-medium">Xuất kho</span>
            </div>
          </div>
          <select
            value={period}
            onChange={e => onPeriodChange(Number(e.target.value))}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-2.5 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0] cursor-pointer"
          >
            <option value={7}>7 ngày</option>
            <option value={30}>30 ngày</option>
          </select>
        </div>
      </div>

      {/* Chart body */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center bg-slate-50 rounded-xl min-h-[200px]">
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <div className="w-4 h-4 border-2 border-slate-300 border-t-[#1E56A0] rounded-full animate-spin" />
            Đang tải biểu đồ...
          </div>
        </div>
      ) : (
        <div className="flex flex-1 min-h-[200px]">
          {/* Y-axis labels */}
          <div className="flex flex-col justify-between pr-2 flex-shrink-0 text-right" style={{ width: 36, paddingBottom: 20 }}>
            {ySteps.map((frac, i) => (
              <span key={i} className="text-[9px] text-slate-400 leading-none block">
                {fmtY(Math.round(maxVal * frac))}
              </span>
            ))}
          </div>

          {/* Chart area */}
          <div className="flex-1 relative">
            {/* Grid lines */}
            <div
              className="absolute inset-x-0 flex flex-col justify-between pointer-events-none"
              style={{ top: 0, bottom: 20 }}
            >
              {ySteps.map((_, i) => (
                <div
                  key={i}
                  className={`w-full ${i === 0 || i === ySteps.length - 1 ? 'border-t border-slate-200' : 'border-t border-dashed border-slate-100'}`}
                />
              ))}
            </div>

            {/* Bars */}
            <div
              className="absolute inset-x-0 flex items-end gap-0.5"
              style={{ top: 0, bottom: 20 }}
            >
              {data.map((item, idx) => {
                const inH  = maxVal ? `${(item.in_qty  / maxVal) * 100}%` : '0%';
                const outH = maxVal ? `${(item.out_qty / maxVal) * 100}%` : '0%';
                const dateLabel = new Date(item.date).toLocaleDateString('vi-VN', {
                  weekday: 'short', day: '2-digit', month: '2-digit',
                });
                return (
                  <div
                    key={item.date}
                    className="flex-1 flex items-end gap-px h-full relative group"
                  >
                    {/* IN bar */}
                    <div
                      className="flex-1 bg-emerald-400 hover:bg-emerald-500 rounded-t-sm transition-colors duration-150"
                      style={{ height: inH, minHeight: item.in_qty > 0 ? 2 : 0 }}
                    />
                    {/* OUT bar */}
                    <div
                      className="flex-1 bg-rose-400 hover:bg-rose-500 rounded-t-sm transition-colors duration-150"
                      style={{ height: outH, minHeight: item.out_qty > 0 ? 2 : 0 }}
                    />

                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] rounded-xl px-3 py-2.5 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none z-30 shadow-2xl">
                      <p className="font-semibold text-slate-300 text-center mb-1.5 capitalize">{dateLabel}</p>
                      <div className="flex items-center gap-2 text-emerald-300">
                        <span className="w-2 h-2 rounded-sm bg-emerald-400 flex-shrink-0" />
                        <span>Nhập: <strong>{item.in_qty.toLocaleString('vi-VN')}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-rose-300 mt-1">
                        <span className="w-2 h-2 rounded-sm bg-rose-400 flex-shrink-0" />
                        <span>Xuất: <strong>{item.out_qty.toLocaleString('vi-VN')}</strong></span>
                      </div>
                      {/* Arrow */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* X-axis labels */}
            <div
              className="absolute inset-x-0 flex gap-0.5"
              style={{ bottom: 0, height: 20 }}
            >
              {data.map((item, idx) => (
                <div key={item.date} className="flex-1 flex items-end justify-center pb-0.5">
                  <span className="text-[9px] text-slate-400 leading-none">{getXLabel(item.date, idx)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Summary row */}
      {!loading && data.length > 0 && (
        <div className="flex gap-4 mt-4 pt-3 border-t border-slate-50">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="text-xs text-slate-500">
              Tổng nhập:{' '}
              <strong className="text-emerald-600">
                +{data.reduce((s, d) => s + d.in_qty, 0).toLocaleString('vi-VN')}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="text-xs text-slate-500">
              Tổng xuất:{' '}
              <strong className="text-rose-600">
                -{data.reduce((s, d) => s + d.out_qty, 0).toLocaleString('vi-VN')}
              </strong>
            </span>
          </div>
          <div className="ml-auto flex items-center gap-1.5 text-xs text-slate-400">
            <span className="material-symbols-outlined text-[13px]">update</span>
            Cập nhật thực tế từ DB
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── DashboardScreen ────────────────────────────────────── */
const DashboardScreen = () => {
  const { currentWarehouse } = useWarehouse();
  const warehouseId = currentWarehouse?.db_id;

  const [stats, setStats] = useState({
    totalProducts: 0, totalValue: 0,
    lowStockCount: 0, expiringCount: 0,
    inboundTotal: 0, outboundTotal: 0,
  });
  const [products, setProducts]         = useState([]);
  const [expiringItems, setExpiringItems] = useState([]);
  const [activities, setActivities]     = useState([]);
  const [isLoading, setIsLoading]       = useState(true);
  const [error, setError]               = useState(null);

  const [chartData, setChartData]       = useState([]);
  const [chartPeriod, setChartPeriod]   = useState(7);
  const [chartLoading, setChartLoading] = useState(false);

  /* ─── Fetch main dashboard ─── */
  const fetchDashboardData = async () => {
    setIsLoading(true);
    const q = warehouseId ? `?warehouse_id=${warehouseId}` : '';
    try {
      const [statsRes, productsRes, expiringRes, activitiesRes] = await Promise.all([
        fetch(`${API}/dashboard/stats${q}`),
        fetch(`${API}/products${q}`),
        fetch(`${API}/dashboard/low-stock${q}`),
        fetch(`${API}/dashboard/recent-activities${q}`),
      ]);
      if (!statsRes.ok || !productsRes.ok || !expiringRes.ok || !activitiesRes.ok)
        throw new Error('Lỗi khi fetch dữ liệu từ server');

      const [statsData, productsData, expiringData, activitiesData] = await Promise.all([
        statsRes.json(), productsRes.json(), expiringRes.json(), activitiesRes.json(),
      ]);

      const inboundTotal  = activitiesData.filter(a => a.type === 'IN').reduce((s, c) => s + c.quantity, 0);
      const outboundTotal = Math.abs(activitiesData.filter(a => a.type === 'OUT').reduce((s, c) => s + c.quantity, 0));

      setStats({ ...statsData, inboundTotal, outboundTotal });
      setProducts([...productsData].sort((a, b) => b.stock_count - a.stock_count).slice(0, 10));
      setExpiringItems(expiringData);
      setActivities(activitiesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  /* ─── Fetch chart ─── */
  const fetchChartData = async (period, whId) => {
    setChartLoading(true);
    const params = new URLSearchParams({ days: period });
    if (whId) params.set('warehouse_id', whId);
    try {
      const res = await fetch(`${API}/dashboard/chart?${params}`);
      const data = await res.json();
      setChartData(Array.isArray(data) ? data : []);
    } catch {
      setChartData([]);
    } finally {
      setChartLoading(false);
    }
  };

  useEffect(() => { fetchDashboardData(); }, [warehouseId]);
  useEffect(() => { fetchChartData(chartPeriod, warehouseId); }, [warehouseId, chartPeriod]);

  useEffect(() => {
    window.addEventListener('warehouse:changed', fetchDashboardData);
    return () => window.removeEventListener('warehouse:changed', fetchDashboardData);
  }, [warehouseId]);

  const formatCurrency = (value) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-8 h-8 border-4 border-[#1E56A0] border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 text-slate-500">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center text-red-500 font-bold">{error}</div>
    );
  }

  return (
    <>
      {/* 1. KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Tổng Sản Phẩm</p>
            <h3 className="text-2xl font-bold text-slate-900">{stats.totalProducts} <span className="text-xs font-normal text-slate-400">loại</span></h3>
          </div>
          <div className="w-10 h-10 bg-blue-50 text-[#1E56A0] rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined">inventory</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Giá Trị Tồn Kho</p>
            <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(stats.totalValue)}</h3>
          </div>
          <div className="w-10 h-10 bg-green-50 text-green-600 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined">payments</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Tổng Số Lượng Nhập</p>
            <div className="flex items-center gap-2">
              <h3 className="text-2xl font-bold text-slate-900">+{stats.inboundTotal}</h3>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full">Sản phẩm</span>
            </div>
          </div>
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined">vertical_align_bottom</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Tổng Số Lượng Xuất</p>
            <div className="flex items-center gap-2">
              <h3 className="text-2xl font-bold text-slate-900">-{stats.outboundTotal}</h3>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded-full">Sản phẩm</span>
            </div>
          </div>
          <div className="w-10 h-10 bg-red-50 text-red-600 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined">vertical_align_top</span>
          </div>
        </div>
      </div>

      {/* 2. Middle Row: Biểu đồ + Cảnh báo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Flow Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col">
          <FlowChart
            data={chartData}
            period={chartPeriod}
            onPeriodChange={setChartPeriod}
            loading={chartLoading}
          />
        </div>

        {/* Expiring / Low Stock */}
        <div className="bg-white p-5 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-bold text-slate-900">Sắp Hết Hạn / Tồn Kho Thấp</h4>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-red-100 text-red-600 rounded-full">{expiringItems.length} Sản phẩm</span>
          </div>
          <div className="space-y-2 overflow-y-auto max-h-[260px] flex-1 pr-1 custom-scrollbar">
            {expiringItems.length === 0 ? (
              <p className="text-sm text-slate-500 italic">Không có dữ liệu</p>
            ) : (
              expiringItems.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-2 bg-slate-50/50 rounded-lg border border-slate-100">
                  <div className="w-10 h-10 bg-slate-200 rounded overflow-hidden flex-shrink-0 flex items-center justify-center text-slate-400">
                    <span className="material-symbols-outlined text-xl">inventory_2</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                    <p className="text-[10px] text-slate-500">Mã: {item.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-red-600">
                      Tồn: {item.stock_count} (Cảnh báo: {item.min_stock_level})
                    </p>
                    {item.expiry_date && (
                      <p className="text-[10px] font-bold text-orange-600 mt-1">HSD: {formatDate(item.expiry_date)}</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <button className="mt-4 w-full py-2 bg-slate-50 text-[#1E56A0] text-xs font-bold rounded-lg hover:bg-blue-50 transition-colors">
            Xem Tất Cả Cảnh Báo
          </button>
        </div>
      </div>

      {/* 3. Bottom Row: Bảng tồn kho + Hoạt động */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Stocked Table */}
        <div className="bg-white p-5 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold text-slate-900">Top 10 Tồn Kho Nhiều Nhất</h4>
            <span className="material-symbols-outlined text-slate-400 text-sm cursor-pointer">more_horiz</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50">
                <tr>
                  <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider rounded-l-lg">Tên Sản Phẩm</th>
                  <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Danh Mục</th>
                  <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right rounded-r-lg">Số Lượng Tồn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="py-4 text-center text-sm text-slate-500 italic">Không có dữ liệu</td>
                  </tr>
                ) : (
                  products.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          <span className="text-xs font-bold text-slate-800">{item.name}</span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-xs text-slate-500">{item.category_name || 'Không rõ'}</td>
                      <td className="py-2 px-3 text-xs font-bold text-slate-800 text-right">{item.stock_count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white p-5 rounded-xl shadow-[0_2px_4px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold text-slate-900">Hoạt Động Gần Đây</h4>
            <button className="text-[10px] font-bold text-[#1E56A0] hover:underline">Xem Lịch Sử</button>
          </div>
          <div className="space-y-4 overflow-y-auto max-h-[200px] flex-1 pr-1 custom-scrollbar">
            {activities.length === 0 ? (
              <p className="text-sm text-slate-500 italic">Không có dữ liệu</p>
            ) : (
              activities.map((act) => {
                let badgeColor = 'bg-blue-500';
                let activityText = 'Điều chỉnh';
                if (act.type === 'IN')  { badgeColor = 'bg-green-500'; activityText = 'Nhập kho'; }
                if (act.type === 'OUT') { badgeColor = 'bg-red-500';   activityText = 'Xuất kho'; }
                return (
                  <div key={act.id} className="flex items-start gap-3 relative pl-4 border-l-2 border-slate-100">
                    <div className={`absolute -left-[5px] top-1 w-2 h-2 rounded-full ${badgeColor}`} />
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <p className="text-xs font-bold text-slate-800">{activityText}</p>
                        <span className="text-[10px] text-slate-400">{formatDate(act.created_at)} {formatTime(act.created_at)}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Sản phẩm: <span className="font-bold">{act.product_name || act.sku}</span><br />
                        Số lượng: <span className="font-bold">{act.quantity > 0 ? `+${act.quantity}` : act.quantity}</span>
                      </p>
                      {act.note && <p className="text-[10px] text-slate-400 mt-0.5 whitespace-pre-wrap">Ghi chú: {act.note}</p>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* FAB */}
      <div className="fixed bottom-6 right-6 z-50">
        <button className="w-14 h-14 bg-[#1E56A0] text-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-all">
          <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>add</span>
        </button>
      </div>
    </>
  );
};

export default DashboardScreen;
