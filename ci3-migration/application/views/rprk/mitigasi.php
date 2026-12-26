<?php defined('BASEPATH') OR exit('No direct script access allowed'); ?>
<div class="space-y-5">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h1 class="font-display text-2xl font-bold text-slate-900">Lampiran Risiko Sebelum &amp; Sesudah Mitigasi</h1><p class="text-sm text-slate-500 mt-0.5">Matriks 18 kolom Inherent &amp; Residual per dokumen RPRK</p></div>
        <form method="get" action="<?= site_url('lampiran-mitigasi') ?>">
            <select name="rprk_id" onchange="this.form.submit()" class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs min-w-[260px]">
                <?php foreach ($records as $r): ?><option value="<?= html_escape($r->id) ?>" <?= $r->id === $selected_id ? 'selected' : '' ?>><?= html_escape($r->id) ?> — <?= html_escape(mb_strimwidth($r->judul, 0, 48, '…')) ?></option><?php endforeach; ?>
            </select>
        </form>
    </div>
    <?php if ($selected_id): ?><?= form_open('lampiran-mitigasi/save/' . rawurlencode($selected_id), array('class' => 'space-y-4')) ?>
        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden"><div class="overflow-x-auto"><table class="w-full min-w-[1400px] text-left text-[11px]">
            <thead>
                <tr class="bg-slate-900 text-white"><th class="px-2 py-2" rowspan="2">No</th><th class="px-2 py-2" rowspan="2">Risiko</th><th class="px-2 py-2" rowspan="2">Penyebab</th><th class="px-2 py-2" rowspan="2">Dampak</th><th class="px-2 py-2 text-center bg-amber-700" colspan="2">Inherent (D/P)</th><th class="px-2 py-2" rowspan="2">Rencana Mitigasi</th><th class="px-2 py-2" rowspan="2">PIC</th><th class="px-2 py-2" rowspan="2">Biaya</th><th class="px-2 py-2" rowspan="2">Status</th><th class="px-2 py-2 text-center bg-emerald-700" colspan="2">Residual (D/P)</th><th class="px-2 py-2" rowspan="2">Klarifikasi</th><th class="px-2 py-2" rowspan="2">Evidence</th><th class="px-2 py-2" rowspan="2">Timeline</th><th class="px-2 py-2" rowspan="2"></th></tr>
                <tr class="bg-slate-800 text-white text-[10px]"><th class="px-1 py-1 text-center">D</th><th class="px-1 py-1 text-center">P</th><th class="px-1 py-1 text-center">D</th><th class="px-1 py-1 text-center">P</th></tr>
            </thead>
            <tbody id="mit-body" class="divide-y divide-slate-100">
                <?php $idx = 0; foreach ($items as $m): ?>
                <tr>
                    <td class="px-2 py-2 font-mono"><?= $idx + 1 ?></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][risiko]" value="<?= html_escape($m->risiko) ?>" class="w-36 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][penyebab]" value="<?= html_escape($m->penyebab) ?>" class="w-32 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][dampak]" value="<?= html_escape($m->dampak) ?>" class="w-32 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><input type="number" min="1" max="5" name="items[<?= $idx ?>][inherent_dampak]" value="<?= (int)$m->inherent_dampak ?>" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td>
                    <td class="p-1.5"><input type="number" min="1" max="5" name="items[<?= $idx ?>][inherent_probabilitas]" value="<?= (int)$m->inherent_probabilitas ?>" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][rencana_mitigasi]" value="<?= html_escape($m->rencana_mitigasi) ?>" class="w-40 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][pic]" value="<?= html_escape($m->pic) ?>" class="w-24 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][biaya_mitigasi]" value="<?= html_escape($m->biaya_mitigasi) ?>" class="w-24 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><select name="items[<?= $idx ?>][status_mitigasi]" class="border border-slate-300 rounded px-1 py-1 bg-white"><?php foreach (array('Belum dilakukan','On progress','Sudah dilakukan') as $opt): ?><option <?= $m->status_mitigasi === $opt ? 'selected' : '' ?>><?= $opt ?></option><?php endforeach; ?></select></td>
                    <td class="p-1.5"><input type="number" min="1" max="5" name="items[<?= $idx ?>][residual_dampak]" value="<?= (int)$m->residual_dampak ?>" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td>
                    <td class="p-1.5"><input type="number" min="1" max="5" name="items[<?= $idx ?>][residual_probabilitas]" value="<?= (int)$m->residual_probabilitas ?>" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][klarifikasi]" value="<?= html_escape($m->klarifikasi) ?>" class="w-28 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][evidence]" value="<?= html_escape($m->evidence) ?>" class="w-28 border border-slate-300 rounded px-2 py-1"></td>
                    <td class="p-1.5"><input name="items[<?= $idx ?>][timeline]" value="<?= html_escape($m->timeline) ?>" class="w-20 border border-slate-300 rounded px-2 py-1 font-mono"></td>
                    <td class="p-1.5"><button type="button" onclick="this.closest('tr').remove()" class="text-rose-600 font-bold">×</button></td>
                </tr>
                <?php $idx++; endforeach; ?>
            </tbody>
        </table></div></div>
        <?php if ($perms['edit']): ?>
        <div class="flex justify-between gap-3"><button type="button" id="add-mit-row" class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold">+ Tambah Baris Risiko</button><button type="submit" class="rounded-lg bg-slate-900 px-6 py-2.5 text-xs font-semibold text-white">Simpan Lampiran Mitigasi</button></div>
        <?php endif; ?>
    <?= form_close() ?><?php endif; ?>
</div>
<script>
let mitIdx = <?= count($items) ?>;
const addBtn = document.getElementById('add-mit-row');
if (addBtn) addBtn.addEventListener('click', () => {
    const i = mitIdx++, tr = document.createElement('tr');
    tr.innerHTML = `<td class="px-2 py-2 font-mono">${document.querySelectorAll('#mit-body tr').length + 1}</td><td class="p-1.5"><input name="items[${i}][risiko]" class="w-36 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><input name="items[${i}][penyebab]" class="w-32 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><input name="items[${i}][dampak]" class="w-32 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><input type="number" min="1" max="5" name="items[${i}][inherent_dampak]" value="3" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td><td class="p-1.5"><input type="number" min="1" max="5" name="items[${i}][inherent_probabilitas]" value="3" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td><td class="p-1.5"><input name="items[${i}][rencana_mitigasi]" class="w-40 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><input name="items[${i}][pic]" class="w-24 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><input name="items[${i}][biaya_mitigasi]" class="w-24 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><select name="items[${i}][status_mitigasi]" class="border border-slate-300 rounded px-1 py-1 bg-white"><option>Belum dilakukan</option><option>On progress</option><option>Sudah dilakukan</option></select></td><td class="p-1.5"><input type="number" min="1" max="5" name="items[${i}][residual_dampak]" value="2" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td><td class="p-1.5"><input type="number" min="1" max="5" name="items[${i}][residual_probabilitas]" value="2" class="w-12 border border-slate-300 rounded px-1 py-1 text-center"></td><td class="p-1.5"><input name="items[${i}][klarifikasi]" class="w-28 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><input name="items[${i}][evidence]" class="w-28 border border-slate-300 rounded px-2 py-1"></td><td class="p-1.5"><input name="items[${i}][timeline]" value="Jun-26" class="w-20 border border-slate-300 rounded px-2 py-1 font-mono"></td><td class="p-1.5"><button type="button" onclick="this.closest('tr').remove()" class="text-rose-600 font-bold">×</button></td>`;
    document.getElementById('mit-body').appendChild(tr);
});
</script>
