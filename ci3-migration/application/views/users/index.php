<?php defined('BASEPATH') OR exit('No direct script access allowed'); ?>
<div class="space-y-6">
    <div><h1 class="font-display text-2xl font-bold text-slate-900">Manajemen Pengguna (RBAC)</h1><p class="text-sm text-slate-500 mt-1">Kelola akun, peran akses, dan status pengguna</p></div>
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div class="xl:col-span-4 bg-white rounded-xl border border-slate-200 p-5">
            <h2 class="font-display text-sm font-semibold mb-4">Tambah Pengguna Baru</h2>
            <?= form_open('pengguna/store', array('class' => 'space-y-3 text-xs')) ?>
                <div><label class="block font-semibold mb-1">Nama *</label><input type="text" name="nama" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">Email *</label><input type="email" name="email" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">Kata Sandi (min. 6) *</label><input type="password" name="password" minlength="6" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">Peran</label><select name="role" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"><option>Administrator</option><option selected>Reviewer RQM</option><option>Koordinator Lini Pertama</option><option>Eksekutif</option></select></div>
                <div class="grid grid-cols-2 gap-2"><div><label class="block font-semibold mb-1">Unit</label><input name="unit" value="RQM Group" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div><div><label class="block font-semibold mb-1">Jabatan</label><input name="jabatan" value="Risk Analyst" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div></div>
                <button type="submit" class="w-full rounded-lg bg-slate-900 text-white py-2.5 font-semibold">Simpan Pengguna</button>
            <?= form_close() ?>
        </div>
        <div class="xl:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-left text-xs">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600"><tr><th class="px-4 py-3">Nama &amp; Email</th><th class="px-3 py-3">Peran</th><th class="px-3 py-3">Unit</th><th class="px-3 py-3">Status</th><th class="px-4 py-3 text-right">Aksi</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                <?php foreach ($users as $u): ?>
                <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><div class="font-semibold"><?= html_escape($u->nama) ?></div><div class="text-slate-500"><?= html_escape($u->email) ?></div></td>
                    <td class="px-3 py-3"><?= html_escape($u->role) ?></td><td class="px-3 py-3"><?= html_escape($u->unit) ?></td>
                    <td class="px-3 py-3 font-semibold <?= $u->status === 'Aktif' ? 'text-emerald-700' : 'text-slate-400' ?>"><?= html_escape($u->status) ?></td>
                    <td class="px-4 py-3 text-right"><?php if ($u->id !== $this->session->userdata('rprk_user_id')): ?><?= form_open('pengguna/delete/' . rawurlencode($u->id), array('class' => 'inline', 'onsubmit' => "return confirm('Hapus pengguna ini?')")) ?><button type="submit" class="text-rose-600 hover:underline font-semibold">Hapus</button><?= form_close() ?><?php else: ?><span class="text-slate-400">Aktif</span><?php endif; ?></td>
                </tr>
                <?php endforeach; ?>
            </tbody>
        </table></div></div>
    </div>
</div>
