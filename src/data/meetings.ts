import { AvailabilitySlot, Meeting, MeetingRequest } from '../types';

const now = new Date();

export const availabilitySlots: AvailabilitySlot[] = [
  {
    id: 'slot1',
    userId: 'e1',
    startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0).toISOString(),
    endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 30).toISOString()
  },
  {
    id: 'slot2',
    userId: 'e1',
    startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 14, 0).toISOString(),
    endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 15, 0).toISOString()
  },
  {
    id: 'slot3',
    userId: 'i1',
    startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 11, 0).toISOString(),
    endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0).toISOString()
  }
];

export const meetingRequests: MeetingRequest[] = [
  {
    id: 'mr1',
    requesterId: 'i1',
    recipientId: 'e1',
    proposedStart: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0).toISOString(),
    proposedEnd: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 30).toISOString(),
    status: 'pending',
    createdAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 16, 30).toISOString(),
    message: 'Would love to discuss your latest traction and fundraising timeline.'
  },
  {
    id: 'mr2',
    requesterId: 'e2',
    recipientId: 'i2',
    proposedStart: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 13, 0).toISOString(),
    proposedEnd: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 13, 45).toISOString(),
    status: 'pending',
    createdAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2, 10, 0).toISOString(),
    message: 'Can we review impact metrics and ESG roadmap?'
  }
];

export const meetings: Meeting[] = [
  {
    id: 'm1',
    participants: ['e1', 'i1'],
    startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 10, 0).toISOString(),
    endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 10, 45).toISOString(),
    status: 'confirmed',
    createdAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3, 9, 0).toISOString()
  },
  {
    id: 'm2',
    participants: ['e3', 'i3'],
    startTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 15, 0).toISOString(),
    endTime: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 4, 15, 30).toISOString(),
    status: 'confirmed',
    createdAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 4, 14, 0).toISOString()
  }
];

export const getAvailabilitySlotsForUser = (userId: string): AvailabilitySlot[] => {
  return availabilitySlots.filter(slot => slot.userId === userId);
};

export const addAvailabilitySlot = (userId: string, startTime: string, endTime: string): AvailabilitySlot => {
  const newSlot: AvailabilitySlot = {
    id: `slot${availabilitySlots.length + 1}`,
    userId,
    startTime,
    endTime
  };

  availabilitySlots.push(newSlot);
  return newSlot;
};

export const updateAvailabilitySlot = (slotId: string, updates: Partial<AvailabilitySlot>): AvailabilitySlot | null => {
  const slotIndex = availabilitySlots.findIndex(slot => slot.id === slotId);
  if (slotIndex === -1) return null;

  availabilitySlots[slotIndex] = {
    ...availabilitySlots[slotIndex],
    ...updates
  };

  return availabilitySlots[slotIndex];
};

export const removeAvailabilitySlot = (slotId: string): boolean => {
  const slotIndex = availabilitySlots.findIndex(slot => slot.id === slotId);
  if (slotIndex === -1) return false;

  availabilitySlots.splice(slotIndex, 1);
  return true;
};

export const getMeetingRequestsForUser = (userId: string): MeetingRequest[] => {
  return meetingRequests
    .filter(request => request.requesterId === userId || request.recipientId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const createMeetingRequest = (
  requesterId: string,
  recipientId: string,
  proposedStart: string,
  proposedEnd: string,
  message?: string
): MeetingRequest => {
  const newRequest: MeetingRequest = {
    id: `mr${meetingRequests.length + 1}`,
    requesterId,
    recipientId,
    proposedStart,
    proposedEnd,
    status: 'pending',
    createdAt: new Date().toISOString(),
    message
  };

  meetingRequests.push(newRequest);
  return newRequest;
};

export const updateMeetingRequestStatus = (
  requestId: string,
  status: 'pending' | 'accepted' | 'declined'
): MeetingRequest | null => {
  const requestIndex = meetingRequests.findIndex(request => request.id === requestId);
  if (requestIndex === -1) return null;

  meetingRequests[requestIndex] = {
    ...meetingRequests[requestIndex],
    status
  };

  if (status === 'accepted') {
    const acceptedRequest = meetingRequests[requestIndex];
    const newMeeting: Meeting = {
      id: `m${meetings.length + 1}`,
      participants: [acceptedRequest.requesterId, acceptedRequest.recipientId],
      startTime: acceptedRequest.proposedStart,
      endTime: acceptedRequest.proposedEnd,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    };

    meetings.push(newMeeting);
  }

  return meetingRequests[requestIndex];
};

export const getConfirmedMeetingsForUser = (userId: string): Meeting[] => {
  return meetings
    .filter(meeting => meeting.status === 'confirmed' && meeting.participants.includes(userId))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
};
