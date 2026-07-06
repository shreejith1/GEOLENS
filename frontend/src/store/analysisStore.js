import { create } from 'zustand';

const useAnalysisStore = create((set) => ({
  // Current analysis data
  analysisData: null,
  isAnalyzing: false,
  error: null,
  fallbackMode: false,
  
  // Selected location
  selectedLocation: null,
  
  // Active tab
  activeTab: 'map',
  
  // Map state
  mapCenter: null,
  mapBounds: null,
  
  // Chat state
  chatMessages: [],
  sessionId: null,
  
  // Actions
  setAnalysisData: (data) => set({ analysisData: data }),
  setIsAnalyzing: (status) => set({ isAnalyzing: status }),
  setError: (error) => set({ error }),
  setFallbackMode: (mode) => set({ fallbackMode: mode }),
  setSelectedLocation: (location) => set({ selectedLocation: location }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setMapCenter: (center) => set({ mapCenter: center }),
  setMapBounds: (bounds) => set({ mapBounds: bounds }),
  setSessionId: (id) => set({ sessionId: id }),
  
  addChatMessage: (message) => set((state) => ({
    chatMessages: [...state.chatMessages, message]
  })),
  
  replaceChatMessage: (oldContent, newMessage) => set((state) => ({
    chatMessages: state.chatMessages.map(msg => 
      msg.content === oldContent ? newMessage : msg
    )
  })),
  
  clearChatMessages: () => set({ chatMessages: [] }),
  
  reset: () => set({
    analysisData: null,
    isAnalyzing: false,
    error: null,
    selectedLocation: null,
    mapCenter: null,
    mapBounds: null,
    chatMessages: [],
  }),
}));

export default useAnalysisStore;
