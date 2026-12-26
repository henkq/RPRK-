<?php
defined('BASEPATH') OR exit('No direct script access allowed');

if (!function_exists('rprk_risk_matrix')) {
    function rprk_risk_matrix()
    {
        return array(
            1 => array(1 => 1, 2 => 5,  3 => 10, 4 => 15, 5 => 20),
            2 => array(1 => 2, 2 => 6,  3 => 11, 4 => 16, 5 => 21),
            3 => array(1 => 3, 2 => 8,  3 => 13, 4 => 18, 5 => 23),
            4 => array(1 => 4, 2 => 9,  3 => 14, 4 => 19, 5 => 24),
            5 => array(1 => 7, 2 => 12, 3 => 17, 4 => 22, 5 => 25),
        );
    }
}

if (!function_exists('rprk_prob_codes')) {
    function rprk_prob_codes()
    {
        return array(1 => 'A', 2 => 'B', 3 => 'C', 4 => 'D', 5 => 'E');
    }
}

if (!function_exists('rprk_prob_labels')) {
    function rprk_prob_labels()
    {
        return array(
            1 => 'Sangat Jarang Terjadi',
            2 => 'Jarang Terjadi',
            3 => 'Bisa Terjadi',
            4 => 'Sangat Mungkin Terjadi',
            5 => 'Hampir Pasti Terjadi',
        );
    }
}

if (!function_exists('rprk_dampak_labels')) {
    function rprk_dampak_labels()
    {
        return array(
            1 => 'Sangat Rendah',
            2 => 'Rendah',
            3 => 'Moderat',
            4 => 'Tinggi',
            5 => 'Sangat Tinggi',
        );
    }
}

if (!function_exists('calculate_risk_score')) {
    function calculate_risk_score($dampak, $probabilitas)
    {
        $d = max(1, min(5, (int)$dampak));
        $p = max(1, min(5, (int)$probabilitas));
        $m = rprk_risk_matrix();
        return isset($m[$p][$d]) ? $m[$p][$d] : ($d * $p);
    }
}

if (!function_exists('get_risk_level')) {
    function get_risk_level($skor)
    {
        $s = (int)$skor;
        if ($s <= 5)  return 'Low';
        if ($s <= 11) return 'Low to Moderate';
        if ($s <= 15) return 'Moderate';
        if ($s <= 19) return 'Moderate to High';
        return 'High';
    }
}

if (!function_exists('get_risk_colors')) {
    function get_risk_colors($level)
    {
        switch ($level) {
            case 'Low':              return array('bg' => '#00B050', 'fg' => '#FFFFFF');
            case 'Low to Moderate':  return array('bg' => '#92D050', 'fg' => '#0F172A');
            case 'Moderate':         return array('bg' => '#FFFF00', 'fg' => '#0F172A');
            case 'Moderate to High': return array('bg' => '#FFC000', 'fg' => '#0F172A');
            case 'High':
            default:                 return array('bg' => '#FF0000', 'fg' => '#FFFFFF');
        }
    }
}

if (!function_exists('normalize_safe_url')) {
    function normalize_safe_url($raw)
    {
        $trimmed = trim((string)$raw);
        if ($trimmed === '') return NULL;
        if (!preg_match('#^https?://#i', $trimmed)) {
            if (strpos($trimmed, ':') !== FALSE) return NULL;
            $trimmed = 'https://' . $trimmed;
        }
        $parts = @parse_url($trimmed);
        if (!$parts || empty($parts['scheme']) || empty($parts['host'])) return NULL;
        $scheme = strtolower($parts['scheme']);
        if ($scheme !== 'http' && $scheme !== 'https') return NULL;
        return filter_var($trimmed, FILTER_VALIDATE_URL) ? $trimmed : NULL;
    }
}

if (!function_exists('derive_rprk_status')) {
    function derive_rprk_status($row)
    {
        $st = is_object($row) ? trim((string)$row->status) : trim((string)($row['status'] ?? ''));
        if ($st === 'Done' || $st === 'On Going') return $st;
        $ket = is_object($row) ? strtolower((string)$row->keterangan) : strtolower((string)($row['keterangan'] ?? ''));
        if (strpos($ket, 'dibatalkan') !== FALSE) return 'Cancelled';
        if ($ket !== '' && strpos($ket, 'progress') !== FALSE) return 'On Going';
        return 'Pending';
    }
}

if (!function_exists('status_label_id')) {
    function status_label_id($status)
    {
        switch ($status) {
            case 'Done':      return 'Selesai';
            case 'On Going':  return 'Berjalan';
            case 'Cancelled': return 'Dibatalkan';
            default:          return 'Menunggu';
        }
    }
}

if (!function_exists('role_permissions')) {
    function role_permissions($role)
    {
        $map = array(
            'Administrator' => array('create' => TRUE, 'edit' => TRUE, 'delete' => TRUE, 'change_status' => TRUE, 'manage_users' => TRUE, 'export' => TRUE),
            'Reviewer RQM' => array('create' => TRUE, 'edit' => TRUE, 'delete' => FALSE, 'change_status' => TRUE, 'manage_users' => FALSE, 'export' => TRUE),
            'Koordinator Lini Pertama' => array('create' => TRUE, 'edit' => FALSE, 'delete' => FALSE, 'change_status' => FALSE, 'manage_users' => FALSE, 'export' => TRUE),
            'Eksekutif' => array('create' => FALSE, 'edit' => FALSE, 'delete' => FALSE, 'change_status' => FALSE, 'manage_users' => FALSE, 'export' => TRUE),
        );
        return isset($map[$role]) ? $map[$role] : $map['Eksekutif'];
    }
}
