import React, { useState, useEffect, useRef, useContext } from 'react';
import NotificationDropdown from './NotificationDropdown';
import { getUnreadCount } from '../../api/notificationApi';
import { useWarehouse } from '../../contexts/WarehouseContext';
import { AuthContext } from '../../contexts/AuthContext';

/* ─── Warehouse Switcher Dropdown ─────────────────────────── */
const WarehouseSwitcher = () => {
  const { currentWarehouse, warehouses, switching, switchWarehouse, loadingWarehouses } = useWarehouse();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Đóng dropdown khi click ngoài
  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelect = (wh) => {
    switchWarehouse(wh);
    setOpen(false);
  };

  // Tách địa chỉ lấy phần tỉnh/thành ngắn gọn
  const shortLocation = (addr = '') => {
    const parts = addr.split(',');
    return parts[parts.length - 1]?.trim() || addr;
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-2.5 pl-3 pr-2 py-1.5 rounded-xl border transition-all ${
          open
            ? 'border-[#1E56A0] bg-blue-50'
            : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
        }`}
      >
        {/* Warehouse icon + info */}
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
          switching ? 'bg-amber-100' : 'bg-blue-100'
        }`}>
          {switching ? (
            <span className="material-symbols-outlined text-[16px] text-amber-600 animate-spin">progress_activity</span>
          ) : (
            <span className="material-symbols-outlined text-[16px] text-[#1E56A0]">warehouse</span>
          )}
        </div>

        <div className="text-right min-w-0">
          {loadingWarehouses || !currentWarehouse ? (
            <div className="space-y-1">
              <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
              <div className="h-2 w-16 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : (
            <>
              <p className={`text-xs font-bold leading-tight truncate max-w-[140px] transition-colors ${
                switching ? 'text-amber-600' : 'text-slate-900'
              }`}>
                {switching ? 'Đang chuyển kho...' : currentWarehouse.name}
              </p>
              <p className="text-[10px] text-slate-400 leading-tight truncate max-w-[140px]">
                {shortLocation(currentWarehouse.address)}
              </p>
            </>
          )}
        </div>

        <span className={`material-symbols-outlined text-slate-400 text-[18px] flex-shrink-0 transition-transform duration-200 ${
          open ? 'rotate-180 text-[#1E56A0]' : ''
        }`}>
          expand_more
        </span>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] w-72 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-50 bg-slate-50/80">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Chọn kho làm việc</p>
          </div>

          {/* Warehouse list */}
          <div className="py-1.5 max-h-64 overflow-y-auto">
            {warehouses.length === 0 ? (
              <p className="text-center text-slate-400 text-sm py-6">Không có kho nào hoạt động</p>
            ) : (
              warehouses.map((wh) => {
                const isCurrent = wh.db_id === currentWarehouse?.db_id;
                return (
                  <button
                    key={wh.db_id}
                    onClick={() => handleSelect(wh)}
                    disabled={isCurrent}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                      isCurrent
                        ? 'bg-blue-50 cursor-default'
                        : 'hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    {/* Icon */}
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      isCurrent ? 'bg-[#1E56A0]' : 'bg-slate-100'
                    }`}>
                      <span className={`material-symbols-outlined text-[18px] ${
                        isCurrent ? 'text-white' : 'text-slate-400'
                      }`}>
                        warehouse
                      </span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${
                        isCurrent ? 'text-[#1E56A0]' : 'text-slate-800'
                      }`}>
                        {wh.name}
                      </p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{wh.address || '—'}</p>
                    </div>

                    {/* Badge */}
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      {isCurrent && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-[#1E56A0] bg-blue-100 px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1E56A0] animate-pulse" />
                          Đang dùng
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-400">{wh.code || wh.id}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-slate-50 bg-slate-50/80 flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px] text-slate-400">info</span>
            <p className="text-[11px] text-slate-400">
              Chỉ hiển thị kho đang <span className="font-semibold text-green-600">Hoạt động</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── TopHeader ───────────────────────────────────────────── */
const TopHeader = () => {
  const { user } = useContext(AuthContext);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const userId = user?.id || 3;

  useEffect(() => {
    if (!userId) return;
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    // Refresh ngay khi có thông báo mới từ bất kỳ action nào
    window.addEventListener('notifications:new', fetchUnreadCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener('notifications:new', fetchUnreadCount);
    };
  }, [userId]);

  const fetchUnreadCount = async () => {
    try {
      const count = await getUnreadCount(userId);
      setUnreadCount(count);
    } catch { /* silent */ }
  };

  return (
    <header className="fixed top-0 right-0 w-[calc(100%-240px)] h-16 bg-white border-b border-slate-200 flex justify-between items-center px-6 z-40 shadow-sm">
      <div className="flex items-center gap-4 flex-1">
        <h2 className="text-lg font-bold text-slate-900 font-headline-md">Hệ thống Quản lý Tồn kho</h2>
      </div>

      <div className="flex items-center gap-3 relative">
        {/* Notifications */}
        <button
          onClick={() => setIsNotificationOpen(v => !v)}
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all relative"
          title="Thông báo"
        >
          <span className="material-symbols-outlined">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 rounded-full border-2 border-white flex items-center justify-center text-xs font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <NotificationDropdown
          userId={userId}
          isOpen={isNotificationOpen}
          onClose={() => setIsNotificationOpen(false)}
        />

        <button className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-all" title="Trợ giúp">
          <span className="material-symbols-outlined">help_outline</span>
        </button>

        <div className="h-8 w-px bg-slate-200" />

        {/* Warehouse switcher */}
        <WarehouseSwitcher />
      </div>
    </header>
  );
};

export default TopHeader;
