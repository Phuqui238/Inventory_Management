import React, { useState, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext';

const AuditFooter = ({ auditItems, currentCount, totalProducts, onSaveDraft, onCompleteAudit, isLoading }) => {
  const { user } = useContext(AuthContext);
  const [showConfirm, setShowConfirm] = useState(false);
  const progressPercent = totalProducts > 0 ? Math.round((currentCount / totalProducts) * 100) : 0;
  const discrepancies = auditItems.filter(item => item.diff !== 0).length;

  const handleSaveDraft = async () => {
    if (auditItems.length === 0) return;
    await onSaveDraft();
  };

  const handleCompleteClick = () => {
    if (auditItems.length === 0) return;
    setShowConfirm(true);
  };

  const handleConfirm = async () => {
    setShowConfirm(false);
    await onCompleteAudit();
  };

  return (
    <>
      <footer className="fixed bottom-0 right-0 w-[calc(100%-240px)] h-20 bg-white border-t border-slate-200 z-40 flex items-center justify-between px-8 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        {/* Thông tin tiến độ */}
        <div className="flex items-center space-x-8">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Tiến trình đợt này</span>
            <div className="flex items-center space-x-3 mt-0.5">
              <span className="text-2xl font-black text-[#1E56A0] font-manrope">{currentCount} / {totalProducts}</span>
              <span className="text-xs text-slate-400 italic">mã hàng đã quét</span>
            </div>
          </div>

          <div className="h-10 w-px bg-slate-100 hidden md:block" />

          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Người thực hiện</span>
            <div className="flex items-center space-x-2 mt-0.5">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-bold text-slate-700">{user?.name || 'Không xác định'}</span>
            </div>
          </div>

          {discrepancies > 0 && (
            <>
              <div className="h-10 w-px bg-slate-100 hidden md:block" />
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Chênh lệch</span>
                <div className="flex items-center space-x-2 mt-0.5">
                  <span className="material-symbols-outlined text-sm text-orange-500">warning</span>
                  <span className="text-sm font-bold text-orange-600">{discrepancies} sản phẩm</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Nút hành động */}
        <div className="flex items-center space-x-4">
          <button
            onClick={handleSaveDraft}
            disabled={isLoading || auditItems.length === 0}
            className="px-6 py-2.5 border border-slate-300 text-slate-600 font-bold text-xs rounded-xl hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Đang lưu...' : 'LƯU NHÁP'}
          </button>

          <button
            onClick={handleCompleteClick}
            disabled={isLoading || auditItems.length === 0}
            className="px-8 py-2.5 bg-[#1E56A0] text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-800 hover:-translate-y-0.5 active:scale-95 transition-all flex items-center space-x-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-lg">fact_check</span>
            <span>{isLoading ? 'Đang xử lý...' : 'HOÀN TẤT KIỂM KÊ'}</span>
          </button>
        </div>
      </footer>

      {/* Modal xác nhận hoàn tất */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[22px] text-[#1E56A0]">fact_check</span>
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-base">Hoàn tất kiểm kê?</h3>
                <p className="text-slate-500 text-sm mt-1">
                  Hành động này sẽ cập nhật tồn kho theo số liệu thực tế và không thể hoàn tác.
                </p>
              </div>
            </div>

            {/* Tóm tắt nhanh */}
            <div className="bg-slate-50 rounded-xl p-4 mb-5 grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xl font-black text-slate-800">{currentCount}</p>
                <p className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">Đã quét</p>
              </div>
              <div>
                <p className={`text-xl font-black ${discrepancies > 0 ? 'text-orange-500' : 'text-green-600'}`}>
                  {discrepancies}
                </p>
                <p className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">Chênh lệch</p>
              </div>
              <div>
                <p className="text-xl font-black text-slate-800">{progressPercent}%</p>
                <p className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">Tiến độ</p>
              </div>
            </div>

            {progressPercent < 100 && (
              <div className="flex items-center gap-2 bg-orange-50 border border-orange-100 rounded-lg px-3 py-2 mb-4">
                <span className="material-symbols-outlined text-sm text-orange-500">warning</span>
                <p className="text-xs text-orange-700 font-medium">
                  Mới kiểm kê {progressPercent}% tổng sản phẩm
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 py-2.5 bg-[#1E56A0] text-white rounded-xl font-bold text-sm hover:bg-blue-800 transition-colors active:scale-95"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AuditFooter;
