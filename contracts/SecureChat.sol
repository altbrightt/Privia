// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import { FHE, externalEuint128, euint128, ebool } from "@fhevm/solidity/lib/FHE.sol";
import { SepoliaConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title SecureChat
 * @notice Meeting chat platform with FHE encrypted messages
 * @dev Messages are encrypted and only accessible to meeting participants
 */
contract SecureChat is SepoliaConfig {
    // Enums
    enum MeetingStatus { Scheduled, Active, Ended, Cancelled }
    enum MeetingType { Public, Private }
    enum ParticipantStatus { Pending, Approved, Rejected, Left }
    
    // Structs
    struct Meeting {
        uint256 id;
        address host;
        string title;
        uint256 scheduledTime;  // 0 for instant meetings
        uint256 startedAt;
        uint256 endedAt;
        MeetingStatus status;
        MeetingType meetingType;
        bool requiresApproval;
        uint256 participantCount;
        uint256 messageCount;
        bool isActive;
    }
    
    struct Message {
        uint256 id;
        uint256 meetingId;
        address sender;
        uint256 timestamp;
        bool isActive;
        bool isRead;
    }
    
    struct Participant {
        address participantAddress;
        ParticipantStatus status;
        uint256 joinedAt;
        bool isCoHost;
        uint256 messagesRead;
    }
    
    struct MeetingMetadata {
        uint256 id;
        address host;
        string title;
        uint256 scheduledTime;
        uint256 startedAt;
        uint256 endedAt;
        MeetingStatus status;
        MeetingType meetingType;
        bool requiresApproval;
        uint256 participantCount;
        uint256 messageCount;
    }
    
    // State variables
    mapping(uint256 => Meeting) public meetings;
    mapping(uint256 => mapping(uint256 => Message)) private meetingMessages;
    mapping(uint256 => mapping(uint256 => euint128)) private encryptedMessages;
    mapping(uint256 => mapping(address => Participant)) public participants;
    mapping(uint256 => address[]) private meetingParticipants;
    mapping(address => uint256[]) public userMeetings;
    mapping(uint256 => address[]) private pendingRequests;
    
    uint256 public meetingCounter;
    uint256 private messageIdCounter;
    
    // Events
    event MeetingCreated(uint256 indexed meetingId, address indexed host, string title, MeetingType meetingType, uint256 scheduledTime);
    event MeetingStarted(uint256 indexed meetingId, uint256 startedAt);
    event MeetingEnded(uint256 indexed meetingId, uint256 endedAt);
    event ParticipantJoined(uint256 indexed meetingId, address indexed participant);
    event JoinRequested(uint256 indexed meetingId, address indexed participant);
    event ParticipantApproved(uint256 indexed meetingId, address indexed participant);
    event ParticipantRejected(uint256 indexed meetingId, address indexed participant);
    event ParticipantLeft(uint256 indexed meetingId, address indexed participant);
    event MessageSent(uint256 indexed meetingId, uint256 indexed messageId, address indexed sender, uint256 timestamp);
    event CoHostAdded(uint256 indexed meetingId, address indexed coHost);
    event CoHostRemoved(uint256 indexed meetingId, address indexed coHost);
    event MessageRead(uint256 indexed meetingId, uint256 indexed messageId, address indexed reader);
    
    // Modifiers
    modifier meetingExists(uint256 meetingId) {
        require(meetingId < meetingCounter, "Meeting does not exist");
        require(meetings[meetingId].isActive, "Meeting is not active");
        _;
    }
    
    modifier onlyHost(uint256 meetingId) {
        require(msg.sender == meetings[meetingId].host, "Only host can perform this action");
        _;
    }
    
    modifier onlyHostOrCoHost(uint256 meetingId) {
        require(
            msg.sender == meetings[meetingId].host || 
            participants[meetingId][msg.sender].isCoHost,
            "Only host or co-host can perform this action"
        );
        _;
    }
    
    modifier onlyParticipant(uint256 meetingId) {
        require(
            participants[meetingId][msg.sender].status == ParticipantStatus.Approved,
            "Not an approved participant"
        );
        _;
    }
    
    modifier meetingActive(uint256 meetingId) {
        require(
            meetings[meetingId].status == MeetingStatus.Active,
            "Meeting is not active"
        );
        _;
    }
    
    constructor() {
        meetingCounter = 1;
        messageIdCounter = 1;
    }
    
    /**
     * @notice Create an instant meeting
     * @param title Meeting title
     * @param meetingType Type of meeting (Public/Private/Encrypted)
     * @param requiresApproval Whether participants need approval to join
     */
    function createInstantMeeting(
        string memory title,
        MeetingType meetingType,
        bool requiresApproval
    ) external returns (uint256) {
        uint256 meetingId = meetingCounter++;
        
        meetings[meetingId] = Meeting({
            id: meetingId,
            host: msg.sender,
            title: title,
            scheduledTime: 0,
            startedAt: block.timestamp,
            endedAt: 0,
            status: MeetingStatus.Active,
            meetingType: meetingType,
            requiresApproval: requiresApproval,
            participantCount: 1,
            messageCount: 0,
            isActive: true
        });
        
        // Add host as participant
        participants[meetingId][msg.sender] = Participant({
            participantAddress: msg.sender,
            status: ParticipantStatus.Approved,
            joinedAt: block.timestamp,
            isCoHost: false,
            messagesRead: 0
        });
        
        meetingParticipants[meetingId].push(msg.sender);
        userMeetings[msg.sender].push(meetingId);
        
        emit MeetingCreated(meetingId, msg.sender, title, meetingType, 0);
        emit MeetingStarted(meetingId, block.timestamp);
        emit ParticipantJoined(meetingId, msg.sender);
        
        return meetingId;
    }
    
    /**
     * @notice Schedule a meeting for future
     * @param title Meeting title
     * @param scheduledTime Unix timestamp for scheduled start
     * @param meetingType Type of meeting
     * @param requiresApproval Whether participants need approval
     */
    function scheduleMeeting(
        string memory title,
        uint256 scheduledTime,
        MeetingType meetingType,
        bool requiresApproval
    ) external returns (uint256) {
        require(scheduledTime > block.timestamp, "Scheduled time must be in future");
        
        uint256 meetingId = meetingCounter++;
        
        meetings[meetingId] = Meeting({
            id: meetingId,
            host: msg.sender,
            title: title,
            scheduledTime: scheduledTime,
            startedAt: 0,
            endedAt: 0,
            status: MeetingStatus.Scheduled,
            meetingType: meetingType,
            requiresApproval: requiresApproval,
            participantCount: 1,
            messageCount: 0,
            isActive: true
        });
        
        // Add host as participant
        participants[meetingId][msg.sender] = Participant({
            participantAddress: msg.sender,
            status: ParticipantStatus.Approved,
            joinedAt: block.timestamp,
            isCoHost: false,
            messagesRead: 0
        });
        
        meetingParticipants[meetingId].push(msg.sender);
        userMeetings[msg.sender].push(meetingId);
        
        emit MeetingCreated(meetingId, msg.sender, title, meetingType, scheduledTime);
        
        return meetingId;
    }
    
    /**
     * @notice Start a scheduled meeting
     * @param meetingId Meeting ID
     */
    function startMeeting(uint256 meetingId) 
        external 
        meetingExists(meetingId) 
        onlyHost(meetingId) 
    {
        require(meetings[meetingId].status == MeetingStatus.Scheduled, "Meeting is not scheduled");
        
        meetings[meetingId].status = MeetingStatus.Active;
        meetings[meetingId].startedAt = block.timestamp;
        
        emit MeetingStarted(meetingId, block.timestamp);
    }
    
    /**
     * @notice Join a meeting (instant for public, request for private)
     * @param meetingId Meeting ID
     */
    function joinMeeting(uint256 meetingId) 
        external 
        meetingExists(meetingId) 
    {
        require(
            participants[meetingId][msg.sender].status != ParticipantStatus.Approved,
            "Already a participant"
        );
        
        Meeting storage meeting = meetings[meetingId];
        
        if (meeting.requiresApproval) {
            // Add to pending requests
            participants[meetingId][msg.sender] = Participant({
                participantAddress: msg.sender,
                status: ParticipantStatus.Pending,
                joinedAt: 0,
                isCoHost: false,
                messagesRead: 0
            });
            
            pendingRequests[meetingId].push(msg.sender);
            emit JoinRequested(meetingId, msg.sender);
        } else {
            // Instant join for public meetings
            participants[meetingId][msg.sender] = Participant({
                participantAddress: msg.sender,
                status: ParticipantStatus.Approved,
                joinedAt: block.timestamp,
                isCoHost: false,
                messagesRead: 0
            });
            
            meetingParticipants[meetingId].push(msg.sender);
            userMeetings[msg.sender].push(meetingId);
            meeting.participantCount++;
            
            emit ParticipantJoined(meetingId, msg.sender);
        }
    }
    
    /**
     * @notice Approve a participant's join request
     * @param meetingId Meeting ID
     * @param participant Participant address
     */
    function approveParticipant(uint256 meetingId, address participant)
        external
        meetingExists(meetingId)
        onlyHostOrCoHost(meetingId)
    {
        require(
            participants[meetingId][participant].status == ParticipantStatus.Pending,
            "Participant is not pending"
        );
        
        participants[meetingId][participant].status = ParticipantStatus.Approved;
        participants[meetingId][participant].joinedAt = block.timestamp;
        
        meetingParticipants[meetingId].push(participant);
        userMeetings[participant].push(meetingId);
        meetings[meetingId].participantCount++;
        
        // Remove from pending requests
        _removePendingRequest(meetingId, participant);
        
        emit ParticipantApproved(meetingId, participant);
        emit ParticipantJoined(meetingId, participant);
    }
    
    /**
     * @notice Reject a participant's join request
     * @param meetingId Meeting ID
     * @param participant Participant address
     */
    function rejectParticipant(uint256 meetingId, address participant)
        external
        meetingExists(meetingId)
        onlyHostOrCoHost(meetingId)
    {
        require(
            participants[meetingId][participant].status == ParticipantStatus.Pending,
            "Participant is not pending"
        );
        
        participants[meetingId][participant].status = ParticipantStatus.Rejected;
        
        // Remove from pending requests
        _removePendingRequest(meetingId, participant);
        
        emit ParticipantRejected(meetingId, participant);
    }
    
    /**
     * @notice Leave a meeting
     * @param meetingId Meeting ID
     */
    function leaveMeeting(uint256 meetingId)
        external
        meetingExists(meetingId)
        onlyParticipant(meetingId)
    {
        require(msg.sender != meetings[meetingId].host, "Host cannot leave, use endMeeting instead");
        
        participants[meetingId][msg.sender].status = ParticipantStatus.Left;
        meetings[meetingId].participantCount--;
        
        emit ParticipantLeft(meetingId, msg.sender);
    }
    
    /**
     * @notice Send an encrypted message to the meeting
     * @param meetingId Meeting ID
     * @param encryptedContent Encrypted message content (euint128 for longer messages)
     * @param inputProof FHE input proof
     */
    function sendMessage(
        uint256 meetingId,
        externalEuint128 encryptedContent,
        bytes calldata inputProof
    ) 
        external 
        meetingExists(meetingId) 
        meetingActive(meetingId)
        onlyParticipant(meetingId)
        returns (uint256)
    {
        uint256 messageId = messageIdCounter++;
        
        // Store message metadata
        meetingMessages[meetingId][messageId] = Message({
            id: messageId,
            meetingId: meetingId,
            sender: msg.sender,
            timestamp: block.timestamp,
            isActive: true,
            isRead: false
        });
        
        // Store encrypted content
        euint128 content = FHE.fromExternal(encryptedContent, inputProof);
        encryptedMessages[meetingId][messageId] = content;
        
        // Grant decrypt permission to all approved participants
        address[] memory approvedParticipants = meetingParticipants[meetingId];
        for (uint256 i = 0; i < approvedParticipants.length; i++) {
            if (participants[meetingId][approvedParticipants[i]].status == ParticipantStatus.Approved) {
                FHE.allow(content, approvedParticipants[i]);
            }
        }
        FHE.allowThis(content);
        
        meetings[meetingId].messageCount++;
        
        emit MessageSent(meetingId, messageId, msg.sender, block.timestamp);
        
        return messageId;
    }
    
    /**
     * @notice Mark a message as read
     * @param meetingId Meeting ID
     * @param messageId Message ID
     */
    function markMessageAsRead(uint256 meetingId, uint256 messageId)
        external
        meetingExists(meetingId)
        onlyParticipant(meetingId)
    {
        require(meetingMessages[meetingId][messageId].isActive, "Message does not exist");
        
        participants[meetingId][msg.sender].messagesRead++;
        
        emit MessageRead(meetingId, messageId, msg.sender);
    }
    
    /**
     * @notice Add a co-host to the meeting
     * @param meetingId Meeting ID
     * @param coHost Address to make co-host
     */
    function addCoHost(uint256 meetingId, address coHost)
        external
        meetingExists(meetingId)
        onlyHost(meetingId)
    {
        require(
            participants[meetingId][coHost].status == ParticipantStatus.Approved,
            "Address is not a participant"
        );
        require(!participants[meetingId][coHost].isCoHost, "Already a co-host");
        
        participants[meetingId][coHost].isCoHost = true;
        
        emit CoHostAdded(meetingId, coHost);
    }
    
    /**
     * @notice Remove a co-host
     * @param meetingId Meeting ID
     * @param coHost Address to remove as co-host
     */
    function removeCoHost(uint256 meetingId, address coHost)
        external
        meetingExists(meetingId)
        onlyHost(meetingId)
    {
        require(participants[meetingId][coHost].isCoHost, "Not a co-host");
        
        participants[meetingId][coHost].isCoHost = false;
        
        emit CoHostRemoved(meetingId, coHost);
    }
    
    /**
     * @notice End a meeting
     * @param meetingId Meeting ID
     */
    function endMeeting(uint256 meetingId)
        external
        meetingExists(meetingId)
        onlyHost(meetingId)
    {
        require(
            meetings[meetingId].status == MeetingStatus.Active,
            "Meeting is not active"
        );
        
        meetings[meetingId].status = MeetingStatus.Ended;
        meetings[meetingId].endedAt = block.timestamp;
        
        emit MeetingEnded(meetingId, block.timestamp);
    }
    
    /**
     * @notice Get meeting metadata
     * @param meetingId Meeting ID
     */
    function getMeeting(uint256 meetingId) 
        external 
        view 
        meetingExists(meetingId)
        returns (MeetingMetadata memory) 
    {
        Meeting storage meeting = meetings[meetingId];
        return MeetingMetadata({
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
            messageCount: meeting.messageCount
        });
    }
    
    /**
     * @notice Get message metadata
     * @param meetingId Meeting ID
     * @param messageId Message ID
     */
    function getMessage(uint256 meetingId, uint256 messageId)
        external
        view
        meetingExists(meetingId)
        onlyParticipant(meetingId)
        returns (Message memory)
    {
        require(meetingMessages[meetingId][messageId].isActive, "Message does not exist");
        return meetingMessages[meetingId][messageId];
    }
    
    /**
     * @notice Request access to encrypted message (grants permission)
     * @param meetingId Meeting ID
     * @param messageId Message ID
     */
    function requestMessageAccess(uint256 meetingId, uint256 messageId)
        external
        meetingExists(meetingId)
        onlyParticipant(meetingId)
    {
        require(meetingMessages[meetingId][messageId].isActive, "Message does not exist");
        require(
            participants[meetingId][msg.sender].status == ParticipantStatus.Approved,
            "Not an approved participant"
        );
        
        // Grant access to the caller
        euint128 content = encryptedMessages[meetingId][messageId];
        FHE.allow(content, msg.sender);
    }
    
    /**
     * @notice Get encrypted message content
     * @param meetingId Meeting ID
     * @param messageId Message ID
     */
    function getEncryptedMessage(uint256 meetingId, uint256 messageId)
        external
        view
        meetingExists(meetingId)
        onlyParticipant(meetingId)
        returns (euint128)
    {
        require(meetingMessages[meetingId][messageId].isActive, "Message does not exist");
        return encryptedMessages[meetingId][messageId];
    }
    
    /**
     * @notice Get all messages in a meeting (paginated) - metadata only
     * @param meetingId Meeting ID
     * @param offset Starting message ID
     * @param limit Number of messages to return
     */
    function getMessages(uint256 meetingId, uint256 offset, uint256 limit)
        external
        view
        meetingExists(meetingId)
        onlyParticipant(meetingId)
        returns (Message[] memory)
    {
        uint256 messageCount = meetings[meetingId].messageCount;
        if (offset >= messageCount) {
            return new Message[](0);
        }
        
        uint256 remaining = messageCount - offset;
        uint256 resultSize = remaining < limit ? remaining : limit;
        Message[] memory result = new Message[](resultSize);
        
        for (uint256 i = 0; i < resultSize; i++) {
            uint256 msgId = offset + i + 1; // Message IDs start from 1
            if (meetingMessages[meetingId][msgId].isActive) {
                result[i] = meetingMessages[meetingId][msgId];
            }
        }
        
        return result;
    }
    
    /**
     * @notice Get all participants in a meeting
     * @param meetingId Meeting ID
     */
    function getMeetingParticipants(uint256 meetingId)
        external
        view
        meetingExists(meetingId)
        returns (address[] memory)
    {
        return meetingParticipants[meetingId];
    }
    
    /**
     * @notice Get pending join requests
     * @param meetingId Meeting ID
     */
    function getPendingRequests(uint256 meetingId)
        external
        view
        meetingExists(meetingId)
        onlyHostOrCoHost(meetingId)
        returns (address[] memory)
    {
        return pendingRequests[meetingId];
    }
    
    /**
     * @notice Get user's meetings
     * @param user User address
     */
    function getUserMeetings(address user)
        external
        view
        returns (uint256[] memory)
    {
        return userMeetings[user];
    }
    
    /**
     * @notice Get participant info
     * @param meetingId Meeting ID
     * @param participant Participant address
     */
    function getParticipant(uint256 meetingId, address participant)
        external
        view
        meetingExists(meetingId)
        returns (Participant memory)
    {
        return participants[meetingId][participant];
    }
    
    // Internal helper functions
    function _removePendingRequest(uint256 meetingId, address participant) private {
        address[] storage pending = pendingRequests[meetingId];
        for (uint256 i = 0; i < pending.length; i++) {
            if (pending[i] == participant) {
                pending[i] = pending[pending.length - 1];
                pending.pop();
                break;
            }
        }
    }
}
