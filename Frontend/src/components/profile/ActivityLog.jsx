import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';

const API = 'http://localhost:5000/api/notifications';

/* ─── Relative time ──────────────────────────────────────── */
const timeAgo = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins  < 1)  return 'Vừa xong';
  if (mins  < 60) return `${mins} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  if (days  < 7)  return `${days} ngày trước`;
  return new Date(dateStr).toLocaleDateString('vi-VN');
};

/* ─── Icon + color theo type ─────────────────────────────── */
const TYPE_META = {
  AUDIT:           { icon: 'fact_check',    color: 'bg-blue-500',   label: 'Kiểm kê'       },
  AUDIT_DRAFT:     { icon: 'draft',         color: 'bg-slate-400',  label: 'Nháp KK'       },
  TRANSFER:        { icon: 'swap_horiz',    color: 'bg-purple-500', label: 'Chuyển kho'    },
  TRANSFER_ORDER:  { icon: 'local_shipping',color: 'bg-indigo-500', label: 'Vận chuyển'    },
  LOW_STOCK:       { icon: 'warning',       color: 'bg-orange-500', label: 'Sắp hết hàng'  },
  PRODUCT_CREATED: { icon: 'add_box',       color: 'bg-green-500',  label: 'Sản phẩm mới'  },
  INBOUND:         { icon: 'input',         color: 'bg-teal-500',   label: 'Nhập kho'      },
  OUTBOUND:        { icon: 'outbound',      color: 'bg-rose-500',   label: 'Xuất kho'      },
  ADJUSTMENT:      { icon: 'tune',          color: 'bg-yellow-500', label: 'Điều chỉnh'    },
  SYSTEM:          { icon: 'settings',      color: 'bg-slate-500',  label: 'Hệ thống'      },
};

const getMeta = (type) => TYPE_META[type] || TYPE_META.SYSTEM;

const PREVIEW_COUNT = 5;

const ActivityLog = () => {
  const { user }     = useContext(AuthContext);
  const [items, setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    fetch(`${API}?user_id=${user.id}`)
      .then(r => r.json())
      .then(data => setItems(Array.isArray(data) ? data : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const displayed = showAll ? items : items.slice(0, PREVIEW_COUNT);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px] text-[#1E56A0]">history</span>
          </div>
          <h3 className="font-bold text-slate-800">Hoạt động gần đây</h3>
          {!loading && items.length > 0 && (
            <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-bold">
              {items.length}
            </span>
          )}
        </div>
        {items.length > PREVIEW_COUNT && (
          <button
            onClick={() => setShowAll(v => !v)}
            className="text-[#1E56A0] text-xs font-bold hover:underline transition-colors"
          >
            {showAll ? 'Thu gọn' : 'Tất cả'}
          </button>
        )}
      </div>

      {/* Timeline */}
      <div className="px-5 py-4">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 animate-pulse flex-shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 bg-slate-100 rounded animate-pulse w-3/4" />
                  <div className="h-2.5 bg-slate-100 rounded animate-pulse w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-slate-400">
            <span className="material-symbols-outlined text-4xl mb-2 opacity-20">history</span>
            <p className="text-sm font-medium">Chưa có hoạt động nào</p>
          </div>
        ) : (
          <div className="relative space-y-5">
            {/* Timeline line */}
            <div className="absolute left-3.5 top-4 bottom-4 w-0.5 bg-slate-100" />

            {displayed.map((item, idx) => {
              const meta = getMeta(item.type);
              const isFirst = idx === 0;
              return (
                <div key={item.id} className="relative flex gap-3 group">
                  {/* Dot */}
                  <div className={`relative z-10 w-7 h-7 rounded-full ${meta.color} flex items-center justify-center flex-shrink-0 shadow-sm ring-2 ring-white`}>
                    <span className="material-symbols-outlined text-[14px] text-white">{meta.icon}</span>
                  </div>

                  {/* Content */}
                  <div className={`flex-1 pb-1 ${!isFirst ? 'pt-0.5' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-800 leading-tight">{item.title}</p>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap flex-shrink-0 mt-0.5">
                        {timeAgo(item.created_at)}
                      </span>
                    </div>
                    {item.message && (
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                        {item.message}
                      </p>
                    )}
                    <span className={`inline-block mt-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      meta.color.replace('bg-', 'bg-').replace('500', '100')
                    } ${meta.color.replace('bg-', 'text-').replace('500', '700')}`}>
                      {meta.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Show more / less toggle */}
        {!loading && items.length > PREVIEW_COUNT && (
          <button
            onClick={() => setShowAll(v => !v)}
            className="mt-4 w-full py-2 text-xs font-bold text-slate-400 hover:text-[#1E56A0] border border-dashed border-slate-200 rounded-lg hover:border-[#1E56A0] transition-colors"
          >
            {showAll ? '↑ Thu gọn' : `↓ Xem thêm ${items.length - PREVIEW_COUNT} hoạt động`}
          </button>
        )}
      </div>

      {/* Tips card */}
      <div className="mx-5 mb-5 bg-blue-50 p-4 rounded-xl flex items-start gap-3 border border-blue-100">
        <span className="material-symbols-outlined text-[18px] text-[#1E56A0] flex-shrink-0 mt-0.5">tips_and_updates</span>
        <div>
          <p className="text-xs font-black text-[#1E56A0] uppercase tracking-wide">Mẹo cho quản lý</p>
          <p className="text-[11px] text-blue-800 leading-relaxed mt-1">
            Hoàn thành đánh giá tuân thủ hàng tháng trước thứ Sáu để duy trì quyền truy cập cấp A.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ActivityLog;
