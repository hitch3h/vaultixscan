import React, { useState } from 'react';
import { NetworkItem, RecoveryCaseItem } from '../types/app';

export const NetworkTelemetryChart: React.FC<{ networks: NetworkItem[] }> = ({
  networks,
}) => {
  const [hovered, setHovered] = useState<NetworkItem | null>(null);
  const measured = networks.filter((n) => n.lastLatencyMs !== null && n.lastLatencyMs > 0);
  const maxLatency = Math.max(500, ...measured.map((n) => n.lastLatencyMs || 0));

  if (measured.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400 font-mono">
        Awaiting live RPC latency telemetry...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
        <span>RPC Round-Trip Latency (ms)</span>
        <span className="text-cyan-400 tabular-nums">
          {hovered
            ? `${hovered.name}: ${hovered.lastLatencyMs} ms (Height ${hovered.lastBlockHeight || '—'})`
            : `${measured.length} live endpoints`}
        </span>
      </div>
      <div className="relative h-44 w-full border border-slate-800/80 bg-[#0A0E16] rounded-md p-3">
        <svg viewBox={`0 0 ${measured.length * 48} 120`} className="w-full h-full overflow-visible">
          {/* Grid hairlines */}
          {[30, 60, 90].map((y) => (
            <line
              key={y}
              x1={0}
              y1={y}
              x2={measured.length * 48}
              y2={y}
              stroke="#1E293B"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
          ))}
          {measured.map((net, i) => {
            const lat = net.lastLatencyMs || 0;
            const barH = Math.max(6, Math.round((lat / maxLatency) * 88));
            const x = i * 48 + 10;
            const y = 100 - barH;
            const fill =
              net.status === 'connected'
                ? '#06B6D4'
                : net.status === 'degraded'
                ? '#F59E0B'
                : '#EF4444';

            return (
              <g
                key={net.slug}
                onMouseEnter={() => setHovered(net)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-crosshair"
              >
                <rect
                  x={x}
                  y={y}
                  width={28}
                  height={barH}
                  rx={2}
                  fill={fill}
                  fillOpacity={hovered?.slug === net.slug ? 0.95 : 0.7}
                />
                <text
                  x={x + 14}
                  y={114}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {net.symbol}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const CaseBreakdownBar: React.FC<{
  underStudy: number;
  recoverable: number;
  unrecoverable: number;
  recovered: number;
}> = ({ underStudy, recoverable, unrecoverable, recovered }) => {
  const total = Math.max(1, underStudy + recoverable + unrecoverable + recovered);
  const segments = [
    { label: 'Under Study', count: underStudy, color: '#06B6D4' },
    { label: 'Proven Recoverable', count: recoverable, color: '#10B981' },
    { label: 'Unrecoverable', count: unrecoverable, color: '#F59E0B' },
    { label: 'Recovered', count: recovered, color: '#3B82F6' },
  ];

  return (
    <div className="space-y-3">
      <div className="h-3 w-full bg-slate-900 rounded-sm overflow-hidden flex border border-slate-800">
        {segments.map((seg) => {
          const pct = (seg.count / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={seg.label}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${seg.count}`}
            />
          );
        })}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between border-b border-slate-800/70 pb-1.5">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 inline-block" style={{ backgroundColor: seg.color }} />
              {seg.label}
            </span>
            <span className="font-mono tabular-nums text-slate-200">{seg.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AssetFlowTopologyMap: React.FC<{
  cases: RecoveryCaseItem[];
  selectedCase: RecoveryCaseItem | null;
  onSelectCase: (c: RecoveryCaseItem) => void;
}> = ({ cases, selectedCase, onSelectCase }) => {
  const active = selectedCase || cases[0] || null;
  const [inspectNode, setInspectNode] = useState<'source' | 'tx' | 'dest' | null>(null);

  if (!active) {
    return (
      <div className="h-64 border border-slate-800/80 bg-[#0A0E16] rounded-md flex items-center justify-center text-xs text-slate-400 font-mono">
        No forensic cases available for topology mapping yet. Analyze a transaction to map its flow.
      </div>
    );
  }

  const isContract = Boolean(active.evidence?.isContract);
  const hasRescue = Boolean(active.evidence?.hasRescueSelector);
  const statusColor =
    active.recoveryStatus === 'recoverable_proven' ||
    active.recoveryStatus === 'recovered_confirmed'
      ? '#10B981'
      : active.recoveryStatus === 'unrecoverable_currently'
      ? '#EF4444'
      : '#06B6D4';

  const short = (v: string) => (v.length > 18 ? `${v.slice(0, 10)}...${v.slice(-6)}` : v);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
        <span>
          Topology: {active.networkSlug.toUpperCase()} · {active.amountFormatted} {active.tokenSymbol}
        </span>
        <span className="text-cyan-400">
          {inspectNode === 'source'
            ? `Source: ${active.sourceAddress}`
            : inspectNode === 'tx'
            ? `Tx: ${active.txHash}`
            : inspectNode === 'dest'
            ? `Destination: ${active.destinationAddress}`
            : 'Hover nodes for full cryptographic identifiers'}
        </span>
      </div>

      <div className="border border-slate-800/80 bg-[#0A0E16] rounded-md p-4 overflow-x-auto">
        <svg viewBox="0 0 820 210" className="w-full min-w-[640px] h-52 cursor-crosshair">
          <defs>
            <marker
              id="flow-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 8 3.5, 0 7" fill={statusColor} />
            </marker>
          </defs>

          {/* Coordinate Grid Background */}
          {[40, 80, 120, 160].map((y) => (
            <line
              key={y}
              x1={10}
              y1={y}
              x2={810}
              y2={y}
              stroke="#1E293B"
              strokeWidth="0.6"
              strokeDasharray="3 4"
            />
          ))}

          {/* Source -> Tx Edge */}
          <line
            x1={230}
            y1={105}
            x2={335}
            y2={105}
            stroke="#06B6D4"
            strokeWidth="2"
            markerEnd="url(#flow-arrow)"
          />
          {/* Tx -> Destination Edge */}
          <line
            x1={485}
            y1={105}
            x2={585}
            y2={105}
            stroke={statusColor}
            strokeWidth="2"
            strokeDasharray={active.recoveryStatus === 'unrecoverable_currently' ? '5 3' : undefined}
            markerEnd="url(#flow-arrow)"
          />

          {/* Source Address Node */}
          <g
            onMouseEnter={() => setInspectNode('source')}
            onMouseLeave={() => setInspectNode(null)}
          >
            <rect
              x={20}
              y={55}
              width={210}
              height={100}
              rx={6}
              fill="#0E131D"
              stroke="#334155"
              strokeWidth="1.2"
            />
            <text x={34} y={80} fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              ORIGIN / SOURCE
            </text>
            <text x={34} y={104} fill="#F8FAFC" fontSize="12" fontFamily="JetBrains Mono, monospace">
              {short(active.sourceAddress)}
            </text>
            <text x={34} y={132} fill="#06B6D4" fontSize="10" fontFamily="JetBrains Mono, monospace">
              -{active.amountFormatted} {active.tokenSymbol}
            </text>
          </g>

          {/* Transaction / Contract Node */}
          <g
            onMouseEnter={() => setInspectNode('tx')}
            onMouseLeave={() => setInspectNode(null)}
          >
            <rect
              x={340}
              y={55}
              width={145}
              height={100}
              rx={6}
              fill="#111827"
              stroke="#06B6D4"
              strokeWidth="1.2"
            />
            <text x={352} y={80} fill="#06B6D4" fontSize="10" fontFamily="JetBrains Mono, monospace">
              TX EXECUTION
            </text>
            <text x={352} y={104} fill="#E2E8F0" fontSize="11" fontFamily="JetBrains Mono, monospace">
              {short(active.txHash)}
            </text>
            <text x={352} y={132} fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Stuck Prob: {active.stuckProbability}%
            </text>
          </g>

          {/* Destination Node */}
          <g
            onMouseEnter={() => setInspectNode('dest')}
            onMouseLeave={() => setInspectNode(null)}
          >
            <rect
              x={590}
              y={45}
              width={210}
              height={120}
              rx={6}
              fill="#0E131D"
              stroke={statusColor}
              strokeWidth="1.5"
            />
            <text x={604} y={70} fill={statusColor} fontSize="10" fontFamily="JetBrains Mono, monospace">
              {isContract ? 'SMART CONTRACT DEST' : 'DESTINATION ADDRESS'}
            </text>
            <text x={604} y={94} fill="#F8FAFC" fontSize="12" fontFamily="JetBrains Mono, monospace">
              {short(active.destinationAddress)}
            </text>
            <text x={604} y={118} fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Balance: {active.currentBalance ?? 'Unverified'}
            </text>
            <text x={604} y={142} fill={statusColor} fontSize="10" fontFamily="JetBrains Mono, monospace">
              {isContract
                ? hasRescue
                  ? 'Rescue Selector Present'
                  : 'No Withdraw Selector'
                : `Recoverable: ${active.recoveryProbability}%`}
            </text>
          </g>
        </svg>
      </div>

      {cases.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {cases.slice(0, 6).map((c) => (
            <button
              key={c.id}
              onClick={() => onSelectCase(c)}
              className={`px-3 py-1.5 text-xs font-mono rounded border whitespace-nowrap shrink-0 transition-colors ${
                c.id === active.id
                  ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300'
                  : 'border-slate-800 bg-[#0E131D] text-slate-400 hover:text-slate-200'
              }`}
            >
              #{c.id} · {c.networkSlug.toUpperCase()} · {c.txHash.slice(0, 10)}...
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
