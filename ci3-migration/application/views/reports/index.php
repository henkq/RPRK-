<?php defined('BASEPATH') OR exit('No direct script access allowed'); ?>
<div class="space-y-6">
    <div><h1 class="font-display text-2xl font-bold text-slate-900">Laporan &amp; Ekspor</h1><p class="text-sm text-slate-500 mt-1">Unduh rekapitulasi monitoring RPRK (<?= (int)$stats['total'] ?> dokumen)</p></div>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"><div><h2 class="font-display text-sm font-bold">Laporan PDF Lanskap</h2><p class="text-xs text-slate-500 mt-1">Dompdf bila terinstal via Composer, atau cetak HTML lanskap otomatis.</p></div><a href="<?= site_url('laporan/export/pdf') ?>" class="inline-flex justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white">Unduh PDF</a></div>
        <div class="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"><div><h2 class="font-display text-sm font-bold">Laporan Excel (.xlsx)</h2><p class="text-xs text-slate-500 mt-1">PhpSpreadsheet bila terinstal via Composer, dengan fallback CSV UTF-8.</p></div><a href="<?= site_url('laporan/export/excel') ?>" class="inline-flex justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white">Unduh Excel</a></div>
        <div class="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"><div><h2 class="font-display text-sm font-bold">Data Mentah CSV</h2><p class="text-xs text-slate-500 mt-1">Termasuk skor Inherent/Residual, tautan dokumen, dan seluruh kolom utama.</p></div><a href="<?= site_url('laporan/export/csv') ?>" class="inline-flex justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800">Unduh CSV</a></div>
    </div>
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden"><div class="px-5 py-3.5 border-b border-slate-200"><h2 class="font-display text-sm font-semibold">Riwayat Ekspor</h2></div>
        <table class="w-full text-left text-xs"><thead class="bg-slate-50 text-slate-600 border-b border-slate-200"><tr><th class="px-4 py-2.5">Nama File</th><th class="px-3 py-2.5">Format</th><th class="px-3 py-2.5">Baris</th><th class="px-3 py-2.5">Oleh</th><th class="px-4 py-2.5 text-right">Waktu</th></tr></thead>
        <tbody class="divide-y divide-slate-100">
            <?php if (empty($history)): ?><tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">Belum ada riwayat ekspor.</td></tr><?php else: foreach ($history as $h): ?>
            <tr><td class="px-4 py-2.5 font-mono"><?= html_escape($h->nama_file) ?></td><td class="px-3 py-2.5"><?= html_escape($h->format) ?></td><td class="px-3 py-2.5 font-mono"><?= (int)$h->jumlah_baris ?></td><td class="px-3 py-2.5"><?= html_escape($h->dibuat_oleh) ?></td><td class="px-4 py-2.5 text-right font-mono text-slate-500"><?= html_escape($h->created_at) ?></td></tr>
            <?php endforeach; endif; ?>
        </tbody></table>
    </div>
</div>
