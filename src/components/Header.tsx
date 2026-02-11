'use client';

import { Menu, Bell, User as UserIcon } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import { useState, useRef, useEffect } from 'react';

interface HeaderProps {
    onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
    const { data: session } = useSession();
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowProfileMenu(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenuClick}
                    className="lg:hidden p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800"
                >
                    <Menu size={24} />
                </button>
                {/* Breadcrumb or Page Title could go here */}
            </div>

            <div className="flex items-center gap-4">
                {/* Notifications */}
                <button className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 relative">
                    <Bell size={20} />
                    <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
                </button>

                {/* User Profile */}
                <div className="relative" ref={menuRef}>
                    <button
                        onClick={() => setShowProfileMenu(!showProfileMenu)}
                        className="flex items-center gap-3 p-1.5 rounded-lg border border-gray-700 hover:bg-gray-800 transition-colors"
                    >
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium">
                            {session?.user?.name?.[0] || 'A'}
                        </div>
                        <div className="hidden md:block text-left mr-2">
                            <p className="text-sm font-medium text-white line-clamp-1">{session?.user?.name}</p>
                            <p className="text-xs text-gray-400 capitalize">{/*session?.user?.role ||*/ 'Admin'}</p>
                        </div>
                    </button>

                    {/* Dropdown */}
                    {showProfileMenu && (
                        <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                            <div className="px-4 py-2 border-b border-gray-700 md:hidden">
                                <p className="text-sm text-white">{session?.user?.name}</p>
                                <p className="text-xs text-gray-400 truncate">{session?.user?.email}</p>
                            </div>

                            <button className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white flex items-center gap-2">
                                <UserIcon size={16} />
                                Profile
                            </button>

                            <div className="border-t border-gray-700 my-1"></div>

                            <button
                                onClick={() => signOut({ callbackUrl: '/login' })}
                                className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-gray-700 hover:text-red-300"
                            >
                                Sign Out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
