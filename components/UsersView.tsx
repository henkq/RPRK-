'use client';

import { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Check,
  Minus,
  Edit3,
  Trash2,
  X,
  Save,
  UserCheck,
} from 'lucide-react';
import { AppUser, UserRole } from '@/lib/types';
import { ROLE_DESCRIPTIONS, ROLE_PERMISSIONS } from '@/lib/users-data';
import { getInitials } from '@/lib/rprk-utils';

interface UsersViewProps {
  users: AppUser[];
  activeUser: AppUser;
  canManageUsers: boolean;
  onAddUser: (user: AppUser) => void;
  onUpdateUser: (user: AppUser) => void;
  onDeleteUser: (id: string) => void;
  onSwitchUser: (id: string) => void;
}

const ROLES: UserRole[] = [
  'Administrator',
  'Reviewer RQM',
  'Koordinator Lini Pertama',
  'Eksekutif',
];

export default function UsersView({
  users,
  activeUser,
  canManageUsers,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onSwitchUser,
}: UsersViewProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [formNama, setFormNama] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('Reviewer RQM');
  const [formUnit, setFormUnit] = useState('RQM Group');
  const [formJabatan, setFormJabatan] = useState('');
  const [formStatus, setFormStatus] = useState<'Aktif' | 'Nonaktif'>('Aktif');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.nama} ${u.email} ${u.unit} ${u.jabatan} ${u.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter]);

  function openCreate() {
    setEditingUser(null);
    setFormNama('');
    setFormEmail('');
    setFormRole('Reviewer RQM');
    setFormUnit('RQM Group');
    setFormJabatan('');
    setFormStatus('Aktif');
    setModalOpen(true);
  }

  function openEdit(u: AppUser) {
    setEditingUser(u);
    setFormNama(u.nama);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormUnit(u.unit);
    setFormJabatan(u.jabatan);
    setFormStatus(u.status);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!formNama.trim() || !formEmail.trim()) return;
    if (editingUser) {
      onUpdateUser({
        ...editingUser,
        nama: formNama.trim(),
        email: formEmail.trim(),
        role: formRole,
        unit: formUnit.trim(),
        jabatan: formJabatan.trim(),
        status: formStatus,
      });
    } else {
      const nextNum = users.length + 1;
      onAddUser({
        id: `USR-${String(nextNum).padStart(3, '0')}`,
        nama: formNama.trim(),
        email: formEmail.trim(),
        role: formRole,
        unit: formUnit.trim() || 'RQM Group',
        jabatan: formJabatan.trim() || 'Staf Analis Risiko',
        status: formStatus,
        terakhirAktif: new Date().toISOString(),
      });
    }
    setModalOpen(false);
  }

  const activeCount = users.filter((u) => u.status === 'Aktif').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Manajemen Pengguna & Hak Akses
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {activeCount} pengguna aktif dari {users.length} akun terdaftar · Sesi saat ini:{' '}
            <strong className="text-slate-800">{activeUser.nama}</strong> ({activeUser.role})
          </p>
        </div>

        {canManageUsers && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Tambah Pengguna
          </button>
        )}
      </div>

      {!canManageUsers && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-800">
          Anda sedang masuk sebagai <strong>{activeUser.role}</strong>. Fitur tambah, ubah, dan hapus pengguna hanya tersedia untuk peran <strong>Administrator</strong>. Anda dapat mengganti sesi simulasi melalui tombol profil di kiri bawah atau kolom Aksi di bawah.
        </div>
      )}

      {/* User Directory Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, atau unit..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter peran"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
          >
            <option value="all">Semua Peran</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[12px] font-medium text-slate-500">
                <th className="px-5 py-3">Pengguna</th>
                <th className="px-3 py-3 whitespace-nowrap">Peran</th>
                <th className="px-3 py-3 whitespace-nowrap">Unit / Jabatan</th>
                <th className="px-3 py-3 whitespace-nowrap">Status</th>
                <th className="px-3 py-3 whitespace-nowrap">Terakhir Aktif</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const isSelf = u.id === activeUser.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-semibold text-slate-700">
                          {getInitials(u.nama)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900">
                            {u.nama}
                            {isSelf && (
                              <span className="ml-2 text-[11px] font-normal text-blue-700">
                                · Sesi Anda
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {u.role}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <p className="text-xs font-medium text-slate-800">{u.unit}</p>
                      <p className="text-[11px] text-slate-500">{u.jabatan}</p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          u.status === 'Aktif' ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {new Date(u.terakhirAktif).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {deleteConfirmId === u.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteUser(u.id);
                              setDeleteConfirmId(null);
                            }}
                            className="rounded bg-red-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-red-700"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(null)}
                            className="rounded px-1.5 py-1 text-[11px] text-slate-600 hover:bg-slate-200"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          {u.status === 'Aktif' && !isSelf && (
                            <button
                              type="button"
                              onClick={() => onSwitchUser(u.id)}
                              title="Simulasikan sesi sebagai pengguna ini"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <UserCheck className="h-3 w-3" />
                              Gunakan Sesi
                            </button>
                          )}
                          {canManageUsers && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(u)}
                                title="Edit pengguna"
                                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(u.id)}
                                  title="Hapus pengguna"
                                  className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Permissions Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-[15px] font-semibold text-slate-900">
            Matriks Hak Akses (Role-Based Access Control)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Perizinan aktif diterapkan langsung pada seluruh fitur aplikasi sesuai peran pengguna yang sedang digunakan
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 font-medium text-slate-500">
                <th className="px-5 py-3 min-w-[200px]">Peran & Deskripsi</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Lihat Data</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Tambah RPRK</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Edit & Status</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Hapus RPRK</th>
                <th className="px-3 py-3 text-center whitespace-nowrap">Ekspor Laporan</th>
                <th className="px-5 py-3 text-center whitespace-nowrap">Kelola Pengguna</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ROLES.map((role) => {
                const perm = ROLE_PERMISSIONS[role];
                const renderFlag = (allowed: boolean) =>
                  allowed ? (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </span>
                  ) : (
                    <span className="inline-flex h-6 w-6 items-center justify-center text-slate-300">
                      <Minus className="h-3.5 w-3.5" />
                    </span>
                  );

                return (
                  <tr
                    key={role}
                    className={
                      activeUser.role === role ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'
                    }
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">
                        {role}
                        {activeUser.role === role && (
                          <span className="ml-2 text-[11px] font-normal text-blue-700">
                            · Aktif
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 max-w-sm">
                        {ROLE_DESCRIPTIONS[role]}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-center">{renderFlag(perm.canView)}</td>
                    <td className="px-3 py-3 text-center">{renderFlag(perm.canCreate)}</td>
                    <td className="px-3 py-3 text-center">{renderFlag(perm.canEdit)}</td>
                    <td className="px-3 py-3 text-center">{renderFlag(perm.canDelete)}</td>
                    <td className="px-3 py-3 text-center">{renderFlag(perm.canExport)}</td>
                    <td className="px-5 py-3 text-center">
                      {renderFlag(perm.canManageUsers)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                {editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Peran</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) =>
                      setFormStatus(e.target.value as 'Aktif' | 'Nonaktif')
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Unit</label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    value={formJabatan}
                    onChange={(e) => setFormJabatan(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
