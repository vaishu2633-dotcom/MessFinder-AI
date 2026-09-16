import React from 'react';
import { Link } from 'react-router-dom';
import {
  BrainCircuit,
  Sliders
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export const LearnedPreferencesPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Learned Taste Profile"
        description="Dynamic taste insights inferred by the Adaptive-Replanning Agent from your dining feedback and bookmarks."
        badge={<Badge variant="purple" size="sm">Adaptive-Replanning Agent</Badge>}
        actions={
          <Link to="/preferences/intake">
            <Button size="sm" variant="outline" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
              Adjust Base Intake
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border-slate-200">
          <span className="text-xs font-medium text-slate-400 block">AI Confidence Score</span>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-3xl font-extrabold text-blue-600">88%</span>
            <Badge variant="green" size="sm">High Precision</Badge>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Based on 14 recorded meal interactions</span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs font-medium text-slate-400 block">Interaction Weight</span>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-3xl font-extrabold text-slate-900">4.8 / 5.0</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Interaction score from feedback table</span>
        </Card>

        <Card className="p-4 border-slate-200">
          <span className="text-xs font-medium text-slate-400 block">Primary Affinity</span>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xl font-bold text-slate-900">North Indian Thali</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Pure Veg • Balanced Spice</span>
        </Card>
      </div>

      <Card className="border-slate-200">
        <CardHeader>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-base">Inferred Behavioral & Culinary Traits</CardTitle>
          </div>
          <CardDescription>
            These nuances were dynamically learned without manual questionnaire entry.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            {
              trait: 'Hygiene Sensitivity',
              description: 'You consistently rate messes with Grade A hygiene scores 35% higher in satisfaction.',
              confidence: '95%',
            },
            {
              trait: 'Peak Hour Avoidance',
              description: 'You prefer dining between 12:15 - 12:45 PM to avoid long queues and crowded counters.',
              confidence: '89%',
            },
            {
              trait: 'Fresh Roti Preference',
              description: 'Higher affinity toward messes serving made-to-order tawa phulkas over pre-buffeted chapatis.',
              confidence: '92%',
            },
            {
              trait: 'Budget Optimization',
              description: 'Comfortable with ₹80 - ₹100 per meal pricing when unlimited curd/raita is included.',
              confidence: '84%',
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <span className="font-bold text-slate-900">{item.trait}</span>
                <p className="text-slate-600 leading-relaxed">{item.description}</p>
              </div>
              <Badge variant="blue" size="sm" className="shrink-0">
                {item.confidence} match
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
