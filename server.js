// ======= server.js (Node.js + Express + Socket.IO) =======
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");


// Socket connection
io.on("connection", (socket) => {
  console.log("New user connected:", socket.id);

  socket.on("join", ({ username }) => {
    users[socket.id] = { username, group: null };
    broadcastGroupList();
  });

  socket.on("createOrJoinGroup", ({ groupName, password }) => {
    const user = users[socket.id];
    if (!user) return;

    // If already in group, remove from old group first
    if (user.group && groups[user.group]) {
      groups[user.group].users.delete(socket.id);
      emitGroupUserList(user.group);
      if (groups[user.group].users.size === 0) delete groups[user.group];
    }

    if (!groups[groupName]) {
      groups[groupName] = { password, users: new Set() };
    } else if (groups[groupName].password !== password) {
      socket.emit("errorMessage", "Incorrect group password.");
      return;
    }

    groups[groupName].users.add(socket.id);
    users[socket.id].group = groupName;

    socket.emit("joinedGroup", groupName);
    emitGroupUserList(groupName);
    broadcastGroupList();
  });

  socket.on("message", (msg) => {
    const user = users[socket.id];
    if (!user || !user.group) return;

    const message = { username: user.username, text: msg };

    for (let id of groups[user.group].users) {
      io.to(id).emit("message", message);
    }
  });

});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
