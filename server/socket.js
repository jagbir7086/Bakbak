const Message = require("./models/Message");

module.exports = function (io, onlineUsers) {
  io.on("connection", (socket) => {
    console.log("Socket Connected:", socket.id);

    // Register Logged-in User
    socket.on("register-user", (userId) => {
      if (!userId) return;
      onlineUsers.set(userId, socket.id);
      io.emit("get-online-users", Array.from(onlineUsers.keys()));
    });

    // Real-Time Messaging & DB Save
    socket.on(
      "send-message",
      async ({ sender, recipient, text, audioUrl, messageType }) => {
        try {
          if (!sender || !recipient) return;
          const newMessage = new Message({
            sender,
            recipient,
            text,
            audioUrl,
            messageType,
          });
          await newMessage.save();

          const recipientSocketId = onlineUsers.get(recipient);
          if (recipientSocketId) {
            io.to(recipientSocketId).emit("receive-message", newMessage);
          }
          socket.emit("message-sent", newMessage);
        } catch (err) {
          console.error("Socket message error:", err);
        }
      },
    );

    // WebRTC Calling Signaling
    socket.on(
      "call-user",
      ({ userToCall, signalData, from, name, isVideo }) => {
        const recipientSocketId = onlineUsers.get(userToCall);
        if (recipientSocketId) {
          io.to(recipientSocketId).emit("incoming-call", {
            signal: signalData,
            from,
            name,
            isVideo,
          });
        }
      },
    );

    socket.on("answer-call", (data) => {
      const callerSocketId = onlineUsers.get(data.to);
      if (callerSocketId) {
        io.to(callerSocketId).emit("call-accepted", data.signal);
      }
    });

    socket.on("end-call", ({ to }) => {
      const targetSocketId = onlineUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit("call-ended");
      }
    });

    socket.on("disconnect", () => {
      for (let [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          onlineUsers.delete(userId);
          break;
        }
      }
      io.emit("get-online-users", Array.from(onlineUsers.keys()));
    });
  });
};
