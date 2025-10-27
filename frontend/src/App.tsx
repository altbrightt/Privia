import { useState } from 'react';
import { WagmiConfig } from 'wagmi';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { wagmiConfig, chains } from './config/wagmi';
import { ChatHomePage } from './pages/ChatHomePage';
import { ScheduleMeetingPage } from './pages/ScheduleMeetingPage';
import { MeetingLobbyPage } from './pages/MeetingLobbyPage';
import { ActiveMeetingPage } from './pages/ActiveMeetingPage';
import { ChainGuard } from './components/ChainGuard';

import '@rainbow-me/rainbowkit/styles.css';

const queryClient = new QueryClient();

const SECURECHAT_CONTRACT = import.meta.env.VITE_SECURECHAT_CONTRACT_ADDRESS || '';

type Page = 'home' | 'schedule' | 'lobby' | 'meeting';

function AppContent() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [currentMeetingId, setCurrentMeetingId] = useState<bigint | null>(null);

  const handleNavigate = (page: Page, meetingId?: bigint) => {
    if (meetingId !== undefined) {
      setCurrentMeetingId(meetingId);
    }
    setCurrentPage(page);
  };

  return (
    <>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1f2937',
            color: '#f3f4f6',
          },
        }}
      />
      
      <ChainGuard>
        {currentPage === 'home' && (
          <ChatHomePage onNavigate={handleNavigate} />
        )}
        {currentPage === 'schedule' && (
          <ScheduleMeetingPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'lobby' && currentMeetingId !== null && (
          <MeetingLobbyPage meetingId={currentMeetingId} onNavigate={handleNavigate} />
        )}
        {currentPage === 'meeting' && currentMeetingId !== null && (
          <ActiveMeetingPage meetingId={currentMeetingId} onNavigate={handleNavigate} />
        )}
      </ChainGuard>
    </>
  );
}

function App() {
  return (
    <WagmiConfig config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider chains={chains}>
          <AppContent />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiConfig>
  );
}

export default App;
