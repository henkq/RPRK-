<?php defined('BASEPATH') OR exit('No direct script access allowed'); ?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Masuk — RPRK Monitor</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@700&display=swap" rel="stylesheet">
    <style>body{font-family:'DM Sans',sans-serif}.font-display{font-family:'Plus Jakarta Sans',sans-serif}</style>
</head>
<body class="bg-slate-900 min-h-screen flex items-center justify-center p-4">
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div class="bg-slate-950 px-7 py-6 text-white border-b-2 border-blue-600">
            <h1 class="font-display text-2xl font-bold tracking-tight">RPRK Monitor</h1>
            <p class="text-xs text-slate-400 mt-1">Dashboard Monitoring &amp; Pelaporan Risiko — CodeIgniter 3 &amp; MySQL</p>
        </div>
        <div class="p-7">
            <?php if ($this->session->flashdata('error')): ?><div class="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"><?= html_escape($this->session->flashdata('error')) ?></div><?php endif; ?>
            <?= form_open('login', array('class' => 'space-y-4')) ?>
                <div><label class="block text-xs font-semibold text-slate-700 mb-1">Email</label><input type="email" name="email" required placeholder="gilang.permana@rprk.co.id" class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"></div>
                <div><label class="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi</label><input type="password" name="password" required placeholder="••••••••" class="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"></div>
                <button type="submit" class="w-full rounded-lg bg-slate-900 text-white py-2.5 text-sm font-semibold hover:bg-slate-800">Masuk ke Dashboard</button>
            <?= form_close() ?>
            <div class="mt-5 rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600">
                <div class="font-semibold text-slate-800 mb-1">Akun demo awal (password: <code>password</code>)</div>
                <div>Admin: gilang.permana@rprk.co.id</div>
                <div>Reviewer: bayu.yudhistira@rprk.co.id</div>
            </div>
        </div>
    </div>
</body>
</html>
