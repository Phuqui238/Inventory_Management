import React, { useState, useRef } from 'react';
import { getProductBySku } from '../../api/auditApi';

const AuditScanner = ({ auditItems, onAddItem, totalProducts, discrepancies, lastScannedItem, warehouseId }) => {
  const [barcode, setBarcode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleScan = async () => {
    if (!barcode.trim()) {
      setError('Vui lòng nhập SKU hoặc mã vạch');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const product = await getProductBySku(barcode.toUpperCase(), warehouseId);
      
      if (!product) {
        setError(`Không tìm thấy sản phẩm có SKU: ${barcode}`);
        setIsLoading(false);
        return;
      }

      // Thêm sản phẩm vào danh sách kiểm kê
      onAddItem({
        id: product.id,
        sku: product.sku,
        name: product.name,
        system: product.stock_count,
        actual: product.stock_count,
        diff: 0,
        note: '',
      });

      setBarcode('');
      inputRef.current?.focus();
    } catch (err) {
      setError('Lỗi khi tìm kiếm sản phẩm');
      console.error('Lỗi tìm kiếm:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleScan();
    }
  };

  const progressPercent = totalProducts > 0 ? Math.round((auditItems.length / totalProducts) * 100) : 0;

  return (
    <div className="grid grid-cols-12 gap-6 mb-8">
      {/* Barcode Scanner Input */}
      <div className="col-span-12 lg:col-span-8 bg-white p-5 rounded-xl shadow-sm border border-slate-100">
        <label className="block text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider">
          Nhập liệu nhanh (SKU/Barcode)
        </label>
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-4 text-[#1E56A0] text-2xl">barcode_scanner</span>
          <input 
            ref={inputRef}
            className={`w-full pl-14 pr-32 py-4 bg-slate-50 border-2 rounded-xl focus:ring-2 focus:border-transparent transition-all text-lg font-medium placeholder:text-slate-300 outline-none ${
              error ? 'border-red-300 focus:ring-red-500' : 'border-blue-50 focus:ring-[#1E56A0]'
            }`}
            placeholder="Quét mã vạch hoặc nhập SKU (vd: SK-9001)..." 
            type="text"
            value={barcode}
            onChange={(e) => {
              setBarcode(e.target.value);
              setError('');
            }}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
          />
          <button 
            onClick={handleScan}
            disabled={isLoading}
            className="absolute right-4 bg-[#1E56A0] text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-800 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Đang...' : 'XÁC NHẬN'}
          </button>
        </div>
        {error && <p className="text-red-500 text-xs mt-2 font-medium">{error}</p>}
        {lastScannedItem && (
          <div className="mt-4 flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-green-600 bg-green-50 px-3 py-1 rounded-full text-[11px] font-bold">
              <span className="material-symbols-outlined text-sm">check_circle</span>
              <span>Máy quét đã kết nối</span>
            </div>
            <p className="text-xs text-slate-500">Gần đây: <span className="font-bold text-slate-700">{lastScannedItem.name} ({lastScannedItem.sku})</span> - Vừa quét</p>
          </div>
        )}
      </div>

      {/* Audit Progress Card */}
      <div className="col-span-12 lg:col-span-4 bg-[#1E56A0] text-white p-5 rounded-xl shadow-lg relative overflow-hidden">
        <div className="relative z-10 flex flex-col justify-between h-full">
          <div>
            <h3 className="text-sm opacity-80 font-medium">Tiến độ kiểm kê</h3>
            <p className="text-4xl font-black mt-2 tracking-tighter">{progressPercent}% <span className="text-lg font-normal opacity-60">Hoàn tất</span></p>
          </div>
          <div className="w-full bg-white/20 h-2 rounded-full mt-4">
            <div className="bg-white h-2 rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
          </div>
          <div className="flex justify-between items-end mt-4">
            <div>
              <p className="text-[10px] uppercase opacity-60 font-bold tracking-widest">Lệch tồn kho</p>
              <p className="text-lg font-bold">{discrepancies} sản phẩm</p>
            </div>
            <span className="material-symbols-outlined text-4xl opacity-30">troubleshoot</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditScanner;