import { useState } from 'react'

type Message = {
  from: string
  text: string
  time: string
  own?: boolean
}

type Conversation = {
  id: string
  name: string
  subtitle: string
  initials: string
  color: string
  unread?: number
  messages: Message[]
}

const INITIAL: Record<string, Conversation> = {
  design: {
    id: 'design',
    name: 'Design crew',
    subtitle: '8 members · 3 online',
    initials: 'DC',
    color: '#0f766e',
    messages: [
      { from: 'Ada', text: 'The editor parity numbers are in. Tardis starts in 374 ms, Electron in 530 ms.', time: '09:12' },
      { from: 'Grace', text: 'And memory?', time: '09:13' },
      { from: 'Ada', text: '116 MB RSS for Tardis, 481 MB for Electron. PSS is 85 vs 210.', time: '09:13' },
      { from: 'You', text: 'Typing still favors Electron — 6.68 vs 9.50 ms.', time: '09:15', own: true },
      { from: 'Linus', text: 'Under a frame, though. The shell win is the one that matters for launch.', time: '09:16' },
      { from: 'Grace', text: 'Agreed. Let’s put the parity table on the docs page and keep the losses visible.', time: '09:18' },
    ],
  },
  bench: {
    id: 'bench',
    name: 'Bench club',
    subtitle: '5 members · 2 online',
    initials: 'BC',
    color: '#a16207',
    unread: 2,
    messages: [
      { from: 'Alan', text: 'The RPM is 8.1 MB compressed. AppImage is 10.5. Tauri binary is 11.1.', time: '08:40' },
      { from: 'You', text: 'Electron runtime dir is still 275 MB.', time: '08:41', own: true },
      { from: 'Alan', text: 'Cold boot remains blocked without drop_caches. Keep the caveat in the table.', time: '08:43' },
      { from: 'Barbara', text: 'The editor typing harness misses 2–3 keys per round; use sample counts, not 30/30.', time: '08:44' },
    ],
  },
  ada: {
    id: 'ada',
    name: 'Ada Lovelace',
    subtitle: 'online',
    initials: 'AL',
    color: '#1d4ed8',
    messages: [
      { from: 'Ada', text: 'Can you check the file manager breadcrumb on Projects/tardis?', time: 'Yesterday' },
      { from: 'You', text: 'Already did. The details pane shows the full relative path.', time: 'Yesterday', own: true },
      { from: 'Ada', text: 'Perfect. Ship it.', time: 'Yesterday' },
    ],
  },
  linus: {
    id: 'linus',
    name: 'Linus Torvalds',
    subtitle: 'last seen 20m ago',
    initials: 'LT',
    color: '#7c3aed',
    messages: [
      { from: 'Linus', text: 'The terminal is fake, right?', time: '07:02' },
      { from: 'You', text: 'Yes — simulated commands, real React state. A PTY is a separate native problem.', time: '07:04', own: true },
      { from: 'Linus', text: 'Fine. Don’t call it a shell in the docs.', time: '07:05' },
    ],
  },
}

export default function Chat() {
  const [conversations, setConversations] = useState(INITIAL)
  const [active, setActive] = useState('design')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const conversation = conversations[active]
  const visible = Object.values(conversations).filter((item) => `${item.name} ${item.subtitle}`.toLowerCase().includes(query.toLowerCase()))

  const select = (id: string) => {
    setActive(id)
    setDraft('')
    setConversations((current) => ({
      ...current,
      [id]: { ...current[id], unread: undefined },
    }))
  }

  const send = () => {
    const text = draft.trim()
    if (!text) return
    const now = new Date()
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    setConversations((current) => ({
      ...current,
      [active]: {
        ...current[active],
        messages: [...current[active].messages, { from: 'You', text, time, own: true }],
      },
    }))
    setDraft('')
  }

  return (
    <main style={{ height: 800, display: 'flex', background: '#f7f6f1', color: '#1f1f1c', font: '13px/1.45 sans-serif' }}>
      <aside style={{ width: 300, flexShrink: 0, background: '#15171a', color: '#e8e8e4', display: 'flex', flexDirection: 'column', padding: '18px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '0 8px 18px' }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: '#6ee7b7', color: '#07110d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800 }}>R</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.02em' }}>Relay</div>
            <div style={{ fontSize: 9.5, color: '#7d8590', letterSpacing: '0.1em' }}>NATIVE MESSENGER</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #2c3036', background: '#1d2025', borderRadius: 7, padding: '7px 9px', margin: '0 2px 14px' }}>
          <span style={{ fontSize: 10.5, color: '#7d8590' }}>Search</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', font: '12px sans-serif', color: '#e8e8e4' }}
          />
        </div>

        <div style={{ fontSize: 9.5, letterSpacing: '0.12em', color: '#6b7280', padding: '0 9px 7px' }}>CONVERSATIONS</div>
        {visible.map((item) => {
          const selected = item.id === active
          return (
            <div
              key={item.id}
              onClick={() => select(item.id)}
              style={{
                display: 'flex',
                gap: 10,
                padding: '9px 9px',
                borderRadius: 8,
                background: selected ? '#252b33' : 'transparent',
                borderLeft: `2px solid ${selected ? '#6ee7b7' : 'transparent'}`,
              }}
            >
              <div style={{ width: 32, height: 32, borderRadius: 99, background: item.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{item.initials}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 12.5, fontWeight: selected ? 700 : 600, color: selected ? '#fff' : '#d4d4d4', whiteSpace: 'nowrap' }}>{item.name}</span>
                  {item.unread ? <span style={{ marginLeft: 'auto', background: '#6ee7b7', color: '#07110d', borderRadius: 99, fontSize: 9, fontWeight: 700, padding: '1px 5px' }}>{item.unread}</span> : null}
                </div>
                <div style={{ fontSize: 10.5, color: '#7d8590', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.messages[item.messages.length - 1]?.text}</div>
              </div>
            </div>
          )
        })}

        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 8, borderTop: '1px solid #2c3036', padding: '12px 8px 0' }}>
          <div style={{ width: 26, height: 26, borderRadius: 99, background: '#0f766e', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>YO</div>
          <div style={{ fontSize: 11, color: '#a9adb3' }}>You</div>
          <div style={{ marginLeft: 'auto', width: 7, height: 7, borderRadius: 99, background: '#6ee7b7' }} />
        </div>
      </aside>

      <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header style={{ height: 66, flexShrink: 0, background: '#fff', borderBottom: '1px solid #e6e1d6', display: 'flex', alignItems: 'center', gap: 12, padding: '0 22px' }}>
          <div style={{ width: 36, height: 36, borderRadius: 99, background: conversation.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>{conversation.initials}</div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700 }}>{conversation.name}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5, color: '#8a8377' }}>
              <span style={{ width: 5, height: 5, borderRadius: 99, background: '#0f766e' }} />
              {conversation.subtitle}
            </div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            {['Search', 'Members', 'Info'].map((item) => (
              <div key={item} style={{ border: '1px solid #e0dbcf', borderRadius: 6, padding: '5px 9px', fontSize: 10.5, color: '#6f6a5f', background: '#fbfaf7' }}>{item}</div>
            ))}
          </div>
        </header>

        <div key={conversation.id} style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '20px 26px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '2px 0 18px' }}>
            <div style={{ flex: 1, height: 1, background: '#e6e1d6' }} />
            <span style={{ fontSize: 9.5, color: '#9a9285', letterSpacing: '0.08em' }}>TODAY</span>
            <div style={{ flex: 1, height: 1, background: '#e6e1d6' }} />
          </div>

          {conversation.messages.map((message, index) => {
            const own = message.own
            return (
              <div key={index} style={{ display: 'flex', justifyContent: own ? 'flex-end' : 'flex-start', gap: 9, marginBottom: 14 }}>
                {!own ? (
                  <div style={{ width: 30, height: 30, borderRadius: 99, background: conversation.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9.5, fontWeight: 700, flexShrink: 0, marginTop: 2 }}>{message.from.slice(0, 2).toUpperCase()}</div>
                ) : null}
                <div style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', alignItems: own ? 'flex-end' : 'flex-start' }}>
                  <div style={{ display: 'flex', gap: 7, alignItems: 'baseline', marginBottom: 3 }}>
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: own ? '#0b5b4b' : '#4f4a40' }}>{message.from}</span>
                    <span style={{ fontSize: 9.5, color: '#9a9285' }}>{message.time}</span>
                  </div>
                  <div
                    style={{
                      background: own ? '#0f766e' : '#fff',
                      color: own ? '#ffffff' : '#3f3a32',
                      border: own ? '1px solid #0f766e' : '1px solid #e6e1d6',
                      borderRadius: own ? '10px 10px 3px 10px' : '10px 10px 10px 3px',
                      padding: '9px 12px',
                      fontSize: 12.5,
                      lineHeight: 1.55,
                    }}
                  >
                    {message.text}
                  </div>
                  {own ? <div style={{ fontSize: 9, color: '#9a9285', marginTop: 3 }}>Sent · read</div> : null}
                </div>
              </div>
            )
          })}

          <div style={{ display: 'flex', alignItems: 'center', gap: 7, margin: '4px 0 0 39px', fontSize: 10.5, color: '#9a9285' }}>
            <span style={{ display: 'flex', gap: 2 }}>
              <span style={{ width: 4, height: 4, borderRadius: 99, background: '#0f766e' }} />
              <span style={{ width: 4, height: 4, borderRadius: 99, background: '#0f766e' }} />
              <span style={{ width: 4, height: 4, borderRadius: 99, background: '#0f766e' }} />
            </span>
            {conversation.id === 'design' ? 'Grace is typing' : 'online'}
          </div>
        </div>

        <div style={{ flexShrink: 0, background: '#fff', borderTop: '1px solid #e6e1d6', padding: '12px 22px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #e0dbcf', background: '#fbfaf7', borderRadius: 8, padding: '7px 10px' }}>
            <span style={{ fontSize: 11, color: '#8a8377' }}>Message</span>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', font: '12.5px sans-serif', color: '#1f1f1c' }}
            />
            <div onClick={send} style={{ background: '#0f766e', color: '#fff', borderRadius: 5, padding: '4px 11px', fontSize: 11, fontWeight: 700 }}>Send</div>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 7, fontSize: 10, color: '#9a9285' }}>
            <span>{conversation.messages.length} messages</span>
            <span>·</span>
            <span>local state · no backend</span>
            <span style={{ marginLeft: 'auto' }}>native · one process</span>
          </div>
        </div>
      </section>
    </main>
  )
}
