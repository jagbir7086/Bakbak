import { useEffect, useRef } from "react";
import Peer from "simple-peer";

const ICE_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

const CallModel = ({
  socket,
  currentUser,
  activeChat,
  incomingCall,
  isVideo,
  onClose,
}) => {
  const userVideo = useRef();
  const partnerVideo = useRef();
  const peerRef = useRef(null);
  const streamRef = useRef(null);

  const peerName = incomingCall ? incomingCall.name : activeChat?.name;
  const peerUserId = incomingCall ? incomingCall.from : activeChat?._id;

  useEffect(() => {
    let isMounted = true;

    const handleCallAccepted = (signal) => {
      peerRef.current?.signal(signal);
    };

    const handleCallEnded = () => {
      onClose();
    };

    navigator.mediaDevices
      .getUserMedia({ video: isVideo, audio: true })
      .then((stream) => {
        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (userVideo.current) userVideo.current.srcObject = stream;

        const peer = new Peer({
          initiator: !incomingCall,
          trickle: false,
          stream,
          config: ICE_CONFIG,
        });
        peerRef.current = peer;

        peer.on("signal", (data) => {
          if (incomingCall) {
            socket.emit("answer-call", {
              signal: data,
              to: incomingCall.from,
            });
          } else if (activeChat?._id) {
            socket.emit("call-user", {
              userToCall: activeChat._id,
              signalData: data,
              from: currentUser._id,
              name: currentUser.name,
              isVideo,
            });
          }
        });

        peer.on("stream", (partnerStream) => {
          if (partnerVideo.current)
            partnerVideo.current.srcObject = partnerStream;
        });

        peer.on("error", () => {
          onClose();
        });

        if (incomingCall) {
          peer.signal(incomingCall.signal);
        } else {
          socket.on("call-accepted", handleCallAccepted);
        }

        socket.on("call-ended", handleCallEnded);
      })
      .catch(() => {
        alert("Camera/Microphone permission is required for calling!");
        onClose();
      });

    return () => {
      isMounted = false;
      socket.off("call-accepted", handleCallAccepted);
      socket.off("call-ended", handleCallEnded);
      peerRef.current?.destroy();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [activeChat, currentUser, incomingCall, isVideo, onClose, socket]);

  const handleEndCall = () => {
    if (peerUserId) {
      socket.emit("end-call", { to: peerUserId });
    }
    onClose();
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.window}>
        <h3>In Call with {peerName}</h3>
        <div style={styles.videoGrid}>
          <video
            playsInline
            autoPlay
            ref={userVideo}
            muted
            style={styles.video}
          />
          <video playsInline autoPlay ref={partnerVideo} style={styles.video} />
        </div>
        <button onClick={handleEndCall} style={styles.endBtn}>
          End Call
        </button>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.85)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
  },
  window: {
    background: "#111827",
    padding: "20px",
    borderRadius: "16px",
    textAlign: "center",
    color: "#fff",
  },
  videoGrid: { display: "flex", gap: "10px", margin: "20px 0" },
  video: {
    width: "240px",
    height: "180px",
    borderRadius: "8px",
    background: "#000",
  },
  endBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: "8px 20px",
    borderRadius: "8px",
    cursor: "pointer",
  },
};

export default CallModel;
