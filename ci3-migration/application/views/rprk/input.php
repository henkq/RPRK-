<?php defined('BASEPATH') OR exit('No direct script access allowed');
$is_edit = !empty($record); $action_url = $is_edit ? ('rprk/update/' . rawurlencode($record->id)) : 'rprk/store';
$p_labels = rprk_prob_labels(); $p_codes = rprk_prob_codes(); $d_labels = rprk_dampak_labels();
$val = function($field, $default = '') use ($record) { return ($record && isset($record->$field) && $record->$field !== NULL) ? $record->$field : $default; };
?>
<div class="space-y-6">
    <div class="flex items-center justify-between gap-4">
        <div><h1 class="font-display text-2xl font-bold text-slate-900"><?= $is_edit ? 'Perbarui Dokumen ' . html_escape($record->id) : 'Input Dokumen RPRK' ?></h1>
            <p class="text-sm text-slate-500 mt-0.5">Poin 1 (termasuk risiko sebelum mitigasi), Poin 2, Poin 3 (termasuk risiko setelah mitigasi), dan Poin 4.</p></div>
        <a href="<?= site_url('data-rprk') ?>" class="text-xs font-semibold text-slate-600 hover:text-slate-900">← Kembali</a>
    </div>
    <?= form_open($action_url, array('class' => 'space-y-6')) ?>
        <section class="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 class="font-display text-sm font-bold border-b border-slate-100 pb-2">1. Identitas Permohonan &amp; Risiko Sebelum Mitigasi (Inherent)</h2>
            <div class="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                <div><label class="block font-semibold mb-1">ID Dokumen *</label><input name="id" value="<?= html_escape($val('id', $next['id'])) ?>" <?= $is_edit ? 'readonly' : 'required' ?> class="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm <?= $is_edit ? 'bg-slate-50' : '' ?>"></div>
                <div><label class="block font-semibold mb-1">No. Urut *</label><input type="number" name="no_urut" min="1" value="<?= (int)$val('no_urut', $next['no']) ?>" required class="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"></div>
                <div class="md:col-span-2"><label class="block font-semibold mb-1">Counterpart / Unit</label><input name="counterpart" value="<?= html_escape($val('counterpart')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"></div>
                <div class="md:col-span-4"><label class="block font-semibold mb-1">Judul Kajian RPRK *</label><input name="judul" value="<?= html_escape($val('judul')) ?>" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">ND Permohonan</label><input name="nota_dinas_permohonan" value="<?= html_escape($val('nota_dinas_permohonan')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">Tanggal Permohonan</label><input type="date" name="tanggal_permohonan" value="<?= html_escape($val('tanggal_permohonan')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div class="md:col-span-2"><label class="block font-semibold mb-1">Dokumen Perencanaan</label><input name="dokumen_perencanaan" value="<?= html_escape($val('dokumen_perencanaan')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
            </div>
            <div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div><label class="block font-semibold mb-1">Kemungkinan Sebelum Mitigasi (A–E)</label><select name="inherent_probabilitas" id="inh_prob" class="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white text-sm"><option value="">— Pilih —</option><?php for ($p = 1; $p <= 5; $p++): ?><option value="<?= $p ?>" <?= (int)$val('inherent_probabilitas') === $p ? 'selected' : '' ?>><?= $p_codes[$p] ?> — <?= html_escape($p_labels[$p]) ?></option><?php endfor; ?></select></div>
                    <div><label class="block font-semibold mb-1">Dampak Sebelum Mitigasi (1–5)</label><select name="inherent_dampak" id="inh_dampak" class="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white text-sm"><option value="">— Pilih —</option><?php for ($d = 1; $d <= 5; $d++): ?><option value="<?= $d ?>" <?= (int)$val('inherent_dampak') === $d ? 'selected' : '' ?>><?= $d ?> — <?= html_escape($d_labels[$d]) ?></option><?php endfor; ?></select></div>
                </div>
                <?php $this->load->view('rprk/heatmap_partial', array('hm_prefix' => 'inh', 'hm_label' => 'Sebelum Mitigasi', 'sel_p' => $val('inherent_probabilitas'), 'sel_d' => $val('inherent_dampak'), 'interactive' => TRUE)); ?>
            </div>
        </section>

        <section class="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 class="font-display text-sm font-bold border-b border-slate-100 pb-2">2. Target Jadwal &amp; Penanggung Jawab (PIC)</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div><label class="block font-semibold mb-1">Target Penyelesaian</label><input type="date" name="target_penyelesaian" value="<?= html_escape($val('target_penyelesaian')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">PIC Lini Pertama</label><input name="pic_lini_pertama" value="<?= html_escape($val('pic_lini_pertama')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">Status</label><select name="status" class="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white text-sm"><option value="" <?= $val('status') === '' ? 'selected' : '' ?>>Menunggu / Review</option><option value="On Going" <?= $val('status') === 'On Going' ? 'selected' : '' ?>>Berjalan (On Going)</option><option value="Done" <?= $val('status') === 'Done' ? 'selected' : '' ?>>Selesai (Done)</option></select></div>
                <div><label class="block font-semibold mb-1">PIC 1</label><input name="pic_1" value="<?= html_escape($val('pic_1')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">PIC 2</label><input name="pic_2" value="<?= html_escape($val('pic_2')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">PIC 3</label><input name="pic_3" value="<?= html_escape($val('pic_3')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
            </div>
        </section>

        <section class="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 class="font-display text-sm font-bold border-b border-slate-100 pb-2">3. Penyampaian Kajian &amp; Risiko Setelah Mitigasi (Residual)</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div><label class="block font-semibold mb-1">Tanggal Penyampaian</label><input type="date" name="tanggal_penyampaian" value="<?= html_escape($val('tanggal_penyampaian')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">ND Penyampaian</label><input name="nota_dinas_penyampaian" value="<?= html_escape($val('nota_dinas_penyampaian')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">Lead Time (hari)</label><input type="number" name="lead_time_hari" min="0" value="<?= html_escape($val('lead_time_hari')) ?>" placeholder="Otomatis" class="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"></div>
            </div>
            <div class="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div><label class="block font-semibold mb-1">Kemungkinan Setelah Mitigasi (A–E)</label><select name="residual_probabilitas" id="res_prob" class="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white text-sm"><option value="">— Pilih —</option><?php for ($p = 1; $p <= 5; $p++): ?><option value="<?= $p ?>" <?= (int)$val('residual_probabilitas') === $p ? 'selected' : '' ?>><?= $p_codes[$p] ?> — <?= html_escape($p_labels[$p]) ?></option><?php endfor; ?></select></div>
                    <div><label class="block font-semibold mb-1">Dampak Setelah Mitigasi (1–5)</label><select name="residual_dampak" id="res_dampak" class="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white text-sm"><option value="">— Pilih —</option><?php for ($d = 1; $d <= 5; $d++): ?><option value="<?= $d ?>" <?= (int)$val('residual_dampak') === $d ? 'selected' : '' ?>><?= $d ?> — <?= html_escape($d_labels[$d]) ?></option><?php endfor; ?></select></div>
                </div>
                <?php $this->load->view('rprk/heatmap_partial', array('hm_prefix' => 'res', 'hm_label' => 'Setelah Mitigasi', 'sel_p' => $val('residual_probabilitas'), 'sel_d' => $val('residual_dampak'), 'ref_p' => $val('inherent_probabilitas'), 'ref_d' => $val('inherent_dampak'), 'interactive' => TRUE)); ?>
                <div id="risk-delta-note" class="text-[11px] font-medium text-slate-600"></div>
            </div>
        </section>

        <section class="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 class="font-display text-sm font-bold border-b border-slate-100 pb-2">4. Tautan Dokumen &amp; Keterangan Tambahan</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div><label class="block font-semibold mb-1">Referensi Arsip RPRK</label><input name="link_rprk" value="<?= html_escape($val('link_rprk')) ?>" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div><label class="block font-semibold mb-1">Tautan / URL (http:// atau https://)</label><input type="url" name="link_url" value="<?= html_escape($val('link_url')) ?>" placeholder="https://drive.google.com/..." class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></div>
                <div class="md:col-span-2"><label class="block font-semibold mb-1">Keterangan</label><textarea name="keterangan" rows="3" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><?= html_escape($val('keterangan')) ?></textarea></div>
            </div>
        </section>

        <div class="flex justify-end gap-3">
            <a href="<?= site_url('data-rprk') ?>" class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700">Batal</a>
            <button type="submit" class="rounded-lg bg-slate-900 px-6 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"><?= $is_edit ? 'Simpan Perubahan' : 'Simpan Dokumen RPRK' ?></button>
        </div>
    <?= form_close() ?>
</div>
<script>
const MATRIX = <?= json_encode(rprk_risk_matrix()) ?>, CODES = <?= json_encode($p_codes) ?>;
const riskLevel = s => s <= 5 ? 'Low' : s <= 11 ? 'Low to Moderate' : s <= 15 ? 'Moderate' : s <= 19 ? 'Moderate to High' : 'High';
function syncHeatmap(prefix) {
    const p = parseInt(document.getElementById(prefix + '_prob').value || '0', 10);
    const d = parseInt(document.getElementById(prefix + '_dampak').value || '0', 10);
    document.querySelectorAll('#heatmap-' + prefix + ' .hm-cell').forEach(btn => {
        const active = (parseInt(btn.dataset.p, 10) === p && parseInt(btn.dataset.d, 10) === d);
        btn.classList.toggle('ring-2', active); btn.classList.toggle('ring-inset', active); btn.classList.toggle('ring-slate-950', active);
    });
    document.getElementById('hm-summary-' + prefix).textContent = (p && d) ? `${CODES[p]}${d} · Skor ${MATRIX[p][d]} (${riskLevel(MATRIX[p][d])})` : 'Belum dipilih';
    const ip = +document.getElementById('inh_prob').value, id = +document.getElementById('inh_dampak').value;
    const rp = +document.getElementById('res_prob').value, rd = +document.getElementById('res_dampak').value;
    const note = document.getElementById('risk-delta-note');
    if (ip && id && rp && rd) {
        const si = MATRIX[ip][id], sr = MATRIX[rp][rd], diff = sr - si;
        note.textContent = diff < 0 ? `Penurunan risiko: ${si} → ${sr} (${diff} poin)` : diff > 0 ? `Kenaikan risiko: ${si} → ${sr} (+${diff} poin)` : `Skor risiko tetap: ${si} → ${sr}`;
    } else note.textContent = '';
}
document.querySelectorAll('.hm-cell').forEach(btn => btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.prefix + '_prob').value = btn.dataset.p;
    document.getElementById(btn.dataset.prefix + '_dampak').value = btn.dataset.d;
    syncHeatmap(btn.dataset.prefix);
}));
['inh', 'res'].forEach(prefix => {
    document.getElementById(prefix + '_prob').addEventListener('change', () => syncHeatmap(prefix));
    document.getElementById(prefix + '_dampak').addEventListener('change', () => syncHeatmap(prefix));
    syncHeatmap(prefix);
});
</script>
