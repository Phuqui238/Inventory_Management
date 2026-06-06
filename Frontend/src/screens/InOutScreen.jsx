import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useWarehouse } from '../contexts/WarehouseContext';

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

/* ─── Delete Confirm Modal ───────────────────────────────── */
const DeleteModal = ({ receipt, onConfirm, onCancel }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-[20px] text-red-500">delete_forever</span>
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Xóa phiếu?</h3>
          <p className="text-slate-500 text-sm mt-1">Phiếu <span className="font-mono font-bold text-slate-700">{receipt?.reference}</span> sẽ bị xóa và tồn kho sẽ được hoàn tác.</p>
        </div>
      </div>
      <div className="flex gap-3 mt-5">
        <button onClick={onCancel} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">Hủy</button>
        <button onClick={onConfirm} className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 active:scale-95">Xóa phiếu</button>
      </div>
    </div>
  </div>
);

/* ─── Detail Modal ───────────────────────────────────────── */
const DetailModal = ({ receipt, transactions, onClose }) => {
  if (!receipt) return null;
  const rows = transactions.filter(t => t.reference === receipt.reference);
  const isIn = receipt.type === "in";
  const total = rows.reduce((s, r) => s + Math.abs(r.quantity) * (r.price || 0), 0);
  const sourceName = rows[0]?.source_name || null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <div className={`px-6 py-5 flex items-center justify-between ${isIn ? "bg-gradient-to-r from-blue-600 to-blue-700" : "bg-gradient-to-r from-orange-500 to-orange-600"} text-white`}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-[20px]">{isIn ? "input" : "outbound"}</span>
              <span className="font-bold text-sm opacity-80">{isIn ? "PHIẾU NHẬP KHO" : "PHIẾU XUẤT KHO"}</span>
            </div>
            <h2 className="text-xl font-black font-mono">{receipt.reference}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 text-sm">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase mb-0.5">Ngày tạo</p>
              <p className="font-semibold text-slate-700">{receipt.date}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase mb-0.5">Kho hàng</p>
              <p className="font-semibold text-slate-700">{receipt.warehouseName || "—"}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase mb-0.5">Trạng thái</p>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-100 text-green-700">HOÀN THÀNH</span>
            </div>
          </div>

          {isIn && (
            <div className="mt-3 pt-3 border-t border-slate-200">
              <p className="text-xs font-bold text-slate-400 uppercase mb-0.5">
                Nhà cung cấp / Cửa hàng
              </p>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-[#1E56A0]">business</span>
                <p className="font-semibold text-slate-700">{sourceName || "—"}</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3 text-left">Sản phẩm</th>
                <th className="px-4 py-3 text-left">SKU</th>
                <th className="px-4 py-3 text-center">Số lượng</th>
                <th className="px-4 py-3 text-right">Đơn giá</th>
                <th className="px-6 py-3 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {rows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50/50">
                  <td className="px-6 py-3 font-semibold text-slate-800">{r.product_name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-blue-600">{r.sku}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`font-bold ${isIn ? "text-green-600" : "text-orange-600"}`}>
                      {isIn ? "+" : "-"}{Math.abs(r.quantity)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{(r.price || 0).toLocaleString()} ₫</td>
                  <td className="px-6 py-3 text-right font-bold text-slate-800">
                    {(Math.abs(r.quantity) * (r.price || 0)).toLocaleString()} ₫
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <p className="text-sm text-slate-500">{rows.length} sản phẩm</p>
          <div className="text-right">
            <p className="text-xs text-slate-400 font-bold uppercase mb-0.5">Tổng giá trị</p>
            <p className="text-xl font-black text-slate-800">{total.toLocaleString()} ₫</p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── InOutScreen ────────────────────────────────────────── */
export default function InOutScreen() {
  const navigate = useNavigate();
  const { currentWarehouse } = useWarehouse();
  const warehouseId = currentWarehouse?.db_id;

  const [tab, setTab] = useState("in");
  const [rawTransactions, setRawTransactions] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [detailReceipt, setDetailReceipt] = useState(null);
  const toastTimer = useRef(null);

  const today = new Date().toISOString().split("T")[0];
  const [startDate, setStartDate] = useState("2000-01-01");
  const [endDate, setEndDate] = useState(today);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const q = warehouseId ? `?warehouse_id=${warehouseId}` : "";
      const res = await axios.get(`${API}/transactions${q}`);
      const data = res.data;
      setRawTransactions(data);

      // Nhóm theo reference → receipts
      const grouped = {};
      data.forEach(t => {
        const ref = t.reference || `TXN-${t.id}`;
        if (!grouped[ref]) {
          grouped[ref] = {
            reference: ref,
            date: new Date(t.created_at).toISOString().split("T")[0],
            type: t.type === "IN" ? "in" : t.type === "OUT" ? "out" : "adjust",
            warehouseName: currentWarehouse?.name || "—",
            productCount: 0,
            totalQty: 0,
            totalValue: 0,
          };
        }
        grouped[ref].productCount += 1;
        grouped[ref].totalQty += Math.abs(t.quantity);
        grouped[ref].totalValue += Math.abs(t.quantity) * (t.price || 0);
      });
      setReceipts(Object.values(grouped));
    } catch {
      showToast("Không thể tải dữ liệu", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [warehouseId]);
  useEffect(() => { window.addEventListener("warehouse:changed", fetchData); return () => window.removeEventListener("warehouse:changed", fetchData); }, [warehouseId]);
  useEffect(() => { setCurrentPage(1); }, [tab, search]);

  const handleDelete = async () => {
    try {
      await axios.delete(`${API}/transactions/${deleteTarget.reference}`);
      showToast(`Đã xóa phiếu ${deleteTarget.reference}`);
      setDeleteTarget(null);
      fetchData();
    } catch {
      showToast("Lỗi khi xóa phiếu", "error");
      setDeleteTarget(null);
    }
  };

  const tabReceipts = receipts.filter(r => r.type === tab);
  const filtered = tabReceipts.filter(r => {
    const matchSearch = r.reference.toLowerCase().includes(search.toLowerCase());
    const matchDate = r.date >= startDate && r.date <= endDate;
    return matchSearch && matchDate;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const pageData = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const stats = {
    total: tabReceipts.length,
    today: tabReceipts.filter(r => r.date === today).length,
    totalValue: tabReceipts.reduce((s, r) => s + r.totalValue, 0),
  };

  return (
    <div className="space-y-5 pb-10 animate-in fade-in duration-300">
      <Toast toast={toast} onClose={() => setToast(null)} />
      {deleteTarget && <DeleteModal receipt={deleteTarget} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />}
      {detailReceipt && <DetailModal receipt={detailReceipt} transactions={rawTransactions} onClose={() => setDetailReceipt(null)} />}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Tab switcher */}
          <div className="flex bg-white rounded-xl p-1 shadow-sm border border-slate-100">
            <button onClick={() => setTab("in")} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all ${tab === "in" ? "bg-[#1E56A0] text-white shadow-md" : "text-slate-500 hover:bg-slate-50"}`}>
              <span className="material-symbols-outlined text-[18px]">input</span> Nhập kho
            </button>
            <button onClick={() => setTab("out")} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all ${tab === "out" ? "bg-[#1E56A0] text-white shadow-md" : "text-slate-500 hover:bg-slate-50"}`}>
              <span className="material-symbols-outlined text-[18px]">outbound</span> Xuất kho
            </button>
          </div>
          {/* Kho badge */}
          {currentWarehouse && (
            <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2">
              <span className="material-symbols-outlined text-[16px] text-[#1E56A0]">warehouse</span>
              <span className="text-xs font-bold text-[#1E56A0]">{currentWarehouse.name}</span>
            </div>
          )}
        </div>
        <button
          onClick={() => navigate(tab === "in" ? "/in-out/create-inbound" : "/in-out/create")}
          className="flex items-center gap-2 bg-[#1E56A0] text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:bg-blue-800 transition-all active:scale-95"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          {tab === "in" ? "Tạo phiếu nhập" : "Tạo phiếu xuất"}
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Tổng phiếu", value: stats.total, icon: "receipt_long", color: "text-[#1E56A0] bg-blue-50" },
          { label: "Hôm nay", value: stats.today, icon: "today", color: "text-green-600 bg-green-50" },
          { label: "Tổng giá trị", value: stats.totalValue.toLocaleString() + " ₫", icon: "payments", color: "text-purple-600 bg-purple-50" },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
              <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
            </div>
            <div>
              <p className="text-lg font-black text-slate-800">{s.value}</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-3 flex items-center gap-3">
        <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 gap-2">
          <span className="material-symbols-outlined text-slate-400 text-[16px]">calendar_month</span>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent text-xs font-bold text-slate-600 outline-none w-[110px]" />
          <span className="text-slate-300 text-[10px] font-black">—</span>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent text-xs font-bold text-slate-600 outline-none w-[110px]" />
        </div>
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">search</span>
          <input
            placeholder="Tìm mã phiếu..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100"
          />
        </div>
        {(search || startDate !== "2000-01-01") && (
          <button onClick={() => { setSearch(""); setStartDate("2000-01-01"); setEndDate(today); }} className="text-xs font-bold text-slate-400 hover:text-slate-600 px-3 py-2 rounded-lg hover:bg-slate-50 transition-colors">
            Xóa lọc
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-slate-50/50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
            <tr>
              <th className="px-6 py-3">Mã phiếu</th>
              <th className="py-3">Kho hàng</th>
              <th className="py-3 text-center">Số dòng</th>
              <th className="py-3 text-center">Tổng SL</th>
              <th className="py-3 text-right">Giá trị</th>
              <th className="py-3">Ngày tạo</th>
              <th className="py-3 text-center">Trạng thái</th>
              <th className="px-6 py-3 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j} className="px-4 py-4"><div className="h-4 bg-slate-100 rounded animate-pulse" /></td>
                  ))}
                </tr>
              ))
            ) : pageData.length === 0 ? (
              <tr><td colSpan={8} className="py-16 text-center">
                <span className="material-symbols-outlined text-5xl text-slate-200 block mb-3">receipt_long</span>
                <p className="text-slate-400 font-semibold">Chưa có phiếu {tab === "in" ? "nhập" : "xuất"} nào</p>
                <button onClick={() => navigate(tab === "in" ? "/in-out/create-inbound" : "/in-out/create")}
                  className="mt-4 px-5 py-2 bg-[#1E56A0] text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition-colors">
                  + Tạo phiếu mới
                </button>
              </td></tr>
            ) : (
              pageData.map(row => (
                <tr key={row.reference} className="hover:bg-blue-50/20 transition-colors">
                  <td className="px-6 py-4">
                    <span className="font-mono font-bold text-[#1E56A0] text-sm">{row.reference}</span>
                  </td>
                  <td className="py-4">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[14px] text-slate-400">warehouse</span>
                      <span className="text-slate-600 text-xs">{row.warehouseName}</span>
                    </div>
                  </td>
                  <td className="py-4 text-center font-bold text-slate-700">{row.productCount}</td>
                  <td className="py-4 text-center">
                    <span className={`font-bold ${tab === "in" ? "text-green-600" : "text-orange-600"}`}>
                      {tab === "in" ? "+" : "-"}{row.totalQty}
                    </span>
                  </td>
                  <td className="py-4 text-right font-bold text-slate-800 pr-2">{row.totalValue.toLocaleString()} ₫</td>
                  <td className="py-4 text-slate-500 text-xs font-medium">{row.date}</td>
                  <td className="py-4 text-center">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-green-100 text-green-700 border border-green-200">HOÀN THÀNH</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => setDetailReceipt(row)}
                        title="Xem chi tiết"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E56A0] hover:bg-blue-50 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">visibility</span>
                      </button>
                      <button
                        onClick={() => setDeleteTarget(row)}
                        title="Xóa phiếu"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {!loading && pageData.length > 0 && (
          <div className="px-6 py-3 border-t border-slate-50 flex items-center justify-between bg-slate-50/30">
            <p className="text-xs text-slate-400 font-medium">
              Hiển thị {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filtered.length)} / {filtered.length} phiếu
            </p>
            <div className="flex gap-1">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed">
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) acc.push("...");
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) => p === "..." ? (
                  <span key={`e${i}`} className="w-8 h-8 flex items-center justify-center text-slate-400 text-xs">…</span>
                ) : (
                  <button key={p} onClick={() => setCurrentPage(p)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-colors ${currentPage === p ? "bg-[#1E56A0] text-white shadow-md" : "hover:bg-slate-200 text-slate-500"}`}>
                    {p}
                  </button>
                ))}
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed">
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
