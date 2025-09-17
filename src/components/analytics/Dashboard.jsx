import React, { useEffect, useState } from 'react';
import api from '../../api/api';

const palette = {
  cronyx: ['#efebeaff', '#f89747ff', '#8A2EFF'], // orange → pink → purple
  slate: ['#F8FAFC', '#E2E8F0', '#94A3B8', '#64748B', '#0F172A'],
};

function KpiCard({ label, value, accent }) {
  const colors = palette[accent] || palette.cronyx;
  return (
    <div style={{
      border: `1px solid ${palette.slate[1]}`,
      borderRadius: 16,
      padding: 16,
      background: `linear-gradient(180deg, ${colors[0]} 0%, #FFFFFF 80%)`,
      boxShadow: '0 6px 16px rgba(16,24,40,0.06)',
      transition: 'transform .15s ease, box-shadow .15s ease',
    }}
      onMouseEnter={e=>{ e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 10px 22px rgba(16,24,40,0.10)'; }}
      onMouseLeave={e=>{ e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='0 6px 16px rgba(16,24,40,0.06)'; }}
    >
      <div style={{ fontSize: 12, color: palette.slate[3], textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 30, fontWeight: 800, color: palette.slate[4], marginTop: 6 }}>{value}</div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    pending: { bg: '#E5E7EB', fg: '#374151' },
    interested: { bg: '#D1FAE5', fg: '#065F46' },
    not_interested: { bg: '#FEE2E2', fg: '#7F1D1D' },
  };
  const c = map[status] || map.pending;
  return (
    <span style={{ padding: '4px 10px', borderRadius: 999, background: c.bg, color: c.fg, fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", textTransform: 'capitalize' }}>
      {status?.replace('_',' ')}
    </span>
  );
}

function DualAxisChart({ series }) {
  // Increase height and padding for better label visibility
  const width = 860;
  const height = 320; // was 260
  const padding = 64; // was 44
  const points = series || [];
  const amounts = points.map(p => p.amount || 0);
  const cars = points.map(p => p.cars || 0);
  const maxAmount = Math.max(1, ...amounts);
  const maxCars = Math.max(1, ...cars);
  const stepX = points.length > 1 ? (width - padding * 2) / (points.length - 1) : 0;
  const [hoverIdx, setHoverIdx] = useState(null);

  // Y axis ticks
  const yTicks = 5;
  const yAmountTicks = Array.from({ length: yTicks + 1 }, (_, i) => Math.round(maxAmount * (1 - i / yTicks)));
  const yCarTicks = Array.from({ length: yTicks + 1 }, (_, i) => Math.round(maxCars * (1 - i / yTicks)));

  // X axis labels
  const xLabels = points.map((p, i) => {
    let label = p.period_start;
    if (label && typeof label === 'string') {
      const d = new Date(label);
      if (!isNaN(d)) {
        label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
      }
    }
    return label;
  });

  // Line path for amount
  const path = points.map((p, i) => {
    const x = padding + i * stepX;
    const y = height - padding - (p.amount || 0) / maxAmount * (height - padding * 1.2);
    return `${i === 0 ? 'M' : 'L'}${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} role="img" aria-label="Analytics chart" style={{ width: '100%', maxWidth: width }}>
      {/* Background */}
      <rect x={0} y={0} width={width} height={height} fill="#FFFFFF" />
      {/* Grid lines and Y axis labels (left: amount) */}
      {yAmountTicks.map((v, i) => {
        const y = padding + i * (height - padding * 1.2) / yTicks;
        return (
          <g key={i}>
            <line x1={padding} x2={width - padding} y1={y} y2={y} stroke="#E5E7EB" strokeDasharray="2,2" />
            <text x={padding - 12} y={y + 4} fontSize={13} fill="#64748B" textAnchor="end">{v}</text>
          </g>
        );
      })}
      {/* Y axis labels (right: cars) */}
      {yCarTicks.map((v, i) => {
        const y = padding + i * (height - padding * 1.2) / yTicks;
        return (
          <text key={i} x={width - padding + 12} y={y + 4} fontSize={13} fill={palette.cronyx[0]} textAnchor="start">{v}</text>
        );
      })}
      {/* X axis labels */}
      {xLabels.map((label, i) => {
        const x = padding + i * stepX;
        return (
          <text key={i} x={x} y={height - padding + 32} fontSize={13} fill="#64748B" textAnchor="middle">{label}</text>
        );
      })}
      {/* Bars for cars sold */}
      {points.map((p, i) => {
        const x = padding + i * stepX - 10;
        const barH = (p.cars || 0) / maxCars * (height - padding * 1.2);
        const y = height - padding - barH;
        const isHover = hoverIdx === i;
        return (
          <g key={i}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            style={{ cursor: 'pointer' }}
          >
            <rect
              rx={6}
              x={x}
              y={y}
              width={20}
              height={barH}
              fill={isHover ? palette.cronyx[0] : "url(#barFill)"}
              opacity={isHover ? 0.85 : 1}
            />
            {/* Value label on top of bar */}
            <text x={x + 10} y={y - 6} fontSize={13} fill={palette.cronyx[0]} textAnchor="middle" fontWeight={700}>
              {p.cars}
            </text>
          </g>
        );
      })}
      {/* Line for amount */}
      <path d={path} stroke={palette.cronyx[2]} strokeWidth="2.5" fill="none" />
      {/* Dots */}
      {points.map((p, i) => {
        const x = padding + i * stepX;
        const y = height - padding - (p.amount || 0) / maxAmount * (height - padding * 1.2);
        const isHover = hoverIdx === i;
        return (
          <g key={i}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={x} cy={y} r={isHover ? 7 : 4} fill={isHover ? palette.cronyx[1] : palette.cronyx[2]} stroke="#fff" strokeWidth={2} />
            <text x={x} y={y - 14} fontSize={13} fill={palette.cronyx[2]} textAnchor="middle" fontWeight={700}>
              {p.amount?.toLocaleString()}
            </text>
          </g>
        );
      })}
      {/* Axis lines */}
      <line x1={padding} x2={padding} y1={padding} y2={height - padding} stroke="#CBD5E1" />
      <line x1={width - padding} x2={width - padding} y1={padding} y2={height - padding} stroke={palette.cronyx[0]} />
      <line x1={padding} x2={width - padding} y1={height - padding} y2={height - padding} stroke="#CBD5E1" />
      {/* Axis labels */}
      <text x={padding - 36} y={padding - 16} fontSize={14} fill={palette.cronyx[2]} fontWeight={700} textAnchor="start">Amount (QAR)</text>
      <text x={width - padding + 36} y={padding - 16} fontSize={14} fill={palette.cronyx[0]} fontWeight={700} textAnchor="end">Cars Sold</text>
    </svg>
  );
}

export default function Dashboard({ token, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('weekly');
  const [upcoming, setUpcoming] = useState([]);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);
        setError('');
        const [a, u, r] = await Promise.all([
          api.get('/analytics/', { headers: { Authorization: `Bearer ${token}` } }),
          api.get('/viewings/upcoming/?page=1&status=pending', { headers: { Authorization: `Bearer ${token}` } }),
          api.get('/viewings/?page=1', { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setData(a.data);
        const up = Array.isArray(u.data) ? u.data : (u.data?.results || []);
        setUpcoming(up.slice(0, 5));
        const rc = Array.isArray(r.data) ? r.data : (r.data?.results || []);
        setRecent(rc.slice(0, 5));
      } catch (err) {
        if (err.response?.status === 401) { onLogout(); }
        else { setError(err.response?.data?.detail || err.message || 'Failed to load analytics'); }
      } finally { setLoading(false); }
    };
    fetchAll();
  }, [token, onLogout]);

  if (loading) return <div style={styles.loading}>Loading dashboard…</div>;
  if (error) return <div style={styles.loading}>{error}</div>;
  if (!data) return null;

  const totals = data.totals || {};
  const series = (data.series && data.series[tab]) || [];

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        
        <div style={styles.tabs}>
          {['weekly','monthly','yearly'].map(t => (
            <button key={t} onClick={()=>setTab(t)} style={tabBtn(tab===t)}>{t.toUpperCase()}</button>
          ))}
        </div>
      </div>

      <div style={styles.kpiGrid}>
        <KpiCard label="Cars Sold" value={totals.total_cars_sold ?? 0} accent="cronyx" />
        <KpiCard label="Sales Amount" value={`QAR ${(totals.total_sales_amount ?? 0).toLocaleString()}`} accent="cronyx" />
        <KpiCard label="Upcoming Views" value={totals.upcoming_views ?? 0} accent="cronyx" />
        <KpiCard label="Pending" value={totals.pending_viewings ?? 0} accent="cronyx" />
        <KpiCard label="Interested" value={totals.interested_viewings ?? 0} accent="cronyx" />
        <KpiCard label="Not Interested" value={totals.not_interested_viewings ?? 0} accent="cronyx" />
      </div>

      <div style={styles.primaryCard}>
        <div style={styles.cardHeader}>
          <div style={styles.cardTitle}>Global sales</div>
        </div>
        <DualAxisChart series={series} />
      </div>

      <div style={styles.viewingGrid}>
        <ViewingPanel title="Upcoming Viewings" items={upcoming} />
        <ViewingPanel title="Recent Viewings" items={recent} />
      </div>
    </div>
  );
}

function ViewingPanel({ title, items }) {
  return (
    <div style={styles.panel}
      onMouseEnter={e=>{ e.currentTarget.style.boxShadow='0 10px 22px rgba(16,24,40,0.08)'; }}
      onMouseLeave={e=>{ e.currentTarget.style.boxShadow='0 6px 16px rgba(16,24,40,0.06)'; }}
    >
      <div style={styles.panelHeader}>{title}</div>
      {items.length > 0 ? items.map(v => (
        <div key={v.id} style={styles.panelItem}>
          <div>
            <div style={{ fontWeight: 700, color: palette.slate[4] }}>{v.reference_number} — {v.client_name}</div>
            {v.preferred_datetime && (
              <span style={styles.timeChip} aria-label="preferred datetime">
                {new Date(v.preferred_datetime).toLocaleString()}
              </span>
            )}
          </div>
          <StatusBadge status={v.status} />
        </div>
      )) : (
        <div style={styles.panelEmpty}>No {title.toLowerCase()}</div>
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth: 1240, margin: '0 auto', fontFamily: 'Inter, sans-serif', padding: '16px' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { fontSize: 22, fontWeight: 800, color: palette.slate[4], margin: 0 },
  tabs: { display: 'flex', gap: 8 },
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 16 },
  primaryCard: { border: `1px solid ${palette.slate[1]}`, borderRadius: 16, padding: 12, background: '#FFFFFF', boxShadow: '0 6px 16px rgba(16,24,40,0.06)', marginBottom: 16 },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontWeight: 800, color: palette.slate[4] },
  viewingGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  panel: { border: `1px solid ${palette.slate[1]}`, borderRadius: 16, background: '#FFFFFF', boxShadow: '0 6px 16px rgba(16,24,40,0.06)' },
  panelHeader: { padding: 12, borderBottom: `1px solid ${palette.slate[1]}`, fontWeight: 800 },
  panelItem: { padding: '10px 12px', borderTop: `1px solid ${palette.slate[0]}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  panelEmpty: { padding: 12, color: palette.slate[3] },
  loading: { padding: 40 },
  timeChip: { display: 'inline-block', marginTop: 6, fontSize: 11, color: palette.cronyx[2], background: palette.cronyx[0] + '20', padding: '4px 8px', borderRadius: 999, fontWeight: 700 }
};

const tabBtn = (active) => ({
  padding: '8px 12px',
  borderRadius: 999,
  border: `1px solid ${palette.slate[1]}`,
  background: active ? `linear-gradient(135deg, ${palette.cronyx[0]}, ${palette.cronyx[1]}, ${palette.cronyx[2]})` : '#FFFFFF',
  color: active ? '#FFFFFF' : palette.slate[4],
  fontWeight: 800,
  cursor: 'pointer',
  boxShadow: active ? '0 6px 14px rgba(255,75,178,0.35)' : '0 2px 6px rgba(16,24,40,0.04)'
});
