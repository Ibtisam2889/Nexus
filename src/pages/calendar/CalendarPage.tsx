import React, { useMemo, useState, useEffect } from 'react';
import { LocalizationProvider, DateCalendar, TimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { format, isSameDay, parseISO, isAfter } from 'date-fns';
import { CalendarCheck, CheckCircle2, Clock3, Plus, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { findUserById, users } from '../../data/users';
import {
  addAvailabilitySlot,
  createMeetingRequest,
  getAvailabilitySlotsForUser,
  getConfirmedMeetingsForUser,
  getMeetingRequestsForUser,
  removeAvailabilitySlot,
  updateAvailabilitySlot,
  updateMeetingRequestStatus
} from '../../data/meetings';
import { AvailabilitySlot, MeetingRequest } from '../../types';

const toDateTime = (date: Date, time: Date) => {
  const merged = new Date(date);
  merged.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return merged;
};

const isValidTimeRange = (start: Date | null, end: Date | null) => {
  if (!start || !end) return false;
  return isAfter(end, start);
};

export const CalendarPage: React.FC = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [slotStart, setSlotStart] = useState<Date | null>(new Date());
  const [slotEnd, setSlotEnd] = useState<Date | null>(new Date(new Date().setHours(new Date().getHours() + 1)));
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);

  const [availability, setAvailability] = useState<AvailabilitySlot[]>(() => (user ? getAvailabilitySlotsForUser(user.id) : []));
  const [requests, setRequests] = useState<MeetingRequest[]>(() => (user ? getMeetingRequestsForUser(user.id) : []));
  const [confirmedMeetings, setConfirmedMeetings] = useState(() => (user ? getConfirmedMeetingsForUser(user.id) : []));

  const [recipientId, setRecipientId] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [requestStart, setRequestStart] = useState<Date | null>(new Date());
  const [requestEnd, setRequestEnd] = useState<Date | null>(new Date(new Date().setHours(new Date().getHours() + 1)));

  if (!user) return null;

  useEffect(() => {
    if (!user) return;
    setAvailability(getAvailabilitySlotsForUser(user.id));
    setRequests(getMeetingRequestsForUser(user.id));
    setConfirmedMeetings(getConfirmedMeetingsForUser(user.id));
  }, [user]);

  const userOptions = users.filter(option => option.id !== user.id);

  const slotsForDate = useMemo(() => {
    return availability.filter(slot => isSameDay(parseISO(slot.startTime), selectedDate));
  }, [availability, selectedDate]);

  const incomingRequests = requests.filter(request => request.recipientId === user.id);
  const outgoingRequests = requests.filter(request => request.requesterId === user.id);

  const handleAddOrUpdateSlot = () => {
    if (!slotStart || !slotEnd) return;

    const start = toDateTime(selectedDate, slotStart);
    const end = toDateTime(selectedDate, slotEnd);

    if (!isValidTimeRange(start, end)) return;

    if (editingSlotId) {
      const updated = updateAvailabilitySlot(editingSlotId, {
        startTime: start.toISOString(),
        endTime: end.toISOString()
      });

      if (updated) {
        setAvailability(prev => prev.map(slot => (slot.id === updated.id ? updated : slot)));
      }
    } else {
      const newSlot = addAvailabilitySlot(user.id, start.toISOString(), end.toISOString());
      setAvailability(prev => [...prev, newSlot]);
    }

    setEditingSlotId(null);
  };

  const handleEditSlot = (slot: AvailabilitySlot) => {
    setEditingSlotId(slot.id);
    setSlotStart(parseISO(slot.startTime));
    setSlotEnd(parseISO(slot.endTime));
  };

  const handleRemoveSlot = (slotId: string) => {
    removeAvailabilitySlot(slotId);
    setAvailability(prev => prev.filter(slot => slot.id !== slotId));
  };

  const handleRequestMeeting = () => {
    if (!recipientId || !requestStart || !requestEnd) return;

    const start = toDateTime(selectedDate, requestStart);
    const end = toDateTime(selectedDate, requestEnd);

    if (!isValidTimeRange(start, end)) return;

    const newRequest = createMeetingRequest(
      user.id,
      recipientId,
      start.toISOString(),
      end.toISOString(),
      requestMessage || undefined
    );

    setRequests(prev => [newRequest, ...prev]);
    setRecipientId('');
    setRequestMessage('');
  };

  const handleUpdateRequestStatus = (requestId: string, status: 'accepted' | 'declined') => {
    const updated = updateMeetingRequestStatus(requestId, status);
    if (!updated) return;

    setRequests(prev => prev.map(request => (request.id === updated.id ? updated : request)));
    if (status === 'accepted') {
      setConfirmedMeetings(getConfirmedMeetingsForUser(user.id));
    }
  };

  const upcomingMeetings = confirmedMeetings.filter(meeting => isAfter(parseISO(meeting.endTime), new Date()));

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Availability and Meetings</h1>
            <p className="text-gray-600">Share availability, manage meeting requests, and confirm schedules.</p>
          </div>
          <Badge variant="secondary" className="self-start">
            <CalendarCheck size={14} className="mr-1" />
            {upcomingMeetings.length} confirmed
          </Badge>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Pick a date</h2>
            </CardHeader>
            <CardBody className="flex justify-center">
              <DateCalendar value={selectedDate} onChange={(value) => value && setSelectedDate(value)} />
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium text-gray-900">Availability slots</h2>
                <p className="text-sm text-gray-600">{format(selectedDate, 'MMMM d, yyyy')}</p>
              </div>
              <Badge variant="gray">{slotsForDate.length} slots</Badge>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TimePicker
                  label="Start"
                  value={slotStart}
                  onChange={(value) => setSlotStart(value)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
                <TimePicker
                  label="End"
                  value={slotEnd}
                  onChange={(value) => setSlotEnd(value)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  leftIcon={<Plus size={16} />}
                  onClick={handleAddOrUpdateSlot}
                  disabled={!isValidTimeRange(slotStart, slotEnd)}
                >
                  {editingSlotId ? 'Save slot' : 'Add slot'}
                </Button>
                {editingSlotId && (
                  <Button
                    variant="outline"
                    onClick={() => setEditingSlotId(null)}
                  >
                    Cancel
                  </Button>
                )}
              </div>

              {slotsForDate.length > 0 ? (
                <div className="space-y-3">
                  {slotsForDate.map(slot => (
                    <div key={slot.id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 border border-gray-200 rounded-md p-3">
                      <div className="flex items-center gap-2">
                        <Clock3 size={16} className="text-gray-500" />
                        <span className="text-sm font-medium text-gray-900">
                          {format(parseISO(slot.startTime), 'p')} - {format(parseISO(slot.endTime), 'p')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditSlot(slot)}>
                          Modify
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleRemoveSlot(slot.id)}>
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">No availability for this date yet.</div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Request a meeting</h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Choose a collaborator</label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  value={recipientId}
                  onChange={(event) => setRecipientId(event.target.value)}
                >
                  <option value="">Select a user</option>
                  {userOptions.map(option => (
                    <option key={option.id} value={option.id}>
                      {option.name} ({option.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TimePicker
                  label="Start"
                  value={requestStart}
                  onChange={(value) => setRequestStart(value)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
                <TimePicker
                  label="End"
                  value={requestEnd}
                  onChange={(value) => setRequestEnd(value)}
                  slotProps={{ textField: { size: 'small', fullWidth: true } }}
                />
              </div>

              <Input
                label="Message"
                placeholder="Add a note for the meeting..."
                value={requestMessage}
                onChange={(event) => setRequestMessage(event.target.value)}
                fullWidth
              />

              <Button
                leftIcon={<CalendarCheck size={16} />}
                onClick={handleRequestMeeting}
                disabled={!recipientId || !isValidTimeRange(requestStart, requestEnd)}
              >
                Send request
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Confirmed meetings</h2>
            </CardHeader>
            <CardBody className="space-y-3">
              {upcomingMeetings.length > 0 ? (
                upcomingMeetings.map(meeting => {
                  const otherParticipant = meeting.participants.find(participantId => participantId !== user.id);
                  const participant = otherParticipant ? findUserById(otherParticipant) : null;

                  return (
                    <div key={meeting.id} className="flex items-center justify-between border border-gray-200 rounded-md p-3">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {participant ? participant.name : 'Meeting'}
                        </p>
                        <p className="text-xs text-gray-500">
                          {format(parseISO(meeting.startTime), 'MMM d, p')} - {format(parseISO(meeting.endTime), 'p')}
                        </p>
                      </div>
                      <Badge variant="success">Confirmed</Badge>
                    </div>
                  );
                })
              ) : (
                <div className="text-sm text-gray-500">No confirmed meetings yet.</div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Incoming requests</h2>
            </CardHeader>
            <CardBody className="space-y-3">
              {incomingRequests.length > 0 ? (
                incomingRequests.map(request => {
                  const requester = findUserById(request.requesterId);
                  return (
                    <div key={request.id} className="border border-gray-200 rounded-md p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{requester?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-500">
                            {format(parseISO(request.proposedStart), 'MMM d, p')} - {format(parseISO(request.proposedEnd), 'p')}
                          </p>
                        </div>
                        <Badge variant={request.status === 'pending' ? 'warning' : request.status === 'accepted' ? 'success' : 'error'}>
                          {request.status}
                        </Badge>
                      </div>
                      {request.message && <p className="text-sm text-gray-600">{request.message}</p>}
                      {request.status === 'pending' && (
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" leftIcon={<CheckCircle2 size={16} />} onClick={() => handleUpdateRequestStatus(request.id, 'accepted')}>
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" leftIcon={<XCircle size={16} />} onClick={() => handleUpdateRequestStatus(request.id, 'declined')}>
                            Decline
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-sm text-gray-500">No incoming requests yet.</div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Sent requests</h2>
            </CardHeader>
            <CardBody className="space-y-3">
              {outgoingRequests.length > 0 ? (
                outgoingRequests.map(request => {
                  const recipient = findUserById(request.recipientId);
                  return (
                    <div key={request.id} className="border border-gray-200 rounded-md p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{recipient?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-500">
                            {format(parseISO(request.proposedStart), 'MMM d, p')} - {format(parseISO(request.proposedEnd), 'p')}
                          </p>
                        </div>
                        <Badge variant={request.status === 'pending' ? 'warning' : request.status === 'accepted' ? 'success' : 'error'}>
                          {request.status}
                        </Badge>
                      </div>
                      {request.message && <p className="text-sm text-gray-600">{request.message}</p>}
                    </div>
                  );
                })
              ) : (
                <div className="text-sm text-gray-500">No sent requests yet.</div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </LocalizationProvider>
  );
};
