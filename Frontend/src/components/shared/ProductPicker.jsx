import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";

/**
 * Dropdown search component dùng chung cho phiếu nhập và xuất.
 * Dùng position:fixed + getBoundingClientRect để dropdown thoát ra ngoài
 * mọi overflow:hidden của parent (table, modal, v.v.)
 */
const ProductPicker = ({
  products = [],
  value = null,
  onSelect,
  showStock = true,
  disableEmpty = false,
  placeholder = "Tìm theo tên hoặc SKU...",
}) => {
  const [query, setQuery]           = useState(value?.name || "");
  const [open, setOpen]             = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });

  const wrapRef  = useRef(null);
  const inputRef = useRef(null);

  /* Sync query khi value thay đổi từ ngoài */
  useEffect(() => { setQuery(value?.name || ""); }, [value]);

  /* Tính toán vị trí dropdown (fixed) dựa trên input */
  const calcPos = useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    setDropdownPos({
      top:   rect.bottom + 6,
      left:  rect.left,
      width: Math.max(rect.width, 420),
    });
  }, []);

  /* Mở dropdown + tính vị trí */
  const handleOpen = () => {
    calcPos();
    setOpen(true);
  };

  /* Cập nhật vị trí khi scroll/resize */
  useEffect(() => {
    if (!open) return;
    const update = () => calcPos();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, calcPos]);

  /* Đóng khi click ngoài */
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase())
  );

  const stockColor = (p) => {
    if (p.stock_count <= 0) return "text-red-500";
    if (p.stock_count <= (p.min_stock_level || 10)) return "text-orange-500";
    return "text-green-600";
  };

  /* Dropdown rendered vào <body> qua portal */
  const dropdown = open && createPortal(
    <div
      style={{
        position: "fixed",
        top:   dropdownPos.top,
        left:  dropdownPos.left,
        width: dropdownPos.width,
        zIndex: 9999,
      }}
      className="bg-white rounded-xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
          {filtered.length} sản phẩm{query ? ` khớp "${query}"` : ""}
        </span>
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); setOpen(false); }}
          className="text-slate-400 hover:text-slate-600 transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>

      {/* Scrollable list — max 5 dòng rồi cuộn */}
      <div className="overflow-y-auto max-h-[300px] divide-y divide-slate-50">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-slate-400">
            <span className="material-symbols-outlined text-4xl mb-2 opacity-20">search_off</span>
            <p className="text-sm font-medium">Không tìm thấy sản phẩm</p>
          </div>
        ) : (
          filtered.map((p) => {
            const isDisabled = disableEmpty && p.stock_count <= 0;
            const isSelected = value?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onMouseDown={() => {
                  if (isDisabled) return;
                  onSelect(p);
                  setQuery(p.name);
                  setOpen(false);
                }}
                disabled={isDisabled}
                className={`w-full flex items-center gap-4 px-4 py-3 text-left transition-colors ${
                  isDisabled
                    ? "opacity-40 cursor-not-allowed bg-slate-50/80"
                    : isSelected
                    ? "bg-blue-50"
                    : "hover:bg-blue-50/50 cursor-pointer"
                }`}
              >
                {/* Thumbnail */}
                <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 overflow-hidden border border-slate-200">
                  {p.image_url ? (
                    <img src={p.image_url} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <span className="material-symbols-outlined text-[20px] text-slate-300">inventory_2</span>
                  )}
                </div>

                {/* Name + SKU */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 leading-tight truncate">{p.name}</p>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">{p.sku}</p>
                </div>

                {/* Price + stock */}
                <div className="flex-shrink-0 text-right">
                  <p className="text-sm font-bold text-slate-700 leading-tight">
                    {(p.price || 0).toLocaleString()} ₫
                  </p>
                  {showStock && (
                    <p className={`text-[11px] font-bold mt-0.5 ${stockColor(p)}`}>
                      Tồn: {p.stock_count}{isDisabled ? " · Hết hàng" : ""}
                    </p>
                  )}
                </div>

                {/* Selected tick */}
                {isSelected && (
                  <span className="material-symbols-outlined text-[20px] text-[#1E56A0] flex-shrink-0">
                    check_circle
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Footer */}
      {filtered.length > 4 && (
        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/80">
          <p className="text-[10px] text-slate-400 font-medium">
            ↕ Cuộn để xem thêm · Click để chọn
          </p>
        </div>
      )}
    </div>,
    document.body
  );

  return (
    <div ref={wrapRef} className="relative w-full">
      {/* Input box */}
      <div
        className={`flex items-center gap-2 border rounded-lg px-3 py-2 transition-all ${
          open
            ? "border-[#1E56A0] ring-2 ring-blue-100"
            : "border-slate-200 hover:border-slate-300"
        }`}
      >
        <span className="material-symbols-outlined text-[18px] text-slate-400 flex-shrink-0">
          {value ? "inventory_2" : "search"}
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); handleOpen(); }}
          onFocus={handleOpen}
          placeholder={placeholder}
          className="flex-1 outline-none bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 min-w-0"
        />
        {(query || value) && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(null);
              setQuery("");
              setOpen(false);
            }}
            className="flex-shrink-0 text-slate-300 hover:text-slate-500 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        )}
      </div>

      {dropdown}
    </div>
  );
};

export default ProductPicker;
