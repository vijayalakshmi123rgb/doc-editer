import React, {
  useCallback,
  useEffect,
  useState
} from "react";

import Quill from "quill";
import "quill/dist/quill.snow.css";

import socket from "./socket";

import { useParams } from "react-router-dom";

const SAVE_INTERVAL_MS = 2000;

export default function TextEditor() {

  const { id } = useParams();

  const [quill, setQuill] = useState();

  // Load Document
  useEffect(() => {

    if (
      socket == null ||
      quill == null
    )
      return;

    socket.once(
      "load-document",
      document => {

        if (!document) {
          quill.setText("");
        } else {
          quill.setContents(document);
        }

        quill.enable();
      }
    );

    socket.emit(
      "get-document",
      id
    );

  }, [quill, id]);

  // Receive Changes
  useEffect(() => {

    if (
      socket == null ||
      quill == null
    )
      return;

    const handler = delta => {
      quill.updateContents(delta);
    };

    socket.on(
      "receive-changes",
      handler
    );

    return () => {
      socket.off(
        "receive-changes",
        handler
      );
    };

  }, [quill]);

  // Send Changes
  useEffect(() => {

    if (
      socket == null ||
      quill == null
    )
      return;

    const handler = (
      delta,
      oldDelta,
      source
    ) => {

      if (source !== "user")
        return;

      socket.emit(
        "send-changes",
        delta
      );
    };

    quill.on(
      "text-change",
      handler
    );

    return () => {
      quill.off(
        "text-change",
        handler
      );
    };

  }, [quill]);

  // Auto Save
  useEffect(() => {

    if (
      socket == null ||
      quill == null
    )
      return;

    const interval = setInterval(() => {

      socket.emit(
        "save-document",
        quill.getContents()
      );

    }, SAVE_INTERVAL_MS);

    return () => {
      clearInterval(interval);
    };

  }, [quill]);

  // Create Editor
  const wrapperRef =
    useCallback(wrapper => {

      if (wrapper == null)
        return;

      wrapper.innerHTML = "";

      const editor =
        document.createElement(
          "div"
        );

      wrapper.append(editor);

      const q = new Quill(
        editor,
        {
          theme: "snow",
          modules: {
            toolbar: [
              [{ header: [1, 2, 3, false] }],
              ["bold", "italic", "underline"],
              [{ list: "ordered" }],
              [{ list: "bullet" }],
              ["link", "image"],
              ["clean"]
            ]
          }
        }
      );

      q.disable();

      q.setText(
        "Loading..."
      );

      setQuill(q);

    }, []);

  return (
    <div
      className="editor-container"
      ref={wrapperRef}
    />
  );
}