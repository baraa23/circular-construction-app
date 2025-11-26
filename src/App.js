import React, { useState, useRef, useEffect } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Slider } from "./components/ui/slider";
import { Switch } from "./components/ui/switch";
import { Badge } from "./components/ui/badge";
import { Plus, Trash2, Copy, Settings2, Send, ChevronDown, ChevronUp, FileText, Gavel, Building, MessageCircle, DollarSign, Leaf, TrendingUp, TrendingDown } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const materialTypes = [
  { id: 'concrete', name: 'Concrete Slab', baseCostA: 100000, baseCO2A: 35, costFactorB: 1.08, co2FactorB: 0.63 },
  { id: 'steel', name: 'Steel Frame', baseCostA: 250000, baseCO2A: 210, costFactorB: 1.15, co2FactorB: 0.55 },
  { id: 'timber', name: 'Timber Structure', baseCostA: 180000, baseCO2A: 18, costFactorB: 0.95, co2FactorB: 0.70 },
  { id: 'brick', name: 'Brick Facade', baseCostA: 120000, baseCO2A: 44, costFactorB: 1.05, co2FactorB: 0.68 },
  { id: 'insulation', name: 'Insulation', baseCostA: 40000, baseCO2A: 8, costFactorB: 1.20, co2FactorB: 0.50 },
  { id: 'glass', name: 'Glass Windows', baseCostA: 150000, baseCO2A: 85, costFactorB: 1.12, co2FactorB: 0.60 }
];

const evidenceSnippets = [
  {
    id: "epd1",
    title: "EPD/EN 15804 Scope",
    icon: FileText,
    text: "Environmental Product Declarations follow EN 15804 methodology covering lifecycle stages A1–A3 (raw material supply, transport, manufacturing). Recycled content and reuse scenarios show 40-70% lower embodied carbon in concrete."
  },
  {
    id: "policy1",
    title: "EU Policy Target",
    icon: Gavel,
    text: "EU Taxonomy requires construction activities to demonstrate substantial contribution to climate change mitigation. Many jurisdictions now mandate at least 20% embodied CO₂ reduction vs. baseline for new buildings."
  },
  {
    id: "pilot1",
    title: "Amsterdam Pilot Case",
    icon: Building,
    text: "Recent pilot project in Amsterdam demonstrated 37% CO₂ reduction through direct material reuse in structural concrete. Project achieved cost neutrality at €45/tCO₂ carbon pricing."
  }
];

const defaultScenarios = [
  {
    id: 'scenario-1',
    name: 'Concrete Slab',
    material_type: 'concrete',
    quantity: 100,
    unit: 'm³',
    reuse_rate: 40,
    enabled: true,
    cost_A: 100000,
    cost_B: 108000,
    co2_A: 35,
    co2_B: 22
  }
];

const OPENAI_API_KEY = process.env.REACT_APP_OPENAI_API_KEY || "";

function ScenarioBuilder({ scenarios, onScenariosChange }) {
  const addScenario = () => {
    const material = materialTypes[0];
    const newScenario = {
      id: `scenario-${Date.now()}`,
      name: `Element ${scenarios.length + 1}`,
      material_type: 'concrete',
      quantity: 100,
      unit: 'm³',
      reuse_rate: 40,
      enabled: true,
      cost_A: material.baseCostA,
      cost_B: material.baseCostA * material.costFactorB,
      co2_A: material.baseCO2A,
      co2_B: material.baseCO2A * material.co2FactorB
    };
    onScenariosChange([...scenarios, newScenario]);
  };

  const removeScenario = (id) => {
    onScenariosChange(scenarios.filter(s => s.id !== id));
  };

  const duplicateScenario = (scenario) => {
    const newScenario = {
      ...scenario,
      id: `scenario-${Date.now()}`,
      name: `${scenario.name} (Copy)`
    };
    onScenariosChange([...scenarios, newScenario]);
  };

  const updateScenario = (id, updates) => {
    onScenariosChange(scenarios.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const updateScenarioMaterial = (scenario, materialTypeId) => {
    const material = materialTypes.find(m => m.id === materialTypeId);
    if (material) {
      const quantityFactor = scenario.quantity / 100;
      const baseReuseRate = scenario.reuse_rate;
      return {
        ...scenario,
        material_type: materialTypeId,
        cost_A: material.baseCostA * quantityFactor,
        cost_B: material.baseCostA * material.costFactorB * quantityFactor,
        co2_A: material.baseCO2A * quantityFactor,
        co2_B: material.baseCO2A * material.co2FactorB * quantityFactor * (1 - (baseReuseRate / 100) * 0.3)
      };
    }
    return scenario;
  };

  const updateReuseRate = (scenario, newReuseRate) => {
    const material = materialTypes.find(m => m.id === scenario.material_type);
    if (material) {
      const quantityFactor = scenario.quantity / 100;
      return {
        ...scenario,
        reuse_rate: newReuseRate,
        co2_B: material.baseCO2A * material.co2FactorB * quantityFactor * (1 - (newReuseRate / 100) * 0.3)
      };
    }
    return { ...scenario, reuse_rate: newReuseRate };
  };

  return (
    <Card className="rounded-[32px] border border-white/60 bg-white shadow-[0_25px_60px_rgba(15,23,42,0.08)]">
      <CardHeader className="border-b border-stone-100/80">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <CardTitle className="flex items-center gap-3 text-xl text-stone-900">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-100 text-stone-700 shadow-inner">
              <Settings2 className="w-5 h-5" />
            </span>
            Building Elements
          </CardTitle>
          <Button
            size="sm"
            onClick={addScenario}
            className="rounded-full bg-emerald-600 px-5 py-2 text-sm font-semibold shadow-lg hover:bg-emerald-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Element
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-6">
        {scenarios.length === 0 ? (
          <div className="text-center py-8 text-stone-500">
            <Settings2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">No elements yet. Add your first building element to start comparing.</p>
          </div>
        ) : (
          scenarios.map((scenario) => {
            const material = materialTypes.find(m => m.id === scenario.material_type);
            const costDiff = scenario.cost_B - scenario.cost_A;
            const co2Saved = scenario.co2_A - scenario.co2_B;
            
            return (
              <Card
                key={scenario.id}
                className={`rounded-2xl border border-stone-100 bg-white/90 shadow-sm transition hover:shadow-md ${scenario.enabled ? '' : 'opacity-60'}`}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-3 flex-1">
                      <Switch
                        checked={scenario.enabled}
                        onCheckedChange={(enabled) => updateScenario(scenario.id, { enabled })}
                      />
                      <div className="flex-1">
                        <Input
                          value={scenario.name}
                          onChange={(e) => updateScenario(scenario.id, { name: e.target.value })}
                          className="font-semibold text-stone-900 border-none p-0 h-auto bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                        />
                        <Badge variant="outline" className="mt-1 bg-stone-50 text-stone-600">
                          {material?.name}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => duplicateScenario(scenario)}
                        className="h-8 w-8"
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeScenario(scenario.id)}
                        className="h-8 w-8 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-stone-500">Material Type</Label>
                      <Select
                        value={scenario.material_type}
                        onValueChange={(value) => {
                          const updated = updateScenarioMaterial(scenario, value);
                          updateScenario(scenario.id, updated);
                        }}
                      >
                        <SelectTrigger className="h-10 rounded-xl bg-stone-50 border-stone-100">
                          <SelectValue>
                            {materialTypes.find(m => m.id === scenario.material_type)?.name}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {materialTypes.map(mat => (
                            <SelectItem key={mat.id} value={mat.id}>
                              {mat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs uppercase tracking-wide text-stone-500">Quantity</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          value={scenario.quantity}
                          onChange={(e) => {
                            const quantity = parseFloat(e.target.value) || 100;
                            const updated = updateScenarioMaterial({ ...scenario, quantity }, scenario.material_type);
                            updateScenario(scenario.id, updated);
                          }}
                          className="h-10 rounded-xl border-stone-100 bg-stone-50"
                        />
                        <Input
                          value={scenario.unit}
                          onChange={(e) => updateScenario(scenario.id, { unit: e.target.value })}
                          className="w-20 h-10 rounded-xl border-stone-100 bg-stone-50"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <Label className="text-xs uppercase tracking-wide text-stone-500">Reuse Rate</Label>
                        <Badge variant="outline" className="text-xs bg-white">{scenario.reuse_rate}%</Badge>
                      </div>
                      <Slider
                        value={[scenario.reuse_rate]}
                        onValueChange={(value) => {
                          const updated = updateReuseRate(scenario, value[0]);
                          updateScenario(scenario.id, updated);
                        }}
                        max={80}
                        min={0}
                        step={5}
                        className="mt-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-stone-100">
                    <div className="rounded-xl bg-stone-50/80 p-3 text-center">
                      <div className="text-xs text-stone-500 uppercase tracking-wide">Cost Impact</div>
                      <div className={`text-sm font-semibold ${costDiff > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {costDiff > 0 ? '+' : ''}€{costDiff.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-xl bg-emerald-50/80 p-3 text-center">
                      <div className="text-xs text-emerald-600 uppercase tracking-wide">CO₂ Saved</div>
                      <div className="text-sm font-semibold text-emerald-700">
                        -{co2Saved.toFixed(1)}t
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function ComparisonCharts({ scenarios, carbonPrice }) {
  const enabledScenarios = scenarios.filter(s => s.enabled);
  
  const totalCostA = enabledScenarios.reduce((sum, s) => sum + s.cost_A, 0);
  const totalCostB = enabledScenarios.reduce((sum, s) => sum + s.cost_B, 0);
  const totalCO2A = enabledScenarios.reduce((sum, s) => sum + s.co2_A, 0);
  const totalCO2B = enabledScenarios.reduce((sum, s) => sum + s.co2_B, 0);
  
  const costDiff = totalCostB - totalCostA;
  const co2Saved = totalCO2A - totalCO2B;
  const co2SavingsPct = totalCO2A > 0 ? Math.round((co2Saved / totalCO2A) * 100) : 0;
  const carbonPriceImpact = Math.round(carbonPrice * co2Saved);

  const aggregateData = [
    { metric: 'Total Cost (€)', 'Standard A': totalCostA, 'Circular B': totalCostB },
    { metric: 'Total CO₂ (t)', 'Standard A': totalCO2A, 'Circular B': totalCO2B }
  ];

  if (enabledScenarios.length === 0) {
    return (
      <Card className="rounded-[32px] border border-white/70 bg-white shadow-[0_25px_60px_rgba(15,23,42,0.08)]">
        <CardContent className="p-12 text-center text-stone-500">
          <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Add building elements to see the comparison</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl border border-white/60 bg-gradient-to-br from-blue-50 to-blue-100 shadow-lg">
          <CardContent className="p-5 text-center space-y-1.5">
            <DollarSign className="w-6 h-6 mx-auto mb-2 text-blue-600" />
            <div className="text-2xl font-bold text-blue-900">€{totalCostA.toLocaleString()}</div>
            <div className="text-xs text-blue-700">Standard A Cost</div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border border-white/60 bg-gradient-to-br from-emerald-50 to-emerald-100 shadow-lg">
          <CardContent className="p-5 text-center space-y-1.5">
            <DollarSign className="w-6 h-6 mx-auto mb-2 text-emerald-600" />
            <div className="text-2xl font-bold text-emerald-900">€{totalCostB.toLocaleString()}</div>
            <div className="text-xs text-emerald-700">Circular B Cost</div>
          </CardContent>
        </Card>
        <Card className={`rounded-2xl border border-white/60 bg-gradient-to-br ${costDiff > 0 ? 'from-red-50 to-red-100' : 'from-green-50 to-green-100'} shadow-lg`}>
          <CardContent className="p-5 text-center space-y-1.5">
            {costDiff > 0 ? <TrendingUp className="w-6 h-6 mx-auto mb-2 text-red-600" /> : <TrendingDown className="w-6 h-6 mx-auto mb-2 text-green-600" />}
            <div className={`text-2xl font-bold ${costDiff > 0 ? 'text-red-900' : 'text-green-900'}`}>
              {costDiff > 0 ? '+' : ''}€{costDiff.toLocaleString()}
            </div>
            <div className={`text-xs ${costDiff > 0 ? 'text-red-700' : 'text-green-700'}`}>Cost Difference</div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border border-white/60 bg-gradient-to-br from-green-50 to-green-100 shadow-lg">
          <CardContent className="p-5 text-center space-y-1.5">
            <Leaf className="w-6 h-6 mx-auto mb-2 text-green-600" />
            <div className="text-2xl font-bold text-green-900">-{co2Saved.toFixed(1)}t</div>
            <div className="text-xs text-green-700">CO₂ Saved ({co2SavingsPct}%)</div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[32px] border border-white/70 bg-white shadow-[0_25px_60px_rgba(15,23,42,0.08)]">
        <CardHeader className="pb-0">
          <CardTitle className="text-lg text-stone-900">Total A/B Comparison</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={aggregateData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="metric" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip formatter={(value) => value.toLocaleString()} />
              <Legend />
              <Bar dataKey="Standard A" fill="#78716c" />
              <Bar dataKey="Circular B" fill="#059669" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {carbonPrice > 0 && (
        <Card className="rounded-2xl border border-white/60 bg-gradient-to-r from-amber-50 to-orange-50 shadow-lg">
          <CardContent className="p-5">
            <h4 className="font-semibold text-amber-900 mb-1.5">Carbon Pricing Impact</h4>
            <p className="text-sm text-amber-900 leading-relaxed">
              At €{carbonPrice}/tCO₂, the {co2Saved.toFixed(1)}t CO₂ reduction creates{' '}
              <strong>€{carbonPriceImpact.toLocaleString()}</strong> in carbon value.
              {carbonPriceImpact > Math.abs(costDiff) && (
                <span className="text-green-700 font-medium"> This makes circular construction cost-positive!</span>
              )}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function DeveloperChat({ calculations, scenarios, apiKey }) {
  const [messages, setMessages] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [expandedNumbers, setExpandedNumbers] = useState({});
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const canChat = Boolean(apiKey);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const askQuestion = async (question) => {
    if (!question.trim() || !apiKey) return;

    const userMessage = { id: `user-${Date.now()}`, type: 'user', content: question, timestamp: new Date() };
    setMessages(prev => [userMessage, ...prev]);
    setCurrentQuestion('');
    setIsLoading(true);

    try {
      const enabledScenarios = scenarios.filter(s => s.enabled);
      const scenarioDesc = enabledScenarios.map(s => `${s.name} (${s.quantity} ${s.unit}, ${s.reuse_rate}% reuse)`).join(', ');

      const systemPrompt = `You are "Developer Chat" for a circular-construction A/B decision. Explain how option B (circular) changes PRICE (€) and CO2 (t) versus option A (standard). Keep replies ≤120 words. Structure: 1) Short paragraph. 2) Two bullets: "Upside: …" and "Risk: …". 3) "Citations: [id]" using only epd1, policy1, pilot1. Output strict JSON: {"answer": "string", "bullets": ["Upside: …", "Risk: …"], "citations": ["id1"]}`;

      const userPrompt = `Scenario: ${scenarioDesc}
Numbers: cost_A: ${calculations.cost_A}, cost_B: ${calculations.cost_B}, cost_diff: ${calculations.cost_diff}, co2_A_t: ${calculations.co2_A_t}, co2_B_t: ${calculations.co2_B_t}, co2_saved_t: ${calculations.co2_saved_t}, co2_savings_pct: ${calculations.co2_savings_pct}%, carbon_price: ${calculations.carbon_price_eur_per_t}, carbon_impact: ${calculations.carbon_price_impact_eur}
Question: "${question}"`;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
          response_format: { type: 'json_object' },
          temperature: 0.7
        })
      });

      if (!response.ok) throw new Error(`API error: ${response.status}`);

      const data = await response.json();
      const content = JSON.parse(data.choices[0].message.content);
      const aiMessage = { id: `ai-${Date.now()}`, type: 'ai', content: content.answer, bullets: content.bullets || [], citations: content.citations || [], numbers: calculations, timestamp: new Date() };
      setMessages(prev => [aiMessage, ...prev]);
    } catch (error) {
      const errorMessage = { id: `error-${Date.now()}`, type: 'ai', content: `Error: ${error.message}`, bullets: [], citations: [], timestamp: new Date() };
      setMessages(prev => [errorMessage, ...prev]);
    }
    
    setIsLoading(false);
    inputRef.current?.focus();
  };

  return (
    <Card className="rounded-[32px] border border-white/70 bg-white shadow-[0_25px_60px_rgba(15,23,42,0.08)]">
      <CardHeader className="border-b border-stone-100/70 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-stone-900 text-white flex items-center justify-center shadow-lg">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-xl text-stone-900">Developer Chat</CardTitle>
              <p className="text-sm text-stone-500">Ask questions about the Standard A vs Circular B comparison</p>
            </div>
          </div>
          {messages.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setMessages([])} className="text-red-600 hover:text-red-700">
              <Trash2 className="w-4 h-4 mr-1" /> Clear
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-6">
        {!canChat && (
          <div className="rounded-2xl border border-dashed border-amber-400 bg-amber-50 text-amber-800 text-sm p-3">
            Add your OpenAI API key to <code>REACT_APP_OPENAI_API_KEY</code> to enable chat responses.
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(currentQuestion);
          }}
          className="space-y-2"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-stone-100 bg-stone-50 px-4 py-3 shadow-inner">
            <MessageCircle className="w-4 h-4 text-stone-400" />
            <input
              ref={inputRef}
              value={currentQuestion}
              onChange={(e) => setCurrentQuestion(e.target.value)}
              placeholder={canChat ? "Ask about the A/B scenario..." : "Connect OpenAI to unlock chat"}
              disabled={isLoading || !canChat}
              className="flex-1 bg-transparent text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none"
            />
            <Button
              type="submit"
              disabled={isLoading || !currentQuestion.trim() || !canChat}
              className="h-10 w-10 rounded-2xl bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-stone-500 text-center">
            Example: &quot;What&apos;s the payback with €50 carbon pricing?&quot;
          </p>
        </form>

        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {isLoading && (
            <div className="bg-stone-50 rounded-2xl p-4 border border-stone-100">
              <div className="flex space-x-1">
                {[0, 150, 300].map((delay, i) => (
                  <div key={i} className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }}></div>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`rounded-2xl p-4 shadow-sm ${
                message.type === 'user'
                  ? 'bg-stone-900 text-white ml-8'
                  : 'bg-white border border-stone-100 text-stone-700'
              }`}
            >
              {message.type === 'user' ? (
                <p className="text-sm leading-relaxed">{message.content}</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm leading-relaxed">{message.content}</p>
                  {message.bullets && message.bullets.length > 0 && (
                    <div className="space-y-1">
                      {message.bullets.map((bullet, idx) => (
                        <div
                          key={idx}
                          className={`text-xs p-2 rounded-xl ${
                            bullet.toLowerCase().startsWith('upside')
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {bullet}
                        </div>
                      ))}
                    </div>
                  )}
                  {message.citations && message.citations.length > 0 && (
                    <div className="text-xs text-stone-600">
                      <strong>Citations:</strong> {message.citations.map(id => `[${id}]`).join(', ')}
                    </div>
                  )}
                  {message.numbers && (
                    <div className="border-t pt-2 mt-2">
                      <button
                        onClick={() => setExpandedNumbers(prev => ({ ...prev, [message.id]: !prev[message.id] }))}
                        className="flex items-center gap-2 text-xs text-stone-500 hover:text-stone-900"
                      >
                        {expandedNumbers[message.id] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        Show numbers used
                      </button>
                      {expandedNumbers[message.id] && (
                        <div className="mt-2 bg-stone-50 rounded-xl p-3 text-xs space-y-0.5 font-mono">
                          <div>cost_A: €{message.numbers.cost_A.toLocaleString()}</div>
                          <div>cost_B: €{message.numbers.cost_B.toLocaleString()}</div>
                          <div>cost_diff: €{message.numbers.cost_diff.toLocaleString()}</div>
                          <div>co2_saved_t: {message.numbers.co2_saved_t.toFixed(1)}t</div>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="text-xs text-stone-400">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {messages.length === 0 && !isLoading && (
          <div className="text-center py-6 text-stone-400">
            <p className="text-sm">No questions yet.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EvidencePanel() {
  return (
    <Card className="rounded-[32px] border border-white/70 bg-white shadow-[0_25px_60px_rgba(15,23,42,0.08)]">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg text-stone-900">Evidence</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {evidenceSnippets.map((snippet) => {
          const Icon = snippet.icon;
          return (
            <Card key={snippet.id} className="border border-stone-100 rounded-2xl bg-stone-50/70">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs bg-white">{snippet.id}</Badge>
                      <h4 className="font-semibold text-sm text-stone-900 truncate">{snippet.title}</h4>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">{snippet.text}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border border-white/50 rounded-2xl shadow-sm">
          <CardContent className="p-4">
            <h4 className="font-semibold text-blue-900 text-sm mb-2">Next Step</h4>
            <p className="text-xs text-blue-800">If this meets your target, add a tender line or request a quote for reused material.</p>
          </CardContent>
        </Card>
      </CardContent>
    </Card>
  );
}

function App() {
  const [scenarios, setScenarios] = useState(defaultScenarios);
  const [carbonPrice, setCarbonPrice] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const exportRef = useRef(null);

  const calculations = React.useMemo(() => {
    const enabledScenarios = scenarios.filter(s => s.enabled);
    const cost_A = enabledScenarios.reduce((sum, s) => sum + s.cost_A, 0);
    const cost_B = enabledScenarios.reduce((sum, s) => sum + s.cost_B, 0);
    const co2_A_t = enabledScenarios.reduce((sum, s) => sum + s.co2_A, 0);
    const co2_B_t = enabledScenarios.reduce((sum, s) => sum + s.co2_B, 0);
    const cost_diff = cost_B - cost_A;
    const co2_saved_t = co2_A_t - co2_B_t;
    const co2_savings_pct = co2_A_t > 0 ? Math.round((co2_saved_t / co2_A_t) * 100) : 0;
    const carbon_price_impact_eur = Math.round(carbonPrice * co2_saved_t);
    return { cost_A, cost_B, cost_diff, co2_A_t, co2_B_t, co2_saved_t, co2_savings_pct, carbon_price_eur_per_t: carbonPrice, carbon_price_impact_eur };
  }, [scenarios, carbonPrice]);

  const handleExport = async () => {
    if (!exportRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(exportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#f6f2ea'
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save('circular-construction-ab.pdf');
    } catch (error) {
      console.error('Export failed', error);
      window.alert('Sorry, exporting to PDF failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div ref={exportRef} className="min-h-screen bg-[#f6f2ea]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="rounded-[32px] border border-white/60 bg-white/90 shadow-[0_25px_70px_rgba(15,23,42,0.08)] p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">Circular Scenario</span>
            <span className="text-stone-400">A/B comparison workspace</span>
          </div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3 max-w-3xl">
              <h1 className="text-3xl font-semibold text-stone-900">Circular Construction: A/B Comparison</h1>
              <p className="text-base text-stone-600">
                Circular construction = keep materials in use longer (reuse, recycled content, design for disassembly).
                Model your Standard A vs Circular B options and see the cost / CO₂ impact instantly.
              </p>
            </div>
            <Button
              onClick={handleExport}
              disabled={isExporting}
              className="rounded-2xl bg-blue-600 px-6 py-3 text-white text-sm font-semibold shadow-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <FileText className="w-4 h-4 mr-2" />
              {isExporting ? 'Preparing PDF…' : 'Export to PDF'}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="rounded-[32px] border border-white/60 bg-gradient-to-r from-[#fff3d6] to-[#ffe5bd] shadow-[0_20px_60px_rgba(191,144,23,0.25)]">
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Label className="text-sm font-medium text-amber-900">Carbon Price</Label>
                  <p className="text-xs text-amber-700">Affects all scenarios</p>
                </div>
                <Badge variant="outline" className="bg-white text-amber-900 text-sm font-semibold px-4 py-2 rounded-full">
                  €{carbonPrice}/tCO₂
                </Badge>
              </div>
              <Slider value={[carbonPrice]} onValueChange={(value) => setCarbonPrice(value[0])} max={200} min={0} step={10} />
            </CardContent>
          </Card>

        </div>

        <ScenarioBuilder scenarios={scenarios} onScenariosChange={setScenarios} />
        <ComparisonCharts scenarios={scenarios} carbonPrice={carbonPrice} />

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <DeveloperChat calculations={calculations} scenarios={scenarios} apiKey={OPENAI_API_KEY} />
          </div>
          <EvidencePanel />
        </div>
      </div>
    </div>
  );
}

export default App;
