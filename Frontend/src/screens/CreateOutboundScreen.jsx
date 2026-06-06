import { useState, useEffect, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { AuthContext } from "../contexts/AuthContext";
import { useWarehouse } from "../contexts/WarehouseContext";
import ProductPicker from "../components/shared/ProductPicker";

const API = "http://localhost:5000/api";

/* ─── Toast ─────────────────────────────────────────────── */
const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  return (
    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl animate-in slide-in-from-top-2 duration-300 ${toast.type === "error" ? "bg-red-600" : "bg-green-600"} text-white`}>
      <span className="material-symbols-outlined text-[18px]">{toast.type === "error" ? "error" : "check_circle"}</span>
      <span className="font-semibold text-sm">{toast.message}</span>
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100">
        <span className="material-symbols-outlined text-[15px]">close</span>
      </button>
    </div>
  );
};

/* ─── CreateOutboundScreen ───────────────────────────────── */
export default function CreateOutboundScreen() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { currentWarehouse } = useWarehouse();
  const warehouseId = currentWarehouse?.db_id;

  const [products, setProducts] = useState([]);
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const toastTimer = useRef(null);

  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const [info, setInfo] = useState({
    reason: "",
    date: new Date().toISOString().split("T")[0],
    ref: `PX-${Date.now().toString().slice(-6)}`,
    note: "",
  });

  const [items, setItems] = useState([
    { _key: Date.now(), product: null, qty: 1 },
  ]);

  useEffect(() => {
    axios.get(`${API}/products${warehouseId ? `?warehouse_id=${warehouseId}` : ""}`)
      .then(r => setProducts(r.data))
      .catch(() => {});
    return () => clearTimeout(toastTimer.current);
  }, [warehouseId]);

  const addRow = () => setItems(prev => [...prev, { _key: Date.now(), product: null, qty: 1 }]);
  const removeRow = key => setItems(prev => prev.filter(i => i._key !== key));
  const updateRow = (key, field, value) =>
    setItems(prev => prev.map(i => i._key === key ? { ...i, [field]: value } : i));

  const grandTotal = items.reduce((s, i) => s + (i.product?.price || 0) * (Number(i.qty) || 0), 0);

  // Validate số lượng từng dòng
  const getRowError = (item) => {
    if (!item.product) return null;
    const qty = Number(item.qty) || 0;
    if (qty <= 0) return "Số lượng phải > 0";
    if (qty > item.product.stock_count) return `Không đủ tồn (còn ${item.product.stock_count})`;
    return null;
  };

  const hasErrors = items.some(i => getRowError(i) !== null);

  const handleSave = async () => {
    const validItems = items.filter(i => i.product && Number(i.qty) > 0);
    if (validItems.length === 0) {
      showToast("Vui lòng chọn ít nhất một sản phẩm", "error");
      return;
    }
    if (hasErrors) {
      showToast("Vui lòng kiểm tra lại số lượng — có sản phẩm vượt tồn kho", "error");
      return;
    }
    if (!info.reason.trim()) {
      showToast("Vui lòng nhập lý do xuất kho", "error");
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/transactions`, {
        type: "OUT",
        reference: info.ref,
        note: info.note || info.reason,
        warehouse_id: warehouseId,
        items: validItems.map(i => ({
          product_id: i.product.id,
          quantity: Number(i.qty),
        })),
      });
      showToast(`Tạo phiếu xuất ${info.ref} thành công!`);
      setTimeout(() => navigate("/in-out"), 1500);
    } catch (err) {
      showToast(err.response?.data?.error || "Lỗi khi tạo phiếu xuất", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-10 font-inter animate-in fade-in duration-300">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <button onClick={() => navigate("/in-out")} className="hover:text-[#1E56A0] transition-colors">Nhập / Xuất</button>
        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        <span className="font-bold text-slate-800">Tạo phiếu xuất kho</span>
      </div>

      {/* Header info */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-50">
          <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px] text-orange-500">outbound</span>
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Phiếu xuất kho</h2>
            <p className="text-xs text-slate-400">Ghi nhận hàng xuất ra khỏi kho</p>
          </div>
          <div className="ml-auto flex items-center gap-2 bg-orange-50 border border-orange-100 rounded-xl px-3 py-2">
            <span className="material-symbols-outlined text-[16px] text-orange-500">warehouse</span>
            <span className="text-sm font-bold text-orange-600">{currentWarehouse?.name || "—"}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              Lý do xuất <span className="text-red-500">*</span>
            </label>
            <input value={info.reason} onChange={e => setInfo({ ...info, reason: e.target.value })}
              placeholder="Lý do xuất kho..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Ngày xuất</label>
            <input type="date" value={info.date} onChange={e => setInfo({ ...info, date: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Ghi chú</label>
            <input value={info.note} onChange={e => setInfo({ ...info, note: e.target.value })}
              placeholder="Ghi chú thêm..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Mã phiếu</label>
            <input value={info.ref} onChange={e => setInfo({ ...info, ref: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono font-bold outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all" />
          </div>
        </div>
      </div>

      {/* Items table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Danh sách sản phẩm xuất</h3>
          <button type="button" onClick={addRow}
            className="flex items-center gap-1.5 text-sm font-bold text-orange-500 hover:bg-orange-50 px-3 py-1.5 rounded-lg transition-colors">
            <span className="material-symbols-outlined text-[18px]">add</span> Thêm sản phẩm
          </button>
        </div>

        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
            <tr>
              <th className="px-6 py-3 w-12">#</th>
              <th className="py-3 w-14">SKU</th>
              <th className="py-3">Sản phẩm</th>
              <th className="py-3 text-center w-20">Tồn kho</th>
              <th className="py-3 text-center w-28">Số lượng</th>
              <th className="py-3 text-right w-32">Đơn giá</th>
              <th className="py-3 text-right w-36">Thành tiền</th>
              <th className="px-6 py-3 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {items.map((item, idx) => {
              const rowErr = getRowError(item);
              return (
                <tr key={item._key} className={`transition-colors ${rowErr ? "bg-red-50/30" : "hover:bg-slate-50/30"}`}>
                  <td className="px-6 py-3 text-slate-400 font-bold text-sm">{idx + 1}</td>
                  <td className="py-3">
                    <span className="font-mono text-xs font-bold text-orange-500">{item.product?.sku || "—"}</span>
                  </td>
                  <td className="py-3 pr-4">
                    <ProductPicker
                      products={products}
                      value={item.product}
                      onSelect={p => updateRow(item._key, "product", p)}
                      showStock
                      disableEmpty
                    />
                    {rowErr && <p className="text-[11px] text-red-500 font-medium mt-0.5">{rowErr}</p>}
                  </td>
                  <td className="py-3 text-center">
                    {item.product ? (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        item.product.stock_count <= 0 ? "bg-red-100 text-red-600" :
                        item.product.stock_count <= item.product.min_stock_level ? "bg-orange-100 text-orange-600" :
                        "bg-green-100 text-green-700"
                      }`}>
                        {item.product.stock_count}
                      </span>
                    ) : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="py-3 text-center">
                    <input
                      type="number" min={1}
                      max={item.product?.stock_count || 9999}
                      value={item.qty}
                      onChange={e => updateRow(item._key, "qty", e.target.value)}
                      className={`w-20 mx-auto block border rounded-lg text-center py-1.5 font-bold text-sm outline-none transition-all ${
                        rowErr ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-orange-400 focus:ring-orange-100"
                      } focus:ring-2`}
                    />
                  </td>
                  <td className="py-3 text-right font-semibold text-slate-600">
                    {(item.product?.price || 0).toLocaleString()} ₫
                  </td>
                  <td className="py-3 text-right font-bold text-slate-800">
                    {((item.product?.price || 0) * (Number(item.qty) || 0)).toLocaleString()} ₫
                  </td>
                  <td className="px-6 py-3">
                    <button type="button" onClick={() => removeRow(item._key)}
                      disabled={items.length === 1}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-30">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Total */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/30 flex items-center justify-end gap-8">
          <div className="text-right">
            <p className="text-xs font-bold text-slate-400 uppercase mb-0.5">Tổng số lượng</p>
            <p className="text-lg font-black text-slate-700">
              {items.reduce((s, i) => s + (Number(i.qty) || 0), 0)} đơn vị
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-slate-400 uppercase mb-0.5">Tổng giá trị</p>
            <p className="text-xl font-black text-orange-500">{grandTotal.toLocaleString()} ₫</p>
          </div>
        </div>
      </div>

      {/* Cảnh báo nếu có lỗi */}
      {hasErrors && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-5 py-3 animate-in slide-in-from-top-1 duration-200">
          <span className="material-symbols-outlined text-[20px] text-red-500">warning</span>
          <p className="text-sm font-medium text-red-700">
            Một số sản phẩm có số lượng xuất vượt quá tồn kho. Vui lòng kiểm tra lại.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between">
        <button onClick={() => navigate("/in-out")}
          className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span> Quay lại
        </button>
        <button onClick={handleSave} disabled={saving || hasErrors}
          className="flex items-center gap-2 px-8 py-2.5 bg-orange-500 text-white rounded-xl font-bold text-sm hover:bg-orange-600 transition-all active:scale-95 shadow-md shadow-orange-100 disabled:opacity-60">
          {saving
            ? <><span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span> Đang lưu...</>
            : <><span className="material-symbols-outlined text-[18px]">outbound</span> Xác nhận xuất kho</>}
        </button>
      </div>
    </div>
  );
}
