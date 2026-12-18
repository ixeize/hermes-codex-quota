import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

const rpc = []
const state = { gateway: 'open', connectionId: 'cortex', gatewayProfile: 'default', focusedSessionOwner: { connectionId: 'cortex', profile: 'default' } }
const host = { state, request: async (...args) => { rpc.push(args); return globalThis.response } }
const hooks = { host, useValue: x => x, useQuery: options => { globalThis.options = options; return globalThis.query }, Popover: 'Popover', PopoverContent: 'PopoverContent', PopoverTrigger: 'PopoverTrigger' }
globalThis.sdk = hooks
const stub = code => 'data:text/javascript,' + encodeURIComponent(code)
registerHooks({ resolve(specifier, context, next) {
  if (specifier === '@hermes/plugin-sdk') return { shortCircuit: true, url: stub('export const { host, useValue, useQuery, Popover, PopoverContent, PopoverTrigger } = globalThis.sdk') }
  if (specifier === 'react/jsx-runtime') return { shortCircuit: true, url: stub('export const jsx = (type, props) => ({type, props}); export const jsxs = jsx') }
  return next(specifier, context)
} })

const load = () => import('../plugin.js')
const limits = (...windows) => ({ providers: [{ slug: 'openai-codex', usage: { windows } }] })
const window = (label, used_percent, resets_at = null) => ({ label, used_percent, resets_at, scope: 'account' })
function walk(node, predicate) {
  if (node == null || node === false) return undefined
  if (predicate(node)) return node
  for (const child of Array.isArray(node) ? node : [node.props?.children]) {
    const result = walk(child, predicate)
    if (result !== undefined) return result
  }
}
async function mount(query) {
  globalThis.query = query
  const { default: plugin } = await load()
  const records = []
  plugin.register({ register: x => records.push(x) })
  const contribution = records.find(x => x.area === 'statusBar.right')
  assert.ok(contribution, 'registered in the bottom status bar')
  const component = (contribution.render ?? contribution.data.render)()
  return component.type(component.props)
}

test('status bar shows the tighter remaining quota and both windows on click', async () => {
  const when = new Date(Date.now() + 3600000).toISOString()
  globalThis.response = limits(window('Session', 25, when), window('Weekly', 62, when))
  await mount({isPending: true})
  const data = await globalThis.options.queryFn()
  assert.deepEqual(rpc.at(-1)?.slice(0, 2), ['model.options', {profile:'default'}])
  const ui = await mount({data})
  const button = walk(ui, n => n.type === 'button')
  assert.ok(walk(button, n => n === '38% left'))
  assert.match(button.props.style.fontFamily, /monospace/)
  assert.ok(walk(button, n => n === '['))
  assert.ok(walk(button, n => n === ']'))
  const bar = walk(button, n => n.props?.['data-quota-segments'] === true)
  assert.ok(bar, 'renders a segmented terminal-style bar')
  assert.equal(bar.props.children.length, 14)
  const fillWidths = bar.props.children.map(cell => cell.props.children.props.style.width)
  assert.deepEqual(fillWidths.slice(0, 7), ['100%', '100%', '100%', '100%', '100%', '32%', '0%'])
  const panel = walk(ui, n => n.type === 'PopoverContent')
  assert.ok(panel)
  assert.ok(walk(panel, n => n === 'Session'))
  assert.ok(walk(panel, n => n === 'Weekly'))
  assert.ok(walk(panel, n => n === '75% left'))
  assert.ok(walk(panel, n => n.type === 'time' && n.props.dateTime === when))
})
