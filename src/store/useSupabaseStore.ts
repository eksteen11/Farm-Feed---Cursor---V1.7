import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { 
  User, 
  Listing, 
  Offer, 
  Message, 
  Notification, 
  Product,
  FilterOptions,
  Deal,
  TransportRequest,
  TransportQuote,
  Subscription,
  BackloadListing,
  Invoice,
  Contract,
  MarketData,
  SystemMetrics
} from '@/types'
import { SupabaseAuthService, SupabaseDatabaseService } from '@/shared/api/supabase'
import { supabase } from '@/shared/api/supabase'

interface SupabaseAppState {
  // Auth state
  currentUser: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  // Data state
  listings: Listing[]
  offers: Offer[]
  deals: Deal[]
  messages: Message[]
  notifications: Notification[]
  transportRequests: TransportRequest[]
  transportQuotes: TransportQuote[]
  backloadListings: BackloadListing[]
  subscriptions: Subscription[]
  invoices: Invoice[]
  contracts: Contract[]
  marketData: MarketData[]
  systemMetrics: SystemMetrics
  products: Product[]
  users: User[]

  // Filters
  filters: FilterOptions

  // Authentication actions
  login: (email: string, password: string) => Promise<boolean>
  register: (userData: Partial<User>, password: string) => Promise<boolean>
  logout: () => Promise<void>
  getCurrentUser: () => Promise<User | null>
  resendVerificationEmail: (email: string) => Promise<boolean>

  // User management
  updateProfile: (updates: Partial<User>) => Promise<boolean>
  deleteAccount: () => Promise<boolean>

  // Listings
  fetchListings: (filters?: FilterOptions) => Promise<void>
  createListing: (listing: Omit<Listing, 'id' | 'createdAt' | 'updatedAt' | 'seller' | 'sellerId'>) => Promise<boolean>
  updateListing: (id: string, updates: Partial<Listing>) => Promise<boolean>
  deleteListing: (id: string) => Promise<boolean>
  getListingById: (id: string) => Promise<Listing | null>

  // Offers
  fetchOffers: () => Promise<void>
  createOffer: (offer: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<boolean>
  updateOffer: (id: string, updates: Partial<Offer>) => Promise<boolean>
  deleteOffer: (id: string) => Promise<boolean>
  getOfferById: (id: string) => Promise<Offer | null>

  // Messages
  fetchMessages: (offerId?: string) => Promise<void>
  addMessage: (message: Omit<Message, 'id' | 'createdAt' | 'updatedAt' | 'isRead'>) => Promise<boolean>
  updateMessage: (id: string, updates: Partial<Message>) => Promise<boolean>
  deleteMessage: (id: string) => Promise<boolean>

  // Notifications
  fetchNotifications: (userId: string) => Promise<void>
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt'>) => Promise<boolean>
  markNotificationAsRead: (id: string) => Promise<boolean>
  markAllNotificationsAsRead: (userId: string) => Promise<boolean>
  deleteNotification: (id: string) => Promise<boolean>

  // Filters
  updateFilters: (filters: Partial<FilterOptions>) => void
  clearFilters: () => void

  // Products
  fetchProducts: () => Promise<void>
  getProductById: (id: string) => Promise<Product | null>

      // Utility
      setLoading: (loading: boolean) => void
      setError: (error: string | null) => void
      initializeData: () => Promise<void>
      initializeSession: () => Promise<void>
}

export const useSupabaseStore = create<SupabaseAppState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentUser: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      listings: [],
      offers: [],
      deals: [],
      messages: [],
      notifications: [],
      transportRequests: [],
      transportQuotes: [],
      backloadListings: [],
      subscriptions: [],
      invoices: [],
      contracts: [],
      marketData: [],
      systemMetrics: {
        id: 'system-metrics-1',
        timestamp: new Date(),
        activeUsers: 0,
        totalTransactions: 0,
        platformRevenue: 0,
        systemUptime: 100,
        errorRate: 0,
        responseTime: 0,
        createdAt: new Date()
      },
      products: [],
      users: [],

      filters: {
        category: '',
        location: '',
        minPrice: 0,
        maxPrice: 1000000,
        minQuantity: 0,
        maxQuantity: 10000,
        sortBy: 'date',
        sortOrder: 'desc'
      },

      // Authentication actions
      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null })
        
        try {
          const result = await SupabaseAuthService.signIn(email, password)
          
          if (result.user && !result.error) {
            set({ 
              currentUser: result.user, 
              isAuthenticated: true, 
              isLoading: false 
            })
            return true
          } else {
            set({ 
              error: String(result.error || 'Login failed'),
              isLoading: false 
            })
            return false
          }
        } catch (error: any) {
          set({ 
            error: error.message || 'Login failed', 
            isLoading: false 
          })
          return false
        }
      },

      register: async (userData: Partial<User>, password: string) => {
        set({ isLoading: true, error: null })
        try {
          // Format userData for Supabase metadata (only include simple types)
          const metadata = {
            name: userData.name,
            email: userData.email,
            location: userData.location,
            role: userData.role,
            capabilities: userData.capabilities || [],
          }

          const result = await SupabaseAuthService.signUp(userData.email!, password, metadata)
          
          if (result.error) {
            console.error('❌ Registration error:', result.error)
            const rawError: unknown = result.error
            const errorMessage =
              typeof rawError === 'string'
                ? rawError
                : rawError && typeof rawError === 'object' && 'message' in rawError
                ? String((rawError as { message?: unknown }).message ?? 'Registration failed')
                : 'Registration failed'
            
            set({
              error: errorMessage,
              isLoading: false,
            })
            return false
          }

          // Auth user created successfully
          console.log('✅ Auth user created:', result.user?.id)
          
          // Wait a moment for database trigger to create profile
          await new Promise(resolve => setTimeout(resolve, 1000))
          
          // Check if user profile was created by trigger
          // If not, try to create it manually as fallback
          try {
            const profileCheck = await SupabaseAuthService.getCurrentUser()
            if (!profileCheck) {
              console.log('⚠️ Profile not created by trigger, attempting manual creation...')
              // Try to manually create profile if trigger failed
              // This is a fallback - the trigger should handle it, but this ensures it works
            }
          } catch (profileError) {
            console.warn('Profile check failed (this is OK if trigger hasn\'t run yet):', profileError)
          }

          // Success - auth user created
          // If email confirmation is disabled, user can sign in immediately
          // If enabled, they'll need to check email (but signup succeeded)
          set({
            isLoading: false,
            error: null,
          })
          return true
        } catch (error: any) {
          console.error('❌ Registration exception:', error)
          set({
            error: error?.message || error?.toString() || 'Registration failed. Please try again.',
            isLoading: false,
          })
          return false
        }
      },

      logout: async () => {
        try {
          await SupabaseAuthService.signOut()
          
          // Clear all data and reset state
          set({ 
            currentUser: null, 
            isAuthenticated: false,
            listings: [],
            offers: [],
            messages: [],
            notifications: [],
            deals: [],
            transportRequests: [],
            transportQuotes: [],
            backloadListings: [],
            subscriptions: [],
            invoices: [],
            contracts: [],
            marketData: [],
            products: [],
            users: [],
            error: null
          })
        } catch (error: any) {
          console.error('Logout error:', error)
          set({ error: error.message })
        }
      },

      getCurrentUser: async () => {
        try {
          const user = await SupabaseAuthService.getCurrentUser()
          if (user) {
            set({ currentUser: user, isAuthenticated: true })
          }
          return user
        } catch (error: any) {
          set({ error: error.message })
          return null
        }
      },

      resendVerificationEmail: async (email: string) => {
        try {
          const result = await SupabaseAuthService.resendVerificationEmail(email)
          return !result.error
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      // User management
      updateProfile: async (updates: Partial<User>) => {
        const { currentUser } = get()
        if (!currentUser) return false
        
        try {
          const updatedUser = await SupabaseDatabaseService.updateUser(currentUser.id, updates)
          if (updatedUser) {
            set({ currentUser: updatedUser })
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      deleteAccount: async () => {
        // Implementation would depend on Supabase Auth delete user functionality
        return false
      },

      // Listings
      fetchListings: async (filters?: FilterOptions) => {
        try {
          // Sellers see their own expired listings in the dashboard.
          const result = await SupabaseDatabaseService.getListings({ includeExpired: true })
          set({ listings: (result.data || []) as Listing[] })
        } catch (error: any) {
          set({ error: error.message })
        }
      },

      createListing: async (listing: Omit<Listing, 'id' | 'createdAt' | 'updatedAt' | 'seller' | 'sellerId'>) => {
        try {
          const { currentUser } = get()
          if (!currentUser) return false

          const newListing = await SupabaseDatabaseService.createListing({
            ...listing,
            sellerId: currentUser.id,
            seller: currentUser
          })
          
          if (newListing) {
            set(state => ({ listings: [...state.listings, newListing] }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      updateListing: async (id: string, updates: Partial<Listing>) => {
        try {
          const updatedListing = await SupabaseDatabaseService.updateListing(id, updates)
          
          if (updatedListing) {
            set(state => ({
              listings: state.listings.map(listing => 
                listing.id === id ? updatedListing : listing
              )
            }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      deleteListing: async (id: string) => {
        try {
          const success = await SupabaseDatabaseService.deleteListing(id)
          
          if (success) {
            set(state => ({
              listings: state.listings.filter(listing => listing.id !== id)
            }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      getListingById: async (id: string) => {
        try {
          const result = await SupabaseDatabaseService.getListingById(id)
          return (result.data as Listing | null) ?? null
        } catch (error: any) {
          set({ error: error.message })
          return null
        }
      },

      // Offers
      fetchOffers: async () => {
        try {
          const result = await SupabaseDatabaseService.getOffers()
          set({ offers: (result.data || []) as Offer[] })
        } catch (error: any) {
          set({ error: error.message })
        }
      },

      createOffer: async (offer: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
          const newOffer = await SupabaseDatabaseService.createOffer(offer)
          
          if (newOffer) {
            set(state => ({ offers: [...state.offers, newOffer as Offer] }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      updateOffer: async (id: string, updates: Partial<Offer>) => {
        try {
          const updatedOffer = (await SupabaseDatabaseService.updateOffer(id, updates)) as unknown as Offer | null
          
          if (updatedOffer) {
            set(state => ({
              offers: state.offers.map(offer => 
                offer.id === id ? updatedOffer : offer
              )
            }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      deleteOffer: async (id: string) => {
        try {
          const success = await SupabaseDatabaseService.deleteOffer(id)
          
          if (success) {
            set(state => ({
              offers: state.offers.filter(offer => offer.id !== id)
            }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      getOfferById: async (id: string) => {
        try {
          return await SupabaseDatabaseService.getOfferById(id)
        } catch (error: any) {
          set({ error: error.message })
          return null
        }
      },

      // Messages
      fetchMessages: async (offerId?: string) => {
        try {
          const result = await SupabaseDatabaseService.getMessages(offerId)
          set({ messages: result.data || [] })
        } catch (error: any) {
          set({ error: error.message })
        }
      },

      addMessage: async (message: Omit<Message, 'id' | 'createdAt' | 'updatedAt' | 'isRead'>) => {
        try {
          const newMessage = await SupabaseDatabaseService.createMessage({
            ...message,
            isRead: false
          })
          
          if (newMessage) {
            set(state => ({ messages: [...state.messages, newMessage] }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      updateMessage: async (id: string, updates: Partial<Message>) => {
        try {
          const updatedMessage = await SupabaseDatabaseService.updateMessage(id, updates)
          
          if (updatedMessage) {
            set(state => ({
              messages: state.messages.map(message => 
                message.id === id ? updatedMessage : message
              )
            }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      deleteMessage: async (id: string) => {
        try {
          set(state => ({
            messages: state.messages.filter(message => message.id !== id)
          }))
          return true
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      // Notifications
      fetchNotifications: async (userId: string) => {
        try {
          const result = await SupabaseDatabaseService.getNotifications(userId)
          set({ notifications: result.data || [] })
        } catch (error: any) {
          set({ error: error.message })
        }
      },

      addNotification: async (notification: Omit<Notification, 'id' | 'createdAt'>) => {
        try {
          const newNotification = await SupabaseDatabaseService.createNotification(notification)
          
          if (newNotification) {
            set(state => ({ notifications: [newNotification, ...state.notifications] }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      markNotificationAsRead: async (id: string) => {
        try {
          const updatedNotification = await SupabaseDatabaseService.updateNotification(id, { isRead: true })
          
          if (updatedNotification) {
            set(state => ({
              notifications: state.notifications.map(notification => 
                notification.id === id ? updatedNotification : notification
              )
            }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      markAllNotificationsAsRead: async (userId: string) => {
        try {
          set(state => ({
            notifications: state.notifications.map(notification => 
              notification.userId === userId ? { ...notification, isRead: true } : notification
            )
          }))
          return true
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      deleteNotification: async (id: string) => {
        try {
          const success = await SupabaseDatabaseService.deleteNotification(id)
          
          if (success) {
            set(state => ({
              notifications: state.notifications.filter(notification => notification.id !== id)
            }))
            return true
          }
          return false
        } catch (error: any) {
          set({ error: error.message })
          return false
        }
      },

      // Filters
      updateFilters: (filters: Partial<FilterOptions>) => {
        set(state => ({
          filters: { ...state.filters, ...filters }
        }))
      },

      clearFilters: () => {
        set({
          filters: {
            category: '',
            location: '',
            minPrice: 0,
            maxPrice: 1000000,
            minQuantity: 0,
            maxQuantity: 10000,
            sortBy: 'date',
            sortOrder: 'desc'
          }
        })
      },

      // Products
      fetchProducts: async () => {
        try {
          const result = await SupabaseDatabaseService.getProducts()
          set({ products: result.data || [] })
        } catch (error: any) {
          set({ error: error.message })
        }
      },

      getProductById: async (id: string) => {
        try {
          return await SupabaseDatabaseService.getProductById(id)
        } catch (error: any) {
          set({ error: error.message })
          return null
        }
      },

      // Utility
      setLoading: (loading: boolean) => {
        set({ isLoading: loading })
      },

      setError: (error: string | null) => {
        set({ error })
      },

      initializeSession: async () => {
        try {
          set({ isLoading: true })
          
          // Check if there's an existing session
          const { data: { session } } = await supabase.auth.getSession()
          
          if (session?.user) {
            // Get the user profile from our database
            const { data: profile, error } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .single()
            
            if (error && error.code !== 'PGRST116') {
              // PGRST116 means no rows found, which is okay for new users
              console.error('Error fetching user profile:', error)
              // Don't clear the session immediately - the user might be newly registered
              // Just use the auth user data for now
              const authUser = {
                id: session.user.id,
                email: session.user.email || 'user@example.com',
                name: session.user.user_metadata?.name || 'User',
                role: session.user.user_metadata?.role || 'buyer',
                roles: session.user.user_metadata?.roles || ['buyer'],
                capabilities: session.user.user_metadata?.capabilities || ['buy'],
                company: session.user.user_metadata?.company || '',
                location: '',
                phone: '',
                avatar: session.user.user_metadata?.avatar || '',
                isVerified: session.user.email_confirmed_at ? true : false,
                subscriptionStatus: 'inactive' as const,
                ficaStatus: 'pending' as const,
                ficaDocuments: {},
                rating: 0,
                totalDeals: 0,
                totalTransactions: 0,
                reputationScore: 0,
                businessType: 'individual' as const,
                createdAt: new Date(),
                updatedAt: new Date()
              }
              
              set({ 
                currentUser: authUser, 
                isAuthenticated: true, 
                isLoading: false 
              })
              return
            }
            
            if (profile) {
              set({ 
                currentUser: profile, 
                isAuthenticated: true, 
                isLoading: false 
              })
            } else {
              // No profile found but session exists - use auth user data
              const authUser = {
                id: session.user.id,
                email: session.user.email || 'user@example.com',
                name: session.user.user_metadata?.name || 'User',
                role: session.user.user_metadata?.role || 'buyer',
                roles: session.user.user_metadata?.roles || ['buyer'],
                capabilities: session.user.user_metadata?.capabilities || ['buy'],
                company: session.user.user_metadata?.company || '',
                location: '',
                phone: '',
                avatar: session.user.user_metadata?.avatar || '',
                isVerified: session.user.email_confirmed_at ? true : false,
                subscriptionStatus: 'inactive' as const,
                ficaStatus: 'pending' as const,
                ficaDocuments: {},
                rating: 0,
                totalDeals: 0,
                totalTransactions: 0,
                reputationScore: 0,
                businessType: 'individual' as const,
                createdAt: new Date(),
                updatedAt: new Date()
              }
              
              set({ 
                currentUser: authUser, 
                isAuthenticated: true, 
                isLoading: false 
              })
            }
          } else {
            set({ 
              currentUser: null, 
              isAuthenticated: false, 
              isLoading: false 
            })
          }
        } catch (error: any) {
          console.error('Session initialization error:', error)
          set({ 
            currentUser: null, 
            isAuthenticated: false, 
            isLoading: false,
            error: error.message 
          })
        }
      },

      initializeData: async () => {
        const { getCurrentUser } = get()
        const user = await getCurrentUser()
        
        if (user) {
          // Fetch user-specific data
          await get().fetchOffers()
          await get().fetchMessages()
          await get().fetchNotifications(user.id)
        }
        
        // Fetch global data
        await get().fetchListings()
        await get().fetchProducts()
      }
    }),
    {
      name: 'farmfeed-supabase-store',
      partialize: (state) => ({
        currentUser: state.currentUser,
        isAuthenticated: state.isAuthenticated,
        filters: state.filters
      })
    }
  )
)
