<?php defined('BASEPATH') OR exit('No direct script access allowed'); ?>
<div class="space-y-6">
    <div><h1 class="font-display text-2xl font-bold text-slate-900">Analitik Kinerja RPRK</h1><p class="text-sm text-slate-500 mt-1">Distribusi tren permohonan bulanan dan beban kerja per unit counterpart</p></div>
    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div class="bg-white rounded-xl border border-slate-200 p-5"><h2 class="font-display text-sm font-semibold mb-4">Tren Permohonan vs Selesai</h2><canvas id="timelineChart" height="220"></canvas></div>
        <div class="bg-white rounded-xl border border-slate-200 p-5"><h2 class="font-display text-sm font-semibold mb-4">Distribusi per Unit Counterpart</h2><canvas id="unitChart" height="220"></canvas></div>
    </div>
</div>
<script>
const timelineData = <?= json_encode($timeline) ?>;
const unitData = <?= json_encode(array_slice($units, 0, 10)) ?>;
new Chart(document.getElementById('timelineChart'), { type: 'bar', data: { labels: timelineData.map(d => d.bulan), datasets: [{ label: 'Masuk', data: timelineData.map(d => d.masuk), backgroundColor: '#1e293b' }, { label: 'Selesai', data: timelineData.map(d => d.selesai), backgroundColor: '#059669' }] }, options: { responsive: true, plugins: { legend: { position: 'bottom' } } } });
new Chart(document.getElementById('unitChart'), { type: 'bar', data: { labels: unitData.map(u => u.unit), datasets: [{ label: 'Selesai', data: unitData.map(u => u.done), backgroundColor: '#059669' }, { label: 'Berjalan', data: unitData.map(u => u.on_going), backgroundColor: '#2563eb' }, { label: 'Menunggu', data: unitData.map(u => u.pending), backgroundColor: '#d97706' }] }, options: { responsive: true, scales: { x: { stacked: true }, y: { stacked: true } }, plugins: { legend: { position: 'bottom' } } } });
</script>
