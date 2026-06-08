import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  ScreenShare,
  ScreenShareOff,
  Video,
  VideoOff
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';

const SIGNALING_URL = import.meta.env.VITE_SIGNALING_URL || 'ws://localhost:5179';
const RTC_CONFIGURATION: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

type SignalingMessage =
  | { type: 'join'; room: string; userId: string }
  | { type: 'leave'; room: string; userId: string }
  | { type: 'peer-joined'; userId: string }
  | { type: 'peer-left'; userId: string }
  | { type: 'offer'; offer: RTCSessionDescriptionInit }
  | { type: 'answer'; answer: RTCSessionDescriptionInit }
  | { type: 'ice-candidate'; candidate: RTCIceCandidateInit };

export const CallPage: React.FC = () => {
  const { meetingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [callActive, setCallActive] = useState(false);
  const [videoOn, setVideoOn] = useState(true);
  const [audioOn, setAudioOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [status, setStatus] = useState('Waiting for peer...');
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const callActiveRef = useRef(false);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoSenderRef = useRef<RTCRtpSender | null>(null);

  const sendSignal = useCallback((payload: SignalingMessage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const attachStream = (videoElement: HTMLVideoElement | null, stream: MediaStream | null) => {
    if (!videoElement) return;
    videoElement.srcObject = stream;
  };

  const ensurePeerConnection = useCallback(() => {
    if (peerRef.current) return peerRef.current;

    const peer = new RTCPeerConnection(RTC_CONFIGURATION);
    peerRef.current = peer;

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({ type: 'ice-candidate', candidate: event.candidate.toJSON() });
      }
    };

    peer.ontrack = (event) => {
      if (remoteVideoRef.current) {
        attachStream(remoteVideoRef.current, event.streams[0]);
      }
    };

    peer.onconnectionstatechange = () => {
      if (!peer.connectionState) return;
      setStatus(`Connection: ${peer.connectionState}`);
      if (peer.connectionState === 'connected') {
        setRemoteConnected(true);
      }
    };

    return peer;
  }, [sendSignal]);

  const startLocalMedia = useCallback(async () => {
    if (localStreamRef.current) return localStreamRef.current;

    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    localStreamRef.current = stream;
    setVideoOn(true);
    setAudioOn(true);
    attachStream(localVideoRef.current, stream);

    return stream;
  }, []);

  const stopLocalMedia = useCallback(() => {
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    attachStream(localVideoRef.current, null);
  }, []);

  const closePeerConnection = useCallback(() => {
    peerRef.current?.getSenders().forEach(sender => sender.track?.stop());
    peerRef.current?.close();
    peerRef.current = null;
    videoSenderRef.current = null;
    attachStream(remoteVideoRef.current, null);
  }, []);

  const handleOffer = useCallback(async (offer: RTCSessionDescriptionInit) => {
    const peer = ensurePeerConnection();
    const stream = await startLocalMedia();
    stream.getTracks().forEach(track => {
      const sender = peer.addTrack(track, stream);
      if (track.kind === 'video') {
        videoSenderRef.current = sender;
      }
    });

    await peer.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    sendSignal({ type: 'answer', answer });
  }, [ensurePeerConnection, sendSignal, startLocalMedia]);

  const createOffer = useCallback(async () => {
    const peer = ensurePeerConnection();
    const stream = await startLocalMedia();
    stream.getTracks().forEach(track => {
      const sender = peer.addTrack(track, stream);
      if (track.kind === 'video') {
        videoSenderRef.current = sender;
      }
    });

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    sendSignal({ type: 'offer', offer });
  }, [ensurePeerConnection, sendSignal, startLocalMedia]);

  const handleStartCall = useCallback(async () => {
    try {
      setError(null);
      setCallActive(true);
      callActiveRef.current = true;
      setStatus('Starting call...');

      if (pendingOfferRef.current) {
        const offer = pendingOfferRef.current;
        pendingOfferRef.current = null;
        await handleOffer(offer);
        setStatus('Answer sent');
        return;
      }

      if (remoteConnected) {
        await createOffer();
        setStatus('Offer sent');
      } else {
        await startLocalMedia();
        setStatus('Waiting for peer to join...');
      }
    } catch (err) {
      setError('Unable to start call. Check camera or microphone permissions.');
      setCallActive(false);
    }
  }, [createOffer, handleOffer, remoteConnected, startLocalMedia]);

  const handleEndCall = useCallback(() => {
    setCallActive(false);
    callActiveRef.current = false;
    setScreenSharing(false);
    pendingOfferRef.current = null;
    stopLocalMedia();
    closePeerConnection();
    sendSignal({ type: 'leave', room: meetingId || 'unknown', userId: user?.id || 'unknown' });
  }, [closePeerConnection, meetingId, sendSignal, stopLocalMedia, user]);

  const handleToggleVideo = () => {
    const tracks = localStreamRef.current?.getVideoTracks();
    if (!tracks || tracks.length === 0) return;
    const next = !videoOn;
    tracks.forEach(track => {
      track.enabled = next;
    });
    setVideoOn(next);
  };

  const handleToggleAudio = () => {
    const tracks = localStreamRef.current?.getAudioTracks();
    if (!tracks || tracks.length === 0) return;
    const next = !audioOn;
    tracks.forEach(track => {
      track.enabled = next;
    });
    setAudioOn(next);
  };

  const handleToggleScreenShare = async () => {
    if (!callActive) return;

    if (screenSharing) {
      const cameraTrack = localStreamRef.current?.getVideoTracks()[0];
      if (cameraTrack && videoSenderRef.current) {
        await videoSenderRef.current.replaceTrack(cameraTrack);
      }
      screenStreamRef.current?.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
      return;
    }

    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getVideoTracks()[0];
      screenStreamRef.current = screenStream;

      if (videoSenderRef.current) {
        await videoSenderRef.current.replaceTrack(screenTrack);
      }

      screenTrack.onended = () => {
        handleToggleScreenShare();
      };

      setScreenSharing(true);
    } catch (err) {
      setError('Screen sharing failed to start.');
    }
  };

  useEffect(() => {
    if (!meetingId || !user) return;

    const ws = new WebSocket(SIGNALING_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      sendSignal({ type: 'join', room: meetingId, userId: user.id });
      setStatus('Connected to signaling server');
    };

    ws.onmessage = async (event) => {
      try {
        const message: SignalingMessage = JSON.parse(event.data);

        if (message.type === 'peer-joined') {
          setRemoteConnected(true);
          setStatus('Peer joined');
          if (callActiveRef.current) {
            await createOffer();
          }
        }

        if (message.type === 'peer-left') {
          setRemoteConnected(false);
          setStatus('Peer left');
        }

        if (message.type === 'offer') {
          if (!callActiveRef.current) {
            pendingOfferRef.current = message.offer;
            setStatus('Incoming offer. Start call to answer.');
            return;
          }
          await handleOffer(message.offer);
        }

        if (message.type === 'answer') {
          if (peerRef.current) {
            await peerRef.current.setRemoteDescription(new RTCSessionDescription(message.answer));
          }
        }

        if (message.type === 'ice-candidate') {
          if (peerRef.current) {
            await peerRef.current.addIceCandidate(new RTCIceCandidate(message.candidate));
          }
        }
      } catch (err) {
        setError('Signaling message error.');
      }
    };

    ws.onerror = () => {
      setError('Unable to connect to signaling server.');
    };

    ws.onclose = () => {
      setStatus('Signaling server disconnected');
    };

    return () => {
      ws.close();
      wsRef.current = null;
      stopLocalMedia();
      closePeerConnection();
    };
  }, [closePeerConnection, createOffer, handleOffer, meetingId, sendSignal, stopLocalMedia, user]);

  useEffect(() => {
    return () => {
      screenStreamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  if (!user || !meetingId) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Live call</h1>
          <p className="text-gray-600">Meeting {meetingId}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={callActive ? 'success' : 'gray'}>{callActive ? 'Live' : 'Ready'}</Badge>
          <Badge variant={remoteConnected ? 'secondary' : 'warning'}>{remoteConnected ? 'Peer online' : 'Waiting'}</Badge>
          <Button variant="outline" onClick={() => navigate('/calendar')}>
            Back to calendar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-medium text-gray-900">Remote feed</h2>
              <p className="text-sm text-gray-600">{status}</p>
            </div>
            {error && <span className="text-sm text-error-600">{error}</span>}
          </CardHeader>
          <CardBody>
            <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-950/90 min-h-[320px]">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
              {!remoteConnected && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-300">
                  Waiting for participant...
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-medium text-gray-900">Local preview</h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-100 min-h-[200px]">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
              />
              {!callActive && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">
                  Click start to enable camera
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant={callActive ? 'outline' : 'success'}
                leftIcon={<PhoneCall size={16} />}
                onClick={handleStartCall}
                disabled={callActive}
              >
                Start call
              </Button>
              <Button
                variant="error"
                leftIcon={<PhoneOff size={16} />}
                onClick={handleEndCall}
                disabled={!callActive}
              >
                End call
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-medium text-gray-900">Controls</h2>
        </CardHeader>
        <CardBody className="flex flex-wrap items-center gap-3">
          <Button
            variant={videoOn ? 'outline' : 'secondary'}
            leftIcon={videoOn ? <Video size={16} /> : <VideoOff size={16} />}
            onClick={handleToggleVideo}
            disabled={!callActive}
          >
            {videoOn ? 'Video on' : 'Video off'}
          </Button>
          <Button
            variant={audioOn ? 'outline' : 'secondary'}
            leftIcon={audioOn ? <Mic size={16} /> : <MicOff size={16} />}
            onClick={handleToggleAudio}
            disabled={!callActive}
          >
            {audioOn ? 'Audio on' : 'Audio off'}
          </Button>
          <Button
            variant={screenSharing ? 'accent' : 'outline'}
            leftIcon={screenSharing ? <ScreenShareOff size={16} /> : <ScreenShare size={16} />}
            onClick={handleToggleScreenShare}
            disabled={!callActive}
          >
            {screenSharing ? 'Stop share' : 'Share screen'}
          </Button>
        </CardBody>
      </Card>
    </div>
  );
};
