<?php defined('BASEPATH') OR exit('No direct script access allowed'); $codes = rprk_prob_codes(); ?>
<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8"><title>Laporan Monitoring RPRK</title>
<style>body{font-family:DejaVu Sans,Arial,sans-serif;font-size:9px;color:#0f172a;margin:14px}h1{font-size:16px;margin:0 0 2px}.sub{color:#475569;margin-bottom:10px;font-size:10px}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #cbd5e1;padding:4px 5px;vertical-align:top}th{background:#0f172a;color:#fff;text-align:left}.kpi{display:inline-block;border:1px solid #cbd5e1;padding:6px 12px;margin-right:8px;background:#f8fafc}.page-break{page-break-before:always}</style></head>
<body>
    <h1>Laporan Monitoring &amp; Pelaporan RPRK</h1>
    <div class="sub">Dicetak pada <?= date('d/m/Y H:i') ?> oleh <?= html_escape($user) ?></div>
    <div style="margin-bottom:10px">
        <span class="kpi"><strong>Total:</strong> <?= (int)$stats['total'] ?></span>
        <span class="kpi"><strong>Selesai:</strong> <?= (int)$stats['done'] ?> (<?= (int)$stats['completion_pct'] ?>%)</span>
        <span class="kpi"><strong>Berjalan:</strong> <?= (int)$stats['on_going'] ?></span>
        <span class="kpi"><strong>Avg Lead Time:</strong> <?= html_escape($stats['avg_lead_time']) ?> hari</span>
    </div>
    <table>
        <thead><tr><th>ID</th><th>Judul RPRK</th><th>Unit</th><th>Tgl Mohon</th><th>Target</th><th>LT</th><th>Status</th><th>Sebelum</th><th>Setelah</th></tr></thead>
        <tbody>
            <?php foreach ($records as $r): $ic = $r->inherent_level ? get_risk_colors($r->inherent_level) : NULL; $rc = $r->residual_level ? get_risk_colors($r->residual_level) : NULL; ?>
            <tr><td><?= html_escape($r->id) ?></td><td><?= html_escape($r->judul) ?></td><td><?= html_escape($r->counterpart ?: '—') ?></td><td><?= html_escape($r->tanggal_permohonan ?: '—') ?></td><td><?= html_escape($r->target_penyelesaian ?: '—') ?></td><td><?= $r->lead_time_hari !== NULL ? (int)$r->lead_time_hari : '—' ?></td><td><?= html_escape(status_label_id(derive_rprk_status($r))) ?></td>
                <td <?= $ic ? 'style="background:'.$ic['bg'].';color:'.$ic['fg'].'"' : '' ?>><?= $r->inherent_skor ? html_escape($codes[$r->inherent_probabilitas].$r->inherent_dampak.' ('.$r->inherent_skor.')') : '—' ?></td>
                <td <?= $rc ? 'style="background:'.$rc['bg'].';color:'.$rc['fg'].'"' : '' ?>><?= $r->residual_skor ? html_escape($codes[$r->residual_probabilitas].$r->residual_dampak.' ('.$r->residual_skor.')') : '—' ?></td></tr>
            <?php endforeach; ?>
        </tbody>
    </table>
    <?php if (!empty($mitigasi)): ?><div class="page-break"></div><h1>Lampiran Matriks Risiko Sebelum &amp; Sesudah Mitigasi</h1>
    <table><thead><tr><th>ID RPRK</th><th>No</th><th>Risiko</th><th>Inherent</th><th>Rencana Mitigasi</th><th>PIC</th><th>Status</th><th>Residual</th><th>Timeline</th></tr></thead>
    <tbody><?php foreach ($mitigasi as $rid => $items): foreach ($items as $m): $ic = get_risk_colors($m->inherent_level); $rc = get_risk_colors($m->residual_level); ?>
    <tr><td><?= html_escape($rid) ?></td><td><?= (int)$m->no_urut ?></td><td><?= html_escape($m->risiko) ?></td><td style="background:<?= $ic['bg'] ?>;color:<?= $ic['fg'] ?>"><?= (int)$m->inherent_skor ?></td><td><?= html_escape($m->rencana_mitigasi) ?></td><td><?= html_escape($m->pic) ?></td><td><?= html_escape($m->status_mitigasi) ?></td><td style="background:<?= $rc['bg'] ?>;color:<?= $rc['fg'] ?>"><?= (int)$m->residual_skor ?></td><td><?= html_escape($m->timeline) ?></td></tr>
    <?php endforeach; endforeach; ?></tbody></table><?php endif; ?>
</body></html>
