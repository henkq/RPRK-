<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Rprk_model extends CI_Model
{
    protected $table = 'rprk_records';
    protected $mit_table = 'rprk_mitigasi_items';

    public function get_all($filters = array())
    {
        $this->db->from($this->table);
        if (!empty($filters['search'])) {
            $q = trim((string)$filters['search']);
            $this->db->group_start()
                ->like('id', $q)->or_like('judul', $q)->or_like('counterpart', $q)
                ->or_like('nota_dinas_permohonan', $q)->or_like('nota_dinas_penyampaian', $q)
                ->or_like('pic_1', $q)->or_like('pic_2', $q)->or_like('pic_3', $q)->or_like('keterangan', $q)
                ->group_end();
        }
        if (!empty($filters['counterpart']) && $filters['counterpart'] !== 'all') {
            $this->db->where('counterpart', $filters['counterpart']);
        }
        if (!empty($filters['pic']) && $filters['pic'] !== 'all') {
            $pic = $filters['pic'];
            $this->db->group_start()->where('pic_1', $pic)->or_where('pic_2', $pic)->or_where('pic_3', $pic)->group_end();
        }
        $sort_map = array('no' => 'no_urut', 'id' => 'id', 'judul' => 'judul', 'target' => 'target_penyelesaian', 'mohon' => 'tanggal_permohonan', 'lt' => 'lead_time_hari', 'unit' => 'counterpart');
        $sort_col = isset($filters['sort'], $sort_map[$filters['sort']]) ? $sort_map[$filters['sort']] : 'no_urut';
        $dir = (isset($filters['dir']) && strtolower($filters['dir']) === 'desc') ? 'DESC' : 'ASC';
        $this->db->order_by($sort_col, $dir)->order_by('no_urut', 'ASC');
        $rows = $this->db->get()->result();
        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $target = $filters['status'];
            $rows = array_values(array_filter($rows, function ($r) use ($target) { return derive_rprk_status($r) === $target; }));
        }
        return $rows;
    }

    public function get_by_id($id) { return $this->db->get_where($this->table, array('id' => $id))->row(); }
    public function get_mitigasi_items($rprk_id) { return $this->db->where('rprk_id', $rprk_id)->order_by('no_urut', 'ASC')->get($this->mit_table)->result(); }

    public function get_all_mitigasi_grouped()
    {
        $rows = $this->db->order_by('rprk_id', 'ASC')->order_by('no_urut', 'ASC')->get($this->mit_table)->result();
        $grouped = array();
        foreach ($rows as $row) $grouped[$row->rprk_id][] = $row;
        return $grouped;
    }

    public function save_mitigasi_items($rprk_id, $items)
    {
        $this->db->trans_start();
        $this->db->where('rprk_id', $rprk_id)->delete($this->mit_table);
        $no = 1;
        foreach ($items as $item) {
            if (!is_array($item)) continue;
            $inh_d = max(1, min(5, (int)($item['inherent_dampak'] ?? 3)));
            $inh_p = max(1, min(5, (int)($item['inherent_probabilitas'] ?? 3)));
            $inh_s = calculate_risk_score($inh_d, $inh_p);
            $res_d = max(1, min(5, (int)($item['residual_dampak'] ?? 2)));
            $res_p = max(1, min(5, (int)($item['residual_probabilitas'] ?? 2)));
            $res_s = calculate_risk_score($res_d, $res_p);
            $st = trim((string)($item['status_mitigasi'] ?? 'Belum dilakukan'));
            if (!in_array($st, array('Belum dilakukan', 'On progress', 'Sudah dilakukan'), TRUE)) $st = 'Belum dilakukan';
            $this->db->insert($this->mit_table, array(
                'rprk_id' => $rprk_id, 'no_urut' => $no++,
                'risiko' => trim((string)($item['risiko'] ?? '')),
                'penyebab' => trim((string)($item['penyebab'] ?? '')),
                'dampak' => trim((string)($item['dampak'] ?? '')),
                'inherent_dampak' => $inh_d, 'inherent_probabilitas' => $inh_p, 'inherent_skor' => $inh_s, 'inherent_level' => get_risk_level($inh_s),
                'rencana_mitigasi' => trim((string)($item['rencana_mitigasi'] ?? '')),
                'pic' => trim((string)($item['pic'] ?? '')), 'biaya_mitigasi' => trim((string)($item['biaya_mitigasi'] ?? '')),
                'status_mitigasi' => $st,
                'residual_dampak' => $res_d, 'residual_probabilitas' => $res_p, 'residual_skor' => $res_s, 'residual_level' => get_risk_level($res_s),
                'klarifikasi' => trim((string)($item['klarifikasi'] ?? '')),
                'evidence' => trim((string)($item['evidence'] ?? '')),
                'timeline' => trim((string)($item['timeline'] ?? '')),
            ));
        }
        $this->db->trans_complete();
        return $this->db->trans_status();
    }

    public function get_next_id_info()
    {
        $row = $this->db->select_max('no_urut')->get($this->table)->row();
        $next_no = ($row && $row->no_urut) ? ((int)$row->no_urut + 1) : 1;
        $candidate = 'RPRK-' . str_pad((string)$next_no, 3, '0', STR_PAD_LEFT);
        while ($this->get_by_id($candidate)) { $next_no++; $candidate = 'RPRK-' . str_pad((string)$next_no, 3, '0', STR_PAD_LEFT); }
        return array('id' => $candidate, 'no' => $next_no);
    }

    public function insert($data) { return $this->db->insert($this->table, $data); }
    public function update($id, $data) { return $this->db->where('id', $id)->update($this->table, $data); }
    public function delete($id) { return $this->db->where('id', $id)->delete($this->table); }

    public function get_stats($rows = NULL)
    {
        if ($rows === NULL) $rows = $this->get_all();
        $done = 0; $ongoing = 0; $pending = 0; $cancelled = 0; $lt_sum = 0; $lt_count = 0; $units = array(); $pics = array();
        foreach ($rows as $r) {
            $st = derive_rprk_status($r);
            if ($st === 'Done') $done++; elseif ($st === 'On Going') $ongoing++; elseif ($st === 'Cancelled') $cancelled++; else $pending++;
            if ($r->lead_time_hari !== NULL && $r->lead_time_hari !== '') { $lt_sum += (int)$r->lead_time_hari; $lt_count++; }
            if (!empty($r->counterpart)) $units[$r->counterpart] = TRUE;
            foreach (array($r->pic_1, $r->pic_2, $r->pic_3) as $p) if (!empty($p)) $pics[$p] = TRUE;
        }
        $total = count($rows);
        return array('total' => $total, 'done' => $done, 'on_going' => $ongoing, 'pending' => $pending, 'cancelled' => $cancelled,
            'completion_pct' => $total > 0 ? round(($done / $total) * 100) : 0,
            'avg_lead_time' => $lt_count > 0 ? round($lt_sum / $lt_count, 1) : 0,
            'units' => array_keys($units), 'pics' => array_keys($pics));
    }

    public function get_counterpart_breakdown($rows = NULL)
    {
        if ($rows === NULL) $rows = $this->get_all();
        $map = array();
        foreach ($rows as $r) {
            $unit = $r->counterpart ?: 'Lainnya';
            if (!isset($map[$unit])) $map[$unit] = array('unit' => $unit, 'done' => 0, 'on_going' => 0, 'pending' => 0, 'total' => 0);
            $st = derive_rprk_status($r);
            if ($st === 'Done') $map[$unit]['done']++; elseif ($st === 'On Going') $map[$unit]['on_going']++; else $map[$unit]['pending']++;
            $map[$unit]['total']++;
        }
        $list = array_values($map);
        usort($list, function ($a, $b) { return $b['total'] - $a['total']; });
        return $list;
    }

    public function get_monthly_timeline($rows = NULL)
    {
        if ($rows === NULL) $rows = $this->get_all();
        $months = array();
        foreach ($rows as $r) {
            if (empty($r->tanggal_permohonan)) continue;
            $ym = substr($r->tanggal_permohonan, 0, 7);
            if (!isset($months[$ym])) $months[$ym] = array('bulan' => $ym, 'masuk' => 0, 'selesai' => 0);
            $months[$ym]['masuk']++;
            if (derive_rprk_status($r) === 'Done') $months[$ym]['selesai']++;
        }
        ksort($months);
        return array_values($months);
    }

    public function get_mitigation_counts()
    {
        $rows = $this->db->select('rprk_id, COUNT(*) AS jml', FALSE)->group_by('rprk_id')->get($this->mit_table)->result();
        $out = array();
        foreach ($rows as $r) $out[$r->rprk_id] = (int)$r->jml;
        return $out;
    }
}
