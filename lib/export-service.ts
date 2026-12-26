import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ExportConfig, RawRprkStatus, RiskMitigationItem, RprkRecord } from './types';
import {
  RPRK_TEMPLATE_HEADERS,
  buildCounterpartBreakdown,
  buildPicWorkload,
  computeRprkStats,
  deriveStatus,
  formatDateId,
  getRecordLinkUrl,
  getSlaStatus,
  getStatusLabel,
  normalizeSafeUrl,
  parseBullets,
  parseRprkCsv,
} from './rprk-utils';
import {
  PROBABILITAS_CODES,
  calculateRiskScore,
  clampScale,
  createSampleMitigationItems,
  getRiskLevel,
  getRiskLevelStyle,
  normalizeMitigationStatus,
} from './risk-matrix';

function timestampSlug(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}${m}${day}_${hh}${mm}`;
}

export function exportRprkToExcel(
  records: RprkRecord[],
  config: ExportConfig
): { filename: string; count: number } {
  const wb = XLSX.utils.book_new();
  const stats = computeRprkStats(records);
  const counterpartData = buildCounterpartBreakdown(records);
  const picData = buildPicWorkload(records);

  // Sheet 1: Ringkasan Eksekutif
  if (config.includeSummary) {
    const summaryRows = [
      [config.judulLaporan || 'Laporan Monitoring RPRK'],
      [config.subjudul || 'RQM Group — Rekapitulasi Kajian Risiko Korporasi'],
      [],
      ['Informasi Laporan', 'Nilai'],
      ['Tanggal Cetak', new Date().toLocaleString('id-ID')],
      ['Disusun Oleh', config.generatedBy],
      ['Cakupan Data', `${records.length} Dokumen RPRK`],
      [],
      ['Indikator Kinerja', 'Nilai'],
      ['Total Dokumen RPRK', stats.total],
      ['Selesai (Done)', stats.done],
      ['Berjalan (On Going)', stats.onGoing],
      ['Menunggu / Review', stats.pending],
      ['Pendapat Rapat (Counterpart)', stats.counterpartOnly],
      ['Tingkat Penyelesaian (Aktif)', `${stats.completionRate}%`],
      ['Rata-rata Lead Time (hari)', stats.avgLeadTime],
      ['Median Lead Time (hari)', stats.medianLeadTime],
      ['Lead Time Tercepat (hari)', stats.minLeadTime],
      ['Lead Time Terlama (hari)', stats.maxLeadTime],
      ['Tepat Waktu SLA', stats.onTimeCount],
      ['Melewati Target SLA', stats.lateCount],
    ];
    if (config.catatanEksekutif.trim()) {
      summaryRows.push([], ['Catatan Eksekutif'], [config.catatanEksekutif.trim()]);
    }
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary['!cols'] = [{ wch: 34 }, { wch: 48 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');
  }

  // Sheet 2: Data RPRK Lengkap
  const dataRows = records.map((r) => {
    const ds = deriveStatus(r);
    const sla = getSlaStatus(r);
    return {
      ID: r.id,
      No: r.no,
      'Judul RPRK': r.judul,
      Status: getStatusLabel(ds),
      Counterpart: r.counterpart || '-',
      'ND Permohonan': r.notaDinasPermohonan || '-',
      'Tanggal Permohonan': formatDateId(r.tanggalPermohonan),
      'Target Penyelesaian': formatDateId(r.targetPenyelesaian),
      'Tanggal Penyampaian': formatDateId(r.tanggalPenyampaian),
      'ND Penyampaian': r.notaDinasPenyampaian || '-',
      'Lead Time (hari)': r.leadTimeHari ?? '-',
      'Ketepatan SLA': sla.label,
      'PIC 1': r.pic1 || '-',
      'PIC 2': r.pic2 || '-',
      'PIC 3': r.pic3 || '-',
      'PIC Lini Pertama': r.picLiniPertama || '-',
      'Dokumen Perencanaan': r.dokumenPerencanaan || '-',
      'Referensi Folder': r.linkRprk || '-',
      'Tautan / URL': getRecordLinkUrl(r) || '-',
      'Risiko Sebelum Mitigasi (Inherent)':
        r.inherentProbabilitas && r.inherentDampak
          ? `${PROBABILITAS_CODES[r.inherentProbabilitas]}${r.inherentDampak} (${calculateRiskScore(r.inherentDampak, r.inherentProbabilitas)} - ${getRiskLevel(calculateRiskScore(r.inherentDampak, r.inherentProbabilitas))})`
          : '-',
      'Risiko Setelah Mitigasi (Residual)':
        r.residualProbabilitas && r.residualDampak
          ? `${PROBABILITAS_CODES[r.residualProbabilitas]}${r.residualDampak} (${calculateRiskScore(r.residualDampak, r.residualProbabilitas)} - ${getRiskLevel(calculateRiskScore(r.residualDampak, r.residualProbabilitas))})`
          : '-',
      Keterangan: r.keterangan || '-',
    };
  });
  const wsData = XLSX.utils.json_to_sheet(dataRows);
  wsData['!cols'] = [
    { wch: 11 },
    { wch: 5 },
    { wch: 48 },
    { wch: 18 },
    { wch: 12 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 28 },
    { wch: 22 },
    { wch: 16 },
    { wch: 22 },
    { wch: 28 },
    { wch: 64 },
  ];
  XLSX.utils.book_append_sheet(wb, wsData, 'Data RPRK');

  // Sheet 3 & 4: Breakdown
  if (config.includeBreakdown) {
    const unitRows = counterpartData.map((c) => ({
      'Unit Counterpart': c.unit,
      Total: c.total,
      Selesai: c.done,
      Berjalan: c.onGoing,
      'Menunggu / Review': c.pending,
      'Pendapat Rapat': c.counterpart,
      'Rata-rata Lead Time (hari)': c.avgLeadTime ?? '-',
    }));
    const wsUnit = XLSX.utils.json_to_sheet(unitRows);
    wsUnit['!cols'] = [
      { wch: 22 },
      { wch: 8 },
      { wch: 10 },
      { wch: 10 },
      { wch: 18 },
      { wch: 16 },
      { wch: 24 },
    ];
    XLSX.utils.book_append_sheet(wb, wsUnit, 'Rekap Counterpart');

    const picRows = picData.map((p) => ({
      'Nama PIC': p.nama,
      'Total Penugasan': p.total,
      Selesai: p.done,
      Berjalan: p.onGoing,
      'Menunggu / Review': p.pending,
      'Pendapat Rapat': p.counterpart,
    }));
    const wsPic = XLSX.utils.json_to_sheet(picRows);
    wsPic['!cols'] = [
      { wch: 32 },
      { wch: 16 },
      { wch: 10 },
      { wch: 10 },
      { wch: 18 },
      { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, wsPic, 'Beban Kerja PIC');
  }

  // Sheet 5: Lampiran Risiko (Sebelum / Inherent & Sesudah / Residual Mitigasi)
  const mitigationRows: Array<Array<string | number>> = [];
  records.forEach((r) => {
    (r.mitigasiItems || []).forEach((m, idx) => {
      const inhScore = calculateRiskScore(m.inherentDampak, m.inherentProbabilitas);
      const inhLevel = getRiskLevel(inhScore);
      const resScore = calculateRiskScore(m.residualDampak, m.residualProbabilitas);
      const resLevel = getRiskLevel(resScore);
      mitigationRows.push([
        r.id,
        idx + 1,
        m.risiko,
        m.penyebab,
        m.dampak,
        m.inherentDampak,
        m.inherentProbabilitas,
        inhScore,
        inhLevel,
        m.rencanaMitigasi,
        m.pic,
        m.biayaMitigasi,
        m.statusMitigasi,
        m.residualDampak,
        m.residualProbabilitas,
        resScore,
        resLevel,
        m.klarifikasi,
        m.evidence,
        m.timeline,
      ]);
    });
  });

  if (mitigationRows.length > 0) {
    const headerRow1 = [
      'ID RPRK',
      'NO',
      'RISIKO',
      'PENYEBAB',
      'DAMPAK',
      'Inherent (Sebelum Mitigasi)',
      '',
      '',
      '',
      'RENCANA PERLAKUAN RISIKO (MITIGASI)',
      'PIC',
      'Biaya Mitigasi (Optional)',
      'Status Mitigasi',
      'Residual (Sesudah Mitigasi)',
      '',
      '',
      '',
      'Klarifikasi',
      'EVIDENCE (Dokumen/Kajian yang terkait)',
      'TIMELINE',
    ];
    const headerRow2 = [
      '', '', '', '', '',
      'Skala Dampak', 'Skala Probabilitas', 'Skala Risiko', 'Level Risiko',
      '', '', '', '',
      'Skala Dampak', 'Skala Probabilitas', 'Skala Risiko', 'Level Risiko',
      '', '', '',
    ];
    const wsMit = XLSX.utils.aoa_to_sheet([headerRow1, headerRow2, ...mitigationRows]);
    wsMit['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } },
      { s: { r: 0, c: 1 }, e: { r: 1, c: 1 } },
      { s: { r: 0, c: 2 }, e: { r: 1, c: 2 } },
      { s: { r: 0, c: 3 }, e: { r: 1, c: 3 } },
      { s: { r: 0, c: 4 }, e: { r: 1, c: 4 } },
      { s: { r: 0, c: 5 }, e: { r: 0, c: 8 } },
      { s: { r: 0, c: 9 }, e: { r: 1, c: 9 } },
      { s: { r: 0, c: 10 }, e: { r: 1, c: 10 } },
      { s: { r: 0, c: 11 }, e: { r: 1, c: 11 } },
      { s: { r: 0, c: 12 }, e: { r: 1, c: 12 } },
      { s: { r: 0, c: 13 }, e: { r: 0, c: 16 } },
      { s: { r: 0, c: 17 }, e: { r: 1, c: 17 } },
      { s: { r: 0, c: 18 }, e: { r: 1, c: 18 } },
      { s: { r: 0, c: 19 }, e: { r: 1, c: 19 } },
    ];
    wsMit['!cols'] = [
      { wch: 11 }, { wch: 5 }, { wch: 28 }, { wch: 26 }, { wch: 26 },
      { wch: 12 }, { wch: 14 }, { wch: 11 }, { wch: 16 },
      { wch: 30 }, { wch: 16 }, { wch: 16 }, { wch: 16 },
      { wch: 12 }, { wch: 14 }, { wch: 11 }, { wch: 16 },
      { wch: 22 }, { wch: 24 }, { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, wsMit, 'Lampiran Mitigasi');
  }

  const filename = `Laporan_RPRK_${timestampSlug()}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { filename, count: records.length };
}

export function exportRprkToPdf(
  records: RprkRecord[],
  config: ExportConfig
): { filename: string; count: number } {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const stats = computeRprkStats(records);

  // Executive header band
  doc.setFillColor(15, 23, 42); // Slate-900
  doc.rect(0, 0, pageWidth, 26, 'F');

  // Accent thin rule under header
  doc.setFillColor(30, 64, 175); // Blue-800
  doc.rect(0, 26, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(config.judulLaporan || 'Laporan Monitoring RPRK', margin, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    config.subjudul || 'Rekapitulasi Kajian Risiko Korporasi & Pengendalian SLA',
    margin,
    18
  );

  const dateLabel = `Dicetak: ${new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })}  |  Oleh: ${config.generatedBy}`;
  doc.text(dateLabel, pageWidth - margin, 11.5, { align: 'right' });
  doc.text(`Total Cakupan: ${records.length} Dokumen RPRK`, pageWidth - margin, 18, {
    align: 'right',
  });

  let cursorY = 34;

  if (config.includeSummary) {
    // KPI Strip
    const boxGap = 4;
    const boxCount = 5;
    const boxWidth = (pageWidth - margin * 2 - boxGap * (boxCount - 1)) / boxCount;
    const kpis = [
      { label: 'TOTAL DOKUMEN', value: String(stats.total), sub: `${stats.uniqueCounterparts.length} unit counterpart` },
      { label: 'SELESAI (DONE)', value: String(stats.done), sub: `${stats.completionRate}% tingkat penyelesaian` },
      { label: 'BERJALAN (ON GOING)', value: String(stats.onGoing), sub: 'Dalam proses kajian' },
      { label: 'MENUNGGU / REVIEW', value: String(stats.pending), sub: `${stats.counterpartOnly} pendapat rapat` },
      { label: 'RATA-RATA LEAD TIME', value: `${stats.avgLeadTime} hr`, sub: `Median ${stats.medianLeadTime} hr (${stats.leadTimeCount} data)` },
    ];

    kpis.forEach((kpi, idx) => {
      const x = margin + idx * (boxWidth + boxGap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, cursorY, boxWidth, 18, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label, x + 3.5, cursorY + 5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text(kpi.value, x + 3.5, cursorY + 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.sub, x + 3.5, cursorY + 15.8);
    });

    cursorY += 23;

    // Stacked horizontal progress bar showing status composition
    if (stats.total > 0) {
      const barW = pageWidth - margin * 2;
      const barH = 4;
      const segments: Array<{ count: number; color: [number, number, number] }> = [
        { count: stats.done, color: [21, 128, 61] },
        { count: stats.onGoing, color: [29, 78, 216] },
        { count: stats.pending, color: [180, 83, 9] },
        { count: stats.counterpartOnly, color: [148, 163, 184] },
      ];
      let curX = margin;
      for (const seg of segments) {
        if (seg.count <= 0) continue;
        const segW = (seg.count / stats.total) * barW;
        doc.setFillColor(seg.color[0], seg.color[1], seg.color[2]);
        doc.rect(curX, cursorY, segW, barH, 'F');
        curX += segW;
      }
      cursorY += 8;
    }

    if (config.catatanEksekutif.trim()) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text('Catatan Eksekutif:', margin, cursorY);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      const splitNote = doc.splitTextToSize(
        config.catatanEksekutif.trim(),
        pageWidth - margin * 2 - 28
      );
      doc.text(splitNote, margin + 28, cursorY);
      cursorY += Math.max(6, splitNote.length * 3.5 + 3);
    }
  }

  // Main table
  const tableBody = records.map((r) => {
    const ds = deriveStatus(r);
    const pics = [r.pic1, r.pic2, r.pic3]
      .filter(Boolean)
      .map((p) => (p.length > 20 ? `${p.split(' ').slice(0, 2).join(' ')}` : p))
      .join(', ');
    return [
      r.id,
      r.judul,
      r.counterpart || '—',
      formatDateId(r.tanggalPermohonan),
      formatDateId(r.targetPenyelesaian),
      formatDateId(r.tanggalPenyampaian),
      r.leadTimeHari !== null ? `${r.leadTimeHari} hr` : '—',
      pics || '—',
      getStatusLabel(ds),
    ];
  });

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin, bottom: 14 },
    head: [
      [
        'ID',
        'Judul RPRK',
        'Unit',
        'Tgl Mohon',
        'Target',
        'Tgl Sampaikan',
        'Lead Time',
        'Tim PIC',
        'Status',
      ],
    ],
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 7.2,
      cellPadding: 2.3,
      lineColor: [226, 232, 240],
      lineWidth: 0.15,
      textColor: [30, 41, 59],
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 20, fontStyle: 'bold' },
      1: { cellWidth: 82 },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 23 },
      4: { cellWidth: 23 },
      5: { cellWidth: 23 },
      6: { cellWidth: 17, halign: 'right' },
      7: { cellWidth: 44 },
      8: { cellWidth: 25, fontStyle: 'bold' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 8) {
        const val = String(data.cell.raw || '');
        if (val === 'Selesai') data.cell.styles.textColor = [21, 128, 61];
        else if (val === 'Berjalan') data.cell.styles.textColor = [29, 78, 216];
        else if (val === 'Menunggu / Review')
          data.cell.styles.textColor = [180, 83, 9];
        else data.cell.styles.textColor = [100, 116, 139];
      }
    },
  });

  // Breakdown section on new page if enabled
  if (config.includeBreakdown) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Rekapitulasi per Unit Counterpart & Beban Kerja PIC', margin, 16);

    const cpRows = buildCounterpartBreakdown(records).map((c) => [
      c.unit,
      String(c.total),
      String(c.done),
      String(c.onGoing),
      String(c.pending),
      String(c.counterpart),
      c.avgLeadTime !== null ? `${c.avgLeadTime} hr` : '—',
    ]);

    autoTable(doc, {
      startY: 22,
      margin: { left: margin, right: pageWidth / 2 + 4 },
      head: [['Unit', 'Total', 'Selesai', 'Berjalan', 'Pending', 'Rapat', 'Avg LT']],
      body: cpRows,
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [30, 64, 175], textColor: [255, 255, 255] },
    });

    const picRows = buildPicWorkload(records).map((p) => [
      p.nama,
      String(p.total),
      String(p.done),
      String(p.onGoing),
      String(p.pending),
    ]);

    autoTable(doc, {
      startY: 22,
      margin: { left: pageWidth / 2 + 4, right: margin },
      head: [['Nama PIC', 'Total', 'Selesai', 'Berjalan', 'Pending']],
      body: picRows,
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
    });
  }

  // Detail Appendix
  if (config.includeDetails) {
    const detailed = records.filter((r) => r.keterangan.trim().length > 0);
    if (detailed.length > 0) {
      doc.addPage();
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('Lampiran Keterangan & Progres Kajian Risiko', margin, 16);

      const detailBody = detailed.map((r) => [
        r.id,
        `${r.judul}\n(${r.counterpart || 'Tanpa Unit'} · ${getStatusLabel(
          deriveStatus(r)
        )})`,
        parseBullets(r.keterangan)
          .map((b) => `• ${b}`)
          .join('\n'),
      ]);

      autoTable(doc, {
        startY: 22,
        margin: { left: margin, right: margin, bottom: 14 },
        head: [['ID', 'Judul & Konteks', 'Uraian Keterangan & Progres']],
        body: detailBody,
        styles: {
          fontSize: 6.9,
          cellPadding: 2.5,
          overflow: 'linebreak',
          lineColor: [226, 232, 240],
          lineWidth: 0.15,
        },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        columnStyles: {
          0: { cellWidth: 20, fontStyle: 'bold' },
          1: { cellWidth: 68 },
          2: { cellWidth: pageWidth - margin * 2 - 88 },
        },
      });
    }
  }

  // Lampiran Risiko: Sebelum (Inherent) & Sesudah (Residual) Mitigasi
  const recordsWithMitigation = records.filter(
    (r) => (r.mitigasiItems || []).length > 0
  );
  if (recordsWithMitigation.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(
      'Lampiran Matriks Risiko: Sebelum (Inherent) & Sesudah (Residual) Mitigasi',
      margin,
      15
    );

    const mitBody: Array<Array<string | number>> = [];
    recordsWithMitigation.forEach((r) => {
      (r.mitigasiItems || []).forEach((m, idx) => {
        const inhScore = calculateRiskScore(m.inherentDampak, m.inherentProbabilitas);
        const inhLevel = getRiskLevel(inhScore);
        const resScore = calculateRiskScore(m.residualDampak, m.residualProbabilitas);
        const resLevel = getRiskLevel(resScore);
        mitBody.push([
          `${r.id} #${idx + 1}`,
          m.risiko || '—',
          m.penyebab || '—',
          m.inherentDampak,
          m.inherentProbabilitas,
          inhScore,
          inhLevel,
          m.rencanaMitigasi || '—',
          m.pic || '—',
          m.statusMitigasi,
          m.residualDampak,
          m.residualProbabilitas,
          resScore,
          resLevel,
          m.timeline || '—',
        ]);
      });
    });

    autoTable(doc, {
      startY: 20,
      margin: { left: margin, right: margin, bottom: 14 },
      head: [
        [
          { content: 'ID', rowSpan: 2, styles: { valign: 'middle' } },
          { content: 'Risiko', rowSpan: 2, styles: { valign: 'middle' } },
          { content: 'Penyebab', rowSpan: 2, styles: { valign: 'middle' } },
          {
            content: 'Inherent (Sebelum)',
            colSpan: 4,
            styles: { halign: 'center', fillColor: [56, 189, 248], textColor: [8, 47, 73] },
          },
          { content: 'Rencana Mitigasi', rowSpan: 2, styles: { valign: 'middle' } },
          { content: 'PIC', rowSpan: 2, styles: { valign: 'middle' } },
          { content: 'Status', rowSpan: 2, styles: { valign: 'middle' } },
          {
            content: 'Residual (Sesudah)',
            colSpan: 4,
            styles: { halign: 'center', fillColor: [56, 189, 248], textColor: [8, 47, 73] },
          },
          { content: 'Timeline', rowSpan: 2, styles: { valign: 'middle' } },
        ],
        [
          'D', 'P', 'Skor', 'Level',
          'D', 'P', 'Skor', 'Level',
        ],
      ],
      body: mitBody,
      theme: 'grid',
      styles: {
        fontSize: 6.2,
        cellPadding: 1.8,
        lineColor: [203, 213, 225],
        lineWidth: 0.15,
        textColor: [30, 41, 59],
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: [11, 30, 78],
        textColor: [255, 255, 255],
        fontSize: 6.2,
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 16, fontStyle: 'bold' },
        1: { cellWidth: 34 },
        2: { cellWidth: 26 },
        3: { cellWidth: 7, halign: 'center' },
        4: { cellWidth: 7, halign: 'center' },
        5: { cellWidth: 9, halign: 'center', fontStyle: 'bold' },
        6: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        7: { cellWidth: 40 },
        8: { cellWidth: 18 },
        9: { cellWidth: 18, halign: 'center' },
        10: { cellWidth: 7, halign: 'center' },
        11: { cellWidth: 7, halign: 'center' },
        12: { cellWidth: 9, halign: 'center', fontStyle: 'bold' },
        13: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        14: { cellWidth: 13, halign: 'center' },
      },
      didParseCell(data) {
        if (data.section === 'body') {
          if (data.column.index === 6 || data.column.index === 13) {
            const lvl = String(data.cell.raw || '') as ReturnType<typeof getRiskLevel>;
            const st = getRiskLevelStyle(lvl);
            data.cell.styles.fillColor = st.pdfFill;
            data.cell.styles.textColor = st.pdfText;
          } else if (data.column.index === 5 || data.column.index === 12) {
            const score = Number(data.cell.raw);
            if (!Number.isNaN(score)) {
              const st = getRiskLevelStyle(getRiskLevel(score));
              data.cell.styles.fillColor = st.pdfFill;
              data.cell.styles.textColor = st.pdfText;
            }
          }
        }
      },
    });
  }

  // Footer with page numbers on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 9.5, pageWidth - margin, pageHeight - 9.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'RPRK Monitor — Dokumen Internal Monitoring & Pelaporan Risiko',
      margin,
      pageHeight - 5.5
    );
    doc.text(
      `Halaman ${i} dari ${pageCount}`,
      pageWidth - margin,
      pageHeight - 5.5,
      { align: 'right' }
    );
  }

  const filename = `Laporan_RPRK_${timestampSlug()}.pdf`;
  doc.save(filename);
  return { filename, count: records.length };
}

export function exportRprkToCsv(records: RprkRecord[]): {
  filename: string;
  count: number;
} {
  const headers = [
    'ID',
    'No',
    'Judul RPRK',
    'Nota Dinas Permohonan',
    'Tanggal Permohonan',
    'Target Penyelesaian',
    'Tanggal Penyampaian',
    'Nota Dinas Penyampaian',
    'Counterpart',
    'Keterangan',
    'PIC 1',
    'PIC 2',
    'PIC 3',
    'PIC Lini Pertama',
    'Status',
    'Dokumen Perencanaan',
    'Link RPRK',
    'Lead Time (hari)',
  ];

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(','),
    ...records.map((r) =>
      [
        r.id,
        r.no,
        r.judul,
        r.notaDinasPermohonan,
        r.tanggalPermohonan,
        r.targetPenyelesaian,
        r.tanggalPenyampaian,
        r.notaDinasPenyampaian,
        r.counterpart,
        r.keterangan,
        r.pic1,
        r.pic2,
        r.pic3,
        r.picLiniPertama,
        r.status,
        r.dokumenPerencanaan,
        r.linkRprk,
        r.leadTimeHari ?? '',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const filename = `Data_RPRK_${timestampSlug()}.csv`;
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { filename, count: records.length };
}

const TEMPLATE_EXAMPLE_ROW = [
  'RPRK-024',
  '27',
  'Kajian Risiko Pengembangan Ruas Tol Baru (Contoh)',
  'DC.MR.01.9999',
  '05-Nov-2026',
  '19-Nov-2026',
  '18-Nov-2026',
  'BE.MR.01.9999',
  'TPD',
  '• Telah dilakukan reviu awal RPRK bersama unit terkait.\n• Rekomendasi mitigasi risiko konstruksi dan pembebasan lahan telah disampaikan.',
  'Gilang Permana',
  'Anggi Gilang Ramadhan',
  '',
  'Viona',
  'Done',
  'RJPP/RKAP/Tidak Ada',
  '13. Kajian Risiko Ruas Baru',
  '13',
];

export function downloadRprkExcelTemplate(): string {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    [...RPRK_TEMPLATE_HEADERS],
    TEMPLATE_EXAMPLE_ROW,
  ]);
  ws['!cols'] = [
    { wch: 12 }, { wch: 6 }, { wch: 46 }, { wch: 20 }, { wch: 18 },
    { wch: 18 }, { wch: 18 }, { wch: 20 }, { wch: 12 }, { wch: 56 },
    { wch: 18 }, { wch: 28 }, { wch: 22 }, { wch: 18 }, { wch: 12 },
    { wch: 22 }, { wch: 28 }, { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Template RPRK');

  const guideRows = [
    ['Kolom Template', 'Wajib', 'Format / Nilai yang Disarankan', 'Keterangan'],
    ['ID', 'Ya', 'RPRK-024', 'Kode unik dokumen RPRK'],
    ['No', 'Tidak', 'Angka urut (cth. 27)', 'Nomor urut pencatatan'],
    ['Judul RPRK', 'Ya', 'Teks bebas', 'Nama kajian risiko / aksi korporasi'],
    ['Nota Dinas Permohonan', 'Tidak', 'cth. DC.MR.01.3117', 'Nomor nota dinas masuk'],
    ['Tanggal Permohonan', 'Tidak', 'DD-MMM-YYYY (cth. 10-Apr-2026)', 'Tanggal surat/permohonan diterima'],
    ['Target Penyelesaian', 'Tidak', 'DD-MMM-YYYY (cth. 23-Apr-2026)', 'Batas waktu SLA kajian'],
    ['Tanggal Penyampaian', 'Tidak', 'DD-MMM-YYYY (cth. 24-Apr-2026)', 'Tanggal laporan hasil reviu dikirim'],
    ['Nota Dinas Penyampaian', 'Tidak', 'cth. BE.MR.01.3587', 'Nomor nota dinas keluar'],
    ['Counterpart', 'Tidak', 'IAU, TPD, OMM, CBP, JMT, JNT, PMO, HCS, NCB, RMT', 'Unit kerja pengusul / counterpart'],
    ['Keterangan', 'Tidak', 'Gunakan poin "• " per baris', 'Uraian progres atau catatan rapat'],
    ['PIC 1', 'Tidak', 'Nama lengkap PIC Lead', 'PIC utama RQM Group'],
    ['PIC 2', 'Tidak', 'Nama lengkap', 'Anggota tim reviewer'],
    ['PIC 3', 'Tidak', 'Nama lengkap', 'Anggota tim tambahan (opsional)'],
    ['PIC Lini Pertama', 'Tidak', 'Nama singkat PIC unit', 'Narahubung dari unit counterpart'],
    ['Status', 'Tidak', 'Done | On Going | (kosong)', 'Kosongkan bila menunggu/pendapat rapat'],
    ['Dokumen Perencanaan', 'Tidak', 'RJPP | RKAP | Tidak Ada | RJPP/RKAP/Tidak Ada', 'Keterkaitan dokumen perencanaan'],
    ['Link RPRK', 'Tidak', 'Nama folder atau URL https://...', 'Referensi folder atau tautan dokumen'],
    ['Lead Time (hari)', 'Tidak', 'Angka bulat (cth. 14)', 'Otomatis dihitung jika tgl mohon & sampai diisi'],
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 42 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Petunjuk Pengisian');

  XLSX.utils.book_append_sheet(wb, buildMitigationTemplateSheet(), 'Lampiran Mitigasi');

  const filename = 'Template_Input_RPRK.xlsx';
  XLSX.writeFile(wb, filename);
  return filename;
}

function buildMitigationTemplateSheet(): XLSX.WorkSheet {
  const samples = createSampleMitigationItems();
  const header1 = [
    'NO',
    'RISIKO',
    'PENYEBAB',
    'DAMPAK',
    'Inherent',
    '',
    '',
    '',
    'RENCANA PERLAKUAN RISIKO (MITIGASI)',
    'PIC',
    'Biaya Mitigasi (Optional)',
    'Status Mitigasi',
    'Residual',
    '',
    '',
    '',
    'Klarifikasi',
    'EVIDENCE (Dokumen/Kajian yang terkait)',
    'TIMELINE',
  ];
  const header2 = [
    '', '', '', '',
    'Skala Dampak', 'Skala Probabilitas', 'Skala Risiko', 'Level Risiko',
    '', '', '', '',
    'Skala Dampak', 'Skala Probabilitas', 'Skala Risiko', 'Level Risiko',
    '', '', '',
  ];
  const rows = samples.map((m, idx) => {
    const inhScore = calculateRiskScore(m.inherentDampak, m.inherentProbabilitas);
    const resScore = calculateRiskScore(m.residualDampak, m.residualProbabilitas);
    return [
      idx + 1,
      m.risiko,
      m.penyebab,
      m.dampak,
      m.inherentDampak,
      m.inherentProbabilitas,
      inhScore,
      getRiskLevel(inhScore),
      m.rencanaMitigasi,
      m.pic,
      m.biayaMitigasi,
      m.statusMitigasi,
      m.residualDampak,
      m.residualProbabilitas,
      resScore,
      getRiskLevel(resScore),
      m.klarifikasi,
      m.evidence,
      m.timeline,
    ];
  });
  const ws = XLSX.utils.aoa_to_sheet([header1, header2, ...rows]);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } },
    { s: { r: 0, c: 1 }, e: { r: 1, c: 1 } },
    { s: { r: 0, c: 2 }, e: { r: 1, c: 2 } },
    { s: { r: 0, c: 3 }, e: { r: 1, c: 3 } },
    { s: { r: 0, c: 4 }, e: { r: 0, c: 7 } },
    { s: { r: 0, c: 8 }, e: { r: 1, c: 8 } },
    { s: { r: 0, c: 9 }, e: { r: 1, c: 9 } },
    { s: { r: 0, c: 10 }, e: { r: 1, c: 10 } },
    { s: { r: 0, c: 11 }, e: { r: 1, c: 11 } },
    { s: { r: 0, c: 12 }, e: { r: 0, c: 15 } },
    { s: { r: 0, c: 16 }, e: { r: 1, c: 16 } },
    { s: { r: 0, c: 17 }, e: { r: 1, c: 17 } },
    { s: { r: 0, c: 18 }, e: { r: 1, c: 18 } },
  ];
  ws['!cols'] = [
    { wch: 5 }, { wch: 28 }, { wch: 26 }, { wch: 26 },
    { wch: 12 }, { wch: 15 }, { wch: 11 }, { wch: 16 },
    { wch: 30 }, { wch: 16 }, { wch: 18 }, { wch: 16 },
    { wch: 12 }, { wch: 15 }, { wch: 11 }, { wch: 16 },
    { wch: 22 }, { wch: 26 }, { wch: 10 },
  ];
  return ws;
}

export function downloadMitigationExcelTemplate(): string {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildMitigationTemplateSheet(), 'Lampiran Mitigasi');
  const filename = 'Template_Lampiran_Mitigasi_RPRK.xlsx';
  XLSX.writeFile(wb, filename);
  return filename;
}

export async function parseMitigationUploadFile(
  file: File
): Promise<RiskMitigationItem[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes('mitigasi')) ||
    wb.SheetNames.find((n) => n.toLowerCase().includes('lampiran')) ||
    wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  if (aoa.length === 0) return [];

  // Detect whether row 0+1 are grouped headers (like attached spreadsheet)
  const row0 = (aoa[0] || []).map((c) => String(c ?? '').trim().toLowerCase());
  const row1 = (aoa[1] || []).map((c) => String(c ?? '').trim().toLowerCase());
  const isGrouped =
    row0.some((c) => c.includes('inherent')) &&
    row1.some((c) => c.includes('skala dampak'));

  const dataStartIdx = isGrouped ? 2 : 1;
  // Support optional leading "ID RPRK" column
  const offset = row0[0]?.includes('id rprk') ? 1 : 0;

  const stamp = Date.now();
  const parsed: RiskMitigationItem[] = [];

  for (let i = dataStartIdx; i < aoa.length; i++) {
    const row = aoa[i] || [];
    const str = (idx: number) => String(row[idx + offset] ?? '').trim();

    const risiko = str(1);
    const penyebab = str(2);
    const dampak = str(3);
    const rencanaMitigasi = str(8);
    const rawInhD = parseInt(str(4), 10);
    const rawInhP = parseInt(str(5), 10);

    // Skip fully blank rows
    if (!risiko && !penyebab && !dampak && !rencanaMitigasi && Number.isNaN(rawInhD)) {
      continue;
    }

    parsed.push({
      id: `MIT-${stamp}-${i}`,
      no: parsed.length + 1,
      risiko,
      penyebab,
      dampak,
      inherentDampak: clampScale(Number.isNaN(rawInhD) ? 3 : rawInhD),
      inherentProbabilitas: clampScale(Number.isNaN(rawInhP) ? 3 : rawInhP),
      rencanaMitigasi,
      pic: str(9),
      biayaMitigasi: str(10),
      statusMitigasi: normalizeMitigationStatus(str(11)),
      residualDampak: clampScale(parseInt(str(12), 10) || (Number.isNaN(rawInhD) ? 2 : rawInhD)),
      residualProbabilitas: clampScale(parseInt(str(13), 10) || (Number.isNaN(rawInhP) ? 2 : rawInhP)),
      klarifikasi: str(16),
      evidence: str(17),
      timeline: str(18) || 'Jun-26',
    });
  }

  return parsed;
}

export function downloadRprkCsvTemplate(): string {
  const escapeCsv = (val: string) => {
    if (/[",\n\r]/.test(val)) return `"${val.replace(/"/g, '""')}"`;
    return val;
  };
  const csvContent = [
    RPRK_TEMPLATE_HEADERS.join(','),
    TEMPLATE_EXAMPLE_ROW.map(escapeCsv).join(','),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const filename = 'Template_Input_RPRK.csv';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}

export interface ParsedTemplateResult {
  records: RprkRecord[];
  matchedHeaders: string[];
  missingHeaders: string[];
}

export async function parseRprkUploadFile(
  file: File
): Promise<ParsedTemplateResult> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv')) {
    const text = await file.text();
    const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/)[0] || '';
    const parsedHeaders = firstLine
      .split(',')
      .map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());
    const matchedHeaders = RPRK_TEMPLATE_HEADERS.filter((h) =>
      parsedHeaders.includes(h.toLowerCase())
    );
    const missingHeaders = RPRK_TEMPLATE_HEADERS.filter(
      (h) => !parsedHeaders.includes(h.toLowerCase())
    );
    return {
      records: parseRprkCsv(text),
      matchedHeaders,
      missingHeaders,
    };
  }

  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes('template')) ||
    wb.SheetNames.find((n) => n.toLowerCase().includes('data')) ||
    wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  const firstRowKeys = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  const lowerKeys = firstRowKeys.map((k) => k.trim().toLowerCase());
  const matchedHeaders = RPRK_TEMPLATE_HEADERS.filter((h) =>
    lowerKeys.includes(h.toLowerCase())
  );
  const missingHeaders = RPRK_TEMPLATE_HEADERS.filter(
    (h) => !lowerKeys.includes(h.toLowerCase())
  );

  const getVal = (row: Record<string, unknown>, key: string): string => {
    const matchedKey = Object.keys(row).find(
      (k) => k.trim().toLowerCase() === key.toLowerCase()
    );
    const raw = matchedKey ? row[matchedKey] : '';
    return String(raw ?? '').trim();
  };

  const records: RprkRecord[] = [];
  rawRows.forEach((row, idx) => {
    const id = getVal(row, 'ID');
    const judul = getVal(row, 'Judul RPRK');
    if (!id && !judul) return;

    const rawNo = parseInt(getVal(row, 'No'), 10);
    const rawLead = getVal(row, 'Lead Time (hari)');
    const parsedLead = rawLead !== '' ? parseFloat(rawLead) : NaN;
    const rawStatus = getVal(row, 'Status').toLowerCase();
    let status: RawRprkStatus = '';
    if (rawStatus === 'done' || rawStatus === 'selesai') status = 'Done';
    else if (
      rawStatus === 'on going' ||
      rawStatus === 'ongoing' ||
      rawStatus === 'berjalan'
    ) {
      status = 'On Going';
    }

    const linkRprk = getVal(row, 'Link RPRK');
    const rawUrl = getVal(row, 'URL Tautan') || getVal(row, 'Link URL');

    records.push({
      id: id || `RPRK-${String(idx + 1).padStart(3, '0')}`,
      no: Number.isNaN(rawNo) ? idx + 1 : rawNo,
      judul,
      notaDinasPermohonan: getVal(row, 'Nota Dinas Permohonan'),
      tanggalPermohonan: getVal(row, 'Tanggal Permohonan'),
      targetPenyelesaian: getVal(row, 'Target Penyelesaian'),
      tanggalPenyampaian: getVal(row, 'Tanggal Penyampaian'),
      notaDinasPenyampaian: getVal(row, 'Nota Dinas Penyampaian'),
      counterpart: getVal(row, 'Counterpart').toUpperCase(),
      keterangan: getVal(row, 'Keterangan'),
      pic1: getVal(row, 'PIC 1'),
      pic2: getVal(row, 'PIC 2'),
      pic3: getVal(row, 'PIC 3'),
      picLiniPertama: getVal(row, 'PIC Lini Pertama'),
      status,
      dokumenPerencanaan: getVal(row, 'Dokumen Perencanaan'),
      linkRprk,
      linkUrl: normalizeSafeUrl(rawUrl) || normalizeSafeUrl(linkRprk) || '',
      leadTimeHari: Number.isNaN(parsedLead) ? null : parsedLead,
      updatedAt: new Date().toISOString(),
    });
  });

  return {
    records,
    matchedHeaders,
    missingHeaders,
  };
}

