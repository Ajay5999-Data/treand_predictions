
import { useState } from 'react'
import './Chatbot.css'

const API_URL = 'http://127.0.0.1:8000/chat'

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hello! I am FashionAI Assistant. Ask me anything about fashion trends!'
    }
  ])

  const sendMessage = async () => {
    const userMessage = message.trim()

    if (!userMessage || loading) return

    setMessages(prev => [
      ...prev,
      { role: 'user', text: userMessage }
    ])

    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Something went wrong')
      }

      setMessages(prev => [
        ...prev,
        {
          role: 'bot',
          text: data.reply || 'No response received.'
        }
      ])
    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          role: 'bot',
          text: 'Unable to connect to FashionAI. Please check that the backend is running.'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chatbot-container">

      <button
        className="chatbot-toggle"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? '✕' : '💬 FashionAI'}
      </button>

      {isOpen && (
        <div className="chatbot-window">

          <div className="chatbot-header">
            <div>
              <h3>FashionAI Assistant</h3>
              <span>Online • Fashion Trend Expert</span>
            </div>

            <button onClick={() => setIsOpen(false)}>
              ✕
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`chat-message ${item.role}`}
              >
                {item.text}
              </div>
            ))}

            {loading && (
              <div className="chat-message bot">
                FashionAI is typing...
              </div>
            )}
          </div>

          <div className="chatbot-input-area">
            <input
              type="text"
              placeholder="Ask about fashion trends..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') sendMessage()
              }}
            />

            <button
              onClick={sendMessage}
              disabled={loading || !message.trim()}
            >
              Send
            </button>
          </div>

        </div>
      )}

    </div>
  )
}

export default Chatbot
