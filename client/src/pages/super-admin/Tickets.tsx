import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, CheckCircle2, MessageSquare, AlertCircle, Clock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { superAdminApi, SupportTicket } from '../../api/superAdmin';

export const Tickets = () => {
  const { user: currentUser } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'Mở' | 'Đã đóng'>('Mở');
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadTickets = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await superAdminApi.getTickets();
      setTickets(data);
    } catch (err: any) {
      console.error(err);
      setError('Không thể tải danh sách yêu cầu hỗ trợ từ backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  useEffect(() => {
    // Scroll to bottom when messages change or ticket changes
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTicketId, tickets]);

  const activeTicket = tickets.find(t => (t.id || t._id) === activeTicketId) || null;

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeTicketId) return;

    try {
      await superAdminApi.replyTicket(activeTicketId, replyText.trim());
      setReplyText('');
      // Reload tickets to fetch new replies list
      const data = await superAdminApi.getTickets();
      setTickets(data);
    } catch (err: any) {
      alert(err.message || 'Gửi phản hồi thất bại.');
    }
  };

  const handleCloseTicket = async () => {
    if (!activeTicketId) return;
    if (!window.confirm('Bạn có chắc chắn muốn đóng yêu cầu hỗ trợ này không?')) return;

    try {
      await superAdminApi.updateTicketStatus(activeTicketId, 'completed');
      alert('Đã đóng ticket thành công!');
      // Reload tickets to update status
      const data = await superAdminApi.getTickets();
      setTickets(data);
    } catch (err: any) {
      alert(err.message || 'Đóng ticket thất bại.');
    }
  };

  const filteredTickets = tickets.filter(t => {
    // Map frontend activeTab to backend status:
    // Tab "Mở" -> 'pending' or 'in_progress'
    // Tab "Đã đóng" -> 'completed'
    const isClosedTab = activeTab === 'Đã đóng';
    const matchesTab = isClosedTab ? t.status === 'completed' : (t.status === 'pending' || t.status === 'in_progress');

    const restName = typeof t.restaurantId === 'object' && t.restaurantId ? t.restaurantId.name : 'Không xác định';
    const matchesSearch = restName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (t.id || t._id || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'high': return 'Khẩn cấp';
      case 'medium': return 'Trung bình';
      case 'low': return 'Thấp';
      default: return 'Trung bình';
    }
  };

  return (
    <div className="flex flex-col space-y-6 h-[calc(100vh-130px)]">
      <div className="flex flex-col">
        <h1 className="text-[28px] font-bold text-gray-900 tracking-tight leading-none mb-1">Hỗ trợ kỹ thuật</h1>
        <p className="text-[15px] text-gray-500 font-medium">Giải đáp thắc mắc và xử lý lỗi hệ thống cho các nhà hàng.</p>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
        
        {/* Left Side: Ticket List */}
        <div className="w-[380px] bg-white rounded-3xl border border-gray-100/50 shadow-sm flex flex-col overflow-hidden shrink-0">
          
          {/* Header Controls */}
          <div className="p-4 border-b border-gray-100 flex flex-col space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm ticket..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700 placeholder-gray-400"
              />
            </div>

            <div className="flex space-x-1 p-1 bg-gray-50 rounded-xl">
              {(['Mở', 'Đã đóng'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveTab(tab);
                    setActiveTicketId(null);
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === tab 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-400 hover:text-gray-700'
                  }`}
                >
                  {tab === 'Mở' ? 'Đang mở' : 'Đã đóng'}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket Items */}
          <div className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-2">
            {loading && tickets.length === 0 ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#6956e5]"></div>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="text-center py-12 text-gray-400 flex flex-col items-center">
                <MessageSquare className="h-8 w-8 text-gray-300 mb-2" />
                <span className="text-sm font-medium">Không tìm thấy yêu cầu nào</span>
              </div>
            ) : (
              filteredTickets.map(t => {
                const isActive = (t.id || t._id) === activeTicketId;
                const restName = typeof t.restaurantId === 'object' && t.restaurantId ? t.restaurantId.name : 'Không xác định';
                const createdDate = t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN') : 'N/A';
                
                return (
                  <div
                    key={t.id || t._id}
                    onClick={() => setActiveTicketId(t.id || t._id || null)}
                    className={`p-4 rounded-2xl cursor-pointer transition-all border ${
                      isActive 
                        ? 'bg-[#6956e5] border-transparent text-white shadow-md shadow-[#6956e5]/10' 
                        : 'bg-white border-gray-100 hover:bg-gray-50/50 text-gray-600'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1.5">
                       <span className={`text-[11px] font-bold ${isActive ? 'text-white/80' : 'text-gray-400'}`}>
                         {(t.id || t._id || '').substring(0, 8)}
                       </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                        t.priority === 'high' 
                          ? (isActive ? 'bg-white/20 text-white' : 'bg-red-50 text-red-500') 
                          : (isActive ? 'bg-white/10 text-white/90' : 'bg-gray-50 text-gray-500')
                      }`}>
                        {getPriorityText(t.priority)}
                      </span>
                    </div>

                    <h4 className={`text-[14px] font-bold leading-snug mb-1 truncate ${isActive ? 'text-white' : 'text-gray-900'}`}>
                      {t.title}
                    </h4>

                    <div className="flex justify-between items-center text-[12px] mt-2">
                      <span className={`font-semibold ${isActive ? 'text-white/90' : 'text-gray-700'}`}>
                        {restName}
                      </span>
                      <span className={`flex items-center text-[10px] ${isActive ? 'text-white/60' : 'text-gray-400'}`}>
                        <Clock className="w-3 h-3 mr-1" />
                        {createdDate}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Chat View */}
        <div className="flex-1 bg-white rounded-3xl border border-gray-100/50 shadow-sm flex flex-col overflow-hidden">
          {activeTicket ? (
            <>
              {/* Chat Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/30">
                {(() => {
                  const restName = typeof activeTicket.restaurantId === 'object' && activeTicket.restaurantId ? activeTicket.restaurantId.name : 'Không xác định';
                  return (
                    <div className="flex items-center space-x-3.5">
                      <div className="h-10 w-10 rounded-xl bg-purple-50 text-[#6956e5] flex items-center justify-center font-bold">
                        {restName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-[15px] font-bold text-gray-900 leading-tight">
                          {restName}
                        </h3>
                        <p className="text-[12px] text-gray-500 font-semibold truncate max-w-md mt-0.5">
                          Vấn đề: <span className="text-[#6956e5]">{activeTicket.title}</span>
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {activeTicket.status !== 'completed' && (
                  <button
                    onClick={handleCloseTicket}
                    className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Giải quyết xong (Đóng)</span>
                  </button>
                )}
              </div>

              {/* Chat Stream Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/20">
                
                {/* Description Banner */}
                <div className="p-4 bg-yellow-50/60 border border-yellow-100 rounded-2xl flex items-start space-x-3 mb-6">
                  <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-[13px] font-bold text-yellow-800">Nội dung chi tiết yêu cầu:</h5>
                    <p className="text-[13px] text-yellow-700/90 font-medium mt-1 leading-relaxed">
                      {activeTicket.description}
                    </p>
                  </div>
                </div>

                {/* Messages mapping */}
                {activeTicket.replies?.map((msg, index) => {
                  // Message sender check
                  const isAdmin = msg.senderId === currentUser?.id || 
                                  msg.senderName === 'Quản trị viên' || 
                                  msg.senderName === 'Super Admin';
                  const replyTime = msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
                  
                  return (
                    <div
                      key={index}
                      className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center space-x-1.5 mb-1">
                        <span className="text-[11px] font-bold text-gray-400">
                          {msg.senderName}
                        </span>
                        <span className="text-[10px] text-gray-300">•</span>
                        <span className="text-[10px] text-gray-400">
                          {replyTime}
                        </span>
                      </div>
                      
                      <div className={`px-4 py-2.5 rounded-2xl text-[14px] font-medium max-w-lg leading-relaxed shadow-sm ${
                        isAdmin
                          ? 'bg-[#6956e5] text-white rounded-tr-none'
                          : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
                      }`}>
                        {msg.message}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input Reply Form */}
              {activeTicket.status !== 'completed' ? (
                <form onSubmit={handleSendReply} className="p-4 border-t border-gray-100 flex items-center space-x-3">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Nhập nội dung phản hồi khách hàng..."
                    className="flex-1 px-4 py-3 bg-gray-50/70 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#6956e5] text-gray-700"
                  />
                  <button
                    type="submit"
                    className="p-3 bg-[#6956e5] hover:bg-[#5948c5] text-white rounded-xl shadow-sm transition-colors cursor-pointer"
                  >
                    <Send className="h-4.5 w-4.5" />
                  </button>
                </form>
              ) : (
                <div className="p-4 border-t border-gray-100 bg-gray-50/60 text-center text-xs font-bold text-gray-400">
                  Ticket này đã được giải quyết và đóng lại.
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12 text-gray-400">
              <div className="h-16 w-16 bg-[#eef1fa] text-[#6956e5] rounded-3xl flex items-center justify-center mb-4">
                <MessageSquare className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-1">Không có hội thoại nào được chọn</h3>
              <p className="text-[13px] text-gray-500 max-w-xs leading-relaxed">
                Vui lòng nhấp chọn một yêu cầu kỹ thuật bên danh sách trái để xem chi tiết & trả lời hỗ trợ.
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
