import React, { useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from '../../contexts/AuthContext';

const API = 'http://localhost:5000/api/users';

/* ─── Password strength ──────────────────────────────────── */
const getStrength = (pw) => {
  if (!pw) return null;
  let score = 0;
  if (pw.length >= 8)            score++;
  if (/[A-Z]/.test(pw))         score++;
  if (/[0-9]/.test(pw))         score++;
  if (/[^A-Za-z0-9]/.test(pw))  score++;
  if (score <= 1) return { label: 'Yếu',       color: 'bg-red-400',    w: 'w-1/4' };
  if (score === 2) return { label: 'Trung bình', color: 'bg-orange-400', w: 'w-2/4' };
  if (score === 3) return { label: 'Khá',        color: 'bg-yellow-400', w: 'w-3/4' };
  return                { label: 'Mạnh',         color: 'bg-green-500',  w: 'w-full' };
};

/* ─── PasswordInput ──────────────────────────────────────── */
const PasswordInput = ({ label, name, value, onChange, placeholder, hint }) => {
  const [show, setShow] = useState(false);
  const strength = name === 'newPassword' ? getStrength(value) : null;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full px-4 py-2.5 pr-10 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0] outline-none transition-all"
        />
        <button
          type="button"
          onClick={() => setShow(v => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">{show ? 'visibility_off' : 'visibility'}</span>
        </button>
      </div>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
      {strength && value && (
        <div className="space-y-1 mt-0.5">
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${strength.color} ${strength.w}`} />
          </div>
          <p className={`text-[11px] font-bold ${strength.color.replace('bg-', 'text-')}`}>
            Độ mạnh: {strength.label}
          </p>
        </div>
      )}
    </div>
  );
};

/* ─── AccountSettings ────────────────────────────────────── */
const AccountSettings = ({ onToast }) => {
  const { user, login } = useContext(AuthContext);

  const splitName = (fullName = '') => {
    const parts = fullName.trim().split(' ');
    return {
      firstName: parts[parts.length - 1] || '',
      lastName:  parts.slice(0, parts.length - 1).join(' ') || '',
    };
  };

  const [form, setForm]       = useState(splitName(user?.full_name));
  const [email, setEmail]     = useState(user?.email || '');
  const [passwords, setPass]  = useState({ current: '', newPw: '', confirm: '' });
  const [saving, setSaving]   = useState(false);
  const [nameChanged, setNameChanged]   = useState(false);
  const [passSection, setPassSection]   = useState(false);

  useEffect(() => {
    if (user) {
      setForm(splitName(user.full_name));
      setEmail(user.email || '');
    }
  }, [user]);

  const handleForm = (k, v) => { setForm(f => ({ ...f, [k]: v })); setNameChanged(true); };

  const handleSave = async () => {
    if (passSection) {
      if (!passwords.current) { onToast('Vui lòng nhập mật khẩu hiện tại', 'error'); return; }
      if (passwords.newPw.length < 6) { onToast('Mật khẩu mới phải ít nhất 6 ký tự', 'error'); return; }
      if (passwords.newPw !== passwords.confirm) { onToast('Mật khẩu xác nhận không khớp', 'error'); return; }
    }

    setSaving(true);
    try {
      const fullName = `${form.lastName} ${form.firstName}`.trim();
      await axios.put(`${API}/${user.id}`, {
        full_name:       fullName,
        currentPassword: passSection ? passwords.current : undefined,
        newPassword:     passSection ? passwords.newPw   : undefined,
      });

      login({ ...user, full_name: fullName, email });
      onToast('Cập nhật hồ sơ thành công!', 'success');
      setPass({ current: '', newPw: '', confirm: '' });
      setNameChanged(false);
      setPassSection(false);
    } catch (err) {
      onToast(err.response?.data?.message || 'Lỗi khi lưu thay đổi', 'error');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = nameChanged || passSection;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      {/* Section: Thông tin cá nhân */}
      <div className="px-6 py-5 border-b border-slate-50">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px] text-[#1E56A0]">person</span>
          </div>
          <h3 className="font-bold text-slate-800">Thông tin tài khoản</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Họ và chữ lót</label>
            <input
              value={form.lastName}
              onChange={e => handleForm('lastName', e.target.value)}
              placeholder="Nguyễn Văn"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0] outline-none transition-all"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Tên</label>
            <input
              value={form.firstName}
              onChange={e => handleForm('firstName', e.target.value)}
              placeholder="An"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0] outline-none transition-all"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Tên đăng nhập</label>
            <input
              value={user?.username || ''}
              disabled
              className="w-full px-4 py-2.5 border border-slate-100 rounded-lg text-sm bg-slate-50 text-slate-400 font-mono cursor-not-allowed"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Email</label>
            <input
              value={email}
              onChange={e => { setEmail(e.target.value); setNameChanged(true); }}
              placeholder="email@congty.com"
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-100 focus:border-[#1E56A0] outline-none transition-all"
            />
          </div>
        </div>
      </div>

      {/* Section: Bảo mật */}
      <div className="px-6 py-5">
        <button
          type="button"
          onClick={() => setPassSection(v => !v)}
          className="flex items-center justify-between w-full mb-1"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px] text-[#1E56A0]">lock</span>
            </div>
            <h3 className="font-bold text-slate-800">Bảo mật</h3>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span className="text-xs">{passSection ? 'Thu gọn' : 'Đổi mật khẩu'}</span>
            <span className={`material-symbols-outlined text-[18px] transition-transform ${passSection ? 'rotate-180' : ''}`}>
              expand_more
            </span>
          </div>
        </button>

        {passSection && (
          <div className="space-y-4 pt-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <PasswordInput
              label="Mật khẩu hiện tại"
              name="current"
              value={passwords.current}
              onChange={e => setPass(p => ({ ...p, current: e.target.value }))}
              placeholder="Nhập mật khẩu hiện tại để xác nhận"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <PasswordInput
                label="Mật khẩu mới"
                name="newPw"
                value={passwords.newPw}
                onChange={e => setPass(p => ({ ...p, newPw: e.target.value }))}
                hint="Tối thiểu 6 ký tự"
              />
              <PasswordInput
                label="Xác nhận mật khẩu mới"
                name="confirm"
                value={passwords.confirm}
                onChange={e => setPass(p => ({ ...p, confirm: e.target.value }))}
              />
            </div>
            {passwords.newPw && passwords.confirm && passwords.newPw !== passwords.confirm && (
              <div className="flex items-center gap-2 text-red-500 text-xs font-medium">
                <span className="material-symbols-outlined text-[15px]">error</span>
                Mật khẩu xác nhận không khớp
              </div>
            )}
            {passwords.newPw && passwords.confirm && passwords.newPw === passwords.confirm && (
              <div className="flex items-center gap-2 text-green-600 text-xs font-medium">
                <span className="material-symbols-outlined text-[15px]">check_circle</span>
                Mật khẩu khớp nhau
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer: Save */}
      <div className="px-6 py-4 border-t border-slate-50 bg-slate-50/30 flex items-center justify-between">
        <p className="text-xs text-slate-400">
          {hasChanges
            ? <span className="text-amber-600 font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">edit</span>
                Có thay đổi chưa lưu
              </span>
            : 'Thông tin hồ sơ của bạn'}
        </p>
        <button
          onClick={handleSave}
          disabled={saving || !hasChanges}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
            hasChanges
              ? 'bg-[#1E56A0] text-white hover:bg-blue-800 active:scale-95 shadow-md shadow-blue-100'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          {saving
            ? <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span> Đang lưu...</>
            : <><span className="material-symbols-outlined text-[16px]">save</span> Lưu thay đổi</>}
        </button>
      </div>
    </div>
  );
};

export default AccountSettings;
