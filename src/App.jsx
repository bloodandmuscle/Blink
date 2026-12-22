import React, { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import Auth from './Auth'
import ChatWindow from './ChatWindow'
import { Search, LogOut, UserPlus } from 'lucide-react'

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [conversations, setConversations] = useState([])
  const [activeConv, setActiveConv] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else {
        setProfile(null)
        setConversations([])
        setActiveConv(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    if (data) setProfile(data)
  }

  const fetchConversations = async () => {
    if (!session) return
    const userId = session.user.id
    const { data } = await supabase
      .from('conversations')
      .select('id, created_at, user1:profiles!conversations_user1_id_fkey(id, username), user2:profiles!conversations_user2_id_fkey(id, username)')
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .order('created_at', { ascending: false })

    if (data) {
      setConversations(data.map((c) => ({
        id: c.id,
        otherUser: c.user1.id === userId ? c.user2 : c.user1
      })))
    }
  }

  useEffect(() => {
    if (!session) return
    fetchConversations()
    const channel = supabase
      .channel('public:conversations')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'conversations' }, fetchConversations)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [session])

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!searchQuery.trim() || !session) {
        setSearchResults([])
        return
      }
      const { data } = await supabase
        .from('profiles')
        .select('id, username')
        .ilike('username', `%${searchQuery.trim()}%`)
        .neq('id', session.user.id)
        .limit(10)
      if (data) setSearchResults(data)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, session])

  const startConversation = async (otherUser) => {
    setSearchQuery('')
    setSearchResults([])
    const existing = conversations.find((c) => c.otherUser.id === otherUser.id)
    if (existing) {
      setActiveConv(existing)
      return
    }
    const { data, error } = await supabase
      .from('conversations')
      .insert([{ user1_id: session.user.id, user2_id: otherUser.id }])
      .select()
      .single()

    if (data) {
      const newConv = { id: data.id, otherUser }
      setConversations([newConv, ...conversations])
      setActiveConv(newConv)
    } else if (error) {
      fetchConversations()
    }
  }

  if (!session) return <Auth />

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <div className={`w-full md:w-96 bg-white border-r border-gray-200 flex flex-col ${activeConv ? 'hidden md:flex' : 'flex'}`}>
        <div className="bg-emerald-600 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-800 flex items-center justify-center font-bold text-lg uppercase">
              {profile?.username?.[0] || '?'}
            </div>
            <div>
              <div className="font-semibold">@{profile?.username}</div>
              <div className="text-xs text-emerald-100">Çevrimiçi</div>
            </div>
          </div>
          <button onClick={() => supabase.auth.signOut()} title="Çıkış Yap" className="p-2 hover:bg-emerald-700 rounded-full transition">
            <LogOut size={20} />
          </button>
        </div>

        <div className="p-3 bg-gray-50 border-b border-gray-200 relative">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Kullanıcı ara ve sohbet başlat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
          {searchResults.length > 0 && (
            <div className="absolute left-3 right-3 top-14 bg-white border border-gray-200 rounded-xl shadow-lg z-20 overflow-hidden">
              <div className="text-xs font-semibold text-gray-400 px-3 py-2 bg-gray-50">Kullanıcılar</div>
              {searchResults.map((user) => (
                <button
                  key={user.id}
                  onClick={() => startConversation(user)}
                  className="w-full px-4 py-2.5 text-left hover:bg-emerald-50 flex items-center justify-between border-t border-gray-100"
                >
                  <span className="font-medium text-gray-700">@{user.username}</span>
                  <UserPlus size={16} className="text-emerald-600" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">
              Henüz hiç sohbetin yok. Yukarıdan bir kullanıcı adı aratarak ilk mesajını gönder!
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setActiveConv(conv)}
                className={`w-full p-4 flex items-center gap-3 hover:bg-gray-50 transition text-left ${activeConv?.id === conv.id ? 'bg-emerald-50' : ''}`}
              >
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg uppercase shrink-0">
                  {conv.otherUser.username[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-800 truncate">@{conv.otherUser.username}</div>
                  <div className="text-xs text-gray-500 truncate">Sohbeti açmak için dokun</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <ChatWindow session={session} activeConv={activeConv} onBack={() => setActiveConv(null)} />
    </div>
  )
}
