<?php defined('BASEPATH') OR exit('No direct script access allowed');
$st = derive_rprk_status($record); $codes = rprk_prob_codes(); $safe_url = normalize_safe_url($record->link_url);
?>
<div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
            <div class="font-mono text-xs font-semibold text-blue-700"><?= html_escape($record->id) ?> · #<?= (int)$record->no_urut ?></div>
            <h1 class="font-display text-2xl font-bold text-slate-900 mt-1"><?= html_escape($record->judul) ?></h1>
            <div class="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
                <span>Unit: <strong><?= html_escape($record->counterpart ?: '—') ?></strong></span>
                <span>Status: <strong><?= html_escape(status_label_id($st)) ?></strong></span>
                <span>Lead Time: <strong><?= $record->lead_time_hari !== NULL ? (int)$record->lead_time_hari . ' hari' : '—' ?></strong></span>
            </div>
        </div>
        <div class="flex gap-2 shrink-0">
            <a href="<?= site_url('data-rprk') ?>" class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">← Kembali</a>
            <?php if ($perms['edit']): ?><a href="<?= site_url('rprk/edit/' . rawurlencode($record->id)) ?>" class="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white">Perbarui</a><?php endif; ?>
        </div>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div class="bg-white rounded-xl border border-slate-200 p-5 space-y-2.5">
            <h2 class="font-display text-sm font-bold mb-2">Informasi Administrasi</h2>
            <div class="flex justify-between gap-4"><span class="text-slate-500">ND Permohonan</span><span class="font-mono"><?= html_escape($record->nota_dinas_permohonan ?: '—') ?></span></div>
            <div class="flex justify-between gap-4"><span class="text-slate-500">Tgl Permohonan</span><span class="font-mono"><?= html_escape($record->tanggal_permohonan ?: '—') ?></span></div>
            <div class="flex justify-between gap-4"><span class="text-slate-500">Target</span><span class="font-mono"><?= html_escape($record->target_penyelesaian ?: '—') ?></span></div>
            <div class="flex justify-between gap-4"><span class="text-slate-500">Tgl Penyampaian</span><span class="font-mono"><?= html_escape($record->tanggal_penyampaian ?: '—') ?></span></div>
            <div class="flex justify-between gap-4"><span class="text-slate-500">ND Penyampaian</span><span class="font-mono"><?= html_escape($record->nota_dinas_penyampaian ?: '—') ?></span></div>
            <div class="flex justify-between gap-4"><span class="text-slate-500">PIC Reviewer</span><span><?= html_escape(implode(', ', array_filter(array($record->pic_1, $record->pic_2, $record->pic_3))) ?: '—') ?></span></div>
            <?php if ($safe_url): ?><div class="pt-2 border-t border-slate-100"><a href="<?= html_escape($safe_url) ?>" target="_blank" rel="noopener noreferrer" class="text-blue-700 font-semibold hover:underline">Buka Tautan Dokumen RPRK ↗</a></div><?php endif; ?>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 class="font-display text-sm font-bold">Profil Risiko Inherent &amp; Residual</h2>
            <div class="grid grid-cols-2 gap-3">
                <div class="rounded-lg border border-slate-200 bg-slate-50 p-3"><div class="text-slate-500">Sebelum Mitigasi</div>
                    <?php if ($record->inherent_skor): $c = get_risk_colors($record->inherent_level); ?><div class="mt-2 inline-block px-2 py-1 rounded font-mono font-bold" style="background:<?= $c['bg'] ?>;color:<?= $c['fg'] ?>;"><?= $codes[$record->inherent_probabilitas] . $record->inherent_dampak ?> · <?= (int)$record->inherent_skor ?></div><div class="mt-1 font-semibold"><?= html_escape($record->inherent_level) ?></div><?php else: ?><div class="mt-1 text-slate-400">Belum dinilai</div><?php endif; ?>
                </div>
                <div class="rounded-lg border border-slate-200 bg-slate-50 p-3"><div class="text-slate-500">Setelah Mitigasi</div>
                    <?php if ($record->residual_skor): $c = get_risk_colors($record->residual_level); ?><div class="mt-2 inline-block px-2 py-1 rounded font-mono font-bold" style="background:<?= $c['bg'] ?>;color:<?= $c['fg'] ?>;"><?= $codes[$record->residual_probabilitas] . $record->residual_dampak ?> · <?= (int)$record->residual_skor ?></div><div class="mt-1 font-semibold"><?= html_escape($record->residual_level) ?></div><?php else: ?><div class="mt-1 text-slate-400">Belum dinilai</div><?php endif; ?>
                </div>
            </div>
            <div><div class="text-slate-500 mb-1">Keterangan</div><p class="whitespace-pre-line leading-relaxed"><?= html_escape($record->keterangan ?: '—') ?></p></div>
        </div>
    </div>
    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between"><h2 class="font-display text-sm font-bold">Lampiran Mitigasi (<?= count($mitigasi) ?> baris)</h2><a href="<?= site_url('lampiran-mitigasi?rprk_id=' . rawurlencode($record->id)) ?>" class="text-xs font-semibold text-blue-700 hover:underline">Kelola →</a></div>
        <div class="overflow-x-auto"><table class="w-full text-left text-[11px]">
            <thead class="bg-slate-50 border-b border-slate-200"><tr><th class="px-3 py-2">#</th><th class="px-3 py-2">Risiko</th><th class="px-3 py-2">Inherent</th><th class="px-3 py-2">Rencana Mitigasi</th><th class="px-3 py-2">Status</th><th class="px-3 py-2">Residual</th><th class="px-3 py-2">Timeline</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                <?php if (empty($mitigasi)): ?><tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">Belum ada lampiran mitigasi.</td></tr>
                <?php else: foreach ($mitigasi as $m): $ic = get_risk_colors($m->inherent_level); $rc = get_risk_colors($m->residual_level); ?>
                <tr><td class="px-3 py-2 font-mono"><?= (int)$m->no_urut ?></td><td class="px-3 py-2 font-medium"><?= html_escape($m->risiko) ?></td><td class="px-3 py-2"><span class="px-1.5 py-0.5 rounded font-mono font-bold" style="background:<?= $ic['bg'] ?>;color:<?= $ic['fg'] ?>;"><?= (int)$m->inherent_skor ?></span></td><td class="px-3 py-2"><?= html_escape($m->rencana_mitigasi) ?></td><td class="px-3 py-2"><?= html_escape($m->status_mitigasi) ?></td><td class="px-3 py-2"><span class="px-1.5 py-0.5 rounded font-mono font-bold" style="background:<?= $rc['bg'] ?>;color:<?= $rc['fg'] ?>;"><?= (int)$m->residual_skor ?></span></td><td class="px-3 py-2 font-mono"><?= html_escape($m->timeline) ?></td></tr>
                <?php endforeach; endif; ?>
            </tbody>
        </table></div>
    </div>
</div>
