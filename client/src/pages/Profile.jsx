import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";
import CallModal from "../components/CallModel"; // Fix: Match exact file name case
import "./Profile.css";

const socket = io("http://localhost:5000");

const Profile = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(
    JSON.parse(localStorage.getItem("user")) || {},
  );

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
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Default Avatar Fallback
  const defaultAvatar =
    currentUser.avatar ||
    `https://api.dicebear.com/7.x/bottts/svg?seed=${currentUser.name || "BakBak"}`;

  useEffect(() => {
    if (currentUser._id) {
      socket.emit("register-user", currentUser._id);
    }

    socket.on("receive-message", (newMsg) => {
      setMessages((prev) => [...prev, newMsg]);
    });

    socket.on("message-sent", (newMsg) => {
      setMessages((prev) => [...prev, newMsg]);
    });

    return () => {
      socket.off("receive-message");
      socket.off("message-sent");
    };
  }, [currentUser]);

  // Load Messages on selecting active chat (Includes Authorization Token)
  useEffect(() => {
    if (activeChat && currentUser._id) {
      fetch(
        `http://localhost:5000/api/messages/${currentUser._id}/${activeChat._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
        .then((res) => res.json())
        .then((data) => setMessages(Array.isArray(data) ? data : []))
        .catch(() => setMessages([]));
    }
  }, [activeChat, currentUser, token]);

  // Handle Profile Update (Includes Authorization Token)
  const handleProfileSave = async () => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/users/update/${currentUser._id}`,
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
    } catch (err) {
      alert("Error updating profile!");
    }
  };

  // Search User (Includes Authorization Token)
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      const res = await fetch(
        `http://localhost:5000/api/users/search?query=${searchQuery}`,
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
    } catch (err) {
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
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });
        const audioUrl = URL.createObjectURL(audioBlob);

        socket.emit("send-message", {
          sender: currentUser._id,
          recipient: activeChat._id,
          audioUrl: audioUrl,
          messageType: "audio",
        });
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      alert("Microphone access required!");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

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
                key={index}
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

      {/* CALL MODAL OVERLAY */}
      {callState.isCalling && (
        <CallModal
          socket={socket}
          currentUser={currentUser}
          activeChat={activeChat}
          isVideo={callState.isVideo}
          onClose={() => setCallState({ isCalling: false, isVideo: false })}
        />
      )}
    </div>
  );
};

export default Profile;
