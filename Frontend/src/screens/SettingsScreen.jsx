import React, { useState, useEffect } from 'react';
import axios from 'axios';
import SettingsSidebar from '../components/settings/SettingsSidebar';
import WarehouseCard from '../components/settings/WarehouseCard';
import SystemStats from '../components/settings/SystemStats';
import GeneralSettings from '../components/settings/GeneralSettings';
import RolesScreen from '../components/settings/RolesScreen';

const API = 'http://localhost:5000/api';

/* ─── Shared field component ──────────────────────────────── */
const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

const inputCls = 'w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all';

/* ─── Toast ───────────────────────────────────────────────── */
const Toast = ({ toast, onClose }) => {
  if (!toast) return null;
  return (
    <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl animate-in slide-in-from-top-2 duration-300 ${
      toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
    } text-white`}>
      <span className="material-symbols-outlined text-[18px]">
        {toast.type === 'error' ? 'error' : 'check_circle'}
      </span>
      <span className="font-semibold text-sm">{toast.message}</span>
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100">
        <span className="material-symbols-outlined text-[15px]">close</span>
      </button>
    </div>
  );
};

/* ─── Add / Edit Modal ─────────────────────────────────────── */
const WarehouseModal = ({ mode, warehouse, users, onClose, onSaved }) => {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState(
    isEdit
      ? {
          name:       warehouse.name        || '',
          location:   warehouse.address     || '',
          manager_id: warehouse.manager_id  || '',
          status:     warehouse.status      || 'Hoạt động',
        }
      : { code: '', name: '', location: '', manager_id: '' }
  );
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Vui lòng nhập tên kho'); return; }
    setLoading(true); setError('');
    try {
      if (isEdit) {
        await axios.put(`${API}/warehouses/${warehouse.db_id}`, form);
      } else {
        if (!form.code.trim()) { setError('Vui lòng nhập mã kho'); setLoading(false); return; }
        await axios.post(`${API}/warehouses`, form);
      }
      onSaved(isEdit ? `Đã cập nhật kho "${form.name}"` : `Đã thêm kho "${form.name}"`);
    } catch (err) {
      setError(err.response?.data?.error || 'Đã có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px] text-[#1E56A0]">
                {isEdit ? 'edit_square' : 'add_business'}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-slate-800">{isEdit ? 'Chỉnh sửa kho' : 'Thêm kho mới'}</h3>
              <p className="text-xs text-slate-400">{isEdit ? `Mã: ${warehouse.code || warehouse.id}` : 'Thiết lập thông tin kho hàng'}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5 text-red-600 text-sm">
              <span className="material-symbols-outlined text-[16px]">error</span>
              {error}
            </div>
          )}

          {!isEdit && (
            <Field label="Mã kho" required>
              <input
                required value={form.code}
                onChange={e => set('code', e.target.value.toUpperCase())}
                placeholder="Vd: WH-001"
                className={`${inputCls} font-mono`}
              />
            </Field>
          )}

          <Field label="Tên kho" required>
            <input
              required value={form.name}
              onChange={e => set('name', e.target.value)}
              placeholder="Vd: Kho Trung Tâm"
              className={inputCls}
            />
          </Field>

          <Field label="Địa chỉ">
            <input
              value={form.location}
              onChange={e => set('location', e.target.value)}
              placeholder="Vd: 123 Lê Lợi, Quận 1, TP.HCM"
              className={inputCls}
            />
          </Field>

          <Field label="Người quản lý">
            <select
              value={form.manager_id}
              onChange={e => set('manager_id', e.target.value)}
              className={`${inputCls} cursor-pointer`}
            >
              <option value="">— Chưa phân bổ —</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.full_name}</option>
              ))}
            </select>
          </Field>

          {isEdit && (
            <Field label="Trạng thái">
              <select
                value={form.status}
                onChange={e => set('status', e.target.value)}
                className={`${inputCls} cursor-pointer`}
              >
                <option value="Hoạt động">Hoạt động</option>
                <option value="Ngừng hoạt động">Ngừng hoạt động</option>
              </select>
            </Field>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#1E56A0] text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition-colors active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2">
              {loading
                ? <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span> Đang lưu...</>
                : <><span className="material-symbols-outlined text-[16px]">save</span> {isEdit ? 'Lưu thay đổi' : 'Thêm kho'}</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─── Delete Confirm Modal ─────────────────────────────────── */
const DeleteModal = ({ warehouse, onConfirm, onCancel }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-[20px] text-red-500">delete_forever</span>
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Xóa kho hàng?</h3>
          <p className="text-slate-500 text-sm mt-1">
            Kho <span className="font-semibold text-slate-700">{warehouse?.name}</span> sẽ bị xóa vĩnh viễn khỏi hệ thống.
          </p>
        </div>
      </div>
      <div className="flex gap-3 mt-5">
        <button onClick={onCancel}
          className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
          Hủy
        </button>
        <button onClick={onConfirm}
          className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 transition-colors active:scale-95">
          Xóa kho
        </button>
      </div>
    </div>
  </div>
);

/* ─── SettingsScreen ───────────────────────────────────────── */
const SettingsScreen = () => {
  const [activeTab, setActiveTab]       = useState('general');
  const [warehouseData, setWarehouseData] = useState([]);
  const [users, setUsers]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editWarehouse, setEditWarehouse] = useState(null);
  const [deleteWarehouse, setDeleteWarehouse] = useState(null);
  const [toast, setToast]               = useState(null);
  const toastTimer                      = React.useRef(null);

  const showToast = (message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  const fetchWarehouses = async () => {
    try {
      const res = await axios.get(`${API}/warehouses`);
      setWarehouseData(res.data);
    } catch {
      showToast('Không thể tải danh sách kho', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get(`${API}/users`);
      setUsers(res.data);
    } catch { /* silent */ }
  };

  useEffect(() => {
    fetchWarehouses();
    fetchUsers();
    return () => clearTimeout(toastTimer.current);
  }, []);

  /* Toggle trạng thái kho */
  const handleToggleStatus = async (warehouse) => {
    const current = warehouse.status === 'Hoạt động' ? 'ACTIVE' : 'INACTIVE';
    const next    = current === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await axios.patch(`${API}/warehouses/${warehouse.db_id}/status`, { status: next });
      showToast(
        next === 'ACTIVE'
          ? `Đã kích hoạt kho "${warehouse.name}"`
          : `Đã ngừng hoạt động kho "${warehouse.name}"`
      );
      fetchWarehouses();
      window.dispatchEvent(new CustomEvent('warehouses:updated'));
    } catch {
      showToast('Lỗi khi đổi trạng thái kho', 'error');
    }
  };

  /* Xóa kho */
  const handleDelete = async () => {
    try {
      await axios.delete(`${API}/warehouses/${deleteWarehouse.db_id}`);
      showToast(`Đã xóa kho "${deleteWarehouse.name}"`);
      setDeleteWarehouse(null);
      fetchWarehouses();
      window.dispatchEvent(new CustomEvent('warehouses:updated'));
    } catch {
      showToast('Lỗi khi xóa kho', 'error');
      setDeleteWarehouse(null);
    }
  };

  return (
    <div className="flex gap-6 h-full max-w-7xl mx-auto p-6 animate-in fade-in duration-500">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Modal thêm kho */}
      {showAddModal && (
        <WarehouseModal
          mode="add"
          users={users}
          onClose={() => setShowAddModal(false)}
          onSaved={(msg) => { setShowAddModal(false); fetchWarehouses(); showToast(msg); }}
        />
      )}

      {/* Modal sửa kho */}
      {editWarehouse && (
        <WarehouseModal
          mode="edit"
          warehouse={editWarehouse}
          users={users}
          onClose={() => setEditWarehouse(null)}
          onSaved={(msg) => { setEditWarehouse(null); fetchWarehouses(); showToast(msg); }}
        />
      )}

      {/* Modal xác nhận xóa */}
      {deleteWarehouse && (
        <DeleteModal
          warehouse={deleteWarehouse}
          onConfirm={handleDelete}
          onCancel={() => setDeleteWarehouse(null)}
        />
      )}

      {/* Sidebar */}
      <SettingsSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Nội dung chính */}
      <section className="flex-1 flex flex-col gap-6 min-w-0">

        {activeTab === 'general' && <GeneralSettings />}

        {activeTab === 'warehouse' && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 font-manrope">Danh sách Kho</h2>
                <p className="text-slate-500 text-sm">Quản lý các địa điểm lưu kho và phân phối trong toàn hệ thống.</p>
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="bg-[#1E56A0] text-white px-5 py-2.5 rounded-lg flex items-center shadow-md hover:bg-blue-800 transition-all active:scale-95"
              >
                <span className="material-symbols-outlined mr-2 text-[20px]">add</span>
                <span className="font-semibold text-sm">Thêm Kho Mới</span>
              </button>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {loading ? (
                <div className="col-span-2 flex items-center justify-center py-16">
                  <span className="material-symbols-outlined text-4xl text-blue-200 animate-spin">progress_activity</span>
                </div>
              ) : (
                warehouseData.map((item) => (
                  <WarehouseCard
                    key={item.db_id}
                    warehouse={item}
                    onEdit={setEditWarehouse}
                    onDelete={setDeleteWarehouse}
                    onToggleStatus={handleToggleStatus}
                  />
                ))
              )}
              <div
                onClick={() => setShowAddModal(true)}
                className="border-2 border-dashed border-slate-200 p-5 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:border-[#1E56A0] hover:text-[#1E56A0] transition-all cursor-pointer group min-h-[180px]"
              >
                <span className="material-symbols-outlined text-[48px] mb-2 group-hover:scale-110 transition-transform">add_business</span>
                <p className="font-bold">Tạo kho lưu trữ mới</p>
                <p className="text-xs opacity-60">Thiết lập thông số và địa điểm</p>
              </div>
            </div>

            <SystemStats />
          </>
        )}

        {activeTab === 'roles' && <RolesScreen />}

        {(activeTab === 'notifications' || activeTab === 'logs') && (
          <div className="flex flex-col items-center justify-center flex-1 py-20 text-slate-400">
            <span className="material-symbols-outlined text-5xl mb-4 opacity-30">construction</span>
            <p className="font-bold text-slate-500">Tính năng đang phát triển</p>
            <p className="text-sm mt-1">Mục này sẽ sớm được cập nhật</p>
          </div>
        )}

      </section>
    </div>
  );
};

export default SettingsScreen;
