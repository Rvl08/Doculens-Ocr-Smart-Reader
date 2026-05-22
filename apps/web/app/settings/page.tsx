"use client";

import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UpdateProfileSchema } from "@doculens/shared";
import { z } from "zod";
import {
  User,
  Shield,
  Bell,
  CreditCard,
  AlertTriangle,
  Camera,
  Check,
  Smartphone,
  Laptop,
  Globe,
  Clock,
  Sparkles,
  Info,
  ChevronRight,
  ShieldAlert,
  Loader
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

type TabId = "profile" | "billing" | "security" | "notifications" | "danger";

interface ProfileFormData {
  name: string;
}

export default function SettingsPage() {
  const { user, isLoading: isAuthLoading, updateUser, logout } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();

  // Page States
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [avatarHover, setAvatarHover] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Security States
  const [newPassword, setNewPassword] = useState<string>("");
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [is2faEnabled, setIs2faEnabled] = useState<boolean>(false);
  const [activeSessions, setActiveSessions] = useState([
    { id: "session-1", device: "MacBook Pro", os: "macOS Sonoma", location: "Jakarta, ID", ip: "103.122.34.11", isCurrent: true },
    { id: "session-2", device: "iPhone 15 Pro", os: "iOS 17.4", location: "Bandung, ID", ip: "182.253.4.15", isCurrent: false },
  ]);

  // Notifications States
  const [emailSummaries, setEmailSummaries] = useState<boolean>(true);
  const [emailExtractions, setEmailExtractions] = useState<boolean>(true);
  const [emailSecurity, setEmailSecurity] = useState<boolean>(true);

  // General Settings States
  const [language, setLanguage] = useState<string>("English (US)");
  const [timezone, setTimezone] = useState<string>("UTC");

  // React Hook Form for Profile Info
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue
  } = useForm<ProfileFormData>({
    resolver: zodResolver(
      z.object({
        name: z.string().min(1, "Name cannot be empty"),
      })
    ),
    defaultValues: {
      name: user?.name || "",
    },
  });

  // Sync user details on load/change
  React.useEffect(() => {
    if (user?.name) {
      setValue("name", user.name);
    }
  }, [user, setValue]);

  // Quotas & Usage queries via React Query
  const { data: usage, isLoading: isUsageLoading } = useQuery({
    queryKey: ["user", "usage"],
    queryFn: async () => {
      return api.get<{ documents_processed: number; storage_used_bytes: number }>("/user/usage");
    },
    enabled: !!user,
  });

  // Profile update mutation
  const profileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      return api.put<{ success: boolean; data: any }>("/user/profile", data);
    },
    onSuccess: (res, variables) => {
      // Sync change globally to update greetings headers
      updateUser({ name: variables.name });
      toast.success("Profile successfully updated!");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update profile.");
    },
  });

  // Pro tier upgrade simulation mutation
  const upgradeMutation = useMutation({
    mutationFn: async () => {
      // Simulate tier updating
      return new Promise((resolve) => setTimeout(resolve, 1000));
    },
    onSuccess: () => {
      updateUser({ plan: "pro" });
      toast.success("Welcome to Pro Plan! Premium features unlocked.");
    },
  });

  // Cancel subscription simulation mutation
  const downgradeMutation = useMutation({
    mutationFn: async () => {
      return new Promise((resolve) => setTimeout(resolve, 800));
    },
    onSuccess: () => {
      updateUser({ plan: "free" });
      toast.info("Subscription cancelled. You will downgrade to Free at end of billing cycle.");
    },
  });

  if (isAuthLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#faf8ff]">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-text-secondary">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  // Quotas calculations based on user plan
  const planLimits = {
    free: { docLimit: 5, storageLimitGb: 5, storageLimitBytes: 5 * 1024 * 1024 * 1024 },
    pro: { docLimit: 100, storageLimitGb: 20, storageLimitBytes: 20 * 1024 * 1024 * 1024 },
    business: { docLimit: 500, storageLimitGb: 100, storageLimitBytes: 100 * 1024 * 1024 * 1024 },
  };

  const currentPlan = user?.plan || "free";
  const limits = planLimits[currentPlan];

  const docsProcessed = usage?.documents_processed || 0;
  const storageUsedBytes = usage?.storage_used_bytes || 0;
  const storageUsedGb = storageUsedBytes / (1024 * 1024 * 1024);

  const docPercent = Math.min(100, Math.round((docsProcessed / limits.docLimit) * 100));
  const storagePercent = Math.min(100, Math.round((storageUsedGb / limits.storageLimitGb) * 100));

  // Password strength logic
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { label: "", color: "bg-border", segments: 0 };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (pwd.length < 6 || score <= 1) {
      return { label: "Weak", color: "bg-error", segments: 1 };
    } else if (pwd.length < 10 || score <= 2) {
      return { label: "Medium", color: "bg-warning", segments: 2 };
    } else {
      return { label: "Strong", color: "bg-success", segments: 4 };
    }
  };

  const strength = getPasswordStrength(newPassword);

  const onSubmitProfile = (data: ProfileFormData) => {
    profileMutation.mutate(data);
  };

  const handleUpgrade = () => {
    upgradeMutation.mutate();
  };

  const handleDowngrade = () => {
    if (confirm("Are you sure you want to cancel your Pro plan?")) {
      downgradeMutation.mutate();
    }
  };

  const revokeSession = (sessionId: string) => {
    setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
    toast.success("Session revoked successfully.");
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      // Mock API call to delete account
      await new Promise((resolve) => setTimeout(resolve, 1500));
      toast.success("Your account has been deleted permanently.");
      setIsDeleteModalOpen(false);
      logout();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete account");
    } finally {
      setIsDeleting(false);
    }
  };

  const tabs: { id: TabId; label: string; icon: React.ComponentType<any>; colorClass?: string }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "billing", label: "Billing & Plan", icon: CreditCard },
    { id: "security", label: "Security", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "danger", label: "Danger Zone", icon: AlertTriangle, colorClass: "text-error hover:bg-error/5" },
  ];

  return (
    <AppLayout>
      <div className="relative min-h-[calc(100vh-112px)]">
        {/* Dynamic Dot Grid Ambient Background */}
        <div className="absolute inset-0 bg-radial-dot pointer-events-none opacity-40 z-0" />

        <div className="relative z-10 w-full max-w-[1120px] mx-auto px-4 md:px-lg py-8 flex flex-col md:flex-row gap-8 items-start">
          
          {/* Secondary Nav Sidebar */}
          <aside className="w-full md:w-[240px] shrink-0 bg-white border border-border rounded-xl shadow-sm overflow-hidden sticky top-24">
            <div className="p-4 border-b border-border bg-[#F8FAFC]">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-text/60">Settings</h2>
            </div>
            <nav className="flex flex-col py-2">
              {tabs.map((tab) => {
                const IconComponent = tab.icon;
                const isActive = activeTab === tab.id;
                
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-4 py-3 text-left transition-all duration-200 border-l-4 font-medium text-sm ${
                      isActive
                        ? "bg-primary-subtle text-primary border-primary font-semibold"
                        : tab.colorClass
                        ? `${tab.colorClass} border-transparent`
                        : "text-text/70 hover:bg-surface hover:text-text border-transparent"
                    }`}
                  >
                    <IconComponent className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-primary" : "text-text/40"}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Settings Canvas */}
          <div className="flex-1 w-full min-w-0 bg-white rounded-xl shadow-sm border border-border p-6 md:p-8">
            
            {/* TAB 1: PROFILE */}
            {activeTab === "profile" && (
              <div>
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-text mb-1">Profile</h2>
                  <p className="text-sm text-text/50">Update your personal information.</p>
                </div>
                
                <div className="space-y-8 max-w-2xl">
                  {/* Avatar upload */}
                  <div className="flex items-center gap-6 pb-6 border-b border-border">
                    <div
                      className="relative group cursor-pointer"
                      onMouseEnter={() => setAvatarHover(true)}
                      onMouseLeave={() => setAvatarHover(false)}
                    >
                      <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-border bg-surface flex items-center justify-center">
                        {user?.avatar_url ? (
                          <img src={user.avatar_url} alt="Profile photo" className="w-full h-full object-cover" />
                        ) : (
                          <User className="h-10 w-10 text-text/30" />
                        )}
                      </div>
                      <div
                        className={`absolute inset-0 bg-black/40 rounded-full flex items-center justify-center transition-opacity duration-200 ${
                          avatarHover ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <Camera className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button className="text-sm font-semibold text-primary hover:text-primary-hover transition-colors text-left" onClick={() => toast.info("Avatar uploads are mocked in MVP mode.")}>
                        Upload photo
                      </button>
                      <button className="text-sm text-text/50 hover:text-error transition-colors text-left" onClick={() => toast.info("Avatar removed.")}>
                        Remove
                      </button>
                    </div>
                  </div>

                  {/* Form */}
                  <form onSubmit={handleSubmit(onSubmitProfile)} className="space-y-6">
                    <div className="space-y-5">
                      <Input
                        label="Full Name"
                        id="profile-name"
                        error={errors.name?.message}
                        {...register("name")}
                        placeholder="Sarah Jenkins"
                      />

                      <Input
                        label="Email Address"
                        id="profile-email"
                        type="email"
                        disabled
                        value={user?.email || "sarah@example.com"}
                        helperText="Your registration email cannot be changed."
                      />

                      {/* Select boxes */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="language-select" className="text-xs font-semibold uppercase tracking-wider text-text/60">
                            Language
                          </label>
                          <div className="relative">
                            <select
                              id="language-select"
                              value={language}
                              onChange={(e) => setLanguage(e.target.value)}
                              className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all duration-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                            >
                              <option>English (US)</option>
                              <option>Spanish</option>
                              <option>French</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label htmlFor="timezone-select" className="text-xs font-semibold uppercase tracking-wider text-text/60">
                            Timezone
                          </label>
                          <div className="relative">
                            <select
                              id="timezone-select"
                              value={timezone}
                              onChange={(e) => setTimezone(e.target.value)}
                              className="w-full h-11 px-3.5 rounded-lg border border-border bg-white text-text font-normal text-sm transition-all duration-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                            >
                              <option>UTC</option>
                              <option>Pacific Time (PT)</option>
                              <option>Eastern Time (ET)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                      <Button
                        type="submit"
                        isLoading={profileMutation.isPending}
                        className="w-full sm:w-auto"
                      >
                        Save Changes
                      </Button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 2: BILLING & SUBSCRIPTION */}
            {activeTab === "billing" && (
              <div>
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-text mb-1">Billing & Plan</h2>
                  <p className="text-sm text-text/50">Manage your subscription and invoices.</p>
                </div>

                <div className="space-y-8">
                  {/* Current Active Plan Card */}
                  <div className="bg-white border border-border rounded-xl shadow-sm relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center p-6 gap-6 hover:shadow-md transition-shadow duration-150">
                    <div className="absolute left-0 top-0 bottom-0 w-[4px] bg-primary" />
                    <div className="pl-2">
                      <div className="flex items-center gap-3 mb-1.5">
                        <h3 className="text-lg font-bold text-text">
                          {currentPlan === "free" ? "Free" : currentPlan === "pro" ? "Pro" : "Business"} Plan
                        </h3>
                        <span className="bg-success/10 text-success text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide">
                          Active
                        </span>
                      </div>
                      <p className="text-sm text-text/60">
                        {currentPlan === "free" && "Enjoy up to 5 documents monthly for basic extractions."}
                        {currentPlan === "pro" && "Billed monthly at $49.00. High capacity scans and faster AI queueing."}
                        {currentPlan === "business" && "Billed monthly at $149.00. Multi-user vault storage and dedicated extraction queue."}
                      </p>
                      {currentPlan !== "free" && (
                        <p className="text-xs text-text/40 mt-1">Next renewal date: Oct 24, 2026</p>
                      )}
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto pl-2 md:pl-0">
                      {currentPlan === "free" ? (
                        <Button
                          onClick={handleUpgrade}
                          isLoading={upgradeMutation.isPending}
                          className="bg-primary text-white border-0 hover:bg-primary-hover shadow-md flex items-center gap-2 group text-sm h-10 px-4"
                        >
                          <Sparkles className="h-4 w-4 text-warning shrink-0 group-hover:scale-110 transition-transform" />
                          <span>Upgrade to Pro</span>
                        </Button>
                      ) : (
                        <>
                          <Button variant="secondary" size="sm" onClick={() => toast.info("Billing management opened in billing portal popup.")}>
                            Manage subscription
                          </Button>
                          <button
                            onClick={handleDowngrade}
                            disabled={downgradeMutation.isPending}
                            className="text-xs font-semibold text-error hover:underline text-left self-center"
                          >
                            Cancel plan
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Usage progress metrics */}
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-text/60 mb-4">Plan Usage</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Documents processed */}
                      <div className="bg-[#F8FAFC] border border-border rounded-xl p-5 shadow-sm">
                        <div className="flex justify-between items-end mb-3">
                          <div>
                            <h4 className="text-sm font-semibold text-text flex items-center gap-2">
                              <User className="h-4 w-4 text-text/40" />
                              <span>Document Usage</span>
                            </h4>
                            <p className="text-xs text-text/50 mt-0.5">Scans & Analyses this month</p>
                          </div>
                          <div className="font-mono text-xs font-bold text-text bg-white border border-border px-2 py-0.5 rounded shadow-sm">
                            {docsProcessed} / {limits.docLimit}
                          </div>
                        </div>
                        <div className="w-full bg-border rounded-full h-2 mt-4 overflow-hidden">
                          <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${docPercent}%` }} />
                        </div>
                      </div>

                      {/* Storage used */}
                      <div className="bg-[#F8FAFC] border border-border rounded-xl p-5 shadow-sm">
                        <div className="flex justify-between items-end mb-3">
                          <div>
                            <h4 className="text-sm font-semibold text-text flex items-center gap-2">
                              <Shield className="h-4 w-4 text-text/40" />
                              <span>Storage Usage</span>
                            </h4>
                            <p className="text-xs text-text/50 mt-0.5">Encrypted vault storage</p>
                          </div>
                          <div className="font-mono text-xs font-bold text-text bg-white border border-border px-2 py-0.5 rounded shadow-sm">
                            {storageUsedGb.toFixed(2)} / {limits.storageLimitGb.toFixed(2)} GB
                          </div>
                        </div>
                        <div className="w-full bg-border rounded-full h-2 mt-4 overflow-hidden">
                          <div className="bg-[#39b8fd] h-2 rounded-full transition-all duration-300" style={{ width: `${storagePercent}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Payment mockup */}
                  {currentPlan !== "free" && (
                    <div className="border-t border-border pt-6">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-text/60 mb-4">Payment Method</h3>
                      <div className="bg-white border border-border rounded-xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-8 bg-surface border border-border rounded flex items-center justify-center">
                            <span className="font-extrabold italic text-sm text-primary">Visa</span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-text">Visa ending in <span className="font-mono">4242</span></p>
                            <p className="text-xs text-text/50">Expires 12/28</p>
                          </div>
                        </div>
                        <button className="text-xs font-bold text-primary hover:text-primary-hover transition-colors" onClick={() => toast.info("Billing method card forms are simulated.")}>
                          Update payment method
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Billing Invoices Table Mock */}
                  <div className="border-t border-border pt-6">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-text/60 mb-4">Invoices History</h3>
                    <div className="border border-border rounded-xl overflow-hidden shadow-sm">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead className="bg-[#F8FAFC] border-b border-border">
                          <tr>
                            <th className="px-4 py-3 text-xs font-bold uppercase text-text/50">Invoice ID</th>
                            <th className="px-4 py-3 text-xs font-bold uppercase text-text/50">Billing Date</th>
                            <th className="px-4 py-3 text-xs font-bold uppercase text-text/50">Amount</th>
                            <th className="px-4 py-3 text-xs font-bold uppercase text-text/50">Status</th>
                            <th className="px-4 py-3 text-xs font-bold uppercase text-text/50 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {currentPlan === "free" ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-6 text-center text-xs text-text/40 italic">
                                No invoices available for free subscriptions.
                              </td>
                            </tr>
                          ) : (
                            <>
                              <tr>
                                <td className="px-4 py-3.5 font-mono text-xs">INV-2026-004</td>
                                <td className="px-4 py-3.5 text-xs text-text/70">May 19, 2026</td>
                                <td className="px-4 py-3.5 text-xs font-semibold">$49.00</td>
                                <td className="px-4 py-3.5 text-xs"><span className="bg-success-subtle text-success text-[10px] px-2 py-0.5 rounded-full font-bold">PAID</span></td>
                                <td className="px-4 py-3.5 text-xs text-right"><button className="text-primary hover:underline" onClick={() => toast.info("Downloading PDF Invoice...")}>Download</button></td>
                              </tr>
                              <tr>
                                <td className="px-4 py-3.5 font-mono text-xs">INV-2026-003</td>
                                <td className="px-4 py-3.5 text-xs text-text/70">Apr 19, 2026</td>
                                <td className="px-4 py-3.5 text-xs font-semibold">$49.00</td>
                                <td className="px-4 py-3.5 text-xs"><span className="bg-success-subtle text-success text-[10px] px-2 py-0.5 rounded-full font-bold">PAID</span></td>
                                <td className="px-4 py-3.5 text-xs text-right"><button className="text-primary hover:underline" onClick={() => toast.info("Downloading PDF Invoice...")}>Download</button></td>
                              </tr>
                            </>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SECURITY */}
            {activeTab === "security" && (
              <div>
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-text mb-1">Security Settings</h2>
                  <p className="text-sm text-text/50">Manage credentials and authentication states.</p>
                </div>

                <div className="space-y-8 max-w-2xl">
                  {/* Change Password Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!currentPassword || !newPassword || !confirmPassword) {
                        toast.error("All password fields are required.");
                        return;
                      }
                      if (newPassword !== confirmPassword) {
                        toast.error("Confirm password does not match.");
                        return;
                      }
                      toast.success("Password updated successfully!");
                      setCurrentPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                    }}
                    className="space-y-5"
                  >
                    <Input
                      label="Current Password"
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                    />

                    <div className="space-y-2">
                      <Input
                        label="New Password"
                        id="new-password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                      />

                      {/* Password strength visual meter */}
                      {newPassword && (
                        <div className="space-y-1.5 p-3 rounded-lg border border-border bg-[#F8FAFC] animate-fadeIn">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-medium text-text/60">Password Strength:</span>
                            <span className={`font-bold ${
                              strength.label === "Weak" ? "text-error" : strength.label === "Medium" ? "text-warning" : "text-success"
                            }`}>{strength.label}</span>
                          </div>
                          <div className="flex gap-1.5 h-1.5 w-full">
                            {[1, 2, 3, 4].map((seg) => (
                              <div
                                key={seg}
                                className={`flex-1 rounded h-full transition-all duration-300 ${
                                  strength.segments >= seg ? strength.color : "bg-border"
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-[10px] text-text/40 mt-1 leading-normal">
                            Use 8+ characters, including uppercase, numbers, and symbols for a stronger configuration.
                          </p>
                        </div>
                      )}
                    </div>

                    <Input
                      label="Confirm New Password"
                      id="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                    />

                    <div className="pt-2">
                      <Button type="submit">Change Password</Button>
                    </div>
                  </form>

                  {/* 2-Factor Authentication Activation */}
                  <div className="border-t border-border pt-6">
                    <div className="bg-white border border-border rounded-xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded-full bg-[#EFF6FF] text-primary flex items-center justify-center shrink-0">
                          <ShieldAlert className="h-5 w-5" />
                        </div>
                        <div>
                          <label htmlFor="two-factor-toggle" className="text-sm font-semibold text-text block cursor-pointer">
                            Two-Factor Authentication (2FA)
                          </label>
                          <span className="text-xs text-text/50">Add an extra layer of security to your Doculens account vault.</span>
                        </div>
                      </div>
                      
                      <div className="relative inline-flex items-center cursor-pointer">
                        <input
                          id="two-factor-toggle"
                          type="checkbox"
                          checked={is2faEnabled}
                          onChange={(e) => {
                            const val = e.target.checked;
                            setIs2faEnabled(val);
                            if (val) {
                              toast.info("2FA Scan QR Setup Dialog simulation triggered.");
                            } else {
                              toast.success("2FA disabled successfully.");
                            }
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                      </div>
                    </div>
                  </div>

                  {/* Revocable Active Sessions Lists */}
                  <div className="border-t border-border pt-6">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-text/60 mb-4">Active Authorized Sessions</h3>
                    
                    <div className="space-y-3">
                      {activeSessions.map((session) => (
                        <div key={session.id} className="bg-white border border-border rounded-xl p-4 shadow-sm flex justify-between items-center gap-4 hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-lg bg-surface flex items-center justify-center border border-border shrink-0">
                              {session.device.includes("MacBook") ? (
                                <Laptop className="h-5 w-5 text-text/60" />
                              ) : (
                                <Smartphone className="h-5 w-5 text-text/60" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2.5">
                                <h4 className="text-sm font-semibold text-text">{session.device}</h4>
                                {session.isCurrent && (
                                  <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                    Current
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-text/50">
                                {session.os} • {session.location} • <span className="font-mono">{session.ip}</span>
                              </p>
                            </div>
                          </div>
                          
                          {!session.isCurrent && (
                            <button
                              onClick={() => revokeSession(session.id)}
                              className="text-xs font-semibold text-error hover:bg-error-subtle px-3 py-1.5 rounded-lg border border-transparent transition-colors"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: NOTIFICATIONS */}
            {activeTab === "notifications" && (
              <div>
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-text mb-1">Notifications</h2>
                  <p className="text-sm text-text/50">Choose what alerts and summaries you want to receive.</p>
                </div>

                <div className="space-y-5 max-w-2xl">
                  {/* Summary Reports */}
                  <div className="bg-[#F8FAFC] border border-border rounded-xl p-5 shadow-sm flex justify-between items-start gap-4">
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-semibold text-text">Weekly Summaries</h3>
                      <p className="text-xs text-text/50">Receive aggregated weekly statistics of processed document counts and financial totals.</p>
                    </div>
                    
                    <div className="relative inline-flex items-center cursor-pointer mt-1">
                      <input
                        id="notify-summaries"
                        type="checkbox"
                        checked={emailSummaries}
                        onChange={(e) => {
                          setEmailSummaries(e.target.checked);
                          toast.success("Summary notification preferences updated.");
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-border rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </div>
                  </div>

                  {/* OCR complete */}
                  <div className="bg-[#F8FAFC] border border-border rounded-xl p-5 shadow-sm flex justify-between items-start gap-4">
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-semibold text-text">OCR Analysis Alerts</h3>
                      <p className="text-xs text-text/50">Notify via email immediately when documents complete AI OCR extractions and enter verification queues.</p>
                    </div>
                    
                    <div className="relative inline-flex items-center cursor-pointer mt-1">
                      <input
                        id="notify-extractions"
                        type="checkbox"
                        checked={emailExtractions}
                        onChange={(e) => {
                          setEmailExtractions(e.target.checked);
                          toast.success("Analysis notification preferences updated.");
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-border rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </div>
                  </div>

                  {/* Security events */}
                  <div className="bg-[#F8FAFC] border border-border rounded-xl p-5 shadow-sm flex justify-between items-start gap-4">
                    <div className="space-y-0.5">
                      <h3 className="text-sm font-semibold text-text">Security Notifications</h3>
                      <p className="text-xs text-text/50">Get alerts for critical security events, such as login attempts from new devices or password change completions.</p>
                    </div>
                    
                    <div className="relative inline-flex items-center cursor-pointer mt-1">
                      <input
                        id="notify-security"
                        type="checkbox"
                        checked={emailSecurity}
                        onChange={(e) => {
                          setEmailSecurity(e.target.checked);
                          toast.success("Security notification preferences updated.");
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-border rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: DANGER ZONE */}
            {activeTab === "danger" && (
              <div>
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-text mb-1">Danger Zone</h2>
                  <p className="text-sm text-text/50 font-medium text-error">Proceed with caution. Irreversible destructive triggers.</p>
                </div>

                <div className="border border-error/20 bg-error-subtle rounded-xl p-6 shadow-sm max-w-2xl">
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-12 h-12 rounded-full bg-error/10 text-error flex items-center justify-center shrink-0">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-text-primary">Delete Account Permanently</h3>
                      <p className="text-xs text-text/60 leading-relaxed">
                        By deleting your Doculens account, all uploaded documents, scanned OCR results, transaction vault extractions, and billing subscription ties will be wiped out of our database forever. This step is completely destructive and cannot be undone.
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      variant="destructive"
                      onClick={() => setIsDeleteModalOpen(true)}
                    >
                      Delete Account
                    </Button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Delete Account confirmation dialog */}
        <ConfirmDialog
          isOpen={isDeleteModalOpen}
          title="Delete Account Permanently"
          description="Are you absolutely sure you want to delete your Doculens account? This action is completely destructive and cannot be undone. All your files, extractions, and settings will be permanently wiped out."
          confirmLabel="Permanently Delete"
          cancelLabel="Cancel"
          isDestructive
          isLoading={isDeleting}
          onConfirm={handleDeleteAccount}
          onCancel={() => setIsDeleteModalOpen(false)}
        />
      </div>
    </AppLayout>
  );
}
