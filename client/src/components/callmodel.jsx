import React, { useEffect, useRef } from "react";
import Peer from "simple-peer";

const CallModal = ({ socket, currentUser, activeChat, isVideo, onClose }) => {
  const userVideo = useRef();
  const partnerVideo = useRef();

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: isVideo, audio: true })
      .then((stream) => {
        if (userVideo.current) userVideo.current.srcObject = stream;

        const peer = new Peer({ initiator: true, trickle: false, stream });

        peer.on("signal", (data) => {
          socket.emit("call-user", {
            userToCall: activeChat._id,
            signalData: data,
            from: currentUser._id,
            name: currentUser.name,
            isVideo,
          });
        });

        socket.on("call-accepted", (signal) => {
          peer.signal(signal);
        });

        peer.on("stream", (partnerStream) => {
          if (partnerVideo.current)
            partnerVideo.current.srcObject = partnerStream;
        });
      });
  }, [activeChat, currentUser, isVideo, socket]);

  return (
    <div style={styles.overlay}>
      <div style={styles.window}>
        <h3>In Call with {activeChat?.name}</h3>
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
        <button onClick={onClose} style={styles.endBtn}>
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

export default CallModal;
