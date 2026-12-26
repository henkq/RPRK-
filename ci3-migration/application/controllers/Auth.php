<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Auth extends CI_Controller
{
    public function __construct() { parent::__construct(); $this->load->model('User_model'); }

    public function login()
    {
        if ($this->session->userdata('rprk_user_id')) redirect('ringkasan');
        if ($this->input->method() === 'post') {
            $user = $this->User_model->verify_login($this->input->post('email', TRUE), (string)$this->input->post('password'));
            if ($user) {
                $this->session->set_userdata(array('rprk_user_id' => $user->id, 'rprk_user_nama' => $user->nama, 'rprk_user_role' => $user->role, 'rprk_user_unit' => $user->unit));
                $this->User_model->log_activity($user->id, $user->nama, 'masuk ke sistem', 'Sesi Login', 'auth');
                redirect('ringkasan');
            }
            $this->session->set_flashdata('error', 'Email atau kata sandi tidak valid, atau akun nonaktif.');
        }
        $this->load->view('auth/login');
    }

    public function logout()
    {
        $uid = $this->session->userdata('rprk_user_id');
        if ($uid) $this->User_model->log_activity($uid, $this->session->userdata('rprk_user_nama'), 'keluar dari sistem', 'Sesi Logout', 'auth');
        $this->session->sess_destroy();
        redirect('login');
    }
}
