import { host, Popover, PopoverContent, PopoverTrigger, useQuery, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'codex-quota'
const provider = 'openai-codex'
const resetFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const muted = 'var(--ui-text-secondary)'
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }

function readQuota(payload) {
  const entry = payload?.providers?.find(item => item.slug === provider)
  const windows = (entry?.usage?.windows ?? [])
    .filter(item => item.scope !== 'model' && Number.isFinite(item.used_percent))
    .map(item => ({ label: item.label, remaining: Math.min(100, Math.max(0, 100 - item.used_percent)), reset: item.resets_at }))
  return { windows }
}

const percent = remaining => `${Math.floor(remaining)}% left`

function TerminalMeter({ remaining }) {
  const count = 14
  return jsxs('span', {
    'aria-hidden': true,
    style: { display: 'inline-flex', alignItems: 'center', color: muted },
    children: ['[', jsx('span', {
      'data-quota-segments': true,
      style: { display: 'inline-flex', alignItems: 'stretch', height: 11 },
      children: Array.from({ length: count }, (_, i) => {
        const fill = Math.round(Math.max(0, Math.min(100, remaining * count - i * 100)))
        return jsx('span', {
          style: {
            display: 'block', width: 5, overflow: 'hidden',
            background: 'repeating-linear-gradient(to bottom, transparent 0 2px, var(--ui-stroke-secondary) 2px 3px)',
            boxShadow: 'inset -1px 0 var(--ui-stroke-secondary)'
          },
          children: jsx('span', { style: { display: 'block', width: `${fill}%`, height: '100%', background: muted, opacity: 0.85 } })
        }, i)
      })
    }), ']']
  })
}

function Meter({ remaining }) {
  return jsx('span', {
    'aria-hidden': true,
    style: { display: 'block', width: '100%', height: 5, overflow: 'hidden', borderRadius: 8, background: 'var(--ui-stroke-secondary)' },
    children: jsx('span', {
      style: { display: 'block', width: `${remaining}%`, height: '100%', borderRadius: 'inherit', background: 'var(--ui-accent)' }
    })
  })
}

function QuotaChip() {
  const gateway = useValue(host.state.gateway)
  const connection = useValue(host.state.connectionId)
  const gatewayProfile = useValue(host.state.gatewayProfile)
  const owner = useValue(host.state.focusedSessionOwner)
  const matchingSource = !owner?.connectionId || owner.connectionId === connection
  const profile = matchingSource ? (owner?.profile ?? gatewayProfile) : null
  const enabled = gateway === 'open' && !!profile
  const query = useQuery({
    queryKey: [ID, connection, profile],
    enabled,
    queryFn: async () => readQuota(await host.request('model.options', { profile }, 15000)),
    staleTime: 30000,
    refetchInterval: q => q.state.data?.windows.length ? 120000 : 12000,
    retry: false
  })
  const windows = enabled && !query.isError ? query.data?.windows ?? [] : []
  const limiting = windows.reduce((a, b) => !a || b.remaining < a.remaining ? b : a, null)
  const summary = limiting ? percent(limiting.remaining) : '—'
  const caption = !enabled ? 'No active gateway for this chat.'
    : query.isPending ? 'Checking Codex quota…' : 'Codex quota is unavailable on this gateway.'

  return jsxs(Popover, {
    children: [
      jsx(PopoverTrigger, {
        asChild: true,
        children: jsxs('button', {
          type: 'button',
          title: limiting ? `Codex ${limiting.label.toLowerCase()} limit: ${summary}` : 'Codex quota',
          'aria-label': limiting ? `Codex quota: ${summary} (${limiting.label})` : 'Codex quota',
          style: { display: 'inline-flex', alignItems: 'center', gap: 5, height: '100%', paddingInline: 5, whiteSpace: 'nowrap', color: muted, fontFamily: 'var(--font-mono, ui-monospace), monospace', fontVariantNumeric: 'tabular-nums', cursor: 'pointer' },
          children: ['Codex', limiting ? TerminalMeter({ remaining: limiting.remaining }) : null, summary]
        })
      }),
      jsxs(PopoverContent, {
        side: 'top', align: 'end', sideOffset: 8, 'aria-label': 'Codex quota breakdown',
        style: { width: 244, padding: 12, display: 'grid', gap: 11, fontSize: 12 },
        children: [
          jsx('strong', { children: 'Codex quota' }),
          windows.length ? windows.map(item => {
            const hasReset = item.reset && Number.isFinite(Date.parse(item.reset))
            return jsxs('div', {
              style: { display: 'grid', gap: 5 },
              children: [
                jsxs('div', { style: row, children: [jsx('span', { children: item.label }), jsx('strong', { children: percent(item.remaining) })] }),
                jsx(Meter, { remaining: item.remaining }),
                hasReset ? jsxs('span', { style: { color: muted }, children: ['Resets ', jsx('time', { dateTime: item.reset, children: resetFormat.format(new Date(item.reset)) })] })
                  : jsx('span', { style: { color: muted }, children: 'Reset time unavailable' })
              ]
            }, item.label)
          }) : jsx('span', { style: { color: muted }, children: caption })
        ]
      })
    ]
  })
}

export default {
  id: ID,
  name: 'Codex Quota',
  register(ctx) {
    ctx.register({ id: 'meter', area: 'statusBar.right', data: { label: 'Codex Quota', toggleLabel: 'Codex Quota', render: () => jsx(QuotaChip, {}) } })
  }
}
