import { useState } from 'react';
import { useAccount, usePublicClient, useWalletClient } from 'wagmi';
import toast from 'react-hot-toast';
import SecureChatABI from '../abi/SecureChat.json';
import { encryptMessage } from '../utils/chatEncryption';

const CONTRACT_ADDRESS = import.meta.env.VITE_SECURECHAT_CONTRACT_ADDRESS as `0x${string}`;

export enum MeetingStatus {
  Scheduled = 0,
  Active = 1,
  Ended = 2,
  Cancelled = 3
}

export enum MeetingType {
  Public = 0,
  Private = 1
}

export enum ParticipantStatus {
  Pending = 0,
  Approved = 1,
  Rejected = 2,
  Left = 3
}

export interface MeetingMetadata {
  id: bigint;
  host: string;
  title: string;
  scheduledTime: bigint;
  startedAt: bigint;
  endedAt: bigint;
  status: MeetingStatus;
  meetingType: MeetingType;
  requiresApproval: boolean;
  participantCount: bigint;
  messageCount: bigint;
}

export interface Message {
  id: bigint;
  meetingId: bigint;
  sender: string;
  timestamp: bigint;
  isActive: boolean;
  isRead: boolean;
  content?: string; // Decrypted content (populated client-side)
}

export interface Participant {
  participantAddress: string;
  status: ParticipantStatus;
  joinedAt: bigint;
  isCoHost: boolean;
  messagesRead: bigint;
}

export function useSecureChat() {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const [isLoading, setIsLoading] = useState(false);

  // Create instant meeting
  const createInstantMeeting = async (
    title: string,
    meetingType: MeetingType,
    requiresApproval: boolean
  ): Promise<bigint | null> => {
    if (!walletClient || !address) {
      toast.error('Please connect your wallet');
      return null;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'createInstantMeeting',
        args: [title, meetingType, requiresApproval],
      });

      await publicClient?.waitForTransactionReceipt({ hash });

      // Get the meeting ID from events
      const logs = await publicClient?.getLogs({
        address: CONTRACT_ADDRESS,
        event: {
          type: 'event',
          name: 'MeetingCreated',
          inputs: [
            { type: 'uint256', indexed: true, name: 'meetingId' },
            { type: 'address', indexed: true, name: 'host' },
            { type: 'string', name: 'title' },
            { type: 'uint8', name: 'meetingType' },
            { type: 'uint256', name: 'scheduledTime' }
          ]
        },
        fromBlock: 'latest'
      });

      const meetingId = logs?.[0]?.topics[1] ? BigInt(logs[0].topics[1]) : null;

      toast.success('Meeting created successfully!');
      return meetingId;
    } catch (error: any) {
      console.error('Error creating meeting:', error);
      toast.error(error.message || 'Failed to create meeting');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Schedule meeting
  const scheduleMeeting = async (
    title: string,
    scheduledTime: number,
    meetingType: MeetingType,
    requiresApproval: boolean
  ): Promise<bigint | null> => {
    if (!walletClient || !address) {
      toast.error('Please connect your wallet');
      return null;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'scheduleMeeting',
        args: [title, BigInt(scheduledTime), meetingType, requiresApproval],
      });

      await publicClient?.waitForTransactionReceipt({ hash });

      const logs = await publicClient?.getLogs({
        address: CONTRACT_ADDRESS,
        event: {
          type: 'event',
          name: 'MeetingCreated',
          inputs: [
            { type: 'uint256', indexed: true, name: 'meetingId' },
            { type: 'address', indexed: true, name: 'host' },
            { type: 'string', name: 'title' },
            { type: 'uint8', name: 'meetingType' },
            { type: 'uint256', name: 'scheduledTime' }
          ]
        },
        fromBlock: 'latest'
      });

      const meetingId = logs?.[0]?.topics[1] ? BigInt(logs[0].topics[1]) : null;

      toast.success('Meeting scheduled successfully!');
      return meetingId;
    } catch (error: any) {
      console.error('Error scheduling meeting:', error);
      toast.error(error.message || 'Failed to schedule meeting');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Start scheduled meeting
  const startMeeting = async (meetingId: bigint): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'startMeeting',
        args: [meetingId],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Meeting started!');
      return true;
    } catch (error: any) {
      console.error('Error starting meeting:', error);
      toast.error(error.message || 'Failed to start meeting');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Join meeting
  const joinMeeting = async (meetingId: bigint): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'joinMeeting',
        args: [meetingId],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Joined meeting!');
      return true;
    } catch (error: any) {
      console.error('Error joining meeting:', error);
      toast.error(error.message || 'Failed to join meeting');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Approve participant
  const approveParticipant = async (meetingId: bigint, participant: string): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'approveParticipant',
        args: [meetingId, participant],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Participant approved!');
      return true;
    } catch (error: any) {
      console.error('Error approving participant:', error);
      toast.error(error.message || 'Failed to approve participant');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Reject participant
  const rejectParticipant = async (meetingId: bigint, participant: string): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'rejectParticipant',
        args: [meetingId, participant],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Participant rejected');
      return true;
    } catch (error: any) {
      console.error('Error rejecting participant:', error);
      toast.error(error.message || 'Failed to reject participant');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Leave meeting
  const leaveMeeting = async (meetingId: bigint): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'leaveMeeting',
        args: [meetingId],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Left meeting');
      return true;
    } catch (error: any) {
      console.error('Error leaving meeting:', error);
      toast.error(error.message || 'Failed to leave meeting');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Send encrypted message
  const sendMessage = async (meetingId: bigint, message: string): Promise<boolean> => {
    if (!walletClient || !address) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      // Encrypt message using Zama FHE
      const encrypted = await encryptMessage(CONTRACT_ADDRESS, address, message);

      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'sendMessage',
        args: [meetingId, encrypted.data, encrypted.proof],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Message sent!');
      return true;
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error(error.message || 'Failed to send message');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Add co-host
  const addCoHost = async (meetingId: bigint, coHost: string): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'addCoHost',
        args: [meetingId, coHost],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Co-host added!');
      return true;
    } catch (error: any) {
      console.error('Error adding co-host:', error);
      toast.error(error.message || 'Failed to add co-host');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // End meeting
  const endMeeting = async (meetingId: bigint): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    setIsLoading(true);
    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'endMeeting',
        args: [meetingId],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      toast.success('Meeting ended');
      return true;
    } catch (error: any) {
      console.error('Error ending meeting:', error);
      toast.error(error.message || 'Failed to end meeting');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // Get meeting
  const getMeeting = async (meetingId: bigint): Promise<MeetingMetadata | null> => {
    if (!publicClient) return null;

    try {
      const meeting = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'getMeeting',
        args: [meetingId],
      }) as any;

      return {
        id: meeting.id,
        host: meeting.host,
        title: meeting.title,
        scheduledTime: meeting.scheduledTime,
        startedAt: meeting.startedAt,
        endedAt: meeting.endedAt,
        status: meeting.status,
        meetingType: meeting.meetingType,
        requiresApproval: meeting.requiresApproval,
        participantCount: meeting.participantCount,
        messageCount: meeting.messageCount,
      };
    } catch (error) {
      console.error('Error getting meeting:', error);
      return null;
    }
  };

  // Get participants
  const getParticipants = async (meetingId: bigint): Promise<string[]> => {
    if (!publicClient) return [];

    try {
      const participants = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'getMeetingParticipants',
        args: [meetingId],
      }) as string[];

      return participants;
    } catch (error) {
      console.error('Error getting participants:', error);
      return [];
    }
  };

  // Get pending requests
  const getPendingRequests = async (meetingId: bigint): Promise<string[]> => {
    if (!publicClient || !address) return [];

    try {
      const { result } = await publicClient.simulateContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'getPendingRequests',
        args: [meetingId],
        account: address,
      }) as any;

      return result as string[];
    } catch (error) {
      console.error('Error getting pending requests:', error);
      return [];
    }
  };

  // Get user meetings
  const getUserMeetings = async (user: string): Promise<bigint[]> => {
    if (!publicClient) return [];

    try {
      const meetings = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'getUserMeetings',
        args: [user],
      }) as bigint[];

      return meetings;
    } catch (error) {
      console.error('Error getting user meetings:', error);
      return [];
    }
  };

  // Get participant info
  const getParticipant = async (meetingId: bigint, participant: string): Promise<Participant | null> => {
    if (!publicClient) return null;

    try {
      const info = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'getParticipant',
        args: [meetingId, participant],
      }) as any;

      // Check if participant exists (non-zero address)
      if (!info.participantAddress || info.participantAddress === '0x0000000000000000000000000000000000000000') {
        return null;
      }

      return {
        participantAddress: info.participantAddress,
        status: info.status,
        joinedAt: info.joinedAt,
        isCoHost: info.isCoHost,
        messagesRead: info.messagesRead,
      };
    } catch (error) {
      console.error('Error getting participant:', error);
      return null;
    }
  };

  // Mark message as read
  const markMessageAsRead = async (meetingId: bigint, messageId: bigint): Promise<boolean> => {
    if (!walletClient) return false;

    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'markMessageAsRead',
        args: [meetingId, messageId],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      return true;
    } catch (error) {
      console.error('Error marking message as read:', error);
      return false;
    }
  };

  // Get messages
  const getMessages = async (meetingId: bigint, offset: number = 0, limit: number = 50): Promise<Message[]> => {
    if (!publicClient || !address) return [];

    try {
      // Use simulate to make an authenticated read call
      const { result } = await publicClient.simulateContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'getMessages',
        args: [meetingId, BigInt(offset), BigInt(limit)],
        account: address,
      }) as any;

      return result.map((msg: any) => ({
        id: msg.id,
        meetingId: msg.meetingId,
        sender: msg.sender,
        timestamp: msg.timestamp,
        isActive: msg.isActive,
        isRead: msg.isRead,
      }));
    } catch (error) {
      console.error('Error getting messages:', error);
      return [];
    }
  };

  // Request access to encrypted message
  const requestMessageAccess = async (meetingId: bigint, messageId: bigint): Promise<boolean> => {
    if (!walletClient) {
      toast.error('Please connect your wallet');
      return false;
    }

    try {
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'requestMessageAccess',
        args: [meetingId, messageId],
      });

      await publicClient?.waitForTransactionReceipt({ hash });
      return true;
    } catch (error: any) {
      console.error('Error requesting message access:', error);
      return false;
    }
  };

  // Get encrypted message content
  const getEncryptedMessage = async (meetingId: bigint, messageId: bigint): Promise<Uint8Array | null> => {
    if (!publicClient || !address) return null;

    try {
      const { result } = await publicClient.simulateContract({
        address: CONTRACT_ADDRESS,
        abi: SecureChatABI.abi,
        functionName: 'getEncryptedMessage',
        args: [meetingId, messageId],
        account: address,
      }) as any;

      // Convert the result to Uint8Array
      return result as Uint8Array;
    } catch (error) {
      console.error('Error getting encrypted message:', error);
      return null;
    }
  };

  return {
    isLoading,
    createInstantMeeting,
    scheduleMeeting,
    startMeeting,
    joinMeeting,
    approveParticipant,
    rejectParticipant,
    leaveMeeting,
    sendMessage,
    addCoHost,
    endMeeting,
    getMeeting,
    getParticipants,
    getPendingRequests,
    getUserMeetings,
    getParticipant,
    markMessageAsRead,
    getMessages,
    requestMessageAccess,
    getEncryptedMessage,
  };
}
