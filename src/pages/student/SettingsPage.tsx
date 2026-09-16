import React, { useState } from 'react';
import { Bell, Lock, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export const SettingsPage: React.FC = () => {
  const [saved, setSaved] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [crowdAlerts, setCrowdAlerts] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Settings & Privacy"
        description="Configure your student notification channels, dining alerts, and security settings."
      />

      {saved && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Settings updated successfully!
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="border-slate-200">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-blue-600" />
              <CardTitle className="text-base">Notification Channels</CardTitle>
            </div>
            <CardDescription>Control which real-time alerts are pushed to your device.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="font-semibold text-slate-800">Daily Lunch Special Alerts</p>
                <p className="text-slate-500">Get notified when messes post special menus or festive thalis.</p>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-slate-100">
              <div>
                <p className="font-semibold text-slate-800">Peak Crowd Alerts</p>
                <p className="text-slate-500">Receive warnings when your saved messes experience wait times exceeding 15 minutes.</p>
              </div>
              <input
                type="checkbox"
                checked={crowdAlerts}
                onChange={(e) => setCrowdAlerts(e.target.checked)}
                className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-slate-100">
              <div>
                <p className="font-semibold text-slate-800">Weekly Campus Hygiene Digest</p>
                <p className="text-slate-500">Summary of hygiene audits conducted across all 14 mess facilities.</p>
              </div>
              <input
                type="checkbox"
                checked={weeklyDigest}
                onChange={(e) => setWeeklyDigest(e.target.checked)}
                className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
              />
            </label>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-blue-600" />
              <CardTitle className="text-base">Security & Password</CardTitle>
            </div>
            <CardDescription>Keep your college authentication credentials secure.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input label="Current Password" type="password" placeholder="••••••••" />
            <Input label="New Password" type="password" placeholder="At least 8 characters" />
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit">Save Settings</Button>
        </div>
      </form>
    </div>
  );
};
