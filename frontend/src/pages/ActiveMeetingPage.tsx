import { useState, useEffect, useRef } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useSecureChat, MeetingMetadata, Message, Participant, ParticipantStatus } from '../hooks/useSecureChat';
import { decryptMessage } from '../utils/chatEncryption';
import toast from 'react-hot-toast';

type Page = 'home' | 'schedule' | 'lobby' | 'meeting';

interface ActiveMeetingPageProps {
  meetingId: bigint;
  onNavigate: (page: Page, meetingId?: bigint) => void;
}

export function ActiveMeetingPage({ meetingId, onNavigate }: ActiveMeetingPageProps) {
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const {
    getMeeting,
    getParticipants,
    getParticipant,
    sendMessage,
    leaveMeeting,
    endMeeting,
    addCoHost,
    getMessages,
    requestMessageAccess,
    getEncryptedMessage,
    isLoading
  } = useSecureChat();

  const [meeting, setMeeting] = useState<MeetingMetadata | null>(null);
  const [participants, setParticipants] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [isCoHost, setIsCoHost] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showEndMeetingModal, setShowEndMeetingModal] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [decryptedMessageIds, setDecryptedMessageIds] = useState<Set<string>>(new Set());
  const [progressModal, setProgressModal] = useState<{
    show: boolean;
    title: string;
    steps: Array<{ label: string; status: 'pending' | 'loading' | 'complete' | 'error' }>;
    currentStep: number;
    progress: number;
  }>({
    show: false,
    title: '',
    steps: [],
    currentStep: 0,
    progress: 0
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadMeetingData();
    const interval = setInterval(loadMeetingData, 3000); // Refresh every 3 seconds
    return () => clearInterval(interval);
  }, [meetingId, address]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMeetingData = async () => {
    try {
      const meetingData = await getMeeting(meetingId);
      if (meetingData) {
        setMeeting(meetingData);
        setIsHost(meetingData.host.toLowerCase() === address?.toLowerCase());

        const participantList = await getParticipants(meetingId);
        setParticipants(participantList);

        if (address) {
          const myInfo = await getParticipant(meetingId, address);
          if (myInfo) {
            setIsCoHost(myInfo.isCoHost);
            
            // Only load messages if user is an approved participant
            if (myInfo.status === ParticipantStatus.Approved) {
              const fetchedMessages = await getMessages(meetingId, 0, 50);
              
              // Preserve decrypted content when refreshing
              setMessages(prevMessages => {
                return fetchedMessages.map(newMsg => {
                  const existingMsg = prevMessages.find(m => m.id === newMsg.id);
                  // Keep the decrypted content if it exists
                  if (existingMsg && existingMsg.content) {
                    return { ...newMsg, content: existingMsg.content };
                  }
                  return newMsg;
                });
              });
            }
          }
        }
      }
    } catch (error) {
      console.error('Error loading meeting data:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !address || !walletClient) return;

    const steps = [
      { label: 'Preparing message data', status: 'pending' as const },
      { label: 'Encrypting with Zama FHE', status: 'pending' as const },
      { label: 'Submitting to blockchain', status: 'pending' as const },
      { label: 'Confirming transaction', status: 'pending' as const }
    ];

    setProgressModal({
      show: true,
      title: 'Encrypting Message',
      steps: steps,
      currentStep: 0,
      progress: 0
    });

    try {
      // Step 1: Preparing
      setProgressModal(prev => ({
        ...prev,
        currentStep: 0,
        progress: 25,
        steps: prev.steps.map((s, i) => i === 0 ? { ...s, status: 'loading' } : s)
      }));
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setProgressModal(prev => ({
        ...prev,
        steps: prev.steps.map((s, i) => i === 0 ? { ...s, status: 'complete' } : s)
      }));

      // Step 2: Encrypting
      setProgressModal(prev => ({
        ...prev,
        currentStep: 1,
        progress: 50,
        steps: prev.steps.map((s, i) => i === 1 ? { ...s, status: 'loading' } : s)
      }));
      
      const success = await sendMessage(meetingId, newMessage);
      
      if (!success) throw new Error('Failed to send message');
      
      setProgressModal(prev => ({
        ...prev,
        steps: prev.steps.map((s, i) => i === 1 ? { ...s, status: 'complete' } : s)
      }));

      // Step 3: Submitting
      setProgressModal(prev => ({
        ...prev,
        currentStep: 2,
        progress: 75,
        steps: prev.steps.map((s, i) => i === 2 ? { ...s, status: 'loading' } : s)
      }));
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setProgressModal(prev => ({
        ...prev,
        steps: prev.steps.map((s, i) => i === 2 ? { ...s, status: 'complete' } : s)
      }));

      // Step 4: Confirming
      setProgressModal(prev => ({
        ...prev,
        currentStep: 3,
        progress: 100,
        steps: prev.steps.map((s, i) => i === 3 ? { ...s, status: 'complete' } : s)
      }));

      setNewMessage('');
      await loadMeetingData();
      
      setTimeout(() => {
        setProgressModal(prev => ({ ...prev, show: false }));
        toast.success('✅ Message sent successfully!');
      }, 1000);
      
    } catch (error) {
      console.error('Error sending message:', error);
      setProgressModal(prev => ({
        ...prev,
        steps: prev.steps.map((s, i) => 
          i === prev.currentStep ? { ...s, status: 'error' } : s
        )
      }));
      setTimeout(() => {
        setProgressModal(prev => ({ ...prev, show: false }));
        toast.error('❌ Failed to send message');
      }, 2000);
    }
  };

  const handleDecryptMessage = async (messageId: bigint) => {
    if (!address || !walletClient) {
      toast.error('❌ Please connect your wallet');
      return;
    }

    const steps = [
      { label: 'Requesting FHE access permission', status: 'pending' as const },
      { label: 'Fetching encrypted data from blockchain', status: 'pending' as const },
      { label: 'Decrypting with Zama FHE', status: 'pending' as const }
    ];

    setProgressModal({
      show: true,
      title: 'Decrypting Message',
      steps: steps,
      currentStep: 0,
      progress: 0
    });

    try {
      // Step 1: Request access
      setProgressModal(prev => ({
        ...prev,
        currentStep: 0,
        progress: 33,
        steps: prev.steps.map((s, i) => i === 0 ? { ...s, status: 'loading' } : s)
      }));
      
      const accessGranted = await requestMessageAccess(meetingId, messageId);
      if (!accessGranted) {
        throw new Error('Failed to request message access');
      }
      
      setProgressModal(prev => ({
        ...prev,
        steps: prev.steps.map((s, i) => i === 0 ? { ...s, status: 'complete' } : s)
      }));
      
      // Step 2: Fetch encrypted data
      setProgressModal(prev => ({
        ...prev,
        currentStep: 1,
        progress: 66,
        steps: prev.steps.map((s, i) => i === 1 ? { ...s, status: 'loading' } : s)
      }));
      
      const encryptedHandle = await getEncryptedMessage(meetingId, messageId);
      
      if (!encryptedHandle) {
        throw new Error('Failed to retrieve encrypted message');
      }
      
      setProgressModal(prev => ({
        ...prev,
        steps: prev.steps.map((s, i) => i === 1 ? { ...s, status: 'complete' } : s)
      }));
      
      // Step 3: Decrypt using FHE
      setProgressModal(prev => ({
        ...prev,
        currentStep: 2,
        progress: 90,
        steps: prev.steps.map((s, i) => i === 2 ? { ...s, status: 'loading' } : s)
      }));
      
      const CONTRACT_ADDRESS = import.meta.env.VITE_SECURECHAT_CONTRACT_ADDRESS;
      const decryptedContent = await decryptMessage(
        CONTRACT_ADDRESS,
        encryptedHandle,
        address,
        walletClient
      );
      
      setProgressModal(prev => ({
        ...prev,
        progress: 100,
        steps: prev.steps.map((s, i) => i === 2 ? { ...s, status: 'complete' } : s)
      }));
      
      // Update the message in the local state
      setMessages(prevMessages =>
        prevMessages.map(msg =>
          msg.id === messageId ? { ...msg, content: decryptedContent } : msg
        )
      );
      
      setTimeout(() => {
        setProgressModal(prev => ({ ...prev, show: false }));
        toast.success('✅ Message decrypted successfully!');
      }, 1000);
      
    } catch (error: any) {
      console.error('Error decrypting message:', error);
      setProgressModal(prev => ({
        ...prev,
        steps: prev.steps.map((s, i) => 
          i === prev.currentStep ? { ...s, status: 'error' } : s
        )
      }));
      setTimeout(() => {
        setProgressModal(prev => ({ ...prev, show: false }));
        toast.error(`❌ ${error.message || 'Failed to decrypt message'}`);
      }, 2000);
    }
  };

  const handleDecryptAll = async () => {
    if (!address || !walletClient) {
      toast.error('❌ Please connect your wallet');
      return;
    }

    const encryptedMessages = messages.filter(msg => !msg.content);
    if (encryptedMessages.length === 0) {
      toast.success('✅ All messages already decrypted!');
      return;
    }

    try {
      const total = encryptedMessages.length;
      toast.loading(`🔐 Starting bulk decryption for ${total} message${total > 1 ? 's' : ''}...`, { id: 'decrypt-all', duration: Infinity });
      
      const CONTRACT_ADDRESS = import.meta.env.VITE_SECURECHAT_CONTRACT_ADDRESS;
      let successCount = 0;
      
      for (let i = 0; i < encryptedMessages.length; i++) {
        const msg = encryptedMessages[i];
        try {
          // Step 1: Request access
          toast.loading(`🔑 [${i + 1}/${total}] Requesting FHE access...`, { id: 'decrypt-all', duration: Infinity });
          const accessGranted = await requestMessageAccess(meetingId, msg.id);
          if (!accessGranted) continue;
          
          // Step 2: Fetch encrypted data
          toast.loading(`📦 [${i + 1}/${total}] Fetching encrypted data...`, { id: 'decrypt-all', duration: Infinity });
          const encryptedHandle = await getEncryptedMessage(meetingId, msg.id);
          
          if (encryptedHandle) {
            // Step 3: Decrypt
            toast.loading(`🔓 [${i + 1}/${total}] Decrypting with Zama FHE...`, { id: 'decrypt-all', duration: Infinity });
            const decryptedContent = await decryptMessage(
              CONTRACT_ADDRESS,
              encryptedHandle,
              address,
              walletClient
            );
            
            // Update message immediately
            setMessages(prevMessages =>
              prevMessages.map(m =>
                m.id === msg.id ? { ...m, content: decryptedContent } : m
              )
            );
            successCount++;
          }
        } catch (error) {
          console.error(`Failed to decrypt message ${msg.id}:`, error);
        }
      }
      
      toast.success(`✅ Successfully decrypted ${successCount} of ${total} message${total > 1 ? 's' : ''}!`, { id: 'decrypt-all' });
    } catch (error: any) {
      console.error('Error decrypting messages:', error);
      toast.error('❌ Failed to decrypt some messages', { id: 'decrypt-all' });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleLeave = () => {
    setShowLeaveModal(true);
  };

  const confirmLeave = async () => {
    setShowLeaveModal(false);
    if (isHost) {
      await handleEndMeeting();
    } else {
      await leaveMeeting(meetingId);
      onNavigate('home');
    }
  };

  const handleEndMeeting = () => {
    setShowEndMeetingModal(true);
  };

  const confirmEndMeeting = async () => {
    setShowEndMeetingModal(false);
    await endMeeting(meetingId);
    onNavigate('home');
  };

  const handleAddCoHost = async (participant: string) => {
    const success = await addCoHost(meetingId, participant);
    if (success) {
      await loadMeetingData();
      setShowSettings(false);
    }
  };

  const shortenAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const formatTime = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const filteredMessages = messages.filter(msg =>
    msg.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    msg.sender.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!meeting) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading meeting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white px-3 sm:px-6 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
          <button
            onClick={() => onNavigate('lobby', meetingId)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
            title="Back to lobby"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 sm:w-6 sm:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="font-semibold text-sm sm:text-base text-gray-900 truncate">{meeting.title}</h1>
              <p className="text-xs text-gray-600 hidden sm:block">ID: {meetingId.toString()}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-1 sm:space-x-2">
          <button
            onClick={() => setShowGuide(true)}
            className="p-2 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors border border-blue-200"
            title="Help & Guide"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>

          <button
            onClick={() => setShowParticipants(!showParticipants)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Toggle participants"
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </button>

          {(isHost || isCoHost) && (
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors hidden sm:block"
              title="Settings"
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          )}

          <button
            onClick={handleLeave}
            className="px-2 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs sm:text-sm font-medium transition-colors"
          >
            <span className="hidden sm:inline">{isHost ? 'End Meeting' : 'Leave'}</span>
            <span className="sm:hidden">✕</span>
          </button>

          <div className="hidden sm:block">
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Search Bar and Decrypt All */}
          <div className="px-3 sm:px-6 py-3 border-b border-gray-200 flex items-center space-x-2 sm:space-x-3">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 sm:pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <svg className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-2 sm:left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            {messages.some(msg => !msg.content) && (
              <button
                onClick={handleDecryptAll}
                className="px-2 sm:px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs sm:text-sm font-medium transition-colors flex items-center space-x-1 sm:space-x-2 flex-shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
                <span className="hidden sm:inline">Decrypt All</span>
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4">
            <div className="max-w-3xl mx-auto space-y-3 sm:space-y-4">
              {filteredMessages.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  {searchQuery ? 'No messages found' : 'No messages yet. Start the conversation!'}
                </div>
              ) : (
                filteredMessages.map((message, index) => (
                  <div
                    key={`${message.id.toString()}-${message.sender}-${message.timestamp.toString()}-${index}`}
                    className={`flex ${message.sender.toLowerCase() === address?.toLowerCase() ? 'justify-end' : 'justify-start'}`}
                  >
                  <div
                    className={`max-w-[85%] sm:max-w-[70%] rounded-lg px-3 sm:px-4 py-2 ${
                      message.sender.toLowerCase() === address?.toLowerCase()
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    {message.sender.toLowerCase() !== address?.toLowerCase() && (
                      <p className="text-xs font-medium mb-1 opacity-70">
                        {message.sender.slice(0, 6)}...{message.sender.slice(-4)}
                      </p>
                    )}
                    {message.content ? (
                      <p className="text-sm break-words">{message.content}</p>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                        <span className="text-xs sm:text-sm italic">Encrypted</span>
                        <button
                          onClick={() => handleDecryptMessage(message.id)}
                          className="ml-2 text-xs underline hover:no-underline"
                        >
                          Decrypt
                        </button>
                      </div>
                    )}
                    <p className="text-xs mt-1 opacity-70">
                      {new Date(Number(message.timestamp) * 1000).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Message Input */}
          <div className="border-t border-gray-200 px-3 sm:px-6 py-3 sm:py-4">
            <div className="flex space-x-2 sm:space-x-3 max-w-4xl mx-auto">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message..."
                className="flex-1 px-3 sm:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || isLoading}
                className="px-4 sm:px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
              >
                <span className="hidden sm:inline">Send</span>
                <svg className="w-5 h-5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Participants Sidebar */}
        {showParticipants && (
          <div className="absolute sm:relative inset-0 sm:inset-auto w-full sm:w-80 border-l border-gray-200 bg-white sm:bg-gray-50 flex flex-col z-10">
            <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Participants ({participants.length})</h2>
              <button
                onClick={() => setShowParticipants(false)}
                className="sm:hidden p-2 hover:bg-gray-100 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
              {participants.map((participant) => (
                <div
                  key={participant}
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {shortenAddress(participant)}
                      </p>
                      {participant.toLowerCase() === meeting.host.toLowerCase() && (
                        <span className="text-xs text-blue-600">Host</span>
                      )}
                      {participant.toLowerCase() === address?.toLowerCase() && (
                        <span className="text-xs text-gray-600">You</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Settings Panel */}
        {showSettings && (
          <div className="absolute right-0 top-16 w-80 bg-white border border-gray-200 rounded-lg shadow-lg m-4 p-6 z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Meeting Settings</h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {isHost && (
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Add Co-Host</h4>
                  <div className="space-y-2">
                    {participants
                      .filter(p => p.toLowerCase() !== meeting.host.toLowerCase())
                      .map((participant) => (
                        <button
                          key={participant}
                          onClick={() => handleAddCoHost(participant)}
                          className="w-full text-left px-3 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-sm transition-colors"
                        >
                          {shortenAddress(participant)}
                        </button>
                      ))}
                  </div>
                </div>

                <button
                  onClick={handleEndMeeting}
                  className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                >
                  End Meeting for All
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Leave Meeting Modal */}
      {showLeaveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8">
            <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              {isHost ? 'End Meeting?' : 'Leave Meeting?'}
            </h3>
            <p className="text-gray-600 text-center mb-6">
              {isHost 
                ? 'As the host, leaving will end the meeting for everyone. Continue?' 
                : 'Are you sure you want to leave this meeting?'}
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowLeaveModal(false)}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmLeave}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
              >
                {isHost ? 'End Meeting' : 'Leave'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End Meeting Modal (from settings) */}
      {showEndMeetingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-8">
            <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              End Meeting for All?
            </h3>
            <p className="text-gray-600 text-center mb-6">
              This will end the meeting for all participants. This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowEndMeetingModal(false)}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmEndMeeting}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
              >
                End Meeting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help & Guide Modal */}
      {showGuide && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full my-8">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold text-white">User Guide</h2>
                </div>
                <button
                  onClick={() => setShowGuide(false)}
                  className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                >
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
              {/* Sending Messages */}
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Sending Messages</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Type your message in the input field at the bottom and click <strong>Send</strong> or press <strong>Enter</strong>. All messages are automatically encrypted using Zama's FHE technology before being stored on the blockchain.
                </p>
              </div>

              {/* Decrypting Messages */}
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Decrypting Messages</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed mb-2">
                  Messages appear as "Encrypted" until you decrypt them. Click <strong>Decrypt</strong> on individual messages or use <strong>Decrypt All</strong> to decrypt all messages at once.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-xs text-blue-800">
                    <strong>Note:</strong> Each decryption requires a blockchain transaction to request access permissions.
                  </p>
                </div>
              </div>

              {/* Participants */}
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Viewing Participants</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Click the <strong>participants icon</strong> in the header to view all meeting participants. The sidebar shows who's in the meeting, including the host and any co-hosts.
                </p>
              </div>

              {/* Host Controls */}
              {(isHost || isCoHost) && (
                <div>
                  <div className="flex items-center space-x-2 mb-3">
                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Host Controls</h3>
                  </div>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    As a host/co-host, you can access the <strong>settings panel</strong> to add co-hosts or end the meeting for all participants. Click the settings icon to access these controls.
                  </p>
                </div>
              )}

              {/* Security */}
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Privacy & Security</h3>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Privia uses <strong>Zama's Fully Homomorphic Encryption (FHE)</strong> to keep your messages private. Messages remain encrypted on the blockchain and can only be decrypted by authorized participants with proper permissions.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 p-6">
              <button
                onClick={() => setShowGuide(false)}
                className="w-full px-4 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Progress Modal */}
      {progressModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            {/* Header */}
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">{progressModal.title}</h3>
                <p className="text-sm text-gray-500">Please wait...</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Progress</span>
                <span className="text-sm font-bold text-blue-600">{progressModal.progress}%</span>
              </div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-500 ease-out"
                  style={{ width: `${progressModal.progress}%` }}
                ></div>
              </div>
            </div>

            {/* Steps */}
            <div className="space-y-3">
              {progressModal.steps.map((step, index) => (
                <div key={index} className="flex items-start space-x-3">
                  {/* Status Icon */}
                  <div className="flex-shrink-0 mt-0.5">
                    {step.status === 'complete' && (
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                    {step.status === 'loading' && (
                      <div className="w-6 h-6 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    {step.status === 'error' && (
                      <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </div>
                    )}
                    {step.status === 'pending' && (
                      <div className="w-6 h-6 bg-gray-300 rounded-full"></div>
                    )}
                  </div>

                  {/* Step Label */}
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${
                      step.status === 'complete' ? 'text-green-700' :
                      step.status === 'loading' ? 'text-blue-700' :
                      step.status === 'error' ? 'text-red-700' :
                      'text-gray-500'
                    }`}>
                      {step.label}
                    </p>
                    {step.status === 'loading' && (
                      <p className="text-xs text-gray-500 mt-1">Processing...</p>
                    )}
                    {step.status === 'complete' && (
                      <p className="text-xs text-green-600 mt-1">✓ Completed</p>
                    )}
                    {step.status === 'error' && (
                      <p className="text-xs text-red-600 mt-1">✗ Failed</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Info Box */}
            <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-800">
                <strong>🔐 Zama FHE:</strong> Your data is being encrypted/decrypted using Fully Homomorphic Encryption for maximum privacy.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
