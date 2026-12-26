<?php defined('BASEPATH') OR exit('No direct script access allowed'); ?>
<div class="space-y-6">
    <div>
        <h1 class="font-display text-2xl font-bold text-slate-900">Ringkasan Eksekutif</h1>
        <p class="text-sm text-slate-500 mt-1">Pemantauan status dan lead time seluruh dokumen RPRK dari database MySQL</p>
    </div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white rounded-xl border border-slate-200 p-5"><div class="text-xs font-medium text-slate-500">Total Dokumen</div><div class="font-mono text-3xl font-bold text-slate-900 mt-1"><?= (int)$stats['total'] ?></div><div class="text-[11px] text-slate-400 mt-1"><?= count($stats['units']) ?> unit counterpart</div></div>
        <div class="bg-white rounded-xl border border-slate-200 p-5"><div class="text-xs font-medium text-slate-500">Selesai (Done)</div><div class="font-mono text-3xl font-bold text-emerald-700 mt-1"><?= (int)$stats['done'] ?></div><div class="text-[11px] text-emerald-700 mt-1"><?= (int)$stats['completion_pct'] ?>% penyelesaian</div></div>
        <div class="bg-white rounded-xl border border-slate-200 p-5"><div class="text-xs font-medium text-slate-500">Berjalan (On Going)</div><div class="font-mono text-3xl font-bold text-blue-700 mt-1"><?= (int)$stats['on_going'] ?></div><div class="text-[11px] text-slate-400 mt-1"><?= (int)$stats['pending'] ?> menunggu review</div></div>
        <div class="bg-white rounded-xl border border-slate-200 p-5"><div class="text-xs font-medium text-slate-500">Rata-rata Lead Time</div><div class="font-mono text-3xl font-bold text-slate-900 mt-1"><?= html_escape($stats['avg_lead_time']) ?><span class="text-sm font-normal text-slate-500 ml-1">hari</span></div></div>
    </div>
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div class="xl:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between"><h2 class="font-display text-sm font-semibold">Dokumen RPRK Terbaru</h2><a href="<?= site_url('data-rprk') ?>" class="text-xs font-semibold text-blue-700 hover:underline">Lihat semua →</a></div>
            <div class="overflow-x-auto"><table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-600 border-b border-slate-200"><tr><th class="px-4 py-2.5">ID</th><th class="px-4 py-2.5">Judul</th><th class="px-3 py-2.5">Unit</th><th class="px-3 py-2.5">Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    <?php foreach ($records as $r): $st = derive_rprk_status($r); ?>
                    <tr class="hover:bg-slate-50">
                        <td class="px-4 py-2.5 font-mono whitespace-nowrap"><a href="<?= site_url('rprk/detail/' . rawurlencode($r->id)) ?>" class="hover:text-blue-700"><?= html_escape($r->id) ?></a></td>
                        <td class="px-4 py-2.5 max-w-md truncate"><?= html_escape($r->judul) ?></td>
                        <td class="px-3 py-2.5 text-slate-600 whitespace-nowrap"><?= html_escape($r->counterpart ?: '—') ?></td>
                        <td class="px-3 py-2.5 whitespace-nowrap font-semibold <?= $st === 'Done' ? 'text-emerald-700' : ($st === 'On Going' ? 'text-blue-700' : 'text-amber-700') ?>"><?= html_escape(status_label_id($st)) ?></td>
                    </tr>
                    <?php endforeach; ?>
                </tbody>
            </table></div>
        </div>
        <div class="xl:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div class="px-5 py-3.5 border-b border-slate-200"><h2 class="font-display text-sm font-semibold">Aktivitas Terbaru</h2></div>
            <div class="divide-y divide-slate-100 text-xs">
                <?php if (empty($activities)): ?><p class="px-5 py-6 text-slate-400 text-center">Belum ada aktivitas tercatat.</p><?php else: foreach ($activities as $a): ?>
                <div class="px-5 py-3"><span class="font-semibold"><?= html_escape($a->aktor) ?></span> <?= html_escape($a->aksi) ?> <span class="font-mono"><?= html_escape($a->target) ?></span><div class="text-[11px] text-slate-400 mt-0.5"><?= html_escape($a->created_at) ?></div></div>
                <?php endforeach; endif; ?>
            </div>
        </div>
    </div>
</div>
