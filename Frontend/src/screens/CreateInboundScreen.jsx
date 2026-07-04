import { useState, useEffect, useContext, useRef } from "react";
import { createPortal } from "react-dom";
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

/* ─── SupplierPicker ─────────────────────────────────────── */
const SOURCE_TYPES = [
  { id: "supplier", label: "Nhà cung cấp", icon: "business" },
  { id: "store",    label: "Cửa hàng",     icon: "storefront"     },
];

const SupplierPicker = ({ value, onChange, suppliers = [] }) => {
  const [sourceType, setSourceType] = useState("supplier");
  const [query, setQuery]           = useState(value || "");
  const [open, setOpen]             = useState(false);
  const [dropPos, setDropPos]       = useState({ top: 0, left: 0, width: 0 });
  const inputRef = useRef(null);
  const wrapRef  = useRef(null);

  useEffect(() => { setQuery(value || ""); }, [value]);

  const calcPos = () => {
    if (!inputRef.current) return;
    const r = inputRef.current.getBoundingClientRect();
    setDropPos({ top: r.bottom + 4, left: r.left, width: Math.max(r.width, 320) });
  };

  useEffect(() => {
    if (!open) return;
    const upd = () => calcPos();
    window.addEventListener("scroll", upd, true);
    window.addEventListener("resize", upd);
    return () => { window.removeEventListener("scroll", upd, true); window.removeEventListener("resize", upd); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase())
  );

  const handleOpen = () => { calcPos(); setOpen(true); };

  const select = (name) => { setQuery(name); onChange(name); setOpen(false); };

  const dropdown = open && createPortal(
    <div style={{ position: "fixed", top: dropPos.top, left: dropPos.left, width: dropPos.width, zIndex: 9999 }}
      className="bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">

      {/* Type switcher */}
      <div className="flex p-2 gap-1 border-b border-slate-50 bg-slate-50/80">
        {SOURCE_TYPES.map(t => (
          <button key={t.id} type="button"
            onMouseDown={(e) => { e.preventDefault(); setSourceType(t.id); setQuery(""); onChange(""); }}
            className={`flex items-center gap-1.5 flex-1 justify-center py-1.5 rounded-lg text-xs font-bold transition-all ${
              sourceType === t.id ? "bg-[#1E56A0] text-white shadow-sm" : "text-slate-500 hover:bg-slate-100"
            }`}>
            <span className="material-symbols-outlined text-[15px]">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {sourceType === "supplier" ? (
        /* Danh sách nhà cung cấp từ DB */
        <div className="overflow-y-auto max-h-52 divide-y divide-slate-50">
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-slate-400">
              <span className="material-symbols-outlined text-3xl block mb-1 opacity-20">search_off</span>
              <p className="text-xs">Không tìm thấy nhà cung cấp</p>
            </div>
          ) : filtered.map(s => (
            <button key={s.id} type="button"
              onMouseDown={() => select(s.name)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-blue-50/60 transition-colors ${query === s.name ? "bg-blue-50" : ""}`}>
              <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-[16px] text-[#1E56A0]">business</span>
              </div>
              <span className="text-sm font-semibold text-slate-800 flex-1 truncate">{s.name}</span>
              {query === s.name && <span className="material-symbols-outlined text-[16px] text-[#1E56A0]">check_circle</span>}
            </button>
          ))}
        </div>
      ) : (
        /* Nhập tên cửa hàng tự do */
        <div className="p-4">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Nhập tên cửa hàng</p>
          <input
            autoFocus
            value={query}
            onChange={e => { setQuery(e.target.value); onChange(e.target.value); }}
            onKeyDown={e => { if (e.key === "Enter") setOpen(false); }}
            placeholder="Vd: Siêu thị điện máy Xanh..."
            className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100"
          />
          <p className="text-[11px] text-slate-400 mt-2">Nhấn Enter hoặc click ngoài để xác nhận</p>
        </div>
      )}
    </div>,
    document.body
  );

  return (
    <div ref={wrapRef} className="relative">
      <div className={`flex items-center gap-2 border rounded-lg px-3 py-2.5 transition-all ${
        open ? "border-[#1E56A0] ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"
      }`}>
        <span className="material-symbols-outlined text-[18px] text-slate-400 flex-shrink-0">
          {sourceType === "supplier" ? "business" : "storefront"}
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={e => { setQuery(e.target.value); onChange(e.target.value); handleOpen(); }}
          onFocus={handleOpen}
          placeholder={sourceType === "supplier" ? "Chọn nhà cung cấp..." : "Nhập tên cửa hàng..."}
          className="flex-1 outline-none bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 min-w-0"
        />
        {query && (
          <button type="button" onMouseDown={e => { e.preventDefault(); setQuery(""); onChange(""); }}
            className="text-slate-300 hover:text-slate-500 transition-colors flex-shrink-0">
            <span className="material-symbols-outlined text-[15px]">close</span>
          </button>
        )}
        <button type="button" onMouseDown={e => { e.preventDefault(); handleOpen(); }}
          className="text-slate-300 hover:text-[#1E56A0] transition-colors flex-shrink-0">
          <span className={`material-symbols-outlined text-[18px] transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
            expand_more
          </span>
        </button>
      </div>
      {dropdown}
    </div>
  );
};

/* ─── CreateInboundScreen ────────────────────────────────── */
export default function CreateInboundScreen() {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { currentWarehouse } = useWarehouse();
  const warehouseId = currentWarehouse?.db_id;

  const [products, setProducts]   = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [toast, setToast]         = useState(null);
  const [saving, setSaving]       = useState(false);
  const toastTimer                = useRef(null);

  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const [info, setInfo] = useState({
    supplier: "",
    date: new Date().toISOString().split("T")[0],
    ref: `PN-${Date.now().toString().slice(-6)}`,
    note: "",
  });

  const [items, setItems] = useState([
    { _key: Date.now(), product: null, qty: 1, price: 0 },
  ]);

  useEffect(() => {
    axios.get(`${API}/products${warehouseId ? `?warehouse_id=${warehouseId}` : ""}`)
      .then(r => setProducts(r.data))
      .catch(() => {});
    axios.get(`${API}/suppliers`)
      .then(r => setSuppliers(r.data))
      .catch(() => {});
    return () => clearTimeout(toastTimer.current);
  }, [warehouseId]);

  const addRow = () => setItems(prev => [...prev, { _key: Date.now(), product: null, qty: 1, price: 0 }]);
  const removeRow = key => setItems(prev => prev.filter(i => i._key !== key));
  const updateRow = (key, field, value) =>
    setItems(prev => prev.map(i => i._key === key ? { ...i, [field]: value } : i));

  /* Khi chọn sản phẩm: tự điền đơn giá = giá hiện tại của sản phẩm (vẫn cho sửa) */
  const selectProduct = (key, p) =>
    setItems(prev => prev.map(i => i._key === key ? { ...i, product: p, price: p?.price ?? 0 } : i));

  const grandTotal = items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);

  const handleSave = async () => {
    const validItems = items.filter(i => i.product && Number(i.qty) > 0);
    if (validItems.length === 0) {
      showToast("Vui lòng chọn ít nhất một sản phẩm và nhập số lượng", "error");
      return;
    }
    if (!info.supplier.trim()) {
      showToast("Vui lòng chọn nhà cung cấp hoặc nhập tên cửa hàng", "error");
      return;
    }

    setSaving(true);
    try {
      await axios.post(`${API}/transactions`, {
        type: "IN",
        reference: info.ref,
        note: info.note,
        source_name: info.supplier,
        warehouse_id: warehouseId,
        items: validItems.map(i => ({
          product_id: i.product.id,
          quantity: Number(i.qty),
          unit_price: Number(i.price) || 0,
        })),
      });
      showToast(`Tạo phiếu nhập ${info.ref} thành công!`);
      setTimeout(() => navigate("/in-out"), 1500);
    } catch (err) {
      showToast(err.response?.data?.error || "Lỗi khi tạo phiếu nhập", "error");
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
        <span className="font-bold text-slate-800">Tạo phiếu nhập kho</span>
      </div>

      {/* Header info */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-50">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px] text-[#1E56A0]">input</span>
          </div>
          <div>
            <h2 className="font-bold text-slate-800">Phiếu nhập kho</h2>
            <p className="text-xs text-slate-400">Cập nhật tồn kho khi hàng về</p>
          </div>
          <div className="ml-auto flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2">
            <span className="material-symbols-outlined text-[16px] text-[#1E56A0]">warehouse</span>
            <span className="text-sm font-bold text-[#1E56A0]">{currentWarehouse?.name || "—"}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
              Nhà cung cấp / Cửa hàng <span className="text-red-500">*</span>
            </label>
            <SupplierPicker
              value={info.supplier}
              onChange={v => setInfo({ ...info, supplier: v })}
              suppliers={suppliers}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Ngày nhập</label>
            <input type="date" value={info.date} onChange={e => setInfo({ ...info, date: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Ghi chú</label>
            <input value={info.note} onChange={e => setInfo({ ...info, note: e.target.value })}
              placeholder="Ghi chú thêm..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Mã phiếu</label>
            <input value={info.ref} onChange={e => setInfo({ ...info, ref: e.target.value })}
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono font-bold outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all" />
          </div>
        </div>
      </div>

      {/* Items table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Danh sách sản phẩm nhập</h3>
          <button type="button" onClick={addRow}
            className="flex items-center gap-1.5 text-sm font-bold text-[#1E56A0] hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors">
            <span className="material-symbols-outlined text-[18px]">add</span> Thêm sản phẩm
          </button>
        </div>

        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
            <tr>
              <th className="px-6 py-3 w-12">#</th>
              <th className="py-3 w-14">SKU</th>
              <th className="py-3">Sản phẩm</th>
              <th className="py-3 text-center w-28">Số lượng</th>
              <th className="py-3 text-right w-32">Đơn giá</th>
              <th className="py-3 text-right w-36">Thành tiền</th>
              <th className="px-6 py-3 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {items.map((item, idx) => (
              <tr key={item._key} className="hover:bg-slate-50/30 transition-colors">
                <td className="px-6 py-3 text-slate-400 font-bold text-sm">{idx + 1}</td>
                <td className="py-3">
                  <span className="font-mono text-xs font-bold text-blue-600">{item.product?.sku || "—"}</span>
                </td>
                <td className="py-3 pr-4">
                  <ProductPicker
                    products={products}
                    value={item.product}
                    onSelect={p => selectProduct(item._key, p)}
                    showStock
                  />
                </td>
                <td className="py-3 text-center">
                  <input
                    type="number" min={1} value={item.qty}
                    onChange={e => updateRow(item._key, "qty", e.target.value)}
                    className="w-20 mx-auto block border border-slate-200 rounded-lg text-center py-1.5 font-bold text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100"
                  />
                </td>
                <td className="py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <input
                      type="number" min={0} step={1000}
                      value={item.price}
                      disabled={!item.product}
                      onChange={e => updateRow(item._key, "price", e.target.value)}
                      className="w-28 border border-slate-200 rounded-lg text-right py-1.5 px-2 font-semibold text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-300"
                    />
                    <span className="text-slate-400 text-xs">₫</span>
                  </div>
                </td>
                <td className="py-3 text-right font-bold text-slate-800">
                  {((Number(item.price) || 0) * (Number(item.qty) || 0)).toLocaleString()} ₫
                </td>
                <td className="px-6 py-3">
                  <button type="button" onClick={() => removeRow(item._key)}
                    disabled={items.length === 1}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-30">
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </td>
              </tr>
            ))}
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
            <p className="text-xl font-black text-[#1E56A0]">{grandTotal.toLocaleString()} ₫</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <button onClick={() => navigate("/in-out")}
          className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span> Quay lại
        </button>
        <div className="flex items-center gap-3">
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-8 py-2.5 bg-[#1E56A0] text-white rounded-xl font-bold text-sm hover:bg-blue-800 transition-all active:scale-95 shadow-md shadow-blue-100 disabled:opacity-60">
            {saving
              ? <><span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span> Đang lưu...</>
              : <><span className="material-symbols-outlined text-[18px]">check_circle</span> Xác nhận nhập kho</>}
          </button>
        </div>
      </div>
    </div>
  );
}
