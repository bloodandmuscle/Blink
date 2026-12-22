import React, { useState, useEffect, useRef } from 'react'
import { supabase } from './supabaseClient'
import { Send, ArrowLeft, MessageSquare } from 'lucide-react'

export default function ChatWindow({ session, activeConv, onBack }) {
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (!activeConv) return

    supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', activeConv.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setMessages(data)
      })

    const channel = supabase
      .channel(`messages:${activeConv.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeConv.id}`,
        },
        (payload) => setMessages((prev) => [...prev, payload.new])
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [activeConv])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || !activeConv) return
    const content = newMessage.trim()
    setNewMessage('')
    await supabase.from('messages').insert([
      {
        conversation_id: activeConv.id,
        sender_id: session.user.id,
        content,
      },
    ])
  }

  if (!activeConv) {
    return (
      <div className="hidden md:flex flex-1 flex-col items-center justify-center bg-[#efeae2] text-gray-500 p-8 text-center">
        <div className="bg-white p-6 rounded-full shadow-sm mb-4 text-emerald-600">
          <MessageSquare size={48} />
        </div>
        <h3 className="text-xl font-semibold text-gray-700 mb-2">Blink Web & Mobil</h3>
        <p className="text-sm max-w-sm">
          Sol taraftan bir sohbet seç veya yeni bir kullanıcı adı aratarak anlık mesajlaşmaya başla.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col bg-[#efeae2]">
      <div className="bg-white p-3.5 border-b border-gray-200 flex items-center gap-3 shadow-sm">
        <button onClick={onBack} className="md:hidden p-2 -ml-1 text-gray-600 hover:bg-gray-100 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold uppercase">
          {activeConv.otherUser.username[0]}
        </div>
        <div>
          <div className="font-semibold text-gray-800">@{activeConv.otherUser.username}</div>
          <div className="text-xs text-emerald-600">Blink Anlık Sohbet</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => {
          const isMine = msg.sender_id === session.user.id
          const time = new Date(msg.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
          return (
            <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] md:max-w-[60%] px-4 py-2 rounded-2xl shadow-sm ${isMine ? 'bg-emerald-600 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none'}`}>
                <p className="text-sm break-words">{msg.content}</p>
                <span className={`block text-[10px] mt-1 text-right ${isMine ? 'text-emerald-100' : 'text-gray-400'}`}>
                  {time}
                </span>
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={sendMessage} className="p-3 bg-white border-t border-gray-200 flex gap-2">
        <input
          type="text"
          placeholder="Bir mesaj yazın..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          className="flex-1 px-4 py-2.5 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-full transition shadow-sm">
          <Send size={18} />
        </button>
      </form>
    </div>
  )
}
