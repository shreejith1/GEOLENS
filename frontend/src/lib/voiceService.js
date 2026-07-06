// Multilingual voice service for speech recognition and synthesis

// Only languages with reliable browser TTS support
const SUPPORTED_LANGUAGES = [
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
  { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
  { code: 'es-ES', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr-FR', name: 'French', flag: '🇫🇷' },
  { code: 'de-DE', name: 'German', flag: '🇩🇪' },
  { code: 'it-IT', name: 'Italian', flag: '🇮🇹' },
  { code: 'pt-PT', name: 'Portuguese', flag: '🇵🇹' },
  { code: 'ja-JP', name: 'Japanese', flag: '🇯🇵' },
  { code: 'zh-CN', name: 'Chinese', flag: '🇨🇳' },
  { code: 'hi-IN', name: 'Hindi', flag: '🇮🇳' },
];

class VoiceService {
  constructor() {
    this.recognition = null;
    this.synthesis = window.speechSynthesis;
    this.currentLanguage = 'en-US';
    this.isListening = false;
    this.initRecognition();
  }

  initRecognition() {
    if ('webkitSpeechRecognition' in window) {
      this.recognition = new window.webkitSpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
    } else if ('SpeechRecognition' in window) {
      this.recognition = new window.SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
    }
  }

  setLanguage(langCode) {
    this.currentLanguage = langCode;
    if (this.recognition) {
      this.recognition.lang = langCode;
    }
  }

  getLanguages() {
    return SUPPORTED_LANGUAGES;
  }

  startListening(onResult, onError) {
    if (!this.recognition) {
      onError(new Error('Speech recognition not supported'));
      return;
    }

    // Stop any existing recognition first
    try {
      this.recognition.stop();
    } catch (e) {
      // Ignore errors from stopping
    }

    this.recognition.lang = this.currentLanguage;
    
    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      this.isListening = false;
      onResult(transcript);
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      onError(event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
    };

    this.recognition.onstart = () => {
      this.isListening = true;
    };

    // Small delay before starting to ensure clean state
    setTimeout(() => {
      try {
        this.recognition.start();
        this.isListening = true;
      } catch (error) {
        this.isListening = false;
        onError(error);
      }
    }, 100);
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  speak(text, lang = null) {
    if (!this.synthesis) return;

    // Cancel any ongoing speech
    this.synthesis.cancel();

    const targetLang = lang || this.currentLanguage;
    
    // Wait for voices to load
    const speakWithVoice = () => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang;
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      // Find best matching voice for the language
      const voices = this.synthesis.getVoices();
      
      // Try exact match first
      let voice = voices.find(v => v.lang === targetLang);
      
      // Try language code match (e.g., 'en' from 'en-US')
      if (!voice) {
        const langCode = targetLang.split('-')[0];
        voice = voices.find(v => v.lang.startsWith(langCode));
      }
      
      if (voice) {
        utterance.voice = voice;
        console.log(`Using voice: ${voice.name} for ${targetLang}`);
      } else {
        console.warn(`No voice found for ${targetLang}, using default`);
      }

      this.synthesis.speak(utterance);
    };

    // Ensure voices are loaded
    if (this.synthesis.getVoices().length === 0) {
      this.synthesis.onvoiceschanged = () => {
        speakWithVoice();
      };
    } else {
      speakWithVoice();
    }
  }

  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
  }

  isSupported() {
    return !!this.recognition && !!this.synthesis;
  }
}

export default new VoiceService();
export { SUPPORTED_LANGUAGES };
