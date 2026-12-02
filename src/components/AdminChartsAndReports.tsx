import React, {useMemo, useState} from 'react';
import {Download, FileSpreadsheet} from 'lucide-react';
import {RegistrationSubmission, SiteDailyStat} from '../types/marriage';
import {getPakistanDateKeys} from '../services/analyticsService';

interface AdminChartsAndReportsProps {
  submissions: RegistrationSubmission[];
  dailyStats: SiteDailyStat[];
}

function escapeCsvCell(value: string | number | undefined | null): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerCsvDownload(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvLines = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((r) => r.map((cell) => escapeCsvCell(cell)).join(',')),
  ];
  const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface LocationAggregate {
  name: string;
  subLabel?: string;
  total: number;
  brides: number;
  grooms: number;
}

export function AdminChartsAndReports({
  submissions,
  dailyStats,
}: AdminChartsAndReportsProps) {
  const [chartMetric, setChartMetric] = useState<'visitors' | 'clicks'>(
    'visitors'
  );
  const [activeDayIdx, setActiveDayIdx] = useState<number | null>(null);
  const [tehsilDistrictFilter, setTehsilDistrictFilter] =
    useState<string>('All Districts');

  // Build continuous 14-day series in Asia/Karachi calendar time
  const last14Days = useMemo(() => {
    const map = new Map<string, SiteDailyStat>();
    for (const s of dailyStats) {
      map.set(s.dayKey, s);
    }

    const days: {
      dayKey: string;
      shortLabel: string;
      visitors: number;
      whatsappClicks: number;
      callClicks: number;
      registrations: number;
    }[] = [];

    const regCountsByDay = new Map<string, number>();
    for (const reg of submissions) {
      const {dayKey} = getPakistanDateKeys(new Date(reg.createdAtMs));
      regCountsByDay.set(dayKey, (regCountsByDay.get(dayKey) || 0) + 1);
    }

    const now = Date.now();
    for (let offset = 13; offset >= 0; offset -= 1) {
      const d = new Date(now - offset * 86400000);
      const {dayKey} = getPakistanDateKeys(d);
      const stat = map.get(dayKey);
      const parts = dayKey.split('-');
      days.push({
        dayKey,
        shortLabel: `${parts[1]}/${parts[2]}`,
        visitors: stat?.visitors || 0,
        whatsappClicks: stat?.whatsappClicks || 0,
        callClicks: stat?.callClicks || 0,
        registrations: regCountsByDay.get(dayKey) || 0,
      });
    }
    return days;
  }, [dailyStats, submissions]);

  const maxTrafficValue = useMemo(() => {
    let maxVal = 1;
    for (const d of last14Days) {
      const val =
        chartMetric === 'visitors'
          ? d.visitors
          : d.whatsappClicks + d.callClicks;
      if (val > maxVal) maxVal = val;
    }
    return maxVal;
  }, [last14Days, chartMetric]);

  const focusedDay =
    activeDayIdx !== null && last14Days[activeDayIdx]
      ? last14Days[activeDayIdx]
      : last14Days[last14Days.length - 1];

  // District-wise aggregates
  const districtRows = useMemo<LocationAggregate[]>(() => {
    const map = new Map<string, LocationAggregate>();
    for (const s of submissions) {
      const key = s.district || 'Unknown';
      const cur = map.get(key) || {
        name: key,
        total: 0,
        brides: 0,
        grooms: 0,
      };
      cur.total += 1;
      if (s.gender === 'bride') cur.brides += 1;
      else cur.grooms += 1;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [submissions]);

  // Tehsil-wise aggregates
  const tehsilRows = useMemo<LocationAggregate[]>(() => {
    const map = new Map<string, LocationAggregate>();
    for (const s of submissions) {
      if (
        tehsilDistrictFilter !== 'All Districts' &&
        s.district !== tehsilDistrictFilter
      ) {
        continue;
      }
      const key = `${s.tehsil}__${s.district}`;
      const cur = map.get(key) || {
        name: s.tehsil || 'Unknown',
        subLabel: s.district,
        total: 0,
        brides: 0,
        grooms: 0,
      };
      cur.total += 1;
      if (s.gender === 'bride') cur.brides += 1;
      else cur.grooms += 1;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [submissions, tehsilDistrictFilter]);

  // Gender & Pipeline stats
  const breakdown = useMemo(() => {
    const total = submissions.length;
    const brides = submissions.filter((s) => s.gender === 'bride').length;
    const grooms = submissions.filter((s) => s.gender === 'groom').length;
    const newCount = submissions.filter((s) => s.status === 'new').length;
    const reviewed = submissions.filter((s) => s.status === 'reviewed').length;
    const approved = submissions.filter((s) => s.status === 'approved').length;
    const archived = submissions.filter((s) => s.status === 'archived').length;
    return {
      total,
      brides,
      grooms,
      bridePct: total ? Math.round((brides / total) * 100) : 0,
      groomPct: total ? Math.round((grooms / total) * 100) : 0,
      newCount,
      reviewed,
      approved,
      archived,
    };
  }, [submissions]);

  const maxDistrictCount = districtRows[0]?.total || 1;
  const maxTehsilCount = tehsilRows[0]?.total || 1;
  const maxRegDay = Math.max(
    1,
    ...last14Days.slice(-7).map((d) => d.registrations)
  );

  const exportRegistrationsCsv = () => {
    const {dayKey} = getPakistanDateKeys();
    triggerCsvDownload(
      `sufi-registrations-${dayKey}.csv`,
      [
        'Registration ID',
        'Category',
        'Full Name',
        'Age',
        'Height',
        'Caste',
        'Marital Status',
        'Education',
        'Occupation',
        'Monthly Income',
        'District',
        'Tehsil',
        'Village / Chak',
        'Phone Number',
        'WhatsApp Number',
        'Status',
        'Submitted Date',
      ],
      submissions.map((s) => [
        s.id,
        s.gender,
        s.displayName,
        s.age,
        s.height,
        s.caste,
        s.maritalStatus,
        s.education,
        s.occupation,
        s.monthlyIncome,
        s.district,
        s.tehsil,
        s.village,
        s.guardianPhone,
        s.whatsappNumber,
        s.status,
        new Date(s.createdAtMs).toLocaleString(),
      ])
    );
  };

  const exportDistrictTehsilCsv = () => {
    const {dayKey} = getPakistanDateKeys();
    const map = new Map<
      string,
      {district: string; tehsil: string; brides: number; grooms: number; total: number}
    >();
    for (const s of submissions) {
      const k = `${s.district}__${s.tehsil}`;
      const row = map.get(k) || {
        district: s.district,
        tehsil: s.tehsil,
        brides: 0,
        grooms: 0,
        total: 0,
      };
      row.total += 1;
      if (s.gender === 'bride') row.brides += 1;
      else row.grooms += 1;
      map.set(k, row);
    }
    const rows = Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .map((r) => [r.district, r.tehsil, r.brides, r.grooms, r.total]);

    triggerCsvDownload(
      `sufi-district-tehsil-report-${dayKey}.csv`,
      ['District', 'Tehsil / City', 'Bride Registrations', 'Groom Registrations', 'Total Registrations'],
      rows
    );
  };

  const exportAnalyticsCsv = () => {
    const {dayKey} = getPakistanDateKeys();
    triggerCsvDownload(
      `sufi-visitors-clicks-report-${dayKey}.csv`,
      ['Date (PKT)', 'Month', 'Visitors', 'WhatsApp Clicks', 'Call Button Clicks'],
      dailyStats.map((d) => [
        d.dayKey,
        d.monthKey,
        d.visitors,
        d.whatsappClicks,
        d.callClicks,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Export Reports Toolbar */}
      <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0A2E22] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#B88B28] shrink-0" />
            Downloadable Reports &amp; Analytics
          </h2>
          <p className="text-xs sm:text-sm text-[#10241C]/65 mt-0.5">
            Export live Firestore registrations, district/tehsil breakdowns, and visitor/click reports to Excel CSV.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={exportRegistrationsCsv}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 text-xs font-semibold bg-[#0A2E22] text-white hover:bg-[#134635] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#E8C86E]" />
            Registrations CSV
          </button>
          <button
            type="button"
            onClick={exportDistrictTehsilCsv}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 text-xs font-semibold bg-[#FAF9F5] text-[#0A2E22] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#7A1724]" />
            District &amp; Tehsil CSV
          </button>
          <button
            type="button"
            onClick={exportAnalyticsCsv}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 text-xs font-semibold bg-[#FAF9F5] text-[#0A2E22] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#B88B28]" />
            Visitors &amp; Clicks CSV
          </button>
        </div>
      </div>

      {/* Row 1: 14-Day Traffic & Button Clicks Chart + Registration Pipeline Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 14-Day Visitors & Button Clicks Chart */}
        <div className="lg:col-span-7 bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
                14-Day Traffic &amp; Button Clicks
              </h3>
              <p className="text-xs text-[#10241C]/65 mt-0.5 tabular-nums">
                Selected Day ({focusedDay.dayKey}):{' '}
                <strong className="text-[#0A2E22]">
                  {focusedDay.visitors} visitors
                </strong>{' '}
                ·{' '}
                <strong className="text-[#B88B28]">
                  {focusedDay.whatsappClicks} WhatsApp
                </strong>{' '}
                ·{' '}
                <strong className="text-[#7A1724]">
                  {focusedDay.callClicks} Calls
                </strong>
              </p>
            </div>

            <div className="inline-flex p-1 bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl self-start">
              <button
                type="button"
                onClick={() => setChartMetric('visitors')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  chartMetric === 'visitors'
                    ? 'bg-[#0A2E22] text-white'
                    : 'text-[#10241C]/70 hover:text-[#0A2E22]'
                }`}
              >
                Visitors
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('clicks')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  chartMetric === 'clicks'
                    ? 'bg-[#0A2E22] text-white'
                    : 'text-[#10241C]/70 hover:text-[#0A2E22]'
                }`}
              >
                WhatsApp &amp; Calls
              </button>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="min-w-[440px] h-48 flex items-end gap-2 pt-4 px-1 border-b border-[#0A2E22]/12">
              {last14Days.map((day, idx) => {
                const isSelected = activeDayIdx === idx;
                if (chartMetric === 'visitors') {
                  const pct = Math.max(
                    day.visitors > 0 ? 10 : 3,
                    Math.round((day.visitors / maxTrafficValue) * 100)
                  );
                  return (
                    <button
                      key={day.dayKey}
                      type="button"
                      onClick={() => setActiveDayIdx(idx)}
                      className="flex-1 h-full flex flex-col justify-end items-center gap-1.5 group cursor-pointer focus:outline-none"
                    >
                      <span className="text-[10px] font-medium text-[#10241C]/65 tabular-nums">
                        {day.visitors}
                      </span>
                      <div className="w-full max-w-[26px] flex-1 flex items-end">
                        <div
                          style={{height: `${pct}%`}}
                          className={`w-full rounded-t-md transition-colors ${
                            isSelected
                              ? 'bg-[#D8B45A]'
                              : day.visitors > 0
                                ? 'bg-[#0A2E22] group-hover:bg-[#134635]'
                                : 'bg-[#0A2E22]/12'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] text-[#10241C]/60 tabular-nums pb-1">
                        {day.shortLabel}
                      </span>
                    </button>
                  );
                }

                const totalClicks = day.whatsappClicks + day.callClicks;
                const waPct = Math.round(
                  (day.whatsappClicks / maxTrafficValue) * 100
                );
                const callPct = Math.round(
                  (day.callClicks / maxTrafficValue) * 100
                );
                return (
                  <button
                    key={day.dayKey}
                    type="button"
                    onClick={() => setActiveDayIdx(idx)}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-1.5 group cursor-pointer focus:outline-none"
                  >
                    <span className="text-[10px] font-medium text-[#10241C]/65 tabular-nums">
                      {totalClicks}
                    </span>
                    <div className="w-full max-w-[26px] flex-1 flex flex-col justify-end gap-0.5">
                      {day.callClicks > 0 && (
                        <div
                          style={{height: `${Math.max(8, callPct)}%`}}
                          className="w-full bg-[#7A1724] rounded-t-sm"
                        />
                      )}
                      <div
                        style={{
                          height: `${
                            day.whatsappClicks > 0
                              ? Math.max(8, waPct)
                              : totalClicks === 0
                                ? 3
                                : 0
                          }%`,
                        }}
                        className={`w-full ${
                          day.callClicks === 0 ? 'rounded-t-md' : 'rounded-none'
                        } ${
                          day.whatsappClicks > 0
                            ? 'bg-[#D8B45A]'
                            : totalClicks === 0
                              ? 'bg-[#0A2E22]/12'
                              : ''
                        }`}
                      />
                    </div>
                    <span className="text-[10px] text-[#10241C]/60 tabular-nums pb-1">
                      {day.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#10241C]/75">
            {chartMetric === 'visitors' ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#0A2E22]" />
                Website Visitors (Tap any day bar for details)
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-[#D8B45A]" />
                  WhatsApp Clicks
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-[#7A1724]" />
                  Call Button Clicks
                </span>
              </>
            )}
          </div>
        </div>

        {/* Bride vs Groom + Pipeline + 7-Day Registrations */}
        <div className="lg:col-span-5 bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
              Registrations Mix &amp; 7-Day Trend
            </h3>
            <p className="text-xs text-[#10241C]/65 mt-0.5">
              Live Bride/Groom distribution and approval workflow progress
            </p>
          </div>

          {/* Bride vs Groom Ratio Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
              <span className="text-[#7A1724]">
                Brides: {breakdown.brides} ({breakdown.bridePct}%)
              </span>
              <span className="text-[#0A2E22]">
                Grooms: {breakdown.grooms} ({breakdown.groomPct}%)
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-[#FAF9F5] border border-[#0A2E22]/10 overflow-hidden flex">
              <div
                style={{width: `${breakdown.bridePct}%`}}
                className="bg-[#7A1724] transition-all duration-300"
              />
              <div
                style={{width: `${breakdown.groomPct}%`}}
                className="bg-[#0A2E22] transition-all duration-300"
              />
            </div>
          </div>

          {/* Workflow Status Breakdown */}
          <div className="space-y-2.5 pt-2 border-t border-[#0A2E22]/10">
            {[
              {
                label: 'New Submissions',
                value: breakdown.newCount,
                color: 'bg-[#7A1724]',
              },
              {
                label: 'Reviewed',
                value: breakdown.reviewed,
                color: 'bg-[#D8B45A]',
              },
              {
                label: 'Published to Directory',
                value: breakdown.approved,
                color: 'bg-[#0A2E22]',
              },
              {
                label: 'Archived',
                value: breakdown.archived,
                color: 'bg-[#10241C]/35',
              },
            ].map((row) => {
              const pct = breakdown.total
                ? Math.round((row.value / breakdown.total) * 100)
                : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-[#10241C]/80 font-medium">
                      {row.label}
                    </span>
                    <span className="font-semibold text-[#0A2E22]">
                      {row.value} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#FAF9F5] overflow-hidden">
                    <div
                      style={{width: `${pct}%`}}
                      className={`h-full rounded-full ${row.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* 7-Day New Registrations Mini Chart */}
          <div className="pt-2 border-t border-[#0A2E22]/10">
            <div className="text-xs font-semibold text-[#0A2E22] mb-2">
              Last 7 Days New Registrations
            </div>
            <div className="h-20 flex items-end gap-2">
              {last14Days.slice(-7).map((day) => {
                const hPct = Math.max(
                  day.registrations > 0 ? 18 : 6,
                  Math.round((day.registrations / maxRegDay) * 100)
                );
                return (
                  <div
                    key={day.dayKey}
                    className="flex-1 h-full flex flex-col justify-end items-center gap-1"
                  >
                    <span className="text-[10px] font-semibold text-[#0A2E22] tabular-nums">
                      {day.registrations}
                    </span>
                    <div
                      style={{height: `${hPct}%`}}
                      className={`w-full max-w-[28px] rounded-t-md ${
                        day.registrations > 0
                          ? 'bg-[#D8B45A]'
                          : 'bg-[#0A2E22]/10'
                      }`}
                    />
                    <span className="text-[10px] text-[#10241C]/60 tabular-nums">
                      {day.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: District-wise & Tehsil-wise Registrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* District-wise Registrations */}
        <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
                District-wise Registrations
              </h3>
              <p className="text-xs text-[#10241C]/65">
                {districtRows.length} Punjab districts represented
              </p>
            </div>
          </div>

          {districtRows.length === 0 ? (
            <p className="text-sm text-[#10241C]/65 py-6 text-center">
              No registrations submitted yet.
            </p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {districtRows.map((row) => {
                const widthPct = Math.max(
                  6,
                  Math.round((row.total / maxDistrictCount) * 100)
                );
                return (
                  <div key={row.name} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm tabular-nums">
                      <span className="font-semibold text-[#0A2E22] truncate">
                        {row.name}
                      </span>
                      <span className="text-[#10241C]/75 shrink-0">
                        {row.brides} B · {row.grooms} G ·{' '}
                        <strong className="text-[#0A2E22]">{row.total}</strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#FAF9F5] overflow-hidden">
                      <div
                        style={{width: `${widthPct}%`}}
                        className="h-full rounded-full bg-[#0A2E22]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tehsil-wise Registrations */}
        <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
                Tehsil-wise Registrations
              </h3>
              <p className="text-xs text-[#10241C]/65">
                {tehsilRows.length} tehsils / cities with registrations
              </p>
            </div>

            <select
              aria-label="Filter tehsils by district"
              value={tehsilDistrictFilter}
              onChange={(e) => setTehsilDistrictFilter(e.target.value)}
              className="min-h-[40px] px-3 text-xs font-semibold bg-[#FAF9F5] border border-[#0A2E22]/20 rounded-xl text-[#0A2E22] focus:outline-none focus:border-[#0A2E22]"
            >
              <option value="All Districts">All Districts</option>
              {districtRows.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {tehsilRows.length === 0 ? (
            <p className="text-sm text-[#10241C]/65 py-6 text-center">
              No tehsil registrations match this filter.
            </p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {tehsilRows.map((row) => {
                const widthPct = Math.max(
                  6,
                  Math.round((row.total / maxTehsilCount) * 100)
                );
                return (
                  <div
                    key={`${row.name}-${row.subLabel}`}
                    className="space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm tabular-nums">
                      <span className="font-semibold text-[#0A2E22] truncate">
                        {row.name}{' '}
                        <span className="font-normal text-xs text-[#10241C]/55">
                          ({row.subLabel})
                        </span>
                      </span>
                      <span className="text-[#10241C]/75 shrink-0">
                        {row.brides} B · {row.grooms} G ·{' '}
                        <strong className="text-[#7A1724]">{row.total}</strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#FAF9F5] overflow-hidden">
                      <div
                        style={{width: `${widthPct}%`}}
                        className="h-full rounded-full bg-[#D8B45A]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
