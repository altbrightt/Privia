import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useSecureChat, MeetingMetadata, MeetingStatus } from '../hooks/useSecureChat';
import toast from 'react-hot-toast';

type Page = 'home' | 'schedule' | 'lobby' | 'meeting';

interface ChatHomePageProps {
  onNavigate: (page: Page, meetingId?: bigint) => void;
}

export function ChatHomePage({ onNavigate }: ChatHomePageProps) {
  const { address, isConnected } = useAccount();
  const { createInstantMeeting, getUserMeetings, getMeeting, isLoading } = useSecureChat();
  const [joinMeetingId, setJoinMeetingId] = useState('');
  const [recentMeetings, setRecentMeetings] = useState<MeetingMetadata[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(false);

  useEffect(() => {
    if (address) {
      loadRecentMeetings();
    }
  }, [address]);

  const loadRecentMeetings = async () => {
    if (!address) return;
    
    setLoadingMeetings(true);
    try {
      const meetingIds = await getUserMeetings(address);
      const meetings: MeetingMetadata[] = [];
      
      // Load last 5 meetings
      for (let i = Math.max(0, meetingIds.length - 5); i < meetingIds.length; i++) {
        const meeting = await getMeeting(meetingIds[i]);
        if (meeting) {
          meetings.push(meeting);
        }
      }
      
      setRecentMeetings(meetings.reverse());
    } catch (error) {
      console.error('Error loading meetings:', error);
    } finally {
      setLoadingMeetings(false);
    }
  };

  const handleNewMeeting = async () => {
    const meetingId = await createInstantMeeting('Quick Meeting', 0, false);
    if (meetingId) {
      onNavigate('meeting', meetingId);
    }
  };

  const handleJoinMeeting = () => {
    if (!joinMeetingId.trim()) {
      toast.error('Please enter a meeting ID');
      return;
    }
    
    try {
      const meetingId = BigInt(joinMeetingId);
      console.log('Joining meeting with ID:', meetingId);
      if (meetingId === 0n) {
        toast.error('Meeting ID cannot be 0');
        return;
      }
      onNavigate('lobby', meetingId);
    } catch (error) {
      toast.error('Invalid meeting ID');
    }
  };

  const getStatusColor = (status: MeetingStatus) => {
    switch (status) {
      case MeetingStatus.Active:
        return 'bg-green-100 text-green-800';
      case MeetingStatus.Scheduled:
        return 'bg-blue-100 text-blue-800';
      case MeetingStatus.Ended:
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: MeetingStatus) => {
    switch (status) {
      case MeetingStatus.Active:
        return 'Active';
      case MeetingStatus.Scheduled:
        return 'Scheduled';
      case MeetingStatus.Ended:
        return 'Ended';
      default:
        return 'Unknown';
    }
  };

  const formatDate = (timestamp: bigint) => {
    if (timestamp === 0n) return 'Not started';
    return new Date(Number(timestamp) * 1000).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header - Glassmorphism Design */}
      <header className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 backdrop-blur-xl border-b border-white/20"></div>
        <div className="relative container mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo - Minimalist */}
            <div className="flex items-center space-x-3 group cursor-pointer">
              <div className="relative">
                {/* Animated rings */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 blur-md opacity-50 group-hover:opacity-75 transition-opacity"></div>
                <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 flex items-center justify-center shadow-xl">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
              </div>
              <div>
                <h1 className="font-black text-2xl tracking-tight">
                  <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Privia
                  </span>
                </h1>
              </div>
            </div>

            {/* Right Side - Compact */}
            <div className="flex items-center space-x-3">
              {isConnected && (
                <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-sm">
                  <div className="relative">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <div className="absolute inset-0 w-2 h-2 bg-emerald-500 rounded-full animate-ping"></div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-600">Live</span>
                </div>
              )}
              <div className="scale-90">
                <ConnectButton />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-50 via-white to-purple-50 border-b border-gray-100 relative overflow-hidden">
        {/* Floating Chat Bubbles */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Bubble 1 */}
          <div className="absolute top-20 left-10 animate-bounce" style={{ animationDuration: '3s', animationDelay: '0s' }}>
            <div className="bg-blue-500 rounded-2xl rounded-bl-none p-3 shadow-lg opacity-20">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
              </svg>
            </div>
          </div>
          
          {/* Bubble 2 */}
          <div className="absolute top-40 right-20 animate-bounce" style={{ animationDuration: '4s', animationDelay: '0.5s' }}>
            <div className="bg-purple-500 rounded-2xl rounded-br-none p-4 shadow-lg opacity-20">
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
              </svg>
            </div>
          </div>
          
          {/* Bubble 3 */}
          <div className="absolute bottom-32 left-1/4 animate-bounce" style={{ animationDuration: '3.5s', animationDelay: '1s' }}>
            <div className="bg-blue-400 rounded-2xl rounded-bl-none p-2 shadow-lg opacity-15">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
              </svg>
            </div>
          </div>
          
          {/* Bubble 4 */}
          <div className="absolute top-1/3 right-1/4 animate-bounce" style={{ animationDuration: '4.5s', animationDelay: '1.5s' }}>
            <div className="bg-purple-400 rounded-2xl rounded-br-none p-3 shadow-lg opacity-15">
              <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
              </svg>
            </div>
          </div>
          
          {/* Bubble 5 */}
          <div className="absolute bottom-20 right-10 animate-bounce" style={{ animationDuration: '3.8s', animationDelay: '0.8s' }}>
            <div className="bg-blue-300 rounded-2xl rounded-bl-none p-2 shadow-lg opacity-20">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
              </svg>
            </div>
          </div>
          
          {/* Bubble 6 - Hidden on mobile */}
          <div className="hidden md:block absolute top-1/2 left-1/3 animate-bounce" style={{ animationDuration: '4.2s', animationDelay: '0.3s' }}>
            <div className="bg-purple-300 rounded-2xl rounded-br-none p-3 shadow-lg opacity-15">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
              </svg>
            </div>
          </div>
        </div>
        
        <div className="container mx-auto px-4 sm:px-6 py-12 sm:py-20 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            {/* Main Heading */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold leading-tight mb-6">
              <span className="text-gray-900">Secure Meetings, </span>
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Encrypted using Zama's FHE</span>
            </h1>

            {/* Subheading */}
            <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
              Experience truly private meetings and conversations with end-to-end encryption powered by Zama's Fully Homomorphic Encryption (FHE). Your messages stay encrypted, even on the blockchain.
            </p>

            {/* Feature Pills */}
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              <div className="flex items-center space-x-2 px-4 py-2 bg-white rounded-full shadow-sm border border-gray-200">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">End-to-End Encrypted</span>
              </div>
              <div className="flex items-center space-x-2 px-4 py-2 bg-white rounded-full shadow-sm border border-gray-200">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Instant Meetings</span>
              </div>
              <div className="flex items-center space-x-2 px-4 py-2 bg-white rounded-full shadow-sm border border-gray-200">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Blockchain Powered</span>
              </div>
              <div className="flex items-center space-x-2 px-4 py-2 bg-white rounded-full shadow-sm border border-gray-200">
                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Powered by Zama</span>
              </div>
            </div>

            {/* CTA */}
            {!isConnected && (
              <div className="inline-block">
                <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-blue-100 hover:border-blue-200 transition-all">
                  <div className="flex flex-col items-center space-y-4">
                    <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center">
                      <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold text-gray-900 mb-1">Connect Your Wallet</p>
                      <p className="text-sm text-gray-600">Get started with secure, encrypted meetings by connecting your wallet</p>
                    </div>
                    <div className="[&_button]:!bg-blue-600 [&_button]:!hover:bg-blue-700 [&_button]:!px-8 [&_button]:!py-3 [&_button]:!rounded-xl [&_button]:!font-semibold [&_button]:!text-base [&_button]:!shadow-lg [&_button]:!shadow-blue-500/30 [&_button]:!transition-all [&_button]:!border-0">
                      <ConnectButton />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {isConnected && (
          <div className="max-w-5xl mx-auto">
            {/* Action Cards */}
            <div className="grid sm:grid-cols-2 gap-4 sm:gap-6 mb-8 sm:mb-12">
              {/* New Meeting Card */}
              <div className="bg-white border border-gray-200 rounded-xl sm:rounded-2xl p-6 sm:p-8 hover:shadow-lg transition-shadow">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">New Meeting</h3>
                <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">Start an instant encrypted meeting</p>
                <button
                  onClick={handleNewMeeting}
                  disabled={isLoading}
                  className="w-full px-4 sm:px-6 py-2.5 sm:py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm sm:text-base font-medium transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Creating...' : 'Start Meeting'}
                </button>
              </div>

              {/* Join Meeting Card */}
              <div className="bg-white border border-gray-200 rounded-xl sm:rounded-2xl p-6 sm:p-8 hover:shadow-lg transition-shadow">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2">Join Meeting</h3>
                <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">Enter a meeting ID to join</p>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Enter meeting ID"
                    value={joinMeetingId}
                    onChange={(e) => setJoinMeetingId(e.target.value)}
                    className="flex-1 px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleJoinMeeting}
                    className="px-4 sm:px-6 py-2.5 sm:py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm sm:text-base font-medium transition-colors flex-shrink-0"
                  >
                    Join
                  </button>
                </div>
              </div>
            </div>

            {/* Schedule Meeting Button */}
            <div className="text-center mb-8 sm:mb-12">
              <button
                onClick={() => onNavigate('schedule')}
                className="inline-flex items-center px-4 sm:px-6 py-2.5 sm:py-3 border border-gray-300 rounded-lg text-sm sm:text-base text-gray-700 hover:bg-gray-50 font-medium transition-colors"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Schedule a Meeting
              </button>
            </div>

            {/* Recent Meetings */}
            {recentMeetings.length > 0 && (
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-4 sm:mb-6">Recent Meetings</h2>
                <div className="space-y-3">
                  {loadingMeetings ? (
                    <div className="text-center py-8 text-gray-500">Loading meetings...</div>
                  ) : (
                    recentMeetings.map((meeting) => (
                      <div
                        key={meeting.id.toString()}
                        onClick={() => onNavigate('lobby', meeting.id)}
                        className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 hover:shadow-md transition-shadow cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">{meeting.title}</h3>
                              <span className={`px-2 sm:px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(meeting.status)} flex-shrink-0`}>
                                {getStatusText(meeting.status)}
                              </span>
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                              <span className="flex items-center">
                                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {formatDate(meeting.startedAt)}
                              </span>
                              <span className="flex items-center">
                                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                {meeting.participantCount.toString()} participants
                              </span>
                              <span className="flex items-center">
                                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                {meeting.messageCount.toString()} messages
                              </span>
                            </div>
                          </div>
                          <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
            {/* Brand */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <span className="font-semibold text-gray-900">Privia</span>
            </div>

            {/* Creator Info */}
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <span>Created by</span>
              <a
                href="https://x.com/altbright_"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>@altbright_</span>
              </a>
            </div>

            {/* Tech Stack */}
            <div className="flex items-center space-x-2 text-xs text-gray-500">
              <span>Powered by</span>
              <span className="px-2 py-1 bg-purple-50 text-purple-700 rounded-md font-medium">Zama FHE</span>
            </div>
          </div>

          {/* Copyright */}
          <div className="mt-6 pt-6 border-t border-gray-100 text-center text-xs text-gray-500">
            © {new Date().getFullYear()} Privia. All rights reserved. Built with privacy in mind.
          </div>
        </div>
      </footer>
    </div>
  );
}
