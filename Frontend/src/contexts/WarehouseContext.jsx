import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

const API = 'http://localhost:5000/api/warehouses';
const STORAGE_KEY = 'current_warehouse';

export const WarehouseContext = createContext(null);

export const WarehouseProvider = ({ children }) => {
  const [warehouses, setWarehouses] = useState([]);
  const [currentWarehouse, setCurrentWarehouseState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loadingWarehouses, setLoadingWarehouses] = useState(true);
  const [switching, setSwitching] = useState(false);
  const switchTimer = useRef(null);

  const fetchWarehouses = () => {
    setLoadingWarehouses(true);
    fetch(API)
      .then(r => r.json())
      .then(data => {
        // Chỉ lấy kho đang hoạt động
        const active = data.filter(w => w.status !== 'Ngừng hoạt động');
        setWarehouses(active);

        // Nếu kho hiện tại bị tắt hoặc xóa → tự động chuyển sang kho đầu tiên còn hoạt động
        setCurrentWarehouseState(prev => {
          const savedId    = prev?.db_id;
          const stillActive = active.find(w => w.db_id === savedId);
          if (!stillActive) {
            const fallback = active[0] ?? null;
            if (fallback) {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
              window.dispatchEvent(new CustomEvent('warehouse:changed', { detail: fallback }));
            } else {
              localStorage.removeItem(STORAGE_KEY);
            }
            return fallback;
          }
          return prev;
        });
      })
      .catch(() => {})
      .finally(() => setLoadingWarehouses(false));
  };

  useEffect(() => {
    fetchWarehouses();

    // Lắng nghe khi kho được thêm / tắt / xóa từ màn cài đặt
    window.addEventListener('warehouses:updated', fetchWarehouses);

    return () => {
      clearTimeout(switchTimer.current);
      window.removeEventListener('warehouses:updated', fetchWarehouses);
    };
  }, []);

  const _persist = (warehouse) => {
    setCurrentWarehouseState(warehouse);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(warehouse));
  };

  const switchWarehouse = (warehouse) => {
    if (warehouse.db_id === currentWarehouse?.db_id) return;

    setSwitching(true);
    _persist(warehouse);

    // Phát sự kiện để các màn hình có thể re-fetch
    window.dispatchEvent(new CustomEvent('warehouse:changed', { detail: warehouse }));

    // Tắt loading indicator sau 600ms (đủ để UI cảm nhận)
    clearTimeout(switchTimer.current);
    switchTimer.current = setTimeout(() => setSwitching(false), 600);
  };

  return (
    <WarehouseContext.Provider value={{
      currentWarehouse,
      warehouses,
      loadingWarehouses,
      switching,
      switchWarehouse,
    }}>
      {children}
    </WarehouseContext.Provider>
  );
};

export const useWarehouse = () => {
  const ctx = useContext(WarehouseContext);
  if (!ctx) throw new Error('useWarehouse must be used within WarehouseProvider');
  return ctx;
};
