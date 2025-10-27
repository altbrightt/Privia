import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useSecureChat, MeetingType } from '../hooks/useSecureChat';
import toast from 'react-hot-toast';

type Page = 'home' | 'schedule' | 'lobby' | 'meeting';

interface ScheduleMeetingPageProps {
  onNavigate: (page: Page, meetingId?: bigint) => void;
}

export function ScheduleMeetingPage({ onNavigate }: ScheduleMeetingPageProps) {
  const { scheduleMeeting, isLoading } = useSecureChat();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [meetingType, setMeetingType] = useState<MeetingType>(MeetingType.Public);
  const [requiresApproval, setRequiresApproval] = useState(false);

  const handleSchedule = async () => {
    if (!title) {
      toast.error('Please enter a meeting title');
      return;
    }

    if (!date || !time) {
      toast.error('Please select date and time');
      return;
    }

    const scheduledDateTime = new Date(`${date}T${time}`);
    const scheduledTimestamp = Math.floor(scheduledDateTime.getTime() / 1000);

    if (scheduledTimestamp <= Date.now() / 1000) {
      toast.error('Scheduled time must be in the future');
      return;
    }

    const meetingId = await scheduleMeeting(title, scheduledTimestamp, meetingType, requiresApproval);
    if (meetingId) {
      toast.success('Meeting scheduled successfully!');
      onNavigate('lobby', meetingId);
    }
  };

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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="font-semibold text-xl text-gray-900">Schedule Meeting</span>
            </div>
          </div>
          
          <ConnectButton />
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white border border-gray-200 rounded-2xl p-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">Schedule a New Meeting</h2>

            {/* Meeting Title */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Meeting Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Team Standup"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Date and Time */}
            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Time
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Meeting Type */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Who can join?
              </label>
              <div className="space-y-3">
                <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="meetingType"
                    checked={meetingType === MeetingType.Public}
                    onChange={() => {
                      setMeetingType(MeetingType.Public);
                      setRequiresApproval(false);
                    }}
                    className="w-4 h-4 text-blue-600"
                  />
                  <div className="ml-3">
                    <div className="font-medium text-gray-900">Open Meeting</div>
                    <div className="text-sm text-gray-600">Anyone with the meeting ID can join instantly</div>
                  </div>
                </label>
                <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="meetingType"
                    checked={meetingType === MeetingType.Private}
                    onChange={() => {
                      setMeetingType(MeetingType.Private);
                      setRequiresApproval(true);
                    }}
                    className="w-4 h-4 text-blue-600"
                  />
                  <div className="ml-3">
                    <div className="font-medium text-gray-900">Private Meeting</div>
                    <div className="text-sm text-gray-600">You must approve each participant before they can join</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <button
                onClick={() => onNavigate('home')}
                className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSchedule}
                disabled={isLoading}
                className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Scheduling...' : 'Schedule Meeting'}
              </button>
            </div>
          </div>

          {/* Info Box */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-blue-600 mt-0.5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">About Scheduled Meetings</p>
                <ul className="list-disc list-inside space-y-1 text-blue-700">
                  <li>You'll need to manually start the meeting at the scheduled time</li>
                  <li>Share the meeting ID with participants so they can join</li>
                  <li>All messages are stored securely on the blockchain</li>
                  <li>Only approved participants can view and send messages</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
