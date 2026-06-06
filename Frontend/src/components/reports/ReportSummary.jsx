import React from 'react';

const fmt    = (n) => (n ?? 0).toLocaleString('vi-VN');
const fmtVND = (n) => `${fmt(n)} ₫`;

/* ─── Bar chart từ trend data ─────────────────────────── */
const TrendChart = ({ trend = [] }) => {
  if (!trend.length) {
    return (
      <div className="h-44 flex items-center justify-center text-slate-300">
        <div className="text-center">
          <span className="material-symbols-outlined text-4xl block mb-2 opacity-30">bar_chart</span>
          <p className="text-sm">Chưa có dữ liệu giao dịch</p>
        </div>
      </div>
    );
  }

  const maxVal = Math.max(...trend.flatMap(t => [t.total_in, t.total_out]), 1);

  const fmtDay = (str) => {
    const d = new Date(str);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  return (
    <div className="h-44 flex items-end gap-3 px-2">
      {trend.map((t, i) => (
        <div key={i} className="flex-1 flex flex-col gap-1 items-center min-w-0">
          <div className="w-full flex gap-0.5 items-end" style={{ height: '120px' }}>
            {/* IN bar */}
            <div
              title={`Nhập: ${fmt(t.total_in)}`}
              className="flex-1 rounded-t-sm bg-[#1E56A0] hover:brightness-110 transition-all cursor-default"
              style={{ height: `${Math.round((t.total_in / maxVal) * 100)}%`, minHeight: t.total_in > 0 ? '4px' : '0' }}
            />
            {/* OUT bar */}
            <div
              title={`Xuất: ${fmt(t.total_out)}`}
              className="flex-1 rounded-t-sm bg-red-300 hover:brightness-110 transition-all cursor-default"
              style={{ height: `${Math.round((t.total_out / maxVal) * 100)}%`, minHeight: t.total_out > 0 ? '4px' : '0' }}
            />
          </div>
          <span className="text-[10px] text-slate-400 font-medium truncate w-full text-center">
            {fmtDay(t.day)}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ─── ReportSummary ─────────────────────────────────────── */
const ReportSummary = ({ data, loading }) => {
  const totalValue = Number(data?.total_value ?? 0);
  const lowStock   = Number(data?.low_stock   ?? 0);
  const monthIn    = Number(data?.month_in    ?? 0);
  const monthOut   = Number(data?.month_out   ?? 0);
  const trend      = (data?.trend ?? []).map(t => ({
    ...t,
    total_in:  Number(t.total_in),
    total_out: Number(t.total_out),
  }));

  const Skeleton = ({ w = 'w-32', h = 'h-8' }) => (
    <div className={`${w} ${h} bg-slate-200 rounded-lg animate-pulse`} />
  );

  return (
    <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
      {/* Biểu đồ xu hướng 7 ngày */}
      <div className="md:col-span-8 bg-white rounded-xl p-6 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-bold text-slate-800">Biến động nhập - xuất 7 ngày gần nhất</h4>
            <p className="text-xs text-slate-400 mt-0.5">Số lượng đơn vị nhập / xuất mỗi ngày</p>
          </div>
          <div className="flex gap-4">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <span className="w-3 h-3 rounded-sm bg-[#1E56A0]" /> Nhập
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <span className="w-3 h-3 rounded-sm bg-red-300" /> Xuất
            </span>
          </div>
        </div>

        {loading ? (
          <div className="h-44 flex items-end gap-3 px-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="flex-1 flex flex-col gap-1 items-center">
                <div className="w-full bg-slate-100 rounded-t animate-pulse" style={{ height: `${40 + Math.random() * 60}px` }} />
                <div className="w-6 h-2 bg-slate-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <TrendChart trend={trend} />
        )}

        {/* Tổng tháng này */}
        <div className="mt-4 pt-4 border-t border-slate-50 grid grid-cols-2 gap-4">
          <div className="flex items-center gap-3 bg-green-50 rounded-xl px-4 py-3">
            <span className="material-symbols-outlined text-[20px] text-green-600">input</span>
            <div>
              <p className="text-[10px] font-bold text-green-600 uppercase tracking-wide">Nhập tháng này</p>
              {loading ? <Skeleton w="w-20" h="h-5" /> : (
                <p className="text-lg font-black text-green-700">{fmt(monthIn)} đv</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 bg-red-50 rounded-xl px-4 py-3">
            <span className="material-symbols-outlined text-[20px] text-red-500">outbound</span>
            <div>
              <p className="text-[10px] font-bold text-red-500 uppercase tracking-wide">Xuất tháng này</p>
              {loading ? <Skeleton w="w-20" h="h-5" /> : (
                <p className="text-lg font-black text-red-600">{fmt(monthOut)} đv</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Cards bên phải */}
      <div className="md:col-span-4 flex flex-col gap-4">
        {/* Tổng giá trị tồn kho */}
        <div className="bg-gradient-to-br from-[#1E56A0] to-blue-700 text-white rounded-xl p-6 shadow-lg shadow-blue-100 relative overflow-hidden">
          <p className="text-blue-200 text-[11px] font-bold uppercase tracking-widest mb-1">
            Tổng giá trị tồn kho
          </p>
          {loading ? (
            <div className="w-40 h-9 bg-white/20 rounded-xl animate-pulse mt-1" />
          ) : (
            <h3 className="text-2xl font-black font-manrope leading-tight">{fmtVND(totalValue)}</h3>
          )}
          <div className="mt-3 flex items-center gap-2 text-xs bg-white/10 w-fit px-2.5 py-1 rounded-lg">
            <span className="material-symbols-outlined text-sm">inventory_2</span>
            <span>Toàn bộ sản phẩm trong kho</span>
          </div>
          <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-[80px] text-white/5">
            account_balance_wallet
          </span>
        </div>

        {/* Cảnh báo sắp hết */}
        <div className={`bg-white rounded-xl p-5 border shadow-sm flex items-center gap-4 transition-colors ${
          lowStock > 0 ? 'border-orange-200 hover:border-orange-300' : 'border-slate-100 hover:border-slate-200'
        }`}>
          <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
            lowStock > 0 ? 'bg-orange-50' : 'bg-green-50'
          }`}>
            <span className={`material-symbols-outlined text-[22px] ${
              lowStock > 0 ? 'text-orange-600' : 'text-green-600'
            }`}>
              {lowStock > 0 ? 'warning' : 'check_circle'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">
              {lowStock > 0 ? 'Cảnh báo tồn kho' : 'Tồn kho ổn định'}
            </p>
            {loading ? <Skeleton w="w-24" h="h-6" /> : (
              <p className={`text-xl font-black ${lowStock > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                {loading ? '…' : `${lowStock} sản phẩm`}
              </p>
            )}
            <p className="text-xs text-slate-400 mt-0.5">
              {lowStock > 0 ? 'cần bổ sung ngay' : 'không có sản phẩm thiếu hàng'}
            </p>
          </div>
        </div>

        {/* Cân đối nhập - xuất */}
        <div className="bg-white rounded-xl p-5 border border-slate-100 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">
            Cân đối tháng này
          </p>
          {loading ? (
            <div className="space-y-2">
              <Skeleton w="w-full" h="h-4" />
              <Skeleton w="w-3/4" h="h-4" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-green-600 font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">arrow_upward</span> Nhập
                </span>
                <span className="font-black text-green-700">{fmt(monthIn)}</span>
              </div>
              <div className="flex items-center justify-between text-sm mb-3">
                <span className="text-red-500 font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">arrow_downward</span> Xuất
                </span>
                <span className="font-black text-red-600">{fmt(monthOut)}</span>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-sm">
                <span className="font-bold text-slate-600">Chênh lệch</span>
                <span className={`font-black text-base ${monthIn - monthOut >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {monthIn - monthOut >= 0 ? '+' : ''}{fmt(monthIn - monthOut)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default ReportSummary;
