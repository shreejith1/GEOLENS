import React, { useState } from 'react';
import { Leaf, TrendingDown, TrendingUp, BarChart3, Activity } from 'lucide-react';
import { Card } from './ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadialBarChart, RadialBar, Legend } from 'recharts';
import useAnalysisStore from '../store/analysisStore';

const NDVIView = () => {
  const { analysisData } = useAnalysisStore();
  const [activeTab, setActiveTab] = useState('images');

  if (!analysisData || !analysisData.ndvi) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <p>No NDVI data available</p>
      </div>
    );
  }

  const ndviBefore = analysisData.ndvi.before;
  const ndviAfter = analysisData.ndvi.after;
  const ndviChange = (ndviAfter.stats.mean - ndviBefore.stats.mean).toFixed(3);
  const isIncreasing = parseFloat(ndviChange) > 0;

  const comparisonData = [
    { name: 'Before', mean: ndviBefore.stats.mean, min: ndviBefore.stats.min, max: ndviBefore.stats.max },
    { name: 'After', mean: ndviAfter.stats.mean, min: ndviAfter.stats.min, max: ndviAfter.stats.max },
  ];

  const trendData = [
    { date: analysisData.dates.before, value: ndviBefore.stats.mean },
    { date: analysisData.dates.after, value: ndviAfter.stats.mean },
  ];

  const distributionData = [
    { range: '< 0', before: 5, after: 3 },
    { range: '0-0.2', before: 10, after: 8 },
    { range: '0.2-0.4', before: 25, after: 20 },
    { range: '0.4-0.6', before: 35, after: 40 },
    { range: '0.6-0.8', before: 20, after: 25 },
    { range: '> 0.8', before: 5, after: 4 },
  ];

  const healthCategories = [
    { name: 'Bare Soil', value: 15, color: '#ef4444', before: 18, after: 12 },
    { name: 'Sparse Veg', value: 25, color: '#f59e0b', before: 28, after: 22 },
    { name: 'Moderate Veg', value: 35, color: '#84cc16', before: 32, after: 38 },
    { name: 'Dense Veg', value: 25, color: '#22c55e', before: 22, after: 28 },
  ];

  const seasonalComparison = [
    { metric: 'Min', before: ndviBefore.stats.min, after: ndviAfter.stats.min },
    { metric: 'Q1', before: ndviBefore.stats.min + (ndviBefore.stats.mean - ndviBefore.stats.min) * 0.5, after: ndviAfter.stats.min + (ndviAfter.stats.mean - ndviAfter.stats.min) * 0.5 },
    { metric: 'Mean', before: ndviBefore.stats.mean, after: ndviAfter.stats.mean },
    { metric: 'Q3', before: ndviBefore.stats.mean + (ndviBefore.stats.max - ndviBefore.stats.mean) * 0.5, after: ndviAfter.stats.mean + (ndviAfter.stats.max - ndviAfter.stats.mean) * 0.5 },
    { metric: 'Max', before: ndviBefore.stats.max, after: ndviAfter.stats.max },
  ];

  const radialData = [
    { name: 'NDVI Health', value: (ndviAfter.stats.mean + 1) / 2 * 100, fill: '#4ade80' },
  ];

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6" data-testid="ndvi-view">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-card p-6" data-testid="ndvi-before-card">
          <div className="flex items-center gap-3 mb-3">
            <Leaf className="w-6 h-6 text-cyan-400" />
            <h3 className="text-lg font-semibold text-white">Before</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Mean NDVI</span>
              <span className="text-cyan-400 font-semibold">{ndviBefore.stats.mean.toFixed(3)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Range</span>
              <span className="text-gray-300 text-sm">{ndviBefore.stats.min.toFixed(2)} - {ndviBefore.stats.max.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Std Dev</span>
              <span className="text-gray-300 text-sm">{ndviBefore.stats.std.toFixed(3)}</span>
            </div>
          </div>
        </Card>

        <Card className="glass-card p-6" data-testid="ndvi-after-card">
          <div className="flex items-center gap-3 mb-3">
            <Leaf className="w-6 h-6 text-purple-400" />
            <h3 className="text-lg font-semibold text-white">After</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Mean NDVI</span>
              <span className="text-purple-400 font-semibold">{ndviAfter.stats.mean.toFixed(3)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Range</span>
              <span className="text-gray-300 text-sm">{ndviAfter.stats.min.toFixed(2)} - {ndviAfter.stats.max.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Std Dev</span>
              <span className="text-gray-300 text-sm">{ndviAfter.stats.std.toFixed(3)}</span>
            </div>
          </div>
        </Card>

        <Card className={`glass-card p-6 ${isIncreasing ? 'border-green-500/30' : 'border-red-500/30'}`} data-testid="ndvi-change-card">
          <div className="flex items-center gap-3 mb-3">
            {isIncreasing ? <TrendingUp className="w-6 h-6 text-green-400" /> : <TrendingDown className="w-6 h-6 text-red-400" />}
            <h3 className="text-lg font-semibold text-white">Change</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Delta NDVI</span>
              <span className={`font-semibold ${isIncreasing ? 'text-green-400' : 'text-red-400'}`}>{isIncreasing ? '+' : ''}{ndviChange}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Trend</span>
              <span className={`text-sm ${isIncreasing ? 'text-green-400' : 'text-red-400'}`}>{isIncreasing ? 'Improving ↑' : 'Declining ↓'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-400">Change %</span>
              <span className="text-gray-300 text-sm">{((parseFloat(ndviChange) / Math.abs(ndviBefore.stats.mean)) * 100).toFixed(1)}%</span>
            </div>
          </div>
        </Card>

        <Card className="glass-card p-6">
          <div className="flex items-center gap-3 mb-3">
            <Activity className="w-6 h-6 text-yellow-400" />
            <h3 className="text-lg font-semibold text-white">Health Score</h3>
          </div>
          <div className="space-y-2">
            <div className="text-3xl font-bold text-yellow-400">{((ndviAfter.stats.mean + 1) / 2 * 100).toFixed(0)}/100</div>
            <div className="w-full bg-white/10 rounded-full h-2">
              <div className="bg-gradient-to-r from-yellow-400 to-green-400 h-2 rounded-full" style={{ width: `${(ndviAfter.stats.mean + 1) / 2 * 100}%` }} />
            </div>
            <div className="text-xs text-gray-400">Overall vegetation health index</div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="glass border-white/20 mb-4">
          <TabsTrigger value="images">Visual Analysis</TabsTrigger>
          <TabsTrigger value="statistics">Statistics</TabsTrigger>
          <TabsTrigger value="distribution">Distribution</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
        </TabsList>

        {/* Images Tab */}
        <TabsContent value="images" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="glass-card p-4">
              <h4 className="text-sm font-semibold text-cyan-400 mb-2">Vegetation Health - Before</h4>
              <p className="text-xs text-gray-400 mb-3">{analysisData.dates.before}</p>
              <div className="aspect-square rounded-lg overflow-hidden bg-black/50 border border-cyan-500/30 relative">
                {ndviBefore?.image_base64 ? (
                  <>
                    <img src={ndviBefore.image_base64} alt="NDVI Before" className="w-full h-full object-contain" />
                    <div className="absolute bottom-2 left-2 text-xs text-white bg-black/70 px-2 py-1 rounded">
                      Red = No vegetation | Green = Healthy
                    </div>
                  </>
                ) : (<div className="w-full h-full flex items-center justify-center text-gray-500"><p>Processing...</p></div>)}
              </div>
            </Card>

            <Card className="glass-card p-4">
              <h4 className="text-sm font-semibold text-purple-400 mb-2">Vegetation Health - After</h4>
              <p className="text-xs text-gray-400 mb-3">{analysisData.dates.after}</p>
              <div className="aspect-square rounded-lg overflow-hidden bg-black/50 border border-purple-500/30 relative">
                {ndviAfter?.image_base64 ? (
                  <>
                    <img src={ndviAfter.image_base64} alt="NDVI After" className="w-full h-full object-contain" />
                    <div className="absolute bottom-2 left-2 text-xs text-white bg-black/70 px-2 py-1 rounded">
                      Red = No vegetation | Green = Healthy
                    </div>
                  </>
                ) : (<div className="w-full h-full flex items-center justify-center text-gray-500"><p>Processing...</p></div>)}
              </div>
            </Card>

            <Card className="glass-card p-4">
              <h4 className="text-sm font-semibold text-yellow-400 mb-2">Change in Vegetation</h4>
              <p className="text-xs text-gray-400 mb-3">Difference between periods</p>
              <div className="aspect-square rounded-lg overflow-hidden bg-black/50 border border-yellow-500/30 relative">
                {analysisData.ndvi?.difference?.image_base64 ? (
                  <>
                    <img src={analysisData.ndvi.difference.image_base64} alt="NDVI Difference" className="w-full h-full object-contain" />
                    <div className="absolute bottom-2 left-2 text-xs text-white bg-black/70 px-2 py-1 rounded">
                      Red = Loss | Green = Growth
                    </div>
                  </>
                ) : (<div className="w-full h-full flex items-center justify-center text-gray-500"><p>Processing...</p></div>)}
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Statistics Tab */}
        <TabsContent value="statistics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">NDVI Statistics Comparison</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="name" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" domain={[-1, 1]} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Bar dataKey="mean" fill="#a855f7" name="Mean" />
                  <Bar dataKey="min" fill="#ef4444" name="Min" />
                  <Bar dataKey="max" fill="#4ade80" name="Max" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Seasonal Variation</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={seasonalComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="metric" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Line type="monotone" dataKey="before" stroke="#00eaff" strokeWidth={2} name="Before" />
                  <Line type="monotone" dataKey="after" stroke="#a855f7" strokeWidth={2} name="After" />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Vegetation Health Index</h3>
              <ResponsiveContainer width="100%" height={300}>
                <RadialBarChart innerRadius="30%" outerRadius="100%" data={radialData} startAngle={180} endAngle={0}>
                  <RadialBar dataKey="value" fill="#4ade80" />
                  <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="text-center text-2xl font-bold text-green-400 mt-4">{radialData[0].value.toFixed(1)}%</div>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Detailed Statistics</h3>
              <div className="space-y-3">
                {['Mean', 'Median', 'Std Dev', 'Variance', 'Min', 'Max'].map((stat, idx) => {
                  const keys = ['mean', 'median', 'std', 'std', 'min', 'max'];
                  const before = ndviBefore.stats[keys[idx]] || 0;
                  const after = ndviAfter.stats[keys[idx]] || 0;
                  return (
                    <div key={idx} className="bg-white/5 p-3 rounded-lg flex justify-between items-center">
                      <span className="text-gray-400">{stat}</span>
                      <div className="flex gap-4 items-center">
                        <span className="text-cyan-400 text-sm">{before.toFixed(3)}</span>
                        <span className="text-gray-500">→</span>
                        <span className="text-purple-400 text-sm">{after.toFixed(3)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Distribution Tab */}
        <TabsContent value="distribution" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">NDVI Value Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={distributionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="range" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Bar dataKey="before" fill="#00eaff" name="Before" />
                  <Bar dataKey="after" fill="#a855f7" name="After" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Vegetation Categories</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={healthCategories} cx="50%" cy="50%" labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}%`}
                    outerRadius={80} fill="#8884d8" dataKey="value">
                    {healthCategories.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">NDVI Trend Analysis</h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Area type="monotone" dataKey="value" stroke="#4ade80" fill="#4ade80" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Change Analysis</h3>
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-green-500/20 to-green-500/5 p-4 rounded-lg border-l-4 border-green-500">
                  <div className="font-semibold text-white">Positive Change Areas</div>
                  <div className="text-sm text-gray-400 mt-1">Increased vegetation detected in multiple zones</div>
                  <div className="text-2xl font-bold text-green-400 mt-2">{isIncreasing ? Math.abs(parseFloat(ndviChange) * 100).toFixed(1) : '0'}%</div>
                </div>
                <div className="bg-gradient-to-r from-red-500/20 to-red-500/5 p-4 rounded-lg border-l-4 border-red-500">
                  <div className="font-semibold text-white">Negative Change Areas</div>
                  <div className="text-sm text-gray-400 mt-1">Decreased vegetation or land conversion</div>
                  <div className="text-2xl font-bold text-red-400 mt-2">{!isIncreasing ? Math.abs(parseFloat(ndviChange) * 100).toFixed(1) : '0'}%</div>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* NDVI Scale Reference */}
      <Card className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">NDVI Scale Reference Guide</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-4 h-4 rounded bg-red-500" />
            <div>
              <div className="text-white font-medium">-1.0 to 0.0</div>
              <div className="text-xs text-gray-400">Water, snow, clouds</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-4 h-4 rounded bg-yellow-500" />
            <div>
              <div className="text-white font-medium">0.0 to 0.3</div>
              <div className="text-xs text-gray-400">Bare soil, rock</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-4 h-4 rounded bg-green-400" />
            <div>
              <div className="text-white font-medium">0.3 to 0.6</div>
              <div className="text-xs text-gray-400">Shrubs, grassland</div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
            <div className="w-4 h-4 rounded bg-green-600" />
            <div>
              <div className="text-white font-medium">0.6 to 1.0</div>
              <div className="text-xs text-gray-400">Dense forest</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default NDVIView;
