import React, { useState, useEffect, useCallback } from 'react';

const API = 'http://localhost:5000/api/users';

const MODULES = [
  { id: 'PRODUCT',  label: 'Sản phẩm',    icon: 'inventory_2' },
  { id: 'AUDIT',    label: 'Kiểm kê',     icon: 'fact_check'  },
  { id: 'TRANSFER', label: 'Chuyển kho',  icon: 'swap_horiz'  },
  { id: 'REPORT',   label: 'Báo cáo',     icon: 'bar_chart'   },
  { id: 'SETTINGS', label: 'Cài đặt',     icon: 'settings'    },
];

const PERM_COLS = [
  { key: 'can_view',   label: 'Xem'  },
  { key: 'can_create', label: 'Thêm' },
  { key: 'can_edit',   label: 'Sửa'  },
  { key: 'can_delete', label: 'Xóa'  },
];

const defaultPermissions = () =>
  MODULES.map(m => ({ module: m.id, can_view: 1, can_create: 0, can_edit: 0, can_delete: 0 }));

/* ─── Avatar initials ─────────────────────────────────────── */
const Avatar = ({ name, size = 'md' }) => {
  const initials = name?.split(' ').slice(-2).map(w => w[0]).join('').toUpperCase() || '?';
  const colors = ['bg-blue-500', 'bg-indigo-500', 'bg-emerald-500', 'bg-rose-500', 'bg-amber-500', 'bg-purple-500'];
  const color = colors[name?.charCodeAt(0) % colors.length] || 'bg-slate-400';
  const sz = size === 'lg' ? 'w-12 h-12 text-base' : 'w-9 h-9 text-sm';
  return (
    <div className={`${sz} ${color} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {initials}
    </div>
  );
};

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

/* ─── Create Account Modal ────────────────────────────────── */
const CreateModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({ full_name: '', username: '', email: '', password: '', role: 'STAFF' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.username.trim() || !form.password.trim()) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }
    if (form.password.length < 6) { setError('Mật khẩu phải có ít nhất 6 ký tự'); return; }
    setLoading(true); setError('');
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px] text-[#1E56A0]">person_add</span>
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Tạo tài khoản mới</h3>
              <p className="text-xs text-slate-400">Thêm nhân viên vào hệ thống</p>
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

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">
              Họ và tên <span className="text-red-500">*</span>
            </label>
            <input
              required value={form.full_name}
              onChange={e => set('full_name', e.target.value)}
              placeholder="Vd: Nguyễn Văn A"
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">
                Tên đăng nhập <span className="text-red-500">*</span>
              </label>
              <input
                required value={form.username}
                onChange={e => set('username', e.target.value.toLowerCase().replace(/\s/g, '_'))}
                placeholder="vd: nv_anna"
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Vai trò</label>
              <select
                value={form.role} onChange={e => set('role', e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#1E56A0] cursor-pointer"
              >
                <option value="STAFF">Nhân viên</option>
                <option value="ADMIN">Quản trị viên</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">Email</label>
            <input
              type="email" value={form.email}
              onChange={e => set('email', e.target.value)}
              placeholder="nhanvien@congty.com"
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wide mb-1.5">
              Mật khẩu <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                required type={showPass ? 'text' : 'password'} value={form.password}
                onChange={e => set('password', e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 pr-10 text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all"
              />
              <button type="button" onClick={() => setShowPass(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <span className="material-symbols-outlined text-[18px]">{showPass ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>

          {/* Role preview */}
          <div className={`rounded-xl p-3 flex items-start gap-3 ${form.role === 'ADMIN' ? 'bg-blue-50 border border-blue-100' : 'bg-slate-50 border border-slate-100'}`}>
            <span className={`material-symbols-outlined text-[20px] mt-0.5 ${form.role === 'ADMIN' ? 'text-[#1E56A0]' : 'text-slate-400'}`}>
              {form.role === 'ADMIN' ? 'admin_panel_settings' : 'badge'}
            </span>
            <div>
              <p className="text-xs font-bold text-slate-700">{form.role === 'ADMIN' ? 'Quản trị viên' : 'Nhân viên'}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {form.role === 'ADMIN'
                  ? 'Toàn quyền truy cập — có thể xem, thêm, sửa, xóa tất cả module'
                  : 'Quyền hạn chế — chỉ xem, không thể tạo/sửa/xóa (có thể điều chỉnh sau)'}
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#1E56A0] text-white rounded-xl text-sm font-bold hover:bg-blue-800 transition-colors active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2">
              {loading ? (
                <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span> Đang tạo...</>
              ) : (
                <><span className="material-symbols-outlined text-[16px]">person_add</span> Tạo tài khoản</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─── Delete Confirm Modal ─────────────────────────────────── */
const DeleteModal = ({ user, onConfirm, onCancel }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-[20px] text-red-500">person_remove</span>
        </div>
        <div>
          <h3 className="font-bold text-slate-800">Xóa tài khoản?</h3>
          <p className="text-slate-500 text-sm mt-1">
            Tài khoản <span className="font-semibold text-slate-700">{user?.full_name}</span> sẽ bị xóa vĩnh viễn.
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
          Xóa tài khoản
        </button>
      </div>
    </div>
  </div>
);

/* ─── Permission Matrix ────────────────────────────────────── */
const PermissionMatrix = ({ userId, userName, userRole, onSaved }) => {
  const [perms, setPerms] = useState(defaultPermissions());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    fetch(`${API}/${userId}/permissions`)
      .then(r => r.json())
      .then(data => {
        if (data.length > 0) {
          setPerms(MODULES.map(m => {
            const found = data.find(d => d.module === m.id);
            return found || { module: m.id, can_view: 1, can_create: 0, can_edit: 0, can_delete: 0 };
          }));
        } else {
          setPerms(defaultPermissions());
        }
        setHasChanges(false);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  const toggle = (moduleId, key) => {
    setPerms(prev => prev.map(p => {
      if (p.module !== moduleId) return p;
      const newVal = p[key] ? 0 : 1;
      // Nếu bật can_view = false thì tắt hết
      if (key === 'can_view' && newVal === 0) {
        return { ...p, can_view: 0, can_create: 0, can_edit: 0, can_delete: 0 };
      }
      // Nếu bật can_create/edit/delete thì tự bật can_view
      if (key !== 'can_view' && newVal === 1) {
        return { ...p, [key]: 1, can_view: 1 };
      }
      return { ...p, [key]: newVal };
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/${userId}/permissions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: perms }),
      });
      if (!res.ok) throw new Error();
      setHasChanges(false);
      onSaved('success', `Đã lưu quyền cho ${userName}`);
    } catch {
      onSaved('error', 'Lỗi khi lưu quyền');
    } finally {
      setSaving(false);
    }
  };

  const CheckBox = ({ checked, onChange, disabled }) => (
    <button
      onClick={disabled ? undefined : onChange}
      disabled={disabled}
      className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${
        checked
          ? 'bg-[#1E56A0] border-[#1E56A0]'
          : 'border-slate-200 hover:border-slate-400'
      } ${disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {checked && <span className="material-symbols-outlined text-[14px] text-white">check</span>}
    </button>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <span className="material-symbols-outlined text-4xl text-blue-300 animate-spin">progress_activity</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="text-left py-3 px-4 font-bold text-slate-600 text-xs uppercase tracking-wide">Module</th>
              {PERM_COLS.map(col => (
                <th key={col.key} className="text-center py-3 px-4 font-bold text-slate-600 text-xs uppercase tracking-wide w-20">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {MODULES.map((mod, i) => {
              const p = perms[i] || { can_view: 0, can_create: 0, can_edit: 0, can_delete: 0 };
              return (
                <tr key={mod.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                        <span className="material-symbols-outlined text-[15px] text-[#1E56A0]">{mod.icon}</span>
                      </div>
                      <span className="font-medium text-slate-700">{mod.label}</span>
                    </div>
                  </td>
                  {PERM_COLS.map(col => (
                    <td key={col.key} className="py-3.5 px-4 text-center">
                      <div className="flex justify-center">
                        <CheckBox
                          checked={!!p[col.key]}
                          onChange={() => toggle(mod.id, col.key)}
                          disabled={userRole === 'ADMIN'}
                        />
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {userRole === 'ADMIN' && (
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
          <span className="material-symbols-outlined text-[18px] text-[#1E56A0]">admin_panel_settings</span>
          <p className="text-xs text-blue-700 font-medium">
            Quản trị viên luôn có toàn quyền — không thể giới hạn
          </p>
        </div>
      )}

      {userRole !== 'ADMIN' && (
        <button
          onClick={handleSave}
          disabled={!hasChanges || saving}
          className={`self-end flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
            hasChanges
              ? 'bg-[#1E56A0] text-white hover:bg-blue-800 active:scale-95 shadow-md shadow-blue-100'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">{saving ? 'progress_activity' : 'save'}</span>
          {saving ? 'Đang lưu...' : 'Lưu quyền'}
        </button>
      )}
    </div>
  );
};

/* ─── Main RolesScreen ─────────────────────────────────────── */
const RolesScreen = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');
  const toastTimer = React.useRef(null);

  const showToast = useCallback((type, message) => {
    clearTimeout(toastTimer.current);
    setToast({ type, message });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch(API);
      const data = await res.json();
      setUsers(data);
    } catch {
      showToast('error', 'Không thể tải danh sách nhân viên');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    return () => clearTimeout(toastTimer.current);
  }, []);

  const handleRoleChange = async (user, newRole) => {
    try {
      const res = await fetch(`${API}/${user.id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) throw new Error();
      showToast('success', `Đã đổi vai trò ${user.full_name} thành ${newRole === 'ADMIN' ? 'Quản trị viên' : 'Nhân viên'}`);
      fetchUsers();
      if (selectedUser?.id === user.id) setSelectedUser(prev => ({ ...prev, role: newRole }));
    } catch {
      showToast('error', 'Lỗi khi đổi vai trò');
    }
  };

  const handleStatusToggle = async (user) => {
    const newStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await fetch(`${API}/${user.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error();
      showToast('success', `${user.full_name} ${newStatus === 'ACTIVE' ? 'đã được kích hoạt' : 'đã bị vô hiệu hóa'}`);
      fetchUsers();
      if (selectedUser?.id === user.id) setSelectedUser(prev => ({ ...prev, status: newStatus }));
    } catch {
      showToast('error', 'Lỗi khi đổi trạng thái');
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`${API}/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      showToast('success', `Đã xóa tài khoản ${deleteTarget.full_name}`);
      if (selectedUser?.id === deleteTarget.id) setSelectedUser(null);
      setDeleteTarget(null);
      fetchUsers();
    } catch {
      showToast('error', 'Lỗi khi xóa tài khoản');
      setDeleteTarget(null);
    }
  };

  const filtered = users.filter(u =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === 'ADMIN').length,
    active: users.filter(u => u.status === 'ACTIVE').length,
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      <Toast toast={toast} onClose={() => setToast(null)} />
      {showCreate && (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            fetchUsers();
            showToast('success', 'Tạo tài khoản thành công!');
          }}
        />
      )}
      {deleteTarget && (
        <DeleteModal user={deleteTarget} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 font-manrope">Phân quyền & Tài khoản</h2>
          <p className="text-slate-500 text-sm mt-1">Quản lý nhân viên, vai trò và quyền truy cập từng module.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#1E56A0] text-white rounded-xl font-bold text-sm hover:bg-blue-800 transition-all active:scale-95 shadow-md shadow-blue-100"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          Tạo tài khoản
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Tổng tài khoản', value: stats.total, icon: 'group', color: 'text-[#1E56A0] bg-blue-50' },
          { label: 'Quản trị viên',  value: stats.admins, icon: 'admin_panel_settings', color: 'text-purple-600 bg-purple-50' },
          { label: 'Đang hoạt động', value: stats.active, icon: 'check_circle', color: 'text-green-600 bg-green-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
              <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
            </div>
            <div>
              <p className="text-2xl font-black text-slate-800">{s.value}</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main layout: list + detail */}
      <div className="flex gap-5">
        {/* Left: User list */}
        <div className="w-80 flex-shrink-0 flex flex-col gap-3">
          {/* Search */}
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">search</span>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Tìm nhân viên..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>

          {/* List */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <span className="material-symbols-outlined text-3xl text-blue-300 animate-spin">progress_activity</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                <span className="material-symbols-outlined text-4xl mb-2 opacity-30">person_search</span>
                <p className="text-sm">Không tìm thấy nhân viên</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {filtered.map(u => (
                  <button
                    key={u.id}
                    onClick={() => setSelectedUser(u)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-all hover:bg-slate-50 ${
                      selectedUser?.id === u.id ? 'bg-blue-50 border-l-[3px] border-[#1E56A0]' : ''
                    }`}
                  >
                    <div className="relative">
                      <Avatar name={u.full_name} />
                      <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                        u.status === 'ACTIVE' ? 'bg-green-500' : 'bg-slate-300'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${selectedUser?.id === u.id ? 'text-[#1E56A0]' : 'text-slate-800'}`}>
                        {u.full_name}
                      </p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                      u.role === 'ADMIN'
                        ? 'bg-purple-50 text-purple-600'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {u.role === 'ADMIN' ? 'ADMIN' : 'STAFF'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Detail panel */}
        <div className="flex-1 min-w-0">
          {!selectedUser ? (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm h-full flex flex-col items-center justify-center py-20 text-slate-400">
              <span className="material-symbols-outlined text-5xl mb-3 opacity-20">manage_accounts</span>
              <p className="font-semibold text-slate-500">Chọn một tài khoản để xem quyền</p>
              <p className="text-sm mt-1">Hoặc tạo tài khoản mới bên trên</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
              {/* User info header */}
              <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar name={selectedUser.full_name} size="lg" />
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">{selectedUser.full_name}</h3>
                    {selectedUser.email && <p className="text-slate-400 text-xs mt-0.5">{selectedUser.email}</p>}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
                  {/* Role toggle */}
                  <select
                    value={selectedUser.role}
                    onChange={e => handleRoleChange(selectedUser, e.target.value)}
                    className="text-xs font-bold border border-slate-200 rounded-lg px-3 py-1.5 outline-none focus:border-[#1E56A0] cursor-pointer bg-white text-slate-700"
                  >
                    <option value="STAFF">Nhân viên</option>
                    <option value="ADMIN">Quản trị viên</option>
                  </select>

                  {/* Status toggle */}
                  <button
                    onClick={() => handleStatusToggle(selectedUser)}
                    className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border transition-all ${
                      selectedUser.status === 'ACTIVE'
                        ? 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${selectedUser.status === 'ACTIVE' ? 'bg-green-500' : 'bg-slate-400'}`} />
                    {selectedUser.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã vô hiệu'}
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => setDeleteTarget(selectedUser)}
                    className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg border border-red-100 bg-red-50 text-red-500 hover:bg-red-100 transition-all"
                  >
                    <span className="material-symbols-outlined text-[15px]">delete</span>
                    Xóa
                  </button>
                </div>
              </div>

              {/* Permissions */}
              <div className="px-6 py-5">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-[18px] text-[#1E56A0]">lock</span>
                  <h4 className="font-bold text-slate-700 text-sm">Quyền truy cập module</h4>
                </div>
                <PermissionMatrix
                  key={selectedUser.id}
                  userId={selectedUser.id}
                  userName={selectedUser.full_name}
                  userRole={selectedUser.role}
                  onSaved={(type, msg) => showToast(type, msg)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RolesScreen;
