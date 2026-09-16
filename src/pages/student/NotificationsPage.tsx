import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Sparkles, ShieldCheck, Clock, ExternalLink } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState([
    {
      id: 'n1',
      title: 'Lunch Special Alert: Paneer Butter Masala',
      message: 'Annapoorna Royal Dining has updated today\'s lunch menu with fresh paneer & hot tawa rotis.',
      type: 'menu_update',
      isRead: false,
      timestamp: '15 mins ago',
      link: '/messes/1',
    },
    {
      id: 'n2',
      title: 'Low Wait Time Detected',
      message: 'Crowd level at Shree Krishna Bhojanalaya dropped to Low. Optimal window to eat before rush.',
      type: 'crowd_alert',
      isRead: false,
      timestamp: '45 mins ago',
      link: '/messes/2',
    },
    {
      id: 'n3',
      title: 'Weekly Hygiene Audit Published',
      message: 'Campus inspection records updated for all 14 messes. 12 messes scored above 9.0/10.',
      type: 'quality_update',
      isRead: true,
      timestamp: 'Yesterday',
      link: '/explore',
    },
    {
      id: 'n4',
      title: 'Adaptive AI Engine Calibrated',
      message: 'Your recent dining ratings have adjusted your personalized recommendations.',
      type: 'ai_update',
      isRead: true,
      timestamp: '2 days ago',
      link: '/preferences/learned',
    },
  ]);

  const markAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'menu_update':
        return <Sparkles className="h-4 w-4 text-blue-600" />;
      case 'crowd_alert':
        return <Clock className="h-4 w-4 text-emerald-600" />;
      case 'quality_update':
        return <ShieldCheck className="h-4 w-4 text-purple-600" />;
      default:
        return <Bell className="h-4 w-4 text-slate-600" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Notifications & Alerts"
        description="Real-time menu updates, crowd notifications, and hygiene inspection announcements."
        badge={<Badge variant="blue" size="sm">Live Feed</Badge>}
        actions={
          <Button size="sm" variant="outline" onClick={markAllAsRead}>
            Mark All as Read
          </Button>
        }
      />

      <div className="space-y-3">
        {notifications.map((n) => (
          <Card
            key={n.id}
            hoverEffect
            className={`p-4 transition-all border ${
              !n.isRead ? 'border-blue-200 bg-blue-50/20' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 shadow-xs shrink-0">
                {getIcon(n.type)}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{n.title}</h4>
                  <span className="text-[11px] text-slate-400 shrink-0">{n.timestamp}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>

                {n.link && (
                  <div className="pt-1.5">
                    <Link
                      to={n.link}
                      className="text-xs text-blue-600 hover:text-blue-700 font-semibold inline-flex items-center gap-1"
                    >
                      View Update <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
