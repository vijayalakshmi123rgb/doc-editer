require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");

const { Server } = require("socket.io");

const Document = require("./models/Document");

const app = express();

app.use(
  cors({
    origin: "*"
  })
);

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected");
  })
  .catch((err) => {
    console.log(err);
  });

const defaultValue = "";

io.on("connection", (socket) => {

  console.log("User Connected");

  socket.on(
    "get-document",
    async (documentId) => {

      const document =
        await findOrCreateDocument(
          documentId
        );

      socket.join(documentId);

      socket.emit(
        "load-document",
        document.data
      );

      socket.on(
        "send-changes",
        (delta) => {

          socket.broadcast
            .to(documentId)
            .emit(
              "receive-changes",
              delta
            );

        }
      );

      socket.on(
        "save-document",
        async (data) => {

          await Document.findByIdAndUpdate(
            documentId,
            {
              data
            }
          );

        }
      );
    }
  );

  socket.on(
    "disconnect",
    () => {
      console.log(
        "User Disconnected"
      );
    }
  );
});

async function findOrCreateDocument(id) {

  if (id == null) return;

  const document =
    await Document.findById(id);

  if (document) return document;

  return await Document.create({
    _id: id,
    data: defaultValue
  });
}

app.get("/", (req, res) => {
  res.send(
    "Collaborative Editor API Running"
  );
});

server.listen(
  process.env.PORT,
  () => {
    console.log(
      `Server running on port ${process.env.PORT}`
    );
  }
);