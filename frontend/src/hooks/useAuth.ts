import { useAuthStore, type UserRole } from '@/stores/auth.store'

export function useAuth() {
  const { user, token, isAuthenticated, login, logout, updateUser } = useAuthStore()

  const hasRole = (...roles: UserRole[]): boolean => {
    if (!user) return false
    return roles.includes(user.role)
  }

  const isAdmin = user?.role === 'ADMIN'
  const isManager = user?.role === 'ADMIN' || user?.role === 'MANAGER'
  const isOperator = !!user

  return {
    user,
    token,
    isAuthenticated,
    login,
    logout,
    updateUser,
    hasRole,
    isAdmin,
    isManager,
    isOperator,
  }
}
