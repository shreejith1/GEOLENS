import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Mic, Globe, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { createStars } from '../lib/utils';
import { searchPlaces } from '../lib/api';
import useAnalysisStore from '../store/analysisStore';
import voiceService, { SUPPORTED_LANGUAGES } from '../lib/voiceService';

const LandingPage = ({ onStartAnalysis }) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [stars] = useState(() => createStars(100));
  const [isListening, setIsListening] = useState(false);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en-US');
  const { setSelectedLocation } = useAnalysisStore();

  useEffect(() => {
    // Initialize voice service
    voiceService.setLanguage(selectedLanguage);
  }, [selectedLanguage]);

  useEffect(() => {
    const searchDebounce = setTimeout(async () => {
      if (query.length >= 2) {
        try {
          const results = await searchPlaces(query, 5);
          setSearchResults(results);
          setShowDropdown(true);
        } catch (error) {
          console.error('Search error:', error);
        }
      } else {
        setSearchResults([]);
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(searchDebounce);
  }, [query]);

  const handleSelect = (place) => {
    setSelectedLocation(place);
    setQuery('');
    setShowDropdown(false);
    onStartAnalysis(place);
  };

  const handleAnalyze = () => {
    if (query.length >= 2) {
      onStartAnalysis({ location_name: query });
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
          setQuery(transcript);
          setIsListening(false);
        },
        (error) => {
          console.error('Speech error:', error);
          setIsListening(false);
        }
      );
    }
  };

  const handleLanguageChange = (langCode) => {
    setSelectedLanguage(langCode);
    voiceService.setLanguage(langCode);
    setShowLanguageSelector(false);
  };

  const getCurrentLanguage = () => {
    const lang = SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage);
    return lang ? lang : SUPPORTED_LANGUAGES[0];
  };

  return (
    <div className="relative min-h-screen cosmic-bg flex items-center justify-center overflow-hidden">
      {/* Animated stars background */}
      <div className="stars absolute inset-0">
        {stars.map((star) => (
          <div
            key={star.id}
            className="star"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: `${star.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Main content */}
      <div className="relative z-10 max-w-4xl w-full mx-auto px-6">
        {/* Hero section */}
        <div className="text-center mb-12 float-animation">
          <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 glass rounded-full">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-purple-300 font-medium">Multi-modal Earth Analyst</span>
          </div>
          
          <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-cyan-400 to-purple-400"
            style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            GeoLens
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-2xl mx-auto"
            style={{ fontFamily: 'Manrope, sans-serif' }}>
            Analyze Earth&apos;s changes with satellite imagery, NDVI vegetation analysis, and AI-powered insights
          </p>
        </div>

        {/* Features - MOVED ABOVE SEARCH */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {[
            { title: 'Satellite Imagery', desc: 'Before/After visualization from Sentinel Hub' },
            { title: 'NDVI Analysis', desc: 'Vegetation health and change detection' },
            { title: 'AI Insights', desc: 'Gemini-powered analysis and chat' },
          ].map((feature, idx) => (
            <div key={idx} className="glass-card rounded-xl p-6 text-center hover:border-purple-500/50 transition-all">
              <h3 className="text-lg font-semibold text-purple-300 mb-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {feature.title}
              </h3>
              <p className="text-sm text-gray-400">{feature.desc}</p>
            </div>
          ))}
        </div>

        {/* Search bar */}
        <div className="relative max-w-2xl mx-auto" data-testid="landing-search-container">
          <div className="glass-card rounded-2xl p-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  data-testid="landing-search-input"
                  type="text"
                  placeholder="Analyze forest changes in Dharwad, Show NDVI of New York, Urban expansion around Dubai..."
                  className="pl-12 pr-4 py-6 bg-[rgba(26,26,46,0.5)] border-purple-500/30 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 rounded-xl text-base"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
                />
              </div>
              
              {/* Language Selector */}
              {voiceService.isSupported() && (
                <div className="relative">
                  <Button
                    data-testid="landing-language-selector"
                    onClick={() => setShowLanguageSelector(!showLanguageSelector)}
                    className="px-6 py-6 bg-[rgba(26,26,46,0.5)] border border-purple-500/30 text-purple-400 hover:bg-purple-600/20 rounded-xl"
                  >
                    <Globe className="w-5 h-5 mr-2" />
                    <span className="text-lg">{getCurrentLanguage().flag}</span>
                  </Button>
                  
                  {showLanguageSelector && (
                    <div className="absolute top-full right-0 mt-2 w-64 glass-card rounded-xl p-2 z-[99999] max-h-96 overflow-y-auto" data-testid="landing-language-dropdown">
                      <div className="flex items-center justify-between p-2 border-b border-purple-500/20 mb-2">
                        <span className="text-sm text-white font-semibold">Select Language</span>
                        <button onClick={() => setShowLanguageSelector(false)} className="text-gray-400 hover:text-white">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      {SUPPORTED_LANGUAGES.map((lang) => (
                        <button
                          key={lang.code}
                          data-testid={`landing-lang-${lang.code}`}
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
              )}

              {voiceService.isSupported() && (
                <Button
                  data-testid="landing-voice-button"
                  onClick={toggleListening}
                  className={`px-6 py-6 rounded-xl font-semibold transition-all ${
                    isListening 
                      ? 'bg-red-600 hover:bg-red-500 text-white pulse-glow' 
                      : 'bg-[rgba(26,26,46,0.5)] border border-purple-500/30 text-purple-400 hover:bg-purple-600/20'
                  }`}
                >
                  <Mic className="w-5 h-5" />
                </Button>
              )}
              
              <Button
                data-testid="landing-analyze-button"
                onClick={handleAnalyze}
                disabled={query.length < 2}
                className="px-8 py-6 bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-white font-semibold rounded-xl glow-purple transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Analyze
              </Button>
            </div>
          </div>

          {/* Search dropdown */}
          {showDropdown && searchResults.length > 0 && (
            <div className="absolute top-full mt-2 w-full glass-card rounded-xl p-2 z-50 max-h-80 overflow-y-auto" data-testid="search-dropdown">
              {searchResults.map((place, idx) => (
                <button
                  key={idx}
                  data-testid={`search-result-${idx}`}
                  onClick={() => handleSelect(place)}
                  className="w-full text-left px-4 py-3 hover:bg-purple-500/20 rounded-lg transition-colors"
                >
                  <div className="text-white font-medium">{place.display_name}</div>
                  <div className="text-sm text-gray-400 mt-1">
                    {place.lat.toFixed(4)}, {place.lon.toFixed(4)} • {place.type}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LandingPage;
