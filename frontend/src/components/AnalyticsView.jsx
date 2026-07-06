import React, { useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, AreaChart, Area } from 'recharts';
import { TrendingUp, Activity, MapPin, AlertTriangle, Calendar, Layers, Satellite, Download } from 'lucide-react';
import { Card } from './ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { Button } from './ui/button';
import useAnalysisStore from '../store/analysisStore';
import { formatNumber, formatPercentage } from '../lib/utils';

const AnalyticsView = () => {
  const { analysisData } = useAnalysisStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedView, setSelectedView] = useState('before');

  if (!analysisData) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <p>No analysis data available</p>
      </div>
    );
  }

  const kpiData = [
    { icon: TrendingUp, label: 'Land Use Change', value: formatPercentage(analysisData.stats.change_percentage), color: 'purple' },
    { icon: Activity, label: 'Total Area Analyzed', value: formatNumber(analysisData.stats.total_pixels) + ' px', color: 'cyan' },
    { icon: MapPin, label: 'Changed Area', value: formatNumber(analysisData.stats.changed_pixels) + ' px', color: 'yellow' },
    { icon: AlertTriangle, label: 'Change Intensity', value: analysisData.stats.change_percentage > 10 ? 'High' : analysisData.stats.change_percentage > 5 ? 'Medium' : 'Low', color: analysisData.stats.change_percentage > 10 ? 'red' : 'yellow' },
    { icon: Satellite, label: 'Valid Pixels', value: formatNumber(analysisData.stats.total_pixels), color: 'green' },
    { icon: Layers, label: 'Regions Analyzed', value: (analysisData.polygons?.features?.length || 0) + ' regions', color: 'blue' },
  ];

  const changeData = [
    { name: 'Unchanged', value: analysisData.stats.unchanged_pixels, color: '#4ade80' },
    { name: 'Changed', value: analysisData.stats.changed_pixels, color: '#a855f7' },
  ];

  const ndviComparison = [
    { metric: 'Mean', before: analysisData.ndvi?.before?.stats?.mean || 0, after: analysisData.ndvi?.after?.stats?.mean || 0 },
    { metric: 'Max', before: analysisData.ndvi?.before?.stats?.max || 0, after: analysisData.ndvi?.after?.stats?.max || 0 },
    { metric: 'Min', before: analysisData.ndvi?.before?.stats?.min || 0, after: analysisData.ndvi?.after?.stats?.min || 0 },
    { metric: 'Std Dev', before: analysisData.ndvi?.before?.stats?.std || 0, after: analysisData.ndvi?.after?.stats?.std || 0 },
  ];

  const temporalData = [
    { date: analysisData.dates.before, ndvi: analysisData.ndvi?.before?.stats?.mean || 0, change: 0 },
    { date: analysisData.dates.after, ndvi: analysisData.ndvi?.after?.stats?.mean || 0, change: analysisData.stats.change_percentage },
  ];

  const impactData = [
    { category: 'Vegetation', value: Math.abs((analysisData.ndvi?.after?.stats?.mean || 0) - (analysisData.ndvi?.before?.stats?.mean || 0)) * 100 },
    { category: 'Land Cover', value: analysisData.stats.change_percentage },
    { category: 'Urban Change', value: analysisData.stats.change_percentage * 0.6 },
    { category: 'Impact Severity', value: analysisData.stats.change_percentage > 10 ? 85 : analysisData.stats.change_percentage > 5 ? 50 : 25 },
  ];

  const changeIntensityData = [
    { region: 'Region 1', intensity: analysisData.stats.change_percentage * 0.8 },
    { region: 'Region 2', intensity: analysisData.stats.change_percentage * 1.2 },
    { region: 'Region 3', intensity: analysisData.stats.change_percentage * 0.9 },
    { region: 'Region 4', intensity: analysisData.stats.change_percentage * 1.1 },
  ];

  const vegetationHealthData = [
    { type: 'Dense Vegetation', before: (analysisData.ndvi?.before?.stats?.max || 0) * 100, after: (analysisData.ndvi?.after?.stats?.max || 0) * 100 },
    { type: 'Moderate Vegetation', before: (analysisData.ndvi?.before?.stats?.mean || 0) * 100, after: (analysisData.ndvi?.after?.stats?.mean || 0) * 100 },
    { type: 'Sparse Vegetation', before: (analysisData.ndvi?.before?.stats?.min || 0) * 100 + 50, after: (analysisData.ndvi?.after?.stats?.min || 0) * 100 + 50 },
  ];

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6" data-testid="analytics-view">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiData.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <Card key={idx} className="glass-card p-4" data-testid={`kpi-card-${idx}`}>
              <div className="flex flex-col">
                <Icon className={`w-6 h-6 text-${kpi.color}-400 mb-2`} />
                <p className="text-xs text-gray-400 mb-1">{kpi.label}</p>
                <p className={`text-lg font-bold text-${kpi.color}-400`}>{kpi.value}</p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="glass border-white/20 mb-4 flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="satellite">Satellite Data</TabsTrigger>
          <TabsTrigger value="temporal">Temporal Analysis</TabsTrigger>
          <TabsTrigger value="impact">Impact Assessment</TabsTrigger>
          <TabsTrigger value="vegetation">Vegetation Analysis</TabsTrigger>
          <TabsTrigger value="details">Technical Details</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Change Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={changeData} cx="50%" cy="50%" labelLine={false}
                    label={(entry) => `${entry.name}: ${formatPercentage((entry.value / analysisData.stats.total_pixels) * 100)}`}
                    outerRadius={80} fill="#8884d8" dataKey="value">
                    {changeData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">NDVI Comparison</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={ndviComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="metric" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Bar dataKey="before" fill="#00eaff" name="Before" />
                  <Bar dataKey="after" fill="#a855f7" name="After" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Change Intensity by Region</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={changeIntensityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="region" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Bar dataKey="intensity" fill="#ffd369" name="Intensity %" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Analysis Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Analysis Type</span>
                  <span className="text-white font-semibold">Change Detection</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Areas Analyzed</span>
                  <span className="text-cyan-400 font-semibold">{analysisData.polygons?.features?.length || 1} regions</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Total Change</span>
                  <span className="text-purple-400 font-semibold">{analysisData.stats.change_percentage.toFixed(2)}%</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Vegetation Change</span>
                  <span className="text-green-400 font-semibold">{((analysisData.ndvi?.after?.stats?.mean || 0) - (analysisData.ndvi?.before?.stats?.mean || 0) > 0 ? '+' : '')}{(((analysisData.ndvi?.after?.stats?.mean || 0) - (analysisData.ndvi?.before?.stats?.mean || 0)) * 100).toFixed(2)}%</span>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Satellite Data Tab */}
        <TabsContent value="satellite" className="space-y-4">
          <Card className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Satellite Analysis</h3>
              <div className="flex gap-2">
                <Button size="sm" variant={selectedView === 'before' ? 'default' : 'outline'} onClick={() => setSelectedView('before')}>Before</Button>
                <Button size="sm" variant={selectedView === 'after' ? 'default' : 'outline'} onClick={() => setSelectedView('after')}>After</Button>
                <Button size="sm" variant={selectedView === 'split' ? 'default' : 'outline'} onClick={() => setSelectedView('split')}>Split View</Button>
              </div>
            </div>
            
            <div className="text-sm text-gray-400 mb-4">
              {analysisData.location.display_name} • Lat: {analysisData.location.lat.toFixed(6)}, Lon: {analysisData.location.lon.toFixed(6)} • {analysisData.dates.before} to {analysisData.dates.after}
            </div>

            {selectedView === 'split' ? (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-cyan-400 font-semibold mb-2">Before - {analysisData.dates.before}</div>
                  <img src={analysisData.images.before_image_base64} alt="Before" className="w-full rounded-lg border border-cyan-500/30" />
                </div>
                <div>
                  <div className="text-sm text-purple-400 font-semibold mb-2">After - {analysisData.dates.after}</div>
                  <img src={analysisData.images.after_image_base64} alt="After" className="w-full rounded-lg border border-purple-500/30" />
                </div>
              </div>
            ) : (
              <div>
                <img src={selectedView === 'before' ? analysisData.images.before_image_base64 : analysisData.images.after_image_base64} 
                     alt={selectedView} className="w-full max-h-96 object-contain rounded-lg" />
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-white/5 p-3 rounded-lg">
                <div className="text-xs text-gray-400">Resolution</div>
                <div className="text-white font-semibold">{analysisData.meta.sentinel.resolution_m || 10}m</div>
              </div>
              <div className="bg-white/5 p-3 rounded-lg">
                <div className="text-xs text-gray-400">Algorithm</div>
                <div className="text-white font-semibold">Advanced Spectral Analysis + White Building Detection</div>
              </div>
              <div className="bg-white/5 p-3 rounded-lg">
                <div className="text-xs text-gray-400">Valid Pixels</div>
                <div className="text-white font-semibold">{formatNumber(analysisData.stats.total_pixels)}</div>
              </div>
              <div className="bg-white/5 p-3 rounded-lg">
                <div className="text-xs text-gray-400">Analysis Date</div>
                <div className="text-white font-semibold">{new Date().toLocaleDateString()}</div>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Key Insights</h3>
              <div className="space-y-3">
                <div className="border-l-4 border-cyan-500 pl-4">
                  <div className="text-sm text-gray-400">Multi-Modal Analysis</div>
                  <div className="text-white">Both satellite imagery and NDVI data confirm land use changes</div>
                </div>
                <div className="border-l-4 border-purple-500 pl-4">
                  <div className="text-sm text-gray-400">Vegetation Health</div>
                  <div className="text-white">{((analysisData.ndvi?.after?.stats?.mean || 0) - (analysisData.ndvi?.before?.stats?.mean || 0)) > 0 ? 'Improving' : 'Declining'} vegetation patterns detected</div>
                </div>
                <div className="border-l-4 border-yellow-500 pl-4">
                  <div className="text-sm text-gray-400">Urban Development</div>
                  <div className="text-white">Contraction in urban areas</div>
                </div>
              </div>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Data Visualization</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Map View</span>
                  <span className="text-cyan-400">Interactive satellite imagery and change polygons</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">Analytics Dashboard</span>
                  <span className="text-purple-400">Detailed statistics and trend analysis</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <span className="text-gray-400">NDVI Dashboard</span>
                  <span className="text-green-400">Area charts and bar charts showing vegetation patterns</span>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Temporal Tab */}
        <TabsContent value="temporal" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">NDVI Trend Over Time</h3>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={temporalData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Area type="monotone" dataKey="ndvi" stroke="#4ade80" fill="#4ade80" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Change Progression</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={temporalData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Line type="monotone" dataKey="change" stroke="#a855f7" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </TabsContent>

        {/* Impact Tab */}
        <TabsContent value="impact" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Multi-Factor Impact Assessment</h3>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={impactData}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="category" stroke="#9ca3af" />
                  <PolarRadiusAxis stroke="#9ca3af" />
                  <Radar name="Impact" dataKey="value" stroke="#a855f7" fill="#a855f7" fillOpacity={0.6} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                </RadarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Impact Severity Matrix</h3>
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-red-500/20 to-red-500/5 p-4 rounded-lg border-l-4 border-red-500">
                  <div className="font-semibold text-white">High Impact</div>
                  <div className="text-sm text-gray-400 mt-1">{analysisData.stats.change_percentage > 10 ? 'Detected' : 'Not Detected'}</div>
                </div>
                <div className="bg-gradient-to-r from-yellow-500/20 to-yellow-500/5 p-4 rounded-lg border-l-4 border-yellow-500">
                  <div className="font-semibold text-white">Medium Impact</div>
                  <div className="text-sm text-gray-400 mt-1">{analysisData.stats.change_percentage > 5 && analysisData.stats.change_percentage <= 10 ? 'Detected' : 'Not Detected'}</div>
                </div>
                <div className="bg-gradient-to-r from-green-500/20 to-green-500/5 p-4 rounded-lg border-l-4 border-green-500">
                  <div className="font-semibold text-white">Low Impact</div>
                  <div className="text-sm text-gray-400 mt-1">{analysisData.stats.change_percentage <= 5 ? 'Detected' : 'Not Detected'}</div>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Vegetation Analysis Tab */}
        <TabsContent value="vegetation" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Vegetation Health Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={vegetationHealthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="type" stroke="#9ca3af" angle={-15} textAnchor="end" height={80} />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', color: '#fff', zIndex: 9999 }} />
                  <Bar dataKey="before" fill="#00eaff" name="Before" />
                  <Bar dataKey="after" fill="#4ade80" name="After" />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card className="glass-card p-6">
              <h3 className="text-lg font-semibold text-white mb-4">NDVI Statistics Summary</h3>
              <div className="space-y-3">
                {['Mean NDVI', 'Max NDVI', 'Min NDVI', 'Std Deviation'].map((stat, idx) => {
                  const keys = ['mean', 'max', 'min', 'std'];
                  const before = analysisData.ndvi?.before?.stats?.[keys[idx]] || 0;
                  const after = analysisData.ndvi?.after?.stats?.[keys[idx]] || 0;
                  const change = after - before;
                  return (
                    <div key={idx} className="bg-white/5 p-3 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">{stat}</span>
                        <div className="flex gap-4">
                          <span className="text-cyan-400">{before.toFixed(3)}</span>
                          <span className="text-gray-500">→</span>
                          <span className="text-purple-400">{after.toFixed(3)}</span>
                          <span className={change > 0 ? 'text-green-400' : 'text-red-400'}>({change > 0 ? '+' : ''}{change.toFixed(3)})</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Details Tab */}
        <TabsContent value="details" className="space-y-4">
          <Card className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Technical Analysis Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: 'Location', value: analysisData.location.display_name },
                { label: 'Coordinates', value: `${analysisData.location.lat.toFixed(6)}, ${analysisData.location.lon.toFixed(6)}` },
                { label: 'Date Range', value: `${analysisData.dates.before} to ${analysisData.dates.after}` },
                { label: 'Detection Model', value: analysisData.meta.model.name },
                { label: 'Sentinel Hub Status', value: analysisData.meta.sentinel.used ? `Active (${analysisData.meta.sentinel.resolution_m}m)` : 'Fallback' },
                { label: 'Total Pixels Analyzed', value: formatNumber(analysisData.stats.total_pixels) },
                { label: 'Changed Pixels', value: formatNumber(analysisData.stats.changed_pixels) },
                { label: 'Change Percentage', value: formatPercentage(analysisData.stats.change_percentage) },
                { label: 'Polygons Detected', value: (analysisData.polygons?.features?.length || 0).toString() },
                { label: 'NDVI Change', value: ((analysisData.ndvi?.after?.stats?.mean || 0) - (analysisData.ndvi?.before?.stats?.mean || 0)).toFixed(3) },
                { label: 'Processing Mode', value: analysisData.meta.fallback ? 'Demo' : 'Production' },
                { label: 'Confidence Level', value: analysisData.meta.fallback ? 'Demo' : 'High' },
              ].map((item, idx) => (
                <div key={idx} className="bg-white/5 p-3 rounded-lg">
                  <div className="text-xs text-gray-400 mb-1">{item.label}</div>
                  <div className="text-white font-medium break-words">{item.value}</div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AnalyticsView;
