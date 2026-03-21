"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Bell, User, Shield, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PrivacySettingsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    profile_visibility: 'public',
    show_email: false,
    activity_visibility: true
  });

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user?.settings) {
      setSettings({
        profile_visibility: user.settings.profile_visibility ?? 'public',
        show_email: user.settings.show_email ?? false,
        activity_visibility: user.settings.activity_visibility ?? true
      });
    }
  }, [user, authLoading, router]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/users/me/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Failed to save settings');

      await refreshUser();
      toast.success('Settings saved');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="container mx-auto px-4 py-12 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
      </div>
    );
  }

  if (!user) return null;

  const navItems = [
    { href: '/settings/notifications', label: 'Notifications', icon: Bell },
    { href: '/settings/profile', label: 'Profile', icon: User },
    { href: '/settings/privacy', label: 'Privacy', icon: Shield },
  ];

  return (
    <div className="container mx-auto px-4 py-8" data-testid="privacy-settings-page">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Settings</h1>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sidebar */}
          <nav className="space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
                  pathname === item.href
                    ? 'bg-purple-100 text-purple-700'
                    : 'hover:bg-gray-100'
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Content */}
          <div className="md:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Privacy Settings</CardTitle>
                <CardDescription>Control who can see your profile and activity</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <p className="font-medium mb-2">Profile Visibility</p>
                  <div className="space-y-2">
                    {['public', 'members', 'private'].map((option) => (
                      <label key={option} className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="radio"
                          name="profile_visibility"
                          value={option}
                          checked={settings.profile_visibility === option}
                          onChange={(e) => setSettings({ ...settings, profile_visibility: e.target.value })}
                          className="w-4 h-4 text-purple-600"
                        />
                        <div>
                          <p className="font-medium capitalize">{option}</p>
                          <p className="text-sm text-gray-600">
                            {option === 'public' && 'Anyone can view your profile'}
                            {option === 'members' && 'Only logged-in members can view your profile'}
                            {option === 'private' && 'Only you can view your profile'}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Show Email on Profile</p>
                    <p className="text-sm text-gray-600">Display your email address publicly</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.show_email}
                      onChange={(e) => setSettings({ ...settings, show_email: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Activity Visibility</p>
                    <p className="text-sm text-gray-600">Show your questions and answers on your profile</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.activity_visibility}
                      onChange={(e) => setSettings({ ...settings, activity_visibility: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className="pt-4">
                  <Button onClick={handleSave} disabled={loading}>
                    {loading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
