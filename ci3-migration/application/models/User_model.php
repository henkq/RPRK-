<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class User_model extends CI_Model
{
    protected $table = 'users';

    public function get_all() { return $this->db->order_by('id', 'ASC')->get($this->table)->result(); }
    public function get_by_id($id) { return $this->db->get_where($this->table, array('id' => $id))->row(); }
    public function get_by_email($email) { return $this->db->get_where($this->table, array('email' => strtolower(trim($email))))->row(); }

    public function verify_login($email, $plain_password)
    {
        $user = $this->get_by_email($email);
        if (!$user || $user->status !== 'Aktif') return FALSE;
        if (!password_verify($plain_password, $user->password_hash)) return FALSE;
        $this->db->where('id', $user->id)->update($this->table, array('terakhir_aktif' => date('Y-m-d H:i:s')));
        return $user;
    }

    public function insert($data) { return $this->db->insert($this->table, $data); }
    public function update($id, $data) { return $this->db->where('id', $id)->update($this->table, $data); }
    public function delete($id) { return $this->db->where('id', $id)->delete($this->table); }

    public function log_activity($user_id, $aktor, $aksi, $target, $kategori = 'data')
    {
        return $this->db->insert('activity_logs', array('user_id' => $user_id, 'aktor' => $aktor, 'aksi' => $aksi, 'target' => $target, 'kategori' => $kategori));
    }

    public function get_recent_activities($limit = 20)
    {
        return $this->db->order_by('id', 'DESC')->limit((int)$limit)->get('activity_logs')->result();
    }

    public function log_export($nama_file, $format, $jumlah_baris, $dibuat_oleh)
    {
        return $this->db->insert('export_history', array('nama_file' => $nama_file, 'format' => $format, 'jumlah_baris' => (int)$jumlah_baris, 'dibuat_oleh' => $dibuat_oleh));
    }

    public function get_export_history($limit = 20)
    {
        return $this->db->order_by('id', 'DESC')->limit((int)$limit)->get('export_history')->result();
    }
}
