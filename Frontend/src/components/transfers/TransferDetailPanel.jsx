import React from 'react';

const STATUS_META = {
  'Pending':    { label: 'Chờ xử lý',    color: 'bg-amber-100 text-amber-700',  dot: 'bg-amber-400'  },
  'In Transit': { label: 'Đang vận chuyển', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500'   },
  'Completed':  { label: 'Hoàn tất',       color: 'bg-green-100 text-green-700', dot: 'bg-green-500'  },
  'Cancelled':  { label: 'Đã hủy',         color: 'bg-red-100 text-red-700',    dot: 'bg-red-400'    },
};

const TransferDetailPanel = ({ data, onStatusChange, statusLoading }) => {
  if (!data) {
    return (
      <div className="flex-1 bg-white rounded-xl border border-slate-100 p-10 flex flex-col items-center justify-center text-slate-400 min-w-[300px]">
        <span className="material-symbols-outlined text-4xl mb-2 opacity-30">swap_horiz</span>
        <p className="text-sm font-medium">Chọn đơn điều chuyển để xem chi tiết</p>
      </div>
    );
  }

  const meta = STATUS_META[data.status] || STATUS_META['Pending'];

  return (
    <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 overflow-y-auto flex flex-col min-w-[320px] animate-in fade-in slide-in-from-right-4 duration-300">
      {/* Header */}
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900">Chi tiết điều chuyển</h3>
            <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">{data.id}</p>
          </div>
          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${meta.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
            {meta.label}
          </span>
        </div>

        {/* Route */}
        <div className="mt-3 flex items-center gap-2 text-sm">
          <span className="font-semibold text-slate-700 truncate">{data.from}</span>
          <span className="material-symbols-outlined text-[18px] text-[#1E56A0] flex-shrink-0">arrow_forward</span>
          <span className="font-semibold text-slate-700 truncate">{data.to}</span>
        </div>
      </div>

      {/* Info */}
      <div className="p-5 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-[#1E56A0] flex-shrink-0">
            <span className="material-symbols-outlined text-lg">local_shipping</span>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold">Đơn vị vận chuyển</p>
            <p className="text-sm font-semibold text-slate-800">{data.carrier}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-500 flex-shrink-0">
            <span className="material-symbols-outlined text-lg">person</span>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-bold">Người tạo</p>
            <p className="text-sm font-semibold text-slate-800">{data.driver}</p>
          </div>
        </div>

        {/* SKUs */}
        <div className="space-y-2">
          <h4 className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
            Danh sách hàng hóa ({data.skus.length} SKU — {data.itemsCount} sp)
          </h4>
          {data.skus.map((sku, idx) => (
            <div key={idx} className="flex items-center justify-between p-2.5 border border-slate-100 rounded-lg bg-slate-50/30">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-200 flex items-center justify-center text-slate-400 flex-shrink-0">
                  <span className="material-symbols-outlined text-lg">inventory_2</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 leading-tight">{sku.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{sku.sku}</p>
                </div>
              </div>
              <span className="font-bold text-[#1E56A0] text-sm">×{sku.qty}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-auto p-4 border-t border-slate-100 bg-slate-50/50 space-y-2">
        {/* PENDING → IN_TRANSIT */}
        {data.status === 'Pending' && (
          <button
            onClick={() => onStatusChange?.(data.db_id, 'IN_TRANSIT')}
            disabled={statusLoading}
            className="w-full flex items-center justify-center gap-2 bg-[#1E56A0] text-white py-2.5 rounded-lg text-sm font-bold hover:bg-[#16427d] transition-all active:scale-95 disabled:opacity-60"
          >
            {statusLoading ? (
              <><span className="material-symbols-outlined text-[15px] animate-spin">progress_activity</span> Đang xử lý...</>
            ) : (
              <><span className="material-symbols-outlined text-[15px]">local_shipping</span> Bắt đầu điều chuyển</>
            )}
          </button>
        )}

        {/* IN_TRANSIT → COMPLETED / CANCELLED */}
        {data.status === 'In Transit' && (
          <div className="flex gap-2">
            <button
              onClick={() => onStatusChange?.(data.db_id, 'CANCELLED')}
              disabled={statusLoading}
              className="flex-1 py-2 rounded-lg text-xs font-bold border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60"
            >
              Hủy điều chuyển
            </button>
            <button
              onClick={() => onStatusChange?.(data.db_id, 'COMPLETED')}
              disabled={statusLoading}
              className="flex-1 py-2 rounded-lg text-xs font-bold bg-green-600 text-white hover:bg-green-700 transition-colors disabled:opacity-60"
            >
              {statusLoading ? 'Đang xử lý...' : 'Hoàn tất nhận hàng'}
            </button>
          </div>
        )}

        {/* COMPLETED / CANCELLED */}
        {(data.status === 'Completed' || data.status === 'Cancelled') && (
          <button className="w-full py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 transition-colors">
            In vận đơn
          </button>
        )}
      </div>
    </div>
  );
};

export default TransferDetailPanel;
