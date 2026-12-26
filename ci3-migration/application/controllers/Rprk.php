<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Rprk extends CI_Controller
{
    protected $perms;
    protected $user_id;
    protected $user_nama;

    public function __construct()
    {
        parent::__construct();
        if (!$this->session->userdata('rprk_user_id')) redirect('login');
        $this->user_id   = $this->session->userdata('rprk_user_id');
        $this->user_nama = $this->session->userdata('rprk_user_nama');
        $this->perms     = role_permissions($this->session->userdata('rprk_user_role'));
        $this->load->model('Rprk_model');
        $this->load->model('User_model');
    }

    public function index()
    {
        $filters = array(
            'search' => $this->input->get('q', TRUE), 'status' => $this->input->get('status', TRUE) ?: 'all',
            'counterpart' => $this->input->get('unit', TRUE) ?: 'all', 'pic' => $this->input->get('pic', TRUE) ?: 'all',
            'sort' => $this->input->get('sort', TRUE) ?: 'no', 'dir' => $this->input->get('dir', TRUE) ?: 'asc',
        );
        $all = $this->Rprk_model->get_all();
        $data = array('title' => 'Data RPRK — RPRK Monitor', 'active_nav' => 'data', 'perms' => $this->perms, 'filters' => $filters,
            'records' => $this->Rprk_model->get_all($filters), 'stats' => $this->Rprk_model->get_stats($all), 'mit_counts' => $this->Rprk_model->get_mitigation_counts());
        $this->load->view('layouts/header', $data); $this->load->view('rprk/index', $data); $this->load->view('layouts/footer', $data);
    }

    public function input()
    {
        if (!$this->perms['create']) show_error('Akses ditolak: peran Anda hanya baca-saja.', 403);
        $all = $this->Rprk_model->get_all();
        $data = array('title' => 'Input RPRK — RPRK Monitor', 'active_nav' => 'input', 'next' => $this->Rprk_model->get_next_id_info(), 'stats' => $this->Rprk_model->get_stats($all), 'record' => NULL);
        $this->load->view('layouts/header', $data); $this->load->view('rprk/input', $data); $this->load->view('layouts/footer', $data);
    }

    public function detail($id)
    {
        $record = $this->Rprk_model->get_by_id($id);
        if (!$record) show_404();
        $data = array('title' => $record->id . ' — Detail RPRK', 'active_nav' => 'data', 'perms' => $this->perms, 'record' => $record, 'mitigasi' => $this->Rprk_model->get_mitigasi_items($id));
        $this->load->view('layouts/header', $data); $this->load->view('rprk/detail', $data); $this->load->view('layouts/footer', $data);
    }

    public function edit($id)
    {
        if (!$this->perms['edit']) show_error('Akses ditolak.', 403);
        $record = $this->Rprk_model->get_by_id($id);
        if (!$record) show_404();
        $all = $this->Rprk_model->get_all();
        $data = array('title' => 'Perbarui ' . $record->id . ' — RPRK Monitor', 'active_nav' => 'data', 'next' => array('id' => $record->id, 'no' => $record->no_urut), 'stats' => $this->Rprk_model->get_stats($all), 'record' => $record);
        $this->load->view('layouts/header', $data); $this->load->view('rprk/input', $data); $this->load->view('layouts/footer', $data);
    }

    private function collect_payload($is_create = TRUE)
    {
        $tgl_mohon  = $this->input->post('tanggal_permohonan', TRUE) ?: NULL;
        $tgl_target = $this->input->post('target_penyelesaian', TRUE) ?: NULL;
        $tgl_sampai = $this->input->post('tanggal_penyampaian', TRUE) ?: NULL;
        $lead_time  = $this->input->post('lead_time_hari', TRUE);
        if ($lead_time === '' || $lead_time === NULL) {
            if ($tgl_mohon && $tgl_sampai) { $diff = (int)round((strtotime($tgl_sampai) - strtotime($tgl_mohon)) / 86400); $lead_time = $diff >= 0 ? $diff : NULL; }
            else $lead_time = NULL;
        } else $lead_time = (int)$lead_time;

        $inh_p = (int)$this->input->post('inherent_probabilitas', TRUE);
        $inh_d = (int)$this->input->post('inherent_dampak', TRUE);
        $inh_ok = ($inh_p >= 1 && $inh_p <= 5 && $inh_d >= 1 && $inh_d <= 5);
        $inh_s = $inh_ok ? calculate_risk_score($inh_d, $inh_p) : NULL;

        $res_p = (int)$this->input->post('residual_probabilitas', TRUE);
        $res_d = (int)$this->input->post('residual_dampak', TRUE);
        $res_ok = ($res_p >= 1 && $res_p <= 5 && $res_d >= 1 && $res_d <= 5);
        $res_s = $res_ok ? calculate_risk_score($res_d, $res_p) : NULL;

        $raw_url = $this->input->post('link_url', TRUE);
        $safe_url = normalize_safe_url($raw_url);
        if (trim((string)$raw_url) !== '' && $safe_url === NULL) {
            $this->session->set_flashdata('error', 'Format Tautan / URL tidak valid. Gunakan awalan https:// atau http://');
            return FALSE;
        }

        $st_raw = $this->input->post('status', TRUE);
        $data = array(
            'no_urut' => max(1, (int)$this->input->post('no_urut', TRUE)), 'judul' => trim((string)$this->input->post('judul', TRUE)),
            'nota_dinas_permohonan' => trim((string)$this->input->post('nota_dinas_permohonan', TRUE)) ?: NULL,
            'tanggal_permohonan' => $tgl_mohon, 'target_penyelesaian' => $tgl_target, 'tanggal_penyampaian' => $tgl_sampai,
            'nota_dinas_penyampaian' => trim((string)$this->input->post('nota_dinas_penyampaian', TRUE)) ?: NULL,
            'counterpart' => strtoupper(trim((string)$this->input->post('counterpart', TRUE))) ?: NULL,
            'keterangan' => trim((string)$this->input->post('keterangan', TRUE)) ?: NULL,
            'pic_1' => trim((string)$this->input->post('pic_1', TRUE)) ?: NULL, 'pic_2' => trim((string)$this->input->post('pic_2', TRUE)) ?: NULL,
            'pic_3' => trim((string)$this->input->post('pic_3', TRUE)) ?: NULL, 'pic_lini_pertama' => trim((string)$this->input->post('pic_lini_pertama', TRUE)) ?: NULL,
            'status' => in_array($st_raw, array('Done', 'On Going', ''), TRUE) ? $st_raw : '',
            'dokumen_perencanaan' => trim((string)$this->input->post('dokumen_perencanaan', TRUE)) ?: NULL,
            'link_rprk' => trim((string)$this->input->post('link_rprk', TRUE)) ?: NULL, 'link_url' => $safe_url, 'lead_time_hari' => $lead_time,
            'inherent_probabilitas' => $inh_ok ? $inh_p : NULL, 'inherent_dampak' => $inh_ok ? $inh_d : NULL, 'inherent_skor' => $inh_s, 'inherent_level' => $inh_s !== NULL ? get_risk_level($inh_s) : NULL,
            'residual_probabilitas' => $res_ok ? $res_p : NULL, 'residual_dampak' => $res_ok ? $res_d : NULL, 'residual_skor' => $res_s, 'residual_level' => $res_s !== NULL ? get_risk_level($res_s) : NULL,
        );
        if ($is_create) { $data['id'] = trim((string)$this->input->post('id', TRUE)); $data['created_by'] = $this->user_id; }
        return $data;
    }

    public function store()
    {
        if (!$this->perms['create']) show_error('Akses ditolak.', 403);
        $data = $this->collect_payload(TRUE);
        if ($data === FALSE || empty($data['id']) || empty($data['judul'])) {
            if (!$this->session->flashdata('error')) $this->session->set_flashdata('error', 'ID dan Judul RPRK wajib diisi.');
            redirect('input-rprk');
        }
        if ($this->Rprk_model->get_by_id($data['id'])) { $this->session->set_flashdata('error', 'ID ' . $data['id'] . ' sudah terdaftar.'); redirect('input-rprk'); }
        $this->Rprk_model->insert($data);
        $this->User_model->log_activity($this->user_id, $this->user_nama, 'menambahkan dokumen baru', $data['id'], 'data');
        $this->session->set_flashdata('success', $data['id'] . ' berhasil disimpan.');
        redirect('data-rprk');
    }

    public function update($id)
    {
        if (!$this->perms['edit']) show_error('Akses ditolak.', 403);
        $data = $this->collect_payload(FALSE);
        if ($data === FALSE || empty($data['judul'])) redirect('rprk/edit/' . rawurlencode($id));
        $this->Rprk_model->update($id, $data);
        $this->User_model->log_activity($this->user_id, $this->user_nama, 'memperbarui dokumen', $id, 'data');
        $this->session->set_flashdata('success', 'Perubahan pada ' . $id . ' berhasil disimpan.');
        redirect('rprk/detail/' . rawurlencode($id));
    }

    public function update_status($id)
    {
        if (!$this->perms['change_status']) show_error('Akses ditolak.', 403);
        $raw = $this->input->post('status', TRUE);
        $status = in_array($raw, array('Done', 'On Going', ''), TRUE) ? $raw : '';
        $this->Rprk_model->update($id, array('status' => $status));
        $this->User_model->log_activity($this->user_id, $this->user_nama, 'mengubah status', $id . ' -> ' . ($status ?: 'Menunggu'), 'status');
        redirect('data-rprk');
    }

    public function delete($id)
    {
        if (!$this->perms['delete']) show_error('Akses ditolak: hanya Administrator yang dapat menghapus.', 403);
        $this->Rprk_model->delete($id);
        $this->User_model->log_activity($this->user_id, $this->user_nama, 'menghapus dokumen', $id, 'data');
        $this->session->set_flashdata('success', $id . ' berhasil dihapus.');
        redirect('data-rprk');
    }

    public function mitigasi()
    {
        $records = $this->Rprk_model->get_all();
        $selected_id = $this->input->get('rprk_id', TRUE) ?: ($records[0]->id ?? '');
        $data = array('title' => 'Lampiran Mitigasi — RPRK Monitor', 'active_nav' => 'mitigasi', 'perms' => $this->perms,
            'records' => $records, 'selected_id' => $selected_id, 'items' => $selected_id ? $this->Rprk_model->get_mitigasi_items($selected_id) : array());
        $this->load->view('layouts/header', $data); $this->load->view('rprk/mitigasi', $data); $this->load->view('layouts/footer', $data);
    }

    public function save_mitigasi($rprk_id)
    {
        if (!$this->perms['edit']) show_error('Akses ditolak.', 403);
        $raw_items = $this->input->post('items', TRUE);
        $this->Rprk_model->save_mitigasi_items($rprk_id, is_array($raw_items) ? $raw_items : array());
        $this->User_model->log_activity($this->user_id, $this->user_nama, 'memperbarui lampiran mitigasi', $rprk_id, 'data');
        $this->session->set_flashdata('success', 'Lampiran mitigasi untuk ' . $rprk_id . ' berhasil disimpan.');
        redirect('lampiran-mitigasi?rprk_id=' . rawurlencode($rprk_id));
    }

    public function reports()
    {
        $records = $this->Rprk_model->get_all();
        $data = array('title' => 'Laporan & Ekspor — RPRK Monitor', 'active_nav' => 'laporan', 'stats' => $this->Rprk_model->get_stats($records), 'history' => $this->User_model->get_export_history(15));
        $this->load->view('layouts/header', $data); $this->load->view('reports/index', $data); $this->load->view('layouts/footer', $data);
    }

    public function export_csv()
    {
        $records = $this->Rprk_model->get_all();
        $filename = 'Data_RPRK_' . date('Ymd_Hi') . '.csv';
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        $out = fopen('php://output', 'w'); fwrite($out, "\xEF\xBB\xBF");
        fputcsv($out, array('ID','No','Judul RPRK','Status','Counterpart','ND Permohonan','Tgl Permohonan','Target','Tgl Penyampaian','ND Penyampaian','Lead Time (hari)','PIC 1','PIC 2','PIC 3','PIC Lini 1','Dokumen Perencanaan','Link RPRK','URL Tautan','Risiko Sebelum Mitigasi','Risiko Setelah Mitigasi','Keterangan'));
        $codes = rprk_prob_codes();
        foreach ($records as $r) {
            $inh = ($r->inherent_probabilitas && $r->inherent_dampak) ? $codes[$r->inherent_probabilitas].$r->inherent_dampak.' ('.$r->inherent_skor.' - '.$r->inherent_level.')' : '';
            $res = ($r->residual_probabilitas && $r->residual_dampak) ? $codes[$r->residual_probabilitas].$r->residual_dampak.' ('.$r->residual_skor.' - '.$r->residual_level.')' : '';
            fputcsv($out, array($r->id,$r->no_urut,$r->judul,status_label_id(derive_rprk_status($r)),$r->counterpart,$r->nota_dinas_permohonan,$r->tanggal_permohonan,$r->target_penyelesaian,$r->tanggal_penyampaian,$r->nota_dinas_penyampaian,$r->lead_time_hari,$r->pic_1,$r->pic_2,$r->pic_3,$r->pic_lini_pertama,$r->dokumen_perencanaan,$r->link_rprk,$r->link_url,$inh,$res,$r->keterangan));
        }
        fclose($out);
        $this->User_model->log_export($filename, 'CSV', count($records), $this->user_nama);
    }

    public function export_excel()
    {
        $records = $this->Rprk_model->get_all();
        $filename = 'Laporan_RPRK_' . date('Ymd_Hi') . '.xlsx';
        if (class_exists('\PhpOffice\PhpSpreadsheet\Spreadsheet')) {
            $spreadsheet = new \PhpOffice\PhpSpreadsheet\Spreadsheet();
            $sheet = $spreadsheet->getActiveSheet()->setTitle('Data RPRK');
            $sheet->fromArray(array('ID','No','Judul RPRK','Status','Counterpart','Tgl Mohon','Target','Tgl Sampaikan','Lead Time (hr)','PIC 1','Link RPRK','URL Tautan','Sebelum Mitigasi','Setelah Mitigasi','Keterangan'), NULL, 'A1');
            $rowIdx = 2; $codes = rprk_prob_codes();
            foreach ($records as $r) {
                $inh = ($r->inherent_probabilitas && $r->inherent_dampak) ? $codes[$r->inherent_probabilitas].$r->inherent_dampak.' ('.$r->inherent_skor.' - '.$r->inherent_level.')' : '-';
                $res = ($r->residual_probabilitas && $r->residual_dampak) ? $codes[$r->residual_probabilitas].$r->residual_dampak.' ('.$r->residual_skor.' - '.$r->residual_level.')' : '-';
                $sheet->fromArray(array($r->id,$r->no_urut,$r->judul,status_label_id(derive_rprk_status($r)),$r->counterpart,$r->tanggal_permohonan,$r->target_penyelesaian,$r->tanggal_penyampaian,$r->lead_time_hari,$r->pic_1,$r->link_rprk,$r->link_url,$inh,$res,$r->keterangan), NULL, 'A' . $rowIdx++);
            }
            $writer = new \PhpOffice\PhpSpreadsheet\Writer\Xlsx($spreadsheet);
            header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            header('Content-Disposition: attachment; filename="' . $filename . '"');
            $writer->save('php://output');
            $this->User_model->log_export($filename, 'Excel', count($records), $this->user_nama);
            return;
        }
        $this->export_csv();
    }

    public function export_pdf()
    {
        $records = $this->Rprk_model->get_all();
        $html = $this->load->view('reports/pdf_template', array('records' => $records, 'stats' => $this->Rprk_model->get_stats($records), 'mitigasi' => $this->Rprk_model->get_all_mitigasi_grouped(), 'user' => $this->user_nama), TRUE);
        $filename = 'Laporan_RPRK_' . date('Ymd_Hi') . '.pdf';
        if (class_exists('\Dompdf\Dompdf')) {
            $dompdf = new \Dompdf\Dompdf();
            $dompdf->loadHtml($html); $dompdf->setPaper('A4', 'landscape'); $dompdf->render();
            $this->User_model->log_export($filename, 'PDF', count($records), $this->user_nama);
            $dompdf->stream($filename, array('Attachment' => TRUE));
            return;
        }
        echo $html;
    }
}
