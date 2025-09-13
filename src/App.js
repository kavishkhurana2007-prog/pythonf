import React, { useState, useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import "./App.css";

// Custom code block with copy button
const CodeBlock = ({ inline, className, children, ...props }) => {
  const match = /language-(\w+)/.exec(className || "");
  const codeText = String(children).replace(/\n$/, "");

  const handleCopy = () => navigator.clipboard.writeText(codeText);

  return !inline && match ? (
    <div className="code-block">
      <button onClick={handleCopy} className="copy-code-btn">
        Copy
      </button>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={match[1]}
        PreTag="div"
        {...props}
      >
        {codeText}
      </SyntaxHighlighter>
    </div>
  ) : (
    <code className={className} {...props}>
      {children}
    </code>
  );
};

function App() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [theme, setTheme] = useState("dark");
  const messageAreaRef = useRef(null);

  useEffect(() => {
    setMessages([
      {
        id: uuidv4(),
        text: "👋 Hello! I’m your Python Tutor Bot. Ask me anything!",
        sender: "bot",
      },
    ]);
  }, []);

  useEffect(() => {
    if (messageAreaRef.current) {
      messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
  }, [theme]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    const userMessage = { id: uuidv4(), text: prompt, sender: "user" };
    const botMessageId = uuidv4();
    const newBotMessage = { id: botMessageId, text: "", sender: "bot" };

    setMessages((prev) => [...prev, userMessage, newBotMessage]);
    setPrompt("");
    setIsLoading(true);

    try {
      const response = await fetch("https://python-zcbn.onrender.com/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt }),
      });

      if (!response.body) return;
      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunks = value.split("data: ").filter((c) => c.trim());
        for (const chunk of chunks) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === botMessageId
                ? { ...msg, text: msg.text + chunk.trim() }
                : msg
            )
          );
        }
      }
    } catch (err) {
      console.error("Error:", err);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMessageId
            ? { ...msg, text: "⚠️ Error: Backend not responding." }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="App">
      {/* ===== Header ===== */}
      <header className="App-header">
        <h1>🐍 Python Tutor Bot</h1>
        <button
          className="theme-toggle"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </button>
      </header>

      {/* ===== Chat Area ===== */}
      <main className="chat-container">
        <div className="message-area" ref={messageAreaRef}>
          {messages.map((msg, i) => (
            <div key={msg.id} className={`message-row ${msg.sender}`}>
              <div className="message-bubble">
                <ReactMarkdown
                  children={msg.text}
                  remarkPlugins={[remarkGfm]}
                  components={{ code: CodeBlock }}
                />
                {isLoading &&
                  msg.sender === "bot" &&
                  i === messages.length - 1 && (
                    <span className="typing-cursor"></span>
                  )}
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* ===== Input Bar ===== */}
      <form onSubmit={handleSubmit} className="input-form">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Type your question..."
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading}>
          ➤
        </button>
      </form>
    </div>
  );
}

export default App;
