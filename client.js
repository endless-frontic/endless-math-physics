/**
 * Endless Math Physics Client half: one entry at the sidebar foot plus a small
 * panel with the single "self-organizing skill" switch.
 *
 * The mount point is `sidebar.footer.action` (the native footer slot used by
 * settings and the Cordis panel). The panel holds no feature logic: the switch
 * is persisted and the plugin is notified on the host side
 * (/endless-math-physics/api).
 */

window.__ModuleLoader__.load({
  id: 'endless-math-physics',

  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useRef, useState } = React
    const h = React.createElement

    const API = '/endless-math-physics/api'

    const STYLES = `
      .emp-trigger {
        display: inline-flex; align-items: center; gap: 8px; width: 100%; height: 42px;
        margin: 8px 0 0; padding: 0 10px 0 8px; border: 0; border-radius: 12px;
        background: transparent; color: var(--dsw-alias-label-primary);
        font-family: inherit; font-size: 14px; cursor: pointer; overflow: hidden;
      }
      .emp-trigger:hover, .emp-trigger[data-active="true"] { background: var(--dsw-alias-interactive-bg-hover); }
      .emp-trigger-label { flex: 1 1 auto; min-width: 0; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .emp-trigger-count { flex: none; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; }
      .emp-host[data-rail="true"] .emp-trigger {
        width: 36px; height: 36px; margin: 0; padding: 0; justify-content: center; border-radius: 50%;
      }
      .emp-host[data-rail="true"] .emp-trigger-label,
      .emp-host[data-rail="true"] .emp-trigger-count { display: none; }

      .emp-layer { position: fixed; z-index: 30; width: 372px; max-width: calc(100vw - 24px); }
      .emp-panel {
        display: flex; flex-direction: column; border: 1px solid var(--dsw-alias-border-inverted);
        background: var(--dsw-specific-menu); box-shadow: var(--dsw-shadow-lv3);
        border-radius: 12px; overflow: hidden;
      }
      .emp-head { display: flex; align-items: center; gap: 9px; padding: 12px 14px 10px; }
      .emp-mark {
        flex: none; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center;
        color: #fff; background: var(--dsw-alias-brand-primary);
      }
      .emp-head-text { flex: 1 1 auto; min-width: 0; }
      .emp-title { font-size: 13px; font-weight: 650; }
      .emp-sub { margin-top: 1px; font-size: 10.5px; color: var(--dsw-alias-label-secondary); }
      .emp-close {
        flex: none; width: 24px; height: 24px; border: 0; border-radius: 6px; background: transparent;
        color: var(--dsw-alias-label-secondary); cursor: pointer; font-size: 15px; line-height: 1;
      }
      .emp-close:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }

      .emp-list { display: flex; flex-direction: column; gap: 2px; padding: 4px 8px 8px; }
      .emp-row {
        display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 8px;
        border: 0; border-radius: 9px; background: transparent; cursor: pointer;
        color: var(--dsw-alias-label-primary); font-family: inherit; text-align: left;
      }
      .emp-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
      .emp-row:disabled { opacity: .55; cursor: default; }
      .emp-row-text { flex: 1 1 auto; min-width: 0; }
      .emp-row-label { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 550; }
      .emp-row-note { margin-top: 2px; font-size: 10.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
      .emp-badge {
        flex: none; font-size: 9px; font-weight: 400; padding: 1px 6px; border-radius: 999px;
        border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary);
      }
      .emp-toggle {
        position: relative; flex: none; width: 38px; height: 22px; padding: 0;
        border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2);
        background: var(--dsw-alias-bg-layer-2); transition: background .14s, border-color .14s;
      }
      .emp-toggle[data-on="true"] { background: var(--dsw-alias-brand-primary); border-color: transparent; }
      .emp-knob {
        position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
        background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.25); transition: transform .14s;
      }
      .emp-toggle[data-on="true"] .emp-knob { transform: translateX(16px); }

      .emp-foot {
        padding: 8px 14px 11px; border-top: 1px solid var(--dsw-alias-border-l1);
        font-size: 10.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary);
      }
      .emp-error { color: var(--dsw-alias-state-error-primary); }
      .emp-code {
        font-family: ui-monospace, Consolas, monospace; font-size: 10px;
        overflow-wrap: anywhere;
      }
    `

    async function request(pathname, init) {
      const response = await fetch(`${API}${pathname}`, {
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        ...init,
      })
      const text = await response.text()
      let payload = {}
      if (text.trim() !== '') {
        try {
          payload = JSON.parse(text)
        } catch {
          throw new Error(`endpoint did not return JSON: ${text.slice(0, 160)}`)
        }
      }
      if (!response.ok) throw new Error(payload.error ?? `HTTP ${response.status}`)
      return payload
    }

    function NavIcon({ size = 18 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      }, [
        h('path', { key: 'a', d: 'M4 7h9M4 12h6M4 17h9' }),
        h('circle', { key: 'b', cx: 18, cy: 8, r: 2.4 }),
        h('path', { key: 'c', d: 'M18 10.4V15' }),
        h('circle', { key: 'd', cx: 18, cy: 17.6, r: 2.4 }),
      ])
    }

    function Trigger({ open, onOpen, status }) {
      return h('button', {
        type: 'button',
        className: 'emp-trigger',
        'data-active': open ? 'true' : 'false',
        'aria-label': 'Endless Math Physics skill panel',
        'aria-expanded': open ? 'true' : 'false',
        onClick: onOpen,
      }, [
        h(NavIcon, { key: 'icon', size: 18 }),
        h('span', { key: 'label', className: 'emp-trigger-label' }, 'Endless skills'),
        h('span', { key: 'count', className: 'emp-trigger-count' }, status),
      ])
    }

    function EndlessEntry({ wide = true }) {
      const [open, setOpen] = useState(false)
      const [state, setState] = useState({ loading: true, error: null, switches: [], stateFile: '' })
      const [busy, setBusy] = useState(null)
      const [anchor, setAnchor] = useState(null)
      const triggerRef = useRef(null)
      const boxRef = useRef(null)

      const load = useCallback(async () => {
        try {
          const data = await request('/state')
          setState({
            loading: false,
            error: null,
            switches: Array.isArray(data.switches) ? data.switches : [],
            stateFile: data.stateFile ?? '',
          })
        } catch (error) {
          setState(previous => ({ ...previous, loading: false, error: error?.message ?? String(error) }))
        }
      }, [])

      useEffect(() => {
        load()
      }, [load])

      const place = useCallback(() => {
        const node = triggerRef.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        const width = 372
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
        setAnchor({ left, bottom: Math.max(10, window.innerHeight - rect.top + 8) })
      }, [])

      // The sidebar passes the column state: `wide=false` means the 56px rail.
      const rail = wide === false

      const onOpen = useCallback(() => {
        setOpen(current => {
          if (!current) {
            place()
            load()
          }
          return !current
        })
      }, [load, place])

      useEffect(() => {
        if (!open) return undefined
        const onPointerDown = event => {
          const box = boxRef.current
          const trigger = triggerRef.current
          if (box && box.contains(event.target)) return
          if (trigger && trigger.contains(event.target)) return
          setOpen(false)
        }
        const onKeyDown = event => {
          if (event.key === 'Escape') setOpen(false)
        }
        const onResize = () => place()
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('resize', onResize)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('keydown', onKeyDown, true)
          window.removeEventListener('resize', onResize)
        }
      }, [open, place])

      const toggle = useCallback(async item => {
        setBusy(item.id)
        try {
          const data = await request('/switch', {
            method: 'POST',
            body: JSON.stringify({ id: item.id, enabled: !item.enabled }),
          })
          setState(previous => ({
            ...previous,
            error: null,
            switches: Array.isArray(data.switches) ? data.switches : previous.switches,
            stateFile: data.stateFile ?? previous.stateFile,
          }))
        } catch (error) {
          setState(previous => ({ ...previous, error: error?.message ?? String(error) }))
        } finally {
          setBusy(null)
        }
      }, [])

      const enabled = state.switches.find(item => item.enabled) !== undefined
      const status = state.loading ? '…' : (enabled ? 'on' : 'off')

      return h('div', { className: 'emp-host', 'data-rail': rail ? 'true' : 'false' }, [
        h('style', { key: 'style' }, STYLES),
        h('div', { key: 'trigger', ref: triggerRef },
          h(Trigger, { open, onOpen, status })),

        open && anchor
          ? h('div', {
            key: 'layer',
            ref: boxRef,
            className: 'emp-layer',
            style: { left: `${anchor.left}px`, bottom: `${anchor.bottom}px` },
          }, h('div', { className: 'emp-panel' }, [
            h('div', { key: 'head', className: 'emp-head' }, [
              h('div', { key: 'mark', className: 'emp-mark' }, h(NavIcon, { size: 16 })),
              h('div', { key: 'text', className: 'emp-head-text' }, [
                h('div', { key: 'title', className: 'emp-title' }, 'Endless Math Physics'),
                h('div', { key: 'sub', className: 'emp-sub' }, 'Self-organizing skill library'),
              ]),
              h('button', {
                key: 'close',
                type: 'button',
                className: 'emp-close',
                onClick: () => setOpen(false),
                'aria-label': 'Close Endless Math Physics panel',
              }, '✕'),
            ]),

            state.error
              ? h('div', { key: 'err', className: 'emp-foot emp-error' }, `API error: ${state.error}`)
              : null,

            h('div', { key: 'list', className: 'emp-list' }, state.switches.map(item => h('button', {
              key: item.id,
              type: 'button',
              className: 'emp-row',
              'aria-pressed': item.enabled ? 'true' : 'false',
              disabled: busy === item.id,
              onClick: () => toggle(item),
            }, [
              h('div', { key: 'text', className: 'emp-row-text' }, [
                h('div', { key: 'label', className: 'emp-row-label' }, [
                  h('span', { key: 'name' }, item.label),
                  h('span', { key: 'badge', className: 'emp-badge' }, item.mounted ? 'plugin mounted' : 'plugin not mounted'),
                ]),
                h('div', { key: 'note', className: 'emp-row-note' }, item.summary),
              ]),
              h('span', {
                key: 'toggle',
                className: 'emp-toggle',
                'data-on': item.enabled ? 'true' : 'false',
                role: 'switch',
                'aria-checked': item.enabled ? 'true' : 'false',
                'aria-label': item.label,
              }, h('span', { key: 'knob', className: 'emp-knob' })),
            ]))),

            h('div', { key: 'foot', className: 'emp-foot' }, [
              h('span', { key: 'a' }, 'Writes '),
              h('span', { key: 'p', className: 'emp-code' },
                state.stateFile || '~/.dsh/storages/endless-math-physics/switches.json'),
            ]),
          ]))
          : null,
      ])
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'endless-math-physics',
        }, EndlessEntry))
      },
      __test: { EndlessEntry, NavIcon },
    }
  },
})
