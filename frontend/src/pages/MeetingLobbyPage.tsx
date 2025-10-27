import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useSecureChat, MeetingMetadata, MeetingStatus, ParticipantStatus, Participant } from '../hooks/useSecureChat';
import toast from 'react-hot-toast';

type Page = 'home' | 'schedule' | 'lobby' | 'meeting';

interface MeetingLobbyPageProps {
  meetingId: bigint;
  onNavigate: (page: Page, meetingId?: bigint) => void;
}

export function MeetingLobbyPage({ meetingId, onNavigate }: MeetingLobbyPageProps) {
  const { address } = useAccount();
  const {
    getMeeting,
    getParticipants,
    getPendingRequests,
    getParticipant,
    joinMeeting,
    startMeeting,
    approveParticipant,
    rejectParticipant,
    isLoading
  } = useSecureChat();

  const [meeting, setMeeting] = useState<MeetingMetadata | null>(null);
  const [participants, setParticipants] = useState<string[]>([]);
  const [pendingRequests, setPendingRequests] = useState<string[]>([]);
  const [myStatus, setMyStatus] = useState<ParticipantStatus | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [isCoHost, setIsCoHost] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Validate meeting ID before rendering
  if (!meetingId || meetingId === 0n) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Invalid meeting ID</p>
          <button
            onClick={() => onNavigate('home')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  useEffect(() => {
    loadMeetingData();
    const interval = setInterval(loadMeetingData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, [meetingId, address]);

  const loadMeetingData = async () => {
    setRefreshing(true);
    try {
      // Validate meeting ID
      if (!meetingId || meetingId === 0n) {
        console.error('Invalid meeting ID:', meetingId);
        return;
      }
      
      const meetingData = await getMeeting(meetingId);
      console.log('📊 Meeting data:', meetingData);
      
      if (meetingData) {
        setMeeting(meetingData);
        setIsHost(meetingData.host.toLowerCase() === address?.toLowerCase());

        const participantList = await getParticipants(meetingId);
        setParticipants(participantList);

        if (address) {
          const myInfo = await getParticipant(meetingId, address);
          console.log('👤 My participant info:', myInfo);
          console.log('📍 My status:', myInfo?.status, 'isHost:', meetingData.host.toLowerCase() === address?.toLowerCase());
          
          const currentIsHost = meetingData.host.toLowerCase() === address?.toLowerCase();
          const currentIsCoHost = myInfo?.isCoHost || false;
          
          if (myInfo) {
            setMyStatus(myInfo.status);
            setIsCoHost(currentIsCoHost);
          } else {
            setMyStatus(null);
          }
          
          // Fetch pending requests if user is host or co-host
          if (currentIsHost || currentIsCoHost) {
            const pending = await getPendingRequests(meetingId);
            setPendingRequests(pending);
          }
        }
      }
    } catch (error) {
      console.error('Error loading meeting data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleJoin = async () => {
    console.log('🚀 Attempting to join meeting:', meetingId.toString());
    const success = await joinMeeting(meetingId);
    console.log('✅ Join result:', success);
    if (success) {
      await loadMeetingData();
    }
  };

  const handleStart = async () => {
    const success = await startMeeting(meetingId);
    if (success) {
      await loadMeetingData();
      onNavigate('meeting', meetingId);
    }
  };

  const handleEnterMeeting = () => {
    if (meeting?.status === MeetingStatus.Active && myStatus === ParticipantStatus.Approved) {
      onNavigate('meeting', meetingId);
    }
  };

  const handleApprove = async (participant: string) => {
    const success = await approveParticipant(meetingId, participant);
    if (success) {
      await loadMeetingData();
    }
  };

  const handleReject = async (participant: string) => {
    const success = await rejectParticipant(meetingId, participant);
    if (success) {
      await loadMeetingData();
    }
  };

  const getStatusBadge = () => {
    if (!meeting) return null;

    switch (meeting.status) {
      case MeetingStatus.Scheduled:
        return <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">Scheduled</span>;
      case MeetingStatus.Active:
        return <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">Active</span>;
      case MeetingStatus.Ended:
        return <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">Ended</span>;
      default:
        return null;
    }
  };

  const formatDate = (timestamp: bigint) => {
    if (timestamp === 0n) return 'Not started';
    return new Date(Number(timestamp) * 1000).toLocaleString();
  };

  const shortenAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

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
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => onNavigate('home')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="font-semibold text-xl text-gray-900">Meeting Lobby</span>
            </div>
          </div>
          
          <ConnectButton />
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Meeting Info Card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-8 mb-6">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h1 className="text-3xl font-bold text-gray-900">{meeting.title}</h1>
                  {getStatusBadge()}
                </div>
                <p className="text-gray-600">Meeting ID: {meetingId.toString()}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Host</p>
                  <p className="font-medium text-gray-900">{shortenAddress(meeting.host)}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-gray-600">
                    {meeting.scheduledTime > 0n ? 'Scheduled' : 'Started'}
                  </p>
                  <p className="font-medium text-gray-900">
                    {formatDate(meeting.scheduledTime > 0n ? meeting.scheduledTime : meeting.startedAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              {/* Debug info */}
              <div className="hidden">
                myStatus: {myStatus?.toString() ?? 'null'}, isHost: {isHost.toString()}
              </div>
              
              {(myStatus === null || myStatus === undefined) && !isHost && (
                <button
                  onClick={handleJoin}
                  disabled={isLoading}
                  className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Joining...' : meeting.requiresApproval ? 'Request to Join' : 'Join Meeting'}
                </button>
              )}

              {myStatus === ParticipantStatus.Pending && (
                <div className="flex-1 px-6 py-3 bg-yellow-100 text-yellow-800 rounded-lg font-medium text-center">
                  Waiting for approval...
                </div>
              )}

              {isHost && meeting.status === MeetingStatus.Scheduled && (
                <button
                  onClick={handleStart}
                  disabled={isLoading}
                  className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Starting...' : 'Start Meeting'}
                </button>
              )}

              {myStatus === ParticipantStatus.Approved && meeting.status === MeetingStatus.Active && (
                <button
                  onClick={handleEnterMeeting}
                  className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                >
                  Enter Meeting
                </button>
              )}
            </div>
          </div>

          {/* Participants List */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Participants ({participants.length})
            </h2>
            <div className="space-y-2">
              {participants.map((participant) => (
                <div
                  key={participant}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{shortenAddress(participant)}</p>
                      {participant.toLowerCase() === meeting.host.toLowerCase() && (
                        <span className="text-xs text-blue-600">Host</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Waiting Room (for host/co-host) */}
          {(isHost || isCoHost) && pendingRequests.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Waiting Room ({pendingRequests.length})
              </h2>
              <div className="space-y-3">
                {pendingRequests.map((participant) => (
                  <div
                    key={participant}
                    className="flex items-center justify-between p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                        <svg className="w-4 h-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <p className="font-medium text-gray-900">{shortenAddress(participant)}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleApprove(participant)}
                        disabled={isLoading}
                        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(participant)}
                        disabled={isLoading}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
