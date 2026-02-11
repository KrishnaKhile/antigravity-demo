'use client';

import { useSession } from 'next-auth/react';
import { Users, FileText, IndianRupee, Activity } from 'lucide-react';

export default function AdminDashboard() {
    const { data: session } = useSession();

    const stats = [
        { label: 'Total Clients', value: '124', icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
        { label: 'Pending Invoices', value: '12', icon: FileText, color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
        { label: 'Monthly Revenue', value: '₹4.2L', icon: IndianRupee, color: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/20' },
        { label: 'Active Services', value: '8', icon: Activity, color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
    ];

    return (
        <div className="space-y-6">
            {/* Welcome Section */}
            <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                    <p className="text-gray-400 text-sm">Welcome back, {session?.user?.name}</p>
                </div>
                <div className="flex gap-2">
                    <select className="bg-gray-800 border-gray-700 text-sm text-gray-300 rounded-lg p-2 outline-none focus:ring-2 focus:ring-blue-500">
                        <option>Last 30 Days</option>
                        <option>This Month</option>
                        <option>This Year</option>
                    </select>
                    <button className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                        Generate Report
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                {stats.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                        <div key={index} className={`p-6 rounded-xl border ${stat.border} bg-gray-900 shadow-lg group hover:shadow-xl transition-all`}>
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-gray-400 text-sm font-medium">{stat.label}</p>
                                    <h3 className="text-2xl font-bold text-white mt-1 group-hover:scale-105 transition-transform origin-left">{stat.value}</h3>
                                </div>
                                <div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}>
                                    <Icon size={24} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Content Area Example */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Activity */}
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Recent Activity</h3>
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex items-center gap-4 p-3 hover:bg-gray-800/50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-gray-700">
                                <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center flex-shrink-0 text-gray-400">
                                    <FileText size={18} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-white truncate">Invoice #INV-2023-00{i} Generated</p>
                                    <p className="text-xs text-gray-500">2 hours ago</p>
                                </div>
                                <div className="text-green-500 text-sm font-bold">₹1,200</div>
                            </div>
                        ))}
                    </div>
                    <button className="w-full mt-4 py-2 text-sm text-center text-blue-400 hover:text-blue-300 font-medium border border-gray-800 rounded-lg hover:bg-gray-800 transition-colors">
                        View All Activity
                    </button>
                </div>

                {/* Quick Actions */}
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                    <h3 className="text-lg font-bold text-white mb-4">Quick Actions</h3>
                    <div className="grid grid-cols-2 gap-3">
                        <button className="p-4 bg-gray-800 rounded-lg border border-gray-700 hover:border-blue-500 hover:bg-gray-800/80 transition-all text-left group">
                            <Users className="text-blue-500 mb-2 group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-medium text-gray-300 group-hover:text-white">Add Client</span>
                        </button>
                        <button className="p-4 bg-gray-800 rounded-lg border border-gray-700 hover:border-orange-500 hover:bg-gray-800/80 transition-all text-left group">
                            <FileText className="text-orange-500 mb-2 group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-medium text-gray-300 group-hover:text-white">Create Invoice</span>
                        </button>
                        <button className="p-4 bg-gray-800 rounded-lg border border-gray-700 hover:border-purple-500 hover:bg-gray-800/80 transition-all text-left group">
                            <Activity className="text-purple-500 mb-2 group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-medium text-gray-300 group-hover:text-white">New Service</span>
                        </button>
                        <button className="p-4 bg-gray-800 rounded-lg border border-gray-700 hover:border-green-500 hover:bg-gray-800/80 transition-all text-left group">
                            <IndianRupee className="text-green-500 mb-2 group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-medium text-gray-300 group-hover:text-white">Record Payment</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
