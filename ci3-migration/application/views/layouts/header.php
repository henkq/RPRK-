<?php defined('BASEPATH') OR exit('No direct script access allowed');
$nav = $active_nav ?? 'ringkasan';
$role = $this->session->userdata('rprk_user_role');
$nama = $this->session->userdata('rprk_user_nama');
$perms = role_permissions($role);
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= html_escape($title ?? 'RPRK Monitor') ?></title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet">
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
    <style>body{font-family:'DM Sans',sans-serif}.font-display{font-family:'Plus Jakarta Sans',sans-serif}.font-mono{font-family:'JetBrains Mono',monospace}</style>
</head>
<body class="bg-slate-50 text-slate-900 min-h-screen flex">
    <aside class="w-64 shrink-0 bg-slate-900 text-slate-200 hidden md:flex flex-col min-h-screen">
        <div class="px-5 py-5 border-b border-slate-800">
            <div class="font-display text-lg font-bold text-white tracking-tight">RPRK Monitor</div>
            <div class="text-xs text-slate-400 mt-0.5">CodeIgniter 3 · MySQL</div>
        </div>
        <nav class="flex-1 p-3 space-y-1 text-sm">
            <?php
            $links = array(array('key' => 'ringkasan', 'url' => 'ringkasan', 'label' => 'Ringkasan'), array('key' => 'analitik', 'url' => 'analitik', 'label' => 'Analitik'), array('key' => 'data', 'url' => 'data-rprk', 'label' => 'Data RPRK'));
            if ($perms['create']) $links[] = array('key' => 'input', 'url' => 'input-rprk', 'label' => 'Input RPRK');
            $links[] = array('key' => 'mitigasi', 'url' => 'lampiran-mitigasi', 'label' => 'Lampiran Mitigasi');
            $links[] = array('key' => 'laporan', 'url' => 'laporan', 'label' => 'Laporan & Ekspor');
            if ($perms['manage_users']) $links[] = array('key' => 'pengguna', 'url' => 'pengguna', 'label' => 'Manajemen Pengguna');
            foreach ($links as $l): $active = ($nav === $l['key']); ?>
            <a href="<?= site_url($l['url']) ?>" class="flex items-center px-3 py-2.5 rounded-lg transition-colors <?= $active ? 'bg-blue-600 text-white font-semibold' : 'text-slate-300 hover:bg-slate-800 hover:text-white' ?>"><?= html_escape($l['label']) ?></a>
            <?php endforeach; ?>
        </nav>
        <div class="p-4 border-t border-slate-800 text-xs">
            <div class="font-semibold text-white truncate"><?= html_escape($nama) ?></div>
            <div class="text-slate-400 truncate mt-0.5"><?= html_escape($role) ?></div>
            <a href="<?= site_url('logout') ?>" class="inline-block mt-3 text-rose-400 hover:text-rose-300 font-medium">Keluar dari sistem →</a>
        </div>
    </aside>
    <div class="flex-1 flex flex-col min-w-0">
        <header class="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4">
            <div class="text-sm font-medium text-slate-600 truncate"><?= html_escape($title ?? 'RPRK Monitor') ?></div>
            <div class="flex items-center gap-3 text-xs text-slate-500">
                <span class="hidden sm:inline font-medium text-slate-700"><?= html_escape($nama) ?></span>
                <a href="<?= site_url('logout') ?>" class="md:hidden text-rose-600 font-semibold">Keluar</a>
            </div>
        </header>
        <main class="flex-1 p-5 md:p-7 max-w-[1440px] w-full mx-auto">
            <?php if ($this->session->flashdata('success')): ?><div class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><?= html_escape($this->session->flashdata('success')) ?></div><?php endif; ?>
            <?php if ($this->session->flashdata('error')): ?><div class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><?= html_escape($this->session->flashdata('error')) ?></div><?php endif; ?>
