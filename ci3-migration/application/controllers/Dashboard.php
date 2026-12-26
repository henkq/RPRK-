<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Dashboard extends CI_Controller
{
    public function __construct()
    {
        parent::__construct();
        if (!$this->session->userdata('rprk_user_id')) redirect('login');
        $this->load->model('Rprk_model');
        $this->load->model('User_model');
    }

    public function index()
    {
        $records = $this->Rprk_model->get_all();
        $data = array('title' => 'Ringkasan — RPRK Monitor', 'active_nav' => 'ringkasan', 'stats' => $this->Rprk_model->get_stats($records),
            'records' => array_slice($records, 0, 8), 'units' => $this->Rprk_model->get_counterpart_breakdown($records), 'activities' => $this->User_model->get_recent_activities(8));
        $this->load->view('layouts/header', $data); $this->load->view('dashboard/index', $data); $this->load->view('layouts/footer', $data);
    }

    public function analytics()
    {
        $records = $this->Rprk_model->get_all();
        $data = array('title' => 'Analitik — RPRK Monitor', 'active_nav' => 'analitik', 'stats' => $this->Rprk_model->get_stats($records),
            'timeline' => $this->Rprk_model->get_monthly_timeline($records), 'units' => $this->Rprk_model->get_counterpart_breakdown($records), 'records' => $records);
        $this->load->view('layouts/header', $data); $this->load->view('dashboard/analytics', $data); $this->load->view('layouts/footer', $data);
    }
}
