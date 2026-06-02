import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import ImageUploader from '../components/common/ImageUploader'

const FREE_SUGGESTIONS = [
  'How do I book a session?', 'What are the gym opening hours?', 'How do I cancel a booking?', 'What equipment is available?',
]
const PREMIUM_SUGGESTIONS = [
  'Create me a 4-week weight loss plan', 'What should I eat before a workout?', 'How do I improve my bench press?',
  'Design a full body workout for 3 days a week', 'What is progressive overload?', 'How much protein do I need daily?',
]

export default function HelpCenter() {
  const { profile, isPremium } = useAuth()
  const [contacts, setContacts] = useState([])
  const [activeTab, setActiveTab] = useState('help')
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `Hi ${profile?.full_name?.split(' ')[0] ?? 'there'}! 👋 I'm PowerAI, your APUGymHub assistant. I can help you with booking sessions, navigating the app, reporting equipment issues, and${isPremium ? ' give you personalised workout and nutrition advice.' : ' basic gym questions. Upgrade to Premium to unlock personalised training and nutrition advice.'}` }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [reportForm, setReportForm] = useState({ equipment: '', issue: '', location: '' })
  const [reportImages, setReportImages] = useState([])
  const [reportSent, setReportSent] = useState(false)
  const [sendingReport, setSendingReport] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => { loadContacts() }, [])
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function loadContacts() {
    const { data } = await supabase.from('support_contacts').select('*').order('created_at')
    setContacts(data ?? [])
  }

  async function sendMessage(text) {
    const userMsg = text || input.trim()
    if (!userMsg) return
    setInput('')
    const newMessages = [...messages, { role: 'user', content: userMsg }]
    setMessages(newMessages)
    setLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke('powerai-chat', {
        body: { messages: newMessages.map(m => ({ role: m.role, content: m.content })), isPremium, name: profile?.full_name ?? 'Member', goal: profile?.fitness_goal?.replace('_', ' ') ?? 'not set' },
      })
      if (error) throw error
      setMessages(prev => [...prev, { role: 'assistant', content: data?.reply ?? 'Sorry, something went wrong.' }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, something went wrong. Please try again in a moment.' }])
    }
    setLoading(false)
  }

  async function submitReport(e) {
    e.preventDefault()
    if (!reportForm.equipment || !reportForm.issue) return
    setSendingReport(true)
    await supabase.from('feedback').insert({
      user_id: profile.id,
      message: `EQUIPMENT REPORT — Equipment: ${reportForm.equipment} | Location: ${reportForm.location || 'Not specified'} | Issue: ${reportForm.issue}`,
      rating: 1,
      image_urls: reportImages,
    })
    setReportSent(true)
    setReportForm({ equipment: '', issue: '', location: '' })
    setReportImages([])
    setSendingReport(false)
    setTimeout(() => setReportSent(false), 4000)
  }

  const suggestions = isPremium ? PREMIUM_SUGGESTIONS : FREE_SUGGESTIONS

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Help & PowerAI</h1>
      <p style={{ color: '#7a7a82', fontSize: 14, marginBottom: 24 }}>Get instant help, report issues, or contact the gym team.</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {[{ key: 'help', label: '🤖 PowerAI' }, { key: 'report', label: '🔧 Report Equipment' }, { key: 'contacts', label: '📞 Contact Us' }].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            padding: '10px 20px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 14, cursor: 'pointer',
            background: activeTab === tab.key ? '#1a1a1d' : '#fff', color: activeTab === tab.key ? '#fff' : '#888', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}>{tab.label}</button>
        ))}
      </div>

      {activeTab === 'help' && (
        <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          {!isPremium && (
            <div style={{ background: '#fff1ea', borderBottom: '1px solid #ffd9c7', padding: '10px 20px' }}>
              <p style={{ margin: 0, fontSize: 13, color: '#e64a12', fontWeight: 600 }}>🔒 Personalised training and nutrition advice is a Premium feature</p>
            </div>
          )}
          <div style={{ height: 440, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                {msg.role === 'assistant' && (
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#ff5a1f', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0, marginRight: 10, marginTop: 2 }}>⚡</div>
                )}
                <div style={{ maxWidth: '72%', padding: '12px 16px', borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  background: msg.role === 'user' ? '#1a1a1d' : '#f8f8f8', color: msg.role === 'user' ? '#fff' : '#111', fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#ff5a1f', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>⚡</div>
                <div style={{ background: '#f8f8f8', padding: '12px 16px', borderRadius: '16px 16px 16px 4px' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[0, 1, 2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#aaa', animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }} />)}
                  </div>
                  <style>{`@keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }`}</style>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div style={{ padding: '0 24px 16px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {suggestions.slice(0, 3).map(s => (
              <button key={s} onClick={() => sendMessage(s)} style={{ padding: '6px 14px', borderRadius: 20, border: '1px solid #e0e0e0', background: '#fff', fontSize: 12, fontWeight: 600, color: '#555', cursor: 'pointer' }}>{s}</button>
            ))}
          </div>
          <div style={{ padding: '0 20px 20px', display: 'flex', gap: 10 }}>
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()} placeholder="Ask PowerAI anything..."
              style={{ flex: 1, padding: '12px 16px', borderRadius: 12, border: '1px solid #e0e0e0', fontSize: 14, outline: 'none' }} />
            <button onClick={() => sendMessage()} disabled={!input.trim() || loading} style={{ padding: '12px 20px', borderRadius: 12, border: 'none',
              background: !input.trim() || loading ? '#e0e0e0' : '#ff5a1f', color: !input.trim() || loading ? '#aaa' : '#fff', fontWeight: 700, fontSize: 14, cursor: !input.trim() || loading ? 'not-allowed' : 'pointer' }}>Send</button>
          </div>
        </div>
      )}

      {activeTab === 'report' && (
        <div style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Report Faulty Equipment</h2>
          <p style={{ color: '#7a7a82', fontSize: 14, marginBottom: 20 }}>Let the gym supervisors know about any broken or unsafe equipment. We'll fix it as soon as possible.</p>

          {reportSent && (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 20 }}>
              <p style={{ margin: 0, color: '#16a34a', fontWeight: 600, fontSize: 14 }}>✓ Report submitted. Our team will look into it shortly.</p>
            </div>
          )}

          <form onSubmit={submitReport}>
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Equipment Name <span style={{ color: '#dc2626' }}>*</span></label>
              <input value={reportForm.equipment} onChange={e => setReportForm({ ...reportForm, equipment: e.target.value })} placeholder="e.g. Treadmill #3, Bench Press Station, Rowing Machine" required style={inputStyle} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Location in Gym</label>
              <input value={reportForm.location} onChange={e => setReportForm({ ...reportForm, location: e.target.value })} placeholder="e.g. Cardio area, Free weights section, Ground floor" style={inputStyle} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Describe the Issue <span style={{ color: '#dc2626' }}>*</span></label>
              <textarea value={reportForm.issue} onChange={e => setReportForm({ ...reportForm, issue: e.target.value })} placeholder="e.g. Belt is slipping, seat is broken, machine making unusual noise..." required rows={4} style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Add photos of the problem (optional)</label>
              <ImageUploader urls={reportImages} setUrls={setReportImages} folder="equipment" />
            </div>
            <button type="submit" disabled={sendingReport} style={{ padding: '12px 28px', borderRadius: 12, border: 'none',
              background: sendingReport ? '#e0e0e0' : '#ff5a1f', color: sendingReport ? '#aaa' : '#fff', fontWeight: 700, fontSize: 14, cursor: sendingReport ? 'not-allowed' : 'pointer' }}>
              {sendingReport ? 'Sending...' : '🔧 Submit Report'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'contacts' && (
        <div>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>Gym Team Contacts</h2>
            <p style={{ color: '#7a7a82', fontSize: 14 }}>Reach out directly to our supervisors and support staff.</p>
          </div>
          {contacts.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: 16, padding: '48px 32px', textAlign: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
              <p style={{ fontSize: 32, marginBottom: 12 }}>📞</p>
              <p style={{ color: '#7a7a82', fontSize: 15 }}>No contact information available yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {contacts.map(c => (
                <div key={c.id} style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
                    <div style={{ width: 46, height: 46, borderRadius: '50%', background: '#fff1ea', color: '#ff5a1f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
                      {c.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>{c.name}</p>
                      <p style={{ margin: 0, fontSize: 13, color: '#888' }}>{c.role}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {c.email && <a href={`mailto:${c.email}`} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: '#ff5a1f', textDecoration: 'none' }}><span style={{ fontSize: 16 }}>📧</span> {c.email}</a>}
                    {c.phone && <a href={`tel:${c.phone}`} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: '#111', textDecoration: 'none' }}><span style={{ fontSize: 16 }}>📞</span> {c.phone}</a>}
                    {c.available_hours && <p style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: '#888', margin: 0 }}><span style={{ fontSize: 16 }}>🕐</span> {c.available_hours}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const labelStyle = { fontSize: 12, color: '#7a7a82', fontWeight: 600, display: 'block', marginBottom: 6 }
const inputStyle = { width: '100%', padding: '11px 14px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }