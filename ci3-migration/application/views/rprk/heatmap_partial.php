<?php defined('BASEPATH') OR exit('No direct script access allowed');
$matrix = rprk_risk_matrix(); $codes = rprk_prob_codes(); $p_labels = rprk_prob_labels(); $d_labels = rprk_dampak_labels();
$interactive = !empty($interactive);
?>
<div class="overflow-x-auto rounded-lg border border-slate-200 bg-white p-3" id="heatmap-<?= html_escape($hm_prefix) ?>">
    <div class="text-[11px] font-semibold text-slate-700 mb-2 flex items-center justify-between gap-2">
        <span>Heatmap <?= html_escape($hm_label) ?> (A–E × 1–5)</span>
        <span class="font-mono text-slate-500" id="hm-summary-<?= html_escape($hm_prefix) ?>"><?php if (!empty($sel_p) && !empty($sel_d)): $s = calculate_risk_score($sel_d, $sel_p); echo html_escape($codes[$sel_p] . $sel_d . ' · Skor ' . $s . ' (' . get_risk_level($s) . ')'); else: echo 'Belum dipilih'; endif; ?></span>
    </div>
    <table class="w-full min-w-[460px] border-collapse text-[10.5px]">
        <thead><tr>
            <th class="w-36 px-1.5 py-1 text-left text-slate-500 font-medium">Kemungkinan \ Dampak</th>
            <?php for ($d = 1; $d <= 5; $d++): ?><th class="px-1 py-1 text-center font-semibold text-slate-700 border border-slate-200 bg-slate-50"><div><?= $d ?></div><div class="text-[9.5px] font-normal text-slate-500"><?= html_escape($d_labels[$d]) ?></div></th><?php endfor; ?>
        </tr></thead>
        <tbody>
            <?php for ($p = 5; $p >= 1; $p--): ?><tr>
                <th class="px-2 py-1 text-left font-medium text-slate-700 border border-slate-200 bg-slate-50"><span class="font-mono font-bold mr-1"><?= $codes[$p] ?></span><span class="text-[9.5px] text-slate-600"><?= html_escape($p_labels[$p]) ?></span></th>
                <?php for ($d = 1; $d <= 5; $d++): $score = $matrix[$p][$d]; $lvl = get_risk_level($score); $col = get_risk_colors($lvl);
                    $is_sel = (!empty($sel_p) && !empty($sel_d) && (int)$sel_p === $p && (int)$sel_d === $d);
                    $is_ref = (!empty($ref_p) && !empty($ref_d) && (int)$ref_p === $p && (int)$ref_d === $d); ?>
                <td class="p-0 border border-white">
                    <button type="button" data-prefix="<?= html_escape($hm_prefix) ?>" data-p="<?= $p ?>" data-d="<?= $d ?>" style="background-color:<?= $col['bg'] ?>;color:<?= $col['fg'] ?>;"
                        class="hm-cell w-full h-9 font-mono font-bold flex flex-col items-center justify-center leading-tight <?= $interactive ? 'cursor-pointer hover:opacity-90' : '' ?> <?= $is_sel ? 'ring-2 ring-inset ring-slate-950' : '' ?>">
                        <span><?= $score ?></span>
                        <?php if ($is_sel): ?><span class="text-[8.5px] font-sans font-bold uppercase">Dipilih</span><?php elseif ($is_ref): ?><span class="text-[8.5px] font-sans opacity-80">Awal</span><?php endif; ?>
                    </button>
                </td>
                <?php endfor; ?>
            </tr><?php endfor; ?>
        </tbody>
    </table>
</div>
