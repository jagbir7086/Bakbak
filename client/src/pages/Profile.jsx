import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import CallModal from "../components/callmodel.jsx";
import { socket, BACKEND_URL } from "../services/socket";
import "./Profile.css";

const Profile = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  });

  // Auth Token
  const token = localStorage.getItem("token");

  // States
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: currentUser.name || "",
    bio: currentUser.bio || "",
    avatar: currentUser.avatar || "",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchedUser, setSearchedUser] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [textMessage, setTextMessage] = useState("");
  const [isFullScreenChat, setIsFullScreenChat] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  // Calls
  const [callState, setCallState] = useState({
    isCalling: false,
    isVideo: false,
  });
  const [incomingCall, setIncomingCall] = useState(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const activeChatRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Default Avatar Fallback
  const defaultAvatar =
    currentUser.avatar ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.name || "BakBak"}`;

  useEffect(() => {
    if (!currentUser._id) return;

    const registerUser = () => {
      socket.emit("register-user", currentUser._id);
    };

    if (!socket.connected) {
      socket.connect();
    } else {
      registerUser();
    }

    const handleReceiveMessage = (newMsg) => {
      const chat = activeChatRef.current;
      if (
        chat &&
        ((newMsg.sender === chat._id && newMsg.recipient === currentUser._id) ||
          (newMsg.sender === currentUser._id && newMsg.recipient === chat._id))
      ) {
        setMessages((prev) => [...prev, newMsg]);
      }
    };

    const handleMessageSent = (newMsg) => {
      const chat = activeChatRef.current;
      if (chat && newMsg.recipient === chat._id) {
        setMessages((prev) => [...prev, newMsg]);
      }
    };

    const handleIncomingCall = (data) => {
      setIncomingCall(data);
    };

    const handleCallEnded = () => {
      setIncomingCall(null);
      setCallState({ isCalling: false, isVideo: false });
    };

    socket.on("connect", registerUser);
    socket.on("receive-message", handleReceiveMessage);
    socket.on("message-sent", handleMessageSent);
    socket.on("incoming-call", handleIncomingCall);
    socket.on("call-ended", handleCallEnded);

    return () => {
      socket.off("connect", registerUser);
      socket.off("receive-message", handleReceiveMessage);
      socket.off("message-sent", handleMessageSent);
      socket.off("incoming-call", handleIncomingCall);
      socket.off("call-ended", handleCallEnded);
    };
  }, [currentUser._id]);

  // Load Messages on selecting active chat (Includes Authorization Token)
  useEffect(() => {
    if (activeChat && currentUser._id) {
      fetch(
        `${BACKEND_URL}/api/messages/${currentUser._id}/${activeChat._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
        .then((res) => {
          if (res.status === 401) {
            localStorage.clear();
            navigate("/");
            return [];
          }
          return res.json();
        })
        .then((data) => setMessages(Array.isArray(data) ? data : []))
        .catch(() => setMessages([]));
    }
  }, [activeChat, currentUser._id, navigate, token]);

  // Handle Profile Update (Includes Authorization Token)
  const handleProfileSave = async () => {
    try {
      const res = await fetch(
        `${BACKEND_URL}/api/users/update/${currentUser._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: formData.name,
            bio: formData.bio,
            avatar: formData.avatar,
          }),
        },
      );

      const data = await res.json();
      if (res.ok) {
        const updatedUser = { ...currentUser, ...data };
        setCurrentUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setIsEditing(false);
        alert("Profile updated successfully!");
      } else {
        alert(data.message || "Failed to update profile");
      }
    } catch {
      alert("Error updating profile!");
    }
  };

  // Search User (Includes Authorization Token)
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      const res = await fetch(
        `${BACKEND_URL}/api/users/search?query=${encodeURIComponent(searchQuery.trim())}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const data = await res.json();
      if (res.ok && data) {
        setSearchedUser(Array.isArray(data) ? data[0] : data);
      } else {
        alert("User not found!");
        setSearchedUser(null);
      }
    } catch {
      alert("Error searching user!");
    }
  };

  // Send Message
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!textMessage.trim() || !activeChat) return;

    socket.emit("send-message", {
      sender: currentUser._id,
      recipient: activeChat._id,
      text: textMessage,
      messageType: "text",
    });

    setTextMessage("");
  };

  // Record Voice Message
  const startRecording = async () => {
    if (!activeChat) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });
        const reader = new FileReader();
        reader.onloadend = () => {
          socket.emit("send-message", {
            sender: currentUser._id,
            recipient: activeChat._id,
            audioUrl: reader.result,
            messageType: "audio",
          });
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch {
      alert("Microphone access required!");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleLogout = () => {
    socket.disconnect();
    localStorage.clear();
    navigate("/");
  };

  const handleCloseCall = useCallback(() => {
    setCallState({ isCalling: false, isVideo: false });
    setIncomingCall(null);
  }, []);

  return (
    <div
      className={`app-wrapper ${isFullScreenChat ? "fullscreen-active" : ""}`}
    >
      {/* LEFT SIDE: USER PROFILE */}
      {!isFullScreenChat && (
        <aside className="profile-sidebar">
          <div className="profile-banner">
            <button className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
            {!isEditing ? (
              <button className="btn-edit" onClick={() => setIsEditing(true)}>
                Edit
              </button>
            ) : (
              <div className="edit-btn-group">
                <button
                  className="btn-cancel"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </button>
                <button className="btn-save" onClick={handleProfileSave}>
                  Save
                </button>
              </div>
            )}
          </div>

          <div className="profile-content">
            <img
              src={isEditing ? formData.avatar || defaultAvatar : defaultAvatar}
              alt="Avatar"
              className="profile-avatar"
            />

            {!isEditing ? (
              <div className="user-details">
                <h2>{currentUser.name || "BakBak User"}</h2>
                <span className="user-id">
                  {currentUser.customId ||
                    currentUser.systemUserId ||
                    "#BAK001"}
                </span>
                <p className="user-email">{currentUser.email}</p>
                <p className="user-bio">
                  {currentUser.bio || "Hey there! I am using BakBak."}
                </p>
              </div>
            ) : (
              <div className="edit-form">
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    placeholder="Enter full name"
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Avatar Image URL</label>
                  <input
                    type="text"
                    value={formData.avatar}
                    placeholder="Paste image URL"
                    onChange={(e) =>
                      setFormData({ ...formData, avatar: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Bio / About</label>
                  <textarea
                    value={formData.bio}
                    placeholder="Write something about yourself..."
                    onChange={(e) =>
                      setFormData({ ...formData, bio: e.target.value })
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* MIDDLE: CHAT & FULLSCREEN SECTION */}
      <main className="chat-section">
        <div className="chat-window">
          <header className="chat-header">
            {activeChat ? (
              <>
                <div className="header-info">
                  <img
                    src={
                      activeChat.avatar ||
                      `https://api.dicebear.com/7.x/bottts/svg?seed=${activeChat.name}`
                    }
                    alt=""
                  />
                  <div>
                    <h4>{activeChat.name}</h4>
                    <span>
                      {activeChat.customId || activeChat.systemUserId}
                    </span>
                  </div>
                </div>

                <div className="header-controls">
                  <button
                    onClick={() =>
                      setCallState({ isCalling: true, isVideo: false })
                    }
                  >
                    📞 Voice
                  </button>
                  <button
                    onClick={() =>
                      setCallState({ isCalling: true, isVideo: true })
                    }
                  >
                    📹 Video
                  </button>
                  <button
                    onClick={() => setIsFullScreenChat(!isFullScreenChat)}
                  >
                    {isFullScreenChat
                      ? "Exit Fullscreen ↙"
                      : "Fullscreen Chat ↗"}
                  </button>
                </div>
              </>
            ) : (
              <h4>Select a contact to start BakBak messaging</h4>
            )}
          </header>

          <div className="messages-area">
            {messages.map((msg, index) => (
              <div
                key={msg._id || index}
                className={`message-bubble ${
                  msg.sender === currentUser._id ? "sent" : "received"
                }`}
              >
                {msg.messageType === "text" ? (
                  <p>{msg.text}</p>
                ) : (
                  <audio controls src={msg.audioUrl}></audio>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {activeChat && (
            <form className="chat-input-bar" onSubmit={handleSendMessage}>
              <input
                type="text"
                placeholder="Type a message..."
                value={textMessage}
                onChange={(e) => setTextMessage(e.target.value)}
              />
              <button
                type="button"
                className={`btn-voice ${isRecording ? "recording" : ""}`}
                onClick={isRecording ? stopRecording : startRecording}
              >
                🎙️
              </button>
              <button type="submit" className="btn-send">
                Send
              </button>
            </form>
          )}
        </div>
      </main>

      {/* RIGHT SIDE: SEARCH & ADD FRIEND */}
      {!isFullScreenChat && (
        <aside className="search-sidebar">
          <h3>Search Member</h3>
          <div className="search-box">
            <input
              type="text"
              placeholder="Search by Email or User ID"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
              }}
            />
            <button onClick={handleSearch}>Search</button>
          </div>

          {searchedUser && (
            <div className="searched-card">
              <img
                src={
                  searchedUser.avatar ||
                  `https://api.dicebear.com/7.x/bottts/svg?seed=${searchedUser.name}`
                }
                alt=""
              />
              <div>
                <h4>{searchedUser.name}</h4>
                <p>{searchedUser.customId || searchedUser.systemUserId}</p>
              </div>
              <button onClick={() => setActiveChat(searchedUser)}>Chat</button>
            </div>
          )}
        </aside>
      )}

      {/* INCOMING CALL PROMPT */}
      {incomingCall && !callState.isCalling && (
        <div className="incoming-call-banner">
          <p>
            {incomingCall.isVideo ? "📹" : "📞"} Incoming{" "}
            {incomingCall.isVideo ? "Video" : "Voice"} Call from{" "}
            <strong>{incomingCall.name}</strong>
          </p>
          <div className="incoming-call-actions">
            <button
              className="btn-save"
              onClick={() =>
                setCallState({ isCalling: true, isVideo: incomingCall.isVideo })
              }
            >
              Accept
            </button>
            <button
              className="btn-logout"
              onClick={() => {
                socket.emit("end-call", { to: incomingCall.from });
                setIncomingCall(null);
              }}
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {/* CALL MODAL OVERLAY */}
      {callState.isCalling && (
        <CallModal
          socket={socket}
          currentUser={currentUser}
          activeChat={activeChat}
          incomingCall={incomingCall}
          isVideo={callState.isVideo}
          onClose={handleCloseCall}
        />
      )}
    </div>
  );
};

export default Profile;
