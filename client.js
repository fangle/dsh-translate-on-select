window.__ModuleLoader__.load({
  id: 'dsh-translate-on-select',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const CONFIG_API = '/dsh-translate/config'
    const ACCENT = '#2563eb'
    const MUTED = 'color-mix(in srgb, currentColor 62%, transparent)'
    const BORDER = 'color-mix(in srgb, currentColor 18%, transparent)'
    const SOFT = 'color-mix(in srgb, currentColor 6%, transparent)'
    const ACCENT_SOFT = 'color-mix(in srgb, #2563eb 10%, transparent)'

    const MODES = [
      {
        value: 'immediate',
        title: '选中立即翻译',
        desc: '选中文本后马上发起翻译，不显示小圆点；每次划词都会产生一次请求。',
      },
      {
        value: 'click',
        title: '点击小圆点',
        desc: '选中后只在选区右下角显示小圆点，点击圆点才翻译。默认方式，最省请求。',
      },
      {
        value: 'hover',
        title: '悬停小圆点',
        desc: '选中后把鼠标停在圆点上，达到设定时长后自动翻译；移开即取消。',
      },
    ]

    const DELAYS = [
      { value: 500, label: '0.5 秒' },
      { value: 800, label: '0.8 秒' },
      { value: 1200, label: '1.2 秒' },
      { value: 1500, label: '1.5 秒' },
    ]

    function RadioDot(props) {
      return h(
        'span',
        {
          'aria-hidden': true,
          style: {
            flex: '0 0 auto',
            width: 16,
            height: 16,
            marginTop: 2,
            borderRadius: '50%',
            border: '1.5px solid ' + (props.selected ? ACCENT : BORDER),
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
          },
        },
        props.selected
          ? h('span', {
              style: {
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: ACCENT,
              },
            })
          : null,
      )
    }

    function ModeCard(props) {
      const selected = props.selected
      return h(
        'button',
        {
          type: 'button',
          role: 'radio',
          'aria-checked': selected,
          disabled: props.disabled,
          onClick: props.onSelect,
          style: {
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            width: '100%',
            boxSizing: 'border-box',
            padding: '11px 12px',
            textAlign: 'left',
            font: 'inherit',
            color: 'inherit',
            cursor: props.disabled ? 'wait' : 'pointer',
            borderRadius: 10,
            border: '1.5px solid ' + (selected ? ACCENT : BORDER),
            background: selected ? ACCENT_SOFT : 'transparent',
            transition: 'border-color .14s ease, background .14s ease',
          },
        },
        h(RadioDot, { selected: selected }),
        h(
          'span',
          { style: { display: 'block', minWidth: 0 } },
          h(
            'span',
            { style: { display: 'block', fontSize: 13, fontWeight: 600, lineHeight: 1.45 } },
            props.title,
          ),
          h(
            'span',
            { style: { display: 'block', marginTop: 2, fontSize: 11.5, lineHeight: 1.55, color: MUTED } },
            props.desc,
          ),
        ),
      )
    }

    function DelayChip(props) {
      const selected = props.selected
      return h(
        'button',
        {
          type: 'button',
          'aria-pressed': selected,
          disabled: props.disabled,
          onClick: props.onSelect,
          style: {
            padding: '5px 10px',
            borderRadius: 999,
            font: 'inherit',
            fontSize: 11.5,
            lineHeight: 1.4,
            cursor: props.disabled ? 'wait' : 'pointer',
            color: selected ? '#fff' : 'inherit',
            background: selected ? ACCENT : SOFT,
            border: '1px solid ' + (selected ? ACCENT : BORDER),
          },
        },
        props.label,
      )
    }

    function TranslateSettings() {
      const [config, setConfig] = React.useState(null)
      const [loading, setLoading] = React.useState(true)
      const [saving, setSaving] = React.useState(false)
      const [error, setError] = React.useState('')
      const [saved, setSaved] = React.useState(false)
      const savedTimer = React.useRef(null)

      const flashSaved = function () {
        setSaved(true)
        if (savedTimer.current) clearTimeout(savedTimer.current)
        savedTimer.current = setTimeout(function () {
          setSaved(false)
        }, 1800)
      }

      const load = React.useCallback(function () {
        setLoading(true)
        setError('')
        fetch(CONFIG_API, { credentials: 'same-origin' })
          .then(function (res) {
            return res.json()
          })
          .then(function (json) {
            if (!json || !json.ok || !json.config) throw new Error((json && json.error) || '读取配置失败')
            setConfig(json.config)
          })
          .catch(function (err) {
            setError((err && err.message) || '读取配置失败')
          })
          .finally(function () {
            setLoading(false)
          })
      }, [])

      React.useEffect(function () {
        load()
        return function () {
          if (savedTimer.current) clearTimeout(savedTimer.current)
        }
      }, [load])

      const save = function (patch) {
        if (saving) return
        setSaving(true)
        setError('')
        fetch(CONFIG_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify(patch),
        })
          .then(function (res) {
            return res.json().then(function (json) {
              return { status: res.status, json: json }
            })
          })
          .then(function (result) {
            if (!result.json || !result.json.ok || !result.json.config) {
              throw new Error((result.json && result.json.error) || '保存失败（HTTP ' + result.status + '）')
            }
            setConfig(result.json.config)
            flashSaved()
            try {
              window.dispatchEvent(
                new CustomEvent('dsh-translate-config-changed', { detail: result.json.config }),
              )
            } catch (err) {}
          })
          .catch(function (err) {
            setError((err && err.message) || '保存失败')
          })
          .finally(function () {
            setSaving(false)
          })
      }

      const setMode = function (mode) {
        if (!config || config.trigger === mode) return
        save({ trigger: mode })
      }

      const setDelay = function (delay) {
        if (!config || config.hoverDelay === delay) return
        save({ hoverDelay: delay })
      }

      const wrap = {
        maxWidth: 560,
        fontSize: 13,
        lineHeight: 1.6,
        color: 'inherit',
      }

      if (loading) {
        return h(
          'div',
          { style: Object.assign({}, wrap, { padding: '4px 0', color: MUTED }) },
          '正在读取配置…',
        )
      }

      if (!config) {
        return h(
          'div',
          { style: wrap },
          h('div', { style: { color: '#dc2626', marginBottom: 8 } }, error || '配置不可用'),
          h(
            'button',
            {
              type: 'button',
              onClick: load,
              style: {
                padding: '5px 12px',
                borderRadius: 8,
                border: '1px solid ' + BORDER,
                background: SOFT,
                color: 'inherit',
                font: 'inherit',
                cursor: 'pointer',
              },
            },
            '重试',
          ),
        )
      }

      const mode = config.trigger || 'click'

      return h(
        'div',
        { style: wrap },
        h(
          'div',
          { style: { marginBottom: 14 } },
          h('div', { style: { fontSize: 15, fontWeight: 650 } }, '划词翻译'),
          h(
            'div',
            { style: { marginTop: 3, fontSize: 12, color: MUTED } },
            '选择划词后如何触发翻译。保存后立即生效，已打开的页面也会同步切换。',
          ),
        ),
        h(
          'div',
          {
            style: { fontSize: 12, fontWeight: 600, marginBottom: 7 },
          },
          '翻译触发方式',
        ),
        h(
          'div',
          { role: 'radiogroup', 'aria-label': '翻译触发方式', style: { display: 'grid', gap: 8 } },
          MODES.map(function (item) {
            return h(ModeCard, {
              key: item.value,
              selected: mode === item.value,
              title: item.title,
              desc: item.desc,
              disabled: saving,
              onSelect: function () {
                setMode(item.value)
              },
            })
          }),
        ),
        mode === 'hover'
          ? h(
              'div',
              { style: { marginTop: 14 } },
              h('div', { style: { fontSize: 12, fontWeight: 600, marginBottom: 7 } }, '悬停多久后翻译'),
              h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                DELAYS.map(function (item) {
                  return h(DelayChip, {
                    key: item.value,
                    label: item.label,
                    selected: Number(config.hoverDelay) === item.value,
                    disabled: saving,
                    onSelect: function () {
                      setDelay(item.value)
                    },
                  })
                }),
              ),
            )
          : null,
        h(
          'div',
          {
            'aria-live': 'polite',
            style: {
              minHeight: 18,
              marginTop: 12,
              fontSize: 11.5,
              color: error ? '#dc2626' : MUTED,
            },
          },
          error ? error : saved ? '已保存' : saving ? '正在保存…' : '',
        ),
        h(
          'div',
          { style: { marginTop: 2, fontSize: 11.5, color: MUTED } },
          '目标语言仍为简体中文；触发方式只决定什么时候发起翻译请求。',
        ),
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('settings.section', function () {
          return ctx.slots.register(
            {
              name: 'settings.section',
              id: 'dsh-translate-on-select',
              order: 60,
              label: function () {
                return '划词翻译'
              },
            },
            TranslateSettings,
          )
        })
      },
    }
  },
})
