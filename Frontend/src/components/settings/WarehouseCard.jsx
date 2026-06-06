import React, { useState } from 'react';

const WarehouseCard = ({ warehouse, onEdit, onDelete, onToggleStatus }) => {
  const isActive = warehouse.status === 'Hoạt động';
  const [toggling, setToggling] = useState(false);

  const handleToggle = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      await onToggleStatus(warehouse);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className={`bg-white p-5 rounded-xl shadow-sm border transition-all hover:shadow-md group ${
      isActive ? 'border-slate-100' : 'border-slate-200 opacity-75'
    }`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
            isActive ? 'bg-blue-50 text-[#1E56A0]' : 'bg-slate-100 text-slate-400'
          }`}>
            <span className="material-symbols-outlined text-[28px]">warehouse</span>
          </div>
          <div>
            <h4 className="font-bold text-slate-900 font-manrope">{warehouse.name}</h4>
            <div className="flex items-center text-slate-400 text-[11px] mt-0.5">
              <span className="material-symbols-outlined text-[14px] mr-1">tag</span>
              {warehouse.code || warehouse.id}
            </div>
          </div>
        </div>

        {/* Toggle trạng thái */}
        <button
          onClick={handleToggle}
          disabled={toggling}
          title={isActive ? 'Nhấn để ngừng hoạt động' : 'Nhấn để kích hoạt'}
          className={`relative inline-flex items-center cursor-pointer disabled:cursor-wait transition-opacity ${toggling ? 'opacity-50' : ''}`}
        >
          <div className={`w-9 h-5 rounded-full transition-colors duration-200 ${isActive ? 'bg-[#1E56A0]' : 'bg-slate-200'}`} />
          <div className={`absolute top-[2px] left-[2px] w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${isActive ? 'translate-x-4' : 'translate-x-0'}`} />
        </button>
      </div>

      <div className="space-y-2.5 border-t border-slate-50 pt-4">
        <div className="flex items-start">
          <span className="material-symbols-outlined text-slate-400 text-[18px] mr-2 mt-0.5">location_on</span>
          <p className="text-[13px] text-slate-600 leading-relaxed">{warehouse.address || '—'}</p>
        </div>
        <div className="flex items-center">
          <span className="material-symbols-outlined text-slate-400 text-[18px] mr-2">person</span>
          <p className="text-[13px] text-slate-600">
            Quản lý: <span className="font-semibold text-slate-800">{warehouse.manager}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight ${
          isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'
        }`}>
          {warehouse.status}
        </span>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onDelete(warehouse)}
            className="flex items-center gap-1 text-[12px] font-semibold text-red-400 hover:text-red-600 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
            title="Xóa kho"
          >
            <span className="material-symbols-outlined text-[15px]">delete</span>
          </button>
          <button
            onClick={() => onEdit(warehouse)}
            className="flex items-center gap-1 text-[13px] font-semibold text-[#1E56A0] hover:underline px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors"
          >
            Chi tiết <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WarehouseCard;
