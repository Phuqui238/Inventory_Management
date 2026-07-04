import React from 'react';

const TransferItemsTable = ({ formData, setFormData, products }) => {
  const { items } = formData;

  const handleAddItem = (productId) => {
    if (!productId) return;
    const p = products.find(p => p.id == productId);
    if (!p || items.find(i => i.product_id == productId)) return;
    setFormData({
      ...formData,
      items: [...items, {
        product_id: p.id,
        sku:        p.sku,
        name:       p.name,
        category:   p.category_name,
        available:  p.stock_count ?? 0,
        quantity:   1,
      }],
    });
  };

  const handleRemoveItem = (productId) => {
    setFormData({ ...formData, items: items.filter(i => i.product_id != productId) });
  };

  const handleChangeQty = (productId, qty) => {
    setFormData({
      ...formData,
      items: items.map(i => i.product_id == productId ? { ...i, quantity: Math.max(1, parseInt(qty) || 1) } : i),
    });
  };

  const hasNoSource = !formData.from_warehouse_id;

  return (
    <section className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-5 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-slate-900">Sản phẩm điều chuyển</h3>
          {hasNoSource && (
            <span className="text-[10px] bg-amber-100 text-amber-700 font-semibold px-2 py-0.5 rounded-full">
              Chọn kho nguồn trước
            </span>
          )}
        </div>
        <select
          disabled={hasNoSource || products.length === 0}
          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:ring-1 focus:ring-[#1E56A0] outline-none w-52 disabled:opacity-40 disabled:cursor-not-allowed"
          onChange={(e) => { handleAddItem(e.target.value); e.target.value = ''; }}
        >
          <option value="">
            {hasNoSource ? 'Chưa chọn kho nguồn' : products.length === 0 ? 'Kho không có sản phẩm' : '-- Thêm sản phẩm --'}
          </option>
          {products
            .filter(p => !items.find(i => i.product_id == p.id))
            .map(p => (
              <option key={p.id} value={p.id}>
                {p.sku} – {p.name} (còn {p.stock_count ?? 0})
              </option>
            ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-200">
              <th className="px-6 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">SKU</th>
              <th className="px-6 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tên sản phẩm</th>
              <th className="px-6 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right">Tồn tại kho</th>
              <th className="px-6 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider w-36">Số lượng</th>
              <th className="px-6 py-3 w-16" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const overStock = item.quantity > item.available;
              return (
                <tr key={item.product_id} className={`transition-colors ${overStock ? 'bg-red-50/60' : 'hover:bg-slate-50/30'}`}>
                  <td className="px-6 py-4 text-sm font-medium text-slate-700">{item.sku}</td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-900 font-medium">{item.name}</span>
                    <span className="block text-[11px] text-slate-500">{item.category}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      item.available === 0
                        ? 'bg-red-100 text-red-700'
                        : overStock
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-green-50 text-green-700'
                    }`}>
                      {(item.available ?? 0).toLocaleString('vi-VN')} sp
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <input
                        type="number"
                        min="1"
                        max={item.available}
                        className={`w-24 border rounded-lg px-2 py-1.5 text-sm text-right focus:ring-1 outline-none transition-colors ${
                          overStock
                            ? 'border-red-400 bg-red-50 focus:ring-red-300 text-red-700'
                            : 'border-slate-200 bg-white focus:ring-[#1E56A0]'
                        }`}
                        value={item.quantity}
                        onChange={(e) => handleChangeQty(item.product_id, e.target.value)}
                      />
                      {overStock && (
                        <p className="text-[10px] text-red-600 font-semibold">
                          Vượt {item.quantity - item.available} sp
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleRemoveItem(item.product_id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td colSpan="5" className="px-6 py-10 text-center text-slate-400 text-sm">
                  {hasNoSource
                    ? 'Vui lòng chọn kho nguồn để xem sản phẩm khả dụng.'
                    : 'Chưa có sản phẩm nào. Hãy chọn từ danh sách trên.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="p-4 bg-slate-50/30 border-t border-slate-100 flex justify-between items-center text-sm">
        <div>
          {items.some(i => i.quantity > i.available) && (
            <span className="flex items-center gap-1.5 text-red-600 text-xs font-semibold">
              <span className="material-symbols-outlined text-[14px]">warning</span>
              Một số sản phẩm vượt quá tồn kho — vui lòng điều chỉnh lại.
            </span>
          )}
        </div>
        <div className="flex gap-8 text-slate-500">
          <span>Số loại (SKU): <strong className="text-slate-900">{items.length}</strong></span>
          <span>Tổng SL: <strong className="text-slate-900">
            {items.reduce((s, i) => s + (parseInt(i.quantity) || 0), 0).toLocaleString('vi-VN')}
          </strong></span>
        </div>
      </div>
    </section>
  );
};

export default TransferItemsTable;
