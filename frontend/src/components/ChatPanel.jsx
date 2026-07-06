import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, Volume2, Loader2, MessageSquare, Globe, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import ReactMarkdown from 'react-markdown';
import useAnalysisStore from '../store/analysisStore';
import { sendChatMessage } from '../lib/api';
import voiceService, { SUPPORTED_LANGUAGES } from '../lib/voiceService';

const ChatPanel = () => {
  const [message, setMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const [speakingMessageId, setSpeakingMessageId] = useState(null);
  const scrollRef = useRef(null);
  
  const { chatMessages, addChatMessage, sessionId, analysisData } = useAnalysisStore();

  useEffect(() => {
    // Initialize voice service with default language
    voiceService.setLanguage(selectedLanguage);
  }, [selectedLanguage]);

  useEffect(() => {
    // Auto-scroll to bottom
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  const handleSend = async () => {
    if (!message.trim() || isSending) return;

    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };

    addChatMessage(userMessage);
    setMessage('');
    setIsSending(true);

    try {
      const context = analysisData ? {
        location: analysisData.location?.display_name,
        dates: analysisData.dates,
        change_percentage: analysisData.stats?.change_percentage,
        ndvi_before: analysisData.ndvi?.before?.stats?.mean,
        ndvi_after: analysisData.ndvi?.after?.stats?.mean,
      } : null;

      const response = await sendChatMessage(sessionId, userMessage.content, context);

      const aiMessage = {
        role: 'assistant',
        content: response.response,
        timestamp: new Date().toISOString(),
      };

      addChatMessage(aiMessage);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
      };
      addChatMessage(errorMessage);
    } finally {
      setIsSending(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      voiceService.stopListening();
      setIsListening(false);
    } else {
      setIsListening(true);
      voiceService.startListening(
        (transcript) => {
          setMessage(transcript);
          setIsListening(false);
        },
        (error) => {
          console.error('Speech recognition error:', error);
          setIsListening(false);
        }
      );
    }
  };

  const handleSpeak = (text, messageId) => {
    if (speakingMessageId === messageId) {
      // Stop speaking
      voiceService.stopSpeaking();
      setSpeakingMessageId(null);
    } else {
      // Start speaking
      voiceService.stopSpeaking(); // Stop any current speech first
      voiceService.speak(text, selectedLanguage);
      setSpeakingMessageId(messageId);
      
      // Auto-reset after speech ends (approximate duration)
      const duration = text.length * 50; // rough estimate: 50ms per character
      setTimeout(() => {
        setSpeakingMessageId(null);
      }, duration);
    }
  };

  const handleLanguageChange = (langCode) => {
    setSelectedLanguage(langCode);
    voiceService.setLanguage(langCode);
    setShowLanguageSelector(false);
  };

  const handleNewChat = () => {
    // Open in new tab
    window.open(window.location.href, '_blank');
  };

  const getCurrentLanguage = () => {
    const lang = SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage);
    return lang ? lang : SUPPORTED_LANGUAGES[0];
  };

  return (
    <div className="h-full flex flex-col glass-card rounded-xl" data-testid="chat-panel">
      {/* Header */}
      <div className="p-4 border-b border-purple-500/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-purple-400" />
            <h2 className="text-lg font-semibold text-white" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              GeoLens AI
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {/* Language Selector */}
            <div className="relative">
              <Button
                data-testid="language-selector-button"
                size="sm"
                variant="outline"
                className="border-purple-500/30 text-purple-400 hover:bg-purple-600/20 gap-2"
                onClick={() => setShowLanguageSelector(!showLanguageSelector)}
              >
                <Globe className="w-4 h-4" />
                <span className="text-sm">{getCurrentLanguage().flag}</span>
              </Button>
              
              {showLanguageSelector && (
                <div className="absolute top-full right-0 mt-2 w-64 glass-card rounded-xl p-2 z-50 max-h-96 overflow-y-auto" data-testid="language-dropdown">
                  <div className="flex items-center justify-between p-2 border-b border-purple-500/20 mb-2">
                    <span className="text-sm text-white font-semibold">Select Language</span>
                    <button onClick={() => setShowLanguageSelector(false)} className="text-gray-400 hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      data-testid={`lang-${lang.code}`}
                      onClick={() => handleLanguageChange(lang.code)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        selectedLanguage === lang.code
                          ? 'bg-purple-600/30 text-white'
                          : 'hover:bg-purple-500/20 text-gray-300'
                      }`}
                    >
                      <span className="mr-2">{lang.flag}</span>
                      <span className="text-sm">{lang.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              data-testid="new-chat-button"
              size="sm"
              variant="outline"
              className="border-purple-500/30 text-purple-400 hover:bg-purple-600/20"
              onClick={handleNewChat}
            >
              New Chat
            </Button>
          </div>
        </div>
        <p className="text-sm text-gray-400 mt-1">Ask me anything about the analysis</p>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto overflow-x-hidden" style={{ maxHeight: 'calc(100vh - 300px)' }} data-testid="chat-messages">
        {chatMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-center">
            <div>
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Start a conversation about your analysis</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                data-testid={`chat-message-${idx}`}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg p-3 ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-purple-600 to-cyan-500 text-white'
                      : 'glass border border-purple-500/20 text-gray-200'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    msg.content === 'loading' ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Analyzing Earth, NDVI and more...</span>
                      </div>
                    ) : (
                      <div className="markdown-content">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                        <Button
                          data-testid={`tts-button-${idx}`}
                          size="sm"
                          variant="ghost"
                          className={`mt-2 ${speakingMessageId === idx ? 'text-red-400 hover:text-red-300' : 'text-purple-400 hover:text-purple-300'}`}
                          onClick={() => handleSpeak(msg.content, idx)}
                        >
                          <Volume2 className="w-4 h-4 mr-1" />
                          {speakingMessageId === idx ? 'Stop' : 'Speak'}
                        </Button>
                      </div>
                    )
                  ) : (
                    <p>{msg.content}</p>
                  )}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-start" data-testid="chat-loading">
                <div className="glass border border-purple-500/20 rounded-lg p-3">
                  <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 border-t border-purple-500/20">
        <div className="flex gap-2">
          <Input
            data-testid="chat-input"
            type="text"
            placeholder="Ask about vegetation, changes, NDVI..."
            className="flex-1 bg-[rgba(26,26,46,0.5)] border-purple-500/30 text-white"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            disabled={isSending}
          />
          
          {voiceService.isSupported() && (
            <Button
              data-testid="voice-input-button"
              size="icon"
              variant="outline"
              className={`border-purple-500/30 ${
                isListening ? 'bg-red-600 text-white pulse-glow' : 'text-purple-400'
              }`}
              onClick={toggleListening}
            >
              <Mic className="w-5 h-5" />
            </Button>
          )}
          
          <Button
            data-testid="send-message-button"
            size="icon"
            className="bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white"
            onClick={handleSend}
            disabled={!message.trim() || isSending}
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
