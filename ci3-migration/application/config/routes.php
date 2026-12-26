<?php
defined('BASEPATH') OR exit('No direct script access allowed');

$route['default_controller'] = 'dashboard';
$route['404_override'] = '';
$route['translate_uri_dashes'] = FALSE;

// Autentikasi
$route['login']  = 'auth/login';
$route['logout'] = 'auth/logout';

// Dashboard
$route['ringkasan'] = 'dashboard/index';
$route['analitik']  = 'dashboard/analytics';

// RPRK CRUD, Input, Heatmap, Lampiran Mitigasi & Ekspor
$route['data-rprk']                      = 'rprk/index';
$route['input-rprk']                     = 'rprk/input';
$route['rprk/store']                     = 'rprk/store';
$route['rprk/detail/(:any)']             = 'rprk/detail/$1';
$route['rprk/edit/(:any)']               = 'rprk/edit/$1';
$route['rprk/update/(:any)']             = 'rprk/update/$1';
$route['rprk/delete/(:any)']             = 'rprk/delete/$1';
$route['rprk/status/(:any)']             = 'rprk/update_status/$1';
$route['lampiran-mitigasi']              = 'rprk/mitigasi';
$route['lampiran-mitigasi/save/(:any)']  = 'rprk/save_mitigasi/$1';
$route['laporan']                        = 'rprk/reports';
$route['laporan/export/csv']             = 'rprk/export_csv';
$route['laporan/export/excel']           = 'rprk/export_excel';
$route['laporan/export/pdf']             = 'rprk/export_pdf';

// Manajemen Pengguna (RBAC Administrator)
$route['pengguna']                = 'users/index';
$route['pengguna/store']          = 'users/store';
$route['pengguna/update/(:any)']  = 'users/update/$1';
$route['pengguna/delete/(:any)']  = 'users/delete/$1';
