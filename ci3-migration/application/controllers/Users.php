<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Users extends CI_Controller
{
    public function __construct()
    {
        parent::__construct();
        if (!$this->session->userdata('rprk_user_id')) redirect('login');
        $perms = role_permissions($this->session->userdata('rprk_user_role'));
        if (!$perms['manage_users']) show_error('Akses ditolak: manajemen pengguna khusus Administrator.', 403);
        $this->load->model('User_model');
    }

    public function index()
    {
        $data = array('title' => 'Manajemen Pengguna — RPRK Monitor', 'active_nav' => 'pengguna', 'users' => $this->User_model->get_all());
        $this->load->view('layouts/header', $data); $this->load->view('users/index', $data); $this->load->view('layouts/footer', $data);
    }

    public function store()
    {
        $email = strtolower(trim((string)$this->input->post('email', TRUE)));
        $nama = trim((string)$this->input->post('nama', TRUE));
        $pass = (string)$this->input->post('password');
        if ($email === '' || $nama === '' || strlen($pass) < 6) {
            $this->session->set_flashdata('error', 'Nama, email, dan password minimal 6 karakter wajib diisi.');
            redirect('pengguna');
        }
        if ($this->User_model->get_by_email($email)) {
            $this->session->set_flashdata('error', 'Email sudah terdaftar.');
            redirect('pengguna');
        }
        $role = $this->input->post('role', TRUE);
        if (!in_array($role, array('Administrator','Reviewer RQM','Koordinator Lini Pertama','Eksekutif'), TRUE)) $role = 'Eksekutif';
        $this->User_model->insert(array(
            'id' => 'USR-' . strtoupper(substr(md5(uniqid('', TRUE)), 0, 5)), 'nama' => $nama, 'email' => $email,
            'password_hash' => password_hash($pass, PASSWORD_BCRYPT), 'role' => $role,
            'unit' => trim((string)$this->input->post('unit', TRUE)) ?: 'RQM Group',
            'jabatan' => trim((string)$this->input->post('jabatan', TRUE)) ?: 'Staff', 'status' => 'Aktif',
        ));
        $this->session->set_flashdata('success', 'Pengguna ' . $nama . ' berhasil ditambahkan.');
        redirect('pengguna');
    }

    public function update($id)
    {
        $role = $this->input->post('role', TRUE);
        $status = $this->input->post('status', TRUE);
        $payload = array(
            'nama' => trim((string)$this->input->post('nama', TRUE)),
            'role' => in_array($role, array('Administrator','Reviewer RQM','Koordinator Lini Pertama','Eksekutif'), TRUE) ? $role : 'Eksekutif',
            'unit' => trim((string)$this->input->post('unit', TRUE)), 'jabatan' => trim((string)$this->input->post('jabatan', TRUE)),
            'status' => in_array($status, array('Aktif', 'Nonaktif'), TRUE) ? $status : 'Aktif',
        );
        $new_pass = (string)$this->input->post('password');
        if ($new_pass !== '' && strlen($new_pass) >= 6) $payload['password_hash'] = password_hash($new_pass, PASSWORD_BCRYPT);
        $this->User_model->update($id, $payload);
        $this->session->set_flashdata('success', 'Data pengguna berhasil diperbarui.');
        redirect('pengguna');
    }

    public function delete($id)
    {
        if ($id === $this->session->userdata('rprk_user_id')) {
            $this->session->set_flashdata('error', 'Anda tidak dapat menghapus akun sendiri.');
            redirect('pengguna');
        }
        $this->User_model->delete($id);
        $this->session->set_flashdata('success', 'Pengguna berhasil dihapus.');
        redirect('pengguna');
    }
}
