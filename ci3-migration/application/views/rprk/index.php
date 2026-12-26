<?php defined('BASEPATH') OR exit('No direct script access allowed'); ?>
<div class="space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 class="font-display text-2xl font-bold text-slate-900">Data RPRK</h1><p class="text-sm text-slate-500 mt-0.5"><?= count($records) ?> dokumen ditampilkan dari <?= (int)$stats['total'] ?> total data</p></div>
        <?php if ($perms['create']): ?><a href="<?= site_url('input-rprk') ?>" class="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800">+ Input RPRK Baru</a><?php endif; ?>
    </div>
    <form method="get" action="<?= site_url('data-rprk') ?>" class="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <input type="text" name="q" value="<?= html_escape($filters['search']) ?>" placeholder="Cari ID, judul, ND, PIC..." class="lg:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <select name="status" class="rounded-lg border border-slate-300 px-3 py-2 bg-white">
            <option value="all" <?= $filters['status'] === 'all' ? 'selected' : '' ?>>Semua Status</option>
            <option value="Done" <?= $filters['status'] === 'Done' ? 'selected' : '' ?>>Selesai</option>
            <option value="On Going" <?= $filters['status'] === 'On Going' ? 'selected' : '' ?>>Berjalan</option>
            <option value="Pending" <?= $filters['status'] === 'Pending' ? 'selected' : '' ?>>Menunggu</option>
        </select>
        <select name="unit" class="rounded-lg border border-slate-300 px-3 py-2 bg-white">
            <option value="all">Semua Unit</option>
            <?php foreach ($stats['units'] as $u): ?><option value="<?= html_escape($u) ?>" <?= $filters['counterpart'] === $u ? 'selected' : '' ?>><?= html_escape($u) ?></option><?php endforeach; ?>
        </select>
        <button type="submit" class="rounded-lg bg-blue-700 text-white font-semibold px-4 py-2 hover:bg-blue-800">Terapkan Filter</button>
    </form>
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-left text-xs">
        <thead class="bg-slate-900 text-white"><tr><th class="px-4 py-3">ID</th><th class="px-4 py-3">Judul Kajian RPRK</th><th class="px-3 py-3">Unit</th><th class="px-3 py-3">Target</th><th class="px-3 py-3 text-right">LT (hr)</th><th class="px-3 py-3">Status</th><th class="px-4 py-3 text-right">Aksi</th></tr></thead>
        <tbody class="divide-y divide-slate-100">
            <?php if (empty($records)): ?><tr><td colspan="7" class="px-4 py-10 text-center text-slate-400">Tidak ada data sesuai filter.</td></tr>
            <?php else: foreach ($records as $r): $st = derive_rprk_status($r); $mit_n = $mit_counts[$r->id] ?? 0; ?>
            <tr class="hover:bg-slate-50">
                <td class="px-4 py-3 font-mono font-semibold whitespace-nowrap"><?= html_escape($r->id) ?></td>
                <td class="px-4 py-3 max-w-md"><a href="<?= site_url('rprk/detail/' . rawurlencode($r->id)) ?>" class="font-medium hover:text-blue-700"><?= html_escape($r->judul) ?></a>
                    <div class="text-[11px] text-slate-500 mt-0.5"><?php if ($r->nota_dinas_permohonan): ?>ND: <?= html_escape($r->nota_dinas_permohonan) ?> <?php endif; ?><?php if ($mit_n > 0): ?><span class="text-emerald-700 font-medium">· <?= (int)$mit_n ?> risiko mitigasi</span><?php endif; ?></div>
                </td>
                <td class="px-3 py-3 text-slate-600 whitespace-nowrap"><?= html_escape($r->counterpart ?: '—') ?></td>
                <td class="px-3 py-3 font-mono text-slate-600 whitespace-nowrap"><?= html_escape($r->target_penyelesaian ?: '—') ?></td>
                <td class="px-3 py-3 font-mono text-right whitespace-nowrap"><?= $r->lead_time_hari !== NULL ? (int)$r->lead_time_hari : '—' ?></td>
                <td class="px-3 py-3 whitespace-nowrap font-semibold <?= $st === 'Done' ? 'text-emerald-700' : ($st === 'On Going' ? 'text-blue-700' : 'text-amber-700') ?>"><?= html_escape(status_label_id($st)) ?></td>
                <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
                    <a href="<?= site_url('rprk/detail/' . rawurlencode($r->id)) ?>" class="text-blue-700 hover:underline font-medium">Detail</a>
                    <?php if ($perms['edit']): ?><a href="<?= site_url('rprk/edit/' . rawurlencode($r->id)) ?>" class="text-slate-700 hover:underline font-medium">Ubah</a><?php endif; ?>
                    <?php if ($perms['delete']): ?><?= form_open('rprk/delete/' . rawurlencode($r->id), array('class' => 'inline', 'onsubmit' => "return confirm('Hapus " . html_escape($r->id) . "?')")) ?><button type="submit" class="text-rose-600 hover:underline font-medium">Hapus</button><?= form_close() ?><?php endif; ?>
                </td>
            </tr>
            <?php endforeach; endif; ?>
        </tbody>
    </table></div></div>
</div>
