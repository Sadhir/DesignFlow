import { useAuth } from '../contexts/AuthContext';
import { LogOut, User as UserIcon } from 'lucide-react';

export function Header() {
  const { user, profile, logout } = useAuth();

  return (
    <header className="h-16 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-6">
      <div className="flex-1">
        {/* Search or breadcrumbs could go here */}
      </div>
      
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {profile?.name || user?.displayName}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {profile?.role === 'admin' ? 'Admin' : 'Designer'}
            </span>
          </div>
          <div className="h-9 w-9 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="h-9 w-9 rounded-full" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="h-5 w-5" />
            )}
          </div>
        </div>
        
        <button
          onClick={logout}
          className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
          title="Log out"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
