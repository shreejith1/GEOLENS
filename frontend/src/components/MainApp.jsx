import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Loader2, AlertCircle, Map, BarChart3, Leaf } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';
import ChatPanel from './ChatPanel';
import MapView from './MapView';
import AnalyticsView from './AnalyticsView';
import NDVIView from './NDVIView';
import useAnalysisStore from '../store/analysisStore';
import { getAnalysisPreview, runAnalysis, checkHealth } from '../lib/api';
import { v4 as uuidv4 } from 'uuid';

const MainApp = ({ initialQuery }) => {
  const {
    isAnalyzing,
    setIsAnalyzing,
    setAnalysisData,
    setError,
    error,
    fallbackMode,
    setFallbackMode,
    setMapCenter,
    setMapBounds,
    setSessionId,
    addChatMessage,
    replaceChatMessage,
    activeTab,
    setActiveTab,
  } = useAnalysisStore();

  useEffect(() => {
    // Initialize session
    setSessionId(uuidv4());

    // Check backend health
    checkHealth()
      .then((health) => {
        setFallbackMode(health.fallback_mode);
        if (health.fallback_mode) {
          setError('Running in fallback mode - using demo data');
        }
      })
      .catch(() => {
        setError('Unable to connect to backend');
      });

    // Start analysis if initialQuery provided
    if (initialQuery) {
      handleAnalyze(initialQuery);
    }
  }, []);

  const handleAnalyze = async (query) => {
    setIsAnalyzing(true);
    setError(null);
    setAnalysisData(null);

    try {
      const userQueryText = query.location_name || query.display_name || `${query.lat}, ${query.lon}`;
      
      // Add user query ONCE
      addChatMessage({
        role: 'user',
        content: `Analyze ${userQueryText}`,
        timestamp: new Date().toISOString(),
      });

      // Add ONE loading message
      addChatMessage({
        role: 'assistant',
        content: 'loading',  // Special flag for loading indicator
        timestamp: new Date().toISOString(),
      });

      // Prepare analysis params
      const params = {};
      if (query.lat && query.lon) {
        params.lat = query.lat;
        params.lon = query.lon;
        params.location_name = query.display_name || '';
        
        // Set map center immediately
        setMapCenter({ lat: query.lat, lon: query.lon });
        
        // Get preview
        const preview = await getAnalysisPreview(query.lat, query.lon);
        setMapBounds(preview.bbox);
      } else if (query.location_name) {
        params.location_name = query.location_name;
      }

      // Run full analysis
      const result = await runAnalysis(params);

      if (result.status === 'COMPLETE' && result.data) {
        setAnalysisData(result.data);
        
        // Set map state
        if (result.data.location) {
          setMapCenter({
            lat: result.data.location.lat,
            lon: result.data.location.lon,
          });
        }
        if (result.data.bounds) {
          setMapBounds(result.data.bounds);
        }

        // Replace loading message with completion message
        replaceChatMessage('loading', {
          role: 'assistant',
          content: `Great! I've analyzed ${result.data.location.display_name}. I found ${result.data.stats.change_percentage.toFixed(1)}% land cover change. The vegetation ${(result.data.ndvi.after.stats.mean - result.data.ndvi.before.stats.mean) > 0 ? 'improved' : 'declined'} over this period. Check out the maps and charts above for detailed insights!`,
          timestamp: new Date().toISOString(),
        });

        // Check fallback mode
        if (result.data.meta.fallback) {
          setFallbackMode(true);
          setError('Using demo data - Sentinel Hub unavailable');
        }
      } else {
        throw new Error('Analysis failed or incomplete');
      }
    } catch (err) {
      console.error('Analysis error:', err);
      const errorMsg = err.response?.data?.detail || err.message || 'Analysis failed';
      setError(errorMsg);
      
      // Error message already set in state
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="h-screen flex cosmic-bg" data-testid="main-app">
      {/* Left Panel - Chat */}
      <div className="w-[35%] border-r border-purple-500/20 p-4" data-testid="left-panel">
        <ChatPanel />
      </div>

      {/* Right Panel - Tabs */}
      <div className="flex-1 p-4" data-testid="right-panel">
        <div className="h-full glass-card rounded-xl p-4">
          {/* Show overlay during analysis but keep map visible */}
          {isAnalyzing && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10 rounded-xl" data-testid="loading-overlay">
              <div className="text-center glass-card p-6 rounded-xl">
                <Loader2 className="w-12 h-12 animate-spin text-purple-400 mx-auto mb-3" />
                <p className="text-white text-lg font-semibold mb-1">Processing...</p>
                <p className="text-gray-400 text-sm">
                  Fetching satellite imagery and analyzing changes
                </p>
              </div>
            </div>
          )}
          
          <>
            {error && (
                <Alert className="mb-4 border-yellow-500/30 bg-yellow-500/10" data-testid="error-alert">
                  <AlertCircle className="h-4 w-4 text-yellow-400" />
                  <AlertDescription className="text-yellow-400">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                <TabsList className="glass border-purple-500/20 mb-4" data-testid="main-tabs">
                  <TabsTrigger
                    value="map"
                    data-testid="map-tab"
                    className="data-[state=active]:bg-purple-600 data-[state=active]:text-white"
                  >
                    <Map className="w-4 h-4 mr-2" />
                    Map View
                  </TabsTrigger>
                  <TabsTrigger
                    value="analytics"
                    data-testid="analytics-tab"
                    className="data-[state=active]:bg-purple-600 data-[state=active]:text-white"
                  >
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Analytics
                  </TabsTrigger>
                  <TabsTrigger
                    value="ndvi"
                    data-testid="ndvi-tab"
                    className="data-[state=active]:bg-purple-600 data-[state=active]:text-white"
                  >
                    <Leaf className="w-4 h-4 mr-2" />
                    NDVI
                  </TabsTrigger>
                </TabsList>

                <div className="flex-1 overflow-hidden">
                  <TabsContent value="map" className="h-full m-0">
                    <MapView />
                  </TabsContent>
                  <TabsContent value="analytics" className="h-full m-0">
                    <AnalyticsView />
                  </TabsContent>
                  <TabsContent value="ndvi" className="h-full m-0">
                    <NDVIView />
                  </TabsContent>
                </div>
              </Tabs>
            </>
        </div>
      </div>
    </div>
  );
};

export default MainApp;
